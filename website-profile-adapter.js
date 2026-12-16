/* Website host adapter only. English owns profile and display renderers. No OAuth or cloud behavior added. */
(()=>{'use strict';
if(window.GoldyWebsiteProfile)return;
const ROOT='/english/shared/profile/current/',MIN='20261217-0718';
const host=document.getElementById('website-profile-host');
const fallback=document.getElementById('website-profile-fallback');
let profile=null,display=null,loading=false;
const lang=()=>String(document.documentElement.lang).startsWith('en')?'en':'zh';
const tr=(z,e)=>lang()==='en'?e:z;
const isHome=()=>document.body.hasAttribute('data-website-home');
const nativeShare=()=>{if(!display?.originalShortcut('share'))document.getElementById('goldy-header-share')?.click()};
const legal=kind=>location.assign('/'+kind+'/?lang='+lang());
const open=route=>{if(!window.GoldyWebsiteProfile.ready)return;if(profile){profile.open(route);host.scrollIntoView({block:'start'});}else{const u=new URL('/me/',location.origin);u.searchParams.set('goldyProfile',route);location.assign(u.href)}};
const refresh=()=>{profile?.refresh();display?.refresh()};
window.GoldyWebsiteProfile={ready:false,open,refresh};
function load(tag,path,rev){return new Promise((resolve,reject)=>{const e=document.createElement(tag);if(tag==='link'){e.rel='stylesheet';e.href=path+'?v='+encodeURIComponent(rev)}else{e.src=path+'?v='+encodeURIComponent(rev);e.async=false}e.onload=resolve;e.onerror=()=>reject(Error('Shared profile resource unavailable: '+path));document.head.append(e)})}
async function attach(){
 if(loading||window.GoldyWebsiteProfile.ready||!window.GoldyOnboarding||document.body.dataset.goldyChromeState!=='ready')return;
 loading=true;
 try{
  const res=await fetch(ROOT+'manifest.json',{cache:'no-store',credentials:'same-origin'});if(!res.ok)throw Error('Profile manifest unavailable');
  const m=await res.json();
  // Do not promote or use an unapproved master. Leave original account and theme fallback functional.
  if(m.owner!=='goldy-apps/english'||!/^\d{8}-\d{4}$/.test(m.version)||m.version<MIN||!m.status||/candidate|not approved|未验|候选/i.test(m.status)||!m.api?.includes('initialRoute')||!m.legal)throw Error('Approved 0718-compatible profile master not yet available');
  const expectedStyles=[ROOT+'goldy-personal-center.css',ROOT+'goldy-display-settings.css'];
  const expectedScripts=[ROOT+'goldy-personal-center.js',ROOT+'goldy-display-settings.js'];
  if(JSON.stringify(m.styles)!==JSON.stringify(expectedStyles)||JSON.stringify(m.scripts)!==JSON.stringify(expectedScripts))throw Error('Profile manifest dependencies changed; integration review required');
  for(const p of m.styles)await load('link',p,m.version);
  for(const p of m.scripts)await load('script',p,m.version);
  if(!window.GoldyPersonalCenter?.mount||!window.GoldyDisplaySettings?.mount)throw Error('Profile runtime unavailable');
  const actions={account:()=>window.GoldyOnboarding.openAccount(),theme:()=>window.GoldyOnboarding.openTheme(),language:()=>window.GoldyOnboarding.chooseLanguage(),share:nativeShare,install:()=>window.GoldyOnboarding.openGuide(),security:()=>open('security'),cache:()=>open('cache'),about:()=>open('about')};
  display=window.GoldyDisplaySettings.mount({app:'website',lang,brand:()=>tr('金耀系列应用','Goldy Apps'),logo:'/brand-logo.svg',isHome,actions,applySize:()=>window.dispatchEvent(new Event('resize'))});
  if(host){
   profile=window.GoldyPersonalCenter.mount(host,{app:'website',lang,user:()=>window.GoldyAccount?.state?.(),brand:()=>tr('金耀系列应用','Goldy Apps'),actions:{account:actions.account,theme:actions.theme,language:actions.language,share:nativeShare,install:actions.install,shortcuts:()=>display.open('shortcuts'),font:()=>display.open('font'),privacy:()=>legal('privacy'),terms:()=>legal('terms')}});
   const route=new URLSearchParams(location.search).get('goldyProfile');if(['me','settings','security','cache','about'].includes(route))profile.open(route);
   if(fallback)fallback.hidden=true;
  }
  window.GoldyWebsiteProfile.ready=true;document.body.dataset.goldyProfileRevision=m.version;
 }catch(e){console.warn('[Goldy website profile]',e.message);if(fallback)fallback.hidden=false}
 finally{loading=false}
}
document.addEventListener('goldy:chrome-ready',attach);
for(const evt of ['goldy:languagechange','goldy:account-settled','pageshow'])window.addEventListener(evt,refresh);
if(document.body.dataset.goldyChromeState==='ready')void attach();
})();
