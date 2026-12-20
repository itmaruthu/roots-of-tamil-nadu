-- Test-only INR ledger. Amounts are integer paise. No card data or family clues.
create table roots_private.bookings (
 id uuid primary key default gen_random_uuid(),
 ticket uuid unique not null references public.roots_requests(id) on delete restrict,
 quoted_by uuid not null,
 quoted_at timestamptz not null default now(),
 visit_at timestamptz not null,
 amount integer not null check(amount between 100 and 300000000),
 rate_bps integer not null check(rate_bps between 0 and 10000),
 fee integer generated always as (round(amount::numeric*rate_bps/10000)::integer) stored,
 state text not null default 'quoted' check(state in ('quoted','checkout','paid','cancel_pending','cancelled','refund_due','refunding','refunded')),
 link_id text unique, payment_id text unique, refund_id text unique,
 paid_at timestamptz, cancelled_at timestamptz, refunded_at timestamptz,
 check((paid_at is null)=(payment_id is null)),
 check(state not in ('paid','refund_due','refunding','refunded') or payment_id is not null),
 check(state<>'refunded' or refunded_at is not null)
);
alter table roots_private.bookings enable row level security;
revoke all on roots_private.bookings from public,anon,authenticated,service_role;

create function roots_private.booking_quote(ticket_id uuid,total_paise integer,commission_bps integer)
returns boolean language plpgsql security definer set search_path='' as $$
declare v public.roots_visits%rowtype; expected bigint;
begin
 if not exists(select from roots_private.operators where user_id=auth.uid()) then raise insufficient_privilege; end if;
 select * into v from public.roots_visits where request_id=ticket_id for update;
 if not found or v.state<>'confirmed' or v.visit_at<=now() then return false; end if;
 if not exists(select from public.roots_requests r join public.roots_hosts h on h.user_id=r.host_id
   where r.id=ticket_id and r.stage='released' and h.approved and h.district=r.district
   and auth.uid() not in (r.host_id,r.traveller_id)
   and not exists(select from roots_private.test_host_scope s where s.host_id=h.user_id)) then return false; end if;
 select e.price::bigint*100*x.guests into expected from roots_private.experience_requests x
   join roots_private.experiences e on e.id=x.experience where x.ticket=ticket_id;
 if expected is not null and total_paise<>expected then return false; end if;
 insert into roots_private.bookings(ticket,quoted_by,visit_at,amount,rate_bps)
 values(ticket_id,auth.uid(),v.visit_at,total_paise,commission_bps)
 on conflict(ticket) do nothing;
 return found;
end $$;

create function roots_private.booking_read(tickets uuid[]) returns jsonb
language sql stable security definer set search_path='' as $$
 with account as (select auth.uid() actor,exists(select from roots_private.operators where user_id=auth.uid()) admin)
 select coalesce(jsonb_object_agg(r.id,jsonb_strip_nulls(jsonb_build_object(
  'expected',case when admin then e.price::bigint*x.guests*100 end,
  'id',b.id,'amount',b.amount,'state',b.state,'visit_at',b.visit_at,'paid_at',b.paid_at,
  'refunded_at',b.refunded_at,'cancelled_at',b.cancelled_at,
  'payment_id',case when admin or actor=r.traveller_id then b.payment_id end,
  'refund_id',case when admin or actor=r.traveller_id then b.refund_id end,
  'fee',case when admin or actor=r.host_id then b.fee end,
  'rate_bps',case when admin or actor=r.host_id then b.rate_bps end,
  'earned',case when admin or actor=r.host_id then
   case when b.state='paid' and v.state='completed' then b.amount-b.fee else 0 end end
 ))),'{}'::jsonb)
 from public.roots_requests r join public.roots_visits v on v.request_id=r.id cross join account
 left join roots_private.bookings b on b.ticket=v.request_id
 left join roots_private.experience_requests x on x.ticket=v.request_id
 left join roots_private.experiences e on e.id=x.experience
 where r.id=any(tickets) and (b.id is not null or (admin and v.state='confirmed'))
 and (admin or actor=r.traveller_id or (actor=r.host_id and exists(select from public.roots_hosts h where h.user_id=actor and h.approved)))
$$;

-- Keep the existing visit cancellation process authoritative, including older clients.
create function roots_private.booking_visit() returns trigger
language plpgsql security definer set search_path='' as $$
declare b roots_private.bookings%rowtype;
begin
 select * into b from roots_private.bookings where ticket=new.request_id for update;
 if not found then return new; end if;
 if new.state in ('cancelled','change','proposed') or new.visit_at<>old.visit_at then
   update roots_private.bookings set cancelled_at=now(),state=case state
    when 'quoted' then 'cancelled' when 'checkout' then 'cancel_pending'
    when 'paid' then 'refund_due' else state end where id=b.id;
 end if;
 return new;
end $$;
create trigger booking_visit after update on public.roots_visits
 for each row execute function roots_private.booking_visit();
revoke all on function roots_private.booking_visit() from public,anon,authenticated;

-- Only the Edge Function can bind provider IDs. It validates the caller's token,
-- reads the payment directly from Razorpay and verifies INR, amount and link.
create function roots_private.booking_gateway(bid uuid,actor uuid,op text,external_id text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare b roots_private.bookings%rowtype; admin boolean; owner_id uuid;
begin
 select * into strict b from roots_private.bookings where id=bid for update;
 select traveller_id into owner_id from public.roots_requests where id=b.ticket;
 select exists(select from roots_private.operators where user_id=actor) into admin;
 if op in ('checkout','sync','refund') then
   if actor is null or (actor<>owner_id and not admin) then raise insufficient_privilege; end if;
   if op='checkout' then
     if actor<>owner_id or b.state not in ('quoted','checkout') or b.visit_at<=now()
       or not exists(select from public.roots_requests r join public.roots_hosts h on h.user_id=r.host_id
          where r.id=b.ticket and h.approved and h.district=r.district) then raise insufficient_privilege; end if;
     b.state:='checkout';
   elsif op='refund' and (not admin or b.state not in ('refund_due','refunding','refunded')) then
     raise insufficient_privilege;
   end if;
 elsif op='webhook' then null;
 elsif op='bind' and external_id ~ '^plink_[A-Za-z0-9]+$' and (b.link_id is null or b.link_id=external_id)
   and b.state in ('checkout','cancel_pending') then b.link_id:=external_id;
 elsif op='closed' and b.link_id=external_id and b.state in ('checkout','cancel_pending') then
   if b.state='cancel_pending' then b.state:='cancelled';
   else b.state:='quoted'; b.link_id:=null; b.id:=gen_random_uuid(); end if;
 elsif op='captured' and external_id ~ '^pay_[A-Za-z0-9]+$' and b.link_id is not null
   and (b.payment_id=external_id or b.state in ('checkout','cancel_pending')) then
   if b.payment_id is null then
     b.payment_id:=external_id; b.paid_at:=now();
     b.state:=case when b.cancelled_at is null then 'paid' else 'refund_due' end;
   end if;
 elsif op in ('pending','processed','failed') and external_id ~ '^rfnd_[A-Za-z0-9]+$'
   and b.state in ('refund_due','refunding','refunded') and (b.refund_id is null or b.refund_id=external_id) then
   if b.state<>'refunded' then
     b.refund_id:=external_id;
     b.state:=case op when 'processed' then 'refunded' when 'failed' then 'refund_due' else 'refunding' end;
     if op='processed' then b.refunded_at:=now(); end if;
   end if;
 else raise exception 'Invalid booking transition'; end if;
 if op not in ('sync','refund','webhook') then
   update roots_private.bookings set id=b.id,state=b.state,link_id=b.link_id,payment_id=b.payment_id,
     paid_at=b.paid_at,refund_id=b.refund_id,refunded_at=b.refunded_at where id=bid;
 end if;
 return jsonb_build_object('id',b.id,'amount',b.amount,'state',b.state,'link_id',b.link_id,
    'payment_id',b.payment_id,'refund_id',b.refund_id,'visit_at',b.visit_at);
end $$;
create function public.booking_gateway(bid uuid,actor uuid,op text,external_id text)
 returns jsonb language sql security invoker set search_path=''
 return roots_private.booking_gateway(bid,actor,op,external_id);
create function public.booking_quote(ticket_id uuid,total_paise integer,commission_bps integer)
 returns boolean language sql security invoker set search_path=''
 return roots_private.booking_quote(ticket_id,total_paise,commission_bps);
create function public.booking_read(tickets uuid[]) returns jsonb language sql stable security invoker set search_path=''
 return roots_private.booking_read(tickets);
revoke all on function public.booking_gateway(uuid,uuid,text,text),roots_private.booking_gateway(uuid,uuid,text,text),
 public.booking_read(uuid[]),roots_private.booking_read(uuid[]),public.booking_quote(uuid,integer,integer),
 roots_private.booking_quote(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.booking_gateway(uuid,uuid,text,text),roots_private.booking_gateway(uuid,uuid,text,text) to service_role;
grant execute on function public.booking_read(uuid[]),roots_private.booking_read(uuid[]),
 public.booking_quote(uuid,integer,integer),roots_private.booking_quote(uuid,integer,integer) to authenticated;
