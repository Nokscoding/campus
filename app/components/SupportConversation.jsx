'use client';
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {AvatarVisual,avatarUrl} from './CampusAvatarPicker';
import {PHOTO_EXTENSIONS,preparePhoto,safeUUID,uploadWithRetry} from '../lib/listing-photos';
import './SupportConversation.css';

const BUCKET='campus-support-media',PAGE=60,MAX_FILES=6,MAX_BYTES=25*1024*1024;
const OTHER={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','video/3gpp':'3gp','application/pdf':'pdf'};
const links=new Map(); // liens signés, valables une heure
const day=value=>{
 const date=new Date(value),today=new Date(),yesterday=new Date(Date.now()-864e5);
 if(date.toDateString()===today.toDateString())return 'Aujourd’hui';
 if(date.toDateString()===yesterday.toDateString())return 'Hier';
 return date.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
};
const hour=value=>new Date(value).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const readable=error=>/failed to fetch|load failed|networkerror|connexion/i.test(error?.message||'')?'Connexion coupée':error?.message||'Envoi impossible';
function Text({children}){
 return String(children).split(/(https:\/\/[^\s<]+)/g).map((part,i)=>i%2?<a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow">{part}</a>:part);
}
async function prepareAttachment(file){
 const ext=(file.name||'').split('.').pop().toLowerCase(),type=file.type||({mp4:'video/mp4',mov:'video/quicktime',pdf:'application/pdf',webm:'video/webm','3gp':'video/3gpp'})[ext]||'';
 if(type.startsWith('video/')||type==='application/pdf'){
  if(!OTHER[type])throw Error('ce format n’est pas accepté. Envoie une vidéo MP4');
  if(file.size>MAX_BYTES)throw Error('fichier trop lourd (25 Mo maximum)');
  return new File([file],file.name||'fichier',{type});
 }
 return preparePhoto(file,{maxSide:1600});
}
function useLink(sb,path){
 const [url,setUrl]=useState(()=>links.get(path)?.until>Date.now()?links.get(path).url:null);
 useEffect(()=>{
  if(url||!path)return;let active=true;
  sb.storage.from(BUCKET).createSignedUrl(path,3600).then(({data})=>{
   if(!data?.signedUrl)return;
   links.set(path,{url:data.signedUrl,until:Date.now()+3300e3});if(active)setUrl(data.signedUrl);
  }).catch(()=>{});
  return()=>{active=false};
 },[sb,path,url]);
 return url;
}
function Attachment({sb,item,onZoom,onReady}){
 const url=useLink(sb,item.path),type=item.type||'';
 if(type.startsWith('image/'))return <button type="button" className="support-media" disabled={!url} onClick={()=>onZoom(url)} aria-label="Agrandir la photo">{url&&<img src={url} alt={item.name||'Photo'} onLoad={onReady}/>}</button>;
 if(type.startsWith('video/'))return url?<video className="support-media" src={url} controls playsInline preload="metadata"/>:<span className="support-media"/>;
 return <a className="support-file" href={url||undefined} target="_blank" rel="noopener noreferrer">{item.name||'Document'}</a>;
}
function LocalPreview({file,onRemove}){
 const [url,setUrl]=useState(null),image=file.type.startsWith('image/');
 useEffect(()=>{if(!image)return;const next=URL.createObjectURL(file);setUrl(next);return()=>URL.revokeObjectURL(next)},[file,image]);
 return <span className="support-pick">{url?<img src={url} alt=""/>:<small>{file.type==='application/pdf'?'PDF':'Vidéo'}</small>}{onRemove&&<button type="button" onClick={onRemove} aria-label="Retirer ce fichier">×</button>}</span>;
}

/* Fil de discussion commun au site et à l'ERP. */
export default function SupportConversation({sb,threadId,ensureThread,asStaff=false,quick=[],intro=null,onThread,autoFocus=false}){
 const [messages,setMessages]=useState([]),[people,setPeople]=useState({}),[thread,setThread]=useState(null),[limit,setLimit]=useState(PAGE),[loading,setLoading]=useState(Boolean(threadId)),[problem,setProblem]=useState('');
 const [text,setText]=useState(''),[files,setFiles]=useState([]),[preparing,setPreparing]=useState(0),[outbox,setOutbox]=useState([]),[zoom,setZoom]=useState(null);
 const list=useRef(null),field=useRef(null),picker=useRef(null),atBottom=useRef(true),busy=useRef(false),known=useRef(new Set());
 const mine=asStaff?'staff':'student',threadCallback=useRef(onThread);threadCallback.current=onThread;

 const load=useCallback(async()=>{
  if(!sb||!threadId)return;
  const [m,t]=await Promise.all([
   sb.from('campus_support_messages').select('id,sender_id,sender_role,body,attachments,created_at').eq('thread_id',threadId).order('created_at',{ascending:false}).limit(limit),
   sb.from('campus_support_threads').select('id,student_id,agent_id,status,student_unread,staff_unread').eq('id',threadId).maybeSingle()
  ]);
  setLoading(false);
  if(m.error){setProblem('Les messages n’ont pas pu être chargés. Nouvel essai automatique…');return}
  setProblem('');
  const next=[...(m.data||[])].reverse();
  setMessages(old=>old.length===next.length&&old.at(-1)?.id===next.at(-1)?.id?old:next);
  if(t.data){
   setThread(t.data);threadCallback.current?.(t.data);
   if(document.visibilityState==='visible'&&(asStaff?t.data.staff_unread:t.data.student_unread)>0)
    sb.rpc('campus_support_read',{p_thread:threadId,p_as_staff:asStaff}).then(()=>window.dispatchEvent(new Event('campus:support-read')),()=>{});
  }
  const ids=[t.data?.agent_id,...next.filter(x=>x.sender_role==='staff').map(x=>x.sender_id)].filter(id=>id&&!known.current.has(id));
  if(ids.length){
   ids.forEach(id=>known.current.add(id));
   const {data}=await sb.rpc('campus_support_people',{p_thread:threadId});
   if(data)setPeople(old=>({...old,...Object.fromEntries(data.map(p=>[p.user_id,p]))}));
  }
 },[sb,threadId,limit,asStaff]);
 useEffect(()=>{
  if(!threadId){setLoading(false);return}
  load();
  const channel=sb.channel('campus-support-'+threadId+'-'+mine)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'campus_support_messages',filter:'thread_id=eq.'+threadId},load)
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'campus_support_threads',filter:'id=eq.'+threadId},load).subscribe();
  const visible=()=>{if(document.visibilityState==='visible')load()};
  const timer=setInterval(visible,9000);
  document.addEventListener('visibilitychange',visible);window.addEventListener('online',visible);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible);sb.removeChannel(channel)};
 },[threadId,load]); // eslint-disable-line react-hooks/exhaustive-deps
 const stick=useCallback(()=>{if(atBottom.current&&list.current)list.current.scrollTop=list.current.scrollHeight},[]);
 useLayoutEffect(stick,[messages,outbox,loading,stick]);
 useEffect(()=>{const el=list.current;if(!el||typeof ResizeObserver==='undefined')return;const watch=new ResizeObserver(stick);watch.observe(el);return()=>watch.disconnect()},[stick]);
 useEffect(()=>{if(autoFocus&&window.matchMedia('(pointer:fine)').matches)field.current?.focus()},[autoFocus]);
 useLayoutEffect(()=>{const el=field.current;if(!el)return;el.style.height='auto';el.style.height=Math.min(el.scrollHeight,132)+'px'},[text]);
 useEffect(()=>{if(!zoom)return;const close=e=>{if(e.key==='Escape'){e.stopPropagation();setZoom(null)}};document.addEventListener('keydown',close,true);return()=>document.removeEventListener('keydown',close,true)},[zoom]);

 async function addFiles(event){
  const input=event.currentTarget,chosen=Array.from(input.files||[]).slice(0,MAX_FILES-files.length);
  if(!chosen.length)return;
  setPreparing(chosen.length);const issues=[];
  for(const file of chosen){
   try{const ready=await prepareAttachment(file);setFiles(old=>[...old,ready].slice(0,MAX_FILES))}catch(e){issues.push((file.name||'Fichier')+' : '+e.message+'.')}
   setPreparing(n=>n-1);
  }
  try{input.value=''}catch{}
  setProblem(issues.join(' '));
 }
 async function deliver(item){
  setOutbox(old=>old.map(x=>x.key===item.key?{...x,error:null}:x));
  try{
   const id=threadId||await ensureThread();
   if(!id)throw Error('La discussion n’a pas pu s’ouvrir.');
   const attachments=[];
   for(const file of item.files){
    if(!item.sent.has(file)){
     const path=id+'/'+safeUUID()+'.'+(PHOTO_EXTENSIONS[file.type]||OTHER[file.type]);
     await uploadWithRetry(sb.storage.from(BUCKET),path,file);item.sent.set(file,path);
    }
    attachments.push({path:item.sent.get(file),name:String(file.name||'').slice(0,150),type:file.type});
   }
   const {error}=await sb.rpc('campus_support_send',{p_thread:id,p_body:item.body,p_attachments:attachments,p_as_staff:asStaff});
   if(error)throw error;
   await load();
   setOutbox(old=>old.filter(x=>x.key!==item.key));
   window.dispatchEvent(new Event('campus:support-read'));
  }catch(e){setOutbox(old=>old.map(x=>x.key===item.key?{...x,error:readable(e)}:x))}
 }
 function send(event){
  event?.preventDefault();
  const body=text.trim();
  if((!body&&!files.length)||preparing||busy.current)return;
  busy.current=true;
  const item={key:safeUUID(),body:body.slice(0,2000),files,sent:new Map(),error:null};
  atBottom.current=true;setOutbox(old=>[...old,item]);setText('');setFiles([]);setProblem('');field.current?.focus();
  deliver(item).finally(()=>{busy.current=false});
 }
 const lastMine=messages.filter(m=>m.sender_role===mine).at(-1)?.id,seen=thread&&(asStaff?thread.student_unread:thread.staff_unread)===0;
 return <div className="support-conversation">
  <div className="support-messages" ref={list} onScroll={e=>{const el=e.currentTarget;atBottom.current=el.scrollHeight-el.scrollTop-el.clientHeight<90}} role="log" aria-label="Messages" aria-live="polite">
   {messages.length>=limit&&<button type="button" className="support-more" onClick={()=>{atBottom.current=false;setLimit(n=>n+PAGE)}}>Voir les messages précédents</button>}
   {loading?<p className="support-hint">Chargement…</p>:!messages.length&&!outbox.length&&intro}
   {messages.map((m,i)=>{
    const previous=messages[i-1],own=m.sender_role===mine,person=people[m.sender_id],newDay=!previous||new Date(previous.created_at).toDateString()!==new Date(m.created_at).toDateString();
    const first=newDay||previous.sender_id!==m.sender_id||previous.sender_role!==m.sender_role,staff=m.sender_role==='staff';
    return <div key={m.id}>{newDay&&<p className="support-day">{day(m.created_at)}</p>}
     <div className={'support-row'+(own?' own':'')}>
      {!own&&staff&&<span className="support-face">{first&&<AvatarVisual choice={person?.avatar_choice} photoUrl={person?.avatar_choice==='custom'?avatarUrl(sb,person.avatar_path,person.avatar_updated_at):null} size="chat" label={person?.display_name||'Équipe CAMPUS'}/>}</span>}
      <div className="support-bubble">{first&&staff&&<strong>{person?.display_name||'Équipe CAMPUS'}</strong>}
       {(m.attachments||[]).map(a=><Attachment key={a.path} sb={sb} item={a} onZoom={setZoom} onReady={stick}/>)}
       {m.body&&<p><Text>{m.body}</Text></p>}<small>{hour(m.created_at)}{own&&m.id===lastMine&&seen?' · Vu':''}</small></div>
     </div></div>;
   })}
   {outbox.map(item=><div key={item.key} className="support-row own"><div className={'support-bubble is-pending'+(item.error?' is-failed':'')}>{item.files.length>0&&<span className="support-picks">{item.files.map((f,i)=><LocalPreview key={i} file={f}/>)}</span>}{item.body&&<p>{item.body}</p>}{item.error?<button type="button" onClick={()=>deliver(item)}>{item.error} · Renvoyer</button>:<small>Envoi…</small>}</div></div>)}
  </div>
  {problem&&<p className="support-problem" role="alert">{problem}</p>}
  {quick.length>0&&!text&&!files.length&&<div className="support-quick">{quick.map(q=><button key={q.label} type="button" onClick={()=>{setText(q.text);field.current?.focus()}}>{q.label}</button>)}</div>}
  <form className="support-composer" onSubmit={send}>
   {(files.length>0||preparing>0)&&<div className="support-picks">{files.map((f,i)=><LocalPreview key={i} file={f} onRemove={()=>setFiles(old=>old.filter(x=>x!==f))}/>)}{Array.from({length:preparing},(_,i)=><span key={'p'+i} className="support-pick is-loading"><i/></span>)}</div>}
   <div>
    <button type="button" className="support-attach" disabled={files.length>=MAX_FILES||preparing>0} onClick={()=>picker.current?.click()} aria-label="Joindre une photo, une vidéo ou un PDF"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></button>
    <input ref={picker} type="file" multiple hidden accept="image/*,video/*,application/pdf" onChange={addFiles}/>
    <textarea ref={field} rows={1} maxLength={2000} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&window.matchMedia('(pointer:fine)').matches)send(e)}} placeholder="Écris ton message" aria-label="Message"/>
    <button type="submit" className="support-send" disabled={(!text.trim()&&!files.length)||preparing>0} aria-label="Envoyer"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
   </div>
  </form>
  {zoom&&<div className="support-zoom" role="dialog" aria-modal="true" aria-label="Photo" onClick={()=>setZoom(null)}><button type="button" autoFocus aria-label="Fermer la photo">×</button><img src={zoom} alt="Photo envoyée"/></div>}
 </div>;
}
