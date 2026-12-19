(()=>{'use strict';
const script=document.currentScript,app=script?.dataset.app;if(app!=='memory'||window.top!==window||!/^\/memory\/(?:index\.html)?$/.test(location.pathname))return;
const api='https://goldy-apps-launch.onrender.com',scope='/'+app+'/',worker=scope+'launch-sw.js?v=20261217-1821',languageKey=script.dataset.languageKey||'goldy.notepad.lang';
const language=()=>{try{return localStorage.getItem(languageKey)==='en'?'en':'zh'}catch{return 'zh'}};
const L=(zh,en)=>language()==='en'?en:zh;
const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
// Browser entry is independent of the once-per-day installation guide.
// A notification click is the result of an existing wake request, not a new browser entry.
const entryUrl=new URL(location.href);
const notified=entryUrl.searchParams.get('goldy-notified')==='1'||entryUrl.searchParams.get('goldy-confirm')==='1';
if(notified){entryUrl.searchParams.delete('goldy-notified');entryUrl.searchParams.delete('goldy-confirm');try{history.replaceState(history.state,'',entryUrl.href)}catch{}}
window.GoldyAppLaunch={authorize:()=>alert(L('请先从桌面打开金耀魔法记忆 APP，再授权通知。','Open Goldy Magic Memory from your Home Screen to authorize notifications.'))};
if(!standalone){
 if(notified)return;
 const marker='goldy.'+app+'.last-auto-open.v1';
 let inFlight=false,attempted=false;
 function report(state,code){
   document.documentElement.dataset.goldyLaunchState=state;
   if(code!=null)document.documentElement.dataset.goldyLaunchCode=String(code);
   window.dispatchEvent(new CustomEvent('goldy:launch-status',{detail:{state,code}}));
 }
 async function openFromBrowser(){
   if(inFlight||attempted||document.visibilityState==='hidden')return;
   inFlight=true;attempted=true;report('checking');
   try{
     const account=await window.GoldyAccount?.whenReady?.();
     if(!account?.ready){report('account-unavailable');return}
     const user=account.user;
     if(!user?.emailVerified){report('no-account-session');return}
     let last=0;try{last=Number(sessionStorage.getItem(marker)||0)}catch{}
     if(Date.now()-last<8000){report('duplicate-suppressed');return}
     const idToken=await user.getIdToken();
     try{sessionStorage.setItem(marker,String(Date.now()))}catch{}
     const r=await fetch(api+'/memory/open',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken,app,lang:language()}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(30000)});
     const result=await r.json().catch(()=>({}));report(r.status===202&&result.app==='memory'?'request-accepted':r.status===404||r.status===410?'no-authorized-device':r.status===401?'account-not-authorized':r.status===429?'rate-limited':'request-failed',r.status);
   }catch{report('request-failed')}finally{inFlight=false}
 }
 window.addEventListener('pageshow',e=>{if(e.persisted){attempted=false;openFromBrowser()}});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!attempted)openFromBrowser()});
 // Do not navigate away, request permissions, open a popup or impersonate an installed PWA.
 openFromBrowser();
 return;
}
if(!('serviceWorker'in navigator)||!('Notification'in window)||!('PushManager'in window))return;
let busy=false,lastSync=0,lastUid='',lastLocale='',priorUser=null,syncAgain=false;
function bytes(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),x=>x.charCodeAt(0))}
async function call(path,body){const r=await fetch(api+(body?'/memory':'')+path,{method:body?'POST':'GET',credentials:'omit',cache:'no-store',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,app})}:{}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('launch service unavailable');const data=await r.json();if(body&&data.app!=='memory')throw Error('app identity mismatch');return data}
async function active(reg){if(reg.active)return;const worker=reg.installing||reg.waiting;if(!worker)throw Error('worker unavailable');await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('worker timeout')),12000);const check=()=>{if(reg.active||worker.state==='activated'){clearTimeout(timeout);worker.removeEventListener('statechange',check);resolve()}else if(worker.state==='redundant'){clearTimeout(timeout);worker.removeEventListener('statechange',check);reject(Error('worker redundant'))}};worker.addEventListener('statechange',check);check()})}
async function sync(manual=false){
if(busy){syncAgain=true;return false}busy=true;
try{
const account=await window.GoldyAccount?.whenReady?.();if(!account?.ready)return false;
const user=account.user;const old=priorUser;priorUser=user||null;
if(!user?.emailVerified){
 if(old){const reg=await navigator.serviceWorker.getRegistration(scope);const sub=reg?.scope===new URL(scope,location.origin).href?await reg.pushManager.getSubscription():null;if(sub){try{await call('/revoke',{idToken:await old.getIdToken(),subscription:sub.toJSON()})}catch{}await sub.unsubscribe()}}
 lastUid='';lastLocale='';lastSync=0;return
}
if(Notification.permission!=='granted')return false;
if(!manual&&lastUid===user.uid&&lastLocale===language()&&Date.now()-lastSync<300000)return true;
const health=await call('/healthz');if(health.routing!=='app-path-v1'||!health.apps?.includes('memory'))throw Error('Memory launch not available');const reg=await navigator.serviceWorker.register(worker,{scope});if(reg.scope!==new URL(scope,location.origin).href)throw Error('Memory scope mismatch');await active(reg);
let sub=await reg.pushManager.getSubscription();const pub=await call('/key');const wanted=bytes(pub.publicKey);
if(sub&&(!sub.options.applicationServerKey||Array.from(new Uint8Array(sub.options.applicationServerKey)).join()!==Array.from(wanted).join())){await sub.unsubscribe();sub=null}
// Prior system permission only; never silently request notification permission.
if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:wanted});
if(window.GoldyAccount.state()?.uid!==user.uid)return;
const locale=language();await call('/authorize',{idToken:await user.getIdToken(),subscription:sub.toJSON(),lang:locale});lastUid=user.uid;lastLocale=locale;lastSync=Date.now();return true;
}catch{return false}finally{busy=false;if(syncAgain){syncAgain=false;void sync()}}}
window.GoldyAppLaunch={authorize:async()=>{try{if(!window.GoldyAccount?.state?.()?.emailVerified){alert(L('请先登录并验证 Goldy Account。','Sign in with a verified Goldy Account first.'));return}const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();if(permission!=='granted'){alert(L('未授权通知，请在系统设置中允许通知。','Notifications not authorized. Enable them in system settings.'));return}const ok=await sync(true);alert(ok?L('APP 唤醒授权成功。','App launch authorized.'):L('授权未完成，请稍后重试。','Authorization incomplete. Please try again.'))}catch{alert(L('授权失败，请重试。','Authorization failed. Try again.'))}}};
window.addEventListener('goldy:brand-languagechange',e=>{if(e.detail?.app==='memory'){lastSync=0;void sync()}});window.addEventListener('goldy:account-settled',()=>{lastSync=0;sync()});window.addEventListener('pageshow',()=>sync());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});sync();
})();