/* GA-ME / GA-SETTINGS — shared shortcut and responsive typography candidate. */
(()=>{'use strict';if(window.GoldyDisplaySettings)return;
const defs=[
 ['share','分享软件','Share','M12 15V3 M8 7l4-4 4 4 M7 10H5v11h14V10h-2'],
 ['account','账号管理','Account','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a8 8 0 0 1 16 0v2'],
 ['theme','主题设置','Theme','M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-4h-1a2 2 0 0 1 0-4h3a5 5 0 0 0 0-10z M7 11h.01 M9 7h.01 M14 7h.01'],
 ['language','语言设置','Language','M3 5h12 M9 3v2 M13 5c-1 6-5 10-10 12 M5 9c2 4 4 6 8 8 M14 21l4-10 4 10 M16 18h4'],
 ['install','添加桌面','Install','M7 2h10v20H7z M11 19h2'],
 ['security','数据安全','Security','M12 3l8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6z M8 12l3 3 5-6'],
 ['cache','清理缓存','Cache','M4 13l8-9a2 2 0 0 1 3 0l6 6a2 2 0 0 1 0 3l-7 8H8l-4-4a3 3 0 0 1 0-4z M9 8l9 9 M14 21h8'],
 ['about','关于软件','About','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 11v5 M12 8h.01'],
 ['speed','朗读语速','Speed','M3 9h4l5-5v16l-5-5H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14'],
 ['font','字号设置','Text size','M3 19l5-14 5 14 M5 14h6 M15 19l3-9 3 9 M16 16h4']];
const keys=defs.map(x=>x[0]),defaults=['share','account'];
const clamp=v=>Number.isFinite(Number(v))?Math.min(150,Math.max(80,Math.round(Number(v)/10)*10)):100;
function normalise(raw,allowed=keys){const arr=Array.isArray(raw)?raw:[];const out=[];for(const k of arr.slice(0,2))if(allowed.includes(k)&&!out.includes(k))out.push(k);for(const k of [...defaults,...allowed])if(allowed.includes(k)&&!out.includes(k)&&out.length<2)out.push(k);return out}
function swap(raw,slot,id,allowed=keys){const next=normalise(raw,allowed);if(![0,1].includes(slot)||!allowed.includes(id)||next.length!==2)return next;const other=next.indexOf(id);if(other>=0&&other!==slot)next[other]=next[slot];next[slot]=id;return next}
function mount(opt){
 if(!opt||!/^[a-z][a-z0-9-]{0,39}$/.test(opt.app))throw Error('Invalid app');
 const key='goldy.display.v1.'+opt.app,allowed=defs.filter(d=>typeof opt.actions?.[d[0]]==='function'||d[0]==='font').map(d=>d[0]);
 const zh=()=>!String(opt.lang?.()||document.documentElement.lang).startsWith('en'),tr=(z,e)=>zh()?z:e;
 const read=()=>{try{const x=JSON.parse(localStorage.getItem(key)||'{}');return {size:clamp(x.size??100),slots:normalise(x.slots,allowed)}}catch{return {size:100,slots:normalise(null,allowed)}}};
 let state=read(),active=0,view='',dialog=null,parentOpen=null,header=null,observer=null,queued=false;
 const write=next=>{try{localStorage.setItem(key,JSON.stringify(next));state=next;return true}catch{alert(tr('设置未能保存，请重试','Could not save settings. Please retry.'));return false}};
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
 const def=id=>defs.find(d=>d[0]===id),label=id=>{const d=def(id);return d?d[zh()?1:2]:id};
 function icon(id){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',def(id)?.[3]||'M12 3v18 M3 12h18');s.append(p);return s}
 function applySize(){const r=document.documentElement;r.style.setProperty('--goldy-font-scale',String(state.size/100));r.style.setProperty('--goldy-font-percent',state.size+'%');if(state.size===100)delete r.dataset.goldyTextSize;else r.dataset.goldyTextSize=String(state.size);opt.applySize?.(state.size);window.dispatchEvent(new CustomEvent('goldy:display-size',{detail:{size:state.size}}))}
 function chooseSize(v){if(write({...state,size:clamp(v)})){applySize();updateSizePreview()}}
 function setSlot(i,id){if(write({...state,slots:swap(state.slots,i,id,allowed)})){syncHeader();drawEditor()}}
 const invoke=id=>{if(id==='font'){open('font');return}opt.actions?.[id]?.()};
 function syncHeader(){
  if(!opt.isHome?.())return;
  const h=document.querySelector('[data-goldy-header-anchor] > #goldy-onboarding');if(!h)return;
  const buttons=[h.querySelector('#goldy-header-share'),h.querySelector('#goldy-header-account')];if(buttons.some(b=>!b))return;
  if(!header||header.h!==h){header={h,buttons,markup:buttons.map(b=>b.innerHTML),native:buttons.map(b=>b.onclick),labels:buttons.map(b=>b.getAttribute('aria-label'))};}
  if(document.body.classList.contains('goldy-language-required'))return;
  for(let i=0;i<2;i++){const b=buttons[i],id=state.slots[i],nativeIndex=defaults.indexOf(id);
   if(!id)continue;
   if(b.dataset.goldyShortcut!==id){if(nativeIndex>=0)b.innerHTML=header.markup[nativeIndex];else b.replaceChildren(icon(id));b.dataset.goldyShortcut=id;}
   if(id!==defaults[i]){b.setAttribute('aria-label',label(id));b.title=label(id);b.disabled=id==='account'&&!window.GoldyAccount?.available;}else{b.setAttribute('aria-label',label(id));b.title=label(id);if(id==='account')b.disabled=!window.GoldyAccount?.available;else b.disabled=false;}
  }
 }
 function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;syncHeader()})}
 function observe(){if(observer||!document.body)return;observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});schedule()}
 document.addEventListener('click',e=>{
  if(!opt.isHome?.()||!header||document.body.classList.contains('goldy-language-required'))return;
  if(document.body.classList.contains('goldy-guide-open')){if(header.buttons.some(b=>b.contains(e.target))){e.preventDefault();e.stopImmediatePropagation()}return;}
  const i=header.buttons.findIndex(b=>b.contains(e.target));if(i<0)return;const id=state.slots[i];if(id===defaults[i])return;
  e.preventDefault();e.stopImmediatePropagation();const n=defaults.indexOf(id);
  if(n>=0&&header.native[n])header.native[n].call(header.buttons[n],e);else invoke(id);
 },true);
 function headerPreview(editable){
  const real=document.querySelector('[data-goldy-header-anchor] > #goldy-onboarding'),box=el('div','gds-header-preview');
  const img=real?.querySelector('.goldy-header-logo')?.cloneNode(true)||el('img');img.removeAttribute('id');img.alt='';if(!img.src&&opt.logo)img.src=opt.logo;
  const name=el('strong','gds-brand',opt.brand?.()||real?.querySelector('.goldy-header-brand')?.textContent||opt.app);
  const icons=el('div','gds-header-icons');state.slots.forEach((id,i)=>{const b=el('button','gds-slot');b.type='button';b.append(icon(id));b.setAttribute('aria-label',label(id));b.disabled=!editable;if(editable){b.setAttribute('aria-pressed',String(active===i));b.onclick=()=>{active=i;drawEditor()}}icons.append(b)});
  const gear=el('span','gds-fixed');const existing=real?.querySelector('#goldy-header-settings svg');if(existing)gear.append(existing.cloneNode(true));else gear.textContent='⚙';icons.append(gear);
  const langs=el('div','gds-languages');for(const [z,k] of [['简体中文','zh'],['English','en']]){const s=el('span','',z);s.dataset.selected=String(k===(zh()?'zh':'en'));langs.append(s)}box.append(img,name,icons,langs);return box
 }
 function ensure(){if(dialog)return;dialog=el('dialog','gds-dialog');dialog.id='goldy-display-settings-dialog';dialog.addEventListener('cancel',()=>{view='';parentOpen=null});document.body.append(dialog)}
 function frame(title){dialog.replaceChildren();const h=el('header','gds-title'),back=el('button','gds-back','‹'),x=el('button','gds-close','×');back.type=x.type='button';back.setAttribute('aria-label',tr('返回','Back'));x.setAttribute('aria-label',tr('关闭','Close'));back.onclick=()=>{dialog.close();view='';const parent=parentOpen;parentOpen=null;parent?.()};x.onclick=()=>{dialog.close();view='';parentOpen=null};h.append(back,el('h2','',title),x);dialog.append(h)}
 function drawEditor(){frame(tr('首页快捷键','Home shortcuts'));dialog.append(headerPreview(true));const grid=el('div','gds-options');for(const d of defs){if(!allowed.includes(d[0]))continue;const b=el('button','gds-option');b.type='button';b.setAttribute('aria-pressed',String(state.slots[active]===d[0]));b.setAttribute('aria-label',label(d[0]));b.append(icon(d[0]),el('span','gds-label',label(d[0])));if(state.slots[active]===d[0])b.append(el('span','gds-check','✓'));b.onclick=()=>setSlot(active,d[0]);grid.append(b)}dialog.append(grid)}
 const samples=[['classroom','魔法课堂','Classroom'],['match','魔法配对','Match'],['practice','魔法练习','Practice'],['exam','魔法考试','Exam'],['listening','听力训练','Listening'],['speaking','口语训练','Speaking'],['reading','阅读训练','Reading'],['writing','写作训练','Writing']];
 function updateSizePreview(){if(view!=='font'||!dialog)return;const output=dialog.querySelector('output');if(output)output.textContent=state.size+'%';const input=dialog.querySelector('input[type=range]');if(input&&Number(input.value)!==state.size)input.value=String(state.size);const p=dialog.querySelector('.gds-size-preview');if(p)p.style.setProperty('--goldy-preview-scale',String(state.size/100))}
 function drawSize(){frame(tr('字号设置','Text size'));const out=el('output','gds-value',state.size+'%'),slider=el('input','gds-range');slider.type='range';slider.min='80';slider.max='150';slider.step='10';slider.value=String(state.size);slider.setAttribute('aria-label',tr('字号设置','Text size'));slider.oninput=()=>chooseSize(slider.value);const marks=el('div','gds-marks');marks.append(el('span','',tr('较小','Smaller')),el('span','',tr('较大','Larger')));const preview=el('div','gds-size-preview');preview.append(headerPreview(false));const grid=el('div','gds-sample-grid');for(const [id,z,e] of samples){const b=el('div','gds-sample-card');const real=document.querySelector('#goldy-home-skills [data-mode="'+id+'"] svg');if(real)b.append(real.cloneNode(true));else b.append(icon(({classroom:'about',match:'share',practice:'theme',exam:'security',listening:'speed',speaking:'speed',reading:'language',writing:'theme'})[id]));b.append(el('span','',tr(z,e)));grid.append(b)}preview.append(grid);const reset=el('button','gds-reset',tr('恢复默认字号','Reset text size'));reset.type='button';reset.onclick=()=>chooseSize(100);dialog.append(out,slider,marks,preview,reset,el('p','gds-note',tr('调整后自动保存','Changes are saved automatically')));updateSizePreview()}
 function open(which,parent){ensure();view=which;parentOpen=parent||null;if(which==='shortcuts'){active=0;drawEditor()}else drawSize();if(!dialog.open)dialog.showModal()}
 function mountSettings(host,reopen){if(!host)return;let section=host.querySelector('[data-goldy-display-menu]');if(!section){section=el('section','gds-settings-menu');section.dataset.goldyDisplayMenu='';host.append(section)}section.replaceChildren();for(const [id,z,e] of [['shortcuts','首页快捷键','Home shortcuts'],['font','字号设置','Text size']]){const b=el('button','gds-menu-row');b.type='button';b.append(icon(id==='font'?'font':'theme'),el('span','',tr(z,e)),el('span','gds-chevron','›'));b.onclick=()=>{host.close?.();open(id,reopen)};section.append(b)}}
 for(const evt of ['goldy:languagechange','pageshow'])window.addEventListener(evt,()=>{syncHeader();if(dialog?.open){if(view==='shortcuts')drawEditor();else if(view==='font')drawSize()}});
 window.addEventListener('storage',e=>{if(e.key===key){state=read();applySize();syncHeader()}});
 applySize();observe();return {open,mountSettings,refresh:syncHeader,read:()=>({...state,slots:[...state.slots]})}
}
window.GoldyDisplaySettings={mount,clamp,normalise,swap};
})();
