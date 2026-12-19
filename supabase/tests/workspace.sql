begin;
insert into auth.users(id,email_confirmed_at,email) values
 ('00000000-0000-4000-a000-000000000001',now(),'family@test.invalid'),
 ('00000000-0000-4000-a000-000000000002',now(),'host@test.invalid'),
 ('00000000-0000-4000-a000-000000000003',now(),'operator@test.invalid');
insert into roots_private.operators values ('00000000-0000-4000-a000-000000000003');
insert into public.roots_hosts(user_id,district) values ('00000000-0000-4000-a000-000000000002','madurai');
insert into public.roots_requests(id,traveller_id,district,days) values ('00000000-0000-4000-a000-000000000005','00000000-0000-4000-a000-000000000001','madurai',2);
set local role authenticated;
do $$ declare family uuid:='00000000-0000-4000-a000-000000000001'; worker uuid:='00000000-0000-4000-a000-000000000002';
 admin uuid:='00000000-0000-4000-a000-000000000003'; ticket uuid:='00000000-0000-4000-a000-000000000005';
begin
 perform set_config('request.jwt.claim.sub',worker::text,true);
 begin perform public.team_decision(worker,'approve'); raise exception 'Self approval'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',family::text,true);
 begin perform public.team_workspace(); raise exception 'Family saw console'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',admin::text,true);
 if public.case_action(ticket,'assign',worker) then raise exception 'Unapproved host';end if;
 if not public.team_decision(worker,'approve') then raise exception 'Approval failed';end if;
 if not public.team_decision(family,'family','Check dates',true) then raise exception 'Save failed';end if;
 if not exists(select from jsonb_array_elements(public.team_workspace()->'families') x where x->>'id'=family::text and x->>'note'='Check dates') then raise exception 'Missing note';end if;
 if not public.case_action(ticket,'assign',worker) then raise exception 'Assignment';end if;
 if not public.team_decision(ticket,'unassign') then raise exception 'Return';end if;
 if not public.team_decision(worker,'suspend') then raise exception 'Suspension';end if;
 perform set_config('request.jwt.claim.sub',worker::text,true);
 if public.case_action(ticket,'start') then raise exception 'Stale assignment';end if;
end $$;
rollback;
