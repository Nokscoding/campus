'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {createClient} from '@supabase/supabase-js';
import CampusSheet from '../../components/CampusSheet';
import './RequestOrder.css';

const CONFETTI=Array.from({length:14},(_,i)=>i);
export default function RequestOrder({id,title='Ce produit',image=null,price=null}){
 const sb=useMemo(()=>{const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return u&&k?createClient(u,k):null},[]);
 const [busy,setBusy]=useState(false),[view,setView]=useState(null),[reference,setReference]=useState(''),[error,setError]=useState(''),[done,setDone]=useState(false);
 async function request(){
  if(busy)return;
  if(done){setView('success');return}
  window.dispatchEvent(new CustomEvent('campus:marketing',{detail:{type:'order_click'}}));
  setBusy(true);setError('');
  try{
   if(!sb)throw Error('Le service est momentanément indisponible. Réessaie dans un instant.');
   const {data:{user}}=await sb.auth.getUser();
   if(!user){try{sessionStorage.setItem('campus_return_to_product','/produit/'+id)}catch{}setView('login');return}
   const {data,error:failure}=await sb.rpc('campus_request_order',{p_listing:id});
   if(failure)throw failure;
   const value=typeof data==='string'?data:data?.id||data?.order_id||'';
   setReference(String(value).slice(0,8).toUpperCase());setDone(true);setView('success');
  }catch(e){
   setError(/failed to fetch|load failed|networkerror/i.test(e?.message||'')?'La connexion a coupé. Vérifie dans « Mes achats » si ta demande est passée avant de recommencer.':e?.message||'La demande n’a pas pu être envoyée.');
   setView('error');
  }finally{setBusy(false)}
 }
 const close=()=>setView(null);
 return <>
  <button type="button" className={'button campus-order-button'+(done?' is-done':'')} disabled={busy} aria-busy={busy} onClick={request}>{busy?<><i className="campus-order-spinner" aria-hidden="true"/>Envoi de ta demande…</>:done?'Produit commandé ✓':'Demander ce produit'}</button>
  <CampusSheet open={view==='success'} onClose={close} label="Produit commandé" className="campus-order-sheet"
   footer={<><Link className="button" href="/compte?onglet=achats">Suivre ma commande</Link><Link className="button outline" href="/">Continuer mes achats</Link></>}>
   <div className="campus-order-hero" aria-hidden="true">
    <span className="campus-order-ring"/>
    {CONFETTI.map(i=><i key={i} style={{'--a':(i*360/CONFETTI.length)+'deg','--d':(92+(i%3)*17)+'px','--c':['#5935ec','#ff973c','#b9a3ff','#2f9e6b'][i%4],'--t':(i%4)*35+'ms'}}/>)}
    <span className="campus-order-photo">{image?<img src={image} alt=""/>:<b>C</b>}</span>
    <svg className="campus-order-check" viewBox="0 0 52 52"><circle cx="26" cy="26" r="25"/><path d="m15 27 8 8 15-17"/></svg>
   </div>
   <h2 className="campus-order-title">Produit commandé !</h2>
   <p className="campus-order-product">{title}{price&&<strong>{price}</strong>}</p>
   {reference&&<p className="campus-order-ref">Commande #{reference}</p>}
   <ol className="campus-order-steps">
    <li>CAMPUS t’envoie les frais et le point de rendez-vous à accepter.</li>
    <li>Un agent récupère et inspecte le produit.</li>
    <li>Tu le reçois sur le campus et tu paies en espèces.</li>
   </ol>
  </CampusSheet>
  <CampusSheet open={view==='login'} onClose={close} title="Connecte-toi pour commander" footer={<><Link className="button" href="/compte?retour=produit">Se connecter</Link><Link className="button outline" href="/compte?mode=signup&retour=produit">Créer un compte</Link></>}>
   <p className="campus-order-text">Ton compte permet à CAMPUS de te prévenir et d’organiser la remise. Tu reviendras ensuite sur « {title} ».</p>
  </CampusSheet>
  <CampusSheet open={view==='error'} onClose={close} title="Demande non envoyée" footer={<><button type="button" className="button" onClick={close}>Compris</button><Link className="button outline" href="/compte?onglet=achats">Voir mes achats</Link></>}>
   <p className="campus-order-text" role="alert">{error}</p>
  </CampusSheet>
 </>;
}
