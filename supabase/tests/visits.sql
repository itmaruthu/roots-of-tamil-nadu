begin;
insert into auth.users(id) values ('00000000-0000-4000-a000-000000000001'),('00000000-0000-4000-a000-000000000002'),('00000000-0000-4000-a000-000000000003');
insert into public.roots_hosts(user_id,district,approved) values ('00000000-0000-4000-a000-000000000002','madurai',true);
insert into public.roots_requests(id,traveller_id,district,days) values ('00000000-0000-4000-a000-000000000005','00000000-0000-4000-a000-000000000001','madurai',3);
update public.roots_requests set question='Which street?' where id='00000000-0000-4000-a000-000000000005';
insert into roots_private.operators values('00000000-0000-4000-a000-000000000003');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-a000-000000000002';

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
set local request.jwt.claim.sub='00000000-0000-4000-a000-000000000002';
insert into public.roots_visits(request_id,district,visit_at) values ('00000000-0000-4000-a000-000000000005','madurai',clock_timestamp()+interval '1 second');
do $$ begin
  begin
    update public.roots_visits set state='confirmed';
    raise exception 'Host self-confirmed';
  exception when raise_exception then if sqlerrm<>'Invalid visit action or date' then raise; end if; end;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-a000-000000000003';
do $$ begin
 begin
  insert into public.roots_safety_reports(request_id,category) values ('00000000-0000-4000-a000-000000000005','conduct');
  raise exception 'Outsider filed a report';
 exception when insufficient_privilege then null; end;
 if exists(select from public.roots_visits) then raise exception 'Other user read visit'; end if; end $$;
set local request.jwt.claim.sub='00000000-0000-4000-a000-000000000001';
update public.roots_visits set state='confirmed';
set local request.jwt.claim.sub='00000000-0000-4000-a000-000000000002';
do $$ begin
  begin
    update public.roots_visits set state='visited';
    raise exception 'Early completion';
  exception when raise_exception then if sqlerrm<>'Invalid visit action or date' then raise; end if; end;
end $$;
select pg_sleep(1.1);
update public.roots_visits set state='visited';
set local request.jwt.claim.sub='00000000-0000-4000-a000-000000000001';
update public.roots_visits set state='completed',local_inr=1200;
do $$ begin
 if not exists(select from public.roots_visits where revision=4 and completed_at is not null) or
 not exists(select from public.roots_demand where district='madurai' and completed>0 and local_inr=0 and spend_reports=0) then raise exception 'Missing impact'; end if;
end $$;
insert into public.roots_safety_reports(request_id,category) values ('00000000-0000-4000-a000-000000000005','privacy');
do $$ begin
 begin
  perform 1 from public.roots_safety_reports;
  raise exception 'Client read safety reports';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
