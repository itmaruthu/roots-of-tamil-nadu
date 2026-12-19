-- Only M2P Nexus may assign research or release findings. Keep drafts off public tables.
drop function public.claim_visit(uuid), public.host_queue();
drop function roots_private.claim_visit(uuid), roots_private.host_queue();
alter table public.roots_requests
 add column stage text not null default 'received' check(stage in ('received','assigned','research','review','released')),
 add column question text not null default '' check(length(question)<=600),
 add column reply text check(length(reply)<=2400);
update public.roots_requests set stage='released' where host_id is not null;
grant insert(question) on public.roots_requests to authenticated;

create table roots_private.operators (
 user_id uuid primary key references auth.users on delete cascade
);
create table roots_private.research (
 request_id uuid primary key references public.roots_requests on delete cascade,
 researcher uuid not null references public.roots_hosts(user_id),
 assigned_by uuid not null,
 assigned_at timestamptz default now(),
 started_at timestamptz,
 findings text,
 submitted_at timestamptz,
 released_by uuid,
 released_at timestamptz
);
create index research_assignee on roots_private.research(researcher);
revoke all on roots_private.operators, roots_private.research from public,anon,authenticated;

create function roots_private.case_desk(view_as text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); admin boolean;
begin
 select exists(select from roots_private.operators where user_id=actor) into admin;
 if view_as='role' then return to_jsonb(admin); end if;
 if view_as='admin' and admin then
  return jsonb_build_object('requests',coalesce((
   select jsonb_agg(jsonb_build_object('id',r.id,'stage',r.stage,'created_at',r.created_at,
    'district',r.district,'village',r.village,'days',r.days,'question',r.question,
    'family',u.email,'traveller_id',r.traveller_id,'researcher',coalesce(w.researcher,r.host_id),
    'findings',w.findings,'reply',r.reply,'assigned_at',w.assigned_at,'submitted_at',w.submitted_at)
    order by (r.stage='released'),r.created_at desc)
   from public.roots_requests r join auth.users u on u.id=r.traveller_id
   left join roots_private.research w on w.request_id=r.id
  ),'[]'::jsonb),'hosts',coalesce((
   select jsonb_agg(to_jsonb(h)||jsonb_build_object('email',u.email,'scope',s.request_id) order by h.display_name,h.user_id)
   from public.roots_hosts h join auth.users u on u.id=h.user_id
   left join roots_private.test_host_scope s on s.host_id=h.user_id
  ),'[]'::jsonb));
 elsif view_as='host' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'district',r.district,
    'village',r.village,'days',r.days,'created_at',r.created_at,'stage',r.stage,
    'question',r.question,'findings',w.findings) order by w.assigned_at desc)
   from roots_private.research w join public.roots_requests r on r.id=w.request_id
   join public.roots_hosts h on h.user_id=w.researcher and h.district=r.district
   where w.researcher=actor and h.approved and r.stage<>'released'),'[]'::jsonb);
 end if;
 raise insufficient_privilege;
end $$;

create function roots_private.case_action(ticket uuid, action_name text, chosen uuid, body text)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); admin boolean; r public.roots_requests%rowtype; worker uuid;
begin
 select exists(select from roots_private.operators where user_id=actor) into admin;
 if actor is null then return false; end if;
 select * into r from public.roots_requests where id=ticket for update;
 if not found then return false; end if;
 select researcher into worker from roots_private.research where request_id=ticket;
 if action_name='assign' and admin and r.stage='received' and chosen<>r.traveller_id and chosen<>actor then
  perform 1 from public.roots_hosts h where h.user_id=chosen and h.district=r.district
    and h.approved and h.available and not exists(select from roots_private.test_host_scope s
      where s.host_id=chosen and s.request_id<>ticket) for share;
  if not found then return false; end if;
  insert into roots_private.research(request_id,researcher,assigned_by) values(ticket,chosen,actor);
  update public.roots_requests set stage='assigned' where id=ticket;
 elsif action_name in ('start','submit') and actor=worker then
  perform 1 from public.roots_hosts where user_id=actor and approved and district=r.district for share;
  if not found then return false; end if;
  if action_name='start' and r.stage='assigned' then
    update roots_private.research set started_at=now() where request_id=ticket;
    update public.roots_requests set stage='research' where id=ticket;
  elsif action_name='submit' and r.stage='research' and body ~ '[^[:space:]]' and length(body)<=2400 then
    update roots_private.research set findings=btrim(body),submitted_at=now() where request_id=ticket;
    update public.roots_requests set stage='review' where id=ticket;
  else return false; end if;
 elsif action_name='release' and admin and actor<>worker and r.stage='review'
    and body ~ '[^[:space:]]' and length(body)<=2400 then
  update roots_private.research set released_at=now(),released_by=actor where request_id=ticket;
  update public.roots_requests set stage='released',reply=btrim(body),host_id=worker where id=ticket;
 else return false; end if;
 return true;
end $$;

-- Pausing intake must not prevent delivery of work already assigned.
create or replace function roots_private.host_snapshot() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.host_id is null and new.host_id is not null then
   select jsonb_build_object('name',display_name,'languages',languages,'introduction',introduction)
    into strict new.host_card from public.roots_hosts
    where user_id=new.host_id and approved and district=new.district for share;
   new.accepted_at=now();
 end if;
 return new;
end $$;

create function public.case_desk(view_as text) returns jsonb language sql security invoker set search_path=''
as $$ select roots_private.case_desk($1) $$;
create function public.case_action(ticket uuid,action_name text,chosen uuid default null,body text default null)
returns boolean language sql security invoker set search_path=''
as $$ select roots_private.case_action($1,$2,$3,$4) $$;
revoke all on function public.case_desk(text),roots_private.case_desk(text),public.case_action(uuid,text,uuid,text),roots_private.case_action(uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.case_desk(text),roots_private.case_desk(text),public.case_action(uuid,text,uuid,text),roots_private.case_action(uuid,text,uuid,text) to authenticated;
