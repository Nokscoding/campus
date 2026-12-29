export const dynamic = 'force-dynamic';
import CampusHeader from '../../components/CampusHeader';
import CampusFooter from '../../components/CampusFooter';
import CategoryRail from '../../components/CategoryRail';
import CategoryIcon from '../../components/CategoryIcon';
import {MARK_BOTTOM,MARK_BOX,MARK_TOP} from '../../lib/campus-mark';
import {getCategories} from '../../lib/categories';
import {randomUUID} from 'node:crypto';
import CampusFeed from '../../components/CampusFeed';import {createClient} from '@supabase/supabase-js';import {notFound} from 'next/navigation';
const config={
 ordinateurs:{label:'Ordinateurs',heading:"Ordinateurs d'occasion entre étudiants à Lubumbashi",desc:"Trouve un PC portable d'occasion pour les cours, la programmation, les travaux pratiques ou la bureautique. Les appareils sont inspectés par un agent CAMPUS avant livraison.",keywords:['ordinateur portable occasion Lubumbashi','PC étudiant RDC','laptop étudiant']},
 telephones:{label:'Téléphones',heading:"Téléphones d'occasion pour étudiants à Lubumbashi",desc:"Compare les téléphones proposés par les étudiants : photos réelles, caractéristiques et état déclaré. CAMPUS organise une inspection et la remise du produit avant le paiement en espèces.",keywords:['téléphone occasion Lubumbashi','smartphone étudiant RDC','acheter téléphone occasion']},
 livres:{label:'Livres & cours',heading:"Livres et supports de cours d'occasion",desc:"Cherche des ouvrages universitaires, livres et supports pédagogiques revendus par d'autres étudiants. Donne une seconde vie aux livres dont tu n'as plus besoin.",keywords:['livres universitaires occasion Lubumbashi','manuels étudiants','supports de cours occasion']},
 mode:{label:'Mode',heading:"Vêtements et mode entre étudiants",desc:"Découvre les vêtements et articles de mode d'occasion entre étudiants de Lubumbashi : photos, descriptions et état du produit.",keywords:['vêtements occasion étudiants Lubumbashi','friperie campus RDC']},
 accessoires:{label:'Accessoires',heading:"Accessoires d'occasion sur CAMPUS",desc:"Casques audio, souris, chargeurs, sacoches et autres accessoires pour les études. Explore les annonces de la communauté étudiante.",keywords:['accessoires informatiques occasion Lubumbashi','casque audio étudiant','accessoires étudiants']}
};
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
async function getCategory(slug){
 if(config[slug])return config[slug];
 if(!url||!key)return null;
 try{const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await sb.from('campus_categories').select('name').eq('slug',slug).maybeSingle();
 if(error||!data)return null;
 return {label:data.name,heading:data.name+' entre étudiants',desc:'Découvre les annonces de la catégorie '+data.name+' publiées sur CAMPUS à Lubumbashi.',keywords:[data.name+' occasion Lubumbashi','marketplace étudiants RDC']};
 }catch{return null}
}
async function getData(category,seed){if(!url||!key)return [];try{const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await sb.rpc('campus_discover_listings_v3',{p_category:category,p_sort:'shuffle:'+seed,p_limit:24,p_offset:0});return error?[]:data||[]}catch{return []}}
export function generateStaticParams(){return Object.keys(config).map(slug=>({slug}))}
export async function generateMetadata({params}){const {slug}=await params;const c=await getCategory(slug);if(!c)return {title:'Catégorie inconnue',robots:{index:false}};return {title:c.heading,description:c.desc,keywords:c.keywords,alternates:{canonical:'/categorie/'+slug}}}
export default async function Category({params}){const {slug}=await params,c=await getCategory(slug);if(!c)notFound();const shuffleSeed=randomUUID();const [products,categories]=await Promise.all([getData(c.label,shuffleSeed),getCategories()]);return <><CampusHeader night/><main><section className="category-hero" data-night><div><h1>{c.heading}</h1><p>{c.desc}</p></div><div className="category-mark" aria-hidden="true"><svg viewBox={MARK_BOX}><path d={MARK_TOP}/><path className="is-soft" d={MARK_BOTTOM}/></svg><CategoryIcon slug={slug} size={96}/></div></section><div className="catalogue" id="produits"><CategoryRail categories={categories} current={slug}/><CampusFeed initialListings={products} category={c.label} variant="category" shuffleSeed={shuffleSeed}/></div></main><CampusFooter/></>}
