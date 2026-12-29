export const dynamic = 'force-dynamic';
import Link from 'next/link';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import CampusHeader from './components/CampusHeader';
import CampusFooter from './components/CampusFooter';
import CampusChristmasOffer from './components/CampusChristmasOffer';
import HeroWord from './components/HeroWord';
import CampusPromoCarousel from './components/CampusPromoCarousel';
import CategoryRail from './components/CategoryRail';
import CampusFeed from './components/CampusFeed';
import HowItWorks from './components/HowItWorks';
import SellCalculator from './components/SellCalculator';
import {CampusIcon} from './components/CampusIcon';
import {getCategories} from './lib/categories';
import {isChristmasOfferActive} from './lib/christmas-offer';
import './home.css';

const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
async function getListings(category='',search='',seed='initial'){if(!url||!key)return [];try{const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await sb.rpc('campus_discover_listings_v3',{p_search:search,p_category:category,p_sort:'shuffle:'+seed,p_limit:24,p_offset:0});return error?[]:data||[]}catch{return []}}
async function getPromotions(){
 if(!url||!key)return [];
 try{
  const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const now=new Date().toISOString();
  const {data,error}=await sb.from('campus_promotions').select('id,image_url,title,subtitle,badge,button_text,button_url').eq('active',true).or('starts_at.is.null,starts_at.lte.'+now).or('ends_at.is.null,ends_at.gte.'+now).order('sort_order',{ascending:true}).order('created_at',{ascending:false}).limit(16);
  return error?[]:(data||[]);
 }catch{return []}
}
const QUESTIONS=[
 ["Comment vendre un ordinateur d'occasion sur CAMPUS ?","Crée un compte étudiant, ajoute les photos de ton PC, une description précise de son état et le prix demandé. Ton annonce sera publiée après vérification par notre équipe."],
 ["Comment se déroule l'inspection d'un produit ?","Lorsque la commande est acceptée, un agent agréé récupère l'objet et vérifie les points adaptés au type de produit. Un acheteur peut consulter le résultat avant la livraison."],
 ["Quels sont les moyens de paiement ?","Pour cette première version, le règlement est réalisé en espèces lors de la remise du produit sur le campus, avec reçu. Aucun paiement en ligne n'est demandé."],
 ["Combien coûte le service ?","La publication est gratuite. CAMPUS retient 10 % du prix du produit uniquement si la vente est conclue : le vendeur conserve 90 %. Les frais de livraison sont calculés séparément et annoncés à l'acheteur avant sa confirmation, selon le trajet jusqu'au point de remise sur le campus. Pas de livraison à domicile."],
 ["Où se passe la livraison ?","La livraison et la remise des produits s'effectuent sur le campus universitaire, à un point de rendez-vous convenu avec l'équipe CAMPUS. Nous ne proposons pas de livraison à domicile dans cette version."]
];
export default async function Home({searchParams}){
 const query=await searchParams||{};
 const category=typeof query.categorie==='string'?query.categorie:'';
 const search=typeof query.q==='string'?query.q.trim().slice(0,80):'';
 const shuffleSeed=randomUUID(),holiday=isChristmasOfferActive(),filtered=Boolean(search||category);
 const [listings,categories,promotions]=await Promise.all([getListings(category,search,shuffleSeed),getCategories(),getPromotions()]);
 const catalogue=<section className="catalogue" id="catalogue"><CategoryRail categories={categories}/>
  <CampusFeed initialListings={listings} search={search} category={category} categoryOptions={categories.map(x=>x.name)} shuffleSeed={shuffleSeed} variant="home"/></section>;
 return <>
  <CampusChristmasOffer initialActive={holiday}/>
  <CampusHeader night/>
  <main>
   <section className={'home-hero'+(filtered?' is-short':'')} data-night>
    <div className="home-hero-copy">
     <HeroWord/>
     <p>Achète et vends entre étudiants à Lubumbashi. CAMPUS contrôle le produit, te le remet sur ton campus, et tu paies en espèces.</p>
     <form className="home-search" action="/#catalogue" method="get" role="search"><label className="sr-only" htmlFor="hero-query">Rechercher un produit</label><CampusIcon name="search" size={22}/><input id="hero-query" type="search" name="q" placeholder="PC, téléphone, livre…" defaultValue={search}/><button type="submit">Chercher</button></form>
     <div className="home-actions"><Link className="button button-tag" href="/vendre">Mettre en vente</Link><a className="home-link" href="#catalogue">Voir les annonces</a></div>
    </div>
   </section>
   {filtered?<>{catalogue}<CampusPromoCarousel promotions={promotions}/></>:<><CampusPromoCarousel promotions={promotions}/>{catalogue}</>}
   <HowItWorks/>
   <SellCalculator holidayActive={holiday}/>
   <section className="faq" aria-labelledby="faq-title"><h2 id="faq-title">Tout savoir avant d’acheter ou de vendre</h2>
    <div className="faq-list">{QUESTIONS.map(([question,answer])=><details key={question} name="faq"><summary>{question}</summary><p>{answer}</p></details>)}</div></section>
  </main>
  <CampusFooter/>
 </>;
}
