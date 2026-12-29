export const dynamic = 'force-dynamic';
import {withStock} from '../../lib/stock-query';
import CampusHeader from '../../components/CampusHeader';
import CampusFooter from '../../components/CampusFooter';
import Link from 'next/link';
import {cache} from 'react';
import BuyBar from './BuyBar';
import CategoryIcon from '../../components/CategoryIcon';
import {CampusIcon} from '../../components/CampusIcon';
import {priceText} from '../../lib/price';
import ProductGallery from './ProductGallery';
import {CartButton,FavoriteButton} from '../../components/CampusShelf';import {createClient} from '@supabase/supabase-js';import RequestOrder from './RequestOrder';
const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const getProduct=cache(async function getProduct(id){if(!u||!k||!/^[0-9a-f-]{36}$/i.test(id))return null;try{const sb=createClient(u,k,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await withStock(ok=>sb.from('campus_listings').select('id,title,description,price,currency,category,condition,images,has_issue,issue_details,created_at'+(ok?',stock':'')).eq('status','published').eq('id',id).maybeSingle());return error?null:data}catch{return null}});
export async function generateMetadata({params}){const {id}=await params,p=await getProduct(id);if(!p)return {title:'Produit indisponible',robots:{index:false}};return {title:p.title+' d’occasion à Lubumbashi',description:p.description.slice(0,155),alternates:{canonical:'/produit/'+id},openGraph:{title:p.title+' — CAMPUS',description:p.description.slice(0,155),images:p.images?.[0]?[{url:p.images[0]}]:[]}}}
export default async function Product({params}){const {id}=await params,p=await getProduct(id);return <><CampusHeader/><main className="product-page">{p?<Details p={p}/>:<div className="empty-listings"><CategoryIcon slug="tout" size={72}/><h1>Cette annonce n’est plus disponible</h1><p>Elle a peut-être été réservée, vendue ou retirée par le vendeur.</p><Link href="/#catalogue" className="button">Voir les autres annonces</Link></div>}</main><CampusFooter/></>}
function Details({p}){
 const saved={id:p.id,title:p.title,image:p.images?.[0]||null,price:p.price,currency:p.currency,stock:p.stock??1},price=priceText(p.price,p.currency);
 return <><Link href="/#catalogue" className="back-link"><CampusIcon name="back" size={19}/>Toutes les annonces</Link>
  <div className="product-layout">
   <div className="product-left"><ProductGallery images={p.images||[]} title={p.title}/>
    <section className="description-block"><h2>À propos de ce produit</h2><p>{p.description}</p></section></div>
   <div className="product-right">
    <div className="product-summary"><span className="product-kind">{p.category}</span><h1>{p.title}</h1>
     <div className="product-price"><span className="price-tag">{price}</span>{p.stock>1&&<span className="campus-stock-left">{p.stock} disponibles</span>}</div>
     <p className="product-condition">État déclaré par le vendeur : <strong>{p.condition}</strong></p>
     {p.has_issue?<section className="campus-product-defect" aria-label="Défaut signalé par le vendeur"><strong>Problème signalé par le vendeur</strong><p>{p.issue_details}</p></section>:<p className="campus-product-no-defect">Aucun problème particulier déclaré par le vendeur.</p>}</div>
    <section className="purchase-panel" aria-label="Commander avec CAMPUS">
     <RequestOrder id={p.id} stock={p.stock??1} unitPrice={Number(p.price)} currency={p.currency} title={p.title} image={p.images?.[0]||null} price={price}/>
     <div className="campus-buy"><CartButton label product={saved}/><FavoriteButton label product={saved}/></div>
     <ul className="product-promises">
      <li><CampusIcon name="check"/><span><strong>Annonce vérifiée avant publication</strong>L’état indiqué vient du vendeur, ce n’est pas encore une inspection CAMPUS.</span></li>
      <li><CampusIcon name="search"/><span><strong>Inspection avant la remise</strong>Un agent ou un administrateur CAMPUS récupère et contrôle l’article.</span></li>
      <li><CampusIcon name="home"/><span><strong>Remise sur le campus uniquement</strong>Au point de rendez-vous convenu avec toi, jamais à domicile.</span></li>
      <li><CampusIcon name="cash"/><span><strong>Paiement en espèces, avec reçu</strong>Les frais sont confirmés avant le retrait. Le prix est fixé par le vendeur.</span></li>
     </ul></section>
   </div>
  </div><BuyBar price={price}/></>;
}
