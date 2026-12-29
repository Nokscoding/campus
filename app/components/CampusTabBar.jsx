'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
import {useShelf} from '../lib/shelf';
import {CampusIcon} from './CampusIcon';

/* Barre du bas sur téléphone. Absente des formulaires et des fiches produit, qui ont leur propre bouton. */
const HIDDEN=/^\/(?:vendre|annonce|produit|concours|panier)(?:\/|$)/;
export default function CampusTabBar(){
 const path=usePathname()||'/',hidden=HIDDEN.test(path);
 const favorites=useShelf('favorites').length;
 const [unread,setUnread]=useState(0),[catalogue,setCatalogue]=useState(false);
 useEffect(()=>{
  const root=document.documentElement;
  if(hidden)delete root.dataset.dock;else root.dataset.dock='tabs';
  return()=>{delete root.dataset.dock};
 },[hidden]);
 useEffect(()=>{
  const count=event=>setUnread(event.detail||0);
  window.addEventListener('campus:support-unread',count);
  return()=>window.removeEventListener('campus:support-unread',count);
 },[]);
 useEffect(()=>{
  setCatalogue(path.startsWith('/categorie'));
  const section=path==='/'?document.getElementById('catalogue'):null;if(!section)return;
  const watch=new IntersectionObserver(([entry])=>setCatalogue(entry.isIntersecting),{rootMargin:'-45% 0px -45% 0px'});
  watch.observe(section);return()=>watch.disconnect();
 },[path]);
 if(hidden)return null;
 const on=condition=>condition?'page':undefined;
 return <nav className="tabbar" aria-label="Navigation rapide">
  <Link href="/" aria-current={on(path==='/'&&!catalogue)}><CampusIcon name="home" size={23}/>Accueil</Link>
  <Link href="/#catalogue" aria-current={on(catalogue)}><CampusIcon name="search" size={23}/>Explorer</Link>
  <Link href="/vendre" className="tabbar-sell"><span><CampusIcon name="plus" size={25}/></span>Vendre</Link>
  <Link href="/favoris" aria-current={on(path==='/favoris')}><CampusIcon name="heart" size={23}/>Favoris{favorites>0&&<b key={favorites}>{favorites}</b>}</Link>
  <button type="button" onClick={()=>window.dispatchEvent(new Event('campus:support-open'))} aria-label={'Aide'+(unread?', '+unread+' nouveau message':'')}><CampusIcon name="chat" size={23}/>Aide{unread>0&&<b>{unread>9?'9+':unread}</b>}</button>
 </nav>;
}
