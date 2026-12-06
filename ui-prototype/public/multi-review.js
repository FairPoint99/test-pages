import {installSelectionChrome} from './selection-chrome.js';
import {ImplantationReview} from './implantation-review.js';
import {fitSymbolHitAreas,closestSymbol,addFrameHitArea} from './symbol-hit-area.js';
// Prototype selection controller: selection is transient; grouped edits use one memento.
const $=id=>document.getElementById(id);
export class MultiReview {
 constructor(ports){Object.assign(this,ports);this.keys=new Set();this.multiple=false;this.open=false;this.context='';this.implantationReview=new ImplantationReview(this);}
 active(){return true;}
 counting(){return this.state.mode==='decompte';}
 entries(){return this.counting()?this.items(this.current()):this.current().marks.map((m,key)=>({...m,key,name:m.id,disposition:'ajout'}));}
 hitGroup(event){const svg=$('drawing').querySelector('svg');return svg?closestSymbol(svg,event):null;}
 target(event){const node=this.counting()?event.target.closest('[data-detection]'):event.type==='keydown'?event.target.closest('[data-mark]'):this.hitGroup(event);return node?(this.counting()?node.dataset.detection:Number(node.dataset.mark)):null;}
 sync(){const p=this.current(),context=`${this.state.mode}:${p.id}:${p.page}`;if(context!==this.context){this.keys.clear();this.open=false;this.context=context;}const available=new Set(this.entries().map(m=>m.key));for(const key of this.keys)if(!available.has(key))this.keys.delete(key);}
 selected(){this.sync();return this.entries().filter(m=>this.keys.has(m.key));}
 clear(){this.keys.clear();this.open=false;this.state.mark=null;}
 pick(key,add=false){
  this.sync();if(this.locked(this.current()))return;
  if(this.keys.has(key))this.keys.delete(key);
  else{if(!add&&!this.multiple)this.keys.clear();this.keys.add(key);}
  this.open=this.keys.size>0;this.state.mark=[...this.keys].at(-1)??null;
  $('element-name-search').value='';this.redraw();
 }
 decorate(){
  if(!this.active())return;this.sync();
  const groups=$('drawing').querySelectorAll(this.counting()?'[data-detection]':'[data-mark]');
  if(!this.counting())fitSymbolHitAreas(groups);
  for(const group of groups){
   const key=this.counting()?group.dataset.detection:Number(group.dataset.mark);
   group.querySelector('.mark-selection')?.remove();
   group.querySelectorAll('.multi-selection-halo').forEach(halo=>halo.remove());
   group.setAttribute('role','button');group.setAttribute('tabindex','0');
   group.setAttribute('aria-pressed',String(this.keys.has(key)));
   group.querySelector('[data-frame-hit]')?.remove();
   const rect=group.querySelector('rect');if(!rect)continue;if(this.counting())addFrameHitArea(group,rect);rect.setAttribute('stroke-width','1');
   if(this.keys.has(key)){
    const halo=rect.cloneNode();halo.removeAttribute('stroke-dasharray');halo.setAttribute('class','multi-selection-halo');
    for(const [name,delta] of [['x',-3],['y',-3],['width',6],['height',6]])halo.setAttribute(name,Number(rect.getAttribute(name))+delta);
    halo.setAttribute('fill','none');halo.setAttribute('stroke','#3b82f6');halo.setAttribute('stroke-opacity','.45');halo.setAttribute('stroke-width','3');halo.setAttribute('pointer-events','none');group.prepend(halo);
   }
  }
  this.implantationReview.decorate();
 }
 tools(){
  const selected=this.selected(),p=this.current();
  this.implantationReview.tools(selected);
  // A newly framed item is initially selected by the existing framing tool.
  if(!selected.length&&this.state.mark!==null&&this.entries().some(m=>m.key===this.state.mark)){this.keys.add(this.state.mark);this.open=true;return this.tools();}
  $('element-tools').hidden=!selected.length;
  $('multi-select').hidden=!this.active();$('multi-select').disabled=this.locked(p);
  $('element-disposition').closest('label').hidden=!this.counting();
  if(!selected.length)return;
  if(!this.counting()){
   $('element-name').textContent=selected.length>1?`${selected.length} éléments sélectionnés`:this.symbols.find(s=>s.id===selected[0].name)?.label||'Élément';
   $('element-status').textContent=p.status==='complete'?this.implantationReview.status(selected):'Ajout'+(selected.length>1?'s':'');
   $('element-catalogue').hidden=true;$('rotate-left').hidden=false;$('rotate-right').hidden=false;
   $('delete-element').title='Supprimer les éléments sélectionnés (Suppr)';return;
  }
  const many=selected.length>1,names=new Set(selected.map(m=>m.name)),works=new Set(selected.map(m=>m.disposition));
  $('element-name').textContent=many?`${selected.length} éléments sélectionnés`:this.symbols.find(s=>s.id===selected[0].name)?.label||'Élément non identifié';
  $('element-status').textContent=`${selected.filter(m=>!m.name).length} à renseigner${names.size>1?' · Plusieurs noms':''}`;
  const work=$('element-disposition');work.querySelector('[data-mixed]')?.remove();
  if(works.size>1){const option=new Option('Plusieurs valeurs','');option.dataset.mixed='';work.prepend(option);}
  work.value=works.size===1?selected[0].disposition:'';work.disabled=this.locked(p);
  work.onchange=event=>{if(!this.active())return this.originalWork?.(event);if(!work.value||this.locked(p))return;this.history.checkpoint(p);for(const m of selected)(p.review.dispositions??={})[m.key]=work.value;this.redraw();};
  $('rotate-left').hidden=true;$('rotate-right').hidden=true;$('element-catalogue').hidden=false;
  const signature=JSON.stringify(selected.map(m=>[m.key,m.name]));
  if(this.signature!==signature){this.signature=signature;this.fillNameOptions(names.size===1?selected[0].name:null);$('element-name-choice').options[0].textContent=names.size>1?'Conserver les noms individuels':'Choisir dans le catalogue';}
  $('element-name-search').oninput=()=>{this.fillNameOptions(null);this.updateButton();};
  $('element-name-choice').onchange=()=>this.updateButton();
  $('confirm-element-name').onclick=()=>this.validate();this.updateButton();
  $('delete-element').title='Retirer les éléments sélectionnés (Suppr)';
  $('element-shortcuts').textContent='Maj + clic : ajouter · Clic sur une sélection : retirer seulement cet élément · Échap : fermer la fiche';
 }
 updateButton(){const selected=this.selected();$('confirm-element-name').textContent=`Valider ${selected.length>1?'les '+selected.length+' éléments':'l’élément'}`;$('confirm-element-name').disabled=this.locked(this.current())||!selected.length;}
 validate(){
  const p=this.current();if(this.locked(p))return;
  const selected=this.selected(),name=$('element-name-choice').value;
  const valid=selected.filter(m=>(name||m.name)&&['ajout','demolition','retrait','conserver'].includes(m.disposition));
  if(valid.length){this.history.checkpoint(p);for(const m of valid){p.review.names[m.key]=name||m.name;(p.review.validated??={})[m.key]=true;}}
  this.redraw();this.toast(`${valid.length} élément(s) validé(s).${valid.length<selected.length?' Les autres restent orange : renseignez leur nom et leurs travaux.':''}`);
 }
 remove(){const selected=this.selected(),p=this.current();if(!selected.length||this.locked(p))return;this.history.checkpoint(p);if(this.counting())p.review.excluded.push(...selected.map(m=>m.key));else p.marks=p.marks.filter((_,i)=>!this.keys.has(i));this.clear();this.redraw();}
 rotate(angle){const p=this.current(),selected=this.selected();if(this.counting()||this.locked(p)||p.status!=='complete'||!selected.length)return;this.history.checkpoint(p);for(const m of selected)p.marks[m.key].angle=((p.marks[m.key].angle||0)+angle+360)%360;this.redraw();}
 install(){
  const {button,actions}=installSelectionChrome.call(this);
  $('drawing').addEventListener('click',e=>{
   if(!this.active()||this.state.framing||this.state.pan)return;
   if(!this.counting()&&this.state.symbol&&this.target(e)===null)return;
   e.stopImmediatePropagation();if(this.consumeDrag()||this.locked(this.current()))return;
   const key=this.target(e);
   if(key!==null)this.pick(key,e.shiftKey);else{this.open=false;this.tools();}
  },true);
  $('drawing').addEventListener('keydown',e=>{if(!this.active()||!['Enter',' '].includes(e.key))return;const key=this.target(e);if(key!==null){e.preventDefault();e.stopImmediatePropagation();this.pick(key,e.shiftKey);}},true);
  document.addEventListener('keydown',e=>{if(this.active()&&e.key==='Escape'&&!$('dialog').open&&!this.state.framing){e.stopImmediatePropagation();this.open=false;this.tools();}},true);
  // Hide prototype-only controls when changing mode, including empty plan states.
  new MutationObserver(()=>{button.hidden=!this.active();actions.hidden=!this.active()||!this.keys.size;}).observe($('plan-mode'),{childList:true});
  button.hidden=!this.active();actions.hidden=true;
 }
}
