-- Keep account ownership, verification and district under the existing approval process.
alter table public.roots_hosts
  add column display_name text not null default '' check (length(display_name)<=60),
  add column introduction text not null default '' check (length(introduction)<=240),
  add column languages text not null default 'தமிழ்' check (length(languages)<=80),
  add column available boolean not null default true;
grant update(display_name,introduction,languages,available) on public.roots_hosts to authenticated;
create policy manage_own_profile on public.roots_hosts for update to authenticated
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

-- Pausing hides new requests, while keeping already accepted visits visible.
alter policy read_requests on public.roots_requests using (
  traveller_id=(select auth.uid()) or
  (host_id=(select auth.uid()) and district in
    (select district from public.roots_hosts where user_id=(select auth.uid()) and approved)) or
  (host_id is null and district in
    (select district from public.roots_hosts where user_id=(select auth.uid()) and approved and available))
);
alter policy accept_request on public.roots_requests using (
  host_id is null and traveller_id<>(select auth.uid()) and district in
  (select district from public.roots_hosts where user_id=(select auth.uid()) and approved and available)
) with check (host_id=(select auth.uid()));

alter table public.roots_requests add column accepted_at timestamptz, add column host_card jsonb;
create function roots_private.host_snapshot() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if old.host_id is null and new.host_id is not null then
    select jsonb_build_object('name',display_name,'languages',languages,'introduction',introduction)
      into strict new.host_card from public.roots_hosts
      where user_id=new.host_id and approved and available and district=new.district for share;
    new.accepted_at=now();
  end if;
  return new;
end $$;
revoke all on function roots_private.host_snapshot() from public,anon,authenticated;
create trigger host_snapshot before update of host_id on public.roots_requests
  for each row execute function roots_private.host_snapshot();

alter table public.roots_demand add column available_hosts integer not null default 0 check(available_hosts>=0);
update public.roots_demand d set available_hosts=(
  select count(*) from public.roots_hosts h where h.district=d.district and h.approved and h.available
);
create function roots_private.host_coverage() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op <> 'INSERT' and old.approved and old.available then
    update public.roots_demand set available_hosts=available_hosts-1 where district=old.district;
  end if;
  if tg_op <> 'DELETE' and new.approved and new.available then
    update public.roots_demand set available_hosts=available_hosts+1 where district=new.district;
  end if;
  return null;
end $$;
revoke all on function roots_private.host_coverage() from public,anon,authenticated;
create trigger host_coverage after insert or update of district,approved,available or delete on public.roots_hosts
  for each row execute function roots_private.host_coverage();
