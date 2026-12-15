/* GA-ACCOUNT shared adapter for the existing approved Period identity provider.
 * No new identity service or per-app registration implementation. */
(()=>{'use strict';
 const provider=window.GoldyPeriodAccount;
 let observed=null,observer=null,previousLanguage,context;
 function release(){observer?.disconnect();observer=null;observed=null;}
 function apply(){if(!observed||!context)return;
  if(!context.lang){observed.querySelectorAll('button,input,select,textarea').forEach(x=>x.disabled=true);}
  for(const link of observed.querySelectorAll('a.mkt-terms-title')){if(link.getAttribute('href')==='./account-policy.html'){link.setAttribute('href','/terms/');const privacy=document.createElement('a');privacy.className=link.className;privacy.href='/privacy/';privacy.target='_blank';privacy.rel='noopener';privacy.textContent=context.tr('隐私政策','Privacy Policy');link.textContent=context.tr('使用条款','Terms of Service');link.after(document.createTextNode(context.tr('及',' and ')),privacy);}}
 }
 window.GoldyAccount={
  get available(){return !!provider;},
  mount(c){if(!provider){const box=c.node('section','mkt-custom mkt-account');box.append(c.node('p','mkt-description',c.tr('账号组件未加载，请刷新后重试。','Account component failed to load. Refresh and try again.')));return box;}
   if(previousLanguage!==c.lang){provider.clear();release();previousLanguage=c.lang;}
   context=c;
   const tr=(z,e)=>z==='登录只用于金耀账号身份验证。经期记录仍只存于本设备，不上传或同步。'?c.tr(c.localNoticeZh||'登录使用统一 Goldy Account。',c.localNoticeEn||'Sign in with your shared Goldy Account.'):c.tr(z,e);
   const box=provider.mount({...c,lang:c.lang||'zh',tr});
   if(observed!==box){release();observed=box;observer=new MutationObserver(apply);observer.observe(box,{childList:true,subtree:true});}
   apply();return box;
  },
  clear(){provider?.clear();release();previousLanguage=undefined;context=null;},
  state(){return provider?.state()||null;}
 };
})();
