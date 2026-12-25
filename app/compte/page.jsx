'use client';
import Link from 'next/link';
import CampusProfileShortcut from '../components/CampusProfileShortcut';
import CampusNotificationBell from '../components/CampusNotificationBell';
import {forgetAccountShelf} from '../lib/shelf';
import StockEditor from '../components/StockEditor';
import {CampusIcon} from '../components/CampusIcon';
import './account.css';
import {displaySellerMoney} from '../components/SellerCommissionPreview';
import CampusPushControl,{unsubscribeFromCampusPush} from '../components/CampusPushControl';import AvatarPicker,{AvatarVisual,avatarUrl} from '../components/CampusAvatarPicker';import {useEffect,useMemo,useState} from 'react';import {createClient} from '@supabase/supabase-js';import {authMessage} from '../lib/auth-messages';import {UNIVERSITIES,validUniversity} from '../lib/campus-schools';
const listingStatusLabels={draft:'Brouillon',pending:'En modération',published:'Publiée',rejected:'Refusée',hidden:'Masquée — action requise',deleted:'Supprimée',archived:'Archivée',reserved:'Réservée',sold:'Vendue'};
const names={requested:'Demande reçue',awaiting_confirmation:'Frais à confirmer',assigned:'Agent affecté',pickup_scheduled:'Retrait programmé',collected:'Produit récupéré',inspecting:'Inspection',approved:'Produit vérifié',delivery:'En livraison',paid:'Paiement encaissé',completed:'Reçu par l’acheteur',cancelled:'Annulée',disputed:'Litige'};
function normalizeCampusPhone(value){
 const phone=String(value||'').replace(/[\s().-]/g,'');
 if(/^\+243[89]\d{8}$/.test(phone))return phone;
 if(/^243[89]\d{8}$/.test(phone))return '+'+phone;
 if(/^0[89]\d{8}$/.test(phone))return '+243'+phone.slice(1);
 if(/^[89]\d{8}$/.test(phone))return '+243'+phone;
 return null;
}
function completeCampusProfile(profile){
 const name=String(profile?.display_name||'').trim();
 return name.split(/\s+/).length>=2&&Boolean(normalizeCampusPhone(profile?.phone))&&validUniversity(profile?.university);
}
function productReturnPath(){
 try{const path=sessionStorage.getItem('campus_return_to_product')||'';return /^\/produit\/[0-9a-f-]{36}$/i.test(path)?path:null}catch{return null}
}
function authReturnTarget(){
 const explicit=new URLSearchParams(window.location.search).get('retour');
 if(explicit==='concours'||explicit==='vendre'||explicit==='aide'||explicit==='panier')return explicit;
 if(explicit==='produit')return productReturnPath()?'produit':null;
 try{if(sessionStorage.getItem('campus_return_to_listing')==='1')return 'vendre';if(sessionStorage.getItem('campus_return_to_rewards')==='1')return 'concours'}catch{}
 return null;
}
function authReturnUrl(){
 const target=authReturnTarget();
 return window.location.origin+'/compte'+(target?'?retour='+target:'');
}
function returnToProduct(){
 const path=productReturnPath();
 try{sessionStorage.removeItem('campus_return_to_product')}catch{}
 window.location.replace(path||'/');
}
function returnToHelp(){window.location.replace('/aide?chat=1')}
function returnToRewards(){
 try{sessionStorage.removeItem('campus_return_to_rewards')}catch{}
 window.location.replace('/concours#participation');
}
export default function Account(){
 const sb=useMemo(()=>{let u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return u&&k?createClient(u,k):null},[]);
 const [user,setUser]=useState(null),[loading,setLoading]=useState(true),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[signupFirstName,setSignupFirstName]=useState(''),[signupLastName,setSignupLastName]=useState(''),[signupPhone,setSignupPhone]=useState(''),[mode,setMode]=useState('login'),[notice,setNotice]=useState(''),[noticeKind,setNoticeKind]=useState('info'),[busy,setBusy]=useState(false),[active,setActive]=useState('achats'),[confirmPassword,setConfirmPassword]=useState(''),[signupUniversity,setSignupUniversity]=useState(''),[acceptedPolicies,setAcceptedPolicies]=useState(false),[resumeListing,setResumeListing]=useState(false);
 const [inspectionView,setInspectionView]=useState(null),[receiptView,setReceiptView]=useState(null),[notifications,setNotifications]=useState([]);const [orders,setOrders]=useState([]),[listings,setListings]=useState([]),[listingRevisions,setListingRevisions]=useState([]),[profile,setProfile]=useState({display_name:'',university:'',phone:'',sms_opt_in:false,avatar_choice:null,avatar_path:null,avatar_updated_at:null});
 async function refresh(account){if(!sb||!account)return;const [l,o,p,n,revs]=await Promise.all([sb.from('campus_listings').select('id,title,status,price,currency,images,stock').eq('seller_id',account.id).order('created_at',{ascending:false}).limit(80),sb.from('campus_orders').select('id,status,quantity,listing_id,product_price,seller_fee,delivery_fee,currency,buyer_id,campus_listings(title,seller_id)').order('created_at',{ascending:false}).limit(100),sb.from('campus_profiles').select('display_name,university,phone,sms_opt_in,avatar_choice,avatar_path,avatar_updated_at').eq('user_id',account.id).maybeSingle(),sb.from('campus_notifications').select('id,kind,title,body,read_at,listing_id,created_at').order('created_at',{ascending:false}).limit(50),sb.from('campus_listing_revisions').select('listing_id,status,rejection_reason,submitted_at').eq('seller_id',account.id).limit(100)]);setNotifications(n.data||[]);setListings(l.data||[]);setListingRevisions(revs.data||[]);setOrders((o.data||[]).filter(x=>x.buyer_id===account.id||x.campus_listings?.seller_id===account.id));const meta=account.user_metadata||{};
 const restoredName=String(meta.campus_display_name||[meta.campus_first_name,meta.campus_last_name].filter(Boolean).join(' ')).trim();
 const restoredPhone=normalizeCampusPhone(meta.campus_phone);
 let saved=p.data||null;
 if(meta.campus_signup==='true'&&validUniversity(meta.campus_university)){
  const changes={};
  if(!saved?.display_name?.trim()&&restoredName)changes.display_name=restoredName.slice(0,100);
  if(!normalizeCampusPhone(saved?.phone)&&restoredPhone)changes.phone=restoredPhone;
  if(!validUniversity(saved?.university))changes.university=meta.campus_university;
  if(!saved||Object.keys(changes).length){
   const recovered={...saved,...changes,user_id:account.id,university:changes.university||saved?.university||meta.campus_university};
   const {error:restoreError}=await sb.from('campus_profiles').upsert(recovered,{onConflict:'user_id'});
   if(!restoreError)saved=recovered;
  }
 }
 const nextProfile={display_name:'',university:'',phone:'',sms_opt_in:false,avatar_choice:null,avatar_path:null,avatar_updated_at:null,...saved};
 setProfile(nextProfile);
 if(!completeCampusProfile(nextProfile))setActive('profil');}
 useEffect(()=>{if(!sb){setLoading(false);return}let on=true;sb.auth.getUser().then(async({data})=>{if(!on)return;setUser(data.user||null);if(data.user)await refresh(data.user);if(on)setLoading(false)});const {data:{subscription}}=sb.auth.onAuthStateChange((event,session)=>{if(on){if(event==='PASSWORD_RECOVERY'){setMode('recovery');setNotice('Choisis un nouveau mot de passe pour ton compte.');setNoticeKind('info');}setUser(session?.user||null);if(session?.user)refresh(session.user);else{setOrders([]);setListings([]);setListingRevisions([]);setNotifications([]);setProfile({display_name:'',university:'',phone:'',sms_opt_in:false,avatar_choice:null,avatar_path:null,avatar_updated_at:null})}}});return()=>{on=false;subscription.unsubscribe()}},[sb]);
 useEffect(()=>{
  if(typeof window==='undefined')return;
  const params=new URLSearchParams(window.location.search);
  const target=params.get('onglet');
  if(params.get('retour')==='concours'){try{sessionStorage.setItem('campus_return_to_rewards','1')}catch{}}
  if(params.get('mode')==='signup')setMode('signup');
  if(['achats','ventes','annonces','profil','notifications'].includes(target))setActive(target);
  setResumeListing(authReturnTarget()==='vendre');
 },[]);
 useEffect(()=>{
  if(!resumeListing||loading||!user||mode==='recovery'||!sb)return;
  let active=true;
  (async()=>{
   const {data,error}=await sb.from('campus_profiles').select('display_name,phone,university').eq('user_id',user.id).maybeSingle();
   if(!active)return;
   if(!error&&completeCampusProfile(data)){
    try{sessionStorage.removeItem('campus_return_to_listing')}catch{}
    window.location.replace('/vendre?reprendre=1');
   }else{
    setActive('profil');
    setNotice('Ton annonce et tes photos sont sauvegardées. Complète ton nom, ton université et ton téléphone pour reprendre ton annonce sans rien ressaisir.');
    setNoticeKind('info');
   }
  })();
  return()=>{active=false};
 },[resumeListing,loading,user?.id,mode,sb]);
 useEffect(()=>{if(!sb||!user||loading||resumeListing||mode==='recovery')return;const target=authReturnTarget();if(target==='aide'){returnToHelp();return}if(!['concours','produit','panier'].includes(target))return;let active=true;sb.from('campus_profiles').select('display_name,phone,university').eq('user_id',user.id).maybeSingle().then(({data,error})=>{if(active&&!error&&completeCampusProfile(data)){target==='panier'?window.location.replace('/panier'):target==='produit'?returnToProduct():returnToRewards()}else if(active){setActive('profil')}});return()=>{active=false}},[sb,user?.id,loading,resumeListing,mode,profile.display_name,profile.phone,profile.university]);
 useEffect(()=>{if(!sb||!user)return;const interval=setInterval(async()=>{const {data,error}=await sb.from('campus_notifications').select('id,kind,title,body,read_at,listing_id,created_at').order('created_at',{ascending:false}).limit(50);if(!error)setNotifications(data||[])},25000);return()=>clearInterval(interval)},[sb,user?.id]);
 function openTab(id){
  setActive(id);setNotice('');
  if(!authReturnTarget())try{window.history.replaceState(window.history.state,'','/compte?onglet='+id)}catch{}
 }
 // Le menu profil et la cloche changent d'onglet même quand on est déjà sur cette page.
 useEffect(()=>{
  const change=event=>{if(['achats','ventes','annonces','profil','notifications'].includes(event.detail)){setActive(event.detail);setNotice('');window.scrollTo({top:0})}};
  window.addEventListener('campus:account-tab',change);
  return()=>window.removeEventListener('campus:account-tab',change);
 },[]);
 async function markNotificationRead(id){if(!sb)return;const when=new Date().toISOString();const {error}=await sb.from('campus_notifications').update({read_at:when}).eq('id',id);if(error){setNotice('Impossible de marquer cette notification comme lue.');return}setNotifications(old=>old.map(item=>item.id===id?{...item,read_at:when}:item))}
 function changeMode(next){setMode(next);setNotice('');setNoticeKind('info');setPassword('');setConfirmPassword('');setAcceptedPolicies(false)}
 async function auth(e){e.preventDefault();if(!sb){setNotice("Le service de connexion est momentanément indisponible.");setNoticeKind('error');return;}setBusy(true);setNotice('');setNoticeKind('info');try{
  const cleanEmail=email.trim().toLowerCase();
  if(mode==='forgot'){
   const {error}=await sb.auth.resetPasswordForEmail(cleanEmail,{redirectTo:authReturnUrl()});
   if(error)throw error;
   setNotice("Si cette adresse est associée à un compte, tu recevras un e-mail pour réinitialiser ton mot de passe. Pense à vérifier les spams.");
   setNoticeKind('success');return;
  }
  if(mode==='recovery'){
   if(password.length<8)throw {code:'weak_password'};
   if(password!==confirmPassword)throw {code:'password_mismatch'};
   const {error}=await sb.auth.updateUser({password});
   if(error)throw error;
   setPassword('');setConfirmPassword('');setMode('login');
   await sb.auth.signOut();setUser(null);
   setNotice("Ton mot de passe a été modifié. Connecte-toi avec ton nouveau mot de passe.");
   setNoticeKind('success');return;
  }
  if(mode==='signup'){
   if(!acceptedPolicies)throw {code:'policies_required'};
   const firstName=signupFirstName.trim().replace(/\s+/g,' ');
   const lastName=signupLastName.trim().replace(/\s+/g,' ');
   if(firstName.length<2||lastName.length<2)throw {code:'missing_campus_name'};
   const studentPhone=normalizeCampusPhone(signupPhone);
   if(!studentPhone)throw {code:'invalid_campus_phone'};
   if(!validUniversity(signupUniversity))throw {code:'missing_campus_school'};
   if(password.length<8)throw {code:'weak_password'};
   const {data,error}=await sb.auth.signUp({email:cleanEmail,password,options:{emailRedirectTo:authReturnUrl(),data:{campus_signup:'true',campus_first_name:firstName,campus_last_name:lastName,campus_display_name:(firstName+' '+lastName).slice(0,100),campus_phone:studentPhone,campus_university:signupUniversity,campus_terms_version:'2026-11-17-v1',campus_privacy_version:'2026-11-17-v1',campus_policy_accepted_at:new Date().toISOString()}}});
   if(error)throw error;
   if(data?.session&&data?.user){setUser(data.user);await refresh(data.user);setNotice("Bienvenue sur CAMPUS ! Ton profil étudiant est enregistré.");setNoticeKind('success');setActive('profil');}
   else{setNotice("Vérifie ta boîte e-mail et les spams. Si cette adresse peut être inscrite, tu recevras un lien de confirmation avant de pouvoir te connecter.");setNoticeKind('success');setPassword('');}
   return;
  }
  const {data,error}=await sb.auth.signInWithPassword({email:cleanEmail,password});
  if(error)throw error;
  if(data?.session&&data?.user){setUser(data.user);await refresh(data.user);setNotice('Connexion réussie, bienvenue sur CAMPUS !');setNoticeKind('success');}
 }catch(error){
  setNotice(error?.code==='policies_required'?"Accepte les conditions générales et confirme avoir pris connaissance de la politique de confidentialité pour créer ton compte.":error?.code==='missing_campus_school'?"Choisis ton université avant de créer ton compte.":error?.code==='missing_campus_name'?"Indique ton prénom et ton nom (au moins deux caractères chacun).":error?.code==='invalid_campus_phone'?"Saisis un numéro congolais valide, par exemple +243 9XX XXX XXX.":error?.code==='password_mismatch'?"Les deux mots de passe sont différents. Saisis le même mot de passe dans les deux champs.":authMessage(error,mode));
  setNoticeKind('error');
 }finally{setBusy(false)}}
 async function resendConfirmation(){if(!sb||!email.trim())return;setBusy(true);setNotice('');try{const {error}=await sb.auth.resend({type:'signup',email:email.trim().toLowerCase(),options:{emailRedirectTo:authReturnUrl()}});if(error)throw error;setNotice("Si ton adresse attend une confirmation, un nouveau message sera envoyé. Vérifie ta boîte e-mail et tes spams.");setNoticeKind('success')}catch(error){setNotice(authMessage(error,'signup'));setNoticeKind('error')}finally{setBusy(false)}}
 async function perform(functionName,args){if(!sb)return;setBusy(true);setNotice('');const {error}=await sb.rpc(functionName,args);setNotice(error?error.message:'Opération enregistrée.');if(!error)await refresh(user);setBusy(false)}
 async function saveProfile(e){e.preventDefault();
 const displayName=String(profile.display_name||'').trim().replace(/\s+/g,' ');
 if(displayName.split(/\s+/).length<2){setNotice('Renseigne ton prénom et ton nom.');setNoticeKind('error');return;}
 if(!validUniversity(profile.university)){setNotice('Choisis une université dans la liste.');setNoticeKind('error');return;}
 const studentPhone=normalizeCampusPhone(profile.phone);
 if(!studentPhone){setNotice('Saisis un numéro congolais valide, par exemple +243 9XX XXX XXX.');setNoticeKind('error');return;}
 const updatedProfile={...profile,display_name:displayName.slice(0,100),phone:studentPhone};
 setBusy(true);const {error}=await sb.from('campus_profiles').upsert({...updatedProfile,user_id:user.id},{onConflict:'user_id'});
 setBusy(false);
 if(!error){setProfile(updatedProfile);if(resumeListing){try{sessionStorage.removeItem('campus_return_to_listing')}catch{}window.location.replace('/vendre?reprendre=1');return;}if(authReturnTarget()==='concours'){returnToRewards();return;}if(authReturnTarget()==='produit'){returnToProduct();return;}}
 setNotice(error?'Impossible d’enregistrer ton profil. Réessaie.':'Profil mis à jour. Tes préférences seront utilisées pour les annonces CAMPUS.');
 setNoticeKind(error?'error':'success');
}
 async function openInspection(orderId){setNotice('');try{const {data,error}=await sb.from('campus_inspections').select('result,notes,photos,created_at').eq('order_id',orderId).order('created_at',{ascending:false}).limit(1).maybeSingle();if(error)throw error;if(!data)throw Error('Aucun rapport d’inspection disponible.');const photos=[];for(const path of data.photos||[]){const r=await sb.storage.from('campus-inspection-proof').createSignedUrl(path,600);if(!r.error)photos.push(r.data.signedUrl)}setInspectionView({...data,photos})}catch(e){setNotice(e.message)}}async function openReceipt(orderId){setNotice('');const {data,error}=await sb.rpc('campus_buyer_receipt',{p_order:orderId});if(error)setNotice(error.message);else setReceiptView(data)}async function logout(){await unsubscribeFromCampusPush(sb);await sb?.auth.signOut();forgetAccountShelf();setUser(null);setNotice('Déconnecté.')}
 const unreadCount=notifications.filter(n=>!n.read_at).length;
 const allPurchases=orders.filter(o=>o.buyer_id===user?.id),allSales=orders.filter(o=>o.campus_listings?.seller_id===user?.id);
 const live=o=>o.status!=='cancelled',myOrders=allPurchases.filter(live),mySales=allSales.filter(live);
 const cancelledList=list=>{const gone=list.filter(o=>!live(o));return gone.length>0&&<details className="campus-cancelled"><summary>Commandes annulées <b>{gone.length}</b></summary><ul>{gone.map(o=><li key={o.id}><span>{o.campus_listings?.title||'Commande CAMPUS'}</span><small>{o.product_price} {o.currency}</small></li>)}</ul></details>};
 return <><header className="site-header"><Link href="/" className="brand"><img className="brand-image" src="/brand/campus-clair.webp" width="36" height="36" alt=""/><span>CAMPUS</span></Link><nav><Link href="/vendre">Vendre</Link><Link href="/" className="nav-explore">Explorer</Link><CampusProfileShortcut/><CampusNotificationBell/></nav></header><main className="sell-page"><div className="form-intro"><span className="overline">ESPACE ÉTUDIANT</span><h1>{user&&mode!=='recovery'?'Mon espace CAMPUS':mode==='login'?'Heureux de te revoir.':mode==='signup'?'Rejoins les étudiants CAMPUS.':mode==='forgot'?'Retrouve ton accès CAMPUS.':'Définis ton nouveau mot de passe.'}</h1><p>Retrouve tes annonces, tes demandes d'achat et tes transactions.</p>{resumeListing&&<p className="campus-resume-auth-note"><strong>Ton annonce est conservée sur cet appareil.</strong> {user?'Complète ton profil pour reprendre ta publication.':'Connecte-toi ou crée un compte : tu retrouveras ton formulaire et tes photos après identification.'}</p>}</div>{loading?<div className="form">Chargement…</div>:(mode==='recovery'||!user)?<div className="form account-form"><div className="auth-form-heading">{mode==='login'?'Connexion':mode==='signup'?'Créer un compte':mode==='forgot'?'Mot de passe oublié':'Nouveau mot de passe'}</div><form onSubmit={auth}>
{mode!=='recovery'&&<><label htmlFor="account-email">Adresse e-mail</label><input id="account-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="exemple@universite.cd"/></>}
{mode==='signup'&&<div className="school-signup-fields"><label htmlFor="signup-first-name">Prénom</label><input id="signup-first-name" type="text" autoComplete="given-name" minLength={2} maxLength={50} required value={signupFirstName} onChange={e=>setSignupFirstName(e.target.value)} placeholder="Ton prénom"/><label htmlFor="signup-last-name">Nom</label><input id="signup-last-name" type="text" autoComplete="family-name" minLength={2} maxLength={50} required value={signupLastName} onChange={e=>setSignupLastName(e.target.value)} placeholder="Ton nom"/><label htmlFor="signup-phone">Numéro de téléphone (privé)</label><input id="signup-phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={25} required value={signupPhone} onChange={e=>setSignupPhone(e.target.value)} placeholder="+243 9XX XXX XXX"/><p className="school-field-caption">Ce numéro est utilisé par l'équipe CAMPUS pour le suivi des transactions. Il n'est pas affiché publiquement.</p></div>}
{mode==='signup'&&<div className="school-signup-fields"><label htmlFor="signup-university">Ton université</label><select id="signup-university" required value={signupUniversity} onChange={e=>setSignupUniversity(e.target.value)}><option value="">Choisir mon université</option>{UNIVERSITIES.map(u=><option key={u.value} value={u.value}>{u.label}</option>)}</select><p className="school-field-caption">Ton université permet à CAMPUS de te proposer en priorité les annonces de ton établissement, sans masquer les autres.</p></div>}
{mode!=='forgot'&&<><label htmlFor="account-password">{mode==='recovery'?'Nouveau mot de passe':'Mot de passe'}</label><input id="account-password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={mode==='login'?6:8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==='login'?'Ton mot de passe':'8 caractères minimum'}/></>}
{mode==='signup'&&<label className="campus-legal-consent"><input type="checkbox" name="accept-conditions" required aria-required="true" checked={acceptedPolicies} onChange={e=>setAcceptedPolicies(e.target.checked)}/><span>J'accepte les <Link href="/conditions-generales">Conditions générales d'utilisation</Link> et confirme avoir pris connaissance de la <Link href="/confidentialite">Politique de confidentialité</Link>.</span></label>}
{mode==='recovery'&&<><label htmlFor="account-confirm">Confirmer le nouveau mot de passe</label><input id="account-confirm" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></>}
<button type="submit" className="button submit-listing" disabled={busy||(mode==='signup'&&!acceptedPolicies)}>{busy?'Un instant…':mode==='login'?'Se connecter':mode==='signup'?'Créer mon compte':mode==='forgot'?'Recevoir un lien par e-mail':'Enregistrer le mot de passe'}</button></form>
{notice&&<div className={'auth-feedback auth-feedback-'+noticeKind} role={noticeKind==='error'?'alert':'status'} aria-live="polite"><span>{notice}</span>{mode==='login'&&noticeKind==='error'&&<div className="auth-feedback-links"><button type="button" onClick={()=>changeMode('signup')}>Créer un compte</button><button type="button" onClick={()=>changeMode('forgot')}>Mot de passe oublié</button></div>}{mode==='signup'&&noticeKind==='success'&&<button type="button" className="auth-resend" disabled={busy} onClick={resendConfirmation}>Renvoyer l'e-mail de confirmation</button>}{mode==='login'&&noticeKind==='error'&&notice.includes("n'est pas encore confirmée")&&<button type="button" className="auth-resend" disabled={busy} onClick={resendConfirmation}>Renvoyer l'e-mail de confirmation</button>}</div>}
<div className="auth-switch">{mode==='login'?<><button type="button" className="mode-switch" onClick={()=>changeMode('forgot')}>Mot de passe oublié ?</button><button type="button" className="mode-switch" onClick={()=>changeMode('signup')}>Pas encore de compte ? S'inscrire</button></>:mode==='signup'?<button type="button" className="mode-switch" onClick={()=>changeMode('login')}>Déjà inscrit ? Se connecter</button>:<button type="button" className="mode-switch" onClick={()=>changeMode('login')}>Retour à la connexion</button>}</div></div>:<div className="student-dashboard">{active!=='profil'&&<div className="student-dashboard-top"><div className="campus-avatar-dashboard-identity"><AvatarVisual choice={profile.avatar_choice} photoUrl={profile.avatar_choice==='custom'?avatarUrl(sb,profile.avatar_path,profile.avatar_updated_at):null} size="header"/><div><span className="tag">Compte connecté</span><p className="muted">{profile.display_name||user.email}</p></div></div></div>}{!completeCampusProfile(profile)&&<div className="profile-reminder"><strong>Profil étudiant incomplet</strong><p>Ton prénom et nom, ton université et ton numéro de téléphone sont obligatoires pour utiliser CAMPUS. Complète ton profil maintenant.</p><button type="button" className="soft-profile-link" onClick={()=>setActive('profil')}>Compléter mon profil</button></div>}<div className="student-tabs" role="tablist" aria-label="Mon espace">{[['achats','Achats','bag',0],['ventes','Ventes','cash',0],['annonces','Annonces','tag',0],['notifications','Alertes','bell',unreadCount],['profil','Profil','user',0]].map(([id,label,icon,count])=><button key={id} type="button" role="tab" aria-selected={active===id} className={active===id?'selected':''} onClick={()=>openTab(id)}><span className="student-tab-icon"><CampusIcon name={icon}/>{count>0&&<b aria-label={count+' non lues'}>{count>9?'9+':count}</b>}</span>{label}</button>)}</div>{active==='notifications'&&<div className="student-list campus-notification-list">{!notifications.length?<div className="student-empty"><h2>Pas encore de notifications</h2><p>Tu seras informé ici dès que ton annonce sera examinée par CAMPUS.</p></div>:notifications.map(n=><article className={'campus-notification'+(!n.read_at?' campus-notification-unread':'')} key={n.id}><div className="notification-message"><div className="notification-row"><span className="tag">{n.kind==='listing_approved'?'Annonce approuvée':n.kind==='listing_admin_edited'?'Modifiée par CAMPUS':n.kind==='listing_revision_rejected'?'Modifications refusées':n.kind==='listing_revision_approved'?'Modifications approuvées':n.kind==='listing_revision_submitted'?'Modifications en attente':n.kind==='listing_rejected'?'Annonce refusée':n.kind==='listing_review_requested'?'Modération':n.kind==='listing_correction_requested'?'Correction demandée':n.kind==='listing_moderator_message'?'Message de la modération':n.kind==='listing_hidden'?'Annonce masquée':n.kind==='listing_deleted'?'Annonce supprimée':n.kind==='listing_restored'?'Réexamen':n.kind.startsWith('support_')?'Assistance':n.kind.startsWith('order_')?'Commande':'Annonce reçue'}</span>{!n.read_at&&<span className="notification-new-dot">Nouveau</span>}</div><h3>{n.title}</h3><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString('fr-FR')}</small></div><div className="notification-actions">{['listing_approved','listing_revision_approved'].includes(n.kind)&&n.listing_id&&<Link className="button outline" href={'/produit/'+n.listing_id}>Voir l'annonce</Link>}{['listing_admin_edited','listing_rejected','listing_revision_rejected','listing_revision_submitted','listing_correction_requested','listing_hidden','listing_moderator_message'].includes(n.kind)&&n.listing_id&&<Link className="button outline" href={'/annonce/'+n.listing_id+'/modifier'}>Modifier mon annonce</Link>}{n.kind==='support_reply'&&<button type="button" className="button outline" onClick={()=>{markNotificationRead(n.id);window.dispatchEvent(new Event('campus:support-open'))}}>Ouvrir la discussion</button>}{!n.read_at&&<button type="button" className="soft-dismiss" onClick={()=>markNotificationRead(n.id)}>Marquer comme lue</button>}</div></article>)}</div>}{active==='achats'&&<div className="student-list">{!myOrders.length?<div className="student-empty"><h2>Aucun achat pour le moment</h2><p>Découvre les annonces disponibles et demande un produit.</p><Link className="button" href="/">Explorer les annonces</Link></div>:myOrders.map(o=><article key={o.id} className="student-order"><div><span className="tag">{names[o.status]||o.status}</span><h3>{o.campus_listings?.title||'Commande CAMPUS'}{o.quantity>1?' × '+o.quantity:''}</h3><p>{o.product_price} {o.currency} · Frais de livraison : {o.delivery_fee} {o.currency}</p><p className="muted small-note">Remise sur le campus universitaire uniquement, à un point de rendez-vous convenu avec CAMPUS. Pas de livraison à domicile.</p></div><div className="student-order-actions">{o.status==='awaiting_confirmation'&&<><button className="button" disabled={busy} onClick={()=>perform('campus_buyer_confirm_order',{p_order:o.id,p_accept:true})}>Accepter les frais</button><button className="button outline" disabled={busy} onClick={()=>perform('campus_buyer_confirm_order',{p_order:o.id,p_accept:false})}>Refuser</button></>}{['approved','delivery','paid','completed'].includes(o.status)&&<button className="button outline" type="button" onClick={()=>openInspection(o.id)}>Voir l'inspection</button>}{['paid','completed'].includes(o.status)&&<button className="button outline" type="button" onClick={()=>openReceipt(o.id)}>Voir mon reçu</button>}{o.status==='paid'&&<button className="button" disabled={busy} onClick={()=>perform('campus_confirm_delivery',{p_order:o.id})}>Confirmer la réception</button>}{o.status==='requested'&&<button className="button outline" disabled={busy} onClick={()=>{if(window.confirm('Annuler ta demande pour ce produit ?'))perform('campus_buyer_cancel_request',{p_order:o.id})}}>Annuler la demande</button>}</div></article>)}{cancelledList(allPurchases)}</div>}{active==='ventes'&&<div className="student-list"><div className="campus-seller-fee-summary"><strong>Commission habituelle CAMPUS : 10 %</strong><p>La commission habituelle est de 10 %, sauf offre applicable. Avant l’encaissement, les montants sont des estimations ; après l’encaissement, ils correspondent à la commission enregistrée.</p></div>{!mySales.length?<p className="student-empty">Aucune vente en cours.</p>:mySales.map(o=><article key={o.id} className="student-order"><div><span className="tag">{names[o.status]||o.status}</span><h3>{o.campus_listings?.title||'Produit'}{o.quantity>1?' × '+o.quantity:''}</h3><p>Prix {o.quantity>1?'total des '+o.quantity+' unités':'du produit'} : {displaySellerMoney(o.product_price,o.currency)}</p><p>Commission CAMPUS : {displaySellerMoney(o.seller_fee,o.currency)}</p><p className="campus-seller-net">Montant pour toi : <strong>{displaySellerMoney(Math.max(0,Number(o.product_price)-Number(o.seller_fee)),o.currency)}</strong></p></div></article>)}{cancelledList(allSales)}</div>}{active==='annonces'&&<div className="student-list">{!listings.length?<div className="student-empty"><h2>Aucune annonce publiée</h2><Link className="button" href="/vendre">Vendre un produit</Link></div>:listings.map(l=><article key={l.id} className="student-order"><div><span className="tag">{listingStatusLabels[l.status]||l.status}</span><h3>{l.title}</h3>{listingRevisions.find(r=>r.listing_id===l.id)?.status==='pending'&&<p className="campus-action-required"><strong>Modifications en attente :</strong> l’annonce approuvée reste visible sur CAMPUS pendant leur vérification.</p>}{listingRevisions.find(r=>r.listing_id===l.id)?.status==='rejected'&&<p className="campus-action-required"><strong>Modifications refusées.</strong> L’annonce d’origine est toujours en ligne.{listingRevisions.find(r=>r.listing_id===l.id)?.rejection_reason?' Motif : '+listingRevisions.find(r=>r.listing_id===l.id).rejection_reason:''}</p>}{l.status==='rejected'&&<p className="campus-action-required"><strong>Annonce refusée.</strong> {notifications.find(n=>n.listing_id===l.id&&n.kind==='listing_rejected')?.body||'Tu peux corriger ton annonce et la renvoyer en validation.'}</p>}{l.status==='hidden'&&<p className="campus-action-required">Annonce masquée : consulte tes notifications, apporte les corrections demandées, puis renvoie-la en modération.</p>}<p>{l.price} {l.currency} · {l.images?.length||0} photo(s)</p><small className="campus-listing-fee-note">Commission habituelle : 10 % si la vente aboutit, sauf offre applicable.</small>{!['deleted','archived','draft'].includes(l.status)&&<StockEditor sb={sb} listing={l} onSaved={next=>setListings(old=>old.map(x=>x.id===l.id?{...x,...next}:x))}/>}</div>{!['deleted','archived','reserved','sold'].includes(l.status)&&<Link href={'/annonce/'+l.id+'/modifier'} className="button outline">{l.status==='hidden'||l.status==='rejected'?'Corriger':'Modifier'}</Link>}</article>)}<Link className="button" href="/vendre">Ajouter une annonce</Link></div>}{active==='profil'&&<><AvatarPicker sb={sb} user={user} profile={profile} onSaved={data=>setProfile(prev=>({...prev,...data}))}/><form className="profile-form" onSubmit={saveProfile}><label htmlFor="student-name">Prénom et nom</label><input id="student-name" required minLength={3} maxLength={100} autoComplete="name" value={profile.display_name||''} onChange={e=>setProfile({...profile,display_name:e.target.value})}/><label htmlFor="student-university">Université</label><select id="student-university" required value={profile.university||''} onChange={e=>setProfile({...profile,university:e.target.value})}><option value="">Sélectionne ton université</option>{UNIVERSITIES.map(u=><option key={u.value} value={u.value}>{u.label}</option>)}</select><label htmlFor="student-phone">Téléphone (privé)</label><input id="student-phone" type="tel" required autoComplete="tel" inputMode="tel" maxLength={35} placeholder="+243…" value={profile.phone||''} onChange={e=>setProfile({...profile,phone:e.target.value})}/><label className="campus-sms-preference"><input type="checkbox" checked={Boolean(profile.sms_opt_in)} onChange={e=>setProfile({...profile,sms_opt_in:e.target.checked})}/><span><strong>Recevoir un SMS lorsque mon annonce est examinée</strong><small>Facultatif. Les notifications dans CAMPUS sont toujours disponibles. L'envoi de SMS sera activé lorsque CAMPUS aura configuré son service de messagerie.</small></span></label><div className="profile-save"><button className="button" disabled={busy}>{busy?'Enregistrement…':'Enregistrer mon profil'}</button>{notice&&<p className={noticeKind==='error'?'is-error':''} role={noticeKind==='error'?'alert':'status'}>{notice}</p>}</div></form><section className="campus-push-panel"><h2>Notifications sur ce téléphone</h2><CampusPushControl/></section><button type="button" className="profile-logout" onClick={logout}><CampusIcon name="exit" size={19}/>Se déconnecter</button></>}</div>}{inspectionView&&<div className="campus-modal-backdrop" role="dialog" aria-modal="true" aria-label="Rapport d'inspection"><div className="campus-modal"><button className="modal-close" type="button" onClick={()=>setInspectionView(null)}>Fermer ×</button><span className="overline">RAPPORT DE CONTRÔLE</span><h2>{inspectionView.result==='passed'?'Inspection conforme':'Non-conformité constatée'}</h2><p>{inspectionView.notes}</p><div className="inspection-gallery">{inspectionView.photos.map((u,i)=><img src={u} key={i} alt={'Photo de contrôle '+(i+1)}/>)}</div><small>Rapport établi par l'agent CAMPUS. L'inspection ne garantit pas l'absence de défaut caché.</small></div></div>}{receiptView&&<div className="campus-modal-backdrop" role="dialog" aria-modal="true" aria-label="Reçu de paiement"><div className="campus-modal receipt-print"><button className="modal-close" type="button" onClick={()=>setReceiptView(null)}>Fermer ×</button><span className="overline">CAMPUS · REÇU DE TRANSACTION</span><h2>Reçu {receiptView.receipt}</h2><p>Commande : {receiptView.order_id}</p><p>Produit : {receiptView.product}</p><div className="receipt-row"><span>Prix</span><strong>{receiptView.price} {receiptView.currency}</strong></div><div className="receipt-row"><span>Livraison</span><strong>{receiptView.delivery_fee} {receiptView.currency}</strong></div><div className="receipt-row receipt-total"><span>Total payé en espèces</span><strong>{receiptView.total} {receiptView.currency}</strong></div><p>Encaissement : {new Date(receiptView.collected_at).toLocaleString('fr-FR')}</p><button className="button print-button" type="button" onClick={()=>window.print()}>Imprimer le reçu</button></div></div>}{user&&mode!=='recovery'&&notice&&active!=='profil'&&<p className="account-notice" role="status" aria-live="polite">{notice}</p>}</main><footer className="footer"><strong>CAMPUS by NKS Services</strong><p>Lubumbashi · RDC</p></footer></>
}
