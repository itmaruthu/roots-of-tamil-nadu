-- Limit the queue to a projection. Lock the request at the time of acceptance.
drop policy accept_request on public.roots_requests;
revoke update(host_id) on public.roots_requests from authenticated;
alter policy read_requests on public.roots_requests using (
 traveller_id=(select auth.uid()) or
 (host_id=(select auth.uid()) and district in
   (select district from public.roots_hosts where user_id=(select auth.uid()) and approved))
);

create function roots_private.host_queue()
returns table(id uuid,district text,days smallint,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select r.id,r.district,r.days,r.created_at from public.roots_requests r
 join public.roots_hosts h using(district)
 where h.user_id=auth.uid() and h.available and h.approved
 and r.host_id is null and r.traveller_id<>auth.uid() order by r.created_at desc
$$;
create function public.host_queue()
returns table(id uuid,district text,days smallint,created_at timestamptz)
language sql stable security invoker set search_path='' as $$ select * from roots_private.host_queue() $$;

create function roots_private.claim_visit(request uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 update public.roots_requests r set host_id=h.user_id from public.roots_hosts h
 where r.id=request and r.host_id is null and r.traveller_id<>h.user_id
 and h.user_id=auth.uid() and h.district=r.district and h.approved and h.available;
 return found;
end $$;
create function public.claim_visit(request uuid) returns boolean
language sql security invoker set search_path='' as $$ select roots_private.claim_visit($1) $$;

grant usage on schema roots_private to authenticated;
revoke all on function roots_private.host_queue(), public.host_queue(), roots_private.claim_visit(uuid), public.claim_visit(uuid) from public,anon,authenticated;
grant execute on function roots_private.host_queue(), public.host_queue(), roots_private.claim_visit(uuid), public.claim_visit(uuid) to authenticated;

create table public.roots_safety_reports (
 request_id uuid references public.roots_requests on delete cascade,
 reporter uuid default auth.uid(),
 category text not null check(category in ('conduct','money','privacy','other')),
 created_at timestamptz not null default now(),
 primary key(request_id,reporter)
);
alter table public.roots_safety_reports enable row level security;
revoke all on public.roots_safety_reports from public,anon,authenticated;
grant insert(request_id,category) on public.roots_safety_reports to authenticated;
create policy participant_reports on public.roots_safety_reports for insert to authenticated with check (
 reporter=(select auth.uid()) and exists(select from public.roots_requests r
 where r.id=request_id and r.host_id is not null and (select auth.uid()) in (r.traveller_id,r.host_id))
);

-- Never increment public spend from a single transaction.
create or replace function roots_private.visit_totals() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update public.roots_demand set
    scheduled=scheduled+coalesce((new.state in ('confirmed','visited'))::int,0)-coalesce((old.state in ('confirmed','visited'))::int,0),
    completed=completed+coalesce((new.state='completed')::int,0)-coalesce((old.state='completed')::int,0)
  where district=coalesce(new.district,old.district);
  return null;
end $$;
update public.roots_demand set local_inr=0,spend_reports=0 where spend_reports<>0 or local_inr<>0;
create table roots_private.spend_release (
 district text, period date, amount bigint not null, reports integer not null,
 primary key(district,period)
);
revoke all on roots_private.spend_release from public,anon,authenticated;
create function roots_private.publish_spend() returns void
language sql security invoker set search_path='' as $$
 with released as (
  insert into roots_private.spend_release
  select v.district,date_trunc('month',v.completed_at at time zone 'Asia/Kolkata')::date,
    sum(v.local_inr),count(*)::int
  from public.roots_visits v join public.roots_requests r on r.id=v.request_id
  where v.state='completed' and v.local_inr is not null
    and (v.completed_at at time zone 'Asia/Kolkata') <
        date_trunc('month',(now() at time zone 'Asia/Kolkata') - interval '7 days')
  group by 1,2 having count(distinct r.traveller_id)>=5
  on conflict do nothing returning *
 )
 update public.roots_demand d set local_inr=d.local_inr+s.amount,spend_reports=d.spend_reports+s.reports
 from (select district,sum(amount) amount,sum(reports) reports from released group by district) s
 where d.district=s.district
$$;
revoke all on function roots_private.publish_spend() from public,anon,authenticated;
