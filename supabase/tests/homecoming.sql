-- Run in an isolated SQL transaction as postgres. No signups, emails or persistent writes.
begin;
insert into auth.users(id) values
  ('00000000-0000-4000-a000-000000000001'),
  ('00000000-0000-4000-a000-000000000002'),
  ('00000000-0000-4000-a000-000000000003');
insert into public.roots_hosts(user_id,district,approved) values
  ('00000000-0000-4000-a000-000000000002','madurai',true),
  ('00000000-0000-4000-a000-000000000003','madurai',false);
insert into roots_private.operators values('00000000-0000-4000-a000-000000000003');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-a000-000000000001';
insert into public.roots_requests(district,village,days) values ('madurai','Test village',5);
set local request.jwt.claim.sub = '00000000-0000-4000-a000-000000000003';
do $$
begin
  if exists(select from public.roots_requests) then raise exception 'Unapproved host read requests'; end if;
  begin
    update public.roots_hosts set approved = true where user_id = auth.uid();
    raise exception 'Host could self-approve';
  exception when insufficient_privilege then null;
  end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-a000-000000000002';
do $$
begin
  update public.roots_hosts set display_name='மீனாள்',available=false where user_id=auth.uid();
  if public.case_desk('host')<>'[]'::jsonb then raise exception 'Paused host sees pending'; end if;
  if (select count(*) from public.roots_hosts)<>1 then raise exception 'Host profiles leaked'; end if;
  update public.roots_hosts set available=true where user_id=auth.uid();
  if exists(select from public.roots_requests where village='Test village') then raise exception 'Pending village leaked'; end if;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-a000-000000000003',true);
  declare ticket uuid:=(select (x->>'id')::uuid from jsonb_array_elements(public.case_desk('admin')->'requests') x where x->>'village'='Test village' limit 1);
  begin
    perform public.case_action(ticket,'assign','00000000-0000-4000-a000-000000000002');
    perform set_config('request.jwt.claim.sub','00000000-0000-4000-a000-000000000002',true);
    perform public.case_action(ticket,'start');
    perform public.case_action(ticket,'submit',null,'notes');
    perform set_config('request.jwt.claim.sub','00000000-0000-4000-a000-000000000003',true);
    perform public.case_action(ticket,'release',null,'reply');
  end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-a000-000000000001';
do $$
begin
  if not exists(select from public.roots_requests where host_id = '00000000-0000-4000-a000-000000000002')
    then raise exception 'Traveller cannot see acceptance'; end if;
end $$;
do $$
begin
  if not exists(select from public.roots_requests where traveller_id=auth.uid() and host_card->>'name'='மீனாள்' and accepted_at is not null)
    then raise exception 'Host snapshot missing'; end if;
  if exists(select from public.roots_hosts) then raise exception 'Private host data visible'; end if;
end $$;
set local role anon;
do $$
begin
  if not exists(select from public.roots_demand where district = 'madurai' and accepted >= 1 and available_hosts >= 1)
    then raise exception 'Missing aggregate'; end if;
  begin
    perform 1 from public.roots_requests;
    raise exception 'Anonymous access to request table';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
