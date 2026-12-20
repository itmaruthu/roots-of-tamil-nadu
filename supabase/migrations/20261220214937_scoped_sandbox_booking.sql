-- Sandbox only. Mirror the existing single-request test assignment constraint.
create or replace function roots_private.booking_quote(ticket_id uuid,total_paise integer,commission_bps integer)
returns boolean language plpgsql security definer set search_path='' as $$
declare v public.roots_visits%rowtype; expected bigint;
begin
 if not exists(select from roots_private.operators where user_id=auth.uid()) then raise insufficient_privilege; end if;
 select * into v from public.roots_visits where request_id=ticket_id for update;
 if not found or v.state<>'confirmed' or v.visit_at<=now() then return false; end if;
 if not exists(select from public.roots_requests r join public.roots_hosts h on h.user_id=r.host_id
   where r.id=ticket_id and r.stage='released' and h.approved and h.district=r.district
   and auth.uid() not in (r.host_id,r.traveller_id)
   and not exists(select from roots_private.test_host_scope s where s.host_id=h.user_id and s.request_id<>ticket_id)) then return false; end if;
 select e.price::bigint*100*x.guests into expected from roots_private.experience_requests x
   join roots_private.experiences e on e.id=x.experience where x.ticket=ticket_id;
 if expected is not null and total_paise<>expected then return false; end if;
 insert into roots_private.bookings(ticket,quoted_by,visit_at,amount,rate_bps)
 values(ticket_id,auth.uid(),v.visit_at,total_paise,commission_bps)
 on conflict(ticket) do nothing;
 return found;
end $$;
