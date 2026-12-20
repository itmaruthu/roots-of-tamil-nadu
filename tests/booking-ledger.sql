-- Execute the entire transaction, including rollback, on a test database.
begin;
do $$
declare staff uuid:=gen_random_uuid(); partner uuid:=gen_random_uuid(); buyer uuid:=gen_random_uuid();
 stranger uuid:=gen_random_uuid(); ticket uuid; bid uuid; data jsonb; n integer;
begin
 assert not has_function_privilege('authenticated','public.booking_gateway(uuid,uuid,text,text)','execute');
 assert not has_function_privilege('anon','public.booking_read(uuid[])','execute');
 insert into auth.users(id) values(staff),(buyer),(partner),(stranger);
 insert into roots_private.operators values(staff);
 insert into public.roots_hosts(user_id,district,approved,available) values(partner,'madurai',true,true);
 for n in 1..4 loop
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  insert into public.roots_requests(district,village,days) values('madurai','Fixture '||n,1) returning id into ticket;
  perform set_config('request.jwt.claim.sub',staff::text,true);
  assert public.case_action(ticket,'assign',partner);
  perform set_config('request.jwt.claim.sub',partner::text,true);
  assert public.case_action(ticket,'start');
  assert public.case_action(ticket,'submit',null,'Agreed');
  perform set_config('request.jwt.claim.sub',staff::text,true);
  assert public.case_action(ticket,'release',null,'Ready');
  perform set_config('request.jwt.claim.sub',partner::text,true);
  insert into public.roots_visits(request_id,district,visit_at) values(ticket,'madurai',now()+n*interval '1 day');
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  update public.roots_visits set state='confirmed' where request_id=ticket;
  begin
    perform public.booking_quote(ticket,100,0);
    raise exception 'Buyer could set the price';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',staff::text,true);
  if n=4 then
    insert into roots_private.test_host_scope(host_id,request_id) values(partner,gen_random_uuid());
    assert not public.booking_quote(ticket,125000,1250);
    update roots_private.test_host_scope set request_id=ticket where host_id=partner;
  end if;
  assert public.booking_quote(ticket,125000,1250);
  assert not public.booking_quote(ticket,200000,1000);
  data:=public.booking_read(array[ticket])->ticket::text;
  bid:=(data->>'id')::uuid;
  assert (data->>'fee')::integer=15625;
  perform set_config('request.jwt.claim.sub',stranger::text,true);
  assert public.booking_read(array[ticket])='{}'::jsonb;
  begin
    perform public.booking_gateway(bid,stranger,'checkout',null);
    raise exception 'Not owner';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  assert not ((public.booking_read(array[ticket])->ticket::text) ? 'fee');
  if n=1 then
    update public.roots_visits set state='cancelled' where request_id=ticket;
    assert public.booking_read(array[ticket])->ticket::text->>'state'='cancelled';
    continue;
  end if;
  perform public.booking_gateway(bid,buyer,'checkout',null);
  perform public.booking_gateway(bid,buyer,'bind','plink_test'||n);
  if n=2 then
    update public.roots_visits set state='cancelled' where request_id=ticket;
    assert public.booking_read(array[ticket])->ticket::text->>'state'='cancel_pending';
  end if;
  perform public.booking_gateway(bid,buyer,'captured','pay_test'||n);
  perform public.booking_gateway(bid,buyer,'captured','pay_test'||n);
  if n=4 then
    assert public.booking_read(array[ticket])->ticket::text->>'state'='paid';
    perform set_config('request.jwt.claim.sub',partner::text,true);
    assert not ((public.booking_read(array[ticket])->ticket::text) ? 'payment_id');
    continue;
  end if;
  if n=3 then update public.roots_visits set state='cancelled' where request_id=ticket; end if;
  assert public.booking_read(array[ticket])->ticket::text->>'state'='refund_due';
  begin
    perform public.booking_gateway(bid,buyer,'refund',null);
    raise exception 'Buyer could process refund';
  exception when insufficient_privilege then null; end;
  perform public.booking_gateway(bid,staff,'refund',null);
  perform public.booking_gateway(bid,staff,'pending','rfnd_test'||n);
  perform public.booking_gateway(bid,staff,'processed','rfnd_test'||n);
  perform public.booking_gateway(bid,staff,'processed','rfnd_test'||n);
  assert public.booking_read(array[ticket])->ticket::text->>'state'='refunded';
 end loop;
end $$;
select 'Ledger checks passed' as result;
rollback;
