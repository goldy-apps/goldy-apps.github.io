/* Fit static UI labels to available width, sharing one size per peer group. No stored data changes. */
(()=>{'use strict';
const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
const groups='.tools,.seg,.sortactions,.row,#nav,#goldy-onboarding .goldy-header-languages';
const simple='button[data-act]:not(.open):not([data-act="openitem"]):not([data-act="sortgoto"])';
let queued=false,previous=[];
function label(e){const s=e.querySelector('.drive-tool-label');if(s)return s.textContent.trim();return [...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join('').trim()||(!e.children.length?e.textContent.trim():'')}
function contentWidth(e){const s=getComputedStyle(e);return e.clientWidth-parseFloat(s.paddingLeft||0)-parseFloat(s.paddingRight||0)}
function fit(entries){
 const visible=entries.filter(e=>e.getClientRects().length&&label(e));if(!visible.length)return;
 const base=Math.min(...visible.map(e=>parseFloat(getComputedStyle(e).fontSize)));
 let size=base;
 for(const e of visible){const style=getComputedStyle(e),w=contentWidth(e);if(w<=0)continue;ctx.font=`${style.fontStyle} ${style.fontWeight} ${base}px ${style.fontFamily}`;const text=label(e),actual=ctx.measureText(text).width+Math.max(0,text.length-1)*(parseFloat(style.letterSpacing)||0);if(actual>w-2)size=Math.min(size,base*(w-2)/actual)}
 if(size<base-.05||visible.some(e=>Math.abs(parseFloat(getComputedStyle(e).fontSize)-base)>.05)){size=Math.max(1,Math.floor(size*10)/10);for(const e of visible){e.style.setProperty('--drive-fit-size',size+'px');e.setAttribute('data-drive-fit','');previous.push(e)}}
}
function refresh(){queued=false;if(!ctx)return;for(const e of previous){e.removeAttribute('data-drive-fit');e.style.removeProperty('--drive-fit-size')}previous=[];const seen=new Set();
 for(const g of document.querySelectorAll(groups)){const buttons=[...g.children].filter(e=>e.matches('button')&&(g.matches('#nav,#goldy-onboarding .goldy-header-languages')||e.matches(simple))&&!e.matches('#searchButton'));fit(buttons);buttons.forEach(e=>seen.add(e));}
 for(const e of document.querySelectorAll(`#app ${simple},#modal ${simple}`)){if(!seen.has(e)&&!e.querySelector('img,video,canvas,br'))fit([e]);}
 for(const e of document.querySelectorAll('#app h1,#app h2,#modal h1,#modal h2,#app .tile .open b'))fit([e]);
 const brand=document.querySelector('body[data-goldy-header-app="drive"] > header #goldy-onboarding .goldy-header-brand');if(brand)fit([brand]);
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(refresh)}}
function init(){new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});if(window.ResizeObserver){const ro=new ResizeObserver(schedule);ro.observe(document.body)}window.addEventListener('resize',schedule);window.addEventListener('pageshow',schedule);document.fonts?.ready.then(schedule);document.addEventListener('toggle',schedule,true);schedule()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
