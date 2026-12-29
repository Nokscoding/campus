'use client';
import {useEffect,useState} from 'react';
/* Sur téléphone, le prix et le bouton restent sous le pouce tant que le vrai bouton n'est pas à l'écran. */
export default function BuyBar({price}){
 const [shown,setShown]=useState(true);
 useEffect(()=>{
  const root=document.documentElement;root.dataset.dock='buy';
  const button=document.querySelector('.campus-order-button');if(!button)return;
  const watch=new IntersectionObserver(([entry])=>{setShown(!entry.isIntersecting);if(entry.isIntersecting)delete root.dataset.dock;else root.dataset.dock='buy'});watch.observe(button);
  return()=>{watch.disconnect();if(root.dataset.dock==='buy')delete root.dataset.dock};
 },[]);
 return <div className={'buybar'+(shown?'':' is-away')} inert={!shown}><span className="price-tag">{price}</span><button type="button" className="button" onClick={()=>window.dispatchEvent(new Event('campus:order'))}>Demander ce produit</button></div>;
}
