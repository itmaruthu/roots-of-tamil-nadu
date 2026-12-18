create schema if not exists roots_private;
revoke all on schema roots_private from public, anon, authenticated;

create table public.roots_demand (
  district text primary key,
  pending integer not null default 0 check (pending >= 0),
  accepted integer not null default 0 check (accepted >= 0)
);

insert into public.roots_demand (district) values
  ('ariyalur'),
  ('chengalpattu'),
  ('chennai'),
  ('coimbatore'),
  ('cuddalore'),
  ('dharmapuri'),
  ('dindigul'),
  ('erode'),
  ('kallakurichi'),
  ('kancheepuram'),
  ('kanniyakumari'),
  ('karur'),
  ('krishnagiri'),
  ('madurai'),
  ('mayiladuthurai'),
  ('nagapattinam'),
  ('namakkal'),
  ('nilgiris'),
  ('perambalur'),
  ('pudukkottai'),
  ('ramanathapuram'),
  ('ranipet'),
  ('salem'),
  ('sivaganga'),
  ('tenkasi'),
  ('thanjavur'),
  ('theni'),
  ('thoothukudi'),
  ('tiruchirappalli'),
  ('tirunelveli'),
  ('tirupathur'),
  ('tiruppur'),
  ('tiruvallur'),
  ('tiruvannamalai'),
  ('tiruvarur'),
  ('vellore'),
  ('viluppuram'),
  ('virudhunagar');

-- Only an operator can approve a host. An application never confers access.
create table public.roots_hosts (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  district text not null references public.roots_demand,
  approved boolean not null default false,
  applied_at timestamptz not null default now()
);
create index roots_hosts_district on public.roots_hosts(district);

create table public.roots_requests (
  id uuid primary key default gen_random_uuid(),
  traveller_id uuid not null default auth.uid() references auth.users on delete cascade,
  district text not null references public.roots_demand,
  village text not null default '' check (length(village) <= 80),
  days smallint not null check (days between 1 and 30),
  host_id uuid references public.roots_hosts on delete restrict,
  created_at timestamptz not null default now(),
  check (host_id <> traveller_id)
);
create index roots_traveller on public.roots_requests(traveller_id, created_at desc);
create index roots_inbox on public.roots_requests(district, created_at desc) where host_id is null;
create index roots_assigned on public.roots_requests(host_id);
create unique index roots_one_pending on public.roots_requests(traveller_id, district, lower(trim(village))) where host_id is null;

alter table public.roots_hosts enable row level security;
alter table public.roots_requests enable row level security;
alter table public.roots_demand enable row level security;
revoke all on public.roots_hosts, public.roots_requests, public.roots_demand from public, anon, authenticated;
grant select on public.roots_demand to anon, authenticated;
grant select, insert(district) on public.roots_hosts to authenticated;
grant select, insert(district,village,days), update(host_id) on public.roots_requests to authenticated;

create policy district_totals on public.roots_demand for select to anon, authenticated using (true);
create policy own_host on public.roots_hosts for select to authenticated using (user_id = (select auth.uid()));
create policy apply_host on public.roots_hosts for insert to authenticated
  with check (user_id = (select auth.uid()) and not approved);
create policy submit_request on public.roots_requests for insert to authenticated
  with check (traveller_id = (select auth.uid()) and host_id is null);
create policy read_requests on public.roots_requests for select to authenticated using (
  traveller_id = (select auth.uid()) or (
    (host_id is null or host_id = (select auth.uid())) and
    district in (select district from public.roots_hosts where user_id = (select auth.uid()) and approved)
  )
);
-- The old row must be unclaimed, and the only writable column is host_id.
create policy accept_request on public.roots_requests for update to authenticated
  using (host_id is null and traveller_id <> (select auth.uid()) and
         district in (select district from public.roots_hosts where user_id = (select auth.uid()) and approved))
  with check (host_id = (select auth.uid()));

-- Increment in the same transaction as the request, never publish family data to the dashboard.
create function roots_private.sync_demand() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then
    update public.roots_demand set pending = pending - (old.host_id is null)::int,
      accepted = accepted - (old.host_id is not null)::int where district = old.district;
  end if;
  if tg_op <> 'DELETE' then
    update public.roots_demand set pending = pending + (new.host_id is null)::int,
      accepted = accepted + (new.host_id is not null)::int where district = new.district;
  end if;
  return null;
end;
$$;
revoke all on function roots_private.sync_demand() from public, anon, authenticated;
create trigger roots_demand_changed after insert or update or delete on public.roots_requests
  for each row execute function roots_private.sync_demand();
alter publication supabase_realtime add table public.roots_demand;
