(()=>{'use strict';
const key='goldy.website.interface-language',frame=document.getElementById('website-home-frame');
const rows=[["english","魔法英语","Magic English","/english/"],["drive","魔法云盘","Magic Drive","/drive/"],["ledger","魔法记账本","Magic Ledger","/ledger/"],["destiny","魔法命理","Magic Destiny","/destiny/"],["memory","魔法记忆","Magic Memory","/memory/"],["world","魔法世界","Magic World","/world/"],["mail","魔法邮箱","Magic Mail","/mail/"],["marketing","魔法营销","Magic Marketing","/marketing/"],["period","魔法生理期","Magic Period","/period/"]];
const paths={"english":"M3 5h7a2 2 0 0 1 2 2v14a3 3 0 0 0-3-3H3zM21 5h-7a2 2 0 0 0-2 2v14a3 3 0 0 1 3-3h6z","drive":"M6 18h12a4 4 0 0 0 0-8h-1a5 5 0 0 0-10-1 4.5 4.5 0 0 0-1 9z","ledger":"M4 5h15v15H4zM7 2v6M16 2v6M8 12h7M8 16h7","destiny":"M12 2l2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7z","memory":"M5 3h14v18H5zM8 3v18M11 8h5M11 12h5M11 16h4","world":"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2c-6 6-6 14 0 20M12 2c6 6 6 14 0 20","mail":"M3 5h18v14H3zM3 5l9 8 9-8","marketing":"M3 7h18v14H3zM8 7V3h8v4M3 12h18M10 12v3h4v-3","period":"M12 12c-8-1-8-9-3-9 2 0 3 3 3 5 0-2 1-5 3-5 5 0 5 8-3 9zM12 12c8-3 12 4 7 6-3 1-5-2-7-6zM12 12c-8-3-12 4-7 6 3 1 5-2 7-6zM12 12v9","terms":"M6 3h9l4 4v14H6zM9 12h7M9 16h7","privacy":"M12 2l8 4v6c0 5-8 10-8 10s-8-5-8-10V6zM9 12l2 2 4-4"};
window.GoldySharedHomeMenu={rows,lowerRows:rows,icons:Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,'<path d="'+v+'"/>'])),open:id=>{const item=rows.find(r=>r[0]===id);if(item)location.href=item[3]},messages:{zh:'欢迎来到金耀系列应用！',en:'Welcome to Goldy Apps!'},summary:()=>[['工作类 APP','Work Apps',3],['学习类 APP','Learning Apps',2],['生活类 APP','Life Apps',4]]};
function send(lang){if(frame)frame.contentWindow?.postMessage({type:'goldy-shared-home-language',lang},location.origin)}
function apply(lang){if(!['zh','en'].includes(lang))return;const target=lang==='zh'?'zh-CN':'en';if(document.documentElement.lang!==target)document.documentElement.lang=target;document.querySelectorAll('[data-zh][data-en]').forEach(el=>{const value=el.dataset[lang];if(el.textContent!==value)el.textContent=value});send(lang);return true}
window.GoldyOnboardingAdapter={set:apply,restore:apply,afterRender:apply,openSettings(){window.GoldyOnboarding?.openTheme?.()}};

/* Website-only connection to the current canonical English home. No stored data reset. */
if(frame){
 const status=document.getElementById('website-home-status'),scene=document.getElementById('website-home-scene');
 let timer=0,lastScene='',lastPalette='',pendingPalette='',lastHeight=0,ready=false;
 const lang=()=>localStorage.getItem(key)==='en'?'en':'zh';
 function syncPalette(){const api=window.GoldyOnboarding;if(!pendingPalette||pendingPalette===lastPalette||typeof api?.setTheme!=='function')return;api.setTheme(pendingPalette);lastPalette=pendingPalette}
 function request(){if(!ready)return;send(lang());frame.contentWindow?.postMessage({type:'goldy-shared-home-request'},location.origin);syncPalette()}
 function fail(){ready=false;scene.dataset.failed='1';delete scene.dataset.ready;status.hidden=false;status.textContent='共享首页暂未加载 / Shared homepage unavailable';clearTimeout(timer)}
 function timeout(){if(ready)return;/* A slow source is not a failed source; keep the frame mounted to permit late geometry. */status.hidden=false}
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
  const d=e.data;if(!d||typeof d!=='object')return;
  if(d.type==='goldy-shared-home-ready'){ready=true;delete scene.dataset.failed;scene.dataset.ready='1';clearTimeout(timer);status.hidden=true;request();return}
  if(d.type==='goldy-shared-home-error'){fail();return}
  if(d.type==='goldy-shared-home-scene'){
   if(typeof d.image==='string'&&/^\/english\/v39-scene-[a-z-]+\.webp$/.test(d.image)&&lastScene!==d.image){lastScene=d.image;document.body.style.setProperty('--website-scene-image',"url('"+d.image+"')");document.body.dataset.websiteSceneReady='1'}
   if(typeof d.palette==='string'&&d.palette){pendingPalette=d.palette;syncPalette()}
  }
  if(d.type==='goldy-shared-home-size'&&Number.isFinite(d.height)&&d.height>0&&d.height<10000){const height=Math.ceil(d.height);if(height!==lastHeight){lastHeight=height;frame.style.height=height+'px'}}
 });
 document.addEventListener('goldy:chrome-ready',()=>{syncPalette();request()});
 window.addEventListener('pageshow',()=>{if(ready)request()});
 frame.addEventListener('load',()=>{if(ready)request()});
 // Reset only the host's transient connection state; never delete preferences or caches belonging to other apps.
 delete scene.dataset.ready;delete scene.dataset.failed;delete document.body.dataset.websiteSceneReady;document.body.style.removeProperty('--website-scene-image');frame.style.removeProperty('height');status.hidden=false;
 frame.src='/english/shared-home.html?app=website&v=20261218-1416';
 timer=setTimeout(timeout,15000);
}

const account=document.getElementById('website-account'),status=document.getElementById('website-account-status');
if(account){const ready=()=>{const enabled=!!window.GoldyOnboarding?.openAccount&&!!window.GoldyAccount?.available;account.disabled=!enabled;status.textContent=enabled?'Goldy Account':'统一账号暂不可用 / Goldy Account unavailable'};account.onclick=()=>window.GoldyOnboarding?.openAccount?.();document.addEventListener('goldy:chrome-ready',ready);window.addEventListener('pageshow',ready);setTimeout(ready,10000)}
apply(localStorage.getItem(key)||'zh');
// Website-owned public resource cache. Never replace an existing unrelated root worker.
if('serviceWorker' in navigator&&window.isSecureContext){
 const announce=()=>window.dispatchEvent(new Event('goldy:website-cache-ready'));
 const register=async()=>{try{const existing=await navigator.serviceWorker.getRegistration('/');const worker=existing&&(existing.active||existing.waiting||existing.installing);if(worker&&new URL(worker.scriptURL).pathname!=='/goldy-website-cache-sw.js')return;const reg=await navigator.serviceWorker.register('/goldy-website-cache-sw.js',{scope:'/',updateViaCache:'none'});const watch=w=>{if(!w)return;if(w.state==='activated')announce();else w.addEventListener('statechange',()=>{if(w.state==='activated')announce()})};watch(reg.active);watch(reg.installing);watch(reg.waiting);reg.addEventListener('updatefound',()=>watch(reg.installing));navigator.serviceWorker.ready.then(announce,()=>{});}catch(e){console.warn('[Goldy website cache]',e)}};
 void register();
}

})();