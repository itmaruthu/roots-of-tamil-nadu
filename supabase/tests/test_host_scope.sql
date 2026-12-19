begin;
insert into auth.users(id) values ('00000000-0000-4000-a000-000000000001'),('00000000-0000-4000-a000-000000000002');
insert into public.roots_hosts(user_id,district,approved) values ('00000000-0000-4000-a000-000000000002','madurai',true);
insert into public.roots_requests(id,traveller_id,district,days,village)
select id::uuid,'00000000-0000-4000-a000-000000000001','madurai',2,id from unnest(array['00000000-0000-4000-a000-000000000003','00000000-0000-4000-a000-000000000004']) id;
insert into roots_private.test_host_scope values ('00000000-0000-4000-a000-000000000002','00000000-0000-4000-a000-000000000003');
insert into auth.users(id) values ('00000000-0000-4000-a000-000000000006');
insert into roots_private.operators values('00000000-0000-4000-a000-000000000006');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-a000-000000000006';
do $$ declare worker uuid:='00000000-0000-4000-a000-000000000002'; begin
 if public.case_action('00000000-0000-4000-a000-000000000004','assign',worker) then raise exception 'Scope failed'; end if;
 if not public.case_action('00000000-0000-4000-a000-000000000003','assign',worker) then raise exception 'Assignment failed'; end if;
end $$;
rollback;
