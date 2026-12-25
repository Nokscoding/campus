'use client';
import {useEffect,useState} from 'react';
import Quantity from './Quantity';
/* Le vendeur met son stock à jour tout de suite, sans nouvelle validation. */
export default function StockEditor({sb,listing,onSaved}){
 const saved=Number(listing.stock??1),closed=['reserved','sold'].includes(listing.status);
 const [value,setValue]=useState(Math.max(1,saved)),[busy,setBusy]=useState(false),[note,setNote]=useState(null);
 useEffect(()=>setValue(Math.max(1,saved)),[saved,listing.id]);
 async function save(){
  setBusy(true);setNote(null);
  const {data,error}=await sb.rpc('campus_set_stock',{p_listing:listing.id,p_stock:value});
  setBusy(false);
  if(error){setNote({error:true,text:/failed to fetch|load failed|networkerror/i.test(error.message)?'Connexion coupée. Réessaie.':error.message});return}
  setNote({text:closed?'Ton annonce est de nouveau en vente.':'Stock enregistré.'});onSaved?.(data);
 }
 return <div className="campus-stock-editor"><span>{closed?'Tu en as d’autres ? Remets l’annonce en vente':'Quantité disponible'}</span>
  <Quantity value={value} max={999} onChange={setValue} disabled={busy} label="Quantité disponible"/>
  <button type="button" disabled={busy||(!closed&&value===saved)} onClick={save}>{busy?'Enregistrement…':closed?'Remettre en vente':'Enregistrer'}</button>
  {note&&<p className={note.error?'is-error':''} role={note.error?'alert':'status'}>{note.text}</p>}</div>;
}
