// Memento history: isolated from rendering and stored outside saved plan data.
export class EditHistory {
 constructor(limit=100){this.limit=limit;this.plans=new WeakMap();}
 page(plan){let pages=this.plans.get(plan);if(!pages){pages=new Map();this.plans.set(plan,pages);}const key=plan.page??1;if(!pages.has(key))pages.set(key,{past:[],future:[]});return pages.get(key);}
 snapshot(plan){return structuredClone({marks:plan.marks,review:plan.review});}
 checkpoint(plan){const h=this.page(plan);h.past.push(this.snapshot(plan));if(h.past.length>this.limit)h.past.shift();h.future=[];}
 restore(plan,redo=false){const h=this.page(plan),source=redo?h.future:h.past,target=redo?h.past:h.future;if(!source.length)return false;target.push(this.snapshot(plan));Object.assign(plan,source.pop());return true;}
 clear(plan){this.plans.delete(plan);}
}
