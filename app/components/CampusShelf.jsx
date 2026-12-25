'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {LIMITS,syncFavorites,toggleShelf,useShelf} from '../lib/shelf';
import {CampusIcon} from './CampusIcon';
import './CampusShelf.css';

export function FavoriteButton({product,label=false}){
 const active=useShelf('favorites').some(x=>x.id===product.id);
 return <button type="button" className={'campus-heart'+(active?' is-on':'')+(label?' has-label':'')} aria-pressed={active} aria-label={active?'Retirer '+product.title+' des favoris':'Ajouter '+product.title+' aux favoris'} onClick={()=>toggleShelf('favorites',product)}><CampusIcon name="heart"/>{label&&<span>{active?'Dans tes favoris':'Ajouter aux favoris'}</span>}</button>;
}
export function CartButton({product,label=false}){
 const active=useShelf('cart').some(x=>x.id===product.id);
 return <button type="button" className={'campus-add-cart'+(active?' is-on':'')+(label?' has-label':'')} aria-pressed={active} aria-label={active?'Retirer '+product.title+' du panier':'Ajouter '+product.title+' au panier'} onClick={()=>toggleShelf('cart',product)}><CampusIcon name={active?'check':'cart'} size={20}/>{label&&<span>{active?'Dans ton panier':'Ajouter au panier'}</span>}</button>;
}
export function CartShortcut(){
 const count=useShelf('cart').reduce((sum,x)=>sum+(x.quantity||1),0);
 return <Link href="/panier" className="campus-cart-link" aria-label={'Mon panier'+(count?', '+count+' produit'+(count>1?'s':''):'')} title="Mon panier"><CampusIcon name="cart"/>{count>0&&<b key={count}>{count}</b>}</Link>;
}
export default function ShelfToast(){
 const [note,setNote]=useState(null);
 useEffect(()=>{
  const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!u||!k)return;
  const sb=createClient(u,k);
  sb.auth.getUser().then(({data})=>{if(data?.user)return syncFavorites(sb,data.user.id)}).catch(()=>{});
 },[]);
 useEffect(()=>{
  const show=e=>setNote({...e.detail,key:Date.now()});
  window.addEventListener('campus:shelf',show);
  return()=>window.removeEventListener('campus:shelf',show);
 },[]);
 useEffect(()=>{if(!note)return;const timer=setTimeout(()=>setNote(null),3200);return()=>clearTimeout(timer)},[note]);
 if(!note)return null;
 const cart=note.name==='cart',text=note.action==='full'?(cart?'Ton panier est plein ('+LIMITS.cart+' produits maximum)':'Tu as atteint '+LIMITS.favorites+' favoris'):note.action==='added'?(cart?'Ajouté au panier':'Ajouté aux favoris'):(cart?'Retiré du panier':'Retiré des favoris');
 return <div key={note.key} className="campus-shelf-toast" role="status"><span>{text}</span>{note.action!=='removed'&&<Link href={cart?'/panier':'/favoris'} onClick={()=>setNote(null)}>{cart?'Voir le panier':'Voir'}</Link>}</div>;
}
