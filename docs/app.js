// Optional application port. The standalone prototype keeps its simulation adapter.
const runtime=globalThis.AtelierPlansRuntime;
let multiReview;
import {EditHistory} from './history.js';
const editHistory=new EditHistory();
import {icon,symbol,symbols,floorplan,rooms,electricalMarks} from './graphics.js';
if(!runtime){const {reviewedSymbols}=await import('./catalogue.js');symbols.splice(0,symbols.length,...reviewedSymbols);}
const $=id=>document.getElementById(id);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={empty:'Aucun plan',ready:'Prêt à démarrer',running:'En cours',complete:'Terminé',error:'Erreur'};
// The demonstration legend follows catalogue order; recognition groups identical symbols.
const recognitionGroups=symbols.map(entry=>({entry,marks:electricalMarks.filter(m=>m.id===entry.id)})).filter(group=>group.marks.length);
const recognitionMarks=recognitionGroups.flatMap(group=>group.marks);
const phases={implantation:['Lecture du plan','Pièces','Implantation','Vérification','Décompte','Export'],decompte:['Lecture du plan','Légendes','Identification','Décompte','Vérification','Export']};
const state={mode:'implantation',lists:{implantation:[],decompte:[]},selected:{},symbol:null,pan:false,mark:null,framing:false};
const planLocked=p=>p?.status==='running';
const current=()=>state.lists[state.mode].find(p=>p.id===state.selected[state.mode]);
const savedVersions=[];
const savedCounts=[];
const exportSettings={hourly:null,minutes:{},tps:null,tvq:null,priceSource:"",supplier:"lumen",chartName:""};
const savedRecords=()=>state.mode==='decompte'?savedCounts:savedVersions;
const versionCounters=new Map();
let drag=null;
function initialReview(){return {excluded:[],names:{},missed:[`source-${recognitionMarks.findIndex(m=>m.id==='ddft')}`]};}
function plan(name,status='ready',step=0){return {id:crypto.randomUUID(),name,status,step,seen:false,zoom:1,x:0,y:0,marks:[],review:initialReview(),errorType:'service',errorVisible:false,stageStarted:Date.now(),identified:0,next:Date.now()+4500};}
function exampleMarks(){return [{id:'prise',x:330,y:112},{id:'prise',x:140,y:270},{id:'plafonnier',x:310,y:240},{id:'encastre',x:610,y:170},{id:'thermostat',x:680,y:380},{id:'plinthe',x:240,y:505},{id:'fumee',x:610,y:450}];}
function enablePages(p){p.pages=[4,6,10];p.page=4;p.pageStates={};p.defaultDisposition='demolition';return p;}
function pageState(p){return {marks:p.marks,review:p.review,defaultDisposition:p.defaultDisposition||'ajout',zoom:p.zoom,x:p.x,y:p.y,viewRotation:p.viewRotation||0};}
function newPageState(p,number){const review=initialReview();if(number===6)review.dispositions={'source-0':'retrait','source-1':'conserver'};return {marks:p.status==='complete'?exampleMarks():[],review,defaultDisposition:number===4?'demolition':'ajout',zoom:1,x:0,y:0,viewRotation:0};}
function allPageStates(p){return (p.pages||[1]).map(number=>({number,...(number===(p.page||1)?pageState(p):p.pageStates?.[number]||newPageState(p,number))}));}
function switchPage(number){const p=current();if(!(p.pages||[]).includes(number)||number===p.page)return;closeCatalog();p.pageStates[p.page]=pageState(p);const next=p.pageStates[number]||newPageState(p,number);Object.assign(p,next);p.page=number;drag=null;render();}
function seed(){for(const mode of Object.keys(state.lists)){
 const a=plan('Résidence des Érables · RDC','complete',6);a.marks=mode==='decompte'?structuredClone(electricalMarks):exampleMarks();enablePages(a);a.name='Résidence des Érables · Dossier PDF';
 const b=plan('Résidence des Érables · Étage','ready');
 const c=plan('Annexe · Plan électrique','error',2);
 const d=plan('Nouveau plan','empty');state.lists[mode]=[a,b,c,d];state.selected[mode]=b.id;
}}
if(runtime)runtime.seed(state,plan);else seed();
function icons(root=document){root.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));}
function toast(message){const item=document.createElement('div');item.className='toast-message';item.textContent=message;$('toast').append(item);setTimeout(()=>item.remove(),4200);}
function select(id){cancelErrorMinimize();drag=null;state.pan=false;$('pan').setAttribute('aria-pressed','false');$('viewport').classList.remove('panning');state.selected[state.mode]=id;const p=current();if(p&&['complete','error'].includes(p.status))p.seen=true;if(p?.status==='error')p.errorVisible=true;state.symbol=null;closeCatalog();render();}
function render(){
 updateCollapsedError();
 const p=current();if(!p)return;
 const heating=$('heating');
 if(heating){heating.hidden=state.mode!=='implantation';heating.disabled=planLocked(p)||!!(runtime&&p.execution);heating.title='Chauffage : '+(p.heating==='plinthes'?'plinthes électriques avec thermostats':'non défini')+(runtime&&p.execution?' · Choix fixé au démarrage':'');}
 const locked=planLocked(p);
 $('plan-panel').setAttribute('aria-busy',String(locked));$('drawing').inert=false;$('viewport').classList.toggle('plan-locked',locked);$('plan-lock-notice').hidden=!locked;
 for(const id of ['upload','delete','scenarios']){const b=$(id);b.dataset.normalTitle??=b.title;b.disabled=locked;b.title=locked?'Traitement en cours : action temporairement indisponible':b.dataset.normalTitle;}
 if(locked){state.mark=null;}
 fullscreenButton();
 document.querySelectorAll('[data-mode]').forEach(b=>{if(b.dataset.mode===state.mode)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 $('mode-title').textContent=state.mode==='implantation'?'Implantation':'Décompte';
 $('mode-description').textContent=state.mode==='implantation'?'Préparez vos plans architecturaux, pièce par pièce.':'Retrouvez les quantités de vos plans électriques, au même endroit.';
 const focusId=document.activeElement?.dataset.plan;
 $('tabs').innerHTML=state.lists[state.mode].map((item,i)=>`<div class="tab-shell" role="presentation"><button class="tab ${item.status} ${item.seen?'seen':''}" role="tab" aria-selected="${item.id===p.id}" tabindex="${item.id===p.id?0:-1}" aria-controls="plan-panel" id="tab-${item.id}" data-plan="${item.id}"><span class="tab-dot"></span><span><span class="tab-name">Plan ${i+1} · ${escape(item.name)}</span><span class="tab-state">${labels[item.status]}${item.status==='running'?` · ${item.step+1}/6`:''}${item.status==='complete'&&!item.seen?' · Nouveau':''}</span></span></button><button class="tab-close" data-close-plan="${item.id}" aria-label="Fermer ${escape(item.name)}" title="${planLocked(item)?'Traitement en cours : fermeture indisponible':'Fermer l’onglet'}" ${planLocked(item)?'disabled':''}>×</button></div>`).join('');
 if(focusId)$('tabs').querySelector(`[data-plan="${focusId}"]`)?.focus({preventScroll:true});
 $('plan-panel').setAttribute('aria-labelledby',`tab-${p.id}`);
 $('plan-mode').textContent=state.mode==='implantation'?'Implantation':'Décompte';$('plan-name').textContent=p.name+(p.version?` · v${String(p.version).padStart(3,'0')}`:'');$('plan-name').title=p.name;$('pdf-pages').hidden=!p.pages;$('pdf-page-select').innerHTML=(p.pages||[]).map(n=>`<option value="${n}" ${n===p.page?'selected':''}>Page ${n}${state.mode==='decompte'?` · ${n===4?'Démolition':n===6?'Retrait et ajout':'Ajouts'}`:''}</option>`).join('');$('pdf-prev').disabled=!p.pages||p.page===p.pages[0];$('pdf-next').disabled=!p.pages||p.page===p.pages.at(-1);$('plan-subtitle').textContent=p.status==='empty'?'Choisissez un plan':p.image?'Image importée localement':p.pdf?'PDF sélectionné · fond illustratif':'Plan fictif de démonstration';
 $('state-label').textContent=labels[p.status];$('state-label').hidden=p.status==='error';$('state-label').style.color=p.status==='error'?'var(--red)':p.status==='running'?'var(--blue)':'var(--green)';
 $('empty-state').hidden=p.status!=='empty';$('drawing').hidden=p.status==='empty';
 if(!runtime){ $('drawing').innerHTML=p.image?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" role="img" aria-label="Image du plan importé"><image href="${p.image}" width="1000" height="620" preserveAspectRatio="xMidYMid meet"/><g id="placements"></g></svg>`:floorplan();if(p.pages){const svg=$('drawing').querySelector('svg');svg.setAttribute('aria-label',`PDF de démonstration · Page ${p.page}`);const title=[...svg.querySelectorAll('text')].find(t=>t.textContent.includes('RÉSIDENCE DES ÉRABLES'));if(title)title.textContent=`DOSSIER PDF · PAGE ${p.page} · ${state.mode==='implantation'?'IMPLANTATION':p.page===4?'DÉMOLITION':p.page===6?'RETRAIT ET AJOUT':'AJOUTS'}`;}}

 drawMarks();drawRecognition();transform();
 document.querySelector('.plan-caption').innerHTML='<span class="caption-dot"></span>'+ (p.image?'Image locale · Annotations de démonstration':p.pdf?'PDF non analysé · Fond fictif de démonstration':'Plan fictif · Aucune donnée client');
 editHistory.clear(p);const retry=p.status==='error'&&p.errorType==='service';
 $('run').classList.toggle('retry',retry);$('run-icon').dataset.icon=retry?'retry':'play';$('run-label').textContent=retry?'Réessayer':'Démarrer';$('run').title=retry?'Réessayer après l’interruption du service':'Démarrer le traitement simulé';
 $('run').disabled=['empty','running','complete'].includes(p.status)||(p.status==='error'&&p.errorType==='plan')||(state.mode==='implantation'&&p.heatingConfirmed!==true);
 if(state.mode==='implantation'&&p.heatingConfirmed!==true)$('run').title='Confirmez le type de chauffage avant de démarrer';
 updateSaveButton();
 $('frame-element').hidden=state.mode!=='decompte';$('frame-element').disabled=state.mode!=='decompte'||p.status!=='complete';
 $('download').disabled=p.status!=='complete';$('catalog-toggle').hidden=state.mode!=='implantation';$('catalog-toggle').disabled=state.mode!=='implantation'||p.status!=='complete';
 $('error-card').hidden=p.status!=='error'||!p.errorVisible;
 $('error-title').textContent=phases[state.mode][p.step]?`Étape ${p.step+1} : ${phases[state.mode][p.step]}`:'Traitement indisponible';
 $('error-text').textContent=p.errorType==='plan'?'Le plan est illisible. Téléversez une version plus nette avec le bouton de téléversement.':'Le service est momentanément indisponible. Utilisez la flèche bleue pour réessayer lorsque le service sera rétabli.';
 $('progress-title').textContent=p.status==='complete'?'Traitement terminé':p.status==='empty'?'En attente d’un plan':p.status==='ready'?'Prêt à démarrer':p.status==='error'?'Traitement interrompu':`Étape ${p.step+1} sur 6`;
 updateProgressDetail();
 $('steps').innerHTML=phases[state.mode].map((name,i)=>{
  const failed=i===p.step&&p.status==='error';
  const badge=failed?`<button type="button" class="step-number" data-error-step aria-label="Afficher l’erreur de l’étape ${i+1} : ${name}" aria-controls="error-card" aria-expanded="${p.errorVisible}">${i+1}</button>`:`<span class="step-number">${i<p.step?'✓':i+1}</span>`;
  return `<li class="${i<p.step?'done':i===p.step&&p.status==='running'?'current':failed?'failed':''}" ${i===p.step?'aria-current="step"':''}>${badge}<span>${name}</span></li>`;
 }).join('');
 icons();
 runtime?.render({state,p,escape,icons});
}
let pendingPanFrame=null;
function schedulePanTransform(){if(pendingPanFrame!==null)return;pendingPanFrame=requestAnimationFrame(()=>{pendingPanFrame=null;transform();});}
// Animate discrete view commands only; dragging keeps its direct rendering path.
let viewAnimation;
function animateView(change){
 const drawing=$('drawing'),before=getComputedStyle(drawing).transform;
 viewAnimation?.cancel();change();transform();
 if(!runtime&&!matchMedia('(prefers-reduced-motion: reduce)').matches)viewAnimation=drawing.animate([{transform:before},{transform:drawing.style.transform}],{duration:300,easing:'ease-out'});
}
function transform(){if(pendingPanFrame!==null){cancelAnimationFrame(pendingPanFrame);pendingPanFrame=null;}const p=current();$('drawing').style.transform=`translate3d(${p.x}px,${p.y}px,0) scale(${p.zoom}) rotate(${p.viewRotation||0}deg)`;runtime?.transform?.();const label=Math.round(p.zoom*100)+' %';if($('zoom-reset').textContent!==label)$('zoom-reset').textContent=label;}
function visibleMarks(){if(runtime)return [];const p=current();if(p.status==='empty')return [];if(state.mode==='decompte')return electricalMarks;if(p.status==='complete')return p.marks;if(p.step>2)return exampleMarks();if(p.status==='running'&&p.step===2)return exampleMarks().slice(0,Math.floor((Date.now()-p.stageStarted)/300));return [];}

// Work type controls the line style; selection controls its weight.
function workOutline(disposition){return ['demolition','retrait'].includes(disposition)?'stroke-dasharray="5 3"':'';}
let errorMinimize=null;
function cancelErrorMinimize(){if(errorMinimize){errorMinimize.animation.cancel();errorMinimize.node.remove();errorMinimize=null;}}
function minimizeError(){
 cancelErrorMinimize();
 const card=$('error-card'),source=card.getBoundingClientRect();
 const badge=$('steps').querySelector('[data-error-step]');
 const target=badge?.getClientRects().length?badge:$('progress-toggle');
 const destination=target.getBoundingClientRect(),clone=card.cloneNode(true);
 current().errorVisible=false;render();
 const focusTarget=$('steps').querySelector('[data-error-step]');
 (focusTarget?.getClientRects().length?focusTarget:$('progress-toggle'))?.focus({preventScroll:true});
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
 clone.setAttribute('aria-hidden','true');clone.inert=true;clone.classList.add('error-minimizing');
 Object.assign(clone.style,{position:'fixed',left:source.left+'px',top:source.top+'px',width:source.width+'px',height:source.height+'px',margin:'0',transform:'none',transformOrigin:'0 0'});
 $('workspace').append(clone);
 const dx=destination.left-source.left,dy=destination.top-source.top;
 const animation=clone.animate([
  {transform:'translate(0,0) scale(1)',opacity:1},
  {transform:`translate(${dx*.35}px,${dy*.2}px) scale(.72,.9)`,opacity:.95,offset:.35},
  {transform:`translate(${dx}px,${dy}px) scale(${destination.width/source.width},${destination.height/source.height})`,opacity:0}
 ],{duration:480,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
 const flight={animation,node:clone};errorMinimize=flight;
 animation.finished.catch(()=>{}).finally(()=>{clone.remove();if(errorMinimize===flight)errorMinimize=null;});
}

function drawMarks(){if(runtime)return;const g=$('drawing').querySelector('#placements'),count=state.mode==='decompte';if(g)g.innerHTML=visibleMarks().map((m,i)=>`<g ${count?`data-source-symbol="${i}"`:`data-mark="${i}"`} class="${count?'source-symbol':'symbol-placed'}" color="${count?'#303840':'#b8202c'}" transform="translate(${m.x},${m.y}) rotate(${m.angle||0})">${count?'':'<rect class="mark-hit" x="-20" y="-18" width="40" height="36" fill="transparent"/>'}${!count&&state.mark===i?`<rect class="mark-selection" x="-20" y="-18" width="40" height="36" rx="3" fill="none" stroke="#326bb5" stroke-width="3" ${workOutline(m.disposition||current().defaultDisposition)} vector-effect="non-scaling-stroke"/>`:''}<svg x="-15" y="-12" width="30" height="25" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="1.6">${(symbols.find(s=>s.id===m.id)?.shape||'').replaceAll('<text ','<text fill="currentColor" stroke="none" font-family="Arial" ')}</svg></g>`).join('');
 drawRecognition();updateElementTools();
}
function identificationStep(mode){return mode==='decompte'?2:1;}
function stageDuration(mode,step){return step===identificationStep(mode)?mode==='decompte'?(recognitionGroups.length+1)*900:(rooms.length+1)*650:2200;}
function discoveryProgress(mode,elapsed){if(mode==='implantation')return Math.min(rooms.length,Math.floor(elapsed/650));const groupsDone=Math.floor(elapsed/900);return recognitionGroups.slice(0,groupsDone).reduce((sum,g)=>sum+g.marks.length,0);}
function identifiedCount(p,mode){const total=(mode==='decompte'?electricalMarks:rooms).length;if(p.status==='empty'||p.status==='ready')return 0;return p.status==='complete'||p.step>identificationStep(mode)?total:Math.min(total,p.identified||0);}
function reviewItems(p){
 const done=identifiedCount(p,'decompte'),review=p.review??={excluded:[],names:{}};
 const uncertain=recognitionMarks.findIndex(m=>m.id==='encastre');
 const items=recognitionMarks.slice(0,done).map((m,i)=>({...m,key:`source-${i}`,name:review.names[`source-${i}`]||(i===uncertain?null:m.id)}));
 if(done>uncertain)items.push({x:170,y:373,key:'hotplates',name:review.names.hotplates||null,falsePositive:true});
 items.push(...(review.manual||[]).map(m=>({...m,name:review.names[m.key]||null})));
 return items.filter(m=>!review.excluded.includes(m.key)&&!(review.missed||[]).includes(m.key)).map(m=>({...m,disposition:review.dispositions?.[m.key]||p.defaultDisposition||'ajout'}));
}
function reviewSummary(p){const items=reviewItems(p);return `${items.filter(m=>m.name).length} éléments identifiés · ${items.filter(m=>!m.name).length} à vérifier`;}
function updateElementTools(){
 if(multiReview?.active()){multiReview.tools();return;}
 const count=state.mode==='decompte',p=current(),m=count?reviewItems(p).find(m=>m.key===state.mark):p.marks[state.mark];
 $('element-tools').hidden=!m||state.mark===null;
 if(!m)return;
 const name=count?m.name:m.id;$('element-disposition').value=m.disposition||p.defaultDisposition||'ajout';
 $('element-name').textContent=name?(symbols.find(s=>s.id===name)?.label||'Élément'):'Élément non identifié';
 $('element-status').textContent=count?(name?'Identification confirmée':'À vérifier : choisissez le bon nom ou retirez cette détection.'):'Élément proposé';
 $('rotate-left').hidden=count;$('rotate-right').hidden=count;
 $('delete-element').title=count?'Retirer la détection (Suppr)':'Supprimer l’élément (Suppr)';$('delete-element').setAttribute('aria-label',$('delete-element').title);
 $('element-shortcuts').textContent=count?'Suppr : retirer la détection du décompte':'Glisser pour déplacer · A / D : rotation · Suppr : supprimer';
 $('element-catalogue').hidden=!count;
 if(count){const key=p.id+':'+state.mark+':'+name;if($('element-catalogue').dataset.selection!==key){$('element-catalogue').dataset.selection=key;fillNameOptions(name);$('confirm-element-name').disabled=!$('element-name-choice').value;}}
}
function fillNameOptions(selected){const q=$('element-name-search').value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const found=symbols.filter(s=>(s.label+' '+s.group).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q));$('element-name-choice').innerHTML='<option value="">Choisir dans le catalogue</option>'+found.map(s=>`<option value="${s.id}">${escape(s.group)} · ${escape(s.label)}</option>`).join('');$('element-name-choice').value=found.some(s=>s.id===selected)?selected:'';}
function drawRecognition(){if(runtime){runtime.recognition?.(current(),state);return;}
 const p=current(),layer=$('drawing').querySelector('#recognition'),count=state.mode==='decompte',items=count?recognitionMarks:rooms;
 const visible=!['empty','ready'].includes(p.status)&&p.step>=identificationStep(state.mode);
 const done=identifiedCount(p,state.mode),active=p.status==='running'&&p.step===identificationStep(state.mode)&&done<items.length;
 const detections=count?reviewItems(p):[];
 const boxes=items.map((item,i)=>{
 const detection=count?detections.find(d=>d.key===`source-${i}`):null;
 let status=i<done?'identified':active&&(count?item.id===items[done].id:i===done)?'identifying':'waiting';
 if(count&&(status==='waiting'||i<done&&!detection))return '';
 if(detection&&!detection.name)status='review';
 const color=status==='review'?'#d97706':status==='identified'?'#15803d':status==='identifying'?'#326bb5':'#94a3b8';
 const title=count?(detection?.name?symbols.find(s=>s.id===detection.name)?.label:detection?'Élément non identifié':symbols.find(s=>s.id===item.id)?.label):item.name;
 const label=status==='review'?'À vérifier':status==='identified'?'Identifié':status==='identifying'?'En cours':'En attente';
 const selected=count&&state.mark===detection?.key;
 return `<g data-recognition="${status}" ${detection?`data-detection="${detection.key}" pointer-events="all" role="button" tabindex="0" aria-label="${escape(title)} : ${label}"`:''}><title>${escape(title)} : ${label}</title><rect x="${count?item.x-22:item.x}" y="${count?item.y-20:item.y}" width="${count?44:item.w}" height="${count?40:item.h}" rx="3" fill="${color}" fill-opacity="${status==='identifying'?.2:count?.12:.06}" stroke="${color}" stroke-width="${selected||status==='identifying'?3:1}" ${count?workOutline(detection?.disposition||p.defaultDisposition):''} vector-effect="non-scaling-stroke"/>${count?'':`<text x="${item.x+8}" y="${item.y+16}" fill="${color}" font-family="Arial" font-size="10" paint-order="stroke" stroke="white" stroke-width="3">${escape(item.name)} · ${label}</text>`}</g>`;
 }).join('');
 const falseItem=detections.find(d=>d.key==='hotplates');
 const falseBox=falseItem?`<g data-detection="hotplates" data-recognition="${falseItem.name?'identified':'review'}" pointer-events="all" role="button" tabindex="0" aria-label="Détection sur la cuisinière : à vérifier"><title>Détection à vérifier</title><rect x="151" y="341" width="38" height="64" rx="3" fill="${falseItem.name?'#15803d':'#d97706'}" fill-opacity=".15" stroke="${falseItem.name?'#15803d':'#d97706'}" stroke-width="${state.mark==='hotplates'?3:1}" ${workOutline(falseItem.disposition)} vector-effect="non-scaling-stroke"/></g>`:'';
 const manualBoxes=detections.filter(d=>d.manual).map(m=>{const color=m.name?'#15803d':'#d97706',label=m.name?symbols.find(s=>s.id===m.name)?.label:'Élément encadré non identifié';return `<g data-detection="${m.key}" data-manual="true" data-recognition="${m.name?'identified':'review'}" pointer-events="all" role="button" tabindex="0" aria-label="${escape(label)}"><title>${escape(label)}</title><rect x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" rx="3" fill="${color}" fill-opacity=".15" stroke="${color}" stroke-width="${state.mark===m.key?3:1}" ${workOutline(m.disposition)} vector-effect="non-scaling-stroke"/></g>`;}).join('');
 if(layer)layer.innerHTML=visible?boxes+falseBox+manualBoxes:'';
 multiReview?.decorate();
 const feedback=$('recognition-feedback');feedback.hidden=!visible||state.mark!==null||!$('catalog').hidden||p.errorVisible;
 $('recognition-label').textContent=count?'Identification des éléments':'Identification des pièces';
 $('recognition-count').textContent=`${count?reviewSummary(p):`${done} / ${items.length} pièces identifiées`} · Simulation`;
 $('review-legend').hidden=!count;
 $('recognition-current').textContent=active?(count?'Légende : '+(symbols.find(s=>s.id===items[done].id)?.label||'Élément'):items[done].name)+' · En cours':visible?(done===items.length?'Identification terminée':'Identification interrompue'):'';
}

function updateProgressDetail(){if(runtime){runtime.progress(current(),state);return;}const p=current(),count=state.mode==='decompte';$('progress-detail').textContent=p.status==='running'&&p.step===identificationStep(state.mode)?`${count?reviewSummary(p):`${identifiedCount(p,state.mode)} / ${rooms.length} pièces identifiées`} · Simulation`:p.status==='complete'?count?reviewSummary(p):`${p.marks.length} éléments proposés · À vérifier`:p.status==='running'?'Simulation en cours':'Simulation uniquement';}

function editMark(action){if(multiReview?.active()){if(action==='delete')multiReview.remove();else multiReview.rotate(action);return;}if(runtime)return runtime.edit?.(action);const p=current();if(planLocked(p))return;if(state.mode==='decompte'){const m=reviewItems(p).find(m=>m.key===state.mark);if(m&&action==='delete'){editHistory.checkpoint(p);p.review.excluded.push(m.key);state.mark=null;drawMarks();updateProgressDetail();updateSaveButton();}return;}const m=p.marks[state.mark];if(!m||state.mode!=='implantation'||p.status!=='complete')return;editHistory.checkpoint(p);if(action==='delete'){p.marks.splice(state.mark,1);state.mark=null;}else m.angle=((m.angle||0)+action+360)%360;drawMarks();updateSaveButton();$('progress-detail').textContent=`${p.marks.length} éléments illustratifs · À vérifier`;}

function dialog(title,body){closeCatalog();current().errorVisible=false;$('error-card').hidden=true;$('zoom-hint').hidden=true;$('dialog').classList.remove('takeoff-dialog');$('dialog-content').innerHTML=`<div class="dialog-inner"><div class="dialog-top"><div class="eyebrow">AtelierPlans · ${runtime?'ATELIER':'DÉMONSTRATION'}</div><button class="icon-close" data-close aria-label="Fermer">×</button></div><h2>${title}</h2>${body}</div>`;icons($('dialog'));if(!$('dialog').open)$('dialog').showModal();}

{
 const heating=document.createElement('button');heating.id='heating';heating.hidden=true;
 heating.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 21C10 14 0 10 5 3M12 21C17 14 7 10 12 3M19 21C24 14 14 10 19 3"/></svg><small>Chauffage</small>';
 $('delete').before(heating);
 heating.onclick=()=>{
  const p=current();
  dialog('Chauffage',`<p>Choisissez le chauffage à proposer pour ce plan.</p><fieldset class="heating-options"><legend>Type de chauffage</legend><label class="heating-option"><input type="radio" name="heating-choice" value="non-defini"><span><strong>Sans chauffage automatique</strong><small>Aucun chauffage proposé automatiquement.</small></span></label><label class="heating-option"><input type="radio" name="heating-choice" value="plinthes"><span><strong>Plinthes électriques avec thermostats</strong><span class="heating-glyphs"><span>${symbol('plinthe')}<small>Plinthe électrique</small></span><span>${symbol('thermostat')}<small>Thermostat</small></span></span></span></label></fieldset><p>Ce choix s’applique au prochain démarrage.</p><div class="dialog-actions"><button class="secondary" data-close>Annuler</button><button class="primary" id="heating-apply">Confirmer</button></div>`);
  $('dialog').querySelector(`[name="heating-choice"][value="${p.heating||'non-defini'}"]`).checked=true;
  $('heating-apply').onclick=()=>{p.heating=$('dialog').querySelector('[name="heating-choice"]:checked').value;p.heatingConfirmed=true;runtime?.preferencesChanged?.();$('dialog').close();render();};
 };
}
function placePlan(p){const list=state.lists[state.mode],old=current();if(old?.status==='empty')list.splice(list.indexOf(old),1,p);else list.push(p);}
function savedPicker(records=savedRecords()){
 return `<div class="saved-project saved-picker"><label for="saved-version">Mes plans sauvegardés</label><select id="saved-version" ${records.length?'':'disabled'}></select><p id="saved-version-detail"></p></div><div class="dialog-actions"><button class="secondary" id="load-version" ${records.length?'':'disabled'}>Charger le plan</button></div>`;
}
function bindSavedPicker(records,load){
 const groups=new Map();
 for(const entry of records){const key=entry.snapshot.projectId||entry.snapshot.id||entry.fileId||entry.id||entry.key;let group=groups.get(key);if(!group){group=[];groups.set(key,group);}group.push(entry);}
 const versions=$('saved-version'),byId=new Map(records.map(entry=>[entry.id||entry.key,entry]));
 versions.replaceChildren();
 for(const entries of groups.values()){
  entries.sort((a,b)=>(b.snapshot.version||1)-(a.snapshot.version||1));
  for(const [index,entry] of entries.entries())versions.add(new Option(entry.snapshot.name+' · v'+String(entry.snapshot.version||1).padStart(3,'0')+(index===0?' · Dernière version':''),entry.id||entry.key));
 }
 if(!records.length)versions.add(new Option('Aucun plan sauvegardé',''));
 const date=entry=>entry.updatedAt?new Intl.DateTimeFormat('fr-CA',{timeZone:'America/Toronto',dateStyle:'short',timeStyle:'short'}).format(entry.updatedAt):entry.date||'Date non disponible';
 const detail=()=>{const entry=byId.get(versions.value);$('saved-version-detail').textContent=entry?date(entry)+' · '+(labels[entry.snapshot.status]||'Sauvegardé'):'';};
 versions.onchange=detail;detail();
 $('load-version').onclick=()=>{const entry=byId.get(versions.value);if(entry)load(entry);};
}
function savePlan(){if(runtime)return runtime.save();
 if($('save').disabled)return;const p=current();p.projectId??=crypto.randomUUID();
 const updatedAt=Date.now(),date=new Intl.DateTimeFormat('fr-CA',{timeZone:'America/Toronto',dateStyle:'short',timeStyle:'medium'}).format(updatedAt);
 p.version=1+Math.max(versionCounters.get(p.projectId)||0,...savedRecords().filter(v=>v.snapshot.projectId===p.projectId).map(v=>v.snapshot.version||1));
 versionCounters.set(p.projectId,p.version);savedRecords().push({key:crypto.randomUUID(),date,updatedAt,snapshot:structuredClone(p)});
 render();toast(`Version v${String(p.version).padStart(3,'0')} sauvegardée.`);
}

function openUpload(){if(runtime)return runtime.openUpload();if(planLocked(current()))return;dialog('Ouvrir vos plans',`<p>${state.mode==='implantation'?'Téléversez des plans architecturaux.':'Téléversez des plans électriques.'} Le premier plan utilise l’onglet vide sélectionné. Les suivants ouvrent de nouveaux onglets.</p><button class="dropzone" id="choose-files">${icon('upload')}<strong>Choisir des fichiers ou les déposer ici</strong><small>PDF · 20 Mo maximum par fichier</small></button><p>Les fichiers restent dans votre navigateur. Le traitement est simulé; les PDF utilisent un fond illustratif.</p>${savedPicker()}<div class="saved-project"><label for="saved">Projet d’exemple</label><select id="saved"><option>Résidence des Érables</option><option>Maison du Parc</option><option>Atelier du Nord</option></select></div><div class="dialog-actions"><button class="secondary" id="open-saved">Charger le projet</button></div>`);
 bindSavedPicker(savedRecords(),entry=>{const p=structuredClone(entry.snapshot);p.id=crypto.randomUUID();p.seen=true;p.errorVisible=false;placePlan(p);$('dialog').close();select(p.id);});
 $('choose-files').onclick=()=>$('files').click();$('choose-files').ondragover=e=>{e.preventDefault();};$('choose-files').ondrop=e=>{e.preventDefault();importFiles(e.dataTransfer.files);};
 $('open-saved').onclick=()=>{const p=plan($('saved').value,'complete',6);p.marks=exampleMarks();placePlan(p);$('dialog').close();select(p.id);};
}
async function importFiles(files){if(runtime)return runtime.importFiles(files);if(planLocked(current()))return;const mode=state.mode,items=[...files];let first=null;
 for(const f of items){if(!(f.type==='application/pdf'||(!f.type&&/\.pdf$/i.test(f.name)))||f.size>20*1024*1024){toast('Format non accepté ou fichier de plus de 20 Mo : '+f.name);continue;}
 const p=plan(f.name);if(f.type.startsWith('image/')){p.image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Lecture impossible'));reader.readAsDataURL(f);}).catch(()=>null);if(!p.image){toast('Impossible de lire '+f.name);continue;}}else p.pdf=true;
 const selected=state.lists[mode].find(q=>q.id===state.selected[mode]);
 if(!first&&selected&&(selected.status==='empty'||selected.status==='error'&&selected.errorType==='plan')){state.lists[mode].splice(state.lists[mode].indexOf(selected),1,p);}else state.lists[mode].push(p);
 first??=p.id;
 }$('files').value='';if(first){$('dialog').close();state.selected[mode]=first;if(mode===state.mode)select(first);toast('Plans ajoutés. Démarrez chaque traitement depuis son onglet.');}
}
function start(){if(runtime)return runtime.start();const p=current();if(state.mode==='implantation'&&!p.heatingConfirmed){$('heating').click();return;}if($('run').disabled)return;editHistory.clear(p);const retry=p.status==='error'&&p.errorType==='service';p.status='running';p.errorVisible=false;if(!retry){p.step=0;p.identified=0;}p.stageStarted=Date.now()-(retry&&p.step===identificationStep(state.mode)?(state.mode==='decompte'?recognitionGroups.filter((g,i)=>recognitionGroups.slice(0,i+1).reduce((sum,q)=>sum+q.marks.length,0)<=p.identified).length*900:p.identified*650):0);closeCatalog();render();}
setInterval(()=>{
 if(runtime)return;
 let changed=false,progressed=false;
 for(const [mode,list] of Object.entries(state.lists))for(const p of list){
 if(p.status!=='running')continue;
 const elapsed=Date.now()-p.stageStarted;
 if(p.step===identificationStep(mode))p.identified=discoveryProgress(mode,elapsed);
 if(elapsed>=stageDuration(mode,p.step)){p.step++;p.stageStarted=Date.now();if(p.step>=6){p.status='complete';p.seen=mode===state.mode&&p.id===state.selected[mode];p.marks=mode==='decompte'?structuredClone(electricalMarks):exampleMarks();}if(mode===state.mode)changed=true;}
 if(mode===state.mode&&p.id===current().id)progressed=true;
 }
 if(changed)render();else if(progressed){drawMarks();drawRecognition();updateProgressDetail();}
},200);

function catalogButton(open){const b=$('catalog-toggle');b.setAttribute('aria-expanded',String(open));b.title=open?'Fermer le catalogue de symboles':'Ouvrir le catalogue de symboles';b.setAttribute('aria-label',b.title);b.querySelector('[data-icon]').dataset.icon=open?'book':'bookClosed';icons(b);}
function closeCatalog(){multiReview?.clear();runtime?.closeCatalog?.();setFraming(false);state.mark=null;$('element-tools').hidden=true;$('catalog').hidden=true;catalogButton(false);state.symbol=null;$('viewport').classList.remove('placing');}
function showCatalog(){if($('catalog-toggle').disabled)return;state.mark=null;$('catalog').hidden=false;drawMarks();catalogButton(true);renderCatalog();$('search').focus();}
function renderCatalog(){if(runtime)return runtime.catalog?.();const q=$('search').value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const found=symbols.filter(s=>(s.label+' '+s.group).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q));
 $('catalog-items').innerHTML=[...new Set(found.map(s=>s.group))].map(group=>`<section class="catalog-group"><h3>${group}</h3><div class="symbol-grid">${found.filter(s=>s.group===group).map(s=>`<button class="symbol-card ${s.id===state.symbol?'selected':''}" data-symbol="${s.id}" aria-pressed="${s.id===state.symbol}">${symbol(s.id)}<span>${s.label}</span></button>`).join('')}</div></section>`).join('')||'<p class="catalog-help">Aucun symbole trouvé. Essayez « prise » ou « éclairage ».</p>';
 $('catalog-count').textContent=state.symbol?`${symbols.find(s=>s.id===state.symbol).label} sélectionné · Échap pour annuler`:`${found.length} symboles · Familles du catalogue AtelierPlans`;
}
function scenarios(){dialog('Explorer les états',`<p>Appliquez un état au plan sélectionné pour présenter le parcours.</p><div class="scenario-grid">${[['empty','Plan vide','Avant le téléversement'],['ready','Plan prêt','Triangle vert'],['running','En cours','Progression sur six étapes'],['complete','Terminé','Téléchargement disponible'],['service','Service interrompu','Flèche bleue pour réessayer'],['plan','Plan illisible','Téléverser un autre plan'],['multipage','PDF de plusieurs plans','Pages 4, 6 et 10'],...(state.mode==='decompte'?[['missed','Élément manqué','Encadrer la prise DDFT oubliée dans la salle de bain']]:[])].map(([s,t,d])=>`<button data-scenario="${s}">${t}<small>${d}</small></button>`).join('')}</div><div class="dialog-actions"><button class="secondary" id="parallel">Montrer les plans parallèles</button></div>`);
 $('parallel').onclick=()=>{const m=state.mode;const a=plan('Plan 1 · RDC','complete',6),b=plan('Plan 2 · Étage','running',2),c=plan('Plan 3 · Annexe','error',2),d=plan('Nouveau plan','empty');a.marks=exampleMarks();state.lists[m].push(a,b,c,d);$('dialog').close();select(b.id);};
}
function downloadPlan(){if(runtime)return runtime.downloadPlan();const p=current();if(p.status!=='complete')return;const svg=$('drawing').querySelector('svg').cloneNode(true);svg.querySelectorAll('.mark-selection,.mark-hit,[data-frame-hit]').forEach(el=>el.remove());svg.setAttribute('xmlns','http://www.w3.org/2000/svg');const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');const a=document.createElement('a'),url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));a.href=url;a.download=`AtelierPlans-plan-demonstration__v${stamp}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('Plan illustratif téléchargé au format SVG.');}
function takeoffLines(){if(runtime)return runtime.takeoffLines();
 const p=current();const marks=allPageStates(p).flatMap(page=>state.mode==='decompte'?reviewItems({...p,...page}).filter(m=>m.name).map(m=>({id:m.name,disposition:m.disposition})):page.marks.map(m=>({...m,disposition:'ajout'})));
 return symbols.map(s=>({...s,quantity:marks.filter(m=>m.id===s.id).length,purchaseQuantity:marks.filter(m=>m.id===s.id&&m.disposition==='ajout').length})).filter(s=>s.quantity);
}

async function download(onReturn){if(runtime&&!await runtime.prepareDownload(exportSettings))return;
 if(current().status!=='complete')return;
 const lines=takeoffLines(),count=state.mode==='decompte',pending=!runtime&&count?allPageStates(current()).reduce((n,page)=>n+reviewItems({...current(),...page}).filter(m=>!m.name).length,0):0;
 const value=n=>n===null||n===undefined?'':n;
 dialog('Télécharger le takeoff',`<p><strong>${count?'Décompte':'Implantation'} / ${escape(current().name)}</strong></p><p>Fournisseur, charte, taux horaire, temps de pose et taxes sont réutilisés entre les plans de cette session.</p><div class="takeoff-columns"><div><fieldset><legend>Source des prix</legend><label class="export-field" for="price-source">Obtenir les prix depuis<select id="price-source"><option value="">Choisir une source</option><option value="supplier">Un fournisseur</option><option value="excel">Une charte Excel</option></select></label><label class="export-field" id="supplier-field" for="price-supplier" hidden>Fournisseur<select id="price-supplier"><option value="lumen">Lumen</option></select></label><div id="chart-field" hidden><label class="export-field" for="price-chart">Charte de prix Excel<input id="price-chart" type="file" accept=".xlsx,.xls"></label><p id="price-chart-name"></p></div><p>Calculez le total maintenant, ou laissez le calcul se faire à la génération du takeoff.</p><p class="demo-price-notice">Démonstration : prix fictifs. L’appel fournisseur et la lecture de la charte Excel sont simulés.</p></fieldset><fieldset><legend>Main-d’œuvre</legend><label class="export-field" for="export-hourly">Taux horaire (CAD / h)<input id="export-hourly" data-export="hourly" type="number" min="0" max="100000" step="any" value="${value(exportSettings.hourly)}" placeholder="À renseigner"></label></fieldset><fieldset><legend>Temps de travail par élément</legend><div class="takeoff-table"><table><thead><tr><th>Élément</th><th>Qté</th><th>Minutes / élément</th></tr></thead><tbody>${lines.map(s=>`<tr><td>${escape(s.label)}</td><td>${s.quantity}<small class="purchase-quantity">${s.purchaseQuantity} à acheter</small></td><td><input data-minutes="${s.id}" aria-label="Minutes de pose : ${escape(s.label)}" type="number" min="0" max="100000" step="any" value="${value(exportSettings.minutes[s.id])}" placeholder="À renseigner"></td></tr>`).join('')||'<tr><td colspan="3">Aucun élément identifié.</td></tr>'}</tbody></table></div><p>Tous les plans du PDF sont inclus. Seuls les ajouts sont comptés dans les achats de matériaux. Les temps sont conservés par type d’élément, y compris lors du passage entre décompte et implantation.</p></fieldset><fieldset><legend>Taxes</legend><div class="tax-fields"><label class="export-field" for="export-tps">TPS (%)<input id="export-tps" data-export="tps" type="number" min="0" max="100" step="any" value="${value(exportSettings.tps)}" placeholder="À renseigner"></label><label class="export-field" for="export-tvq">TVQ (%)<input id="export-tvq" data-export="tvq" type="number" min="0" max="100" step="any" value="${value(exportSettings.tvq)}" placeholder="À renseigner"></label></div><p>Chaque taxe est calculée sur le montant hors taxes.</p></fieldset></div><aside class="takeoff-preview"><h3>Aperçu du chiffrage</h3><dl><div><dt>Temps de pose renseigné</dt><dd id="preview-hours"></dd></div><div><dt>Main-d’œuvre connue</dt><dd id="preview-labor"></dd></div><div><dt>Matériaux</dt><dd id="preview-materials">Non renseignés</dd></div><div><dt>TPS sur le montant connu</dt><dd id="preview-tps"></dd></div><div><dt>TVQ sur le montant connu</dt><dd id="preview-tvq"></dd></div><div class="preview-total"><dt>Total provisoire</dt><dd id="preview-total"></dd></div></dl><p id="preview-scope">Total des coûts renseignés seulement.</p><button class="secondary" id="calculate-total">Calculer le total</button><p id="price-status" role="status"></p><p id="export-missing" role="status"></p>${pending?`<p>${pending} détection(s) à vérifier, exclue(s) de cet aperçu.</p>`:''}</aside></div><p id="export-validation" role="alert"></p><p class="export-session-note">Paramètres conservés pendant cette démonstration, jusqu’au rechargement de la page. L’export Excel est simulé.</p><div class="dialog-actions"><button class="secondary" id="export-return">${typeof onReturn==='function'?'Retour':'Fermer'}</button><button class="secondary" id="export-plan">Télécharger le plan (SVG)</button><button class="primary" id="export-takeoff">Télécharger le takeoff (Excel)</button></div>`);
 $('dialog').classList.add('takeoff-dialog');
 const fields=[...$('dialog').querySelectorAll('input[type=number]')];
 let material=null,quoteSource=null,busy=false;
 const statusNode=$('price-status');
 const sourceKey=()=>JSON.stringify([exportSettings.priceSource,exportSettings.supplier,exportSettings.chartName]);
 const money=n=>new Intl.NumberFormat('fr-CA',{style:'currency',currency:'CAD'}).format(n);
 const round=n=>Math.round((n+Number.EPSILON)*100)/100;
 function preview(){
 const valid=fields.every(input=>input.validity.valid);
 $('export-validation').textContent=valid?'':'Vérifiez les valeurs : elles doivent être positives ou nulles, avec des taxes entre 0 et 100 %.';
 $('export-takeoff').disabled=!valid||busy;$('calculate-total').disabled=!valid||busy;
 const known=lines.filter(l=>exportSettings.minutes[l.id]!==undefined&&exportSettings.minutes[l.id]!==null);
 const hours=known.reduce((sum,l)=>sum+l.quantity*exportSettings.minutes[l.id]/60,0);
 const labor=exportSettings.hourly===null?null:round(hours*exportSettings.hourly);
 const base=(labor||0)+(material||0),hasCost=labor!==null||material!==null;
 const tps=!hasCost||exportSettings.tps===null?null:round(base*exportSettings.tps/100),tvq=!hasCost||exportSettings.tvq===null?null:round(base*exportSettings.tvq/100);
 $('preview-materials').textContent=material===null?'À calculer':money(material);
 $('preview-scope').textContent=material===null?'Main-d’œuvre et taxes renseignées uniquement. Matériaux à calculer.':'Matériaux aux prix fictifs, main-d’œuvre et taxes renseignées. Démonstration uniquement.';
 $('preview-hours').textContent=known.length?new Intl.NumberFormat('fr-CA',{maximumFractionDigits:2}).format(hours)+' h':'À renseigner';
 $('preview-labor').textContent=labor===null?'À renseigner':money(labor);
 $('preview-tps').textContent=tps===null?'À renseigner':money(tps);$('preview-tvq').textContent=tvq===null?'À renseigner':money(tvq);
 $('preview-total').textContent=money(base+(tps||0)+(tvq||0));
 const missing=[];if(material===null)missing.push('prix des matériaux');if(exportSettings.hourly===null)missing.push('taux horaire');if(known.length<lines.length)missing.push(`${lines.length-known.length} temps de pose`);if(exportSettings.tps===null||exportSettings.tvq===null)missing.push('taxes');$('export-missing').textContent=missing.length?'À compléter : '+missing.join(', ')+'.':'Paramètres renseignés · Prix fictifs de démonstration.';
 }
 fields.forEach(input=>input.oninput=()=>{if(input.validity.valid){const n=input.value===''?null:input.valueAsNumber;if(input.dataset.minutes)exportSettings.minutes[input.dataset.minutes]=n;else exportSettings[input.dataset.export]=n;}preview();});
 function syncSource(){
 $('price-source').value=exportSettings.priceSource;$('price-supplier').value=exportSettings.supplier;
 $('supplier-field').hidden=exportSettings.priceSource!=='supplier';$('chart-field').hidden=exportSettings.priceSource!=='excel';
 $('price-chart-name').textContent=exportSettings.chartName?'Charte sélectionnée : '+exportSettings.chartName:'Aucune charte sélectionnée.';
 material=null;quoteSource=null;statusNode.textContent='Le calcul des prix sera effectué à votre demande ou à la génération.';preview();
 }
 $('price-source').onchange=e=>{exportSettings.priceSource=e.target.value;syncSource();};
 $('price-supplier').onchange=e=>{exportSettings.supplier=e.target.value;syncSource();};
 $('price-chart').onchange=e=>{const file=e.target.files[0];if(!file)return;if(!/\.xlsx?$/i.test(file.name)||file.size>20*1024*1024){e.target.value='';statusNode.textContent='Choisissez une charte XLSX ou XLS de 20 Mo maximum.';return;}exportSettings.chartName=file.name;syncSource();};
 async function calculate(){
 if(busy||!fields.every(input=>input.reportValidity()))return false;
 if(!exportSettings.priceSource){statusNode.textContent='Choisissez un fournisseur ou une charte Excel.';$('price-source').focus();return false;}
 if(exportSettings.priceSource==='excel'&&!exportSettings.chartName){statusNode.textContent='Sélectionnez votre charte Excel.';$('price-chart').focus();return false;}
 const key=sourceKey();busy=true;statusNode.textContent=exportSettings.priceSource==='supplier'?'Consultation du fournisseur · Simulation…':'Lecture de la charte Excel · Simulation…';
 const inputs=[...$('dialog').querySelectorAll('input,select')];inputs.forEach(input=>input.disabled=true);preview();
 await new Promise(resolve=>setTimeout(resolve,650));
 if(!statusNode.isConnected||!$('dialog').open)return false;
 // Explicit demo fixtures, never presented as prices supplied by Lumen or the uploaded file.
 const demoPrices={prise:12,ddft:25,comptoir:18,interrupteur:9,trois:15,thermostat:55,plinthe:125,plafonnier:80,encastre:35,applique:65,fumee:45,telecom:20};
 material=round(lines.reduce((sum,l)=>sum+l.purchaseQuantity*demoPrices[l.id],0));quoteSource=key;busy=false;inputs.forEach(input=>input.disabled=false);
 statusNode.textContent='Calcul terminé avec des prix fictifs de démonstration.';preview();return true;
 }
 $('calculate-total').onclick=calculate;
 $('export-plan').onclick=downloadPlan;
 $('export-return').onclick=()=>{if(typeof onReturn==='function')onReturn();else $('dialog').close();};
 $('export-takeoff').onclick=async()=>{if(!fields.every(input=>input.reportValidity()))return;if(quoteSource!==sourceKey()&&!await calculate())return;if(!statusNode.isConnected||!$('dialog').open)return;statusNode.textContent='Total calculé. Génération du takeoff Excel simulée.';toast('Total calculé et paramètres conservés. Export Excel simulé.');};
 syncSource();

 preview();
 runtime?.bindDownload(exportSettings,lines);
}

document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{state.mode=b.dataset.mode;select(state.selected[state.mode]);});
document.addEventListener('click',e=>{
 const closer=e.target.closest('[data-close-plan]');if(closer){if(planLocked(state.lists[state.mode].find(p=>p.id===closer.dataset.closePlan)))return;select(closer.dataset.closePlan);requestRemoval(false);return;}
 const tab=e.target.closest('[data-plan]');if(tab){$('dialog').close();select(tab.dataset.plan);}
 if(e.target.closest('[data-close]'))$('dialog').close();
 const card=e.target.closest('[data-symbol]');if(card){$('catalog').hidden=true;catalogButton(false);state.symbol=card.dataset.symbol;state.pan=false;$('pan').setAttribute('aria-pressed','false');$('viewport').classList.remove('panning');$('viewport').classList.add('placing');renderCatalog();}
 const scene=e.target.closest('[data-scenario]');if(scene){const p=current(),s=scene.dataset.scenario;editHistory.clear(p);p.status=['service','plan'].includes(s)?'error':['missed','multipage'].includes(s)?'complete':s;p.step=p.status==='complete'?6:p.status==='error'?2:0;p.errorType=s==='plan'?'plan':'service';p.errorVisible=p.status==='error';p.seen=false;p.stageStarted=Date.now();p.identified=0;p.review=initialReview();p.marks=p.status==='complete'?exampleMarks():[];if(s==='multipage'){enablePages(p);p.name='Dossier PDF · Plans électriques';}if(s==='empty'){delete p.pages;delete p.pageStates;delete p.page;delete p.defaultDisposition;p.image=null;p.pdf=false;p.name='Nouveau plan';}$('dialog').close();closeCatalog();render();}
});
 $('tabs').onkeydown=e=>{const tabs=[...$('tabs').querySelectorAll('[role=tab]')],i=tabs.indexOf(document.activeElement);if(i<0)return;let next;if(e.key==='ArrowRight')next=(i+1)%tabs.length;if(e.key==='ArrowLeft')next=(i-1+tabs.length)%tabs.length;if(e.key==='Home')next=0;if(e.key==='End')next=tabs.length-1;if(next!==undefined){e.preventDefault();const id=tabs[next].dataset.plan;select(id);document.querySelector(`[data-plan="${id}"]`).focus();}};
 $('add-tab').onclick=()=>{const p=plan('Nouveau plan','empty');state.lists[state.mode].push(p);select(p.id);openUpload();};
 for(const id of ['upload','empty-upload'])$(id).onclick=openUpload;
 $('files').onchange=e=>importFiles(e.target.files);
 $('load-example').onclick=()=>{const p=current();p.name='Résidence des Érables · RDC';p.status='ready';render();};
 $('save').onclick=savePlan;
 $('run').onclick=start;$('download').onclick=download;$('scenarios').onclick=scenarios;
 function savedEntry(p){return savedRecords().find(v=>v.snapshot.projectId===p.projectId&&v.snapshot.version===p.version);}
 function isPlanSaved(p){if(runtime)return runtime.isSaved(p);const entry=savedEntry(p);return !!entry&&contentKey(entry.snapshot)===contentKey(p);}
 function updateSaveButton(){
 const p=current(),b=$('save'),saved=isPlanSaved(p),count=state.mode==='decompte';b.hidden=false;b.disabled=['empty','running'].includes(p.status)||saved;
 b.querySelector('small').textContent=saved?'Sauvegardé':'Sauvegarder';
 b.title=p.status==='empty'?'Chargez un plan avant de sauvegarder':p.status==='running'?'Sauvegarde disponible après le traitement':saved?`Plan sauvegardé · v${String(p.version).padStart(3,'0')}`:'Sauvegarder une nouvelle version';
 b.setAttribute('aria-label',b.title);
 }
 function contentKey(p){return JSON.stringify([p.name,p.status,p.step,p.pdf,p.image,p.identified||0,allPageStates(p).map(({number,marks,review,defaultDisposition})=>({number,marks,review,defaultDisposition}))]);}

 async function removePlan(p,permanent){if(runtime&&!await runtime.remove(p,permanent))return;if(planLocked(p))return;
 const list=state.lists[state.mode];
 if(permanent){const entry=savedEntry(p);if(entry){const records=savedRecords();records.splice(records.indexOf(entry),1);};}
 const removed=list.filter(q=>q.id===p.id);
 for(const q of removed)list.splice(list.indexOf(q),1);
 if(!list.length)list.push(plan('Nouveau plan','empty'));
 $('dialog').close();select(list[0].id);
 }
 function requestRemoval(permanent){
 const p=current();if(planLocked(p))return;
 const isSaved=isPlanSaved(p);
 if(!permanent&&(p.status==='empty'||isSaved)){removePlan(p,false);return;}
 const canSave=!permanent&&!['empty','running'].includes(p.status);
 const canDownload=p.status==='complete';
 dialog(permanent?'Supprimer le plan de la session ?':'Fermer ce plan sans sauvegarder ?',`<p>${escape(p.name)}</p><p>${permanent?'Seule cette version sera supprimée de la session. Les autres versions et onglets seront conservés.':'Les changements non sauvegardés seront perdus. Les versions déjà sauvegardées resteront disponibles.'}</p>${canSave||canDownload?`<div class="dialog-actions preserve-actions">${canSave?'<button class="secondary" id="save-before-delete">Sauvegarder</button>':''}${canDownload?'<button class="secondary" id="download-before-delete">Télécharger</button>':''}</div><p id="preserve-feedback" role="status"></p>`:''}${permanent?'<label class="delete-consent"><input type="checkbox" id="delete-consent"> Je confirme la suppression de ce plan de la session.</label>':''}<div class="dialog-actions"><button class="secondary" data-close>Annuler</button><button class="primary" id="confirm-delete" ${permanent?'disabled':''}>${permanent?'Supprimer':'Fermer sans sauvegarder'}</button></div>`);
 let saved=false,downloaded=false;
 const feedback=()=>{$('preserve-feedback').textContent=[saved?(state.mode==='decompte'?'Décompte sauvegardé, corrections incluses.':`Version v${String(p.version).padStart(3,'0')} sauvegardée.`):'',downloaded?'Téléchargement SVG lancé.':''].filter(Boolean).join(' ');};
 if(canSave)$('save-before-delete').onclick=()=>{savePlan();saved=true;$('save-before-delete').disabled=true;$('save-before-delete').textContent='Sauvegardé';$('confirm-delete').textContent='Fermer';feedback();};
 if(canDownload)$('download-before-delete').onclick=()=>download(()=>requestRemoval(permanent));
 if(permanent)$('delete-consent').onchange=e=>{$('confirm-delete').disabled=!e.target.checked;};
 $('confirm-delete').onclick=()=>{if(permanent&&!$('delete-consent').checked)return;removePlan(p,permanent);};
 }
 $('delete').onclick=()=>requestRemoval(true);

 $('catalog-toggle').onclick=()=>{$('catalog').hidden?showCatalog():closeCatalog();};$('close-catalog').onclick=closeCatalog;$('search').oninput=renderCatalog;
 $('close-error').onclick=minimizeError;$('steps').onclick=e=>{if(e.target.closest('[data-error-step]')){cancelErrorMinimize();current().errorVisible=true;render();$('close-error').focus();}};
 $('report').onclick=()=>toast('Rapport simulé. Aucun message n’a été envoyé à la maintenance.');
 for(const [id,angle] of [['plan-rotate-left',-90],['plan-rotate-right',90]])$(id).onclick=()=>{const p=current();animateView(()=>{p.viewRotation=((p.viewRotation||0)+angle+360)%360;});};
 $('zoom-in').onclick=()=>{animateView(()=>{current().zoom=Math.min(8,current().zoom+.15);});};$('zoom-out').onclick=()=>{animateView(()=>{current().zoom=Math.max(.4,current().zoom-.15);});};$('zoom-reset').onclick=()=>{animateView(()=>Object.assign(current(),{zoom:1,x:0,y:0}));};
 $('pan').onclick=()=>{setFraming(false);state.pan=!state.pan;state.symbol=null;$('pan').setAttribute('aria-pressed',String(state.pan));$('viewport').classList.toggle('panning',state.pan);$('viewport').classList.remove('placing');renderCatalog();};
 function setFraming(enabled){state.framing=enabled;$('frame-element').setAttribute('aria-pressed',String(enabled));$('viewport').classList.toggle('framing',enabled);$('frame-help').hidden=!enabled;drag=null;$('drawing').querySelector('#frame-preview')?.replaceChildren();if(enabled){state.pan=false;state.mark=null;state.symbol=null;$('pan').setAttribute('aria-pressed','false');$('viewport').classList.remove('panning','placing');drawMarks();}}
 $('frame-element').onclick=()=>{if($('frame-element').disabled)return;setFraming(!state.framing);};
 let movedElement=false;
 const planPoint=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform($('drawing').querySelector('svg').getScreenCTM().inverse());
 const frameAt=e=>{const svg=$('drawing').querySelector('svg'),matrix=svg.getScreenCTM(),pt=planPoint(e),w=44/Math.hypot(matrix.a,matrix.b),h=44/Math.hypot(matrix.c,matrix.d);return {x:Math.max(0,Math.min(1000-w,pt.x-w/2)),y:Math.max(0,Math.min(620-h,pt.y-h/2)),w,h};};
 function previewFrame(e){const r=frameAt(e),layer=$('drawing').querySelector('#frame-preview');if(layer)layer.innerHTML=`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#d97706" fill-opacity=".12" stroke="#d97706" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-dasharray="4 2"/>`;}
 $('drawing').onpointerdown=e=>{
 if(e.button!==0)return;movedElement=false;
 const target=multiReview?.hitGroup(e)||e.target.closest('[data-mark]');
 if(state.framing)return;
 else if(state.pan){drag={id:current().id,x:e.clientX,y:e.clientY,px:current().x,py:current().y};}
 else if(target&&state.mode==='implantation'&&current().status==='complete'){
 const index=Number(target.dataset.mark);state.symbol=null;const m=current().marks[index],pt=planPoint(e);drag={id:current().id,mark:index,dx:m.x-pt.x,dy:m.y-pt.y};if(!multiReview){state.mark=index;drawMarks();}
 }else{drag={id:current().id,x:e.clientX,y:e.clientY,px:current().x,py:current().y};}
 if(drag.mark===undefined)$('drawing').classList.add('dragging-plan');
 if(drag.mark!==undefined){if(!multiReview)$('drawing').setPointerCapture(e.pointerId);e.preventDefault();}
 };
 $('drawing').onpointermove=e=>{if(state.framing){previewFrame(e);return;}if(!drag||drag.id!==current().id||(planLocked(current())&&drag.mark!==undefined))return;if(drag.mark!==undefined){const pt=planPoint(e),m=current().marks[drag.mark];const x=Math.max(20,Math.min(980,pt.x+drag.dx)),y=Math.max(18,Math.min(602,pt.y+drag.dy));if(Math.abs(m.x-x)+Math.abs(m.y-y)<.1)return;if(!drag.recorded){$('drawing').setPointerCapture(e.pointerId);if(multiReview&&!multiReview.keys.has(drag.mark))multiReview.pick(drag.mark);editHistory.checkpoint(current());drag.recorded=true;}const dx=x-m.x,dy=y-m.y;for(const index of multiReview?.keys||[drag.mark]){const item=current().marks[index];item.x+=dx;item.y+=dy;}movedElement=true;drawMarks();updateSaveButton();}else{if(!movedElement&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;movedElement=true;$('drawing').setPointerCapture(e.pointerId);current().x=drag.px+e.clientX-drag.x;current().y=drag.py+e.clientY-drag.y;schedulePanTransform();}};
 function stopDraggingPlan(){drag=null;$('drawing').classList.remove('dragging-plan');}
 $('drawing').onpointerup=stopDraggingPlan;$('drawing').onpointercancel=stopDraggingPlan;document.addEventListener('pointerup',stopDraggingPlan);window.addEventListener('blur',stopDraggingPlan);$('drawing').onpointerleave=()=>{$('drawing').querySelector('#frame-preview')?.replaceChildren();};
 $('drawing').onclick=e=>{if(planLocked(current()))return;
 if(movedElement){movedElement=false;return;}if(state.framing){const pt=planPoint(e);if(pt.x<0||pt.x>1000||pt.y<0||pt.y>620)return;const r=frameAt(e);editHistory.checkpoint(current());const key='manual-'+crypto.randomUUID();(current().review.manual??=[]).push({...r,key,manual:true});setFraming(false);state.mark=key;$('element-name-search').value='';drawMarks();updateProgressDetail();updateSaveButton();($('catalog-choice-trigger')||$('element-name-search')).focus();return;}if(state.mode==='decompte'&&!state.pan){state.mark=e.target.closest('[data-detection]')?.dataset.detection||null;$('element-name-search').value='';drawMarks();return;}if(state.pan||current().status!=='complete'||state.mode!=='implantation')return;
 const target=e.target.closest('[data-mark]');if(target){state.mark=Number(target.dataset.mark);state.symbol=null;drawMarks();return;}
 if(!state.symbol){state.mark=null;drawMarks();return;}
 const pt=planPoint(e);if(pt.x<0||pt.x>1000||pt.y<0||pt.y>620)return;editHistory.checkpoint(current());current().marks.push({id:state.symbol,x:pt.x,y:pt.y,angle:0});state.mark=current().marks.length-1;drawMarks();updateSaveButton();$('progress-detail').textContent=`${current().marks.length} éléments illustratifs · À vérifier`;
 };
 $('pdf-page-select').onchange=e=>switchPage(Number(e.target.value));$('pdf-prev').onclick=()=>{const p=current();switchPage(p.pages[p.pages.indexOf(p.page)-1]);};$('pdf-next').onclick=()=>{const p=current();switchPage(p.pages[p.pages.indexOf(p.page)+1]);};
 $('element-disposition').onchange=e=>{const p=current(),value=e.target.value;if(planLocked(p)||!['ajout','demolition','conserver','retrait'].includes(value))return;if(state.mode==='decompte'){if(!reviewItems(p).some(m=>m.key===state.mark))return;if((p.review.dispositions?.[state.mark]||p.defaultDisposition||'ajout')===value)return;editHistory.checkpoint(p);(p.review.dispositions??={})[state.mark]=value;}else{const m=p.marks[state.mark];if(!m||(m.disposition||p.defaultDisposition||'ajout')===value)return;editHistory.checkpoint(p);m.disposition=value;}updateSaveButton();};
 $('element-name-search').oninput=()=>{fillNameOptions(null);$('confirm-element-name').disabled=true;};$('element-name-choice').onchange=()=>{$('confirm-element-name').disabled=!$('element-name-choice').value;};$('confirm-element-name').onclick=()=>{if(planLocked(current()))return;const name=$('element-name-choice').value;if(state.mode!=='decompte'||!symbols.some(s=>s.id===name)||!reviewItems(current()).some(m=>m.key===state.mark))return;if(reviewItems(current()).find(m=>m.key===state.mark)?.name===name)return;editHistory.checkpoint(current());current().review.names[state.mark]=name;drawMarks();updateProgressDetail();updateSaveButton();};
 $('drawing').onkeydown=e=>{if(planLocked(current()))return;if(['Enter',' '].includes(e.key)&&e.target.closest('[data-detection]')){e.preventDefault();state.mark=e.target.closest('[data-detection]').dataset.detection;$('element-name-search').value='';drawMarks();($('catalog-choice-trigger')||$('element-name-search')).focus();}};
 $('rotate-left').onclick=()=>editMark(-15);$('rotate-right').onclick=()=>editMark(15);$('delete-element').onclick=()=>editMark('delete');
 function fullscreenButton(){const active=document.fullscreenElement===$('workspace'),b=$('fullscreen');b.disabled=false;b.title=active?'Quitter le plein écran':'Afficher le plan en plein écran';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(active));b.querySelector('[data-icon]').dataset.icon=active?'collapse':'expand';icons(b);}
 document.addEventListener('fullscreenchange',fullscreenButton);
 fullscreenButton();
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('workspace').requestFullscreen();}catch{toast('Le plein écran n’est pas disponible dans ce navigateur.');}};
 document.onkeydown=e=>{if(e.key==='Escape'&&state.framing){setFraming(false);return;}if($('dialog').open||e.target.closest('input,textarea,select,[contenteditable=true]'))return;if((e.ctrlKey||e.metaKey)&&!e.altKey&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();if(planLocked(current())||drag)return;const redo=e.key.toLowerCase()==='y'||e.shiftKey;restoreEdit(redo);return;}if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&state.mark!==null){const key=e.key.toLowerCase();if(['a','d','delete'].includes(key)){e.preventDefault();editMark(key==='a'?-15:key==='d'?15:'delete');return;}}if(e.key==='Escape'){closeCatalog();state.pan=false;$('pan').setAttribute('aria-pressed','false');$('viewport').classList.remove('panning');}};
 $('dialog').addEventListener('click',e=>{if(e.target===$('dialog')&&!$('app').hidden)$('dialog').close();});
 $('logout').onclick=()=>{if(runtime)return runtime.logout();dialog('Quitter la démonstration ?',`<p>Vos onglets resteront disponibles tant que cette page reste ouverte.</p><div class="dialog-actions"><button class="secondary" data-close>Continuer</button><button class="primary" id="confirm-logout">Quitter</button></div>`);$('confirm-logout').onclick=()=>{$('dialog').close();$('app').hidden=true;dialog('À bientôt.',`<p>Vous avez quitté la démonstration.</p><button class="primary" id="resume">Revenir à l’atelier</button>`);$('dialog').querySelector('[data-close]').hidden=true;$('dialog').oncancel=e=>e.preventDefault();$('resume').onclick=()=>{$('app').hidden=false;$('dialog').oncancel=null;$('dialog').close();};};};
 render();

// Wheel events do not reliably identify hardware: describe the received gesture.
let zoomHintTimer,zoomQualityTimer,zoomFrame=null,zoomDelta=0,zoomPointer;
$('viewport').addEventListener('wheel',e=>{
 if(e.target.closest('#shortcuts-help, .view-controls, #element-tools, .pending-need-card, #catalog, #error-card, #recognition-feedback, button, input, select'))return;
 if(drag?.box){e.preventDefault();return;}
 if(current().status==='empty')return;
 if(!e.deltaY)return;
 e.preventDefault();
 const pinch=e.ctrlKey;
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?$('viewport').clientHeight:1);
 zoomDelta+=Math.max(-120,Math.min(120,delta))*(pinch?.01:.002);
 zoomPointer={x:e.clientX,y:e.clientY};
 $('drawing').classList.add('zooming-plan');
 clearTimeout(zoomQualityTimer);
 if(zoomFrame===null)zoomFrame=requestAnimationFrame(()=>{
  zoomFrame=null;const p=current(),bounds=$('drawing').getBoundingClientRect(),previousZoom=p.zoom;
  p.zoom=Math.max(.4,Math.min(8,previousZoom*Math.exp(-zoomDelta)));zoomDelta=0;
  const ratio=p.zoom/previousZoom;
  p.x+=(zoomPointer.x-(bounds.left+bounds.width/2))*(1-ratio);
  p.y+=(zoomPointer.y-(bounds.top+bounds.height/2))*(1-ratio);
  transform();
  // Release the temporary composited surface once the gesture settles, independently of help text.
  zoomQualityTimer=setTimeout(()=>{$('drawing').classList.remove('zooming-plan');},120);
 });
 const hint=$('zoom-hint');
 const hintText=pinch?'Pincez ou écartez deux doigts pour zoomer · Ctrl + molette fonctionne aussi':'Utilisez la molette pour zoomer · Au pavé tactile, pincez ou écartez deux doigts';
 if(hint.textContent!==hintText)hint.textContent=hintText;
 if(hint.hidden)hint.hidden=false;
 clearTimeout(zoomHintTimer);
 zoomHintTimer=setTimeout(()=>{hint.hidden=true;},3200);
},{passive:false});

// Keep contextual notices in one flow, newest notice at the bottom.
const noticeStack=document.createElement('div');noticeStack.className='notice-stack';$('viewport').append(noticeStack);
for(const id of ['plan-lock-notice','frame-help','zoom-hint','toast'])noticeStack.append($(id));
for(const id of ['plan-lock-notice','frame-help','zoom-hint']){
 const node=$(id);new MutationObserver(()=>{if(!node.hidden)noticeStack.append(node);}).observe(node,{attributes:true,attributeFilter:['hidden']});
}
const progressToggle=document.createElement('button');progressToggle.id='progress-toggle';progressToggle.type='button';progressToggle.setAttribute('aria-controls','progress-area');$('progress-area').before(progressToggle);
function updateProgressToggle(){const collapsed=$('workspace').classList.contains('steps-collapsed');progressToggle.innerHTML=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${collapsed?'M6 15l6-6 6 6':'M6 9l6 6 6-6'}"/></svg>`;progressToggle.title=collapsed?'Afficher les étapes':'Masquer les étapes';progressToggle.setAttribute('aria-label',progressToggle.title);progressToggle.setAttribute('aria-expanded',String(!collapsed));updateCollapsedError();}
progressToggle.onclick=()=>{$('workspace').classList.toggle('steps-collapsed');updateProgressToggle();};updateProgressToggle();

function restoreEdit(redo=false){if(runtime)return runtime.undo?.(redo);if(planLocked(current())||drag)return;if(editHistory.restore(current(),redo)){closeCatalog();drawMarks();updateProgressDetail();updateSaveButton();toast(redo?'Modification rétablie.':'Modification annulée.');}}
$('history-undo').onclick=()=>restoreEdit();$('history-redo').onclick=()=>restoreEdit(true);
function showShortcuts(open){$('shortcuts-help').hidden=!open;$('shortcuts-toggle').setAttribute('aria-expanded',String(open));}
$('shortcuts-toggle').onclick=()=>showShortcuts($('shortcuts-help').hidden);$('shortcuts-close').onclick=()=>showShortcuts(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')showShortcuts(false);});

function updateCollapsedError(){const button=$('progress-toggle');if(!button)return;const error=current().status==='error',collapsed=$('workspace').classList.contains('steps-collapsed');button.classList.toggle('has-error',error);if(error&&collapsed){button.title='Une étape est en erreur · Afficher les étapes';button.setAttribute('aria-label',button.title);}}

if(runtime)await runtime.connect({state,current,plan,render,select,dialog,toast,placePlan,closeCatalog,escape,savePlan,savedPicker,bindSavedPicker});

// Prototype-only interaction adapter. No production runtime or API changes.
if(!runtime){
 const {MultiReview}=await import('./multi-review.js');
 multiReview=new MultiReview({state,current,items:reviewItems,locked:planLocked,history:editHistory,symbols,fillNameOptions,
 redraw:()=>{drawMarks();updateProgressDetail();updateSaveButton();},toast,
 consumeDrag:()=>{if(!movedElement)return false;movedElement=false;return true;}});
 multiReview.install();
}
{
 const {installPrototypeHelp}=await import('./help.js');
 installPrototypeHelp({mode:()=>state.mode});
 const {installCatalogChoice}=await import('./catalog-choice.js');
 installCatalogChoice();
 const {installTutorial}=await import('./tutorial.js');
 installTutorial({mode:()=>state.mode,symbol,live:!!runtime});
}
