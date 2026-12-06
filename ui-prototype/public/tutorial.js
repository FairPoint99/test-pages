// Guided presentation adapter for the standalone prototype. No plan mutations.
export function installTutorial({mode,symbol,live=false}){
 const key=live?'AtelierPlans.atelier.tutorial.v1':'AtelierPlans.prototype.tutorial.v1';
 const assetBase=new URL('./',import.meta.url);
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('tutorial.css',assetBase).href;document.head.append(css);
 const tour=document.createElement('dialog');tour.id='guided-tour';tour.setAttribute('aria-labelledby','tour-title');tour.setAttribute('aria-describedby','tour-text');
 tour.innerHTML='<div class="tour-shade" aria-hidden="true"></div><div class="tour-spotlight" aria-hidden="true"></div><section class="tour-card"><div class="tour-top"><span>PRISE EN MAIN</span><button type="button" class="tour-close" aria-label="Quitter le tutoriel">×</button></div><div class="tour-demo"></div><div class="tour-copy" aria-live="polite"><p class="tour-count"></p><h2 id="tour-title"></h2><p id="tour-text"></p><p class="tour-tip"></p></div><div class="tour-footer"><button type="button" class="tour-back">Précédent</button><button type="button" class="tour-next">Suivant</button></div><div class="tour-options"><button type="button" class="tour-skip">Passer le tutoriel</button><button type="button" class="tour-motion" aria-pressed="false">Mettre l’animation en pause</button></div></section>';
 document.body.append(tour);
 const card=tour.querySelector('.tour-card'),spot=tour.querySelector('.tour-spotlight'),demo=tour.querySelector('.tour-demo');
 let steps=[],index=0,previousFocus=null,frame=0,target=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function scene(kind){ return ''; }
 function contents(page){const count=page==='decompte';return [
  ['.modes','Deux façons de travailler','Comptez les éléments d’un plan électrique ou préparez leur implantation sur un plan architectural.','modes',''],
  ['#upload','Ouvrir vos plans','Déposez un ou plusieurs PDF. Le premier remplit l’onglet vide sélectionné.','upload','Dans ce prototype, le traitement et le fond du PDF sont simulés.'],
  ['#run','Démarrer le traitement','Lancez l’analyse lorsque le plan est prêt. Le bleu indique un traitement en cours.','run','Après une interruption de service, la flèche bleue permet de réessayer.'],
  [count?'#frame-element':'#catalog-toggle',count?'Compléter le décompte':'Ajouter un élément',count?'Un élément a été manqué? Activez Encadrer, puis cliquez dessus et choisissez son nom.':'Cherchez un symbole dans le catalogue, puis cliquez sur le plan pour le placer.','place',count?'L’encadré reste orange tant que l’élément n’est pas identifié.':'Le catalogue devient disponible lorsque le traitement est terminé.'],
  ['#save','Sauvegarder vos changements',count?'Sauvegardez les modifications du décompte pour retrouver votre travail dans la session.':'Chaque sauvegarde crée une nouvelle version de votre implantation.','save','Le bouton grisé indique que les changements sont déjà sauvegardés.'],
  ['#download','Préparer le takeoff','Renseignez les prix, le temps de pose, le taux horaire et les taxes avant de télécharger.','export','Le chiffrage présenté dans le prototype est une simulation.'],
  ['.tabs-row','Garder plusieurs plans ouverts','Le + ouvre un onglet. Chaque plan conserve son propre avancement.','tabs','Le sélecteur de feuille navigue à l’intérieur d’un même PDF.'],
  ['#progress-area','Suivre les étapes','Les pastilles montrent l’avancement. Cliquez sur une étape en échec pour lire le message.','steps','La flèche au-dessus permet de replier cette barre.'],
  ['#viewport',count?'Vérifier les éléments':'Ajuster l’implantation',count?'Sélectionnez un cadre orange pour le vérifier. Seuls les cadres verts sont comptés.':'Déplacez les éléments. Les touches A et D du clavier tournent la sélection par pas de 15°.','review','Maj + clic pour sélectionner plusieurs éléments, puis les modifier ensemble.'],
  ['.view-controls','Explorer le plan','Glissez pour déplacer la vue. Utilisez la molette ou le pavé tactile pour zoomer.','zoom','Les boutons 90° tournent la feuille. Le pourcentage recentre la vue.'],
  ['#shortcuts-toggle','Retrouver l’aide','Le bouton « ? » regroupe les gestes et raccourcis. Vous pouvez aussi y relancer cette visite.','help','À vous de jouer !'],
 ].map(step=>{if(live&&step[3]==='upload')step[4]='';if(live&&step[3]==='export')step[4]='Les prix et les taxes sont calculés à partir des paramètres renseignés.';return [...step,page];});}
 function itinerary(){
  const count=contents('decompte'),implant=contents('implantation');
  // Explain shared commands once, then only the distinct operations in each mode.
  return [...[0,1,2,4,5].map(i=>count[i]),
   ['#delete','Supprimer un plan','Ouvrez la corbeille, cochez la confirmation, puis supprimez le plan de la session.','delete-plan','La fenêtre permet aussi de sauvegarder ou télécharger avant de supprimer. Les autres plans sont conservés.','decompte'],
   ...[6,7,3,8].map(i=>count[i]),
   ...[['#heating','Choisir le chauffage','Choisissez le type de chauffage, puis appliquez votre choix avant de démarrer.','heating','Le choix est propre à chaque plan.','implantation']],
   implant[3],implant[8],
   ['#viewport','Supprimer un élément','Sélectionnez un élément, puis cliquez sur la corbeille de sa fiche pour le retirer du plan.','delete-element','La touche Suppr fait la même chose. Ctrl + Z permet d’annuler.','implantation'],
   implant[9],
   ['.view-controls','Annuler et rétablir','Annulez la dernière modification, puis rétablissez-la si nécessaire.','history','Ctrl + Z : annuler · Ctrl + Y : rétablir.','implantation'],
   ['.view-controls','Sélectionner et désélectionner','Activez la sélection multiple, puis cliquez sur plusieurs éléments. Cliquez à nouveau sur un élément pour le retirer, ou désélectionnez tout avec la roue.','multi','Maj + clic permet aussi la sélection multiple.','implantation'],
   implant[10]].map(step=>{
   const group=['#upload','#run','#save','#download','#delete'].includes(step[0])?'.toolbar':['.view-controls','#shortcuts-toggle'].includes(step[0])?'.view-controls':step[0];
   const category=['place','review','heating'].includes(step[3])?step[5]:'general';
   return [...step,group,category];
  });
 }
 let originalMode=null,originalScroll=0,phaseTimer=0,revealTimer=0,lastGroup=null;
 function cancelPhases(){clearTimeout(phaseTimer);clearTimeout(revealTimer);}
 function changePage(page){if(mode()!==page)document.querySelector('[data-mode="'+page+'"]')?.click();}
 function position(){
  if(!tour.open)return;
  target=document.querySelector(steps[index][6]);
  if(!target||!target.getClientRects().length)target=document.getElementById('viewport');
  const r=target.getBoundingClientRect(),w=innerWidth,h=innerHeight;
  const x=Math.max(6,r.left-6),y=Math.max(6,r.top-6),right=Math.min(w-6,r.right+6),bottom=Math.min(h-6,r.bottom+6);
  Object.assign(spot.style,{left:x+'px',top:y+'px',width:Math.max(0,right-x)+'px',height:Math.max(0,bottom-y)+'px'});
  // Keep the outer dimming intact; only fill the spotlight opening before the card appears.
  Object.assign(tour.querySelector('.tour-shade').style,{left:(x+3)+'px',top:(y+3)+'px',width:Math.max(0,right-x-6)+'px',height:Math.max(0,bottom-y-6)+'px'});
 }

 const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(position);};
 function render(){
  const [selector,title,text,kind,tip,page,group]=steps[index];
  const continuous=lastGroup===group&&tour.dataset.phase==='present';lastGroup=group;
  let first=index,last=index;while(first>0&&steps[first-1][6]===group)first--;while(last+1<steps.length&&steps[last+1][6]===group)last++;
  cancelPhases();if(!continuous){tour.dataset.phase='locate';card.inert=true;}changePage(page);
  tour.querySelector('#tour-title').textContent=title;tour.querySelector('#tour-text').textContent=text;tour.querySelector('.tour-tip').textContent=tip;tour.querySelector('.tour-tip').hidden=!tip;
  const progress=category=>`${steps.slice(0,index+1).filter(step=>step[7]===category).length}/${steps.filter(step=>step[7]===category).length}`;
  tour.querySelector('.tour-count').textContent=`Général ${progress('general')} · Décompte ${progress('decompte')} · Implantation ${progress('implantation')}`;
  const previousVideo=demo.querySelector('video');if(previousVideo){previousVideo.onpause=null;previousVideo.onplay=null;previousVideo.pause();}
  demo.dataset.scene=kind;demo.innerHTML=scene(kind);demo.classList.toggle('paused',paused);const video=demo.querySelector('video');if(video){video.muted=true;video.onplay=()=>{paused=false;motionLabel();};video.onpause=()=>{paused=true;motionLabel();};}
  tour.querySelector('.tour-back').disabled=index===0;tour.querySelector('.tour-next').textContent=index===steps.length-1?'Terminer':last>first?((index-first+1)+'/'+(last-first+1)+' · Suivant'):'Suivant';
  target=document.querySelector(group);target?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});schedule();
  if(continuous){if(video&&!paused)video.play().catch(()=>{});return;}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  phaseTimer=setTimeout(()=>{
   if(!tour.open)return;tour.dataset.phase='dim';
   revealTimer=setTimeout(()=>{
    if(!tour.open)return;tour.dataset.phase='present';card.inert=false;
    if(video&&!paused)video.play().catch(()=>{});
    tour.querySelector('.tour-next').focus({preventScroll:true});
   },reduced?0:300);
  },reduced?0:2100);
 }
 function finish(){cancelPhases();const video=demo.querySelector('video');if(video){video.onpause=null;video.onplay=null;video.pause();}try{localStorage.setItem(key,'seen');}catch{}tour.close();changePage(originalMode);scrollTo(0,originalScroll);cancelAnimationFrame(frame);previousFocus?.focus({preventScroll:true});}
 function start(){if(tour.open)return;paused=matchMedia('(prefers-reduced-motion: reduce)').matches;motionLabel();previousFocus=document.activeElement;originalMode=mode();originalScroll=scrollY;steps=itinerary();index=0;lastGroup=null;document.getElementById('shortcuts-help').hidden=true;document.getElementById('shortcuts-toggle').setAttribute('aria-expanded','false');tour.showModal();render();}
 tour.querySelector('.tour-next').onclick=()=>{if(index===steps.length-1)finish();else{index++;render();}};
 tour.querySelector('.tour-back').onclick=()=>{if(index){index--;render();}};
 tour.querySelector('.tour-close').onclick=finish;tour.querySelector('.tour-skip').onclick=finish;
 const motion=tour.querySelector('.tour-motion');function motionLabel(){motion.textContent=paused?'Lire l’animation':'Mettre l’animation en pause';motion.setAttribute('aria-pressed',String(paused));}motionLabel();
 motion.onclick=()=>{paused=!paused;demo.classList.toggle('paused',paused);const video=demo.querySelector('video');if(video){if(paused)video.pause();else video.play().catch(()=>{});}motionLabel();};
 tour.addEventListener('cancel',e=>{e.preventDefault();finish();});
 tour.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='ArrowRight'){e.preventDefault();tour.querySelector('.tour-next').click();}if(e.key==='ArrowLeft'){e.preventDefault();tour.querySelector('.tour-back').click();}});
 // Capture shortcuts before the plan handlers; native dialog owns focus and input.
 window.addEventListener('keydown',e=>{if(tour.open&&((e.ctrlKey||e.metaKey)||['Delete','a','d','A','D'].includes(e.key))){e.preventDefault();e.stopImmediatePropagation();}},true);
 addEventListener('resize',schedule);addEventListener('scroll',schedule,true);new ResizeObserver(schedule).observe(card);
 const footer=document.createElement('div');footer.className='help-tour-footer';
 const launch=document.createElement('button');launch.type='button';launch.className='tutorial-launch secondary';launch.textContent='Visite guidée';launch.onclick=start;
 footer.append(launch);document.getElementById('shortcuts-help').append(footer);
 let seen=false;try{seen=localStorage.getItem(key)==='seen';}catch{}
 if(!seen)setTimeout(start,500);
}
