// Derive interaction geometry from the rendered glyph, including text and rotation.
function measureSymbolHitArea(group){
 const glyph=group.querySelector('svg,image'),hit=group.querySelector('.mark-hit');if(!glyph||!hit)return;
 const a=glyph.getScreenCTM(),b=group.getScreenCTM();if(!a||!b)return;
 const box=glyph.getBBox(),matrix=b.inverse().multiply(a);
 const points=[[box.x,box.y],[box.x+box.width,box.y],[box.x,box.y+box.height],[box.x+box.width,box.y+box.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(matrix));
 const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y)),w=Math.max(...points.map(p=>p.x))-x,h=Math.max(...points.map(p=>p.y))-y;
 const padding=Math.min(4,3/Math.hypot(b.a,b.b));
 return {group,hit,bounds:{x,y,w,h},area:{x:x-padding,y:y-padding,width:w+2*padding,height:h+2*padding}};
}

// Read every geometry first; writing one hit rectangle must not flush the next glyph layout.
export function fitSymbolHitAreas(groups){
 const measures=Array.from(groups,measureSymbolHitArea).filter(Boolean);
 for(const {group,hit,bounds,area} of measures){invalidate(group);group.glyphBounds=bounds;for(const [key,value] of Object.entries(area))hit.setAttribute(key,value);}
}
export function fitSymbolHitArea(group){fitSymbolHitAreas([group]);}
// Keep only the current scene. A changed signature replaces only that item's subtree.
export function keyedScene(previous,context){
 const old=previous?.context===context?previous.entries:new Map(),entries=new Map();
 return {context,entries,get(id,signature,create){const cached=old.get(id);const entry=cached?.signature===signature?cached:{signature,node:create()};entries.set(id,entry);return entry.node;}};
}

const hitIndexes=new WeakMap();
function invalidate(group){const root=group.ownerSVGElement;if(root)hitIndexes.delete(root);}
export function selectionChanges(nodes,paint,initial=[]){
 let previous=new Set(initial);
 return selected=>{for(const id of previous)if(!selected.has(id)&&nodes.has(id))paint(nodes.get(id),false);for(const id of selected)if(!previous.has(id)&&nodes.has(id))paint(nodes.get(id),true);previous=new Set(selected);};
}
export function symbolSelection(nodes){
 return selectionChanges(nodes,(group,selected)=>{
  group.setAttribute('aria-selected',String(selected));
  const old=group.querySelector('.selection-halo');
  if(!selected){old?.remove();return;}
  const image=group.querySelector('image');if(!image||old)return;
  const halo=image.cloneNode(true);halo.setAttribute('class','selection-halo');halo.setAttribute('filter','url(#implantation-selection-glow)');halo.setAttribute('pointer-events','none');group.insertBefore(halo,image);
 },[...nodes].filter(([,g])=>g.getAttribute?.('aria-selected')==='true').map(([id])=>id));
}
export function symbolTranslation(groups,schedule=fn=>requestAnimationFrame(fn),unschedule=id=>cancelAnimationFrame(id)){
 let frame=null,latest=null;
 const paint=()=>{frame=null;if(!latest)return;const point=latest;latest=null;for(const group of groups){if(group.isConnected===false)continue;group.setAttribute('transform',`translate(${point.x} ${point.y})`);invalidate(group);}};
 return {move(point){latest=point;if(frame===null)frame=schedule(paint);},flush(){if(frame!==null)unschedule(frame);paint();},cancel(){if(frame!==null)unschedule(frame);frame=null;latest=null;}};
}
// A bounding-volume tree prunes unrelated symbols without indexing screen coordinates.
export function boxIndex(entries){
 const build=items=>{
  if(!items.length)return null;
  const bounds={x:Infinity,y:Infinity,right:-Infinity,bottom:-Infinity};
  for(const b of items){bounds.x=Math.min(bounds.x,b.x);bounds.y=Math.min(bounds.y,b.y);bounds.right=Math.max(bounds.right,b.right);bounds.bottom=Math.max(bounds.bottom,b.bottom);}
  if(items.length<=8)return {...bounds,items};
  const mid=items.length>>1;
  return {...bounds,left:build(items.slice(0,mid)),rightNode:build(items.slice(mid))};
 };
 const root=build([...entries].sort((a,b)=>a.x-b.x));
 return (x,y)=>{const found=[],stack=root?[root]:[];while(stack.length){const n=stack.pop();if(x<n.x||x>n.right||y<n.y||y>n.bottom)continue;if(n.items){for(const b of n.items)if(x>=b.x&&x<=b.right&&y>=b.y&&y<=b.bottom)found.push(b);}else stack.push(n.left,n.rightNode);}return found;};
}
export function closestSymbol(root,event){
 const view=root.getScreenCTM();if(!view)return null;
 let query=hitIndexes.get(root);
 if(!query){
  const inverse=view.inverse(),entries=[];let order=0;
  for(const group of root.querySelectorAll('[data-mark],[data-real-element]')){
   const hit=group.querySelector('.mark-hit'),matrix=group.getScreenCTM();if(!hit||!matrix||!group.glyphBounds)continue;
   const x=Number(hit.getAttribute('x')),y=Number(hit.getAttribute('y')),w=Number(hit.getAttribute('width')),h=Number(hit.getAttribute('height')),local=inverse.multiply(matrix);
   const points=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(local));
   entries.push({group,order:order++,x:Math.min(...points.map(p=>p.x)),y:Math.min(...points.map(p=>p.y)),right:Math.max(...points.map(p=>p.x)),bottom:Math.max(...points.map(p=>p.y))});
  }
  query=boxIndex(entries);hitIndexes.set(root,query);
 }
 const at=new DOMPoint(event.clientX,event.clientY).matrixTransform(view.inverse());let best=null,score=Infinity;
 for(const {group} of query(at.x,at.y).sort((a,b)=>a.order-b.order)){
  if(group.style.display==='none'||group.isConnected===false)continue;
  const hit=group.querySelector('.mark-hit'),matrix=group.getScreenCTM(),box=group.glyphBounds;if(!matrix)continue;
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  const x=Number(hit.getAttribute('x')),y=Number(hit.getAttribute('y')),w=Number(hit.getAttribute('width')),h=Number(hit.getAttribute('height'));
  if(p.x<x||p.y<y||p.x>x+w||p.y>y+h)continue;
  const inside=p.x>=box.x&&p.x<=box.x+box.w&&p.y>=box.y&&p.y<=box.y+box.h;
  const center=new DOMPoint(box.x+box.w/2,box.y+box.h/2).matrixTransform(matrix);
  const distance=Math.hypot(center.x-event.clientX,center.y-event.clientY)+(inside?0:10000);
  if(distance<score){score=distance;best=group;}
 }
 return best;
}

// Screen-sized transparent padding leaves the physical frame and export unchanged.
export function addFrameHitArea(group,outline){
 group.querySelector('[data-frame-hit]')?.remove();
 const hit=outline.cloneNode(false);
 for(const attr of [...hit.attributes])if(!['x','y','width','height','rx','ry'].includes(attr.name))hit.removeAttribute(attr.name);
 hit.setAttribute('data-frame-hit','');hit.setAttribute('fill','transparent');hit.setAttribute('stroke','transparent');
 hit.setAttribute('vector-effect','non-scaling-stroke');hit.setAttribute('pointer-events','all');hit.setAttribute('aria-hidden','true');
 hit.style.strokeWidth='calc(var(--plan-outline,1) * 12px)';
 group.insertBefore(hit,outline);return hit;
}
