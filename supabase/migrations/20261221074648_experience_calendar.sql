-- A session belongs to a reviewed listing. Enquiries never consume inventory.
create table roots_private.market_sessions (
 id uuid primary key default gen_random_uuid(),
 experience uuid not null references roots_private.experiences,
 starts_at timestamptz not null,
 seats int not null check(seats between 1 and 30),
 held int not null default 0 check(held between 0 and seats),
 paused boolean not null default false,
 unique(experience,starts_at)
);
alter table roots_private.market_sessions enable row level security;
revoke all on roots_private.market_sessions from public,anon,authenticated;
create policy no_direct_sessions on roots_private.market_sessions for all to anon,authenticated
 using(false) with check(false);
alter table roots_private.experience_requests add column session_id uuid references roots_private.market_sessions;
create index experience_session_requests on roots_private.experience_requests(session_id);

create function roots_private.market_inventory() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',e.id,'title',e.title,'capacity',e.capacity,'minutes',e.minutes,'provider',e.provider,
   'price',e.price,'available',h.available and h.approved and h.district=e.district,
   'sessions',coalesce((select jsonb_agg(to_jsonb(s) order by s.starts_at)
     from roots_private.market_sessions s where s.experience=e.id and s.starts_at>now()),'[]'::jsonb)
 ) order by e.title),'[]'::jsonb)
 from roots_private.experiences e join public.roots_hosts h on h.user_id=e.partner
 where e.published and ((h.approved and e.partner=auth.uid()) or
   exists(select from roots_private.operators where user_id=auth.uid()))
$$;

create function roots_private.market_schedule(listing uuid,starts timestamptz,capacity_limit int,stop_sales boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare offer roots_private.experiences%rowtype; existing roots_private.market_sessions%rowtype;
begin
 select * into offer from roots_private.experiences where id=listing and published for share;
 if not found or auth.uid() is null or (auth.uid()<>offer.partner and
   not exists(select from roots_private.operators where user_id=auth.uid())) then return false; end if;
 -- Serialize schedule edits across all this partner's listings.
 perform 1 from public.roots_hosts h where h.user_id=offer.partner and h.approved and h.district=offer.district
   and not exists(select from roots_private.test_host_scope t where t.host_id=h.user_id) for update;
 if not found or starts is null or not isfinite(starts) or starts<>date_trunc('minute',starts)
   or starts<=clock_timestamp() or starts>now()+interval '365 days'
   or capacity_limit is null or capacity_limit not between 1 and offer.capacity or stop_sales is null then return false; end if;
 select * into existing from roots_private.market_sessions where experience=listing and starts_at=starts for update;
 if existing.held>capacity_limit or (existing.id is null and stop_sales) then return false; end if;
 if not stop_sales and exists(
   select 1 from roots_private.market_sessions s join roots_private.experiences e on e.id=s.experience
   where e.partner=offer.partner and s.id is distinct from existing.id
    and ((e.published and not s.paused) or s.held>0)
    and s.starts_at<starts+offer.minutes*interval '1 minute'
    and s.starts_at+e.minutes*interval '1 minute'>starts) then return false; end if;
 insert into roots_private.market_sessions(experience,starts_at,seats,paused) values(listing,starts,capacity_limit,stop_sales)
 on conflict(experience,starts_at) do update set seats=excluded.seats,paused=excluded.paused;
 return true;
end $$;

create or replace function roots_private.market_list() returns jsonb language sql stable security definer set search_path=''
as $$ select coalesce(jsonb_agg(jsonb_build_object(
 'id',e.id,'district',district,'category',category,'title',title,'locality',locality,
 'provider',provider,'description',description,'languages',languages,'minutes',minutes,
 'capacity',capacity,'price',price,'reviewed_at',reviewed_at,
 'scheduled',exists(select 1 from roots_private.market_sessions s where s.experience=e.id),
 'sessions',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'starts_at',s.starts_at,
   'remaining',s.seats-s.held) order by s.starts_at) from roots_private.market_sessions s
   where s.experience=e.id and not s.paused and s.starts_at>now()),'[]'::jsonb)
 ) order by reviewed_at desc),'[]'::jsonb) from roots_private.active_experiences e $$;

create function roots_private.request_session(listing uuid,visit_day date,party integer,slot uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare offer roots_private.experiences%rowtype; ticket_id uuid; local_time timestamp;
 today date:=(now() at time zone 'Asia/Kolkata')::date; label text;
begin
 if auth.uid() is null or visit_day is null or visit_day<today or visit_day>today+365 or party is null then return null; end if;
 select * into offer from roots_private.active_experiences where id=listing for share;
 if not found or offer.partner=auth.uid() or party not between 1 and offer.capacity then return null; end if;
 label:=to_char(visit_day,'YYYY-MM-DD');
 if slot is not null then
   select starts_at at time zone 'Asia/Kolkata' into local_time from roots_private.market_sessions
     where id=slot and experience=listing and not paused and starts_at>clock_timestamp() and seats-held>=party for share;
   if not found or local_time::date<>visit_day then return null; end if;
   label:=to_char(local_time,'YYYY-MM-DD HH24:MI')||' IST';
 elsif exists(select 1 from roots_private.market_sessions where experience=listing) then return null;
 end if;
 insert into public.roots_requests(traveller_id,district,village,days,question)
 values(auth.uid(),offer.district,left(offer.title,56)||' · '||label,1,
 format('Experience enquiry · %s · %s · %s · %s guests · %s min · ₹%s group estimate. Please confirm availability with the listed partner.',
 offer.provider,offer.locality,label,party,offer.minutes,party*offer.price)) returning id into ticket_id;
 insert into roots_private.experience_requests(ticket,experience,requested_day,guests,session_id)
 values(ticket_id,listing,visit_day,party,slot);
 return ticket_id;
end $$;
create or replace function roots_private.market_request(listing uuid,visit_day date,party integer)
returns uuid language sql security definer set search_path=''
 return roots_private.request_session(listing,visit_day,party,null);

-- Proposals hold seats atomically. Confirmation keeps the existing hold, changes release it.
create function roots_private.session_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare x roots_private.experience_requests%rowtype;
begin
 select * into x from roots_private.experience_requests where ticket=new.request_id for update;
 if not found then return new; end if;
 if tg_op='UPDATE' and old.state in ('proposed','confirmed','visited') then
   if new.state not in ('cancelled','change') and new.visit_at=old.visit_at then return new; end if;
   if x.session_id is not null then
     update roots_private.market_sessions set held=held-x.guests where id=x.session_id;
   end if;
 end if;
 if new.state='proposed' and exists(select 1 from roots_private.market_sessions where experience=x.experience) then
   update roots_private.market_sessions s set held=held+x.guests
     where s.experience=x.experience and starts_at=new.visit_at and not paused and seats-held>=x.guests
     and exists(select 1 from roots_private.active_experiences e where e.id=x.experience)
     returning s.id into x.session_id;
   if not found then raise exception 'Choose an available session'; end if;
   update roots_private.experience_requests set session_id=x.session_id where ticket=x.ticket;
 end if;
 return new;
end $$;
create trigger session_guard after insert or update on public.roots_visits
 for each row execute function roots_private.session_guard();
revoke all on function roots_private.session_guard() from public,anon,authenticated;

create function public.market_inventory() returns jsonb language sql stable security invoker set search_path=''
 return roots_private.market_inventory();
create function public.market_schedule(listing uuid,starts timestamptz,capacity_limit int,stop_sales boolean)
 returns boolean language sql security invoker set search_path=''
 return roots_private.market_schedule(listing,starts,capacity_limit,stop_sales);
create function public.request_session(listing uuid,visit_day date,party integer,slot uuid)
 returns uuid language sql security invoker set search_path=''
 return roots_private.request_session(listing,visit_day,party,slot);
revoke all on function public.market_inventory(),roots_private.market_inventory(),
 public.market_schedule(uuid,timestamptz,int,boolean),roots_private.market_schedule(uuid,timestamptz,int,boolean),
 public.request_session(uuid,date,int,uuid),roots_private.request_session(uuid,date,int,uuid) from public,anon,authenticated;
grant execute on function public.market_inventory(),roots_private.market_inventory(),
 public.market_schedule(uuid,timestamptz,int,boolean),roots_private.market_schedule(uuid,timestamptz,int,boolean),
 public.request_session(uuid,date,int,uuid),roots_private.request_session(uuid,date,int,uuid) to authenticated;

create function roots_private.partner_times() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(x.ticket,jsonb_build_object(
   'selected',x.session_id,'guests',x.guests,'times',coalesce((
      select jsonb_agg(jsonb_build_object('id',s.id,'starts_at',s.starts_at) order by s.starts_at)
      from roots_private.market_sessions s where s.experience=x.experience and not s.paused and s.starts_at>now()
        and s.seats-s.held>=x.guests and e.published and h.available),'[]'::jsonb)
 )),'{}'::jsonb)
 from roots_private.experience_requests x join public.roots_requests r on r.id=x.ticket
 join roots_private.experiences e on e.id=x.experience join public.roots_hosts h on h.user_id=e.partner
 where r.host_id=auth.uid() and e.partner=auth.uid() and h.approved
   and exists(select 1 from roots_private.market_sessions s where s.experience=e.id)
$$;
create function public.partner_times() returns jsonb language sql stable security invoker set search_path=''
 return roots_private.partner_times();
revoke all on function public.partner_times(),roots_private.partner_times() from public,anon,authenticated;
grant execute on function public.partner_times(),roots_private.partner_times() to authenticated;
