/* English consumer adapter, never loaded by a shared-home host. */
(()=>{'use strict';
 if(document.body.hasAttribute('data-goldy-shared-home'))return;
 const headerScript=document.querySelector('script[data-app="english"][src*="/shared/chrome/current/goldy-header.js"]');
 if(!headerScript)return;
 const unwanted=new Set([
  '使用统一 Goldy Account。新学习记录按账号同步；旧测试记录不迁移。',
  'Use your shared Goldy Account. New learning records use account-scoped sync; old test records are not migrated.'
 ]);
 const normal=s=>String(s).replace(/\s+/g,' ').trim();
 function removeNotice(){
  for(const el of document.querySelectorAll('#goldy-coachmark .mkt-account p.mkt-description')){
   if(unwanted.has(normal(el.textContent)))el.remove();
  }
 }
 const panel=document.getElementById('goldy-coachmark');
 if(panel){new MutationObserver(removeNotice).observe(panel,{subtree:true,childList:true,characterData:true});removeNotice();}
 else{const observer=new MutationObserver(()=>{const p=document.getElementById('goldy-coachmark');if(p){observer.disconnect();new MutationObserver(removeNotice).observe(p,{subtree:true,childList:true,characterData:true});removeNotice();}});observer.observe(document.body,{childList:true});}
})();
