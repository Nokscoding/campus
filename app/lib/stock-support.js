'use client';
import {useEffect,useState} from 'react';
/* Affiche le choix de quantité seulement si la base connaît le stock (voir stock-query.js). */
export function useStockReady(sb){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  if(!sb)return;let live=true;
  sb.from('campus_listings').select('stock').limit(1).then(({error})=>{if(live)setReady(!error)},()=>{});
  return()=>{live=false};
 },[sb]);
 return ready;
}
