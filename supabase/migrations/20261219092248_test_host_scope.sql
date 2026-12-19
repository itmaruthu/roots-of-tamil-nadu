-- Scope a test host to one request. A deleted request never widens access.
-- No FK to the request, so the restriction remains until the test host is removed.
create table roots_private.test_host_scope (
  host_id uuid primary key references public.roots_hosts(user_id) on delete cascade,
  request_id uuid not null
);
revoke all on roots_private.test_host_scope from public,anon,authenticated;

create or replace function roots_private.host_queue()
returns table(id uuid,district text,days smallint,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select r.id,r.district,r.days,r.created_at from public.roots_requests r
 join public.roots_hosts h using(district)
 where h.user_id=auth.uid() and h.available and h.approved
 and r.host_id is null and not exists (
   select 1 from roots_private.test_host_scope scope
   where scope.host_id=h.user_id and scope.request_id<>r.id
 ) and r.traveller_id<>auth.uid() order by r.created_at desc
$$;
create or replace function roots_private.claim_visit(request uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 update public.roots_requests r set host_id=h.user_id from public.roots_hosts h
 where r.id=request and r.host_id is null and not exists (
   select 1 from roots_private.test_host_scope scope
   where scope.host_id=h.user_id and scope.request_id<>r.id
 ) and r.traveller_id<>h.user_id
 and h.user_id=auth.uid() and h.district=r.district and h.approved and h.available;
 return found;
end $$;
