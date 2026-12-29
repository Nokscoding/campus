'use client';
import {useEffect,useRef,useState} from 'react';
import {CampusIcon} from './CampusIcon';
import './CampusPromoCarousel.css';

function validHref(raw){
 const value=String(raw||'').trim();
 if(value.startsWith('/')&&!value.startsWith('//'))return value;
 try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)?url.href:null}catch{return null}
}
const clicked=()=>window.dispatchEvent(new CustomEvent('campus:marketing',{detail:{type:'promo_click'}}));
/* Visuels gérés dans l'ERP, affichés en entier. Ils avancent seuls jusqu'à ce qu'on y touche. */
export default function CampusPromoCarousel({promotions=[]}){
 const items=Array.isArray(promotions)?promotions:[];
 const track=useRef(null),touched=useRef(false);
 const [edge,setEdge]=useState({start:true,end:false});
 const step=direction=>{
  const el=track.current,slide=el?.firstElementChild;if(!slide)return;
  const size=slide.getBoundingClientRect().width+parseFloat(getComputedStyle(el).columnGap||0),end=el.scrollWidth-el.clientWidth;
  const next=direction>0&&el.scrollLeft>=end-4?0:Math.round(el.scrollLeft/size+direction)*size;
  el.scrollTo({left:next,behavior:'smooth'});
 };
 useEffect(()=>{
  const el=track.current;if(!el)return;
  const read=()=>setEdge({start:el.scrollLeft<4,end:el.scrollLeft>=el.scrollWidth-el.clientWidth-4});
  read();el.addEventListener('scroll',read,{passive:true});addEventListener('resize',read);
  let visible=false;
  const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting},{threshold:.6});watch.observe(el);
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timer=setInterval(()=>{if(visible&&!still&&!touched.current&&document.visibilityState==='visible')step(1)},5000);
  return()=>{el.removeEventListener('scroll',read);removeEventListener('resize',read);watch.disconnect();clearInterval(timer)};
 },[items.length]);
 if(!items.length)return null;
 const stop=()=>{touched.current=true};
 return <section className="promo" aria-labelledby="promo-title">
  <div className="promo-head"><h2 id="promo-title">À la une</h2>
   {items.length>1&&<div className="promo-arrows"><button type="button" disabled={edge.start} onClick={()=>{stop();step(-1)}} aria-label="Visuel précédent"><CampusIcon name="back"/></button><button type="button" disabled={edge.end} onClick={()=>{stop();step(1)}} aria-label="Visuel suivant"><CampusIcon name="arrow"/></button></div>}</div>
  <div className="promo-track" ref={track} onPointerDown={stop} onKeyDown={stop} onWheel={stop} tabIndex={0} role="group" aria-label="Visuels à la une">
   {items.map((item,i)=>{
    const link=validHref(item.button_url),external=link&&!link.startsWith('/'),badge=item.badge&&item.badge!=='À la une'?item.badge:'';
    const props=link?{href:link,onClick:clicked,...(external?{target:'_blank',rel:'noopener noreferrer'}:{})}:{};
    const Frame=link?'a':'div';
    return <article key={item.id} className="promo-slide">
     <Frame className="promo-picture" {...props}><img src={item.image_url} alt={item.title||'Visuel '+(i+1)+(badge?', '+badge.toLowerCase():'')} width="1536" height="1024" loading={i<2?'eager':'lazy'} decoding="async" draggable={false}/></Frame>
     {(item.title||item.subtitle||badge||(link&&item.button_text))&&<div className="promo-note"><div>{item.title&&<h3>{item.title}</h3>}{item.subtitle&&<p>{item.subtitle}</p>}{badge&&<small>{badge}</small>}</div>
      {link&&item.button_text&&<a {...props}>{item.button_text}<CampusIcon name="arrow" size={17}/></a>}</div>}
    </article>})}
  </div>
 </section>;
}
