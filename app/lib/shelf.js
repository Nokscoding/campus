'use client';
import {useSyncExternalStore} from 'react';
/* Favoris et panier, gardés sur l'appareil. Les prix affichés sont toujours relus dans le catalogue. */
const KEYS={favorites:'campus-favorites-v1',cart:'campus-cart-v1'};
export const LIMITS={favorites:100,cart:15};
const EMPTY=[],cache={},listeners=new Set();
function read(name){
 if(cache[name])return cache[name];
 let list=EMPTY;
 try{const saved=JSON.parse(localStorage.getItem(KEYS[name])||'[]');if(Array.isArray(saved)&&saved.length)list=saved.filter(x=>x&&/^[0-9a-f-]{36}$/i.test(x.id)).slice(0,LIMITS[name])}catch{}
 return cache[name]=list;
}
function write(name,list){
 cache[name]=list;
 try{localStorage.setItem(KEYS[name],JSON.stringify(list))}catch{}
 listeners.forEach(notify=>notify());
}
function subscribe(notify){
 listeners.add(notify);
 const other=event=>{const name=Object.keys(KEYS).find(k=>KEYS[k]===event.key);if(name){delete cache[name];notify()}};
 window.addEventListener('storage',other);
 return()=>{listeners.delete(notify);window.removeEventListener('storage',other)};
}
export const useShelf=name=>useSyncExternalStore(subscribe,()=>read(name),()=>EMPTY);
const announce=detail=>window.dispatchEvent(new CustomEvent('campus:shelf',{detail}));
export function toggleShelf(name,product){
 const list=read(name),has=list.some(x=>x.id===product.id);
 if(has){write(name,list.filter(x=>x.id!==product.id));announce({name,action:'removed'});return false}
 if(list.length>=LIMITS[name]){announce({name,action:'full'});return false}
 const {id,title,image=null,price,currency}=product;
 write(name,[{id,title,image,price:Number(price),currency,at:Date.now()},...list]);announce({name,action:'added'});
 return true;
}
export const removeFromShelf=(name,ids)=>write(name,read(name).filter(x=>!ids.includes(x.id)));
/* Compare avec le catalogue : prix à jour, produits partis signalés. */
export async function refreshShelf(sb,list){
 if(!list.length)return [];
 const {data,error}=await sb.from('campus_listings').select('id,title,price,currency,images,condition,category').eq('status','published').in('id',list.map(x=>x.id));
 if(error)throw error;
 const live=new Map((data||[]).map(x=>[x.id,x]));
 return list.map(x=>{const now=live.get(x.id);return now?{...x,title:now.title,price:Number(now.price),currency:now.currency,image:now.images?.[0]||null,condition:now.condition,oldPrice:x.currency===now.currency&&x.price!==Number(now.price)?x.price:null,available:true}:{...x,available:false}});
}
export const money=(value,currency)=>Number(value).toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+currency;
