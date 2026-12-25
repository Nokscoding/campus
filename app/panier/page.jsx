'use client';
import Link from 'next/link';
import {useRef,useState} from 'react';
import ShelfPage,{useFreshShelf} from '../components/ShelfPage';
import CampusSheet from '../components/CampusSheet';
import OrderDone from '../components/OrderDone';
import Quantity from '../components/Quantity';
import {money,removeFromShelf,setCartQuantity,toggleShelf,useShelf} from '../lib/shelf';

const cut=error=>/failed to fetch|load failed|networkerror/i.test(error?.message||'');
export default function Cart(){
 const {sb,items,checking,error,reload}=useFreshShelf('cart'),favorites=useShelf('favorites');
 const [busy,setBusy]=useState(0),[login,setLogin]=useState(false),[done,setDone]=useState(null),[failures,setFailures]=useState({}),[notice,setNotice]=useState('');
 const running=useRef(false);
 const ready=items.filter(x=>x.available),totals=Object.entries(ready.reduce((sum,x)=>({...sum,[x.currency]:(sum[x.currency]||0)+x.price*(x.quantity||1)}),{}));
 async function order(){
  if(running.current||!ready.length)return;
  running.current=true;setNotice('');setFailures({});setBusy(1);
  const placed=[],problems={};
  try{
   const {data:{user}}=await sb.auth.getUser();
   if(!user){setLogin(true);return}
   for(let i=0;i<ready.length;i++){
    setBusy(i+1);const item=ready[i];
    let result;
    try{result=await sb.rpc('campus_request_order',item.quantity>1?{p_listing:item.id,p_quantity:item.quantity}:{p_listing:item.id})}catch(e){result={error:e}}
    if(!result.error){
     const value=typeof result.data==='string'?result.data:result.data?.id||result.data?.order_id||'';
     placed.push({...item,reference:String(value).slice(0,8).toUpperCase()});removeFromShelf('cart',[item.id]);continue;
    }
    problems[item.id]=cut(result.error)?'Connexion coupée. Regarde dans « Mes achats » si la demande est passée avant de réessayer.':result.error.message||'La demande n’a pas pu être envoyée.';
    // Sans réseau, inutile d'insister sur les suivants.
    if(cut(result.error)){setNotice('La connexion a coupé. Les produits restants sont toujours dans ton panier.');break}
   }
   setFailures(problems);
   if(placed.length)setDone(placed);
   else if(Object.keys(problems).length)setNotice(old=>old||'Aucune demande n’a pu être envoyée. Regarde le message sous chaque produit.');
  }catch{setNotice('Connexion impossible. Réessaie dans un instant.')}
  finally{running.current=false;setBusy(0)}
 }
 const many=done?.length>1;
 return <ShelfPage title="Mon panier">
  {error&&<p className="shelf-error" role="alert">{error} <button type="button" onClick={reload}>Réessayer</button></p>}
  {!items.length?<div className="shelf-empty"><p>Ton panier est vide. Ajoute plusieurs produits et commande-les en une fois.</p><Link className="button" href="/#catalogue">Explorer les annonces</Link></div>:
  <div className="cart-layout">
   <ul className="cart-list">{items.map(p=><li key={p.id} className={p.available===false?'is-gone':''}>
    <Link href={'/produit/'+p.id} className="cart-photo">{p.image?<img src={p.image} alt=""/>:'C'}</Link>
    <div><h2><Link href={'/produit/'+p.id}>{p.title}</Link></h2><strong>{money(p.price,p.currency)}</strong>{p.oldPrice&&<del>{money(p.oldPrice,p.currency)}</del>}
     {p.available&&p.stock>1&&<div style={{margin:'9px 0 2px'}}><Quantity value={p.quantity||1} max={Math.min(20,p.stock)} disabled={busy>0} onChange={q=>setCartQuantity(p.id,q)} label={'Quantité de '+p.title}/> <span className="campus-stock-left">{p.stock} disponibles</span></div>}{p.available===false&&<p className="cart-state">Ce produit n’est plus disponible.</p>}{p.oldPrice&&<p className="cart-state">Le vendeur a changé le prix.</p>}{failures[p.id]&&<p className="cart-state" role="alert">{failures[p.id]}</p>}
     <div className="cart-actions"><button type="button" disabled={busy>0} onClick={()=>removeFromShelf('cart',[p.id])}>Retirer</button>{!favorites.some(f=>f.id===p.id)&&<button type="button" disabled={busy>0} onClick={()=>{if(toggleShelf('favorites',p))removeFromShelf('cart',[p.id])}}>Garder en favori</button>}</div></div></li>)}</ul>
   <section className="cart-summary" aria-label="Résumé du panier"><h2>{ready.length} produit{ready.length>1?'s':''} à commander</h2>
    {totals.map(([currency,total])=><div className="cart-total" key={currency}><span>Total {currency}</span><strong>{money(total,currency)}</strong></div>)}
    <p>Les frais de remise ne sont pas compris : CAMPUS te les envoie et tu les acceptes avant le retrait. Chaque produit est une commande séparée. Paiement en espèces.</p>
    {notice&&<p className="shelf-error" role="alert">{notice}</p>}
    <button type="button" className="button" disabled={busy>0||checking||!ready.length} onClick={order}>{busy?'Commande '+busy+' sur '+Math.max(busy,ready.length)+'…':checking?'Vérification des prix…':ready.length>1?'Commander les '+ready.length+' produits':'Commander ce produit'}</button></section>
  </div>}
  <CampusSheet open={login} onClose={()=>setLogin(false)} title="Connecte-toi pour commander" footer={<><Link className="button" href="/compte?retour=panier">Se connecter</Link><Link className="button outline" href="/compte?mode=signup&retour=panier">Créer un compte</Link></>}><p className="campus-order-text">Ton panier est gardé. Tu reviendras ici juste après.</p></CampusSheet>
  <CampusSheet open={Boolean(done)} onClose={()=>setDone(null)} label="Commande envoyée" className="campus-order-sheet" footer={<><Link className="button" href="/compte?onglet=achats">Suivre {many?'mes commandes':'ma commande'}</Link>{items.length>0?<button type="button" className="button outline" onClick={()=>setDone(null)}>Revenir au panier</button>:<Link className="button outline" href="/">Continuer mes achats</Link>}</>}>
   {done&&<OrderDone image={done[0].image} heading={many?done.length+' produits commandés !':'Produit commandé !'} text={done.map(x=>x.title+(x.quantity>1?' × '+x.quantity:'')).join(', ')} references={done.map(x=>x.reference).filter(Boolean)}/>}
   {Object.keys(failures).length>0&&<p className="shelf-error">{Object.keys(failures).length>1?Object.keys(failures).length+' produits n’ont pas pu être commandés. Ils sont restés':'Un produit n’a pas pu être commandé. Il est resté'} dans ton panier avec l’explication.</p>}
  </CampusSheet>
 </ShelfPage>;
}
