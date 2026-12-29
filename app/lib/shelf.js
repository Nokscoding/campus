'use client';
import {useSyncExternalStore} from 'react';
import {withStock} from './stock-query';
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
 if(name==='favorites')mirrorFavorite(product.id,!has&&list.length<LIMITS.favorites);
 if(has){write(name,list.filter(x=>x.id!==product.id));announce({name,action:'removed'});return false}
 if(list.length>=LIMITS[name]){announce({name,action:'full'});return false}
 const {id,title,image=null,price,currency,stock=1,quantity=1}=product;
 write(name,[{id,title,image,price:Number(price),currency,stock,quantity,at:Date.now()},...list]);announce({name,action:'added'});
 return true;
}
export const removeFromShelf=(name,ids)=>write(name,read(name).filter(x=>!ids.includes(x.id)));
export const setCartQuantity=(id,quantity)=>write('cart',read('cart').map(x=>x.id===id?{...x,quantity}:x));
/* Compare avec le catalogue : prix à jour, produits partis signalés. */
export async function refreshShelf(sb,list){
 if(!list.length)return [];
 const {data,error}=await withStock(ok=>sb.from('campus_listings').select('id,title,price,currency,images,condition,category'+(ok?',stock':'')).eq('status','published').in('id',list.map(x=>x.id)));
 if(error)throw error;
 const live=new Map((data||[]).map(x=>[x.id,{...x,stock:x.stock??1}]));
 return list.map(x=>{const now=live.get(x.id);return now?{...x,title:now.title,price:Number(now.price),currency:now.currency,image:now.images?.[0]||null,condition:now.condition,stock:now.stock,quantity:Math.min(x.quantity||1,Math.min(20,now.stock)),oldPrice:x.currency===now.currency&&x.price!==Number(now.price)?x.price:null,available:true}:{...x,available:false}});
}
export {priceText as money} from './price';

/* Favoris liés au compte. Première connexion : on réunit ceux de l'appareil et du compte ; ensuite, le compte fait foi. */
const SYNCED='campus-favorites-account';
let account=null;
const owner=value=>{try{if(value===undefined)return localStorage.getItem(SYNCED);if(value)localStorage.setItem(SYNCED,value);else localStorage.removeItem(SYNCED)}catch{return null}};
async function mirrorFavorite(id,add){
 if(!account)return;
 const {sb,userId}=account,table=sb.from('campus_favorites');
 const {error}=await (add?table.upsert({user_id:userId,listing_id:id},{onConflict:'user_id,listing_id',ignoreDuplicates:true}):table.delete().eq('user_id',userId).eq('listing_id',id)).then(r=>r,e=>({error:e}));
 // Hors connexion : la prochaine visite refera la fusion.
 if(error)owner(null);
}
export async function syncFavorites(sb,userId){
 const {data,error}=await sb.from('campus_favorites').select('listing_id,created_at,campus_listings(id,title,price,currency,images,stock)').eq('user_id',userId).order('created_at',{ascending:false}).limit(LIMITS.favorites);
 if(error)return;
 account={sb,userId};
 const mine=read('favorites'),known=new Map(mine.map(x=>[x.id,x]));
 const remote=(data||[]).map(row=>{const l=row.campus_listings;return l?{id:l.id,title:l.title,image:l.images?.[0]||null,price:Number(l.price),currency:l.currency,stock:l.stock,at:Date.parse(row.created_at)}:known.get(row.listing_id)}).filter(Boolean);
 const previous=owner(),ids=new Set((data||[]).map(row=>row.listing_id));
 const extra=previous&&previous!==userId?[]:previous===userId?[]:mine.filter(x=>!ids.has(x.id));
 if(extra.length){const {error:failed}=await sb.from('campus_favorites').upsert(extra.map(x=>({user_id:userId,listing_id:x.id})),{onConflict:'user_id,listing_id',ignoreDuplicates:true});if(failed)return}
 write('favorites',[...extra,...remote].slice(0,LIMITS.favorites));owner(userId);
}
/* À la déconnexion, les favoris du compte quittent l'appareil. */
export function forgetAccountShelf(){if(owner()){write('favorites',[]);owner(null)}account=null}
