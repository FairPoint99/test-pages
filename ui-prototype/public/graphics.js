// UI icons and provisional symbols matching the application's family catalogue.
const paths={
 frame:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M8 12h8m-4-4v8',
 save:'M4 3h13l4 4v14H3V3ZM7 3v6h10V3M7 21v-8h10v8',
 bookClosed:'M6 3h14v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM3 18a3 3 0 0 1 3-3h14M7 3v12',
 collapse:'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',download:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
 play:'m8 4 12 8-12 8Z',retry:'M20 8a8 8 0 1 0 0 8M20 3v5h-5',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 file:'M5 3h9l5 5v13H5ZM14 3v6h5M8 13h8M8 17h6',book:'M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-2-7-1-10 1Zm0 0v16',
 layers:'m12 2 10 5-10 5L2 7ZM2 12l10 5 10-5M2 17l10 5 10-5',expand:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
 hand:'M8 12V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v10c0 6-10 8-13 2l-4-6c-1-3 1-4 3-2l2 2Z',
 search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',logout:'M9 4H3v16h6M8 12h13m-5-5 5 5-5 5',shield:'m12 2 8 4v7c0 5-8 9-8 9s-8-4-8-9V6Zm-4 10 3 3 5-6',
 arrow:'M4 12h16m-6-6 6 6-6 6',sliders:'M5 3v5m0 4v9M12 3v10m0 4v4M19 3v2m0 4v12M2 8h6v4H2Zm7 5h6v4H9Zm7-8h6v4h-6Z',check:'m5 12 4 4L19 6'
};
export const icon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.file}"/></svg>`;
export const symbols=[
 {id:'prise',label:'Prise double',group:'Prises',shape:'<circle cx="24" cy="22" r="9"/><path d="M21 18V4m6 14V4"/>'},
 {id:'ddft',label:'Prise DDFT',group:'Prises',shape:'<circle cx="20" cy="22" r="9"/><path d="M17 18V4m6 14V4"/><text x="34" y="29">D</text>'},
 {id:'comptoir',label:'Prise de comptoir',group:'Prises',shape:'<circle cx="20" cy="22" r="9"/><path d="M17 18V4m6 14V4"/><text x="34" y="29">C</text>'},
 {id:'interrupteur',label:'Interrupteur simple',group:'Commandes',shape:'<text x="24" y="28" text-anchor="middle" font-size="26">$</text>'},
 {id:'trois',label:'Interrupteur 3 voies',group:'Commandes',shape:'<text x="19" y="28" font-size="26">$</text><text x="33" y="32">3</text>'},
 {id:'thermostat',label:'Thermostat',group:'Chauffage',shape:'<circle cx="24" cy="20" r="14"/><text x="24" y="24" text-anchor="middle">TH</text>'},
 {id:'plinthe',label:'Plinthe électrique',group:'Chauffage',shape:'<path d="M3 13h42v14H3Zm0 0 42 14"/>'},
 {id:'plafonnier',label:'Plafonnier',group:'Éclairage',shape:'<circle cx="24" cy="20" r="11"/><path d="M24 4v5m0 22v5M8 20h5m22 0h5"/>'},
 {id:'encastre',label:'Luminaire encastré',group:'Éclairage',shape:'<circle cx="24" cy="20" r="10"/><path d="m17 13 14 14m0-14L17 27"/>'},
 {id:'applique',label:'Applique murale',group:'Éclairage',shape:'<path d="M7 12h34M11 12a13 13 0 0 0 26 0Z"/>'},
 {id:'fumee',label:'Avertisseur fumée / CO',group:'Autres appareils',shape:'<circle cx="24" cy="20" r="15"/><text x="24" y="24" text-anchor="middle" font-size="10">F/CO</text>'},
 {id:'telecom',label:'Télécommunication',group:'Autres appareils',shape:'<path d="m24 4 17 30H7Z"/><text x="24" y="28" text-anchor="middle">T</text>'}
];
export function symbol(id){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">${(symbols.find(s=>s.id===id)?.shape||symbols[0].shape).replaceAll('<text ','<text fill="currentColor" stroke="none" font-family="Arial" ')}</svg>`;}
export const rooms=[
 {name:'Chambre 01',x:130,y:100,w:285,h:190},
 {name:'Chambre 02',x:425,y:100,w:230,h:190},
 {name:'Salle de bain',x:665,y:100,w:205,h:190},
 {name:'Cuisine',x:130,y:300,w:285,h:215},
 {name:'Séjour',x:425,y:300,w:230,h:215},
 {name:'Entrée',x:665,y:300,w:205,h:95},
 {name:'Rangement',x:665,y:405,w:205,h:110}
];
// Symbols printed on the fictitious electrical plan, independent of recognition.
export const electricalMarks=[
 {id:'prise',x:330,y:112},{id:'prise',x:140,y:270},{id:'plafonnier',x:310,y:240},
 {id:'encastre',x:610,y:170},{id:'thermostat',x:680,y:380},{id:'plinthe',x:240,y:505},
 {id:'fumee',x:610,y:450},{id:'ddft',x:855,y:270},{id:'applique',x:765,y:110},
 {id:'comptoir',x:210,y:315},{id:'encastre',x:310,y:410},{id:'interrupteur',x:400,y:335},
 {id:'plafonnier',x:610,y:370},{id:'trois',x:685,y:410}
];
export function floorplan(){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" role="img" aria-label="Plan résidentiel fictif comprenant cuisine, séjour, deux chambres, salle de bain et entrée">
 <rect x="75" y="35" width="850" height="550" fill="white" stroke="#d9dde2"/>
 <g fill="none" stroke="#c2c8cf" stroke-width="1"><path d="M125 75V50m750 25V50M125 60h750M100 95H80m20 425H80M90 95v425"/><path d="m120 55 10 10m740-10 10 10M85 90l10 10m-10 415 10 10"/></g>
 <g fill="#9099a3" font-family="Arial" font-size="10"><text x="480" y="54">12 450</text><text x="82" y="315" transform="rotate(-90 82 315)">8 600</text></g>
 <g fill="#fbfbfa" stroke="#46515c" stroke-width="5"><path d="M125 95H875V520H125Z"/><path d="M420 95V295H125M660 95V295H420M420 295v225M660 295v225M660 400h215"/></g>
 <g stroke="white" stroke-width="9"><path d="M205 95h110M500 95h100M720 95h90M125 360v90M875 160v85M510 520h90M345 295h55M570 295h65M420 350v65M660 330v50M715 400h65"/></g>
 <g fill="none" stroke="#828d98" stroke-width="1.2"><path d="M205 92h110v6H205ZM500 92h100v6H500ZM720 92h90v6H720ZM122 360h6v90h-6ZM872 160h6v85h-6Z"/>
 <path d="M345 295v-55a55 55 0 0 1 55 55M570 295v-65a65 65 0 0 1 65 65M420 350h65a65 65 0 0 1-65 65M660 330h50a50 50 0 0 1-50 50M715 400v55a55 55 0 0 0 65-55M510 520v-90a90 90 0 0 1 90 90"/>
 </g>
 <g fill="#f1f2f1" stroke="#c8cdd1" stroke-width="1.3"><rect x="160" y="124" width="105" height="130" rx="4"/><rect x="169" y="132" width="38" height="25" rx="3"/><rect x="214" y="132" width="38" height="25" rx="3"/><path d="M160 165h105"/>
 <rect x="467" y="124" width="105" height="130" rx="4"/><rect x="475" y="132" width="88" height="25" rx="3"/><path d="M467 165h105"/>
 <rect x="690" y="120" width="155" height="55" rx="15"/><rect x="790" y="212" width="50" height="55" rx="5"/>
 <path d="M150 330h45v155h160v25H150Z"/><rect x="235" y="390" width="108" height="55" rx="4"/><circle cx="170" cy="360" r="10"/><circle cx="170" cy="386" r="10"/>
 <rect x="475" y="346" width="110" height="54" rx="6"/><rect x="485" y="425" width="90" height="37" rx="12"/><rect x="700" y="450" width="125" height="20" rx="3"/>
 </g>
 <g fill="#646f7a" font-family="Arial" text-anchor="middle" font-size="12" letter-spacing="1.4"><text x="329" y="188">CHAMBRE 01</text><text x="329" y="209" font-size="9" letter-spacing="0">13,2 m²</text><text x="540" y="278">CHAMBRE 02</text><text x="760" y="197">SALLE DE BAIN</text><text x="285" y="361">CUISINE</text><text x="540" y="325">SÉJOUR</text><text x="765" y="355">ENTRÉE</text><text x="765" y="489">RANGEMENT</text></g>
 <g font-family="Arial" fill="#8b949d" font-size="9"><text x="125" y="557">RÉSIDENCE DES ÉRABLES · REZ-DE-CHAUSSÉE</text><text x="690" y="557">PLAN FICTIF · DÉMONSTRATION</text></g>
 <g id="recognition" pointer-events="none"></g><g id="placements"></g><g id="frame-preview" pointer-events="none"></g></svg>`;}
