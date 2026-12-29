const PATHS={
 home:<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.5Z"/>,
 search:<><circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.4-4.4"/></>,
 chat:<path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.4-4.4a8.5 8.5 0 1 1 15.6-4.6Z"/>,
 mail:<><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 6 8-6"/></>,
 arrow:<path d="M5 12h14m-6-6 6 6-6 6"/>,
 back:<path d="M19 12H5m6 6-6-6 6-6"/>,
 sliders:<><path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/></>,
 grid:<><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></>,
 user:<><circle cx="12" cy="8" r="4"/><path d="M4.5 20v-1.6a7.5 7.5 0 0 1 15 0V20"/></>,
 heart:<path d="M12 20.5C7 17 3 13.4 3 9.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2c0 4.2-4 7.8-9 11.3Z"/>,
 cart:<><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12h11l2.4-8.5H6"/></>,
 check:<path d="m5 12.5 4.5 4.5L19 7"/>,
 bag:<><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 11V7a3 3 0 0 1 6 0v4"/></>,
 cash:<><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></>,
 tag:<><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1.3"/></>,
 bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"/><path d="M10 21h4"/></>,
 plus:<path d="M12 5v14M5 12h14"/>,
 help:<><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.1"/></>,
 exit:<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9"/>,
 camera:<><path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/></>,
 upload:<path d="M12 16V4m-4 4 4-4 4 4M4 17v3h16v-3"/>
};
export function CampusIcon({name,size=21}){return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{PATHS[name]}</svg>}
