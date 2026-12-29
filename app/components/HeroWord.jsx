'use client';
import {useEffect,useState} from 'react';
import CategoryIcon from './CategoryIcon';

/* Les mots du titre, dans l'ordre d'apparition, avec leur icône. Ajouter une ligne suffit pour en ajouter un. */
const WORDS=[['tes affaires','sac'],['ton ordinateur','ordinateurs'],['ton téléphone','telephones'],['tes livres','livres'],['tes habits','mode'],['ton casque','accessoires']];
const PACE=2400;
export default function HeroWord(){
 const [turn,setTurn]=useState(0);
 useEffect(()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const timer=setInterval(()=>{if(document.visibilityState==='visible')setTurn(n=>n+1)},PACE);
  return()=>clearInterval(timer);
 },[]);
 const [word,icon]=WORDS[turn%WORDS.length],before=turn?WORDS[(turn-1)%WORDS.length]:null;
 return <>
  <div className="hero-icon" aria-hidden="true">{before&&<span className="is-out" key={'o'+turn}><CategoryIcon slug={before[1]} size={120}/></span>}<span className={turn?'is-in':''} key={'i'+turn}><CategoryIcon slug={icon} size={120}/></span></div>
  <h1><span className="sr-only">Une nouvelle vie pour tes affaires</span><span aria-hidden="true">Une nouvelle vie pour<span className="hero-word">{before&&<span className="is-out" key={'o'+turn}>{before[0]}</span>}<span className={turn?'is-in':''} key={'i'+turn}>{word}</span></span></span></h1>
 </>;
}
