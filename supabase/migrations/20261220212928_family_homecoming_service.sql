-- Keep source notes in the existing private research table. The family receives
-- only a separately written, reviewed report through an owner-scoped function.
create table roots_private.family_services (
 ticket uuid primary key references public.roots_requests on delete cascade,
 service text not null check(service in ('report','assisted')),
 consent_at timestamptz not null default now(),
 report jsonb,
 reviewed_at timestamptz,
 reviewer uuid
);
alter table roots_private.family_services enable row level security;
revoke all on roots_private.family_services from public,anon,authenticated;

create function roots_private.family_intake(kind text,region text,place_hint text,clues text,goal text,
 trip_days integer,guests integer,travel_month date,consent boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid; details text;
begin
 if auth.uid() is null or consent is not true or kind is null or kind not in ('report','assisted')
   or coalesce(length(btrim(place_hint)),0) not between 2 and 80
   or coalesce(length(btrim(clues)),0) not between 5 and 240
   or coalesce(length(btrim(goal)),0) not between 5 and 160 then return null; end if;
 details:=format('Family service · %s%sClues · %s%sGoal · %s',
   case when kind='report' then 'Village report' else 'Assisted journey' end,chr(10),btrim(clues),chr(10),btrim(goal));
 if kind='assisted' then
   if coalesce(trip_days,0) not between 1 and 7 or coalesce(guests,0) not between 1 and 20
     or travel_month is null or travel_month<date_trunc('month',now() at time zone 'Asia/Kolkata')::date then return null; end if;
   details:=details||chr(10)||format('Preferred month · %s · %s travellers',to_char(travel_month,'YYYY-MM'),guests);
 end if;
 insert into public.roots_requests(traveller_id,district,village,days,question)
 values(auth.uid(),region,btrim(place_hint),case when kind='report' then 1 else trip_days end,details)
 returning id into result;
 insert into roots_private.family_services(ticket,service) values(result,kind);
 return result;
end $$;

create function roots_private.family_records(tickets uuid[]) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(f.ticket,jsonb_build_object('service',f.service,
 'reviewed_at',f.reviewed_at,'report',case when r.stage='released' and (r.traveller_id=auth.uid() or
 exists(select from roots_private.operators where user_id=auth.uid())) then f.report end)), '{}')
 from roots_private.family_services f join public.roots_requests r on r.id=f.ticket
 where f.ticket=any(tickets) and (r.traveller_id=auth.uid()
 or exists(select from roots_private.operators where user_id=auth.uid())
 or exists(select from roots_private.research w join public.roots_hosts h on h.user_id=w.researcher
 where w.request_id=f.ticket and h.user_id=auth.uid() and h.approved and h.district=r.district))
$$;

-- Existing case_action locks the ticket and checks the role and stage first.
-- Reject ordinary free-text releases for premium tickets, even from older clients.
create function roots_private.family_review() returns trigger
language plpgsql security definer set search_path='' as $$
declare kind text; payload jsonb; field text; itinerary jsonb;
begin
 if new.stage not in ('review','released') or new.stage=old.stage then return new; end if;
 select service into kind from roots_private.family_services where ticket=new.id;
 if not found then return new; end if;
 if new.stage='review' then
   select findings::jsonb into payload from roots_private.research where request_id=new.id;
 else
   if not exists(select from roots_private.operators where user_id=auth.uid()) or auth.uid()=new.traveller_id then
     raise insufficient_privilege;
   end if;
   payload:=new.reply::jsonb;
 end if;
 foreach field in array array['finding','source','uncertain'] loop
   if jsonb_typeof(payload->field) is distinct from 'string' or
     length(btrim(payload->>field)) not between 5 and 400 or (payload->>field) !~ '[^[:space:]]' then
     raise exception 'Incomplete research'; end if;
 end loop;
 if new.stage='review' then
   update roots_private.research set findings=format('Findings · %s%sSources · %s%sUnresolved · %s',
    payload->>'finding',chr(10),payload->>'source',chr(10),payload->>'uncertain') where request_id=new.id;
   return new;
 end if;
 if payload->'checked' is distinct from 'true'::jsonb or coalesce(payload->>'outcome','') not in ('supported','possible','unresolved')
   or jsonb_typeof(payload->'next') is distinct from 'string' or length(btrim(payload->>'next')) not between 5 and 250 then
   raise exception 'Review incomplete'; end if;
 itinerary:='[]'::jsonb;
 if kind='assisted' then
   itinerary:=payload->'journey';
   if jsonb_typeof(itinerary) is distinct from 'array' or jsonb_array_length(itinerary)<>new.days or
     exists(select from jsonb_array_elements(itinerary) d where jsonb_typeof(d)<>'string' or
       length(btrim(d#>>'{}')) not between 5 and 120 or (d#>>'{}') !~ '[^[:space:]]') then
     raise exception 'Plan each requested day'; end if;
 end if;
 update roots_private.family_services set reviewer=auth.uid(),reviewed_at=now(),
   report=jsonb_build_object('finding',payload->>'finding','source',payload->>'source',
     'uncertain',payload->>'uncertain','next',payload->>'next','outcome',payload->>'outcome','journey',itinerary)
 where ticket=new.id;
 new.reply:='M2P Nexus has reviewed the village report. Sign in as the requesting family to read it.';
 return new;
end $$;
create trigger family_review before update of stage on public.roots_requests
 for each row execute function roots_private.family_review();

create function roots_private.family_visit_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from roots_private.family_services where ticket=new.request_id and service='report') then
   raise exception 'Report only'; end if;
 return new;
end $$;
create trigger family_visit_guard before insert on public.roots_visits for each row execute function roots_private.family_visit_guard();
revoke all on function roots_private.family_review(),roots_private.family_visit_guard() from public,anon,authenticated;

create function public.family_intake(kind text,region text,place_hint text,clues text,goal text,
 trip_days integer,guests integer,travel_month date,consent boolean)
returns uuid language sql security invoker set search_path=''
 return roots_private.family_intake(kind,region,place_hint,clues,goal,trip_days,guests,travel_month,consent);
create function public.family_records(tickets uuid[]) returns jsonb language sql stable security invoker set search_path=''
 return roots_private.family_records(tickets);
revoke all on function public.family_intake(text,text,text,text,text,integer,integer,date,boolean),
 roots_private.family_intake(text,text,text,text,text,integer,integer,date,boolean),
 public.family_records(uuid[]),roots_private.family_records(uuid[]) from public,anon,authenticated;
grant execute on function public.family_intake(text,text,text,text,text,integer,integer,date,boolean),
 roots_private.family_intake(text,text,text,text,text,integer,integer,date,boolean),
 public.family_records(uuid[]),roots_private.family_records(uuid[]) to authenticated;
