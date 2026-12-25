'use client';
import Link from 'next/link';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {refreshShelf,useShelf} from '../lib/shelf';
import CampusProfileShortcut from './CampusProfileShortcut';
import CampusNotificationBell from './CampusNotificationBell';
import LegalLinks from './LegalLinks';
import './ShelfPage.css';

export function useFreshShelf(name){
 const sb=useMemo(()=>{const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return u&&k?createClient(u,k):null},[]);
 const saved=useShelf(name),[fresh,setFresh]=useState(null),[error,setError]=useState('');
 const ids=saved.map(x=>x.id).join();
 const reload=useCallback(async()=>{
  if(!sb)return;
  try{setFresh(await refreshShelf(sb,saved));setError('')}catch{setError('Les prix n’ont pas pu être vérifiés. Contrôle ta connexion.')}
 },[sb,ids]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{reload()},[reload]);
 const known=new Map((fresh||[]).map(x=>[x.id,x]));
 return {sb,items:saved.map(x=>{const now=known.get(x.id);return now?{...now,quantity:Math.min(x.quantity||1,Math.max(1,Math.min(20,now.stock||1)))}:{...x,available:null}}),checking:fresh===null&&saved.length>0&&!error,error,reload};
}
export default function ShelfPage({title,children}){
 return <><header className="site-header"><Link href="/" className="brand"><img className="brand-image" src="/brand/campus-clair.webp" width="40" height="40" alt=""/><span>CAMPUS</span></Link><nav><Link href="/" className="nav-explore">Explorer</Link><CampusProfileShortcut/><CampusNotificationBell/></nav></header>
 <main className="shelf-page"><h1>{title}</h1>{children}</main>
 <footer className="footer"><strong>CAMPUS by NKS Services</strong><Link href="/">Retour à CAMPUS</Link><LegalLinks/></footer></>;
}
