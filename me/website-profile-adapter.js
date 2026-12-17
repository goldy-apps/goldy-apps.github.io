/* Website-only GA-ME adapter. */
(()=>{'use strict';
const host=document.getElementById('website-profile');
if(!host||!window.GoldyPersonalCenter)return;
const lang=()=>document.documentElement.lang.toLowerCase().startsWith('en')?'en':'zh',available=()=>window.GoldyOnboarding;
const actions={
get account(){return available()?.openAccount&&window.GoldyAccount?.available?()=>available().openAccount():null},
get theme(){return available()?.openTheme?()=>available().openTheme():null},
get language(){return available()?.chooseLanguage?()=>available().chooseLanguage():null},
get share(){return document.getElementById('goldy-header-share')?()=>document.getElementById('goldy-header-share')?.click():null},
get install(){return available()?.openGuide?()=>available().openGuide():null}};
const instance=window.GoldyPersonalCenter.mount(host,{app:'website',lang,user:()=>window.GoldyAccount?.state?.()||null,brand:()=>lang()==='en'?'Goldy Apps':'金耀系列应用',actions});
const refresh=()=>instance.refresh();let accountObserved=false;
function ready(){refresh();if(!accountObserved&&window.GoldyAccount?.whenReady){accountObserved=true;Promise.resolve(window.GoldyAccount.whenReady()).then(refresh,refresh)}}
document.addEventListener('goldy:chrome-ready',ready);
for(const event of ['goldy:languagechange','goldy:account-settled','pageshow'])window.addEventListener(event,ready);
let lastLanguage=lang();
if(typeof MutationObserver==='function')new MutationObserver(()=>{const current=lang();if(current===lastLanguage)return;lastLanguage=current;refresh()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.GoldyChromeReady?.then?.(ready,refresh);ready();
})();
