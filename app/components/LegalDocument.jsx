import CampusHeader from './CampusHeader';
import CampusFooter from './CampusFooter';
export default function LegalDocument({title,description,children,updated='17 novembre 2026'}){
 return <>
  <CampusHeader/>
  <main className="legal-page">
   <div className="legal-hero"><h1>{title}</h1><p>{description}</p><small>Dernière mise à jour : {updated}</small></div>
   <article className="legal-content">{children}</article>
   <div className="legal-contact"><div><strong>Une question sur ces informations ?</strong><p>Notre équipe peut t'aider à comprendre tes droits ou les règles de CAMPUS.</p></div><div><a className="button" href="mailto:nksserviceshelp@gmail.com?subject=Question%20juridique%20CAMPUS">Écrire à CAMPUS</a><a className="legal-whatsapp" href="https://wa.me/243986410520" target="_blank" rel="noreferrer">WhatsApp · +243 986 410 520</a></div></div>
  </main>
  <CampusFooter/>
 </>;
}
