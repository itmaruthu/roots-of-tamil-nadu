-- Private inventory. A new price or partner requires a new reviewed listing.
create table roots_private.experiences (
 id uuid primary key default gen_random_uuid(),
 partner uuid not null references public.roots_hosts(user_id),
 district text not null references public.roots_demand,
 category text not null check(category in ('artisan','cooking','village','culture')),
 title text not null check(length(btrim(title)) between 3 and 60),
 locality text not null check(length(btrim(locality)) between 2 and 48),
 provider text not null check(length(btrim(provider)) between 2 and 60),
 description text not null check(length(btrim(description)) between 12 and 400),
 languages text not null check(length(btrim(languages)) between 2 and 80),
 minutes integer not null check(minutes between 15 and 480),
 capacity integer not null check(capacity between 1 and 30),
 price integer not null check(price between 0 and 100000),
 published boolean not null default true,
 reviewed_by uuid not null,
 reviewed_at timestamptz not null default now()
);
create unique index experience_partner_title on roots_private.experiences(partner,lower(btrim(title))) where published;
create table roots_private.experience_requests (
 ticket uuid primary key references public.roots_requests on delete cascade,
 experience uuid not null references roots_private.experiences,
 requested_day date not null,
 guests integer not null check(guests between 1 and 30)
);
create index experience_tickets on roots_private.experience_requests(experience);
alter table roots_private.experiences enable row level security;
alter table roots_private.experience_requests enable row level security;
revoke all on roots_private.experiences,roots_private.experience_requests from public,anon,authenticated;

create view roots_private.active_experiences with (security_invoker=true) as
 select e.* from roots_private.experiences e join public.roots_hosts h
 on h.user_id=e.partner and h.district=e.district
 where e.published and h.approved and h.available
 and not exists(select from roots_private.test_host_scope s where s.host_id=h.user_id);
revoke all on roots_private.active_experiences from public,anon,authenticated;

create function roots_private.market_list() returns jsonb language sql stable security definer set search_path=''
as $$ select coalesce(jsonb_agg(jsonb_build_object(
 'id',id,'district',district,'category',category,'title',title,'locality',locality,
 'provider',provider,'description',description,'languages',languages,'minutes',minutes,
 'capacity',capacity,'price',price,'reviewed_at',reviewed_at) order by reviewed_at desc),'[]'::jsonb)
 from roots_private.active_experiences $$;

create function roots_private.market_manage(partner_id uuid, details jsonb, retire_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare region text;
begin
 if not exists(select from roots_private.operators where user_id=auth.uid()) then
   raise insufficient_privilege;
 end if;
 if retire_id is not null then
   update roots_private.experiences set published=false where id=retire_id and published;
   return found;
 end if;
 select h.district into region from public.roots_hosts h
 where h.user_id=partner_id and h.approved and h.available
 and not exists(select from roots_private.test_host_scope s where s.host_id=partner_id) for share;
 if not found or details->>'confirmed' is distinct from 'true' then return false; end if;
 insert into roots_private.experiences(partner,district,category,title,locality,provider,description,languages,minutes,capacity,price,reviewed_by)
 values(partner_id,region,details->>'category',btrim(details->>'title'),btrim(details->>'locality'),
 btrim(details->>'provider'),btrim(details->>'description'),btrim(details->>'languages'),
 (details->>'minutes')::integer,(details->>'capacity')::integer,(details->>'price')::integer,auth.uid());
 return true;
end $$;

create function roots_private.market_request(listing uuid, visit_day date, party integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare offer roots_private.experiences%rowtype; ticket_id uuid;
 today date:=(now() at time zone 'Asia/Kolkata')::date;
begin
 if auth.uid() is null or visit_day is null or visit_day<today or visit_day>today+365 or party is null then return null; end if;
 select * into offer from roots_private.active_experiences where id=listing for share;
 if not found or offer.partner=auth.uid() or party not between 1 and offer.capacity then return null; end if;
 insert into public.roots_requests(traveller_id,district,village,days,question)
 values(auth.uid(),offer.district,offer.title||' · '||to_char(visit_day,'YYYY-MM-DD'),1,
 format('Experience enquiry · %s · %s · %s · %s guests · %s min · ₹%s group estimate. Please confirm availability with the listed partner.',
 offer.provider,offer.locality,to_char(visit_day,'YYYY-MM-DD'),party,offer.minutes,party*offer.price))
 returning id into ticket_id;
 insert into roots_private.experience_requests values(ticket_id,listing,visit_day,party);
 return ticket_id;
end $$;

-- Apply to both the new UI and existing case_action clients. No change to family assignments.
create function roots_private.check_experience_partner() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists(select from roots_private.experience_requests r join roots_private.experiences e on e.id=r.experience
           where r.ticket=new.request_id and e.partner<>new.researcher) then
   raise exception 'Partner does not match this experience';
 end if;
 return new;
end $$;
revoke all on function roots_private.check_experience_partner() from public,anon,authenticated;
create trigger check_experience_partner before insert or update of researcher on roots_private.research
for each row execute function roots_private.check_experience_partner();

create function roots_private.market_workspace() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare workspace jsonb;
begin
 workspace:=roots_private.team_workspace();
 return workspace||jsonb_build_object('offers',coalesce((select jsonb_agg(to_jsonb(e) order by reviewed_at desc)
   from roots_private.experiences e where published),'[]'::jsonb),
 'partners',coalesce((select jsonb_object_agg(r.ticket,e.partner) from roots_private.experience_requests r
 join roots_private.experiences e on e.id=r.experience),'{}'::jsonb));
end $$;

-- Parsed SQL wrappers resolve private functions without exposing the private schema.
create function public.market_list() returns jsonb language sql stable security invoker set search_path=''
 return roots_private.market_list();
create function public.market_manage(partner_id uuid,details jsonb,retire_id uuid) returns boolean language sql security invoker set search_path=''
 return roots_private.market_manage(partner_id,details,retire_id);
create function public.market_request(listing uuid,visit_day date,party integer) returns uuid language sql security invoker set search_path=''
 return roots_private.market_request(listing,visit_day,party);
create function public.market_workspace() returns jsonb language sql stable security invoker set search_path=''
 return roots_private.market_workspace();
revoke all on function public.market_manage(uuid,jsonb,uuid),roots_private.market_manage(uuid,jsonb,uuid),
 public.market_request(uuid,date,integer),roots_private.market_request(uuid,date,integer),
 public.market_workspace(),roots_private.market_workspace(),public.market_list(),roots_private.market_list() from public,anon,authenticated;
grant execute on function public.market_manage(uuid,jsonb,uuid),roots_private.market_manage(uuid,jsonb,uuid),
 public.market_request(uuid,date,integer),roots_private.market_request(uuid,date,integer),
 public.market_workspace(),roots_private.market_workspace() to authenticated;
grant execute on function public.market_list(),roots_private.market_list() to anon,authenticated;
