import './style.css';
import './modern.css';
import './campus-theme.generated.css';
import './campus-theme.css';
import CampusThemeToggle from './components/CampusThemeToggle';
import './components/CampusStartupLoader.css';
import localFont from 'next/font/local';
import CampusTabBar from './components/CampusTabBar';
import ShelfToast from './components/CampusShelf';
import SupportWidget from './components/SupportWidget';
import CampusStartupLoader from './components/CampusStartupLoader';
import CampusVisitTracker from './components/CampusVisitTracker';
import CampusRewardsBanner from './components/CampusRewardsBanner';
import CampusCorrectionAlert from './components/CampusCorrectionAlert';

import CookieNotice from './components/CookieNotice';
const display=localFont({src:'./fonts/gabarito-latin-wght-normal.woff2',weight:'400 900',display:'swap',variable:'--font-display'});
const text=localFont({src:'./fonts/figtree-latin-wght-normal.woff2',weight:'300 900',display:'swap',variable:'--font-text'});
const origin='https://www.campus-rdc.com';
const logo='/brand/campus-clair.webp';
const hero='https://res.cloudinary.com/jrgtsxkt/image/upload/v1794863470/campus/illustrations/hero-original-etudiant-choisi.webp';
// Always render pages from the active deployment; do not reuse a stale HTML route cache.
// Fingerprinted JS/CSS and explicitly cached data keep their normal cache policies.
export const revalidate=0;
export const viewport={width:'device-width',initialScale:1,viewportFit:'cover'};
export const metadata={
 metadataBase:new URL(origin),
 title:{default:'CAMPUS | Acheter et vendre entre étudiants à Lubumbashi',template:'%s | CAMPUS'},
 description:"CAMPUS, la marketplace étudiante à Lubumbashi. Achète et vends des PC, téléphones, livres et accessoires d'occasion. Inspection par CAMPUS, remise sur le campus universitaire et paiement en espèces.",
 applicationName:'CAMPUS',
 keywords:['marketplace étudiante Lubumbashi','acheter ordinateur occasion Lubumbashi','vendre PC étudiant RDC','téléphone occasion étudiant Lubumbashi','livres universitaires occasion','petites annonces étudiants RDC'],
 alternates:{canonical:'/'},
 robots:{index:true,follow:true},
 icons:{icon:[{url:'/brand/campus-clair-32.png',sizes:'32x32',type:'image/png'},{url:'/brand/campus-clair-16.png',sizes:'16x16',type:'image/png'}],apple:[{url:'/brand/campus-clair-180.png',sizes:'180x180',type:'image/png'}],shortcut:'/favicon.ico'},
 manifest:'/manifest.webmanifest',
 openGraph:{type:'website',locale:'fr_CD',url:origin,siteName:'CAMPUS',title:'CAMPUS — Achète malin, vends tranquille.',description:'La marketplace des étudiants à Lubumbashi, avec inspection et livraison sur le campus organisées par CAMPUS.',images:[{url:hero,width:1536,height:1024,alt:'Étudiants CAMPUS et livraison sécurisée'}]},
 twitter:{card:'summary_large_image',images:[hero]}
};
export default function RootLayout({children}){return <html lang="fr" className={display.variable+' '+text.variable} data-campus-theme="light" style={{colorScheme:"light"}} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"(()=>{try{let t=localStorage.getItem('campus-theme-v2');if(t!=='dark'&&t!=='light')t='light';document.documentElement.dataset.campusTheme=t;document.documentElement.style.colorScheme=t}catch{}})();"}}/></head><body><CampusThemeToggle/><CampusStartupLoader/><CampusVisitTracker/><CampusRewardsBanner/>{children}<CampusCorrectionAlert/><CookieNotice/><SupportWidget/><ShelfToast/><CampusTabBar/></body></html>}
