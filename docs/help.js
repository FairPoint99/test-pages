// Help for the standalone prototype only; reflects its current interaction adapter.
export function installPrototypeHelp({mode}) {
 const panel=document.getElementById('shortcuts-help');
 const toggle=document.getElementById('shortcuts-toggle');
 const close=document.getElementById('shortcuts-close');
 const heading=panel.querySelector('strong');
 const content=document.createElement('div');
 panel.querySelector('dl').replaceWith(content);
 panel.classList.add('prototype-help');
 heading.id='prototype-help-title';
 panel.setAttribute('aria-labelledby',heading.id);
 function render(){
  const count=mode()==='decompte';
  heading.textContent=`Aide · ${count?'Décompte':'Implantation'}`;
  content.replaceChildren();
  const groups=[
   ['Naviguer',[
    [['upload'],'Ouvrir des plans','Téléversez vos PDF ; le premier utilise l’onglet vide sélectionné.'],
    [[], 'Onglets et feuilles','Le + ouvre un autre plan ; le sélecteur de page change de feuille dans le PDF.'],
    [['pan'],'Déplacer la vue','Glissez le fond du plan avec le clic gauche, ou activez la main.'],
    [['zoom-out','zoom-in'],'Zoomer','Utilisez la molette ou pincez le pavé tactile ; le pourcentage rétablit 100 %.'],
    [['plan-rotate-left','plan-rotate-right'],'Tourner le plan','Les commandes 90° tournent la feuille d’un quart de tour.'],
    [['fullscreen','progress-toggle'],'Agrandir la vue','Passez en plein écran et repliez les étapes avec la flèche.'],
   ]],
   [count?'Vérifier le décompte':'Modifier l’implantation',[
    [['run'],'Démarrer ou réessayer','Lancez le traitement ; en cas d’échec, cliquez sur l’étape rouge pour lire le message.'],
    [[], 'Couleurs',count?'Bleu : en cours. Vert : compté. Orange : à vérifier.':'Les pièces en pointillés orange indiquent des éléments manquants ; cliquez sur leur nombre.'],
    ...(count?[[[], 'Travaux','Les contours pointillés représentent la démolition ; les contours pleins représentent les ajouts.']]:[]),
    [['multi-select'],'Sélection multiple','Maj + clic pour sélectionner plusieurs éléments, puis modifier ou valider ensemble.'],
    [['element-tools-close'],'Replier la fiche','Le chevron replie ou déplie la fiche sans perdre la sélection. Échap la replie aussi.'],
    [['selection-clear'],'Désélectionner','Cliquez sur un élément sélectionné pour retirer seulement celui-ci, ou videz la sélection avec la roue.'],
    ...(count?[
     [['frame-element'],'Ajouter une détection','Activez l’outil, ajustez le zoom, puis cliquez sur l’élément oublié.'],
     [['confirm-element-name'],'Valider','Choisissez le nom et les travaux, puis validez la sélection pour la compter.'],
    ]:[
     [['catalog-toggle'],'Ajouter un élément','Choisissez un symbole dans le catalogue, puis cliquez sur le plan.'],
     [['rotate-left','rotate-right'],'Déplacer et tourner','Glissez l’élément ; A et D tournent la sélection par pas de 15°.'],
    ]),
    [['delete-element'],'Supprimer un élément','Suppr retire les éléments sélectionnés du plan.'],
    [['history-undo','history-redo'],'Annuler et rétablir','Ctrl + Z annule ; Ctrl + Y ou Ctrl + Maj + Z rétablit.'],
   ]],
   ['Conserver et exporter',[
    [['save'],'Sauvegarder',count?'Sauvegardez le décompte dans la session ; une nouvelle sauvegarde remplace la précédente.':'Sauvegardez l’implantation dans la session ; chaque sauvegarde crée une version.'],
    [['download'],'Télécharger','Renseignez les prix, temps de pose et taxes avant de télécharger le takeoff.'],
    [['delete'],'Supprimer un plan','La poubelle retire le plan concerné de la session après confirmation.'],
   ]],
  ];
  for(const [title,rows] of groups){
   const section=document.createElement('details');section.open=false;
   const summary=document.createElement('summary');summary.textContent=title;section.append(summary);
   const list=document.createElement('dl');section.append(list);
   for(const [ids,title,description] of rows){
    const term=document.createElement('dt'),text=document.createElement('dd');
    const icons=document.createElement('span');icons.className='shortcut-icons';icons.setAttribute('aria-hidden','true');
    for(const id of ids){const button=document.getElementById(id),svg=button?.querySelector('svg');if(svg)icons.append(svg.cloneNode(true));else if(id.includes('rotate')){const label=document.createElement('span');label.textContent=button?.textContent.trim()||'';icons.append(label);}}
    term.append(icons,document.createTextNode(title));text.textContent=description;list.append(term,text);
   }
   content.append(section);
  }
 }
 toggle.addEventListener('click',()=>{if(!panel.hidden){render();close.focus();}});
 close.addEventListener('click',()=>toggle.focus());
 panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();panel.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus();}});
 new MutationObserver(()=>{if(!panel.hidden)render();}).observe(document.getElementById('plan-mode'),{childList:true});
 render();
}
