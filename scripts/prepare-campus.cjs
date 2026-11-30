/* Builds local, individual icons and a dark stylesheet from the existing light CSS.
   Source marks are optimized copies of the approved Campus artwork. */
const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const postcss=require('postcss');
const root=path.resolve(__dirname,'..');
const brand=path.join(root,'public','brand');
const app=path.join(root,'app');
const darkSelector='html[data-campus-theme="dark"]';
const sizes=[16,32,48,64,180,192,512];
function rgb(hex){let h=hex.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');if(h.length!==6)return null;return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16))}
function mapped(hex,kind){
 const a=rgb(hex);if(!a)return hex;
 const [r,g,b]=a,lo=Math.min(...a),hi=Math.max(...a),y=.2126*r+.7152*g+.0722*b;
 const violet=b>g+12&&r>g-30;
 if(kind==='bg'){
  if(lo>=180||y>=215){
   if(r>g+13&&g>b+12)return '#302720';
   if(r>g+9&&r>b+7)return '#322326';
   if(g>r+10&&g>b+3)return '#203028';
   if(lo>=244)return '#19191d';
   return '#242429';
  }
  if(violet&&hi<115)return '#211f26';
  return hex;
 }
 if(kind==='border'){
  if(y>145)return '#34343b';
  if(violet&&hi<115)return '#34313d';
  return hex;
 }
 if(y>=178)return hex;
 if(r>g+22&&r>b+15)return '#f0a2a8';
 if(r>g&&g>b+18)return '#e8bd8d';
 if(g>r+20&&g>b+8)return '#89d4ad';
 if(violet&&hi-lo>42)return '#b9a5f7';
 if(y<70)return '#f0f0f3';
 return '#b7b7c0';
}
function transform(prop,value){
 if(prop.startsWith('--')||/url\(/i.test(value))return value;
 const kind=/^background(?:-color)?$/.test(prop)?'bg':/^color$/.test(prop)?'text':/^(?:border(?:-(?:top|right|bottom|left|color|top-color|right-color|bottom-color|left-color))?|outline(?:-color)?)$/.test(prop)?'border':null;
 if(!kind)return value;
 let out=value.replace(/#[\da-fA-F]{3,8}\b|\b(?:white|black)\b/gi,x=>mapped(x.toLowerCase()==='white'?'#ffffff':x.toLowerCase()==='black'?'#000000':x,kind));
 if(kind==='bg')out=out.replace(/var\(--purple\)/g,'#6741c7');
 return out;
}
function prefix(selector){
 const s=selector.trim();
 if(s===':root')return darkSelector;
 if(/^html(?=\b|[.#:[\s>+~])/.test(s))return s.replace(/^html/,darkSelector);
 return darkSelector+' '+s;
}
async function walk(dir){const out=[];for(const item of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,item.name);if(item.isDirectory())out.push(...await walk(p));else if(item.name.endsWith('.css')&&!item.name.startsWith('campus-theme'))out.push(p)}return out.sort()}
async function generateCSS(){
 const output=postcss.root();
 for(const file of await walk(app)){
  const src=postcss.parse(await fs.readFile(file,'utf8'),{from:file});
  src.walkRules(rule=>{
   const ancestors=[];let parent=rule.parent;
   while(parent&&parent.type!=='root'){if(parent.type==='atrule'){if(!['media','supports','container','layer'].includes(parent.name))return;ancestors.unshift(parent)}else return;parent=parent.parent}
   const declarations=[];
   for(const node of rule.nodes||[]){if(node.type!=='decl')continue;const value=transform(node.prop,node.value);if(value!==node.value)declarations.push(postcss.decl({prop:node.prop,value,important:node.important}))}
   if(!declarations.length)return;
   const copy=postcss.rule({selector:rule.selectors.map(prefix).join(',')});copy.append(...declarations);
   let nested=copy;for(const parent of ancestors.reverse()){const at=postcss.atRule({name:parent.name,params:parent.params});at.append(nested);nested=at}
   output.append(nested);
  });
 }
 await fs.writeFile(path.join(app,'campus-theme.generated.css'),output.toString()+'\n');
}
async function ico(name){const pngs=await Promise.all([16,32,48].map(n=>fs.readFile(path.join(brand,'campus-'+name+'-'+n+'.png'))));const h=Buffer.alloc(6+16*pngs.length);h.writeUInt16LE(1,2);h.writeUInt16LE(pngs.length,4);let offset=h.length;pngs.forEach((p,i)=>{const at=6+i*16,n=[16,32,48][i];h[at]=n;h[at+1]=n;h.writeUInt16LE(1,at+4);h.writeUInt16LE(32,at+6);h.writeUInt32LE(p.length,at+8);h.writeUInt32LE(offset,at+12);offset+=p.length});await fs.writeFile(path.join(brand,'favicon-'+name+'.ico'),Buffer.concat([h,...pngs]))}
async function main(){
 for(const name of ['clair','sombre']){
  const input=path.join(brand,'campus-'+name+'.webp');
  const metadata=await sharp(input).metadata();if(metadata.width!==256||metadata.height!==256)throw Error('Invalid Campus brand asset');
  for(const size of sizes)await sharp(input).resize(size,size,{fit:'contain',kernel:'lanczos3'}).png().toFile(path.join(brand,'campus-'+name+'-'+size+'.png'));
  await ico(name);
 }
 // The central mark fits the maskable safe area.
 await fs.copyFile(path.join(brand,'campus-clair-512.png'),path.join(brand,'campus-maskable-512.png'));
 await fs.copyFile(path.join(brand,'favicon-clair.ico'),path.join(root,'public','favicon.ico'));
 await fs.copyFile(path.join(brand,'campus-clair-192.png'),path.join(root,'public','icon.png'));
 await generateCSS();
}
main().catch(error=>{console.error(error);process.exitCode=1});
