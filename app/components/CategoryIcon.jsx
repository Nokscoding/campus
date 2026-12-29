/* Icônes de catégories. Les parties mobiles s'animent au survol, au toucher et dans l'en-tête de catégorie. */
const ART={
 ordinateurs:<><path className="ci-soft" d="M11 11h26v18H11z"/><rect x="8" y="8" width="32" height="24" rx="4"/><path d="M4 38h40l-3-6H7l-3 6Z"/><path className="ci-move ci-type" d="M16 17h9M16 23h15"/></>,
 telephones:<g className="ci-move ci-buzz"><path className="ci-soft" d="M17 10h14v24H17z"/><rect x="13" y="4" width="22" height="40" rx="5"/><path d="M21.5 38.5h5"/></g>,
 livres:<><path className="ci-soft" d="M27 14c4-3 9-4 14-3v24c-5-1-10 0-14 3z"/><path d="M24 13C19 9 13 8 6 9v28c7-1 13 0 18 4 5-4 11-5 18-4V9c-7-1-13 0-18 4Zm0 0v28"/><path className="ci-move ci-page" d="M24 13c4-4 8-5 12-5v27c-4 0-8 2-12 6"/></>,
 mode:<g className="ci-move ci-sway"><path className="ci-soft" d="M17 15h14v25H17z"/><path d="M17 7 5 14l5 9 5-3v21h18V20l5 3 5-9-12-7c-2 4-12 4-14 0Z"/></g>,
 accessoires:<><path d="M8 29v-6a16 16 0 0 1 32 0v6"/><path className="ci-soft" d="M7 28h7v12H7zM34 28h7v12h-7z"/><rect x="6" y="27" width="9" height="14" rx="3"/><rect x="33" y="27" width="9" height="14" rx="3"/><path className="ci-move ci-beat" d="M20 31v5m4-8v11m4-8v5"/></>,
 sac:<g className="ci-move ci-sway"><path className="ci-soft" d="M16 28h16v14H16z"/><path d="M18 10V8a6 6 0 0 1 12 0v2"/><path d="M10 23a14 13 0 0 1 28 0v17a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V23Z"/><path d="M16 44V31a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v13M16 35h16M20 19h8"/></g>,
 tout:<><rect className="ci-soft" x="27" y="7" width="14" height="14" rx="3"/><rect x="7" y="7" width="14" height="14" rx="3"/><rect x="27" y="7" width="14" height="14" rx="3"/><rect x="7" y="27" width="14" height="14" rx="3"/><g className="ci-move ci-sway"><rect x="27" y="27" width="14" height="14" rx="3"/></g></>
};
const OTHER=<><path className="ci-soft" d="M9 19h30v20H9z"/><path d="M7 18h34v20a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V18Z"/><g className="ci-move ci-lid"><path d="m7 18 5-9h24l5 9"/></g><path d="M20 26h8"/></>;
export default function CategoryIcon({slug,size=40}){
 return <svg className="category-icon" width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ART[slug]||OTHER}</svg>;
}
