'use client';
import {useEffect,useRef,useState} from 'react';

const DELAYS=[700,2500,6000];
/* A photo cut off by a weak connection is asked for again, instead of leaving the browser's "?" icon. */
export default function CardPhoto({src,alt}){
 const [attempt,setAttempt]=useState(0),[failed,setFailed]=useState(false);
 const img=useRef(null),timer=useRef(null);
 const onError=()=>{
  if(failed)return;
  setFailed(true);
  if(attempt<DELAYS.length)timer.current=setTimeout(()=>{setAttempt(n=>n+1);setFailed(false)},DELAYS[attempt]);
 };
 useEffect(()=>{setAttempt(0);setFailed(false);return()=>clearTimeout(timer.current)},[src]);
 // The error can happen before React is ready, and then no event is received.
 useEffect(()=>{const el=img.current;if(el&&el.complete&&el.currentSrc&&!el.naturalWidth)onError()},[src]);
 useEffect(()=>{
  if(!failed)return;
  const again=()=>{clearTimeout(timer.current);setAttempt(n=>n+1);setFailed(false)};
  window.addEventListener('online',again);return()=>window.removeEventListener('online',again);
 },[failed]);
 if(failed)return <div className="product-placeholder" role="img" aria-label={alt}>CAMPUS</div>;
 let url=src;
 if(attempt)try{const u=new URL(src);if(u.pathname.includes('/storage/v1/object/public/')){u.searchParams.set('campus_retry',attempt);url=u.href}}catch{}
 return <img key={attempt} ref={img} src={url} alt={alt} loading="lazy" decoding="async" onError={onError}/>;
}
