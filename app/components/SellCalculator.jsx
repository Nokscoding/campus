'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useChristmasOffer} from './CampusChristmasOffer';
import {computeSellerProceeds} from './SellerCommissionPreview';
import {CampusIcon} from './CampusIcon';
import {priceText} from '../lib/price';

const EXAMPLES=[['Un livre',5],['Un téléphone',120],['Un ordinateur',300]];
export default function SellCalculator({holidayActive=false}){
 const [price,setPrice]=useState(120),holiday=useChristmasOffer(holidayActive);
 const tag=useRef(null),last=useRef(120),{commission,net}=computeSellerProceeds(price);
 // L'étiquette se balance dans le sens où le prix a bougé.
 useEffect(()=>{
  const delta=price-last.current;last.current=price;
  if(!delta||!tag.current?.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const angle=Math.max(-15,Math.min(15,delta*.6+Math.sign(delta)*4));
  tag.current.animate([{transform:`rotate(${-angle}deg)`},{transform:`rotate(${angle*.55}deg)`,offset:.35},{transform:`rotate(${-angle*.25}deg)`,offset:.65},{transform:'rotate(0deg)'}],{duration:900,easing:'ease-out'});
 },[price]);
 return <section className="sell" aria-labelledby="sell-title">
  <div className="sell-copy"><h2 id="sell-title">Ce que tu n’utilises plus peut servir à quelqu’un</h2>
   <p>Un ancien PC, des livres, un téléphone ? Publier est gratuit. CAMPUS retient 10 % seulement si la vente aboutit.</p>
   <Link href="/vendre" className="button button-tag">Commencer à vendre</Link></div>
  <div className="sell-calc">
   <div className="sell-tag" ref={tag}><i aria-hidden="true"/><span>Ton prix</span><strong>{priceText(price)}</strong></div>
   <label htmlFor="sell-price">Fais glisser pour choisir un prix</label>
   <input id="sell-price" type="range" min="1" max="600" step="1" value={price} style={{'--p':((price-1)/599*100)+'%'}} aria-valuetext={price+' dollars'} onChange={e=>setPrice(Number(e.target.value))}/>
   <div className="sell-examples">{EXAMPLES.map(([label,value])=><button type="button" key={label} aria-pressed={price===value} onClick={()=>setPrice(value)}>{label}</button>)}</div>
   <p className="sell-net" aria-live="polite">Tu reçois <strong>{priceText(net)}</strong><small>{priceText(commission)} de commission pour CAMPUS</small></p>
   {holiday&&<p className="sell-holiday"><CampusIcon name="tag" size={19}/><span>Offre de Noël : si c’est ta toute première vente et qu’elle est encaissée avant le 1er janvier, tu reçois <b>{priceText(price)}</b>.</span></p>}
  </div>
 </section>;
}
