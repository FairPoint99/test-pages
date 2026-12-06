// Prototype only: pending needs are separate from placed equipment.
import {rooms} from './graphics.js';
const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
const examples=[
 {id:'commande-chambre',symbol:'interrupteur',room:'Chambre 01',title:'Interrupteur manquant',reason:'Le côté d’ouverture de la porte n’est pas déterminé. Choisissez un emplacement accessible.',box:[130,100,285,190]},
 {id:'chauffage-chambre',symbol:'plinthe',room:'Chambre 02',title:'Plinthe à placer',reason:'Aucun segment de mur suffisamment libre n’a été confirmé. Vérifiez la longueur disponible.',box:[425,100,230,190]},
 {id:'commande-entree',symbol:'interrupteur',room:'Entrée',reason:'La position proposée empiète sur le passage de la porte. Choisissez un autre emplacement.'},
 {id:'chauffage-chambre-01',symbol:'plinthe',room:'Chambre 01',reason:'La longueur de mur disponible reste à confirmer.'},
];
const node=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text)n.textContent=text;return n;};
export class ImplantationReview {
 constructor(selection){
  this.selection=selection;this.filtered=false;this.selected=null;this.placing=false;
  this.bar=document.createElement('div');this.bar.className='implantation-review-filter';this.bar.hidden=true;
  this.summary=document.createElement('span');this.summary.setAttribute('aria-live','polite');
  this.filter=document.createElement('button');this.filter.type='button';this.filter.textContent='À placer uniquement';
  this.filter.onclick=()=>{this.filtered=!this.filtered;selection.clear();selection.redraw();};
  this.bar.append(this.summary,this.filter);$('viewport').append(this.bar);
  this.card=document.createElement('section');this.card.className='element-tools prototype-compact-tools pending-need-card';this.card.hidden=true;this.card.setAttribute('aria-label','Appareil à placer');
  this.close=document.createElement('button');this.close.type='button';this.close.textContent='×';this.close.className='pending-need-close';this.close.title='Fermer';this.close.onclick=()=>this.cancel();
  this.title=document.createElement('strong');this.room=document.createElement('p');this.list=document.createElement('ul');this.list.className='pending-needs-list';this.location=document.createElement('p');
  this.card.append(this.close,this.title,this.room,this.list,this.location);$('viewport').append(this.card);
  $('drawing').addEventListener('pointerdown',e=>{if(this.active()&&(this.placing||e.target.closest('[data-pending-need]'))){e.stopImmediatePropagation();e.preventDefault();}},true);
  $('drawing').addEventListener('click',e=>{
   if(!this.active())return;const target=e.target.closest('[data-pending-need]');
   if(target&&!this.placing){e.stopImmediatePropagation();selection.clear();this.selected=target.dataset.pendingNeed;selection.redraw();return;}
   if(!this.placing){if(e.target.closest('[data-mark]'))this.cancel();return;}
   e.stopImmediatePropagation();const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform($('drawing').querySelector('svg').getScreenCTM().inverse());
   if(pt.x<0||pt.y<0||pt.x>1000||pt.y>620)return;
   const need=this.pending().find(n=>n.id===this.placing);if(!need)return this.cancel();
   const p=selection.current();selection.history.checkpoint(p);p.marks.push({id:need.symbol,x:pt.x,y:pt.y,angle:0,besoinId:need.id});
   this.placing=false;$('viewport').classList.remove('placing');selection.clear();selection.redraw();selection.toast('Appareil placé manuellement · Simulation');
  },true);
  $('drawing').addEventListener('keydown',e=>{const target=e.target.closest('[data-pending-need]');if(this.active()&&target&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();selection.clear();this.selected=target.dataset.pendingNeed;selection.redraw();}},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')this.cancel();},true);
 }
 active(){return !this.selection.counting()&&this.selection.current().status==='complete';}
 pending(){return examples.filter(n=>!this.selection.current().marks.some(m=>m.besoinId===n.id));}
 grouped(){const groups=new Map();for(const need of this.pending()){const list=groups.get(need.room)??[];list.push(need);groups.set(need.room,list);}return groups;}
 cancel(){this.selected=null;this.placing=false;this.card.hidden=true;$('viewport').classList.remove('placing');}
 show(){
  const needs=this.grouped().get(this.selected);this.card.hidden=!this.active()||!needs?.length;if(this.card.hidden)return;
  $('element-tools').hidden=true;this.title.textContent='Éléments manquants';this.room.textContent=this.selected;
  this.list.replaceChildren(...needs.map(need=>{
   const li=document.createElement('li'),label=document.createElement('span'),button=document.createElement('button');
   label.textContent=this.selection.symbols.find(s=>s.id===need.symbol)?.label||'Appareil';label.title=need.reason;
   button.type='button';button.textContent=this.placing===need.id?'Annuler':'Placer';button.title=need.reason;button.dataset.needId=need.id;
   button.onclick=()=>{this.placing=this.placing===need.id?false:need.id;this.selection.state.symbol=null;this.selection.state.pan=false;$('pan').setAttribute('aria-pressed','false');$('viewport').classList.remove('panning');$('viewport').classList.toggle('placing',!!this.placing);this.show();};
   li.append(label,button);return li;
  }));
  this.location.hidden=!this.placing;this.location.textContent='Cliquez sur le plan pour placer l’appareil. Échap pour annuler.';
 }
 decorate(){
  const s=this.selection,p=s.current(),active=this.active();this.bar.hidden=!active;
  if(this.context!==s.context){this.context=s.context;this.filtered=false;this.cancel();}
  $('drawing').querySelectorAll('[data-needs-layer]').forEach(n=>n.remove());
  this.summary.textContent=`${p.marks.length} placés · ${this.pending().length} à placer`;this.filter.setAttribute('aria-pressed',String(this.filtered));
  for(const group of $('drawing').querySelectorAll('[data-mark]')){
   group.querySelectorAll('.implantation-review-frame').forEach(n=>n.remove());group.style.display=active&&this.filtered?'none':'';
  }
  if(active){
   const layer=node('g',{'data-needs-layer':'true'});$('drawing').querySelector('#placements')?.prepend(layer);
   this.grouped().forEach((needs,name)=>{
    const room=rooms.find(r=>r.name===name);if(!room)return;const {x,y,w,h}=room,g=node('g',{'data-pending-need':name,role:'button',tabindex:0,'aria-label':`${name} · ${needs.length} éléments à placer`});
    g.append(node('rect',{x,y,width:w,height:h,rx:3,fill:'none',stroke:'#d97706','stroke-width':1.5,'stroke-dasharray':'6 4','vector-effect':'non-scaling-stroke','pointer-events':'stroke'}));
    g.append(node('rect',{x:x+4,y:y+4,width:24,height:23,rx:4,fill:'#fff1d6',stroke:'#d97706'}),node('text',{x:x+16,y:y+20,'text-anchor':'middle',fill:'#854600','font-size':14,'font-family':'Arial'},String(needs.length)),node('title',{},`${name} : ${needs.length} éléments à placer`));layer.append(g);
   });
  }else this.cancel();this.show();
 }
 tools(selected){if(selected.length)this.cancel();this.show();}
 status(selected){return selected.length>1?`${selected.length} appareils placés`:'Ajout · Placé';}
}
