-- CAMPUS : stock par annonce, quantité par commande et favoris liés au compte.
-- Écrit à partir des fonctions réellement en service le 25/12/2026. Peut être relancé sans risque.
alter table public.campus_listings add column if not exists stock integer not null default 1;
alter table public.campus_orders add column if not exists quantity integer not null default 1;
do $$ begin
 if not exists(select 1 from pg_constraint where conname='campus_listings_stock_check') then
  alter table public.campus_listings add constraint campus_listings_stock_check check (stock between 0 and 999); end if;
 if not exists(select 1 from pg_constraint where conname='campus_orders_quantity_check') then
  alter table public.campus_orders add constraint campus_orders_quantity_check check (quantity between 1 and 20); end if;
end $$;
comment on column public.campus_listings.stock is 'Unités encore disponibles, hors commandes en cours.';
comment on column public.campus_orders.quantity is 'Nombre d''unités. product_price et seller_fee portent sur le total.';
update public.campus_listings set stock=0 where status in ('reserved','sold') and stock=1;

-- Une annonce peut maintenant avoir plusieurs commandes : le stock remplace l'ancienne limite d'une seule.
drop index if exists public.campus_one_active_order;
create index if not exists campus_orders_listing_idx on public.campus_orders(listing_id,status);

drop function if exists public.campus_request_order(uuid);
create or replace function public.campus_request_order(p_listing uuid,p_quantity integer default 1)
 returns uuid language plpgsql security definer set search_path to '' as $function$
declare v public.campus_listings%rowtype; oid uuid; q integer:=coalesce(p_quantity,1);
begin
 if auth.uid() is null then raise exception 'Connecte-toi pour commander';end if;
 if q not between 1 and 20 then raise exception 'Choisis une quantité entre 1 et 20';end if;
 if not exists(select 1 from public.campus_profiles p where p.user_id=auth.uid() and length(trim(coalesce(p.phone,'')))>=6 and length(trim(coalesce(p.university,'')))>=2)
 then raise exception 'Complète ton profil étudiant (université et téléphone) avant de commander';end if;
 -- Le verrou empêche deux acheteurs de prendre la même dernière unité.
 select * into v from public.campus_listings where id=p_listing for update;
 if not found or v.status<>'published' or v.stock<1 then raise exception 'Produit indisponible';end if;
 if v.seller_id=auth.uid() then raise exception 'Impossible de commander ta propre annonce';end if;
 if exists(select 1 from public.campus_orders o where o.listing_id=p_listing and o.buyer_id=auth.uid() and o.status='requested')
 then raise exception 'Tu as déjà une demande en cours pour ce produit. Retrouve-la dans Mes achats.';end if;
 if v.stock<q then raise exception 'Stock insuffisant : il en reste %',v.stock;end if;
 insert into public.campus_orders(listing_id,buyer_id,quantity,product_price,seller_fee,delivery_fee,currency,status)
 values(p_listing,auth.uid(),q,v.price*q,round(v.price*q*0.10,2),0,v.currency,'requested') returning id into oid;
 update public.campus_listings set stock=stock-q,status=case when stock-q=0 then 'reserved' else status end where id=p_listing;
 insert into public.campus_order_events(order_id,actor_id,event_type,note)
 values(oid,auth.uid(),'requested','En attente de devis de livraison. Pas de paiement immédiat.'||case when q>1 then ' Quantité : '||q else '' end);
 return oid;
end
$function$;
revoke all on function public.campus_request_order(uuid,integer) from public,anon;
grant execute on function public.campus_request_order(uuid,integer) to authenticated,service_role;

-- Une annulation remet les unités en vente.

CREATE OR REPLACE FUNCTION public.campus_buyer_cancel_request(p_order uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.campus_orders%rowtype;
begin
 select * into o from public.campus_orders where id=p_order for update;
 if not found or o.buyer_id<>auth.uid() or o.status not in ('requested','awaiting_confirmation') then raise exception 'Annulation indisponible';end if;
 update public.campus_orders set status='cancelled' where id=p_order;
 update public.campus_listings set stock=least(999,stock+o.quantity),status=case when status='reserved' then 'published' else status end where id=o.listing_id;
 insert into public.campus_order_events(order_id,actor_id,event_type) values(p_order,auth.uid(),'cancelled');
end$function$;

CREATE OR REPLACE FUNCTION public.campus_buyer_confirm_order(p_order uuid, p_accept boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.campus_orders%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentification requise';end if;
 select * into o from public.campus_orders where id=p_order for update;
 if not found or o.buyer_id<>auth.uid() or o.status<>'awaiting_confirmation' then raise exception 'Action impossible';end if;
 if p_accept then
   update public.campus_orders set status='assigned' where id=p_order;
   insert into public.campus_order_events(order_id,actor_id,event_type,note) values(p_order,auth.uid(),'buyer_accepted','Tarif et frais de livraison acceptés');
 else
   update public.campus_orders set status='cancelled' where id=p_order;
   update public.campus_listings set stock=least(999,stock+o.quantity),status=case when status='reserved' then 'published' else status end where id=o.listing_id;
   insert into public.campus_order_events(order_id,actor_id,event_type,note) values(p_order,auth.uid(),'buyer_declined','Offre de livraison refusée');
 end if;
end$function$;

CREATE OR REPLACE FUNCTION public.campus_staff_cancel_order(p_order uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.campus_orders%rowtype;
begin
 if auth.uid() is null or not public.campus_is_staff(array['admin','operations']) then raise exception 'Accès refusé' using errcode='42501'; end if;
 select * into o from public.campus_orders where id=p_order for update;
 if not found or o.status not in ('requested','awaiting_confirmation','assigned','pickup_scheduled') then raise exception 'Annulation indisponible à cette étape'; end if;
 update public.campus_orders set status='cancelled' where id=p_order;
 update public.campus_listings set stock=least(999,stock+o.quantity),status=case when status='reserved' then 'published' else status end where id=o.listing_id;
 insert into public.campus_order_events(order_id,actor_id,event_type,note) values(p_order,auth.uid(),'cancelled','Annulation par l’équipe CAMPUS avant récupération.');
end $function$;

-- « Vendue » seulement quand il n'y a plus de stock ni de commande en cours.

CREATE OR REPLACE FUNCTION public.campus_confirm_delivery(p_order uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.campus_orders%rowtype;
begin
 select * into o from public.campus_orders where id=p_order for update;
 if not found or o.buyer_id<>auth.uid() or o.status<>'paid' then raise exception 'Confirmation indisponible';end if;
 update public.campus_orders set status='completed' where id=p_order;
 perform 1 from public.campus_listings where id=o.listing_id for update;
 update public.campus_listings l set status='sold' where l.id=o.listing_id and l.stock=0 and l.status='reserved'
  and not exists(select 1 from public.campus_orders x where x.listing_id=l.id and x.status not in ('cancelled','completed','disputed'));
 insert into public.campus_order_events(order_id,actor_id,event_type) values(p_order,auth.uid(),'buyer_received');
end$function$;

CREATE OR REPLACE FUNCTION campus_private.campus_order_notifications()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE seller uuid; item text; recipient record; k text; title text; detail text;
BEGIN
 SELECT l.seller_id,LEFT(l.title,100) INTO seller,item
 FROM public.campus_listings AS l WHERE l.id=NEW.listing_id;
 item=coalesce(item,'produit CAMPUS')||CASE WHEN NEW.quantity>1 THEN ' × '||NEW.quantity ELSE '' END;
 IF TG_OP='INSERT' THEN
  INSERT INTO public.campus_notifications(user_id,listing_id,order_id,kind,title,body)
  VALUES (NEW.buyer_id,NEW.listing_id,NEW.id,'order_created','Demande de commande reçue','Ta demande pour « '||item||' » est enregistrée. CAMPUS organise la prise en charge.'),
  (seller,NEW.listing_id,NEW.id,'order_created','Un acheteur souhaite ton produit','Une demande pour « '||item||' » a été reçue. CAMPUS te préviendra avant la récupération.');
  FOR recipient IN SELECT user_id FROM public.campus_staff WHERE active AND role IN ('admin','operations') LOOP
   INSERT INTO public.campus_notifications(user_id,listing_id,order_id,kind,title,body)
   VALUES(recipient.user_id,NEW.listing_id,NEW.id,'order_created','Nouvelle commande à organiser',
    'Un étudiant a commandé « '||item||' ». Affecte un agent et prépare le devis.');
  END LOOP;
  RETURN NEW;
 END IF;
 IF NEW.agent_id IS DISTINCT FROM OLD.agent_id AND NEW.agent_id IS NOT NULL THEN
  INSERT INTO public.campus_notifications(user_id,listing_id,order_id,kind,title,body)
  VALUES(NEW.agent_id,NEW.listing_id,NEW.id,'order_assigned','Nouvelle mission CAMPUS',
   'Tu es affecté à « '||item||' ». Ouvre Mes missions dans l’ERP pour organiser le retrait, l’inspection et la livraison sur le campus.');
 END IF;
 IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW;END IF;
 k=NULL;title=NULL;detail=NULL;
 CASE NEW.status
 WHEN 'awaiting_confirmation' THEN
  k='order_quote';title='Frais de livraison à confirmer';detail='Le devis de « '||item||' » est prêt. Accepte ou refuse dans Mes achats.';
 WHEN 'pickup_scheduled' THEN
  k='order_pickup';title='Retrait programmé';detail='CAMPUS prépare le retrait de « '||item||' ». Reste joignable.';
 WHEN 'collected' THEN
  k='order_collected';title='Produit récupéré';detail='« '||item||' » est récupéré. L’inspection commence bientôt.';
 WHEN 'inspecting' THEN
  k='order_inspecting';title='Inspection en cours';detail='CAMPUS vérifie actuellement « '||item||' ».';
 WHEN 'approved' THEN
  k='order_inspected';title='Produit validé';detail='« '||item||' » a passé l’inspection. Le rapport est disponible dans Mes achats.';
 WHEN 'delivery' THEN
  k='order_delivery';title='Livraison sur le campus';detail='« '||item||' » part pour une remise sur ton campus. Prépare le point de rendez-vous.';
 WHEN 'paid' THEN
  k='order_paid';title='Paiement enregistré';detail='Le paiement de « '||item||' » a été enregistré. Confirme la réception.';
 WHEN 'completed' THEN
  k='order_completed';title='Commande terminée';detail='La réception de « '||item||' » est confirmée. Merci d’avoir utilisé CAMPUS.';
 WHEN 'cancelled' THEN
  k='order_cancelled';title='Commande annulée';detail='La commande de « '||item||' » a été annulée.';
 WHEN 'disputed' THEN
  k='order_disputed';title='Litige sur la commande';detail='Un litige concerne « '||item||' ». L’équipe CAMPUS va examiner la situation.';
 ELSE RETURN NEW;
 END CASE;
 INSERT INTO public.campus_notifications(user_id,listing_id,order_id,kind,title,body)
 VALUES(NEW.buyer_id,NEW.listing_id,NEW.id,k,title,detail);
 IF NEW.status IN ('pickup_scheduled','collected','approved','delivery','paid','completed','cancelled','disputed') THEN
  INSERT INTO public.campus_notifications(user_id,listing_id,order_id,kind,title,body)
  VALUES(seller,NEW.listing_id,NEW.id,k,
   CASE WHEN NEW.status='delivery' THEN 'Ton produit est en livraison'
        WHEN NEW.status='paid' THEN 'Paiement de ta vente reçu'
        ELSE title END,
   CASE WHEN NEW.status='delivery' THEN '« '||item||' » est en route vers le campus.'
        ELSE detail END);
 END IF;
 IF NEW.status IN ('pickup_scheduled','approved','delivery','cancelled','disputed') AND NEW.agent_id IS NOT NULL THEN
  INSERT INTO public.campus_notifications(user_id,listing_id,order_id,kind,title,body)
  VALUES(NEW.agent_id,NEW.listing_id,NEW.id,k,
   CASE WHEN NEW.status='approved' THEN 'Inspection terminée, organise la livraison'
        WHEN NEW.status='delivery' THEN 'Remise sur campus à terminer'
        ELSE title END,
   CASE WHEN NEW.status='approved' THEN '« '||item||' » est prêt pour la livraison sur le campus.'
        WHEN NEW.status='delivery' THEN 'Remets « '||item||' » sur le campus et enregistre le paiement réel.'
        ELSE detail END);
 END IF;
 IF NEW.status IN ('paid','disputed') THEN
  FOR recipient IN SELECT user_id FROM public.campus_staff WHERE active AND role IN ('admin','finance','operations') LOOP
   INSERT INTO public.campus_notifications(user_id,listing_id,order_id,kind,title,body)
   VALUES(recipient.user_id,NEW.listing_id,NEW.id,k,
    CASE WHEN NEW.status='paid' THEN 'Encaissement à contrôler' ELSE 'Litige à traiter' END,
    'Commande pour « '||item||' » : vérifie le dossier dans l’ERP.');
  END LOOP;
 END IF;
 RETURN NEW;
END$function$;

CREATE OR REPLACE FUNCTION public.campus_buyer_receipt(p_order uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o public.campus_orders%rowtype; l public.campus_cash_ledger%rowtype; title text;
begin
 if auth.uid() is null then raise exception 'Connexion requise';end if;
 select * into o from public.campus_orders where id=p_order and buyer_id=auth.uid() and status in ('paid','completed');
 if not found then raise exception 'Reçu indisponible';end if;
 select * into l from public.campus_cash_ledger where order_id=p_order and kind='collected' limit 1;
 if not found then raise exception 'Encaissement non enregistré';end if;
 select x.title into title from public.campus_listings x where x.id=o.listing_id;
 return jsonb_build_object('order_id',o.id,'product',title||case when o.quantity>1 then ' × '||o.quantity else '' end,'quantity',o.quantity,'price',o.product_price,'delivery_fee',o.delivery_fee,'total',l.amount,'currency',o.currency,'receipt',l.receipt_number,'collected_at',l.created_at,'status',o.status);
end$function$;

-- Le vendeur change sa quantité sans repasser par la modération.
create or replace function public.campus_set_stock(p_listing uuid,p_stock integer)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v public.campus_listings%rowtype; s text;
begin
 if auth.uid() is null then raise exception 'Connexion requise';end if;
 if p_stock is null or p_stock not between 1 and 999 then raise exception 'Indique une quantité entre 1 et 999. Pour arrêter la vente, archive ton annonce.';end if;
 select * into v from public.campus_listings where id=p_listing for update;
 if not found or (v.seller_id<>auth.uid() and not public.campus_is_staff(array['admin'])) then raise exception 'Annonce introuvable';end if;
 if v.status not in ('draft','pending','published','rejected','hidden','reserved','sold') then raise exception 'Stock non modifiable pour cette annonce';end if;
 s:=case when v.status in ('reserved','sold') then 'published' else v.status end;
 update public.campus_listings set stock=p_stock,status=s where id=p_listing;
 insert into public.campus_listing_audit(listing_id,actor_id,action,details)
 values(p_listing,auth.uid(),'updated',jsonb_build_object('stock_before',v.stock,'stock_after',p_stock,'previous_status',v.status,'new_status',s));
 return jsonb_build_object('stock',p_stock,'status',s);
end
$function$;
revoke all on function public.campus_set_stock(uuid,integer) from public,anon;
grant execute on function public.campus_set_stock(uuid,integer) to authenticated,service_role;

-- Le catalogue renvoie aussi le stock.
drop function if exists public.campus_discover_listings_v3(text,text,text,text,text,numeric,numeric,text,integer,integer);

CREATE OR REPLACE FUNCTION public.campus_discover_listings_v3(p_search text DEFAULT ''::text, p_category text DEFAULT ''::text, p_university text DEFAULT ''::text, p_faculty text DEFAULT ''::text, p_currency text DEFAULT ''::text, p_min_price numeric DEFAULT NULL::numeric, p_max_price numeric DEFAULT NULL::numeric, p_sort text DEFAULT 'recommended'::text, p_limit integer DEFAULT 24, p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid, title text, description text, category text, price numeric, currency text, images text[], condition text, has_issue boolean, university text, faculty text, same_university boolean, same_faculty boolean, total_count bigint, stock integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with viewer as (
 select p.university from public.campus_profiles p where p.user_id=(select auth.uid()) limit 1
), eligible as (
 select l.id,l.title,l.description,l.category,l.price,l.currency,l.images,l."condition",
 coalesce(l.has_issue,false) as has_issue,s.university,l.created_at,l.stock,
 coalesce(v.university=s.university and v.university is not null,false) as same_university,
 case when v.university=s.university and v.university is not null then 1 else 0 end as match_score
 from public.campus_listings l
 left join public.campus_profiles s on s.user_id=l.seller_id
 left join viewer v on true
 where l.status='published' and l.stock>0
 and (coalesce(p_search,'')='' or l.title ilike '%'||left(p_search,80)||'%')
 and (coalesce(p_category,'')='' or l.category=p_category)
 and (coalesce(p_university,'')='' or s.university=p_university)
 and (coalesce(p_currency,'')='' or l.currency=p_currency)
 and (p_min_price is null or l.price>=p_min_price)
 and (p_max_price is null or l.price<=p_max_price)
), ranked as (
 select e.*,count(*) over () as total_count from eligible e
)
select r.id,r.title,r.description,r.category,r.price,r.currency,r.images,r."condition",
 r.has_issue,r.university,null::text as faculty,r.same_university,false as same_faculty,r.total_count,r.stock
from ranked r
order by
 case when coalesce(p_sort,'recommended')='recommended' then r.match_score end desc nulls last,
 case when p_sort='price_asc' then r.price end asc nulls last,
 case when p_sort='price_desc' then r.price end desc nulls last,
 -- A unique per-visit seed scrambles the entire catalogue before pagination.
 -- Stable id+seed ordering keeps later pages consistent, without duplicate items.
 case when left(coalesce(p_sort,''),8)='shuffle:'
   then md5(r.id::text || ':' || substring(p_sort from 9 for 48))
 end asc nulls last,
 r.created_at desc,r.id desc
limit least(greatest(coalesce(p_limit,24),1),48)
offset least(greatest(coalesce(p_offset,0),0),10000);
$function$;

revoke all on function public.campus_discover_listings_v3(text,text,text,text,text,numeric,numeric,text,integer,integer) from public;
grant execute on function public.campus_discover_listings_v3(text,text,text,text,text,numeric,numeric,text,integer,integer) to anon,authenticated,service_role;

-- Favoris liés au compte : retrouvés sur tous les appareils, visibles par leur propriétaire seulement.
create table if not exists public.campus_favorites(
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 listing_id uuid not null references public.campus_listings(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,listing_id)
);
create index if not exists campus_favorites_listing_idx on public.campus_favorites(listing_id);
alter table public.campus_favorites enable row level security;
revoke all on public.campus_favorites from public,anon,authenticated;
grant select,insert,delete on public.campus_favorites to authenticated;
drop policy if exists campus_favorites_read on public.campus_favorites;
create policy campus_favorites_read on public.campus_favorites for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists campus_favorites_add on public.campus_favorites;
create policy campus_favorites_add on public.campus_favorites for insert to authenticated with check (user_id=(select auth.uid()));
drop policy if exists campus_favorites_remove on public.campus_favorites;
create policy campus_favorites_remove on public.campus_favorites for delete to authenticated using (user_id=(select auth.uid()));
notify pgrst,'reload schema';
