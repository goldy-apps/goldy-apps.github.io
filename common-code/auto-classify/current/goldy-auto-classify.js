/* Goldy shared classification: local suggestions only; no writes before explicit review. */
(function(root){'use strict';
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().trim();
const lex=[
 ['账单|缴费|bills?|invoice|utilities','电费|水费|燃气费|网费|电话费|账单|缴费|发票|invoice|electricity bill|utility bill|water bill|receipt|bill'],
 ['租房|房租|housing|rent','房租|租房|租约|续租|房东|租客|rent|lease|landlord|tenancy'],
 ['记账|财务|收支|accounts?|finance','记账|花了|支出|收入|工资|付款|消费|退款|转账|expense|salary|income|payment|bank statement'],
 ['约会|dates?|dating','约会|约见|相亲|date night|dating|romantic date'],
 ['通讯录|联系人|contacts?','电话号码|联系方式|联系人|通讯录|手机号|phone number|contact details|vcard'],
 ['日程|行程|schedule|calendar','日程|行程|预约|会议安排|行程单|schedule|appointment|itinerary|calendar'],
 ['待办事项|待办|todo|to-do|tasks?','待办|任务清单|todo|to-do|task list|checklist'],
 ['工作记录|工作|work','工作|会议|同事|客户|上班|排班|报告|项目|work|meeting|client|roster|project'],
 ['学习记录|学习|study|education','学习|课程|课堂|单词|复习|作业|英语|考试|study|lesson|vocabulary|homework|exam'],
 ['生活日记|日记|diary|journal','日记|心情|感受|今天很开心|日常生活|diary|journal|my feelings'],
 ['灵感笔记|灵感|ideas?','灵感|构思|创意|新想法|idea|brainstorm|inspiration'],
 ['美食|食物|food|meals?','美食|餐厅|菜谱|食物|晚餐|food|recipe|restaurant|dinner|meal'],
 ['风景|旅行|旅游|landscape|travel','风景|旅行|旅游|山川|海滩|landscape|travel|beach|mountain|scenery'],
 ['宠物|猫|狗|pets?','宠物|小猫|小狗|猫咪|狗狗|pet|kitten|puppy|cat|dog'],
 ['人物|家人|家庭|family|people','人物|全家福|家人|家庭|family|portrait|people'],
 ['截图|screenshots?','截图|截屏|screenshot|screen shot|screen capture'],
 ['证件|合同|文档|documents?','证件|合同|护照|签证|文档|身份证|passport|contract|visa|document'],
 ['车辆|汽车|cars?','车辆|汽车|车牌|rego|vehicle|car registration']
 ];
const contains=(text,word)=>{if(!word)return false; if(/^[a-z0-9 _-]+$/.test(word)){const pattern=word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return new RegExp('(?:^|[^a-z0-9])'+pattern+'(?:$|[^a-z0-9])','i').test(text)}return text.includes(word)};
const matchesName=(name,pattern)=>pattern.split('|').some(p=>new RegExp('^(?:'+p+')$','i').test(name));
function suggest(text,categories){const hay=norm(text).replace(/[_-]+/g,' '), scored=[];if(!hay)return null;
 for(const c of categories){const names=[c.name,...(c.aliases||[])].map(norm).filter(Boolean);if(!names.length)continue;let score=0,evidence=[];for(const n of names){if(n.length>=2&&contains(hay,n)){score=Math.max(score,8);evidence.push(n)}for(const [pattern,terms] of lex){if(!matchesName(n,pattern))continue;const hit=terms.split('|').filter(w=>contains(hay,w));if(hit.length){score=Math.max(score,4+Math.min(3,hit.length));evidence.push(...hit)}}}if(score>=5)scored.push({target:c.id,score,evidence:[...new Set(evidence)].slice(0,4)})}
 scored.sort((a,b)=>b.score-a.score);if(!scored.length||(scored[1]&&scored[0].score-scored[1].score<2))return null;return scored[0];}
// Declined suggestions are keyed by content revision + target, separately from the original records.
function signature(row){return JSON.stringify([String(row.id),String(row.target),String(row.revision??'')])}
function declined(key){try{const a=JSON.parse(root.localStorage.getItem(key)||'[]');return new Set(Array.isArray(a)?a:[])}catch{return new Set()}}
function remember(key,rows){if(!rows.length)return;try{const set=declined(key);for(const r of rows)set.add(signature(r));root.localStorage.setItem(key,JSON.stringify([...set].slice(-10000)))}catch{}}
function filterDeclined(key,rows){const set=declined(key);return rows.filter(r=>!set.has(signature(r)))}
function el(tag,cls,txt){const n=root.document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
// No default selections. All controls are keyboard accessible and group targets are existing IDs.
function review({rows,categories,lang='zh',apply,onDecline,onClose,preview,photo=false}){const tr=(z,e)=>lang==='en'?e:z;const d=el('dialog','goldy-ac-dialog');d.setAttribute('aria-label',tr('自动归类提醒','Auto-classification review'));const head=el('div','goldy-ac-head'),h=el('h2','',tr('自动归类提醒','Auto-classification review')),x=el('button','goldy-ac-close','×');x.type='button';x.setAttribute('aria-label',tr('关闭','Close'));head.append(h,x);d.append(head,el('p','goldy-ac-copy',photo?tr('以下照片已识别出可能的相册，是否自动归类？','Suggested albums for these photos. Apply selected suggestions?'):tr('以下记事已识别出可能的分类，是否自动归类？','Suggested categories for these notes. Apply selected suggestions?')));
 const pickAll=el('label','goldy-ac-all'),all=el('input');all.type='checkbox';pickAll.append(all,el('span','',tr('全选','Select all')));d.append(pickAll);const list=el('div','goldy-ac-list'),pairs=[],releases=[];d.append(list);
 for(const c of categories){const group=rows.filter(r=>r.target===c.id);if(!group.length)continue;const title=el('h3','goldy-ac-group');title.append(el('span','',c.name),el('small','',String(group.length)+tr(' 项',' items')));list.append(title);for(const r of group){const label=el('label','goldy-ac-row'),box=el('input');box.type='checkbox';box.checked=false;label.append(box);if(preview){const p=preview(r);if(p?.element){label.append(p.element);if(p.release)releases.push(p.release)}}const content=el('span','goldy-ac-text');content.append(el('span','goldy-ac-title',r.title),el('small','',r.reason||''));label.append(content);list.append(label);pairs.push([r,box])}}
 const footer=el('div','goldy-ac-footer'),no=el('button','',tr('否，不自动归类','No, do not classify')),yes=el('button','goldy-ac-primary',tr('确认归类（0）','Classify selected (0)')),status=el('p','goldy-ac-status');status.setAttribute('role','status');no.type=yes.type='button';footer.append(no,yes);d.append(status,footer);let busy=false,finished=false;const update=()=>{const count=pairs.filter(([,b])=>b.checked).length;all.checked=count>0&&count===pairs.length;all.indeterminate=count>0&&count<pairs.length;yes.disabled=!count||busy;yes.textContent=tr('确认归类（'+count+'）','Classify selected ('+count+')')};all.onchange=()=>{for(const [,b] of pairs)b.checked=all.checked;update()};for(const [,b] of pairs)b.onchange=update;update();
 const finish=()=>{if(d.open)d.close();else cleanup()};function cleanup(){if(finished)return;finished=true;for(const r of releases)try{r()}catch{}d.remove();onClose?.()};d.addEventListener('close',cleanup,{once:true});d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});x.onclick=()=>{if(!busy)finish()};no.onclick=()=>{if(busy)return;onDecline?.(rows);finish()};yes.onclick=async()=>{if(busy)return;const chosen=pairs.filter(([,b])=>b.checked).map(([r])=>r);if(!chosen.length)return;busy=true;yes.disabled=no.disabled=x.disabled=all.disabled=true;for(const [,b] of pairs)b.disabled=true;status.textContent=tr('正在归类…','Applying…');try{const result=await apply(chosen);const done=new Set(result?.applied||[]);onDecline?.(pairs.filter(([r,b])=>!b.checked).map(([r])=>r));if(done.size===chosen.length){finish();return}status.textContent=tr('部分记录未归类（可能已修改或目标已删除），请关闭后重新识别。','Some items changed or their category was removed. Close and scan again.');for(const [r,b] of pairs){b.checked=false;b.disabled=done.has(r.id)}yes.disabled=true;no.disabled=true;all.disabled=true;x.disabled=false;busy=false}catch(e){status.textContent=tr('归类失败，请重试。','Classification failed. Try again.');busy=false;no.disabled=x.disabled=all.disabled=false;for(const [,b] of pairs)b.disabled=false;update()}};
 root.document.body.append(d);d.showModal();return d;
}
// On-device optional native OCR; unsupported browsers do not pretend that OCR ran.
async function imageInfo(blob){if(!blob||typeof root.createImageBitmap!=='function')return null;let bmp;try{bmp=await root.createImageBitmap(blob,{resizeWidth:96,resizeHeight:96,resizeQuality:'low'});const canvas=root.document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return null;ctx.drawImage(bmp,0,0,32,32);const a=ctx.getImageData(0,0,32,32).data,grid=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++){let r=0,g=0,b=0;for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){const i=((y*4+dy)*32+x*4+dx)*4;r+=a[i];g+=a[i+1];b+=a[i+2]}grid.push(r/4080,g/4080,b/4080)}let text='';if(typeof root.TextDetector==='function'){try{let large;try{large=await root.createImageBitmap(blob,{resizeWidth:1200,resizeHeight:1200,resizeQuality:'medium'});const res=await new root.TextDetector().detect(large);text=res.map(x=>x.rawValue||'').join(' ')}finally{large?.close?.()}}catch{}}return {grid,text}}catch{return null}finally{bmp?.close?.()}}
function visualMatch(info,examples){if(!info?.grid?.length)return null;const best=new Map();for(const e of examples){if(!e.info?.grid||e.info.grid.length!==info.grid.length)continue;const dist=info.grid.reduce((n,x,i)=>n+Math.abs(x-e.info.grid[i]),0)/info.grid.length;best.set(e.target,Math.min(dist,best.get(e.target)??1))}const ranked=[...best].sort((a,b)=>a[1]-b[1]);return ranked[0]&&ranked[0][1]<.025&&(!ranked[1]||ranked[1][1]-ranked[0][1]>.025)?{target:ranked[0][0],distance:ranked[0][1]}:null}
const api={suggest,signature,filterDeclined,remember,review,imageInfo,visualMatch};root.GoldyAutoClassify=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
