'use client';
import Link from 'next/link';
import ShelfPage,{useFreshShelf} from '../components/ShelfPage';
import {CartButton,FavoriteButton} from '../components/CampusShelf';
import {money} from '../lib/shelf';
export default function Favorites(){
 const {items,error,reload}=useFreshShelf('favorites');
 return <ShelfPage title="Mes favoris">
  {error&&<p className="shelf-error" role="alert">{error} <button type="button" onClick={reload}>Réessayer</button></p>}
  {!items.length?<div className="shelf-empty"><p>Touche le cœur sur un produit pour le retrouver ici.</p><Link className="button" href="/#catalogue">Explorer les annonces</Link></div>:
  <div className="product-grid">{items.map(p=><article className="product-card" key={p.id}>
   <FavoriteButton product={p}/>
   <Link href={'/produit/'+p.id} className="product-photo" style={p.available===false?{opacity:.5}:undefined}>{p.image?<img src={p.image} alt={p.title} loading="lazy"/>:<div className="product-placeholder">CAMPUS</div>}</Link>
   <div className="product-info"><h3><Link href={'/produit/'+p.id}>{p.title}</Link></h3>
    <div className="campus-price-row"><strong>{money(p.price,p.currency)}</strong>{p.available!==false&&<CartButton product={p}/>}</div>
    {p.available===false&&<p className="cart-state">Plus disponible</p>}{p.oldPrice&&<p>Avant : {money(p.oldPrice,p.currency)}</p>}</div></article>)}</div>}
 </ShelfPage>;
}
