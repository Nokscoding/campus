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
  <strong className="campus-christmas-amount">0 %</strong>
  <p><b>de commission sur ta toute première vente</b> encaissée avant le 1er janvier. <Link href="/conditions-generales#offre-noel">Conditions</Link></p>
  <Link href="/vendre" className="campus-christmas-cta">Mettre en vente</Link>
 </section>
}
