-- Run as a single transaction. Never commit these temporary accounts or tickets.
begin;
do $$
declare operator_id uuid:=gen_random_uuid(); provider uuid:=gen_random_uuid();
 stranger uuid:=gen_random_uuid(); visitor uuid:=gen_random_uuid(); ticket uuid; kind text;
 study jsonb:='{"finding":"A shared temple name","source":"Private field notes","uncertain":"No household connection"}';
 report jsonb:='{"checked":true,"outcome":"possible","finding":"School name matches","source":"Public map reference","uncertain":"Family connection unconfirmed","next":"Compare old spellings"}';
begin
 insert into auth.users(id) values(operator_id),(visitor),(provider),(stranger);
 insert into roots_private.operators values(operator_id);
 insert into public.roots_hosts(user_id,district,approved,available) values(provider,'madurai',true,true);
 foreach kind in array array['report','assisted'] loop
  perform set_config('request.jwt.claim.sub',visitor::text,true);
  assert public.family_intake(kind,'madurai','Sample','A memory','Find school',2,3,current_date,false) is null;
  ticket:=public.family_intake(kind,'madurai','Sample','A memory','Find school',2,3,current_date,true);
  assert ticket is not null;
  assert not public.case_action(ticket,'assign',provider);
  perform set_config('request.jwt.claim.sub',operator_id::text,true);
  assert public.case_action(ticket,'assign',provider);
  perform set_config('request.jwt.claim.sub',provider::text,true);
  assert public.case_action(ticket,'start');
  assert public.case_action(ticket,'submit',null,study::text);
  assert not public.case_action(ticket,'release',null,report::text);
  perform set_config('request.jwt.claim.sub',visitor::text,true);
  assert public.family_records(array[ticket])->ticket::text->>'report' is null;
  perform set_config('request.jwt.claim.sub',operator_id::text,true);
  begin
    perform public.case_action(ticket,'release',null,'{}');
    raise exception 'Missing evidence allowed';
  exception when raise_exception then if sqlerrm<>'Incomplete research' then raise; end if; end;
  if kind='assisted' then
    begin
      perform public.case_action(ticket,'release',null,report::text);
      raise exception 'Missing itinerary allowed';
    exception when raise_exception then if sqlerrm<>'Plan each requested day' then raise; end if; end;
    report:=report||'{"journey":["Visit the school","Visit the temple"]}'::jsonb;
  end if;
  assert public.case_action(ticket,'release',null,report::text);
  perform set_config('request.jwt.claim.sub',visitor::text,true);
  assert public.family_records(array[ticket])->ticket::text->'report'->>'outcome'='possible';
  assert public.family_records(array[ticket])::text not like '%Private field notes%';
  perform set_config('request.jwt.claim.sub',provider::text,true);
  assert public.family_records(array[ticket])->ticket::text->>'report' is null;
  perform set_config('request.jwt.claim.sub',stranger::text,true);
  assert public.family_records(array[ticket])='{}'::jsonb;
 end loop;
end $$;
select 'Both homecoming paths passed' result;
rollback;
