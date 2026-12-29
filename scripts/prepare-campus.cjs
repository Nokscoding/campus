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
/* Violet dark palette. Each level is lighter than the one below it, and every edge
   stays visible: page < card < raised, with form fields sunk into the card. */
const DARK={page:'#0e0b16',card:'#231d33',raised:'#352d4d',active:'#4a3b7d',field:'#130f1e',deep:'#2c1f58',
 line:'#544974',strong:'#7a6ca6',text:'#f4f1fb',muted:'#b9b1ca',violet:'#c3b0ff',button:'#6d45d6',
 warm:'#40301f',warmControl:'#5a4227',warmLine:'#8d6a3d',red:'#48232f',redLine:'#9a5162',green:'#1b4031',greenLine:'#3f8264'};
const last=s=>s.trim().split(/[\s>+~]+/).pop()||'';
function role(selector){
 const l=last(selector.replace(/::?(?:hover|focus|focus-visible|focus-within|disabled|placeholder|before|after)\b/g,''));
 if(/(?:^|[^\w-])(?:input|textarea|select)(?![\w-])/.test(l)&&!/checkbox|radio|file/.test(l))return 'field';
 if(/\.(?:active|selected|is-active|is-selected|[\w-]+-active)(?![\w-])|\[aria-(?:selected|pressed|current)/.test(l))return 'active';
 if(/^(?:button|summary)(?![\w-])|\.[\w-]*(?:btn|button|outline|toggle|trigger|close|dismiss|attach)(?![\w-])/.test(l))return 'control';
 return 'block';
}
function mapped(hex,kind,as){
 const a=rgb(hex);if(!a)return hex;
 const [r,g,b]=a,lo=Math.min(...a),hi=Math.max(...a),y=.2126*r+.7152*g+.0722*b;
 const violet=b>g+12&&r>g-30,warm=r>g+4&&g>b+8,red=r>g+9&&r>b+7,green=g>r+7&&g>b+3;
 if(kind==='bg'){
  if(lo>=180||y>=215){
   if(warm&&r-b>12)return as==='control'?DARK.warmControl:DARK.warm;
   if(red)return DARK.red;
   if(green)return DARK.green;
   if(as==='field')return DARK.field;
   if(as==='active')return DARK.active;
   if(as==='control')return DARK.raised;
   return lo>=244?DARK.card:DARK.raised;
  }
  if(violet&&hi<115)return DARK.deep;
  return hex;
 }
 if(kind==='border'){
  if(y>145){
   if(warm&&r-b>30)return DARK.warmLine;
   if(red&&!violet)return DARK.redLine;
   if(green)return DARK.greenLine;
   return as==='field'||as==='control'?DARK.strong:DARK.line;
  }
  if(violet&&hi<115)return DARK.line;
  return hex;
 }
 if(y>=178)return hex;
 if(r>g+22&&r>b+15)return '#ffacb4';
 if(r>g&&g>b+18)return '#f0c795';
 if(g>r+20&&g>b+8)return '#8fdfb6';
 if(violet&&hi-lo>42)return as==='active'?'#efe9ff':DARK.violet;
 if(y<70)return DARK.text;
 return DARK.muted;
}
// Every paint rule is copied, even when its value stays the same. Otherwise "no border",
// "transparent" or a violet button would lose to a more general dark rule.
const painted=/^(?:color|background(?:-.+)?|border(?:-(?:top|right|bottom|left))?(?:-(?:color|width|style))?|outline(?:-color)?)$/;
function transform(prop,value,as){
 if(prop.startsWith('--')||/url\(/i.test(value))return value;
 const kind=/^background(?:-color)?$/.test(prop)?'bg':/^color$/.test(prop)?'text':/^(?:border(?:-(?:top|right|bottom|left|color|top-color|right-color|bottom-color|left-color))?|outline(?:-color)?)$/.test(prop)?'border':null;
 if(!kind)return value;
 let out=value.replace(/#[\da-fA-F]{3,8}\b|\b(?:white|black)\b/gi,x=>mapped(x.toLowerCase()==='white'?'#ffffff':x.toLowerCase()==='black'?'#000000':x,kind,as));
 if(kind==='bg')out=out.replace(/var\(--purple\)/g,DARK.button);
 return out;
}
function prefix(selector){
 const s=selector.trim();
 if(s===':root')return darkSelector;
 if(/^html(?=\b|[.#:[\s>+~])/.test(s))return s.replace(/^html/,darkSelector);
 return darkSelector+' '+s;
}
// Base first, then the shared modern layer, then page and component styles: same order as in the pages.
const rank=file=>file===path.join(app,'style.css')?0:file===path.join(app,'modern.css')?1:2;
async function walk(dir){const out=[];for(const item of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,item.name);if(item.isDirectory())out.push(...await walk(p));else if(item.name.endsWith('.css')&&!item.name.startsWith('campus-theme'))out.push(p)}return out.sort((a,b)=>rank(a)-rank(b)||(a<b?-1:1))}
async function generateCSS(){
 const output=postcss.root();
 for(const file of await walk(app)){
  const src=postcss.parse(await fs.readFile(file,'utf8'),{from:file});
  src.walkRules(rule=>{
   const ancestors=[];let parent=rule.parent;
   while(parent&&parent.type!=='root'){if(parent.type==='atrule'){if(!['media','supports','container','layer'].includes(parent.name))return;ancestors.unshift(parent)}else return;parent=parent.parent}
   // One rule can style a field and a card together, so each role gets its own copy.
   const groups=new Map();for(const selector of rule.selectors){const as=role(selector);groups.set(as,[...(groups.get(as)||[]),selector])}
   for(const [as,selectors] of groups){
    const declarations=[];
    for(const node of rule.nodes||[]){if(node.type!=='decl'||!painted.test(node.prop))continue;declarations.push(postcss.decl({prop:node.prop,value:transform(node.prop,node.value,as),important:node.important}))}
    if(!declarations.length)continue;
    const copy=postcss.rule({selector:selectors.map(prefix).join(',')});copy.append(...declarations);
    let nested=copy;for(const parent of [...ancestors].reverse()){const at=postcss.atRule({name:parent.name,params:parent.params});at.append(nested);nested=at}
    output.append(nested);
   }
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
