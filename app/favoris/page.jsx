'use client';
import Link from 'next/link';
import ShelfPage,{useFreshShelf} from '../components/ShelfPage';
import ProductCard from '../components/ProductCard';
export default function Favorites(){
 const {items,error,reload}=useFreshShelf('favorites');
 return <ShelfPage title="Mes favoris">
  {error&&<p className="shelf-error" role="alert">{error} <button type="button" onClick={reload}>Réessayer</button></p>}
  {!items.length?<div className="shelf-empty"><p>Touche le cœur sur un produit pour le retrouver ici.</p><Link className="button" href="/#catalogue">Explorer les annonces</Link></div>:
  <div className="product-grid">{items.map(p=><ProductCard key={p.id} product={p} gone={p.available===false}/>)}</div>}
 </ShelfPage>;
}
