'use client';
import Link from 'next/link';
import {CartButton,FavoriteButton} from './CampusShelf';
import CardPhoto from './CardPhoto';
import {universityName} from '../lib/campus-schools';
import {priceText} from '../lib/price';

export default function ProductCard({product:p,mine=false,gone=false}){
 const image=p.images?.[0]||p.image||null,saved={...p,image};
 return <article className={'product-card'+(gone?' is-gone':'')}>
  <div className="product-photo"><Link href={'/produit/'+p.id} aria-label={p.title}>{image?<CardPhoto src={image} alt={p.title}/>:<span className="product-placeholder">CAMPUS</span>}</Link>
   <span className="price-tag">{priceText(p.price,p.currency)}</span>
   <FavoriteButton product={saved}/>{!gone&&<CartButton product={saved}/>}</div>
  <div className="product-info">
   <h3><Link href={'/produit/'+p.id}>{p.title}</Link></h3>
   {gone?<p className="product-note is-alert">Plus disponible</p>:<p className="product-facts">{p.university&&<span className={'product-school'+(mine?' is-mine':'')} title={universityName(p.university)||undefined}>{p.university}</span>}{p.condition&&<span>{p.condition}</span>}</p>}
   {!gone&&p.has_issue&&<p className="product-note is-warn">Défaut déclaré</p>}
   {!gone&&p.stock>1&&<p className="product-note">{p.stock} disponibles</p>}
   {p.oldPrice&&<p className="product-note">Avant : {priceText(p.oldPrice,p.currency)}</p>}
  </div>
 </article>;
}
