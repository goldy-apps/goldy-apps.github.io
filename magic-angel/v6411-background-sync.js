/* V64.11 — background sync ONLY. No actor, lesson, keyboard, frame, or navigation modifications. */
(()=>{'use strict';
  const SETTINGS='wm-companions-v39';
  const SHARED='wm-home-visible-scene-v6411';
  let lastFile='';
  function classroomImage(){
    return WMCompanions.sceneFile(WMCompanions.read().scene);
  }
  function installHome(){
    function remember(){
      const scene=WMCompanions.read().scene;
      try{localStorage.setItem(SHARED,JSON.stringify({scene,file:WMCompanions.sceneFile(scene)}))}catch{}
    }
    remember();
    for(const event of ['wm-companions-change','pageshow'])window.addEventListener(event,remember);
  }
  function paintClassroom(){
    const screen=document.querySelector('#root .wm-screen');
    if(!screen)return;
    const file=classroomImage();
    if(file===lastFile&&screen.classList.contains('v6411-scene'))return;
    lastFile=file;
    const value='url("'+file+'?v=64.11")';
    screen.classList.add('v6411-scene');
    // Remove the old v6410 variable as an alternate source; one homepage picture only.
    screen.style.setProperty('--v6410-scene-image',value);
    screen.style.setProperty('background-image',value,'important');
    screen.style.setProperty('background-position','center top','important');
    screen.style.setProperty('background-size','100% 100%','important');
    screen.style.setProperty('background-repeat','no-repeat','important');
  }
  function installClassroom(){
    if(!document.getElementById('root'))return;
    const style=document.createElement('style');style.id='v6411-background-rule';
    style.textContent=`
      html:has(.v6411-scene), body:has(.v6411-scene){background-color:#f2d8e9!important;}
      .wm-screen.v6411-scene{background-color:#f2d8e9!important;background-position:center top!important;background-size:100% 100%!important;background-repeat:no-repeat!important;}
      .wm-screen.v6411-scene::before{content:none!important;display:none!important;background:none!important;}
    `;
    document.head.append(style);
    paintClassroom();
    const root=document.getElementById('root');
    new MutationObserver(()=>{if(root.querySelector('.wm-screen'))paintClassroom()}).observe(root,{childList:true,subtree:false});
    window.addEventListener('pageshow',()=>{lastFile='';paintClassroom()});
    window.addEventListener('focus',()=>{lastFile='';paintClassroom()});
    window.addEventListener('storage',e=>{if(!e.key||e.key===SETTINGS||e.key===SHARED){lastFile='';paintClassroom()}});
  }
  function init(){
    if(document.getElementById('home-stage'))installHome();
    installClassroom();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
