/* V64.26: presentation and routes only; existing level numbers and progress remain intact. */
(()=>{'use strict';
function currentLevel(){const current=window.WMClassGroups?.currentLevel();if(current)return current;const shown=document.querySelector('#home-stage .v57-level .v57-value')?.textContent?.match(/Level\s+(\d+)/i);if(shown)return Math.max(1,Math.min(window.WMUnifiedCourseMeta?.levelCount||840,Number(shown[1])));let n=0;try{n=Number(localStorage.getItem(window.WMJourneySelectionKey||'wm-journey-selection-v21'));if(!Number.isInteger(n)||n<1)n=Number(JSON.parse(localStorage.getItem(window.WMMatchProgressKey?.()||'wm-wordmatch-v35')||'{}').level)}catch{}return Number.isInteger(n)&&n>=1&&n<=(window.WMUnifiedCourseMeta?.levelCount||840)?n:1}
function stageOf(n){const mapped=window.WMUnifiedCourseMeta?.ranges.find(r=>n>=r.start&&n<=r.end);if(mapped)return mapped.id;return n<=120?'kindergarten':n<=360?'primary':n<=480?'junior':n<=600?'senior':n<=720?'university':'postgraduate'}
function routeFor(index){const n=currentLevel();return index===0?'level-activities.html?level='+n:index===1?'word-match.html?level='+n+'&choose=1':null}
function decorate(){
 document.querySelectorAll('#home-stage .v48-stats>.v57-stat').forEach((n,i)=>{n.style.setProperty('pointer-events','auto','important');n.style.cursor='pointer';n.setAttribute('role','link');n.setAttribute('tabindex','0');n.setAttribute('aria-label',['Open current level','Open Magic Match','Open Angel Skills'][i]);});
}
function navigate(e){
 if(e.target.closest('.wm-cefr-steps a'))return;
 const n=e.target.closest('#home-stage .v48-stats>.v57-stat');if(!n)return;const nodes=[...n.parentElement.children],i=nodes.indexOf(n);if(i<0||i>2)return;e.preventDefault();e.stopImmediatePropagation();if(i===2){window.WMAngelAbilities?.show();return;}location.href=routeFor(i);
}
function init(){if(!document.getElementById('home-stage'))return;decorate();document.addEventListener('click',navigate,true);document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('#home-stage .v48-stats>.v57-stat'))navigate(e)},true);window.addEventListener('pageshow',decorate);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
