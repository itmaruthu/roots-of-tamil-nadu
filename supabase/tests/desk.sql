begin;
insert into auth.users(id) values ('00000000-0000-4000-a000-000000000001'),('00000000-0000-4000-a000-000000000002'),('00000000-0000-4000-a000-000000000003');
insert into roots_private.operators values ('00000000-0000-4000-a000-000000000003');
insert into public.roots_hosts(user_id,district,approved) values ('00000000-0000-4000-a000-000000000002','madurai',true);
insert into public.roots_requests(id,traveller_id,district,days,question) values ('00000000-0000-4000-a000-000000000005','00000000-0000-4000-a000-000000000001','madurai',3,'Which street?');
set local role authenticated;
do $$
declare family uuid:='00000000-0000-4000-a000-000000000001'; worker uuid:='00000000-0000-4000-a000-000000000002';
 admin uuid:='00000000-0000-4000-a000-000000000003'; ticket uuid:='00000000-0000-4000-a000-000000000005';
begin
 perform set_config('request.jwt.claim.sub',worker::text,true);
 if public.case_desk('host')<>'[]'::jsonb or public.case_action(ticket,'assign',worker) then raise exception 'Unassigned access'; end if;
 begin
  perform public.case_desk('admin');
  raise exception 'Admin exposure';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',admin::text,true);
 if not public.case_action(ticket,'assign',worker) or public.case_action(ticket,'assign',worker) then raise exception 'Assignment'; end if;
 perform set_config('request.jwt.claim.sub',worker::text,true);
 if public.case_desk('host')->0->>'question' is distinct from 'Which street?' or public.case_desk('host')->0 ? 'family' then raise exception 'Queue'; end if;
 if public.case_action(ticket,'submit',null,'too early') or not public.case_action(ticket,'start') then raise exception 'Start'; end if;
 if not public.case_action(ticket,'submit',null,'private note') or public.case_action(ticket,'release',null,'bypass') then raise exception 'Submission'; end if;
 perform set_config('request.jwt.claim.sub',family::text,true);
 if not exists(select from public.roots_requests where id=ticket and stage='review' and reply is null and host_card is null)
 or public.case_action(ticket,'release',null,'bypass') then raise exception 'Leak'; end if;
 perform set_config('request.jwt.claim.sub',admin::text,true);
 if not exists(select from jsonb_array_elements(public.case_desk('admin')->'requests') x where x->>'id'=ticket::text and x->>'findings'='private note') then raise exception 'Missing draft'; end if;
 if not public.case_action(ticket,'release',null,'reviewed reply') then raise exception 'Release'; end if;
 perform set_config('request.jwt.claim.sub',family::text,true);
 if not exists(select from public.roots_requests where id=ticket and reply='reviewed reply' and host_id=worker) then raise exception 'Delivery'; end if;
end $$;
rollback;
