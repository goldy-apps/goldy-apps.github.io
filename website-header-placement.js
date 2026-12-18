/* Apply approved title placement to the actual shared header. */
(()=>{
 'use strict';
 if(!document.body.hasAttribute('data-website-home'))return;
 function place(){
  const title=document.querySelector('#goldy-onboarding.goldy-header-controls .goldy-header-brand');
  if(!title)return;
  const rules={'grid-row-start':'1','grid-row-end':'2','grid-column-start':'2','grid-column-end':'4','align-self':'start','justify-self':'stretch','text-align':'left','font-size':'20px'};
  for(const [key,value] of Object.entries(rules))title.style.setProperty(key,value,'important');
 }
 document.addEventListener('goldy:chrome-ready',place);
 window.addEventListener('pageshow',place);
 place();
})();
