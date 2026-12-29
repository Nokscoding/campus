'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
import CampusProfileShortcut from './CampusProfileShortcut';
import CampusNotificationBell from './CampusNotificationBell';

/* En-tête commun à toutes les pages. « night » : posé sur la bande violette jusqu'à ce qu'on la dépasse. */
export default function CampusHeader({night=false}){
 const path=usePathname()||'/';
 const [over,setOver]=useState(night);
 useEffect(()=>{
  if(!night){setOver(false);return}
  const end=document.querySelector('[data-night]');if(!end)return;
  const watch=new IntersectionObserver(([entry])=>setOver(entry.isIntersecting),{rootMargin:'-64px 0px 0px 0px'});
  watch.observe(end);return()=>watch.disconnect();
 },[night,path]);
 const here=href=>path===href?'page':undefined;
 return <header className={'site-header'+(over?' is-night':'')}>
  <Link href="/" className="brand" aria-label="CAMPUS, accueil"><img className="brand-image" src={over?'/brand/campus-sombre.webp':'/brand/campus-clair.webp'} alt="" width="40" height="40"/><span>CAMPUS</span></Link>
  <nav aria-label="Navigation principale">
   <span className="site-links"><Link href="/#catalogue">Explorer</Link><Link href="/#fonctionnement">Comment ça marche</Link><Link href="/aide" aria-current={here('/aide')}>Aide</Link></span>
   <Link href="/vendre" className="site-sell" aria-current={here('/vendre')}>Vendre</Link>
   <CampusProfileShortcut/><CampusNotificationBell/>
  </nav>
 </header>;
}
