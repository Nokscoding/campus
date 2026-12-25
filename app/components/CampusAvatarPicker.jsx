'use client';
import {useMemo,useRef,useState} from 'react';
import {decodePhoto} from '../lib/listing-photos';
import CampusSheet from './CampusSheet';
import {CampusIcon} from './CampusIcon';
import './CampusAvatarSheet.css';
export const CAMPUS_AVATARS=[
 {id:'avatar-01',label:'Inès'},
 {id:'avatar-02',label:'Malik'},
 {id:'avatar-03',label:'Jade'},
 {id:'avatar-04',label:'Léo'},
 {id:'avatar-05',label:'Naomi'},
 {id:'avatar-06',label:'Samuel'},
 {id:'avatar-07',label:'Emma'},
 {id:'avatar-08',label:'Jordan'},
 {id:'avatar-09',label:'Maya'},
 {id:'avatar-10',label:'Noks'},
 {id:'avatar-11',label:'Ethan'}
];
export function avatarUrl(sb,path,updatedAt){
 if(!sb||!path)return null;
 const {data}=sb.storage.from('campus-profile-photos').getPublicUrl(path);
 if(!data?.publicUrl)return null;
 return data.publicUrl+'?t='+encodeURIComponent(updatedAt||'1');
}
export function AvatarVisual({choice,photoUrl,className='',label,size='regular'}){
 const index=CAMPUS_AVATARS.findIndex(v=>v.id===choice);
 const css=choice==='avatar-09'
  ? {backgroundImage:"url('https://res.cloudinary.com/jrgtsxkt/image/upload/v1795113099/campus/avatars/avatar-09-tresses-noires.webp')",backgroundSize:'cover',backgroundPosition:'center'}
  : index>=0 ? {backgroundImage:"url('https://res.cloudinary.com/jrgtsxkt/image/upload/e_upscale/f_webp,q_90/v1795169694/campus/avatars/campus-avatar-sprite-original.webp')",
  backgroundSize:'400% 300%',backgroundPosition:(index%4)*100/3+'% '+Math.floor(index/4)*50+'%'} : null;
 return <span className={'campus-avatar-visual '+className+' campus-avatar-'+size} style={choice==='custom'&&photoUrl?{backgroundImage:'url('+JSON.stringify(photoUrl).slice(1,-1)+')',backgroundSize:'cover',backgroundPosition:'center'}:css||{}} role="img" aria-label={label||'Avatar CAMPUS'}>
 {!css&&!(choice==='custom'&&photoUrl)&&<span aria-hidden="true">C</span>}
 </span>;
}
async function imageToWebp(file){
 if(!file?.size)throw Error('Cette photo est vide. Télécharge-la d’abord sur ton téléphone si elle est dans Google Photos ou iCloud.');
 if(file.size>45*1024*1024)throw Error('La photo est trop lourde (45 Mo maximum).');
 let decoded;
 try{decoded=await decodePhoto(file)}catch{throw Error('Ce format de photo ne s’ouvre pas sur ton appareil. Fais une capture d’écran de la photo et importe la capture.')}
 try{
  const square=Math.min(decoded.width,decoded.height),canvas=document.createElement('canvas');
  canvas.width=canvas.height=400;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Impossible de préparer la photo sur cet appareil.');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,400,400);
  ctx.drawImage(decoded.source,(decoded.width-square)/2,(decoded.height-square)/2,square,square,0,0,400,400);
  const encode=type=>new Promise(resolve=>canvas.toBlob(resolve,type,0.82));
  let blob=await encode('image/webp');
  if(!blob||blob.type!=='image/webp'){
   const jpeg=await encode('image/jpeg');
   if(!jpeg)throw Error('Impossible de préparer la photo sur cet appareil.');
   const response=await fetch('/api/avatar',{method:'POST',headers:{'content-type':'image/jpeg'},body:jpeg});
   if(!response.ok)throw Error('La photo n’a pas pu être convertie. Réessaie dans un instant.');
   blob=new Blob([await response.arrayBuffer()],{type:'image/webp'});
  }
  if(blob.size>524288)throw Error('La photo reste trop lourde. Choisis une autre photo.');
  return blob;
 }finally{decoded.release()}
}
export default function AvatarPicker({sb,user,profile,onSaved}){
 const [saving,setSaving]=useState(false),[message,setMessage]=useState(''),[status,setStatus]=useState('info'),[open,setOpen]=useState(false),[picked,setPicked]=useState(null);
 const input=useRef(null);
 const current=profile.avatar_choice;
 const photoUrl=useMemo(()=>current==='custom'?avatarUrl(sb,profile.avatar_path,profile.avatar_updated_at):null,[sb,current,profile.avatar_path,profile.avatar_updated_at]);
 const shown=picked||current,changed=Boolean(picked&&picked!==current);
 const show=()=>{setPicked(null);setMessage('');setOpen(true)};
 function notifyAvatarChange(data){
  onSaved(data);
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('campus:avatar-updated',{detail:{userId:user.id,avatar_choice:data.avatar_choice,avatar_path:data.avatar_path,avatar_updated_at:data.avatar_updated_at}}));
 }
 async function selectAvatar(id){
  if(saving||!sb||!user||id===current)return;
  setSaving(true);setMessage('');
  try{
   if(profile.avatar_path){
    const {error:deleteError}=await sb.storage.from('campus-profile-photos').remove([profile.avatar_path]);
    if(deleteError)throw new Error('Impossible de supprimer ta photo précédente. Réessaie.');
   }
   const date=new Date().toISOString();
   const {data,error}=await sb.from('campus_profiles').upsert({user_id:user.id,avatar_choice:id,avatar_path:null,avatar_updated_at:date},{onConflict:'user_id'}).select('avatar_choice,avatar_path,avatar_updated_at').single();
   if(error)throw error;
   notifyAvatarChange(data);setPicked(null);setOpen(false);setStatus('success');setMessage('Avatar enregistré.');
  }catch(e){setStatus('error');setMessage(e.message||"L'avatar n'a pas pu être enregistré.")}
  finally{setSaving(false)}
 }
 async function uploadCustom(event){
  const field=event.currentTarget,file=field.files?.[0];
  if(!file||!sb||!user||saving)return;
  setSaving(true);setStatus('info');setMessage('Préparation de ta photo…');
  try{
   const blob=await imageToWebp(file);
   setMessage('Enregistrement de la photo…');
   const path=user.id+'/avatar.webp';
   const {error:uploadError}=await sb.storage.from('campus-profile-photos').upload(path,blob,{contentType:'image/webp',cacheControl:'3600',upsert:true});
   if(uploadError)throw uploadError;
   const date=new Date().toISOString();
   const {data,error}=await sb.from('campus_profiles').upsert({user_id:user.id,avatar_choice:'custom',avatar_path:path,avatar_updated_at:date},{onConflict:'user_id'}).select('avatar_choice,avatar_path,avatar_updated_at').single();
   if(error)throw error;
   notifyAvatarChange(data);setPicked(null);setOpen(false);setStatus('success');setMessage('Ta photo de profil a été enregistrée.');
  }catch(e){setStatus('error');setMessage(e.message||'Impossible de téléverser la photo.')}
  finally{setSaving(false);try{field.value=''}catch{}}
 }
 const feedback=message&&<p className={'campus-avatar-result '+(status==='error'?'error':status==='success'?'success':'')} role={status==='error'?'alert':'status'}>{message}</p>;
 return <section className="campus-avatar-card" aria-label="Photo de profil">
  <button type="button" className="campus-avatar-edit" onClick={show} aria-label="Changer ma photo de profil"><AvatarVisual choice={current} photoUrl={photoUrl} size="large"/><span><CampusIcon name="camera" size={17}/></span></button>
  <div><strong>{profile.display_name||'Ma photo de profil'}</strong><button type="button" className="campus-avatar-change" onClick={show}>Changer ma photo</button>{!open&&feedback}</div>
  <CampusSheet open={open} onClose={()=>setOpen(false)} locked={saving} title="Ma photo de profil"
   footer={<><button type="button" className="button" disabled={saving||!changed} onClick={()=>selectAvatar(picked)}>{saving?'Enregistrement…':changed?'Utiliser cet avatar':'Choisis un avatar ci-dessus'}</button><button type="button" className="button outline" disabled={saving} onClick={()=>input.current?.click()}><CampusIcon name="upload" size={18}/>Importer ma photo</button></>}>
   <div className="campus-avatar-stage"><AvatarVisual key={shown} choice={shown} photoUrl={shown==='custom'?photoUrl:null} size="stage"/></div>
   {feedback}
   <div className="campus-avatar-grid" role="group" aria-label="Choisir un avatar">
    {CAMPUS_AVATARS.map(item=><button type="button" key={item.id} aria-label={item.label} aria-pressed={shown===item.id} className={'campus-avatar-item'+(shown===item.id?' selected':'')} disabled={saving} onClick={()=>{setPicked(item.id);setMessage('')}}><AvatarVisual choice={item.id} label={item.label}/>{shown===item.id&&<span className="campus-avatar-check" aria-hidden="true">✓</span>}</button>)}
   </div>
   <input ref={input} type="file" accept="image/*" aria-label="Importer une photo personnelle" onChange={uploadCustom} hidden/>
  </CampusSheet>
 </section>;
}
