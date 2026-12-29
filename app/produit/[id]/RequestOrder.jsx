'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {createClient} from '@supabase/supabase-js';
import CampusSheet from '../../components/CampusSheet';
import OrderDone from '../../components/OrderDone';
import {money,removeFromShelf} from '../../lib/shelf';
import Quantity from '../../components/Quantity';

export default function RequestOrder({id,title='Ce produit',image=null,price=null,stock=1,unitPrice=0,currency='USD'}){
 const sb=useMemo(()=>{const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return u&&k?createClient(u,k):null},[]);
 const [busy,setBusy]=useState(false),[view,setView]=useState(null),[reference,setReference]=useState(''),[error,setError]=useState(''),[done,setDone]=useState(false),[quantity,setQuantity]=useState(1);
 const most=Math.min(20,Math.max(1,stock)),many=quantity>1;
 async function request(){
  if(busy)return;
  if(done){setView('success');return}
  window.dispatchEvent(new CustomEvent('campus:marketing',{detail:{type:'order_click'}}));
  setBusy(true);setError('');
  try{
   if(!sb)throw Error('Le service est momentanément indisponible. Réessaie dans un instant.');
   const {data:{user}}=await sb.auth.getUser();
   if(!user){try{sessionStorage.setItem('campus_return_to_product','/produit/'+id)}catch{}setView('login');return}
   const {data,error:failure}=await sb.rpc('campus_request_order',many?{p_listing:id,p_quantity:quantity}:{p_listing:id});
   if(failure)throw failure;
   const value=typeof data==='string'?data:data?.id||data?.order_id||'';
   setReference(String(value).slice(0,8).toUpperCase());setDone(true);setView('success');removeFromShelf('cart',[id]);
  }catch(e){
   setError(/failed to fetch|load failed|networkerror/i.test(e?.message||'')?'La connexion a coupé. Vérifie dans « Mes achats » si ta demande est passée avant de recommencer.':e?.message||'La demande n’a pas pu être envoyée.');
   setView('error');
  }finally{setBusy(false)}
 }
 const latest=useRef(null);latest.current=request;
 useEffect(()=>{const run=()=>latest.current?.();window.addEventListener('campus:order',run);return()=>window.removeEventListener('campus:order',run)},[]);
 const close=()=>setView(null);
 return <>
  {most>1&&!done&&<div className="campus-buy-quantity"><span>Quantité{many&&<><br/><strong>{money(unitPrice*quantity,currency)}</strong></>}</span><Quantity value={quantity} max={most} onChange={setQuantity} disabled={busy}/></div>}
  <button type="button" className={'button campus-order-button'+(done?' is-done':'')} disabled={busy} aria-busy={busy} onClick={request}>{busy?<><i className="campus-order-spinner" aria-hidden="true"/>Envoi de ta demande…</>:done?'Produit commandé ✓':'Demander ce produit'}</button>
  <CampusSheet open={view==='success'} onClose={close} label="Produit commandé" className="campus-order-sheet"
   footer={<><Link className="button" href="/compte?onglet=achats">Suivre ma commande</Link><Link className="button outline" href="/">Continuer mes achats</Link></>}>
   <OrderDone image={image} heading="Produit commandé !" text={title+(many?' × '+quantity:'')} price={many?money(unitPrice*quantity,currency):price} references={reference?[reference]:[]}/>
  </CampusSheet>
  <CampusSheet open={view==='login'} onClose={close} title="Connecte-toi pour commander" footer={<><Link className="button" href="/compte?retour=produit">Se connecter</Link><Link className="button outline" href="/compte?mode=signup&retour=produit">Créer un compte</Link></>}>
   <p className="campus-order-text">Ton compte permet à CAMPUS de te prévenir et d’organiser la remise. Tu reviendras ensuite sur « {title} ».</p>
  </CampusSheet>
  <CampusSheet open={view==='error'} onClose={close} title="Demande non envoyée" footer={<><button type="button" className="button" onClick={close}>Compris</button><Link className="button outline" href="/compte?onglet=achats">Voir mes achats</Link></>}>
   <p className="campus-order-text" role="alert">{error}</p>
  </CampusSheet>
 </>;
}
