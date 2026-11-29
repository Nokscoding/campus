'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {createClient} from '@supabase/supabase-js';
export default function CampusRewardsBanner(){
 const path=usePathname(),[campaign,C]=useState(null);
 useEffect(()=>{if(path!=='/'&&path!=='/compte')return;let alive=true;const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)return;const sb=createClient(url,key);sb.rpc('campus_rewards_public').then(({data,error})=>{if(alive&&!error)C(data)});return()=>{alive=false}},[path]);
 if(!campaign||campaign.status!=='active'||!['/','/compte'].includes(path)||Date.now()>=new Date(campaign.ends_at).getTime())return null;
 return <Link href="/concours" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:12,flexWrap:'wrap',padding:'12px 16px',background:'#241353',color:'white',textDecoration:'none',textAlign:'center',fontSize:14}}><strong>{campaign.title}</strong><span>Vends. Parraine. Gagne. →</span></Link>
}