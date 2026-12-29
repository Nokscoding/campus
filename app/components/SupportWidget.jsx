'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {createClient} from '@supabase/supabase-js';
import {AvatarVisual,avatarUrl} from './CampusAvatarPicker';
import SupportConversation from './SupportConversation';
import './SupportWidget.css';

const QUICK=[['Ma commande','Bonjour, j’ai une question sur ma commande : '],['Mon annonce','Bonjour, j’ai une question sur mon annonce : '],['Un bug','Bonjour, j’ai un problème sur le site : '],['Mon compte','Bonjour, j’ai besoin d’aide avec mon compte : ']].map(([label,text])=>({label,text}));
/* Discussion avec l'équipe, disponible sur tout le site. Ouverture : événement « campus:support-open » ou /aide?chat=1. */
export default function SupportWidget(){
 const pathname=usePathname()||'/';
 const sb=useMemo(()=>{const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return u&&k?createClient(u,k):null},[]);
 const [userId,setUserId]=useState(null),[open,setOpen]=useState(false),[thread,setThread]=useState(null),[status,setStatus]=useState(null),[agent,setAgent]=useState(null),[ready,setReady]=useState(true),[mounted,setMounted]=useState(false),[atFooter,setAtFooter]=useState(false);
 const panel=useRef(null);
 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{
  if(!sb)return;let live=true;
  sb.auth.getUser().then(({data})=>{if(live)setUserId(data.user?.id||null)}).catch(()=>{});
  const {data:{subscription}}=sb.auth.onAuthStateChange((_e,session)=>{if(live)setUserId(session?.user?.id||null)});
  return()=>{live=false;subscription.unsubscribe()};
 },[sb]);
 const refresh=useCallback(async()=>{
  if(!sb||!userId){setThread(null);return}
  const {data,error}=await sb.from('campus_support_threads').select('id,agent_id,student_unread').eq('student_id',userId).maybeSingle();
  if(error){if(/does not exist|schema cache|42P01|PGRST205/i.test(error.message+error.code))setReady(false);return}
  setReady(true);setThread(data||null);
 },[sb,userId]);
 useEffect(()=>{
  refresh();if(!sb||!userId)return;
  const channel=sb.channel('campus-support-widget-'+userId).on('postgres_changes',{event:'*',schema:'public',table:'campus_support_threads',filter:'student_id=eq.'+userId},refresh).subscribe();
  const visible=()=>{if(document.visibilityState==='visible')refresh()};
  const timer=setInterval(visible,45000);
  document.addEventListener('visibilitychange',visible);window.addEventListener('campus:support-read',refresh);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('campus:support-read',refresh);sb.removeChannel(channel)};
 },[sb,userId,refresh]);
 useEffect(()=>{
  const show=()=>setOpen(true);
  window.addEventListener('campus:support-open',show);
  return()=>window.removeEventListener('campus:support-open',show);
 },[]);
 useEffect(()=>{if(pathname==='/aide'&&new URLSearchParams(window.location.search).get('chat')==='1')setOpen(true)},[pathname]);
 useEffect(()=>{
  if(!open||!sb)return;let live=true;
  const check=()=>sb.rpc('campus_support_status').then(({data,error})=>{if(!live)return;if(error){if(/could not find|does not exist|schema cache/i.test(error.message))setReady(false);return}setStatus(data)},()=>{});
  check();const timer=setInterval(check,40000);
  return()=>{live=false;clearInterval(timer)};
 },[open,sb]);
 useEffect(()=>{
  if(!thread?.agent_id||!open){return}let live=true;
  sb.rpc('campus_support_people',{p_thread:thread.id}).then(({data})=>{if(live)setAgent((data||[]).find(p=>p.user_id===thread.agent_id)||null)},()=>{});
  return()=>{live=false};
 },[sb,open,thread?.id,thread?.agent_id]);
 // Le clavier du téléphone réduit la fenêtre au lieu de cacher le champ de saisie.
 useEffect(()=>{
  if(!open)return;
  const mobile=window.matchMedia('(max-width:640px)').matches,overflow=document.body.style.overflow,view=window.visualViewport;
  if(mobile)document.body.style.overflow='hidden';
  const fit=()=>{if(panel.current&&mobile&&view){panel.current.style.height=view.height+'px';panel.current.style.top=view.offsetTop+'px'}};
  fit();view?.addEventListener('resize',fit);view?.addEventListener('scroll',fit);
  const escape=e=>{if(e.key==='Escape')setOpen(false)};
  document.addEventListener('keydown',escape);
  return()=>{document.body.style.overflow=overflow;view?.removeEventListener('resize',fit);view?.removeEventListener('scroll',fit);document.removeEventListener('keydown',escape)};
 },[open]);
 useEffect(()=>{
  const check=()=>{const footer=document.querySelector('footer');setAtFooter(Boolean(footer)&&footer.getBoundingClientRect().top<window.innerHeight-20)};
  check();window.addEventListener('scroll',check,{passive:true});window.addEventListener('resize',check);
  return()=>{window.removeEventListener('scroll',check);window.removeEventListener('resize',check)};
 },[pathname]);
 const ensureThread=useCallback(async()=>{
  const {data,error}=await sb.rpc('campus_support_open');
  if(error)throw error;
  setThread(old=>old||{id:data,agent_id:null,student_unread:0});return data;
 },[sb]);
 const unread=thread?.student_unread||0;
 useEffect(()=>{window.dispatchEvent(new CustomEvent('campus:support-unread',{detail:unread}))},[unread,pathname]);
 if(!mounted)return null;
 const online=Boolean(status?.online),face=agent||status?.agents?.[0]||null;
 const hidden=/^\/(vendre|annonce|aide|concours|panier)(\/|$)/.test(pathname)||(/^\/compte/.test(pathname)&&!unread);
 return createPortal(<>
  {!open&&!hidden&&<button type="button" className={'support-launch'+(atFooter?' is-away':'')} tabIndex={atFooter?-1:0} onClick={()=>setOpen(true)} aria-label={'Aide'+(unread?', '+unread+' nouveau message':'')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-2.9-.38-4.12-1.04L3 20l1.08-4.2a8.5 8.5 0 1 1 15.92-4.3z"/></svg>Aide{unread>0&&<b>{unread>9?'9+':unread}</b>}</button>}
  {open&&<section ref={panel} className="support-window" role="dialog" aria-label="Discussion avec CAMPUS">
   <header><span className="support-window-face">{face?<AvatarVisual choice={face.avatar_choice} photoUrl={face.avatar_choice==='custom'?avatarUrl(sb,face.avatar_path,face.avatar_updated_at):null} size="chat" label={face.display_name||'Agent CAMPUS'}/>:<img src="/brand/campus-clair.webp" alt=""/>}<i className={online?'on':''}/></span>
    <div><strong>{agent?.display_name||face?.display_name||'Assistance CAMPUS'}</strong><span>{online?'En ligne':'Absent, nous répondrons dès notre retour'}</span></div>
    <button type="button" onClick={()=>setOpen(false)} aria-label="Fermer la discussion">×</button></header>
   {!ready?<div className="support-gate"><h2>La discussion ouvre bientôt</h2><p>En attendant, notre équipe te répond sur WhatsApp ou par e-mail.</p><Link className="button" href="/aide" onClick={()=>setOpen(false)}>Voir le centre d’aide</Link></div>:
    !userId?<div className="support-gate"><h2>Connecte-toi pour discuter</h2><p>Tu retrouveras la réponse ici, même si un agent te répond plus tard.</p><Link className="button" href="/compte?retour=aide">Se connecter</Link><Link className="button outline" href="/aide" onClick={()=>setOpen(false)}>Voir le centre d’aide</Link></div>:
    <SupportConversation key={userId} sb={sb} threadId={thread?.id||null} ensureThread={ensureThread} quick={thread?.id?[]:QUICK} autoFocus
     intro={<div className="support-intro"><h2>Comment pouvons-nous t’aider ?</h2><p>{online?'Un agent est en ligne. Pose ta question, tu peux joindre des photos ou une vidéo.':'Laisse ta question maintenant. Un agent la verra dès sa connexion et tu recevras une notification.'}</p></div>}/>}
  </section>}
 </>,document.body);
}
