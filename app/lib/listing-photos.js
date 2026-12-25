/* Préparation et envoi des photos, partagés par toutes les pages CAMPUS.
   Objectif : une photo choisie est soit ajoutée, soit refusée avec une explication claire. */
export const MAX_LISTING_PHOTOS=5;
const MAX_SOURCE_BYTES=45*1024*1024;
const MAX_UPLOAD_BYTES=5*1024*1024;
const EXTENSIONS={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// crypto.randomUUID n'existe pas sur les navigateurs d'avant 2022.
export function safeUUID(){
 const c=typeof globalThis!=='undefined'?globalThis.crypto:null;
 if(typeof c?.randomUUID==='function')return c.randomUUID();
 const b=new Uint8Array(16);
 if(c?.getRandomValues)c.getRandomValues(b);else for(let i=0;i<16;i++)b[i]=Math.floor(Math.random()*256);
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}

function withTimeout(promise,ms,message){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms)})]).finally(()=>clearTimeout(timer));
}
function readBytes(file){
 if(typeof file.arrayBuffer==='function')return file.arrayBuffer();
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsArrayBuffer(file)});
}
// Android annonce parfois un type vide ou faux : on lit la vraie signature du fichier.
function sniffType(buffer,file){
 const b=new Uint8Array(buffer,0,Math.min(32,buffer.byteLength));
 const text=(from,to)=>String.fromCharCode(...b.slice(from,to));
 if(b[0]===0xff&&b[1]===0xd8)return 'image/jpeg';
 if(b[0]===0x89&&text(1,4)==='PNG')return 'image/png';
 if(text(0,4)==='RIFF'&&text(8,12)==='WEBP')return 'image/webp';
 if(text(4,8)==='ftyp'){
  const brand=text(8,12);
  if(brand.startsWith('avif')||brand.startsWith('avis'))return 'image/avif';
  if(/^(hei|hev|mif1|msf1)/.test(brand))return 'image/heic';
  return 'video/mp4';
 }
 return String(file.type||'').toLowerCase();
}
async function decodeWithImage(blob){
 const url=URL.createObjectURL(blob);
 const img=new Image();
 try{
  await withTimeout(new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('illisible'));img.src=url}),20000,'lecture trop longue');
  if(!img.naturalWidth)throw Error('illisible');
  return {source:img,width:img.naturalWidth,height:img.naturalHeight,release:()=>URL.revokeObjectURL(url)};
 }catch(error){URL.revokeObjectURL(url);throw error}
}
async function decodeWithBitmap(blob){
 if(typeof createImageBitmap!=='function')throw Error('illisible');
 const bitmap=await withTimeout(createImageBitmap(blob),20000,'lecture trop longue');
 return {source:bitmap,width:bitmap.width,height:bitmap.height,release:()=>bitmap.close?.()};
}
export async function decodePhoto(blob){
 try{return await decodeWithImage(blob)}catch{
  if(await isHeic(blob))return decodeHeic(blob);
  return decodeWithBitmap(blob);
 }
}
/* Samsung « Photos haute efficacité » : Chrome et Samsung Internet n'ouvrent pas le HEIC, on le décode nous-mêmes. */
async function decodeHeic(blob){
 if(typeof Worker==='undefined')throw Error('illisible');
 const buffer=await blob.arrayBuffer(),worker=new Worker('/vendor/heic-worker.js');
 try{
  const result=await withTimeout(new Promise((resolve,reject)=>{
   worker.onmessage=e=>e.data?.error?reject(Error(e.data.error)):resolve(e.data);
   worker.onerror=()=>reject(Error('illisible'));
   worker.postMessage({buffer,maxSide:1600},[buffer]);
  }),90000,'lecture trop longue');
  const canvas=document.createElement('canvas');canvas.width=result.width;canvas.height=result.height;
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(result.data),result.width,result.height),0,0);
  return {source:canvas,width:result.width,height:result.height,release:()=>{canvas.width=canvas.height=1}};
 }finally{worker.terminate()}
}
async function isHeic(blob){return sniffType(await blob.slice(0,32).arrayBuffer(),blob)==='image/heic'}
async function toJpeg(decoded,maxSide,quality){
 const scale=Math.min(1,maxSide/Math.max(decoded.width,decoded.height));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(decoded.width*scale));
 canvas.height=Math.max(1,Math.round(decoded.height*scale));
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return null;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.drawImage(decoded.source,0,0,canvas.width,canvas.height);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
 canvas.width=canvas.height=1; // libère la mémoire tout de suite sur les petits téléphones
 return blob&&blob.size?blob:null;
}
export const photoKey=file=>[file.name,file.size,file.lastModified].join('|');

/* Renvoie un fichier prêt à envoyer (JPEG léger, sans données GPS) ou lève une erreur lisible. */
export async function preparePhoto(file,{maxSide=1280}={}){
 if(!file.size)throw Error('la photo est vide. Si elle est dans Google Photos ou iCloud, télécharge-la d’abord sur ton téléphone');
 if(file.size>MAX_SOURCE_BYTES)throw Error('la photo est trop lourde (45 Mo maximum)');
 let buffer;
 // Copie en mémoire : Android peut retirer l'accès au fichier de la galerie avant l'envoi.
 try{buffer=await withTimeout(readBytes(file),30000,'lecture trop longue')}
 catch{throw Error('ton téléphone n’a pas donné accès à cette photo. Si elle est dans Google Photos ou iCloud, télécharge-la d’abord, puis réessaie')}
 const type=sniffType(buffer,file);
 if(type.startsWith('video/'))throw Error('c’est une vidéo. Choisis une photo');
 if(type&&(!type.startsWith('image/')||type==='image/svg+xml')&&type!=='application/octet-stream')throw Error('ce fichier n’est pas une photo');
 const source=new Blob([buffer],{type:type||'image/jpeg'});
 buffer=null;
 let decoded;
 try{decoded=await decodePhoto(source)}catch{
  if(type==='image/heic')throw Error('cette photo HEIC n’a pas pu être convertie. Vérifie ta connexion et réessaie, ou ajoute une capture d’écran de la photo');
  throw Error('la photo est illisible ou abîmée. Essaie une autre photo ou une capture d’écran');
 }
 let blob=null;
 try{
  for(const [side,quality] of [[maxSide,.82],[1024,.78],[720,.75]]){
   try{blob=await toJpeg(decoded,Math.min(side,maxSide),quality)}catch{blob=null}
   if(blob&&blob.size<=MAX_UPLOAD_BYTES)break;
  }
 }finally{decoded.release()}
 if(!blob&&EXTENSIONS[type]&&source.size<=MAX_UPLOAD_BYTES)blob=source;
 if(!blob||!EXTENSIONS[blob.type]||blob.size>MAX_UPLOAD_BYTES)throw Error('ton téléphone n’a pas pu préparer cette photo. Ferme quelques applications puis réessaie');
 const base=(file.name||'photo').replace(/\.[^.]+$/,'')||'photo';
 return new File([blob],base+'.'+EXTENSIONS[blob.type],{type:blob.type,lastModified:file.lastModified||Date.now()});
}

const alreadyThere=error=>String(error?.statusCode||error?.status||'')==='409'||/already exists|duplicate/i.test(error?.message||'');
export {EXTENSIONS as PHOTO_EXTENSIONS,uploadOne as uploadWithRetry};
const permanent=error=>/row-level security|not authorized|unauthorized|mime|exceeded the maximum|payload too large|jwt/i.test(error?.message||'');
async function uploadOne(bucket,path,file){
 let last;
 for(let attempt=0;attempt<4;attempt++){
  if(attempt)await wait(attempt*1200);
  let error;
  try{({error}=await withTimeout(bucket.upload(path,file,{cacheControl:'31536000',contentType:file.type,upsert:false}),90000,'connexion trop lente'))}
  catch(thrown){error=thrown}
  // Une réponse perdue après un envoi réussi revient comme « existe déjà ».
  if(!error||(attempt&&alreadyThere(error)))return;
  last=error;
  if(permanent(error))break;
 }
 throw last;
}
/* Envoie les photos une par une. `done` (Map) garde celles déjà envoyées pour ne pas recommencer à zéro. */
export async function uploadListingPhotos(sb,{userId,listingId,files,done=new Map(),onProgress}){
 const bucket=sb.storage.from('campus-listing-photos'),urls=[];
 for(let i=0;i<files.length;i++){
  const file=files[i];
  if(!done.has(file)){
   onProgress?.(i+1,files.length);
   const path=userId+'/'+listingId+'/'+safeUUID()+'.'+(EXTENSIONS[file.type]||'jpg');
   try{await uploadOne(bucket,path,file)}
   catch(error){
    throw Error(/fetch|network|connexion|timeout|load failed/i.test(error?.message||'')?
     'La connexion a coupé pendant l’envoi de la photo '+(i+1)+'. Rien n’est perdu : appuie à nouveau sur le bouton pour continuer.':
     'La photo '+(i+1)+' n’a pas pu être envoyée : '+(error?.message||'erreur inconnue')+'.');
   }
   done.set(file,bucket.getPublicUrl(path).data.publicUrl);
  }
  urls.push(done.get(file));
 }
 return urls;
}
