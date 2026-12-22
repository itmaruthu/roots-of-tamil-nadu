-- Execute in full, including rollback. No invite is sent.
begin;
do $$
declare buyer uuid:=gen_random_uuid(); relative uuid:=gen_random_uuid(); stranger uuid:=gen_random_uuid();
 ticket uuid; invitation uuid; result jsonb; addr text:=relative::text||'@example.invalid';
begin
 assert not has_function_privilege('anon','public.family_room(text,uuid,text)','execute');
 assert not has_table_privilege('authenticated','roots_private.family_memories','select');
 insert into auth.users(id,email,email_confirmed_at) values(buyer,buyer::text||'@example.invalid',now()),(relative,addr,null),(stranger,stranger::text||'@example.invalid',now());
 perform set_config('request.jwt.claim.sub',buyer::text,true);
 ticket:=public.family_intake('report','madurai','Sample','Private clue','Find temple',1,1,null,true);
 assert (public.family_records(array[ticket])->ticket::text->>'indicative_inr')::int=12500;
 invitation:=(public.family_room('invite',ticket,addr)#>>'{}')::uuid;
 assert invitation is not null;
 assert public.family_room('write',ticket,'Our festival')='true'::jsonb;
 perform set_config('request.jwt.claim.sub',stranger::text,true);
 assert public.family_room('join',invitation,null) is null;
 assert public.family_room('read',ticket,null) is null;
 perform set_config('request.jwt.claim.sub',relative::text,true);
 assert public.family_room('join',invitation,null) is null;
 update auth.users set email_confirmed_at=now() where id=relative;
 assert public.family_room('join',invitation,null)=to_jsonb(ticket);
 assert public.family_room('join',invitation,null) is null;
 assert public.family_room('invite',ticket,'third@example.invalid') is null;
 assert public.family_records(array[ticket])='{}'::jsonb;
 result:=public.family_room('read',ticket,null);
 assert result::text not like '%Private clue%' and result::text not like '%@example%' and result::text like '%Our festival%';
 assert public.family_room('delete',ticket,result->'notes'->0->>'id')='false'::jsonb;
 assert public.family_room('write',ticket,'Our river')='true'::jsonb;
 perform set_config('request.jwt.claim.sub',buyer::text,true);
 assert public.family_room('read',ticket,null)::text like '%Our river%';
 assert public.family_room('remove',ticket,invitation::text)='true'::jsonb;
 assert public.family_room('read',ticket,null)::text not like '%Our river%';
 perform set_config('request.jwt.claim.sub',relative::text,true);
 assert public.family_room('read',ticket,null) is null;
 assert public.family_room('write',ticket,'Denied') is null;
end $$;
select 'Room checks passed' result;
rollback;
