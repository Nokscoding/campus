'use client';
import Link from 'next/link';
import {useEffect,useRef} from 'react';
import CategoryIcon from './CategoryIcon';
export default function CategoryRail({categories,current=''}){
 const rail=useRef(null);
 // Sur téléphone, la catégorie ouverte est amenée au centre de la rangée.
 useEffect(()=>{const el=rail.current,on=el?.querySelector('[aria-current]');if(on)el.scrollLeft=on.offsetLeft-(el.clientWidth-on.offsetWidth)/2},[current]);
 return <nav ref={rail} className="category-rail" aria-label="Catégories">
  <Link href="/#catalogue" aria-current={current?undefined:'page'}><CategoryIcon slug="tout"/>Tout</Link>
  {categories.map(({name,slug})=><Link key={slug} href={'/categorie/'+slug} aria-current={current===slug?'page':undefined}><CategoryIcon slug={slug}/>{name}</Link>)}
 </nav>;
}
