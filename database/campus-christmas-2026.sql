create or replace function campus_private.campus_christmas_2026_eligible(p_seller uuid,p_at timestamptz)
returns boolean language sql stable security invoker set search_path to '' as $$
 select p_at >= '2026-12-25 00:00:00+02'::timestamptz
    and p_at < '2027-01-01 00:00:00+02'::timestamptz
    and p_seller is not null
    and not exists (
      select 1 from public.campus_orders o
      join public.campus_listings l on l.id=o.listing_id
      where l.seller_id=p_seller and (
       o.status in ('paid','completed') or exists (
        select 1 from public.campus_cash_ledger c where c.order_id=o.id and c.kind='collected'
       )
      )
    );
$$;
revoke all on function campus_private.campus_christmas_2026_eligible(uuid,timestamptz) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.campus_record_cash(p_order uuid, p_receipt text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.campus_orders%rowtype; v_receipt text; v_seller uuid; v_fee numeric;
begin
 if not public.campus_is_staff(array['agent','admin']) then raise exception 'Accès réservé à un agent actif';end if;
 v_receipt=trim(coalesce(p_receipt,''));
 if length(v_receipt)<5 or length(v_receipt)>80 then raise exception 'Numéro de reçu invalide';end if;
 select * into o from public.campus_orders where id=p_order for update;
 if not found or o.agent_id is distinct from auth.uid() or o.status<>'delivery' then raise exception 'Livraison non autorisée';end if;
 if not exists(select 1 from public.campus_inspections where order_id=p_order and result='passed') then raise exception 'Inspection validée manquante';end if;
 select seller_id into strict v_seller from public.campus_listings where id=o.listing_id;
 -- Serialize cash events for the same seller, including concurrent orders.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('campus-seller-cash:'||v_seller::text,0));
 v_fee=o.seller_fee;
 if campus_private.campus_christmas_2026_eligible(v_seller,pg_catalog.clock_timestamp()) then
  v_fee=0;
 end if;
 insert into public.campus_cash_ledger(order_id,recorded_by,kind,amount,currency,receipt_number)
 values(p_order,auth.uid(),'collected',o.product_price+o.delivery_fee,o.currency,v_receipt);
 update public.campus_orders set status='paid',seller_fee=v_fee where id=p_order;
 insert into public.campus_order_events(order_id,actor_id,event_type,note)
 values(p_order,auth.uid(),'cash_collected',v_receipt);
end$function$;
