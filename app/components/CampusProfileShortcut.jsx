'use client';
import Link from 'next/link';
import {useEffect,useMemo,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {AvatarVisual,avatarUrl} from './CampusAvatarPicker';
import CampusSheet from './CampusSheet';
import {unsubscribeFromCampusPush} from './CampusPushControl';
import {CampusIcon} from './CampusIcon';
import {CartShortcut} from './CampusShelf';
import {forgetAccountShelf} from '../lib/shelf';
import './CampusProfileMenu.css';

const FIELDS='display_name,university,avatar_choice,avatar_path,avatar_updated_at';
const ENTRIES=[['achats','Mes achats','bag'],['ventes','Mes ventes','cash'],['annonces','Mes annonces','tag'],['notifications','Notifications','bell'],['profil','Mon profil et ma photo','user']];
export default function CampusProfileShortcut(){
 const sb=useMemo(()=>{const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return u&&k?createClient(u,k):null},[]);
 const [user,setUser]=useState(null),[profile,setProfile]=useState(null),[open,setOpen]=useState(false),[leaving,setLeaving]=useState(false);
 const userId=user?.id||null;
 useEffect(()=>{
  if(!sb)return;
  let mounted=true;
  sb.auth.getUser().then(({data})=>{if(mounted)setUser(data.user||null)}).catch(()=>{if(mounted)setUser(null)});
  const {data:{subscription}}=sb.auth.onAuthStateChange((_event,session)=>{if(mounted)setUser(session?.user||null)});
  return()=>{mounted=false;subscription.unsubscribe()};
 },[sb]);
 useEffect(()=>{
  if(!sb||!userId){setProfile(null);return}
  let active=true;
  sb.from('campus_profiles').select(FIELDS).eq('user_id',userId).maybeSingle()
   .then(({data,error})=>{if(active)setProfile(!error&&data?data:null)});
  return()=>{active=false};
 },[sb,userId,open]);
 useEffect(()=>{
  const changed=event=>{
   if(event.detail?.userId===userId)setProfile(old=>({...old,avatar_choice:event.detail.avatar_choice,avatar_path:event.detail.avatar_path,avatar_updated_at:event.detail.avatar_updated_at}));
  };
  window.addEventListener('campus:avatar-updated',changed);
  return()=>window.removeEventListener('campus:avatar-updated',changed);
 },[userId]);
 const hasAvatar=profile?.avatar_choice==='custom'?Boolean(profile.avatar_path):/^avatar-(0[1-9]|1[01])$/.test(profile?.avatar_choice||'');
 const photoUrl=profile?.avatar_choice==='custom'?avatarUrl(sb,profile.avatar_path,profile.avatar_updated_at):null;
 const picture=userId&&hasAvatar?<AvatarVisual choice={profile.avatar_choice} photoUrl={photoUrl} size="header" label="Ma photo de profil"/>:<CampusIcon name="user" size={22}/>;
 function go(tab){setOpen(false);window.dispatchEvent(new CustomEvent('campus:account-tab',{detail:tab}))}
 async function logout(){
  setLeaving(true);
  try{await unsubscribeFromCampusPush(sb);await sb.auth.signOut();forgetAccountShelf()}catch{}
  window.location.assign('/');
 }
 if(!userId)return <><CartShortcut/><Link href="/compte" className="campus-profile-shortcut" aria-label="Se connecter ou créer un compte CAMPUS" title="Connexion / inscription">{picture}</Link></>;
 return <>
  <CartShortcut/>
  <button type="button" className="campus-profile-shortcut is-connected" aria-label="Ouvrir mon menu CAMPUS" aria-haspopup="dialog" aria-expanded={open} title="Mon compte" onClick={()=>setOpen(true)}>{picture}</button>
  <CampusSheet open={open} onClose={()=>setOpen(false)} label="Mon compte CAMPUS" className="campus-profile-sheet">
   <div className="campus-profile-id"><span className="campus-profile-pic">{picture}</span><div><strong>{profile?.display_name||'Mon compte'}</strong><span>{profile?.university||user.email}</span></div></div>
   <nav className="campus-profile-menu" aria-label="Mon compte">
    <Link href="/vendre" className="is-main" onClick={()=>setOpen(false)}><CampusIcon name="plus"/>Vendre un produit</Link>
    <div className="campus-profile-pair"><Link href="/favoris" onClick={()=>setOpen(false)}><CampusIcon name="heart"/>Favoris</Link><Link href="/panier" onClick={()=>setOpen(false)}><CampusIcon name="cart"/>Panier</Link></div>
    {ENTRIES.map(([id,label,icon])=><Link key={id} href={'/compte?onglet='+id} onClick={()=>go(id)}><CampusIcon name={icon}/>{label}</Link>)}
    <Link href="/aide" onClick={()=>setOpen(false)}><CampusIcon name="help"/>Centre d’aide</Link>
    <button type="button" className="is-exit" disabled={leaving} onClick={logout}><CampusIcon name="exit"/>{leaving?'Déconnexion…':'Se déconnecter'}</button>
   </nav>
  </CampusSheet>
 </>;
}
