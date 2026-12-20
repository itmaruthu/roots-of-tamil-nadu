-- Isolated synthetic accounts, offers and requests. Never commit test fixtures.
begin;
do $$
declare operator_id uuid:=gen_random_uuid(); provider uuid:=gen_random_uuid();
 other_host uuid:=gen_random_uuid(); visitor uuid:=gen_random_uuid(); listing uuid; ticket uuid;
 visit_day date:=(now() at time zone 'Asia/Kolkata')::date+7;
 details jsonb:='{"confirmed":true,"title":"Test studio","category":"artisan","provider":"Test partner","locality":"Madurai","description":"Sample demonstration","languages":"Tamil","minutes":60,"capacity":4,"price":500}';
begin
 insert into auth.users(id) values(operator_id),(visitor),(provider),(other_host);
 insert into roots_private.operators values(operator_id);
 insert into public.roots_hosts(user_id,district,approved,available) values(provider,'madurai',false,true),(other_host,'madurai',true,true);
 perform set_config('request.jwt.claim.sub',visitor::text,true);
 begin
  perform public.market_manage(provider,details,null);
  raise exception 'Visitor could publish';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',operator_id::text,true);
 assert not public.market_manage(provider,details,null);
 update public.roots_hosts set approved=true where user_id=provider;
 assert public.market_manage(provider,details,null);
 select id into strict listing from roots_private.experiences where reviewed_by=operator_id;
 assert public.market_list() @> jsonb_build_array(jsonb_build_object('id',listing));
 perform set_config('request.jwt.claim.sub',visitor::text,true);
 assert public.market_request(listing,visit_day,5) is null;
 assert public.market_request(listing,visit_day-10,2) is null;
 ticket:=public.market_request(listing,visit_day,2);
 assert ticket is not null;
 begin
  perform public.market_request(listing,visit_day,2);
  raise exception 'Duplicate request';
 exception when unique_violation then null; end;
 perform set_config('request.jwt.claim.sub',operator_id::text,true);
 assert public.market_workspace()->'partners'->>ticket::text=provider::text;
 begin
  perform public.case_action(ticket,'assign',other_host);
  raise exception 'Wrong partner allowed';
 exception when raise_exception then
  if sqlerrm <> 'Partner does not match this experience' then raise; end if;
 end;
 assert public.case_action(ticket,'assign',provider);
 perform set_config('request.jwt.claim.sub',provider::text,true);
 assert public.case_action(ticket,'start');
 assert public.case_action(ticket,'submit',null,'Available');
 perform set_config('request.jwt.claim.sub',operator_id::text,true);
 assert public.case_action(ticket,'release',null,'Date available');
 update public.roots_hosts set available=false where user_id=provider;
 assert not (public.market_list() @> jsonb_build_array(jsonb_build_object('id',listing)));
 assert public.market_manage(null,null,listing);
 update public.roots_hosts set available=true where user_id=provider;
 assert public.market_request(listing,visit_day+1,1) is null;
end $$;
select 'Marketplace checks passed' result;
rollback;
