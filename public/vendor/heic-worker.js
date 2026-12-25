/* Décode une photo HEIC (Samsung, iPhone) hors de la page, puis la réduit avant de la renvoyer. */
self.onmessage=async event=>{
 try{
  const {buffer,maxSide}=event.data;
  if(typeof self.libheif==='undefined')importScripts('/vendor/libheif-1.19.5.js');
  const lib=await self.libheif(),images=new lib.HeifDecoder().decode(buffer);
  if(!images||!images.length)throw Error('illisible');
  const image=images.reduce((a,x)=>x.get_width()*x.get_height()>a.get_width()*a.get_height()?x:a);
  const w=image.get_width(),h=image.get_height();
  const full=await new Promise((resolve,reject)=>image.display({data:new Uint8ClampedArray(w*h*4),width:w,height:h},r=>r?resolve(r):reject(Error('illisible'))));
  const step=Math.max(1,Math.floor(Math.max(w,h)/maxSide)),ow=Math.floor(w/step),oh=Math.floor(h/step);
  let out=full.data;
  if(step>1){
   const src=full.data,area=step*step;out=new Uint8ClampedArray(ow*oh*4);
   for(let y=0,o=0;y<oh;y++)for(let x=0;x<ow;x++,o+=4){
    let r=0,g=0,b=0;
    for(let j=0;j<step;j++){let i=((y*step+j)*w+x*step)*4;for(let k=0;k<step;k++,i+=4){r+=src[i];g+=src[i+1];b+=src[i+2]}}
    out[o]=r/area;out[o+1]=g/area;out[o+2]=b/area;out[o+3]=255;
   }
  }
  self.postMessage({width:ow,height:oh,data:out.buffer},[out.buffer]);
 }catch(error){self.postMessage({error:String(error&&error.message||error)})}
};
