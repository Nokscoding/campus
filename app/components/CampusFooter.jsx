import Link from 'next/link';
import LegalLinks from './LegalLinks';
import {MARK_BOTTOM,MARK_BOX,MARK_TOP} from '../lib/campus-mark';

export default function CampusFooter(){
 return <footer className="footer">
  <div className="footer-brand"><svg viewBox={MARK_BOX} aria-hidden="true"><path d={MARK_TOP}/><path className="is-soft" d={MARK_BOTTOM}/></svg>
   <div><strong>CAMPUS</strong><p>La marketplace étudiante de Lubumbashi, en République démocratique du Congo.</p></div></div>
  <nav aria-label="Acheter et vendre"><h2>Acheter et vendre</h2><Link href="/#catalogue">Toutes les annonces</Link><Link href="/vendre">Mettre en vente</Link><Link href="/favoris">Mes favoris</Link><Link href="/panier">Mon panier</Link></nav>
  <nav aria-label="CAMPUS"><h2>CAMPUS</h2><Link href="/a-propos">À propos</Link><Link href="/aide">Centre d’aide</Link><Link href="/contact">Nous contacter</Link><Link href="/contact?motif=bug#signaler-un-bug">Signaler un bug</Link></nav>
  <LegalLinks/>
  <p className="footer-end">© {new Date().getFullYear()} CAMPUS, imaginé par <a href="https://nksservices.com" target="_blank" rel="noreferrer">NKS Services</a></p>
 </footer>;
}
