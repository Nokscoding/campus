'use client';
import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
const key='campus-theme-v1';
function stored(){try{const value=localStorage.getItem(key);return value==='light'||value==='dark'?value:null}catch{return null}}
function current(){return stored()||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function apply(theme){
 const root=document.documentElement;
 root.dataset.campusTheme=theme;root.style.colorScheme=theme;
 const name=theme==='dark'?'sombre':'clair';
 document.querySelectorAll('link[rel="icon"]').forEach(link=>{
  const size=link.getAttribute('sizes')==='16x16'?16:32;
  link.href='/brand/campus-'+name+'-'+size+'.png';
 });
 document.querySelectorAll('link[rel="shortcut icon"]').forEach(link=>{link.href='/brand/favicon-'+name+'.ico'});
 document.querySelectorAll('link[rel="apple-touch-icon"]').forEach(link=>{link.href='/brand/campus-'+name+'-180.png'});
 let meta=document.querySelector('meta[name="theme-color"]');
 if(!meta){meta=document.createElement('meta');meta.name='theme-color';document.head.appendChild(meta)}
 meta.content=theme==='dark'?'#101014':'#ffffff';
}
export default function CampusThemeToggle({erp=false}){
 const [theme,setTheme]=useState(null),[targets,setTargets]=useState([]);
 useEffect(()=>{
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  const sync=()=>{const value=current();apply(value);setTheme(value)};
  const find=()=>{
   const nodes=erp?[...document.querySelectorAll('.sidebar-logo,.erp-mobile-brand,.auth-mark')]:[...document.querySelectorAll('.site-header nav')].slice(0,1);
   setTargets(old=>old.length===nodes.length&&old.every((v,i)=>v===nodes[i])?old:nodes);
  };
  sync();find();
  const observer=new MutationObserver(find);observer.observe(document.body,{childList:true,subtree:true});
  if(media.addEventListener)media.addEventListener('change',sync);else media.addListener(sync);
  window.addEventListener('storage',sync);
  return()=>{observer.disconnect();if(media.removeEventListener)media.removeEventListener('change',sync);else media.removeListener(sync);window.removeEventListener('storage',sync)};
 },[erp]);
 if(!theme)return null;
 function change(){const next=theme==='dark'?'light':'dark';try{localStorage.setItem(key,next)}catch{}apply(next);setTheme(next)}
 const control=(floating=false)=><button type="button" className={'campus-theme-toggle'+(floating?' campus-theme-floating':'')} aria-label={theme==='dark'?'Activer le mode clair':'Activer le mode sombre'} title={theme==='dark'?'Mode clair':'Mode sombre'} aria-pressed={theme==='dark'} onClick={change}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{theme==='dark'?<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>:<path d="M20.9 13.4A9 9 0 0 1 10.6 3.1 9 9 0 1 0 20.9 13.4Z"/>}</svg></button>;
 return targets.length?targets.map((node,i)=>createPortal(control(),node,'campus-theme-'+i)):control(true);
}
