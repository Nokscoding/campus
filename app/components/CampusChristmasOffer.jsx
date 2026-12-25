'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {isChristmasOfferActive} from '../lib/christmas-offer';
import './CampusChristmasOffer.css';
export function useChristmasOffer(initialActive=false){
 const [active,setActive]=useState(initialActive);
 useEffect(()=>{const refresh=()=>setActive(isChristmasOfferActive());refresh();const timer=setInterval(refresh,15000);return()=>clearInterval(timer)},[]);
 return active;
}
export default function CampusChristmasOffer({initialActive=false}){
 const active=useChristmasOffer(initialActive);
 if(!active)return null;
 return <section className="campus-christmas-offer" aria-label="Offre de Noël CAMPUS">
  <div className="campus-christmas-amount"><span aria-hidden="true">✦</span><strong>0 %</strong><small>DE COMMISSION</small></div>
  <div className="campus-christmas-copy"><p className="campus-christmas-kicker">NOËL SUR CAMPUS · 25 — 31 DÉC.</p><h2>Vends. Garde 100 %.</h2><p>Ta toute première vente encaissée avant le 1er janvier te rapporte 100 % du prix du produit.</p><Link className="campus-christmas-terms" href="/conditions-generales#offre-noel">Conditions de l'offre</Link></div>
  <Link href="/vendre" className="campus-christmas-cta">Mettre en vente <span aria-hidden="true">→</span></Link>
 </section>
}
