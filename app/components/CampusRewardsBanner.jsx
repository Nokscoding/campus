'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {createClient} from '@supabase/supabase-js';
export default function CampusRewardsBanner(){
 const path=usePathname(),[campaign,C]=useState(null),[clock,T]=useState(Date.now()),[offset,O]=useState(0);
 useEffect(()=>{if(path!=='/'&&path!=='/compte')return;let alive=true;const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)return;const sb=createClient(url,key);async function load(){const {data,error}=await sb.rpc('campus_rewards_public');if(alive&&!error){C(data);if(data?.server_now)O(new Date(data.server_now).getTime()-Date.now());T(Date.now())}}load();const id=setInterval(load,60000);return()=>{alive=false;clearInterval(id)}},[path]);
 useEffect(()=>{const id=setInterval(()=>T(Date.now()),1000);return()=>clearInterval(id)},[]);
 const now=clock+offset,start=new Date(campaign?.starts_at||0).getTime(),end=new Date(campaign?.ends_at||0).getTime();
 if(!campaign||campaign.status!=='active'||!['/','/compte'].includes(path)||now<start||now>=end)return null;
 const sec=Math.max(0,Math.floor((end-now)/1000)),pad=n=>String(n).padStart(2,'0');
 const countdown=Math.floor(sec/86400)+'j '+pad(Math.floor(sec%86400/3600))+':'+pad(Math.floor(sec%3600/60))+':'+pad(sec%60);
 return <aside aria-label="Concours CAMPUS" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,padding:'8px 10px',minHeight:42,background:'#241353',color:'white',fontSize:'clamp(11px,3.1vw,14px)',lineHeight:1.2}}><strong style={{whiteSpace:'nowrap'}}>4 GTA VI à gagner</strong><span aria-label="Temps restant" style={{fontVariantNumeric:'tabular-nums',whiteSpace:'nowrap',color:'#e2d3ff',fontWeight:650}}>{countdown}</span><Link href="/concours" style={{background:'white',color:'#4726bf',padding:'6px 10px',borderRadius:7,fontWeight:800,whiteSpace:'nowrap',textDecoration:'none'}}>Participer →</Link></aside>
}