-- Only the accepted pair may participate. No visit rows enter the realtime publication.
alter table public.roots_demand
  add column scheduled integer not null default 0 check(scheduled>=0),
  add column completed integer not null default 0 check(completed>=0),
  add column local_inr bigint not null default 0 check(local_inr>=0),
  add column spend_reports integer not null default 0 check(spend_reports>=0);

create table public.roots_visits (
  request_id uuid primary key references public.roots_requests on delete cascade,
  district text not null,
  visit_at timestamptz not null,
  state text not null default 'proposed' check(state in ('proposed','confirmed','visited','completed','change','cancelled')),
  local_inr integer check(local_inr between 0 and 1000000),
  completed_at timestamptz,
  revision integer not null default 1
);
alter table public.roots_visits enable row level security;
revoke all on public.roots_visits from public,anon,authenticated;
grant select,insert(request_id,district,visit_at),update(state,visit_at,local_inr) on public.roots_visits to authenticated;
create policy visit_pair on public.roots_visits for select to authenticated using (
  exists(select 1 from public.roots_requests r where r.id=request_id and (select auth.uid()) in (r.traveller_id,r.host_id))
);
create policy propose_visit on public.roots_visits for insert to authenticated with check (
  exists(select 1 from public.roots_requests r where r.id=request_id and r.host_id=(select auth.uid()) and r.district=roots_visits.district)
);
create policy progress_visit on public.roots_visits for update to authenticated using (
  exists(select 1 from public.roots_requests r where r.id=request_id and (select auth.uid()) in (r.traveller_id,r.host_id))
);

create function roots_private.visit_guard() returns trigger
language plpgsql set search_path='' as $$
declare is_host boolean;
begin
  select r.host_id=auth.uid() into strict is_host from public.roots_requests r
    where r.id=new.request_id and r.district=new.district and r.host_id is not null
    and auth.uid() in (r.host_id,r.traveller_id);
  if tg_op='UPDATE' then
    new.revision:=old.revision+1;
    if new.visit_at<>old.visit_at and new.state<>'proposed' then raise exception 'Time locked'; end if;
    if new.state='completed' and old.state='visited' and not is_host then
      new.completed_at:=clock_timestamp();
      return new;
    end if;
    if new.local_inr is not null then raise exception 'Report only on completion'; end if;
    if new.state='cancelled' and old.state in ('proposed','change','confirmed') then return new; end if;
    if new.state='change' and old.state in ('proposed','confirmed','visited') and not is_host then return new; end if;
    if new.state='confirmed' and old.state='proposed' and not is_host and new.visit_at>clock_timestamp() then return new; end if;
    if new.state='visited' and old.state='confirmed' and is_host and new.visit_at<=clock_timestamp() then return new; end if;
    if old.state not in ('change','proposed','confirmed') then raise exception 'Visit closed'; end if;
  end if;
  if is_host and new.state='proposed' and new.visit_at>clock_timestamp() and new.visit_at<=clock_timestamp()+interval '1 year' then return new; end if;
  raise exception 'Invalid visit action or date';
end $$;
revoke all on function roots_private.visit_guard() from public,anon,authenticated;
create trigger visit_guard before insert or update on public.roots_visits for each row execute function roots_private.visit_guard();

-- Each change also wakes up the existing district subscription for both participants.
create function roots_private.visit_totals() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update public.roots_demand set
    scheduled=scheduled+coalesce((new.state in ('confirmed','visited'))::int,0)-coalesce((old.state in ('confirmed','visited'))::int,0),
    completed=completed+coalesce((new.state='completed')::int,0)-coalesce((old.state='completed')::int,0),
    local_inr=local_inr+coalesce(new.local_inr,0)-coalesce(old.local_inr,0),
    spend_reports=spend_reports+(new.local_inr is not null)::int-(old.local_inr is not null)::int
  where district=coalesce(new.district,old.district);
  return null;
end $$;
revoke all on function roots_private.visit_totals() from public,anon,authenticated;
create trigger visit_totals after insert or update or delete on public.roots_visits for each row execute function roots_private.visit_totals();
