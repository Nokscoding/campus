import sharp from 'sharp';
export const runtime='nodejs';
export const dynamic='force-dynamic';
/* Safari (iPhone) ne sait pas produire de WebP : la conversion du petit avatar 400×400 se fait ici.
   Rien n'est conservé, l'image est seulement renvoyée au même appareil. */
export async function POST(request){
 const size=Number(request.headers.get('content-length')||0);
 if(size>1024*1024)return new Response(null,{status:413});
 const input=Buffer.from(await request.arrayBuffer());
 if(!input.length||input.length>1024*1024)return new Response(null,{status:413});
 try{
  const output=await sharp(input,{limitInputPixels:1200*1200}).rotate().resize(400,400,{fit:'cover'}).webp({quality:82}).toBuffer();
  return new Response(output,{headers:{'content-type':'image/webp','cache-control':'no-store'}});
 }catch{return new Response(null,{status:415})}
}
