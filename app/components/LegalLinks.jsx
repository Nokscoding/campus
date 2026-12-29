import Link from 'next/link';
export default function LegalLinks(){return <nav className="footer-legal-links" aria-label="Informations légales"><h2>Informations légales</h2>
 <Link href="/conditions-generales">Conditions générales</Link>
 <Link href="/confidentialite">Confidentialité</Link>
 <Link href="/cookies">Cookies</Link>
 <Link href="/mentions-legales">Mentions légales</Link>
 </nav>}
