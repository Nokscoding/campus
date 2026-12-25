'use client';
import Link from 'next/link';
import {useEffect,useMemo,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import CampusProfileShortcut from '../components/CampusProfileShortcut';
import CampusNotificationBell from '../components/CampusNotificationBell';
import LegalLinks from '../components/LegalLinks';
import {CampusIcon} from '../components/CampusIcon';
import './aide.css';

const email='nksserviceshelp@gmail.com';
const QUESTIONS=[
 ['Comment se passe une commande ?','Tu demandes le produit, puis CAMPUS t’envoie les frais et le point de rendez-vous. Après ton accord, un agent récupère et inspecte l’article. Tu le reçois sur le campus et tu paies en espèces.'],
 ['Puis-je être livré chez moi ?','Non. La remise se fait uniquement sur le campus universitaire, au point convenu avec toi.'],
 ['Comment annuler ma demande ?','Va dans Mon compte, puis Achats, et touche « Annuler la demande ». C’est possible tant que CAMPUS n’a pas envoyé les frais. Ensuite, tu peux refuser les frais ou écrire à un agent.'],
 ['Pourquoi mon annonce n’est pas encore visible ?','L’équipe vérifie les photos et la description avant chaque publication. Tu reçois une notification dès que la décision est prise.'],
 ['Combien coûte une vente ?','Publier est gratuit. La commission habituelle est de 10 % sur une vente aboutie, sauf offre en cours.'],
 ['J’ai plusieurs exemplaires, comment faire ?','Indique la quantité en publiant ton annonce. Elle reste en ligne jusqu’au dernier exemplaire. Tu peux changer ton stock à tout moment dans Mon compte, puis Annonces.'],
 ['Mes photos ne s’ajoutent pas, que faire ?','Lis le message affiché sous les photos : il dit laquelle bloque et pourquoi. Si la galerie ne s’ouvre pas, ouvre CAMPUS dans Chrome au lieu de TikTok, Instagram ou WhatsApp.']
];
export default function Help(){
 const sb=useMemo(()=>{const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return u&&k?createClient(u,k):null},[]);
 const [online,setOnline]=useState(false);
 useEffect(()=>{if(!sb)return;let live=true;const check=()=>sb.rpc('campus_support_status').then(({data})=>{if(live)setOnline(Boolean(data?.online))},()=>{});check();const timer=setInterval(check,60000);return()=>{live=false;clearInterval(timer)}},[sb]);
 return <><header className="site-header"><Link href="/" className="brand"><img className="brand-image" src="/brand/campus-clair.webp" width="40" height="40" alt=""/><span>CAMPUS</span></Link><nav><Link href="/" className="nav-explore">Accueil</Link><CampusProfileShortcut/><CampusNotificationBell/></nav></header>
 <main className="help-page">
  <section className="help-hero"><h1>Centre d’aide</h1><p>Écris-nous à tout moment. Si personne n’est connecté, ta question attend l’équipe et tu reçois une notification avec la réponse.</p>
   <button type="button" className="button" onClick={()=>window.dispatchEvent(new Event('campus:support-open'))}><CampusIcon name="help"/>Discuter avec un agent</button>
   <span className={'help-status'+(online?' on':'')}>{online?'Un agent est en ligne':'Équipe absente pour le moment'}</span></section>
  <section className="help-questions"><h2>Questions fréquentes</h2>{QUESTIONS.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
  <section className="help-other"><h2>Autres moyens de nous joindre</h2><div>
   <a href={'https://wa.me/243986410520?text='+encodeURIComponent('Bonjour CAMPUS, j’ai besoin d’aide.')} target="_blank" rel="noopener noreferrer"><strong>WhatsApp</strong><span>+243 986 410 520</span></a>
   <a href={'mailto:'+email+'?subject='+encodeURIComponent('Assistance CAMPUS')}><strong>E-mail</strong><span>{email}</span></a>
   <Link href="/contact?motif=bug#signaler-un-bug"><strong>Signaler un bug</strong><span>Une page ou un bouton ne marche pas</span></Link></div>
   <p>Ne donne jamais ton mot de passe ni un code de connexion, même à un agent.</p></section>
 </main><footer className="footer"><strong>CAMPUS by NKS Services</strong><Link href="/">Retour à CAMPUS</Link><LegalLinks/></footer></>;
}
