/* The actual selected scene is a viewport background, not a status-bar mask. */
(()=>{'use strict';
 const root=document.documentElement,body=document.body;
 if(root.dataset.goldyFullscreen!=='english'||body.hasAttribute('data-goldy-shared-home'))return;
 function sync(){
  if(!body.matches('[data-goldy-english-surface="home"],[data-goldy-english-me],[data-goldy-english-surface="match"],[data-goldy-skill-shell]'))return;
  let s={},v={};try{s=JSON.parse(localStorage.getItem('wm-companions-v39')||'{}')||{};v=JSON.parse(localStorage.getItem('wm-home-visible-scene-v6411')||'{}')||{}}catch{}
  const scene=/^(forest|coast|city)(-stairs)?$/.test(s.scene)?s.scene:'forest-stairs';
  const file=window.WMCompanions?.sceneFile?.(scene)||((v.scene===scene&&/^v39-scene-(forest|coast|city)(-stairs)?\.webp$/.test(v.file))?v.file:'v39-scene-'+scene+'.webp');
  if(/^v39-scene-(forest|coast|city)(-stairs)?\.webp$/.test(file))root.style.setProperty('--goldy-fullscreen-scene','url("'+new URL(file+(body.dataset.goldyEnglishSurface==='home'?'?v=20261214-1713':''),location.href).href+'")');
 }
 for(const event of ['pageshow','load','storage','wm-companions-change'])addEventListener(event,sync);sync();
})();
