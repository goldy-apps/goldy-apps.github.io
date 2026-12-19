/* Goldy Apps single public entry. The current manifest is the sole dependency list. */
(()=>{'use strict';
 const entry=document.currentScript;
 if(window.GoldyChromeReady)return;
 const base=new URL('.',entry.src), config={...entry.dataset};
 const local=config.accountMode==='local';
 const owned=url=>{const u=new URL(url,location.origin);if(u.origin!==location.origin||!/^\/(english\/shared\/|common-code\/)/.test(u.pathname))throw Error('Unsupported shared dependency: '+u.pathname);return u};
 const normalized=url=>owned(url).pathname;
 const findExisting=(tag,attr,url)=>[...document.querySelectorAll(tag+'['+attr+']')].find(el=>new URL(el.getAttribute(attr),document.baseURI).pathname===normalized(url));
 const fail=err=>{
  console.error('[Goldy Chrome]',err);document.body.dataset.goldyChromeState='error';
  const anchor=document.querySelector('[data-goldy-header-anchor]');
  if(anchor&&!document.getElementById('goldy-onboarding')){
   const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent='公共组件暂未加载，请刷新重试。 / Shared components unavailable. Please reload.';anchor.append(notice);
  }
  return {ok:false,error:String(err)};
 };
 async function run(){
  if(!['local','enabled'].includes(config.accountMode))throw Error('Explicit data-account-mode is required');
  if(!config.app||!config.brand||!config.logo||!config.contentRoot)throw Error('Missing application parameters');
  if(document.querySelector('#goldy-onboarding')||window.GoldyOnboarding)throw Error('Remove previous header scripts before using loader');
  document.body.dataset.goldyChromeState='loading';
  const response=await fetch(new URL('manifest.json',base),{cache:'no-cache',credentials:'same-origin'});
  if(!response.ok)throw Error('Manifest HTTP '+response.status);
  const manifest=await response.json(), recipe=manifest.integration;
  if(!recipe?.authoritative||!Array.isArray(recipe.stylesInOrder)||!Array.isArray(recipe.deferredScriptsInOrder))throw Error('Invalid dependency manifest');
  const revision=String(manifest.dependencyRevision||manifest.version);
  const url=path=>{const u=owned(path);u.searchParams.set('goldy-rev',revision);return u.href};
  const marker=document.querySelector('[data-goldy-local-css]');
  const styles=recipe.stylesInOrder.map(path=>new Promise((resolve,reject)=>{
   if(findExisting('link','href',path)){reject(Error('Duplicate shared stylesheet: '+path));return}
   const el=document.createElement('link');el.rel='stylesheet';el.href=url(path);
   el.onload=resolve;el.onerror=()=>reject(Error('Stylesheet unavailable: '+path));
   if(marker&&marker.parentNode===document.head)document.head.insertBefore(el,marker);else document.head.append(el);
  }));
  await Promise.all(styles);
  for(const item of recipe.deferredScriptsInOrder){
   if(!item.path)continue;
   if(item.role==='shared-account'&&local)continue;
   if(item.role==='main-navigation-spacing'&&!document.querySelector('[data-goldy-main-nav]'))continue;
   const existing=findExisting('script','src',item.path);
   // Existing business code may need the canonical time API before its adapter initializes.
   if(existing&&item.role==='header-and-cloned-title-fit'&&existing.hasAttribute('data-goldy-preloaded')&&window.GoldyTime)continue;
   if(existing)throw Error('Duplicate shared script: '+item.path);
   await new Promise((resolve,reject)=>{
    const el=document.createElement('script');el.async=false;el.src=url(item.path);
    if(item.role==='shared-header')for(const [key,value] of Object.entries(config))el.dataset[key]=value;
    el.onload=()=>{if(item.role==='shared-header'&&!window.GoldyOnboarding){reject(Error('Header did not initialize'));return}resolve()};
    el.onerror=()=>reject(Error('Script unavailable: '+item.path));document.head.append(el);
   });
  }
  document.body.dataset.goldyChromeState='ready';document.body.dataset.goldyChromeRevision=revision;
  document.dispatchEvent(new CustomEvent('goldy:chrome-ready',{detail:{revision}}));
  return {ok:true,revision};
 }
 window.GoldyChromeReady=run().catch(fail);
})();
