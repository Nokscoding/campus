import './OrderDone.css';
const CONFETTI=Array.from({length:14},(_,i)=>i);
/* Animation et résumé après une commande, pour un produit ou tout un panier. */
export default function OrderDone({image,heading,text,price,references=[]}){
 return <>
  <div className="campus-order-hero" aria-hidden="true">
   <span className="campus-order-ring"/>
   {CONFETTI.map(i=><i key={i} style={{'--a':(i*360/CONFETTI.length)+'deg','--d':(92+(i%3)*17)+'px','--c':['#5935ec','#ff973c','#b9a3ff','#2f9e6b'][i%4],'--t':(i%4)*35+'ms'}}/>)}
   <span className="campus-order-photo">{image?<img src={image} alt=""/>:<b>C</b>}</span>
   <svg className="campus-order-check" viewBox="0 0 52 52"><circle cx="26" cy="26" r="25"/><path d="m15 27 8 8 15-17"/></svg>
  </div>
  <h2 className="campus-order-title">{heading}</h2>
  <p className="campus-order-product">{text}{price&&<strong>{price}</strong>}</p>
  {references.length>0&&<p className="campus-order-ref">{references.length>1?'Commandes ':'Commande '}{references.map(r=>'#'+r).join(', ')}</p>}
  <ol className="campus-order-steps">
   <li>CAMPUS t’envoie les frais et le point de rendez-vous à accepter.</li>
   <li>Un agent récupère et inspecte {references.length>1?'chaque produit':'le produit'}.</li>
   <li>Tu {references.length>1?'les':'le'} reçois sur le campus et tu paies en espèces.</li>
  </ol>
 </>;
}
