begin;
insert into auth.users(id) values ('00000000-0000-4000-a000-000000000001'),('00000000-0000-4000-a000-000000000002'),('00000000-0000-4000-a000-000000000003');
insert into public.roots_hosts(user_id,district,approved) values ('00000000-0000-4000-a000-000000000002','madurai',true);
insert into public.roots_requests(id,traveller_id,district,days) values ('00000000-0000-4000-a000-000000000005','00000000-0000-4000-a000-000000000001','madurai',3);
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-a000-000000000002';
select public.claim_visit('00000000-0000-4000-a000-000000000005');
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
