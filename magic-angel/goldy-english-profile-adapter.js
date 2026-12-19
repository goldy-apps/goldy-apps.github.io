(()=>{'use strict';let instance=null,dialog=null,host=null,back=null;
const lang=()=>document.documentElement.dataset.goldyUserLanguage||document.documentElement.lang;
const tr=(z,e)=>lang()==='en'?e:z;
function close(){if(dialog?.open)dialog.close()}
function action(fn){return()=>{close();fn()}}
function show(route='me'){
 if(!window.GoldyPersonalCenter)return;
 if(!dialog){dialog=document.createElement('dialog');dialog.id='goldy-english-profile-dialog';dialog.setAttribute('aria-label',tr('个人中心','Personal centre'));dialog.style.cssText='box-sizing:border-box;width:min(92vw,420px);max-height:85dvh;overflow:auto;padding:12px;border:1px solid var(--gh-border,var(--ge-edge));border-radius:14px;background:var(--goldy-page-bg,#fff);color:var(--gh-ink,var(--ge-ink));';
 back=document.createElement('button');back.type='button';back.textContent=tr('‹ 返回','‹ Back');back.style.cssText='background:transparent;border:0;color:inherit;font:inherit;padding:5px 0 12px;cursor:pointer';back.onclick=close;host=document.createElement('div');dialog.append(back,host);document.body.append(dialog);
 instance=window.GoldyPersonalCenter.mount(host,{app:'english',lang,user:()=>window.GoldyAccount?.state?.(),brand:()=>tr('金耀魔法英语','Goldy Magic English'),officialStatus:()=>tr('原有学习同步保持不变','Existing learning sync remains unchanged'),actions:{account:action(()=>document.getElementById('goldy-global-account-trigger')?.click()),theme:action(()=>document.getElementById('goldy-global-settings-trigger')?.click()),language:action(()=>window.GoldyOnboarding?.chooseLanguage()),share:action(()=>document.getElementById('goldy-header-share')?.click()),install:action(()=>window.GoldyOnboarding?.openGuide())}});}
 instance.open(route);if(!dialog.open)dialog.showModal();}
function refresh(){if(dialog){dialog.setAttribute('aria-label',tr('个人中心','Personal centre'));back.textContent=tr('‹ 返回','‹ Back');instance?.refresh()}}
function init(){const adapter=window.GoldyOnboardingAdapter;if(adapter){adapter.openAccount=()=>show();adapter.canOpenAccount=()=>!!window.GoldyPersonalCenter;window.GoldyOnboarding?.refresh?.()}
 const u=new URL(location.href),route=u.searchParams.get('goldyProfile');if(['me','security','cache','about'].includes(route)){u.searchParams.delete('goldyProfile');history.replaceState(history.state,'',u.href);show(route)}}
for(const e of ['goldy:languagechange','goldy:account-settled','pageshow'])window.addEventListener(e,refresh);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();})();
