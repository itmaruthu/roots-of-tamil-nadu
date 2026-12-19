-- The operator allowlist is maintained outside the browser. No domain-based grants.
create table roots_private.family_followup (
 family_id uuid primary key references auth.users on delete cascade,
 note text not null check(length(note)<=600),
 needs_call boolean not null,
 updated_at timestamptz not null default now(),
 updated_by uuid not null
);
create table roots_private.operator_events (
 event_id bigint generated always as identity primary key,
 actor uuid not null, subject uuid not null, decision text not null,
 happened_at timestamptz not null default now()
);
revoke all on roots_private.family_followup,roots_private.operator_events from public,anon,authenticated;
create index operator_events_subject on roots_private.operator_events(subject,happened_at);

create function roots_private.team_workspace() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 -- case_desk raises 42501 unless auth.uid() belongs to the private operator list.
 result:=roots_private.case_desk('admin');
 return result || jsonb_build_object(
 'families',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,
    'joined',u.created_at,'note',f.note,'needs_call',f.needs_call,'updated_at',f.updated_at) order by u.created_at desc)
    from auth.users u left join roots_private.family_followup f on f.family_id=u.id
    where u.deleted_at is null and u.email is not null and
    (exists(select from public.roots_requests r where r.traveller_id=u.id)
     or (not exists(select from public.roots_hosts h where h.user_id=u.id)
         and not exists(select from roots_private.operators o where o.user_id=u.id)))),'[]'::jsonb),
 'tracking',coalesce((select jsonb_object_agg(r.id,jsonb_build_object(
    'started_at',w.started_at,'released_at',w.released_at,'visit_at',v.visit_at,
    'visit_state',v.state,'completed_at',v.completed_at))
    from public.roots_requests r left join roots_private.research w on w.request_id=r.id
    left join public.roots_visits v on v.request_id=r.id),'{}'::jsonb));
end $$;

create function roots_private.team_decision(subject_id uuid,decision_name text,memo text,followup boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not exists(select from roots_private.operators where user_id=actor) then raise insufficient_privilege; end if;
 if decision_name='family' then
   if length(memo)>600 or memo is null or followup is null then return false; end if;
   if not exists(select from auth.users u where u.id=subject_id and
     (exists(select from public.roots_requests r where r.traveller_id=u.id)
      or (not exists(select from public.roots_hosts h where h.user_id=u.id)
          and not exists(select from roots_private.operators o where o.user_id=u.id)))) then return false; end if;
   insert into roots_private.family_followup(family_id,note,needs_call,updated_by)
     values(subject_id,btrim(memo),followup,actor)
     on conflict(family_id) do update set note=excluded.note,needs_call=excluded.needs_call,
       updated_by=actor,updated_at=now();
 elsif decision_name in ('approve','suspend') and actor<>subject_id then
   update public.roots_hosts set approved=(decision_name='approve')
     where user_id=subject_id and approved<>(decision_name='approve')
     and (decision_name='suspend' or exists(select from auth.users u where u.id=subject_id
       and u.email_confirmed_at is not null and u.deleted_at is null));
   if not found then return false; end if;
 elsif decision_name='unassign' then
   -- Lock in the same order as case_action. Never discard submitted findings.
   update public.roots_requests set stage='received' where id=subject_id and stage in ('assigned','research')
     and host_id is null;
   if not found then return false; end if;
   delete from roots_private.research where request_id=subject_id and submitted_at is null;
   if not found then raise exception 'Assignment changed'; end if;
 else return false;
 end if;
 insert into roots_private.operator_events(actor,subject,decision) values(actor,subject_id,decision_name);
 return true;
end $$;

create function public.team_workspace() returns jsonb language sql stable security invoker set search_path=''
as $$ select roots_private.team_workspace() $$;
create function public.team_decision(subject_id uuid,decision_name text,memo text default '',followup boolean default false)
returns boolean language sql security invoker set search_path=''
as $$ select roots_private.team_decision($1,$2,$3,$4) $$;
revoke all on function public.team_workspace(),roots_private.team_workspace(),public.team_decision(uuid,text,text,boolean),roots_private.team_decision(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.team_workspace(),roots_private.team_workspace(),public.team_decision(uuid,text,text,boolean),roots_private.team_decision(uuid,text,text,boolean) to authenticated;
