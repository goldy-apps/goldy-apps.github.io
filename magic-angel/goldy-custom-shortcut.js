/* 20261216-1452 — English homepage native-style editor and folders. */
(()=>{'use strict';
const grid=document.getElementById('goldy-home-skills'),cards=window.GoldyHomeCards;
if(!grid||!cards||window.GoldyHomeContext?.app==='memory'||document.body.dataset.goldyEnglishSurface!=='home')return;
const KEY='goldy-home-custom-shortcut-v1',nav=window.WMNounCourseNav;
const modules=[
 ['classroom','魔法课堂','Magic Class','sentence-game.html'],['match','魔法配对','Magic Match','word-match.html'],
 ['practice','练习','Practice','sentence-game.html'],['exam','考试','Exam','assessment.html'],
 ['listening','听力','Listening','listening.html'],['speaking','口语','Speaking','speaking.html'],
 ['reading','阅读','Reading','reading.html'],['writing','写作','Writing','writing.html']];
const types=['word','phrase','sentence','passage'],zhTypes=['单词','词组','短句','短文'],enTypes=['Words','Phrases','Sentences','Passages'];
const verbs={listening:'听',speaking:'说',reading:'读',writing:'写'};
const plus='<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>';
const en=()=>{try{return localStorage.getItem('goldy.english.interface-language')==='en'}catch{return false}};
const tr=(zh,eng)=>en()?eng:zh;
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
const moduleIds=new Set(modules.map(m=>m[0]));
const hiddenIds=()=>new Set((Array.isArray(read()?.hiddenModules)?read().hiddenModules:[]).filter(id=>moduleIds.has(id)));
const moduleCard=id=>grid.querySelector('a.go-card[data-mode="'+id+'"]');
function syncVisibility(){renderLayout()}
const lessons=(nav?.entries?.(window.WMClassroomCatalog?.lessons||[])||[]).filter(e=>e.number===1001||e.number===1002||e.number===201||e.number>=1&&e.number<=6);
const lessonKey=e=>nav.key(e.number,e.part);
const lessonLabel=e=>en()?'Lesson '+e.displayNumber:nav.shortTitle(e);
const validChoice=c=>{
 if(!c||!modules.some(m=>m[0]===c.module))return false;
 if(verbs[c.module])return types.includes(c.type)&&(!c.lesson||lessons.some(e=>lessonKey(e)===c.lesson));
 if(c.module==='exam')return !!window.WMClassGroups?.forLevel(Number(c.level));
 return lessons.some(e=>lessonKey(e)===c.lesson);
};
function target(c){
 if(!validChoice(c))return null;
 const m=modules.find(m=>m[0]===c.module),e=lessons.find(e=>lessonKey(e)===c.lesson);
 if(verbs[c.module]){
  const p=new URLSearchParams({type:c.type});
  if(e){p.set('level',e.number);if(e.part)p.set('nounPart',e.part);}
  return m[3]+'?'+p.toString();
 }
 if(c.module==='exam')return 'assessment.html?level='+encodeURIComponent(c.level);
 if(c.module==='match')return nav.trainingHref('match',e.number,e.part);
 if(c.module==='practice')return nav.trainingHref('assessment',e.number,e.part);
 return e.number===1002?'course-guide.html?level=1002':nav.path('sentence-game.html',e.number,e.part);
}
function label(c){
 if(!validChoice(c))return tr('自定义','Custom');
 const m=modules.find(m=>m[0]===c.module);
 if(verbs[c.module])return en()?m[2]+' · '+enTypes[types.indexOf(c.type)]:verbs[c.module]+zhTypes[types.indexOf(c.type)];
 if(c.module==='exam')return tr('阶段考试','Stage Exam');
 const e=lessons.find(e=>lessonKey(e)===c.lesson);
 return (en()?m[2]+' '+e.displayNumber:m[1]+' · '+e.displayNumber);
}
const button=cards.create('button');button.id='goldy-custom-shortcut';grid.append(button);
const dialog=document.createElement('dialog');dialog.id='goldy-custom-shortcut-dialog';
document.body.append(dialog);
const css=document.createElement('style');css.id='goldy-home-module-manager-style';css.textContent=`
#home-stage #home-view #goldy-home-skills a.go-card[hidden]{display:none!important}
#home-stage #home-view #goldy-home-skills a.go-card{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
#goldy-custom-shortcut-dialog .goldy-module-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
#goldy-custom-shortcut-dialog .goldy-module-tab{min-width:0;min-height:44px;border:1px solid var(--ge-edge,#e6b4c9);border-radius:10px;background:color-mix(in srgb,var(--ge-edge,#e6b4c9) 12%,white);color:inherit;padding:6px 1px;white-space:nowrap;font-size:clamp(10px,3.1vw,13px);line-height:1.2}
#goldy-custom-shortcut-dialog .goldy-module-tab[aria-pressed=true]{background:color-mix(in srgb,var(--ge-edge,#e6b4c9) 65%,white);font-weight:600}
#goldy-custom-shortcut-dialog .goldy-module-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-height:45dvh;overflow:auto;padding:2px}
#goldy-custom-shortcut-dialog .goldy-module-card{position:relative;box-sizing:border-box;min-width:0;height:94px;border-radius:12px;background:color-mix(in srgb,var(--ge-edge,#e6b4c9) 16%,white);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:18px 2px 4px;color:inherit}
#goldy-custom-shortcut-dialog .goldy-module-card>svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round;flex:none}
#goldy-custom-shortcut-dialog .goldy-module-name{max-width:100%;white-space:nowrap;font-size:clamp(10px,3.1vw,13px);line-height:1.2}
#goldy-custom-shortcut-dialog .goldy-module-action{position:absolute;right:0;top:0;width:36px;height:36px;border:0;background:transparent;display:grid;place-items:center;padding:0}
#goldy-custom-shortcut-dialog .goldy-module-action svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
#goldy-custom-shortcut-dialog .goldy-module-action[data-hide=true]{color:#c45365}
#goldy-custom-shortcut-dialog .goldy-module-action[data-hide=false]{color:#599779}
#goldy-custom-shortcut-dialog .goldy-module-empty{grid-column:1/-1;text-align:center;padding:20px 4px}
#goldy-custom-shortcut-dialog .goldy-module-pane[hidden]{display:none!important}
#goldy-custom-shortcut-dialog .goldy-module-custom{display:grid;gap:12px}
`;document.head.append(css);
const make=(tag,txt)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;return n};
function render(){
 syncVisibility();
 const c=read()?.choice,ok=!!target(c),icon=ok?grid.querySelector('[data-mode="'+c.module+'"] svg')?.innerHTML:plus;
 cards.set(button,{id:'custom',label:label(c),icon:icon||plus});
 button.title=ok?tr('点击进入，长按编辑','Tap to open; hold to edit'):tr('设置快捷入口','Set a shortcut');
 if(ok){const edit=make('span','✎');edit.className='goldy-shortcut-edit';edit.setAttribute('aria-hidden','true');button.append(edit);}
}
function saveState(update){
 const prior=read()||{};
 try{localStorage.setItem(KEY,JSON.stringify({...prior,...update,at:Math.max(Date.now(),Number(prior.at||0)+1)}));}
 catch{alert(tr('未能保存首页设置，请重试','Unable to save home settings. Please retry.'));return false}
 render();return true;
}
function persist(choice){if(saveState({choice}))dialog.close()}
function changeHidden(id,hide){
 if(!moduleIds.has(id))return false;
 const hidden=hiddenIds();if(hide)hidden.add(id);else hidden.delete(id);
 return saveState({hiddenModules:[...hidden],homeLayout:normaliseLayout(read()?.homeLayout,hidden)});
}
function moduleManager(form,header,custom){
 const tabs=make('div');tabs.className='goldy-module-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label',tr('模块分类','Module categories'));
 const list=make('section');list.className='goldy-module-grid goldy-module-pane';
 custom.classList.add('goldy-module-custom','goldy-module-pane');
 let current='shown';const choices=[['shown','已展开模块','Shown modules'],['hidden','未展开模块','Hidden modules'],['custom','自定义模块','Custom module']];
 const controls=choices.map(([key,zh,eng])=>{const b=make('button',tr(zh,eng));b.type='button';b.className='goldy-module-tab';b.onclick=()=>select(key);tabs.append(b);return b});
 function select(key){current=key;controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(choices[i][0]===key)));list.hidden=key==='custom';custom.hidden=key!=='custom';if(key!=='custom')draw();}
 function draw(){
  list.replaceChildren();const hidden=hiddenIds(),show=current==='shown';
  for(const [id,zh,eng] of modules){
   if(show===hidden.has(id))continue;
   const tile=make('div');tile.className='goldy-module-card';
   const icon=moduleCard(id)?.querySelector('svg')?.cloneNode(true);if(icon){icon.setAttribute('aria-hidden','true');tile.append(icon)}
   const name=make('span',tr(zh,eng));name.className='goldy-module-name';tile.append(name);
   const action=make('button');action.type='button';action.className='goldy-module-action';action.dataset.hide=String(show);action.dataset.module=id;
   action.setAttribute('aria-label',show?tr('移除 '+zh,'Remove '+eng):tr('添加 '+zh,'Add '+eng));
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const circle=document.createElementNS(svg.namespaceURI,'circle');circle.setAttribute('cx','12');circle.setAttribute('cy','12');circle.setAttribute('r','9');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',show?'M8 12h8':'M8 12h8M12 8v8');svg.append(circle,path);action.append(svg);
   action.onclick=()=>{if(changeHidden(id,show))draw()};tile.append(action);list.append(tile);
  }
  if(!list.childElementCount){const empty=make('p',show?tr('暂无已展开模块','No shown modules'):tr('暂无未展开模块','No hidden modules'));empty.className='goldy-module-empty';list.append(empty)}
 }
 form.append(header,tabs,list,custom);select('shown');
 form.addEventListener('submit',e=>{if(current!=='custom'){e.preventDefault();e.stopImmediatePropagation()}},true);
}
/* English-only Apple-style editing. Existing routes and hiddenModules remain
   authoritative. homeLayout stores only order, folder IDs, names and members. */
const stage=document.getElementById('home-stage'),removeLayer=make('div');
removeLayer.id='goldy-home-remove-layer';removeLayer.hidden=true;stage.append(removeLayer);
const done=make('button',tr('✓ 完成','✓ Done'));done.type='button';done.className='goldy-edit-done';done.onclick=()=>exitRemoveMode();removeLayer.append(done);
const folderDialog=make('dialog');folderDialog.id='goldy-home-folder-dialog';document.body.append(folderDialog);
let editing=false,hold=null,drag=null,layoutFrame=0,suppressUntil=0,folderOpen=null,folderDrag=null,folderClickUntil=0;
const removeButtons=new Map(),folderTiles=new Map();
const asModule=id=>({id});
function normaliseLayout(raw,hidden){
 const used=new Set(),folderIds=new Set(),out=[];
 const valid=id=>moduleIds.has(id)&&!hidden.has(id)&&!used.has(id);
 for(const item of Array.isArray(raw)?raw:[]){
  if(!item||typeof item!=='object')continue;
  if(moduleIds.has(item.id)){if(valid(item.id)){used.add(item.id);out.push(asModule(item.id));}continue;}
  if(typeof item.id!=='string'||!/^folder-[a-z0-9-]{1,60}$/i.test(item.id)||folderIds.has(item.id)||!Array.isArray(item.members))continue;
  const members=[];for(const id of item.members){if(valid(id)){used.add(id);members.push(id);}}
  if(members.length===1)out.push(asModule(members[0]));
  else if(members.length>1){folderIds.add(item.id);out.push({id:item.id,name:String(item.name||'').trim().slice(0,40),members});}
 }
 for(const [id] of modules)if(valid(id)){used.add(id);out.push(asModule(id));}
 return out;
}
const getLayout=()=>normaliseLayout(read()?.homeLayout,hiddenIds());
const folderName=f=>f.name||tr('文件夹','Folder');
const tileFor=id=>moduleCard(id)||folderTiles.get(id);
function syncFolderTile(f){
 let tile=folderTiles.get(f.id);if(!tile){tile=cards.create('button');tile.type='button';tile.classList.add('goldy-home-folder');tile.dataset.folderId=f.id;tile.addEventListener('click',()=>{if(Date.now()>suppressUntil)showFolder(f.id)});folderTiles.set(f.id,tile);}
 const preview=make('span');preview.className='goldy-home-folder-preview';for(const id of f.members.slice(0,9)){const svg=moduleCard(id)?.querySelector('svg')?.cloneNode(true);if(svg){svg.removeAttribute('id');svg.setAttribute('aria-hidden','true');preview.append(svg);}}
 const label=make('span',folderName(f));label.className='go-label';tile.replaceChildren(preview,label);tile.setAttribute('aria-label',folderName(f));return tile;
}
function renderLayout(){
 const layout=getLayout(),shown=new Set(layout.filter(x=>!x.members).map(x=>x.id)),wanted=new Set(layout.filter(x=>x.members).map(x=>x.id));
 for(const [id,tile] of folderTiles)if(!wanted.has(id)){tile.remove();folderTiles.delete(id);}
 for(const [id] of modules){const tile=moduleCard(id);if(tile)tile.hidden=!shown.has(id);}
 // Move the original nodes, never clone or replace their original listeners.
 for(const item of layout){const tile=item.members?syncFolderTile(item):moduleCard(item.id);if(tile){tile.hidden=false;grid.append(tile);}}
 grid.append(button);
 // Hidden source nodes retain their existing route/icon state, but not grid cells.
 for(const [id] of modules){const tile=moduleCard(id);if(tile?.hidden)grid.append(tile);}
 if(editing)scheduleRemoveLayout();
}
function persistLayout(layout){return saveState({homeLayout:normaliseLayout(layout,hiddenIds())});}
function removeFolder(id){const layout=getLayout();const index=layout.findIndex(x=>x.id===id&&x.members);if(index<0)return;layout.splice(index,1,...layout[index].members.map(asModule));persistLayout(layout);}
function removeEntry(id){if(moduleIds.has(id))changeHidden(id,true);else removeFolder(id);}
function ensureMinus(id){
 if(removeButtons.has(id))return removeButtons.get(id);
 const minus=make('button');minus.type='button';minus.dataset.removeId=id;minus.onclick=e=>{e.preventDefault();e.stopPropagation();if(editing)removeEntry(id);};
 removeLayer.append(minus);removeButtons.set(id,minus);return minus;
}
function layoutRemoveButtons(){layoutFrame=0;if(!editing)return;
 const sr=stage.getBoundingClientRect(),hr=stage.querySelector(':scope > [data-goldy-header-anchor]')?.getBoundingClientRect(),navRect=document.getElementById('goldy-nav')?.getBoundingClientRect();
 const top=Math.max(sr.top,hr?.bottom||sr.top),bottom=Math.min(sr.bottom,navRect?.top||sr.bottom);
 const ids=new Set(getLayout().map(x=>x.id));
 for(const [id,minus] of removeButtons)if(!ids.has(id)){minus.remove();removeButtons.delete(id);}
 for(const item of getLayout()){
  const id=item.id,minus=ensureMinus(id),tile=tileFor(id),r=tile?.getBoundingClientRect();
  minus.setAttribute('aria-label',item.members?tr('解散 '+folderName(item),'Dissolve '+folderName(item)):tr('移除 '+modules.find(m=>m[0]===id)[1],'Remove '+modules.find(m=>m[0]===id)[2]));
  minus.hidden=!tile||tile.hidden||!r||!r.width||r.top<top-2||r.top+14>bottom||r.right<=sr.left||r.left>=sr.right||drag?.id===id;
  if(!minus.hidden){minus.style.left=Math.max(0,r.left-sr.left-9)+'px';minus.style.top=Math.max(0,r.top-sr.top-9)+'px';}
 }
 done.style.right='8px';done.style.top=Math.max(4,top-sr.top+3)+'px';
 if(editing)layoutFrame=requestAnimationFrame(layoutRemoveButtons);
}
function scheduleRemoveLayout(){if(editing&&!layoutFrame)layoutFrame=requestAnimationFrame(layoutRemoveButtons);}
function exitRemoveMode(){cancelHold();cancelDrag();editing=false;grid.removeAttribute('data-goldy-editing');removeLayer.hidden=true;for(const minus of removeButtons.values())minus.hidden=true;if(layoutFrame)cancelAnimationFrame(layoutFrame);layoutFrame=0;if(folderDialog.open)showFolder(folderOpen);}
function enterRemoveMode(){if(dialog.open)return;editing=true;grid.dataset.goldyEditing='1';removeLayer.hidden=false;done.textContent=tr('✓ 完成','✓ Done');scheduleRemoveLayout();}
function cancelHold(){if(hold)clearTimeout(hold.timer);hold=null;}
function entryOf(el){const tile=el?.closest?.('.go-card');if(!tile||tile.parentElement!==grid||tile.hidden||tile===button)return null;const id=tile.dataset.folderId||tile.dataset.mode;return getLayout().some(x=>x.id===id)?{tile,id}:null;}
function makeGhost(tile,host=document.body){const rect=tile.getBoundingClientRect(),ghost=tile.cloneNode(true);ghost.removeAttribute('id');ghost.removeAttribute('data-goldy-drag-source');ghost.removeAttribute('data-goldy-drop');ghost.className='goldy-home-drag-ghost';ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;ghost.style.width=rect.width+'px';ghost.style.height=rect.height+'px';ghost.style.left=rect.left+'px';ghost.style.top=rect.top+'px';const st=getComputedStyle(tile);ghost.style.background=st.background;ghost.style.color=st.color;ghost.style.borderRadius=st.borderRadius;host.append(ghost);return{ghost,rect};}
function clearTarget(){for(const x of grid.querySelectorAll('[data-goldy-drop]'))x.removeAttribute('data-goldy-drop');}
function startDrag(id,tile,x,y,pointerId){if(drag)return;const {ghost,rect}=makeGhost(tile);tile.dataset.goldyDragSource='1';drag={id,tile,ghost,pointerId,dx:x-rect.left,dy:y-rect.top,target:null,centerAt:0,merge:false,after:false};try{grid.setPointerCapture(pointerId)}catch{}scheduleRemoveLayout();}
function cancelDrag(){if(!drag)return;drag.tile.removeAttribute('data-goldy-drag-source');drag.ghost.remove();clearTarget();drag=null;}
function hit(x,y,id){for(const item of getLayout()){if(item.id===id)continue;const tile=tileFor(item.id),r=tile?.getBoundingClientRect();if(r&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)return {item,tile,r};}return null;}
function moveDrag(x,y){const d=drag;if(!d)return;d.ghost.style.left=x-d.dx+'px';d.ghost.style.top=y-d.dy+'px';const h=hit(x,y,d.id);
 clearTarget();if(!h){d.target=null;d.centerAt=0;d.merge=false;return;}
 const from=getLayout().find(x=>x.id===d.id);const center=!from?.members&&x>h.r.left+h.r.width*.22&&x<h.r.right-h.r.width*.22&&y>h.r.top+h.r.height*.20&&y<h.r.bottom-h.r.height*.20;
 if(d.target!==h.item.id||!center){d.centerAt=center?Date.now():0;d.merge=false;}else if(center&&!d.centerAt)d.centerAt=Date.now();
 d.target=h.item.id;d.after=x>h.r.left+h.r.width/2;d.merge=center&&Date.now()-d.centerAt>=420;h.tile.dataset.goldyDrop=center?'merge':'sort';
 // Scroll the existing home scroller if a drag reaches its usable edge.
 const sc=stage.querySelector('.v48-scroll'),nav=document.getElementById('goldy-nav')?.getBoundingClientRect(),sr=stage.getBoundingClientRect();
 if(sc){if(y>Math.min(sr.bottom,nav?.top||sr.bottom)-40)sc.scrollTop+=8;else if(y<sr.top+110)sc.scrollTop-=8;}
}
function finishDrag(x,y){if(!drag)return;moveDrag(x,y);const d=drag,layout=getLayout(),from=layout.find(x=>x.id===d.id),to=layout.find(x=>x.id===d.target);cancelDrag();suppressUntil=Date.now()+450;
 if(!from||!to)return;
 if(d.merge&&!from.members){
  const index=layout.indexOf(to),newId='folder-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
  if(to.members)to.members.push(from.id);else layout[index]={id:newId,name:'',members:[to.id,from.id]};
  layout.splice(layout.indexOf(from),1);
 }else{layout.splice(layout.indexOf(from),1);const pos=layout.indexOf(to);layout.splice(pos+(d.after?1:0),0,from);}
 persistLayout(layout);
}
grid.addEventListener('pointerdown',e=>{const item=entryOf(e.target);if(!item||e.button!==0||!e.isPrimary)return;cancelHold();if(editing){hold={id:e.pointerId,x:e.clientX,y:e.clientY,item,ready:true};return;}
 const p={id:e.pointerId,x:e.clientX,y:e.clientY,item};p.timer=setTimeout(()=>{if(hold!==p)return;enterRemoveMode();suppressUntil=Date.now()+900;p.ready=true;},500);hold=p;},true);
document.addEventListener('pointermove',e=>{if(drag?.pointerId===e.pointerId){e.preventDefault();moveDrag(e.clientX,e.clientY);}else if(hold?.id===e.pointerId&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>9){const p=hold;cancelHold();if(p.ready&&editing){e.preventDefault();startDrag(p.item.id,p.item.tile,p.x,p.y,p.id);moveDrag(e.clientX,e.clientY);}}},{capture:true,passive:false});
document.addEventListener('pointerup',e=>{if(hold?.id===e.pointerId)cancelHold();if(drag?.pointerId===e.pointerId)finishDrag(e.clientX,e.clientY);},true);
document.addEventListener('pointercancel',e=>{if(hold?.id===e.pointerId)cancelHold();if(drag?.pointerId===e.pointerId){cancelDrag();suppressUntil=Date.now()+450;}},true);
grid.addEventListener('touchmove',e=>{if(editing&&(drag||hold?.ready))e.preventDefault();},{passive:false});
grid.addEventListener('click',e=>{const item=entryOf(e.target);if(item&&(Date.now()<suppressUntil||(editing&&moduleIds.has(item.id)))){e.preventDefault();e.stopImmediatePropagation();}},true);
grid.addEventListener('contextmenu',e=>{if(entryOf(e.target)){e.preventDefault();cancelHold();enterRemoveMode();suppressUntil=Date.now()+450;}},true);
grid.addEventListener('keydown',e=>{if(entryOf(e.target)&&(e.key==='ContextMenu'||e.key==='F10'&&e.shiftKey)){e.preventDefault();enterRemoveMode();}},true);
document.addEventListener('pointerdown',e=>{if(editing&&!folderDialog.open&&!removeLayer.contains(e.target)&&!entryOf(e.target)&&!drag)exitRemoveMode();},true);
document.addEventListener('keydown',e=>{if(editing&&!folderDialog.open&&e.key==='Escape'){e.preventDefault();exitRemoveMode();}},true);
window.addEventListener('pagehide',exitRemoveMode);
function extractFromFolder(folderId,id,x,y){const layout=getLayout(),f=layout.find(q=>q.id===folderId&&q.members);if(!f||!f.members.includes(id))return;
 const pos=layout.indexOf(f);f.members=f.members.filter(m=>m!==id);const target=Number.isFinite(x)?hit(x,y,folderId)?.item:null;
 if(f.members.length===1)layout.splice(pos,1,asModule(f.members[0]));else if(!f.members.length)layout.splice(pos,1);
 const targetIndex=target?layout.findIndex(q=>q.id===target.id):-1;layout.splice(targetIndex>=0?targetIndex:Math.min(pos+1,layout.length),0,asModule(id));persistLayout(layout);
 if(getLayout().some(q=>q.id===folderId&&q.members))showFolder(folderId);else folderDialog.close();
}
function showFolder(id){const folder=getLayout().find(x=>x.id===id&&x.members);if(!folder){if(folderDialog.open)folderDialog.close();return;}
 folderOpen=id;const header=make('header'),name=make('input');name.type='text';name.maxLength=40;name.value=folderName(folder);name.setAttribute('aria-label',tr('文件夹名称','Folder name'));name.readOnly=false;
 const saveName=()=>{const layout=getLayout(),f=layout.find(x=>x.id===id);if(f?.members){f.name=name.value.trim().slice(0,40);persistLayout(layout);}};
 name.addEventListener('change',saveName);const close=make('button','×');close.type='button';close.setAttribute('aria-label',tr('关闭','Close'));close.onclick=()=>folderDialog.close();header.append(name,close);
 const cells=make('div');cells.className='goldy-folder-items';
 for(const mid of folder.members){const cell=make('div');cell.className='goldy-folder-cell';const launch=make('button');launch.type='button';launch.className='goldy-folder-item';launch.dataset.folderMember=mid;const original=moduleCard(mid),svg=original?.querySelector('svg')?.cloneNode(true),m=modules.find(q=>q[0]===mid);if(svg)launch.append(svg);launch.append(make('span',tr(m[1],m[2])));cell.append(launch);
 launch.onclick=()=>{if(Date.now()<folderClickUntil||editing)return;folderDialog.close();moduleCard(mid)?.click();};
 if(editing){const extract=make('button','−');extract.type='button';extract.className='goldy-folder-extract';extract.setAttribute('aria-label',tr('移出文件夹','Move out of folder'));extract.onclick=()=>extractFromFolder(id,mid);cell.append(extract);
 launch.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;const {ghost,rect}=makeGhost(launch,folderDialog);folderDrag={id:mid,pointerId:e.pointerId,ghost,dx:e.clientX-rect.left,dy:e.clientY-rect.top,x:e.clientX,y:e.clientY};try{launch.setPointerCapture(e.pointerId)}catch{}});
 launch.addEventListener('pointermove',e=>{const d=folderDrag;if(!d||d.pointerId!==e.pointerId)return;e.preventDefault();d.ghost.style.left=e.clientX-d.dx+'px';d.ghost.style.top=e.clientY-d.dy+'px';});
 launch.addEventListener('pointercancel',()=>{folderDrag?.ghost.remove();folderDrag=null;});
 launch.addEventListener('pointerup',e=>{const d=folderDrag;if(!d||d.pointerId!==e.pointerId)return;d.ghost.remove();folderDrag=null;folderClickUntil=Date.now()+450;const r=folderDialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){extractFromFolder(id,mid,e.clientX,e.clientY);return;}
 const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-folder-member]')?.dataset.folderMember;
 if(target&&target!==mid){const layout=getLayout(),f=layout.find(q=>q.id===id);f.members.splice(f.members.indexOf(mid),1);f.members.splice(f.members.indexOf(target),0,mid);persistLayout(layout);showFolder(id);}
 });
 }
 cells.append(cell);}
 const hint=make('p',editing?tr('拖出文件夹可恢复为首页模块；点击名称可重命名。','Drag out to restore a Home shortcut; edit the name to rename.'):tr('点击模块进入学习。','Tap a module to study.'));hint.className='goldy-folder-hint';folderDialog.replaceChildren(header,cells,hint);if(!folderDialog.open)folderDialog.showModal();
}
folderDialog.addEventListener('close',()=>{folderDrag?.ghost.remove();folderDrag=null;folderOpen=null;});

function open(){
 const old=read()?.choice||{},form=make('form');form.method='dialog';
 const title=make('h2',tr('自定义快捷入口','Custom shortcut')),close=make('button','×');close.type='button';close.className='goldy-shortcut-close';close.setAttribute('aria-label',tr('关闭','Close'));close.onclick=()=>dialog.close();
 const header=make('header');header.append(title,close);
 const module=make('select'),course=make('select'),type=make('select'),level=make('select');
 function field(name,select){const l=make('label',name);l.append(select);return l}
 const moduleField=field(tr('学习功能','Module'),module),courseField=field(tr('课程','Lesson'),course),typeField=field(tr('练习项目','Task'),type),levelField=field(tr('考试章节','Exam section'),level);
 for(const m of modules)module.add(new Option(en()?m[2]:m[1],m[0]));
 module.value=old.module||'listening';
 for(const g of window.WMClassGroups?.groups||[]){
  const mid=g.start,final=g.start+Math.floor((g.end-g.start+1)/2);
  level.add(new Option((en()?g.en:g.zh)+tr(' · 期中',' · Midterm'),String(mid)));
  level.add(new Option((en()?g.en:g.zh)+tr(' · 期末',' · Final'),String(final)));
 }
 function configure(initial=false){
  const m=module.value,skill=!!verbs[m],exam=m==='exam',previous=initial?old.lesson:course.value,previousType=initial?old.type:type.value;
  course.replaceChildren();type.replaceChildren();
  if(skill)course.add(new Option(tr('沿用当前学习范围','Current study scope'),''));
  for(const e of lessons){if(skill&&e.part&&e.part!==6){continue}course.add(new Option(lessonLabel(e),lessonKey(e)));}
  if([...course.options].some(o=>o.value===previous))course.value=previous;
  types.forEach((t,i)=>type.add(new Option(en()?enTypes[i]:(verbs[m]||'')+zhTypes[i],t)));
  if(types.includes(previousType))type.value=previousType;
  courseField.hidden=exam;typeField.hidden=!skill;levelField.hidden=!exam;
  course.disabled=exam;type.disabled=!skill;level.disabled=!exam;
  if(initial&&old.level)level.value=String(old.level);
 }
 module.onchange=()=>configure();configure(true);
 const hint=make('p',tr('保存后点击首页快捷键直接进入；长按或点击右上角小笔可重新设置。','Tap the saved shortcut to open it; hold or tap its pencil to edit.'));
 const save=make('button',tr('保存快捷入口','Save shortcut'));save.type='submit';save.className='goldy-shortcut-save';
 form.onsubmit=e=>{e.preventDefault();const c={module:module.value,lesson:course.value,type:type.value,level:level.value};if(target(c))persist(c);else alert(tr('请选择有效的学习任务','Please select a valid task'))};
 const custom=make('section');custom.append(moduleField,courseField,typeField,levelField,hint,save);moduleManager(form,header,custom);
 if(target(old)){const clear=make('button',tr('清除快捷设置','Remove shortcut'));clear.type='button';clear.className='goldy-shortcut-clear';clear.onclick=()=>persist(null);custom.append(clear)}
 dialog.replaceChildren(form);if(!dialog.open)dialog.showModal();
}
let timer=0,start=null,ignoreUntil=0;
const stop=()=>{clearTimeout(timer);timer=0;start=null};
button.addEventListener('pointerdown',e=>{if(e.button!==0)return;start={x:e.clientX,y:e.clientY};timer=setTimeout(()=>{ignoreUntil=Date.now()+1000;stop();open()},550)});
button.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>9)stop()});
for(const event of ['pointerup','pointercancel','pointerleave'])button.addEventListener(event,stop);
button.addEventListener('contextmenu',e=>{e.preventDefault();stop();ignoreUntil=Date.now()+600;open()});
button.addEventListener('keydown',e=>{if(e.key==='F10'&&e.shiftKey){e.preventDefault();open()}});
button.addEventListener('click',e=>{if(Date.now()<ignoreUntil)return;if(e.target.closest('.goldy-shortcut-edit')){open();return}const url=target(read()?.choice);if(url)location.href=url;else open()});
for(const event of ['goldy:languagechange','goldy-learning-sync-status','pageshow'])window.addEventListener(event,render);
window.addEventListener('storage',e=>{if(!e.key||e.key===KEY)render()});
render();
})();
