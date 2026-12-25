'use client';
import {useEffect,useState} from 'react';
import './Quantity.css';
/* Choix d'une quantité au doigt : − 3 + */
export default function Quantity({value,onChange,min=1,max=20,label='Quantité',disabled=false,id}){
 const [text,setText]=useState(String(value));
 useEffect(()=>setText(String(value)),[value]);
 const clamp=n=>Math.min(max,Math.max(min,Math.round(n)||min));
 return <div className="campus-quantity" role="group" aria-label={label}>
  <button type="button" disabled={disabled||value<=min} onClick={()=>onChange(clamp(value-1))} aria-label="Diminuer">−</button>
  <input id={id} type="text" inputMode="numeric" pattern="[0-9]*" aria-label={label} disabled={disabled} value={text}
   onChange={e=>{const raw=e.target.value.replace(/\D/g,'').slice(0,3);setText(raw);if(raw&&Number(raw)>=min&&Number(raw)<=max)onChange(Number(raw))}}
   onBlur={()=>{const next=clamp(Number(text));setText(String(next));if(next!==value)onChange(next)}}/>
  <button type="button" disabled={disabled||value>=max} onClick={()=>onChange(clamp(value+1))} aria-label="Augmenter">+</button>
 </div>;
}
