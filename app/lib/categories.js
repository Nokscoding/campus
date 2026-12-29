import {createClient} from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const DEFAULTS=[['Ordinateurs','ordinateurs'],['Téléphones','telephones'],['Livres & cours','livres'],['Mode','mode'],['Accessoires','accessoires']].map(([name,slug])=>({name,slug}));
export async function getCategories(){
 if(!url||!key)return DEFAULTS;
 try{
  const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await sb.from('campus_categories').select('name,slug').order('created_at',{ascending:true}).limit(80);
  return error||!data?.length?DEFAULTS:data;
 }catch{return DEFAULTS}
}
