import { buildPersonalRoute } from '../src/lib/personal-route-builder.ts';
const form=document.querySelector('#planner');
const status=document.querySelector('#plan-status');
const stops=document.querySelector('#plan-stops');
const notes=document.querySelector('#plan-notes');
function render(event){
 event?.preventDefault(); const data=new FormData(form);
 const result=buildPersonalRoute({duration:data.get('duration'),pace:data.get('pace'),companion:data.get('companion'),interests:data.getAll('interests')});
 if(!result.ok){
  const missing=!data.has('interests');
  status.textContent=(missing?'请至少选择一项兴趣。':result.error)+(stops.children.length?' 以下是上次生成的方案。':'');
  if(missing) form.querySelector('[name=interests]').focus();
  return;
 }
 const {availableMinutes,totalDwellMinutes}=result.plan;
 const rest=availableMinutes-totalDwellMinutes;
 document.querySelector('#budget').textContent=[...data.values()].join(' · ')+' ｜ 停留 '+totalDwellMinutes+' 分钟，'+(rest<0?'超出 '+(-rest):'余 '+rest)+' 分钟';
 if(!previous.hidden)hint.textContent='两份行程只扣停留时长。路况、交通与休息需另行核对。';
 stops.replaceChildren(); notes.replaceChildren();
 status.textContent=`${result.plan.title} · ${result.plan.stops.length} 个候选点 · 建议停留 ${result.plan.totalDwellMinutes} 分钟`;
 for(const stop of result.plan.stops){const li=document.createElement('li');const title=document.createElement('strong');title.textContent=`${stop.name} · ${stop.dwellMinutes} 分钟`;const reason=document.createElement('p');reason.textContent=stop.reason;li.append(title,reason);stops.append(li);}
 for(const note of result.plan.boundaryNotes){const li=document.createElement('li');li.textContent=note;notes.append(li);}
}
const previous=document.querySelector('#previous'), hint=document.querySelector('#hint');
document.querySelector('#pin').onclick=function(){
 if(previous.hidden){
  const copy=document.querySelector('#current').cloneNode(true);
  copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
  copy.querySelector('h4').textContent='已固定';
  previous.replaceChildren(...copy.childNodes);
  hint.textContent='调整偏好再生成一份行程。固定的方案会保留在左侧或上方。';
  this.textContent='解除对照';
 }else{
  previous.replaceChildren();
  hint.textContent='只扣除停留，余量需另留给交通与休息。';
  this.textContent='固定这份行程作对照';
 }
 previous.hidden=!previous.hidden;
};
form.addEventListener('submit' ,render);render();
