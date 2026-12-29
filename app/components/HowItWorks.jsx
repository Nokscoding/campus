'use client';
import {useEffect,useRef,useState} from 'react';

const STEPS=[
 ['Choisis ton produit','Parcours les annonces et demande le produit qui te plaît. CAMPUS t’envoie les frais de remise, et rien ne démarre sans ton accord.'],
 ['On vérifie pour toi','Un agent CAMPUS récupère le produit et l’inspecte. Tu lis son compte rendu avant de décider de continuer. Ce contrôle ne garantit pas l’absence de tout défaut caché.'],
 ['Reçois sur ton campus','La remise se fait au point de rendez-vous convenu, sur le campus universitaire. Tu regardes le produit, puis tu paies en espèces contre reçu.']
];
/* Le même ordinateur traverse les trois étapes : annonce, inspection, remise. */
function Scene(){
 return <svg viewBox="0 0 440 440" aria-hidden="true">
  <g className="sc sc-1">
   <rect className="f-white" x="96" y="26" width="248" height="388" rx="34"/><rect className="f-mist" x="112" y="60" width="216" height="222" rx="18"/>
   <path className="s-line" d="M196 43h48"/>
   <path className="s-ink" d="M116 312h112M116 336h74"/>
   <g className="sc-button"><rect className="f-violet" x="114" y="358" width="212" height="38" rx="19"/><path className="s-white" d="M172 377h96"/></g>
   <circle className="sc-tap" cx="272" cy="380" r="22"/>
  </g>
  <g className="sc sc-3">
   <path className="f-soft" d="M34 372c0-20 84-34 186-34s186 14 186 34-84 34-186 34S34 392 34 372Z"/>
   <path className="s-lilac" d="M60 372V196l48-30 48 30v176M284 372V196l48-30 48 30v176"/><path className="f-lilac" d="M90 214h36v44H90zM314 214h36v44h-36z"/>
   <g className="sc-pin"><path className="f-tag" d="M220 26c-34 0-58 25-58 57 0 42 58 88 58 88s58-46 58-88c0-32-24-57-58-57Z"/><circle className="f-white" cx="220" cy="83" r="21"/></g>
  </g>
  <g className="sc-item">
   <rect className="f-night" x="130" y="98" width="180" height="120" rx="12"/><rect className="f-screen" x="140" y="108" width="160" height="98" rx="5"/>
   <path className="f-violet" d="M140 178c40-34 70 6 104-16s40-26 56-20v59a5 5 0 0 1-5 5H145a5 5 0 0 1-5-5z"/>
   <path className="f-base" d="M112 240a8 8 0 0 1-7-12l10-10h210l10 10a8 8 0 0 1-7 12z"/><path className="s-white" d="M202 228h36"/>
   <g className="sc-price"><path className="f-tag" d="M282 74h66a7 7 0 0 1 7 7v28a7 7 0 0 1-7 7h-66l-18-21z"/><circle className="f-night" cx="283" cy="95" r="4.500"/><text x="295" y="103">250 $</text></g>
  </g>
  <g className="sc sc-2">
   <g className="sc-lens"><circle className="f-glass" cx="196" cy="150" r="52"/><circle className="s-tag" cx="196" cy="150" r="52"/><path className="s-tag" d="m234 188 36 36"/></g>
   <rect className="f-white" x="108" y="276" width="224" height="132" rx="20"/>
   {[0,1,2].map(i=><g key={i} className="sc-check" style={{'--i':i}}><circle className="f-green" cx="140" cy={308+i*34} r="12"/><path className="s-white" pathLength="1" d={`m134 ${308+i*34} 5 5 8-10`}/><path className="s-ink" d={`M168 ${308+i*34}h${[116,84,100][i]}`}/></g>)}
  </g>
  <g className="sc sc-3">
   <g className="sc-receipt"><path className="f-white" d="M282 268h78v104l-13-9-13 9-13-9-13 9-13-9-13 9z"/><path className="s-ink" d="M298 290h46M298 308h30"/><path className="s-green" pathLength="1" d="m300 334 10 10 22-24"/></g>
  </g>
 </svg>;
}
export default function HowItWorks(){
 const [step,setStep]=useState(0),list=useRef(null);
 useEffect(()=>{
  const items=[...(list.current?.children||[])];
  const watch=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)setStep(items.indexOf(entry.target))}),{rootMargin:'-55% 0px -44% 0px'});
  items.forEach(item=>watch.observe(item));return()=>watch.disconnect();
 },[]);
 return <section className="how" id="fonctionnement" aria-labelledby="how-title">
  <h2 id="how-title">Comment fonctionne CAMPUS ?</h2>
  <div className="how-body">
   <div className="how-stage" data-step={step}><Scene/></div>
   <ol ref={list}>{STEPS.map(([title,text],i)=><li key={title} className={i===step?'is-on':''}><h3>{title}</h3><p>{text}</p></li>)}</ol>
  </div>
 </section>;
}
