// Searchable presentation of the existing select; selection/validation stay unchanged.
export function installCatalogChoice(){
 const select=document.getElementById('element-name-choice');
 const previousSearch=document.getElementById('element-name-search');
 previousSearch.value='';previousSearch.hidden=true;
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const root=document.createElement('div');root.className='catalog-choice';
 const button=document.createElement('button');button.type='button';button.id='catalog-choice-trigger';button.className='catalog-choice-trigger';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','catalog-choice-menu');
 const menu=document.createElement('div');menu.id='catalog-choice-menu';menu.className='catalog-choice-menu';menu.hidden=true;
 const search=document.createElement('input');search.type='search';search.placeholder='Rechercher un nom';search.setAttribute('aria-label','Rechercher dans le catalogue');
 const list=document.createElement('div');list.className='catalog-choice-results';
 document.querySelector('label[for="element-name-search"]')?.setAttribute('for',button.id);
 menu.append(search,list);root.append(button,menu);select.after(root);select.hidden=true;
 let indexed=[];
 function close(){menu.hidden=true;button.setAttribute('aria-expanded','false');}
 function render(){
  const q=normalize(search.value.trim());list.replaceChildren();
  for(const {option,text} of indexed){
   if(option.disabled||(!option.value&&option.textContent!=='Conserver les noms individuels')||(q&&!text.includes(q)))continue;
   const item=document.createElement('button');item.type='button';item.textContent=option.textContent;item.className='catalog-choice-option';
   item.setAttribute('aria-pressed',String(option.value===select.value));
   item.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));sync();close();button.focus();};list.append(item);
  }
  if(!list.children.length){const empty=document.createElement('p');empty.textContent='Aucun résultat';list.append(empty);}
 }
 function sync(){button.textContent=(select.selectedOptions[0]?.textContent||'Choisir dans le catalogue');button.disabled=select.disabled;indexed=[...select.options].map(option=>({option,text:normalize(option.textContent)}));render();}
 button.onclick=()=>{if(!menu.hidden){close();return;}sync();search.value='';render();menu.hidden=false;button.setAttribute('aria-expanded','true');search.focus();};
 search.oninput=render;
 root.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!menu.hidden){event.preventDefault();event.stopPropagation();close();button.focus();}
  if(!['ArrowDown','ArrowUp'].includes(event.key)||menu.hidden)return;
  event.preventDefault();const items=[search,...list.querySelectorAll('button')],i=items.indexOf(document.activeElement);items[(i+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
 });
 root.addEventListener('focusout',event=>{if(!root.contains(event.relatedTarget))close();});
 document.addEventListener('pointerdown',event=>{if(!root.contains(event.target))close();});
 select.addEventListener('change',sync);
 new MutationObserver(sync).observe(select,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled']});
 sync();
}
