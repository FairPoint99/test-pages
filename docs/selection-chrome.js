// Shared inspector and action-wheel presentation for prototype and deployed adapters.
const $=id=>document.getElementById(id);
export function installSelectionChrome(){
  this.originalWork=$('element-disposition').onchange;
  const panel=$('element-tools');panel.classList.add('prototype-compact-tools');
  const close=document.createElement('button');close.id='element-tools-close';close.type='button';
  close.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>';
  panel.prepend(close);
  let expanded=this.open;
  const reflect=()=>{panel.classList.toggle('selection-collapsed',!expanded);close.setAttribute('aria-expanded',String(expanded));close.title=expanded?'Replier la fiche':'Déplier la fiche';close.setAttribute('aria-label',close.title);};
  Object.defineProperty(this,'open',{configurable:true,get:()=>expanded,set:value=>{expanded=!!value;reflect();}});
  close.onclick=()=>{this.open=!this.open;};reflect();
  $('element-disposition').title='Appliquer le type de travaux aux éléments sélectionnés';
  $('element-name-choice').title='Choisir un nom commun, ou conserver les noms individuels';
  $('confirm-element-name').title='Valider la sélection. Les éléments sans nom restent à vérifier. Annuler : Ctrl + Z';
  const wheel=document.querySelector('.radial-controls');wheel.classList.add('prototype-multi-wheel');
  const button=document.createElement('button');button.id='multi-select';button.className='radial-multi';button.title='Sélection multiple · Maj + clic pour ajouter ou retirer un élément';button.setAttribute('aria-label','Sélection multiple');button.setAttribute('aria-pressed','false');
  button.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="12" height="12" rx="2"/><path d="M9 18v3h12V9h-3M6 9l2 2 4-5"/></svg>';wheel.append(button);
  button.onclick=()=>{this.multiple=!this.multiple;button.setAttribute('aria-pressed',String(this.multiple));if(this.multiple){this.state.pan=false;$('pan').setAttribute('aria-pressed','false');$('viewport').classList.remove('panning');}this.toast(this.multiple?'Sélection multiple : cliquez pour ajouter ou retirer des éléments.':'Sélection simple. Les éléments sélectionnés sont conservés.');};
  const actions=document.createElement('div');actions.className='selection-actions';
  actions.innerHTML='<button id="selection-clear">Désélectionner tout</button>';wheel.before(actions);
  $('selection-clear').onclick=()=>{this.clear();this.redraw();};
  const clear=$('selection-clear');clear.title='Désélectionner tout';clear.setAttribute('aria-label','Désélectionner tout');clear.textContent='';
  clear.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="12" height="12" rx="2"/><path d="M9 18v3h12V9h-3M6 6l6 6m0-6-6 6"/></svg>';wheel.append(clear);
  installWheelSectors(wheel);
  const oldTools=this.tools.bind(this);this.tools=()=>{button.hidden=false;button.disabled=!this.active();clear.disabled=!this.active()||!this.keys.size;actions.hidden=!this.active()||!this.keys.size;oldTools();actions.hidden=!this.active()||!this.keys.size;};
  const help=document.querySelector('#shortcuts-help dl');help.insertAdjacentHTML('beforeend','<dt>Sélection multiple</dt><dd>Maj + clic pour sélectionner plusieurs éléments, puis modifier ou valider ensemble.</dd>');
  const helpIcons=[['pan'],['zoom-out','zoom-in'],['history-undo','history-redo'],['rotate-left','rotate-right'],['delete-element'],['frame-element'],['element-tools-close'],['multi-select']];
  [...help.querySelectorAll('dt')].forEach((title,index)=>{
   const icons=document.createElement('span');icons.className='shortcut-icons';icons.setAttribute('aria-hidden','true');
   if(index===6){title.nextElementSibling?.remove();title.remove();return;}
   if(index===5)title.nextElementSibling.textContent='Ajuster le zoom, puis cliquer sur l’élément.';
   for(const id of helpIcons[index]||[]){const glyph=document.createElement('span'),svg=$(id).querySelector('svg');if(svg)glyph.append(svg.cloneNode(true));else glyph.textContent=$(id).textContent;icons.append(glyph);}
   title.prepend(icons);
  });
  return {button,actions};
}

function installWheelSectors(wheel){
  wheel.classList.add('compact-sector-wheel');
  const ids=['pan','zoom-in','plan-rotate-right','history-redo','shortcuts-toggle','selection-clear','multi-select','history-undo','plan-rotate-left','zoom-out'];
  const point=(angle,r=50)=>{const a=angle*Math.PI/180;return [50+r*Math.sin(a),50-r*Math.cos(a)];};
  ids.forEach((id,i)=>{
    const button=$(id),angle=i*36,points=[[50,50]];
    for(let a=angle-18;a<=angle+18;a+=3)points.push(point(a));
    button.classList.add('wheel-sector');button.style.clipPath=`polygon(${points.map(([x,y])=>`${x}% ${y}%`).join(',')})`;
    const label=document.createElement('span');label.className='wheel-sector-label';
    if(id==='plan-rotate-left'||id==='plan-rotate-right'){
      const arrow=document.createElement('span'),angle=document.createElement('span');
      arrow.textContent=id==='plan-rotate-left'?'↶':'↷';angle.textContent='90°';
      label.append(...(id==='plan-rotate-left'?[arrow,angle]:[angle,arrow]));button.replaceChildren();
      label.style.gap='3px';
    }else label.append(...button.childNodes);
    button.append(label);
    const [x,y]=point(angle,37);label.style.left=x+'%';label.style.top=y+'%';
  });
}
