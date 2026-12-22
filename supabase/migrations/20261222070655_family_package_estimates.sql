create or replace function roots_private.family_estimate() returns trigger language plpgsql set search_path='' as $$
begin
 new.indicative_inr:=case new.service when 'report' then 12500 when 'assisted' then 17500 end;
 return new;
end $$;
revoke all on function roots_private.family_estimate() from public,anon,authenticated;
