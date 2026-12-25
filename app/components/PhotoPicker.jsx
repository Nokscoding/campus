'use client';
import {useEffect,useRef,useState} from 'react';
import {MAX_LISTING_PHOTOS,photoKey,preparePhoto} from '../lib/listing-photos';
import './PhotoPicker.css';

const IN_APP=/FBAN|FBAV|FB_IAB|Instagram|musical_ly|BytedanceWebview|TikTok|Snapchat/i;
const CameraIcon=()=> <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/></svg>;
const GalleryIcon=()=> <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>;

function Tile({src,file,index,onRemove,onFirst,disabled}){
 const [url,setUrl]=useState(src||'');
 useEffect(()=>{
  if(!file){setUrl(src||'');return}
  const next=URL.createObjectURL(file);setUrl(next);
  return()=>URL.revokeObjectURL(next);
 },[file,src]);
 return <li className="campus-photo-tile">
  {url&&<img src={url} alt={'Photo '+(index+1)+' du produit'}/>}
  <button type="button" className="campus-photo-remove" disabled={disabled} onClick={onRemove} aria-label={'Supprimer la photo '+(index+1)}>×</button>
  {index===0?<span className="campus-photo-main">Photo principale</span>:
   onFirst&&<button type="button" className="campus-photo-first" disabled={disabled} onClick={onFirst}>Mettre en 1er</button>}
 </li>;
}

/* `existing` : photos déjà en ligne (URL). `files` : nouvelles photos prêtes à envoyer. */
export default function PhotoPicker({id='photos',files,onFilesChange,existing=[],onExistingChange,disabled=false,onPreparingChange,error='',max=MAX_LISTING_PHOTOS}){
 const [pending,setPending]=useState(0),[problems,setProblems]=useState([]),[inApp,setInApp]=useState(false);
 const working=useRef(false),known=useRef(new WeakMap());
 const total=existing.length+files.length,full=total>=max,locked=disabled||pending>0;
 useEffect(()=>{setInApp(IN_APP.test(navigator.userAgent||''))},[]);
 useEffect(()=>{onPreparingChange?.(pending>0)},[pending>0]); // eslint-disable-line react-hooks/exhaustive-deps

 async function choose(event){
  const input=event.currentTarget,selected=Array.from(input.files||[]);
  if(!selected.length||working.current||disabled)return;
  working.current=true;
  const issues=[],room=Math.max(0,max-total),batch=selected.slice(0,room);
  if(selected.length>room)issues.push(room?
   'Seules '+room+' photo(s) ont été prises : le maximum est de '+max+'.':
   'Tu as déjà '+max+' photos. Supprime-en une pour la remplacer.');
  setProblems([]);setPending(batch.length);
  const seen=new Set(files.map(f=>known.current.get(f)).filter(Boolean));
  try{
   for(let i=0;i<batch.length;i++){
    const original=batch[i],key=photoKey(original),label='Photo '+(i+1)+(original.name?' ('+original.name+')':'');
    if(seen.has(key))issues.push(label+' : déjà ajoutée.');
    else{
     try{
      const ready=await preparePhoto(original);
      seen.add(key);known.current.set(ready,key);
      onFilesChange(previous=>[...previous,ready].slice(0,max-existing.length));
     }catch(reason){issues.push(label+' : '+(reason?.message||'impossible de lire la photo')+'.')}
    }
    setPending(batch.length-i-1);
   }
  }finally{
   // Vidé seulement après lecture : certains téléphones ferment le fichier dès que le champ est remis à zéro.
   try{input.value=''}catch{}
   working.current=false;setPending(0);setProblems(issues);
  }
 }
 const source=(suffix,label,icon,extra)=><div className={'campus-photo-source'+(locked||full?' is-off':'')}>
  <span aria-hidden="true">{icon}{label}</span>
  <input id={id+suffix} type="file" accept="image/*" disabled={locked||full} aria-label={label} onChange={choose} {...extra}/>
 </div>;
 return <div className="campus-photo-picker">
  {inApp&&<p className="campus-photo-notice" role="note"><strong>Tu navigues depuis une autre application.</strong> Si la galerie ne s’ouvre pas, touche le menu ⋮ ou ⋯ puis « Ouvrir dans le navigateur ».</p>}
  <div className="campus-photo-count"><strong>{total} / {max} photos</strong><span role="status" aria-live="polite">{pending>0?'Préparation, encore '+pending+'…':full?'Maximum atteint':total?'Tu peux en ajouter':'1 photo minimum'}</span></div>
  {(total>0||pending>0)&&<ul className="campus-photo-tiles">
   {existing.map((url,i)=><Tile key={url} src={url} index={i} disabled={locked}
     onRemove={()=>onExistingChange(existing.filter(x=>x!==url))}
     onFirst={()=>onExistingChange([url,...existing.filter(x=>x!==url)])}/>)}
   {files.map((file,i)=><Tile key={(known.current.get(file)||photoKey(file))+i} file={file} index={existing.length+i} disabled={locked}
     onRemove={()=>{setProblems([]);onFilesChange(previous=>previous.filter(f=>f!==file))}}
     onFirst={existing.length?undefined:()=>onFilesChange(previous=>[file,...previous.filter(f=>f!==file)])}/>)}
   {Array.from({length:pending},(_,i)=><li key={'wait'+i} className="campus-photo-tile is-loading" aria-hidden="true"><i/></li>)}
  </ul>}
  {!full&&<div className="campus-photo-sources">
   {source('','Galerie',<GalleryIcon/>,{multiple:true})}
   {source('-camera','Appareil photo',<CameraIcon/>,{capture:'environment'})}
  </div>}
  {(problems.length>0||error)&&<div className="campus-photo-problems" role="alert">
   {error&&<p>{error}</p>}{problems.map((text,i)=><p key={i}>{text}</p>)}
  </div>}
 </div>;
}
