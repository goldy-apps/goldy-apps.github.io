/* V57 — display-only homepage upgrade. Keep legacy runtime and navigation intact. */
(()=>{'use strict';
const stage=document.getElementById('home-stage'),stats=stage?.querySelector('.v48-stats');if(!stage||!stats)return;
const names=['Poor','Weak','Basic','Good','Excellent','Amazing','Exceptional'];
function matchKeys(){
 const lessonId=window.WMA1Lesson?.id;
 return [lessonId && 'wm-wordmatch-v35::'+lessonId,window.WMMatchProgressKey?.(),'wm-wordmatch-v35','wm-wordmatch-v32'];
}
function matchRating(result){
 if(!result)return -1;
 return [0,.5,.6,.7,.8,.9,1].reduce((tier,threshold,index)=>result.correct/result.attempts>=threshold?index:tier,0);
}
// Existing V49 sync() still writes these IDs. Preserve them offscreen, not in the visible card.
const legacy=document.createElement('div');legacy.hidden=true;legacy.style.display='none';
for(const id of ['v48-level-en','v48-level-zh','v48-score','v48-ability']){const old=document.getElementById(id);if(old){old.remove();legacy.append(old);}else{const n=document.createElement('span');n.id=id;legacy.append(n);}}
stage.append(legacy);
const sections=[['Advance','v57-level'],['Practice','v57-score'],['Ability','v57-ability']];
stats.replaceChildren();const refs=sections.map(([label,cls])=>{const column=document.createElement('div');column.className='v57-stat '+cls;const title=document.createElement('b');title.textContent=label;const value=document.createElement('strong');value.className='v57-value';const track=document.createElement('div');track.className='v57-progress';const fill=document.createElement('div');fill.className='v57-progress-fill';track.append(fill);column.append(title,value,track);stats.append(column);return{value,fill};});
function matchProgress(){
 const keys=new Set(matchKeys());
 for(const key of keys){
  if(!key)continue;
  try{
   const raw=localStorage.getItem(key);
   if(raw===null)continue;
   const state=JSON.parse(raw);
   if(!state || typeof state!=='object' || Array.isArray(state))continue;
   const total=Number(state.total);
   return {score:Number.isFinite(total)?total/10:0};
  }catch{}
 }
 return {score:0};
}
function update(){const lv=Math.max(0,Math.min(600,Number(window.WM42?.completed?.())||0));
const {score}=matchProgress();
const summary=window.WMMatchResults?.summary(matchKeys());
const index=matchRating(summary?.rating), missingRecord=index<0&&summary?.completed;
const rating=index>=0?names[index]:missingRecord?'已通关 · 无评级记录':'Not Rated';
refs[2].value.classList.toggle('v57-no-rating-record',!!missingRecord);const set=(i,s,p)=>{refs[i].value.textContent=s;refs[i].fill.style.width=Math.max(0,Math.min(100,p))+'%';};
const current=window.WMClassGroups?.currentLevel()||lv;const total=window.WMUnifiedCourseMeta?.levelCount||600;set(0,'Level '+current,current/total*100);refs[0].fill.dataset.started=String(current>0);const ability=window.WMCEFR?.forLesson(current);const column=refs[0].value.parentElement;column.querySelector('.wm-cefr-steps')?.remove();if(window.WMCEFR){refs[0].value.textContent=(ability?ability.id+' · ':'')+'Level '+current;column.append(WMCEFR.renderSteps(ability?.id));}set(1,score.toFixed(1),score/7500*100);set(2,rating,(index+1)/7*100);refs[2].value.classList.toggle('v57-long',rating.length>11);}
for(const evt of ['pageshow','storage','wm-companions-change','wm-study-updated','wm-learning-stats-updated','wm-match-rating-updated'])window.addEventListener(evt,update);document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});update();
})();
