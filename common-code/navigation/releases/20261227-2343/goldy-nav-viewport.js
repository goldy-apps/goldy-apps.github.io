/* GA-NAV consumer viewport recovery, opt-in; canonical GA-NAV still owns all
 * dimensions / labels / actions. No screen-height or safe-area guesses. */
(function(g){
 'use strict';
 const finite=n=>Number.isFinite(n);
 const near=(a,b,t=2)=>Math.abs(a-b)<=t;
 // 2343: a temporary real modal can occlude the otherwise valid nav.
 // Do not treat an occluded hit as a permanent geometry failure.
 const overlaySelector='dialog[open],#goldy-coachmark:not([hidden]):not([data-inline-profile]),#goldy-guide-backdrop:not([hidden]),[role=dialog][aria-modal=true]:not([hidden])';
 const overlayCandidate='dialog,#goldy-coachmark,#goldy-guide-backdrop,[role=dialog][aria-modal=true]';
 function modalOccludes(doc,win){return [...doc.querySelectorAll(overlaySelector)].some(n=>{if(n.hidden)return false;const s=win.getComputedStyle(n),r=n.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0})}
 function overlayMutation(records){return records.some(m=>m.type==='attributes'?m.target.matches?.(overlayCandidate):[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches?.(overlayCandidate)||n.querySelector?.(overlayCandidate))))}
 function visibleBottom(vv,probeTop){
  if(!vv||![vv.height,vv.offsetTop,vv.scale,probeTop].every(finite)||
      Math.abs(vv.scale-1)>=.01||vv.height<0||vv.offsetTop<0)return null;
  // WebKit versions can expose client rects in different coordinate bases.
  // A body-level fixed top:0 probe shares the nav's fixed containing block.
  if(near(probeTop,0))return vv.offsetTop+vv.height;
  if(near(probeTop,-vv.offsetTop))return vv.height;
  return null;
 }
 function recoveryDelta({enabled,keyboard,visible,baseBottom,height}){
  if(!enabled||keyboard||![visible,baseBottom,height].every(finite)||height<300)return 0;
  const d=visible-baseBottom;
  // Never pull a valid nav UP to a short VV, or push it an unbounded distance
  // into a possibly OS-owned strip. Only a measured positive gap is recoverable.
  return d>2&&d<=Math.min(160,height*.25)?d:0;
 }
 function keyboardState(previous,{editable,zoomed,width,height,layout,now,reset=false}){
  if(![width,height,layout,now].every(finite)||width<=0||height<=0)return previous;
  if(reset||zoomed||!previous||Math.abs(width-previous.width)>50){
   return {width,rest:height,normalGap:Math.max(0,layout-height),keyboard:false,blurAt:null};
  }
  let {rest,normalGap,keyboard,blurAt}=previous;
  if(!keyboard&&!editable){rest=height;normalGap=Math.max(0,layout-height);blurAt=null}
  const drop=Math.max(0,rest-height,layout-height-normalGap);
  if(!keyboard&&editable&&drop>100){keyboard=true;blurAt=null}
  if(keyboard){
   if(editable)blurAt=null;
   else if(blurAt==null)blurAt=now;
   // Keep the keyboard geometry through the blur-before-retract interval.
   // A bounded no-focus escape handles an OS viewport that changes size
   // permanently (split view etc.) rather than leaving the nav invisible.
   if(drop<=18||(!editable&&now-blurAt>=2200)){
    keyboard=false;blurAt=null;rest=height;normalGap=Math.max(0,layout-height)
   }
  }
  return {width,rest,normalGap,keyboard,blurAt};
 }
 function editable(doc){
  let el=doc.activeElement;
  for(let n=0;el?.tagName==='IFRAME'&&n<3;n++)try{el=el.contentDocument?.activeElement}catch{return false}
  if(!el||el.disabled||el.readOnly)return false;
  if(el.isContentEditable||el.tagName==='TEXTAREA')return true;
  return el.tagName==='INPUT'&&['text','search','email','tel','url','password','number'].includes(el.type);
 }
 function install(win,app){
  const doc=win.document,root=doc.documentElement;
  const ids={memory:'memory-nav',destiny:'destiny-nav'},id=ids[app];if(!id)return null;
  if(win.GoldyNavViewport)return win.GoldyNavViewport;
  let nav=doc.getElementById(id);if(!nav||nav.parentElement!==doc.body||!nav.hasAttribute('data-goldy-main-nav'))return null;
  const ios=()=>win.navigator?.standalone===true||((/(iPhone|iPad|iPod)/.test(win.navigator?.userAgent||'')||(/Macintosh/.test(win.navigator?.userAgent||'')&&win.navigator?.maxTouchPoints>1))&&win.matchMedia?.('(display-mode: standalone)')?.matches===true);
  const probe=doc.createElement('div');probe.setAttribute('aria-hidden','true');probe.setAttribute('data-goldy-nav-viewport-probe','');
  probe.style.cssText='position:fixed!important;top:0!important;bottom:0!important;left:0!important;width:0!important;visibility:hidden!important;pointer-events:none!important;overflow:hidden!important;box-sizing:border-box!important;padding-bottom:env(safe-area-inset-bottom,0px)!important';
  doc.body.append(probe);
  let state=null,scheduled=0,offset=0,originalBottom=null,originalVisibility=null,originalPointer=null,appliedCSS=null,lastRejected='',last=null,prior=null,lastKeyboard=null,timers=[],reset=false,closed=false,focusHint=false,hitPending=false,checkGeneration=0,wasObstructed=false;
  const inline=(name)=>[nav.style.getPropertyValue(name),nav.style.getPropertyPriority(name)];
  function restoreInline(name,original){if(!original)return;if(original[0])nav.style.setProperty(name,...original);else nav.style.removeProperty(name)}
  function clearOffset(){
   if(originalBottom&&nav.style.getPropertyValue('bottom')===appliedCSS)restoreInline('bottom',originalBottom);
   checkGeneration++;offset=0;originalBottom=null;appliedCSS=null;nav.removeAttribute('data-goldy-viewport-recovered');
  }
  function keyboardHide(on){
   if(on){
    if(!originalVisibility){originalVisibility=inline('visibility');originalPointer=inline('pointer-events')}
    nav.style.setProperty('visibility','hidden','important');nav.style.setProperty('pointer-events','none','important');
   }else if(originalVisibility){
    if(nav.style.getPropertyValue('visibility')==='hidden')restoreInline('visibility',originalVisibility);
    if(nav.style.getPropertyValue('pointer-events')==='none')restoreInline('pointer-events',originalPointer);
    originalVisibility=originalPointer=null;
   }
   root.toggleAttribute('data-goldy-nav-keyboard',on);
  }
  function hit(rect){
   // Inspect the actual moved control, not the home indicator or OS chrome.
   const x=Math.max(1,Math.min(rect.left+rect.width/2,win.innerWidth-1));
   const y=rect.top+rect.height/2;
   if(y<0)return false;const node=doc.elementFromPoint(x,y);return !!node&&nav.contains(node);
  }
  function update(){
   scheduled=0;if(closed||!nav.isConnected)return;
   const vv=win.visualViewport,v=vv?{width:vv.width,height:vv.height,offsetTop:vv.offsetTop,scale:vv.scale}:null;
   const enabled=ios()&&!!v,zoomed=!v||!finite(v.scale)||Math.abs(v.scale-1)>=.01,editing=editable(doc)||focusHint;
   const layout=Math.max(win.innerHeight||0,root.clientHeight||0);
   if(enabled&&v)state=keyboardState(state,{editable:editing,zoomed,width:win.innerWidth,height:v.height,layout,now:Date.now(),reset});
   else state=null;
   reset=false;const keyboard=!!state?.keyboard&&!zoomed;
   keyboardHide(enabled&&keyboard);
   if(offset&&nav.style.getPropertyValue('bottom')!==appliedCSS){offset=0;originalBottom=null;appliedCSS=null}
   let rect=nav.getBoundingClientRect(),computed=win.getComputedStyle(nav),fixed=probe.getBoundingClientRect();
   const edge=visibleBottom(v,fixed.top),base=rect.bottom-offset;
   const key=[v?.width,v?.height,v?.offsetTop,v?.scale,Math.round(base),doc.body.dataset.memoryPage,root.dataset.memoryGemOpen,doc.body.dataset.destinyTab].join('/');
   const eligible=computed.position==='fixed'&&computed.display!=='none'&&rect.height>0&&computed.visibility!=='hidden';
   const gap=eligible?recoveryDelta({enabled,keyboard,visible:edge,baseBottom:base,height:v?.height}):0;
   // Avoid pushing behind a real modal or when the unshifted controls are
   // not hit-testable. If a genuine obstruction later clears, re-arm the
   // same measured geometry once. Permanent target failures still suppress
   // retries for this geometry key; no unconditional retry or guessed offset.
   const obstructed=gap>0&&(modalOccludes(doc,win)||(!offset&&!hit(rect)));
   if(wasObstructed&&!obstructed&&gap>0)lastRejected='';
   wasObstructed=obstructed;
   const wanted=!obstructed&&lastRejected!==key?gap:0;
   if(wanted>0&&(!offset||Math.abs(wanted-offset)>1)){
    if(!originalBottom)originalBottom=inline('bottom');
    const baseCss=parseFloat(computed.bottom)+(offset||0);
    if(finite(baseCss)){
     offset=wanted;appliedCSS=(baseCss-wanted)+'px';nav.style.setProperty('bottom',appliedCSS,'important');
     nav.dataset.goldyViewportRecovered='true';hitPending=true;const check=++checkGeneration;
     win.requestAnimationFrame(()=>{
      if(closed||!hitPending||check!==checkGeneration)return;hitPending=false;
      const moved=nav.getBoundingClientRect();
      if(offset&&(!near(moved.bottom,edge,3)||!hit(moved))){lastRejected=key;clearOffset()}
      schedule();
     });
    }
   }else if(!wanted&&offset){hitPending=false;clearOffset()}
   rect=nav.getBoundingClientRect();
   const current={app,enabled,editing,keyboard,inner:win.innerHeight,client:root.clientHeight,vv:v,probeTop:fixed.top,probeBottom:fixed.bottom,visualBottom:edge,navTop:rect.top,navBottom:rect.bottom,navHeight:rect.height,baseBottom:base,correction:offset,obstructed,safeBottom:win.getComputedStyle(probe).paddingBottom};
   if(last&&last.keyboard!==current.keyboard)lastKeyboard=current;
   if(offset>0||(edge!=null&&edge-base>2))prior=current;
   last=current;
  }
  function schedule(){if(!closed&&!scheduled)scheduled=win.requestAnimationFrame(update)}
  function settle(){schedule();for(const t of timers)win.clearTimeout(t);timers=[80,250,650,1200,2350].map(ms=>win.setTimeout(()=>schedule(),ms))}
  function orientation(){reset=true;lastRejected='';clearOffset();settle()}
  function pagehide(){hitPending=false;clearOffset();keyboardHide(false);state=null;lastRejected='';focusHint=false;wasObstructed=false;for(const t of timers)win.clearTimeout(t);timers=[];if(scheduled)win.cancelAnimationFrame(scheduled);scheduled=0}
  function visibility(){if(!doc.hidden){lastRejected='';settle()}}
  function focus(){settle()}
  const listen=(obj,event,fn,opts)=>obj?.addEventListener(event,fn,opts);
  listen(win,'resize',settle,{passive:true});listen(win,'orientationchange',orientation,{passive:true});listen(win,'pageshow',settle);listen(win,'pagehide',pagehide);
  listen(win,'scroll',schedule,{passive:true,capture:true});listen(win.visualViewport,'resize',settle,{passive:true});listen(win.visualViewport,'scroll',settle,{passive:true});
  listen(doc,'focusin',focus);listen(doc,'focusout',focus);listen(doc,'visibilitychange',visibility);
  const observe=new win.MutationObserver(()=>settle());observe.observe(root,{attributes:true,attributeFilter:['data-memory-page','data-memory-gem-open']});observe.observe(doc.body,{attributes:true,attributeFilter:['data-memory-page','data-destiny-tab','data-goldy-chrome-state']});
  // Actual native dialog close and shared custom-overlay lifecycle.
  // This is a geometry re-measure, not an artificial visibility event.
  const overlays=new win.MutationObserver(records=>{if(overlayMutation(records))settle()});
  overlays.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','aria-modal','data-inline-profile']});
  listen(doc,'close',settle,true);
  const api=Object.freeze({snapshot:()=>({current:last,previousMismatch:prior,lastKeyboardTransition:lastKeyboard}),focusHint:active=>{focusHint=!!active;settle()},refresh:settle});
  win.GoldyNavViewport=api;update();return api;
 }
 const exports={visibleBottom,recoveryDelta,keyboardState,install};
 if(typeof module!=='undefined'&&module.exports)module.exports=exports;
 else {const app=document.currentScript?.dataset.app;const start=()=>install(g,app);if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true})}
})(typeof window!=='undefined'?window:globalThis);
