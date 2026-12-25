'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './CampusSheet.css';

/* Panneau qui monte du bas sur mobile et se centre sur ordinateur.
   Le pied reste toujours visible : aucun bouton n'est caché sous l'écran. */
export default function CampusSheet({open,onClose,title,label,children,footer,className='',locked=false}){
 const [mounted,setMounted]=useState(false),panel=useRef(null),close=useRef(onClose),lock=useRef(locked);
 close.current=onClose;lock.current=locked;
 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{
  if(!open)return;
  const before=document.activeElement,overflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  panel.current?.focus({preventScroll:true});
  const onKey=e=>{
   if(e.key==='Escape'&&!lock.current){close.current?.();return}
   if(e.key!=='Tab'||!panel.current)return;
   const items=[...panel.current.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([hidden]),select,textarea')];
   if(!items.length)return;
   const first=items[0],last=items[items.length-1];
   if(e.shiftKey&&(document.activeElement===first||document.activeElement===panel.current)){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  };
  document.addEventListener('keydown',onKey);
  return()=>{document.removeEventListener('keydown',onKey);document.body.style.overflow=overflow;before?.focus?.({preventScroll:true})};
 },[open]);
 if(!open||!mounted)return null;
 return createPortal(<div className="campus-sheet-backdrop" onClick={e=>{if(e.target===e.currentTarget&&!locked)onClose?.()}}>
  <section ref={panel} tabIndex={-1} className={'campus-sheet '+className} role="dialog" aria-modal="true" aria-label={label||title}>
   <div className="campus-sheet-head">{title?<h2>{title}</h2>:<span/>}<button type="button" className="campus-sheet-close" disabled={locked} aria-label="Fermer" onClick={()=>onClose?.()}>×</button></div>
   <div className="campus-sheet-body">{children}</div>
   {footer&&<div className="campus-sheet-foot">{footer}</div>}
  </section>
 </div>,document.body);
}
