-- An indicative package price, never a charge or an accepted quote.
alter table roots_private.family_services add column indicative_inr integer;
create function roots_private.family_estimate() returns trigger language plpgsql set search_path='' as $$
begin
 new.indicative_inr:=case new.service when 'report' then 2499 when 'assisted' then 14999 end;
 return new;
end $$;
revoke all on function roots_private.family_estimate() from public,anon,authenticated;
create trigger family_estimate before insert on roots_private.family_services
 for each row execute function roots_private.family_estimate();

create table roots_private.family_members(
 id uuid primary key default gen_random_uuid(),
 ticket uuid not null references roots_private.family_services on delete cascade,
 recipient text not null check(length(recipient) between 5 and 254),
 expires_at timestamptz not null default now()+interval '7 days',
 member uuid references auth.users on delete cascade,
 unique(ticket,recipient),unique(ticket,member)
);
create index family_by_member on roots_private.family_members(member);
create table roots_private.family_memories(
 id uuid primary key default gen_random_uuid(),
 ticket uuid not null references roots_private.family_services on delete cascade,
 author uuid not null references auth.users on delete cascade,
 body text not null check(length(body) between 1 and 800 and body ~ '[^[:space:]]'),
 written_at timestamptz not null default clock_timestamp()
);
create index memories_by_ticket on roots_private.family_memories(ticket,written_at);
create index memories_by_author on roots_private.family_memories(author);
alter table roots_private.family_members enable row level security;
alter table roots_private.family_memories enable row level security;
revoke all on roots_private.family_members,roots_private.family_memories from public,anon,authenticated;
create policy no_direct_members on roots_private.family_members for all to anon,authenticated using(false) with check(false);
create policy no_direct_memories on roots_private.family_memories for all to anon,authenticated using(false) with check(false);

-- Only the applicant and explicitly accepted members may read room notes.
-- Joining needs both the private invitation and its matching verified email.
create function roots_private.family_room(operation text,room_id uuid,entry text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); owner_id uuid; target uuid:=room_id; addr text; removed uuid; code uuid;
begin
 if actor is null then raise insufficient_privilege; end if;
 if operation='list' then
   return coalesce((select jsonb_agg(jsonb_build_object('id',ticket) order by expires_at)
     from roots_private.family_members where member=actor),'[]'::jsonb);
 end if;
 if operation='join' then
   select ticket into target from roots_private.family_members where id=room_id and member is null and expires_at>now();
 end if;
 select r.traveller_id into owner_id from roots_private.family_services f join public.roots_requests r on r.id=f.ticket
   where f.ticket=target for update of f;
 if not found then return null; end if;
 if operation='join' then
   if actor=owner_id then return null; end if;
   update roots_private.family_members m set member=actor where id=room_id and ticket=target
    and member is null and expires_at>clock_timestamp()
    and exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null
      and u.deleted_at is null and lower(u.email)=m.recipient)
    and not exists(select 1 from roots_private.family_members z where z.ticket=target and z.member=actor);
   if not found then return null; end if;
   return to_jsonb(target);
 end if;
 if actor<>owner_id and not exists(select 1 from roots_private.family_members where ticket=target and member=actor)
   then return null; end if;
 if operation='invite' and actor=owner_id then
   addr:=lower(btrim(entry));
   if addr is null or addr !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
     or length(addr) not between 5 and 254 or exists(select 1 from auth.users where id=actor and lower(email)=addr)
     then return null; end if;
   delete from roots_private.family_members where ticket=target and member is null and expires_at<=now();
   if (select count(*) from roots_private.family_members where ticket=target)>=12 then return null; end if;
   insert into roots_private.family_members(ticket,recipient) values(target,addr)
    on conflict(ticket,recipient) do nothing returning id into code;
   return to_jsonb(code);
 elsif (operation='remove' and actor=owner_id) or (operation='leave' and actor<>owner_id) then
   delete from roots_private.family_members where ticket=target and
     (case when actor=owner_id then id=entry::uuid else member=actor end) returning member into removed;
   if not found then return null; end if;
   delete from roots_private.family_memories where ticket=target and author=removed;
   return 'true'::jsonb;
 elsif operation='write' then
   if coalesce(length(btrim(entry)),0) not between 1 and 800 or entry !~ '[^[:space:]]'
     or (select count(*) from roots_private.family_memories where ticket=target)>=100 then return null; end if;
   insert into roots_private.family_memories(ticket,author,body) values(target,actor,btrim(entry));
   return 'true'::jsonb;
 elsif operation='delete' then
   delete from roots_private.family_memories where ticket=target and id=entry::uuid and (actor=owner_id or author=actor);
   return to_jsonb(found);
 elsif operation='read' then
   return jsonb_build_object('owner',actor=owner_id,
     'members',case when actor=owner_id then coalesce((select jsonb_agg(jsonb_build_object(
       'id',id,'email',recipient,'accepted',member is not null,'expires',expires_at) order by expires_at)
       from roots_private.family_members where ticket=target),'[]'::jsonb) end,
     'notes',coalesce((select jsonb_agg(jsonb_build_object('id',id,'body',body,'mine',author=actor,
       'byOwner',author=owner_id,'at',written_at) order by written_at)
       from roots_private.family_memories where ticket=target),'[]'::jsonb));
 end if;
 return null;
end $$;
create function public.family_room(operation text,room_id uuid,entry text)
 returns jsonb language sql security invoker set search_path=''
 return roots_private.family_room(operation,room_id,entry);
revoke all on function public.family_room(text,uuid,text),roots_private.family_room(text,uuid,text) from public,anon,authenticated;
grant execute on function public.family_room(text,uuid,text),roots_private.family_room(text,uuid,text) to authenticated;

create or replace function roots_private.family_records(tickets uuid[]) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(f.ticket,jsonb_build_object('service',f.service,
 'indicative_inr',case when r.traveller_id=auth.uid() or exists(select from roots_private.operators where user_id=auth.uid()) then f.indicative_inr end,
 'milestones',case when r.traveller_id=auth.uid() then jsonb_build_array(r.created_at,w.assigned_at,w.started_at,w.submitted_at,f.reviewed_at) end,
 'reviewed_at',f.reviewed_at,'report',case when r.stage='released' and (r.traveller_id=auth.uid() or
 exists(select from roots_private.operators where user_id=auth.uid())) then f.report end)), '{}')
 from roots_private.family_services f join public.roots_requests r on r.id=f.ticket
 left join roots_private.research w on w.request_id=r.id where f.ticket=any(tickets) and (r.traveller_id=auth.uid()
 or exists(select from roots_private.operators where user_id=auth.uid())
 or exists(select from roots_private.research w join public.roots_hosts h on h.user_id=w.researcher
 where w.request_id=f.ticket and h.user_id=auth.uid() and h.approved and h.district=r.district))
$$;
