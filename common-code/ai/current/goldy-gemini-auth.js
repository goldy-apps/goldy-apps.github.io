// Goldy Account's single Gemini adapter. Credentials never persist in the browser.
(()=>{
'use strict';
if(window.GoldyGeminiAuth)return;
const endpoint='https://goldy-gemini-gateway-374148900270.asia-southeast1.run.app/ai/gemini';
let owner=null,epoch=0,record=null,active=null;
const account=()=>window.GoldyAccount?.state?.()||null;
const sync=()=>{const uid=account()?.uid||null;if(uid!==owner){owner=uid;epoch++;record=null;active?.abort();active=null}return uid};
const error=code=>Object.assign(new Error(code),{code});
async function request(input,expected=sync(),signal){
 const u=account(),version=epoch;
 if(!u?.emailVerified||!expected||u.uid!==expected||sync()!==expected)throw error('authentication_required');
 const token=await u.getIdToken();
 if(sync()!==expected||version!==epoch||signal?.aborted)throw error('account_changed');
 const r=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(input),cache:'no-store',credentials:'omit',signal});
 let data;try{data=await r.json()}catch{throw error('backend_unavailable')}
 if(sync()!==expected||version!==epoch||signal?.aborted)throw error('account_changed');
 if(!r.ok)throw error(data?.error||'backend_unavailable');
 return data;
}
async function refresh(){
 const uid=sync();if(!uid)return {bound:false,model:null,revision:0,signedIn:false};
 const out=await request({action:'status'},uid);record={...out,uid};return {...out,signedIn:true};
}
function announce(){window.dispatchEvent(new CustomEvent('goldy:gemini-state'))}
async function mutate(action,key,consent){
 if(active)throw error('operation_in_progress');
 const uid=sync();if(!uid)throw error('authentication_required');
 const operation=new AbortController();active=operation;
 try{
  let r=record?.uid===uid?record:await refresh();
  if(operation.signal.aborted||sync()!==uid)throw error('account_changed');
  const out=await request({action,revision:r.revision,...(action==='bind'?{apiKey:key,consent}: {})},uid,operation.signal);
  record={...out,uid};announce();return out
 }finally{key='';if(active===operation)active=null}
}
// Render the same direct binding control anywhere on the approved site, never a link chain.
function mount(host,{language,onLogin}={}){
 const d=host.ownerDocument,zh=language?language()!=='en':!d.documentElement.lang.startsWith('en'),t=(z,e)=>zh?z:e;
 const add=(tag,txt,parent=host)=>{const n=d.createElement(tag);if(txt)n.textContent=txt;parent.append(n);return n};
 host.replaceChildren();host.style.display='grid';host.style.gap='8px';
 const title=add('strong',t('Gemini 密钥绑定','Gemini API key'));
 const info=add('p',t('绑定一次后，主动使用 Gemini 的文字会交给 Google，可能使用你项目的额度。密码不会显示给其他人；随时可以解绑。','Bind once. Text you explicitly send to Gemini goes to Google and may use your project quota. Revoke whenever you like.'));
 info.style.fontSize='13px';
 const status=add('p',t('正在检查绑定…','Checking binding…'));status.setAttribute('role','status');
 const form=add('form');form.style.display='grid';form.style.gap='8px';form.autocomplete='off';
 const label=add('label',t('输入 Gemini API Key','Enter Gemini API key'),form);
 const inp=add('input',null,label);inp.type='password';inp.name='gemini-api-key';inp.autocomplete='off';inp.spellcheck=false;inp.maxLength=512;inp.required=true;inp.style.cssText='box-sizing:border-box;width:100%;font-size:16px;';
 const c=add('label',null,form);c.style.cssText='display:flex;align-items:center;gap:7px;font-size:13px';
 const consent=add('input',null,c);consent.type='checkbox';consent.required=true;consent.style.cssText='width:auto;flex:none';add('span',t('同意上述数据及额度说明','I agree to the data and quota notice'),c);
 const bind=add('button',t('验证并绑定','Verify and bind'),form);bind.type='submit';bind.className='btn gem-btn-gold';bind.disabled=true;
 const unbind=add('button',t('解除绑定','Unbind'));unbind.type='button';unbind.hidden=true;unbind.className='btn gem-btn-gold';
 const retry=add('button',t('刷新绑定状态','Refresh binding'));retry.type='button';retry.className='btn';
 const login=add('button',t('登录原 Goldy Account','Sign in to Goldy Account'));login.type='button';login.className='btn';login.hidden=true;login.addEventListener('click',()=>{if(onLogin)onLogin();else d.defaultView.location.href='/me/'});
 const getKey=add('a',t('没有密钥？打开 Google AI Studio','Need a key? Google AI Studio'));getKey.href='https://aistudio.google.com/apikey';getKey.target='_blank';getKey.rel='noopener noreferrer';
 const errors={authentication_required:t('请登录并验证原 Goldy Account 邮箱。','Sign in to your verified Goldy Account.'),gemini_not_enabled:t('后台尚未开放，输入框已就绪，暂不能绑定。','Backend is not enabled yet.'),provider_key_rejected:t('Google 拒绝了该密钥，请检查。','Google rejected the key.'),provider_model_unavailable:t('该项目尚不能使用指定模型。','Model unavailable to this project.'),provider_quota:t('Google 额度已用完或暂时限流。','Google quota or rate limit.'),binding_changed:t('绑定已变更，请刷新状态。','Binding changed. Refresh status.'),account_changed:t('账号已切换，操作已取消。','Account changed.'),backend_unavailable:t('连接后台失败，请稍后重试。','Backend unavailable. Try again.')};
 let seq=0,busy=false,destroyed=false;
 const report=e=>{status.textContent=errors[e?.code]||t('操作尚未确认，请刷新状态。','Operation not confirmed; refresh status.')};
 async function check(){
  const n=++seq,uid=sync();inp.value='';consent.checked=false;bind.disabled=true;inp.disabled=!uid;consent.disabled=!uid;form.hidden=false;unbind.hidden=true;login.hidden=!!uid;
  if(!uid){status.textContent=t('请先登录原 Goldy Account','Sign in to your Goldy Account');return}
  status.textContent=t('正在读取绑定…','Checking binding…');
  try{const r=await refresh();if(destroyed||n!==seq||!host.isConnected||sync()!==uid)return;form.hidden=r.bound;unbind.hidden=!r.bound;bind.disabled=false;status.textContent=r.bound?t('已绑定 · '+r.model,'Connected · '+r.model):t('尚未绑定，可直接输入密钥。','Not connected. Enter your key.')}
  catch(e){if(!destroyed&&n===seq){report(e);bind.disabled=true}}
 }
 form.addEventListener('submit',async e=>{e.preventDefault();if(busy||bind.disabled||!consent.checked)return;const raw=inp.value.trim();inp.value='';busy=true;bind.disabled=true;try{await api.bind(raw,true);await check()}catch(e){if(!destroyed){report(e);bind.disabled=false}}finally{busy=false}});
 unbind.addEventListener('click',async()=>{if(busy)return;busy=true;unbind.disabled=true;try{await api.unbind();await check()}catch(e){if(!destroyed)report(e)}finally{busy=false;unbind.disabled=false}});retry.addEventListener('click',()=>{if(!busy)void check()});
 const accountChanged=()=>{if(!host.isConnected){destroy();return}void check()};
 function destroy(){destroyed=true;seq++;inp.value='';window.removeEventListener('goldy:account-state',accountChanged);d.defaultView?.removeEventListener('pagehide',destroy);observer.disconnect()}
 const observer=new MutationObserver(()=>{if(!host.isConnected)destroy()});observer.observe(d.documentElement,{childList:true,subtree:true});
 window.addEventListener('goldy:account-state',accountChanged);d.defaultView?.addEventListener('pagehide',destroy,{once:true});void check();return destroy;
}
const api={mount,capabilities:['text'],status:refresh,bind:(key,consent)=>mutate('bind',key,consent),unbind:()=>mutate('unbind'),
 async getAdapter(uid){
  if(!uid||sync()!==uid)return null;
  const r=record?.uid===uid?record:await refresh();
  if(!r.bound||sync()!==uid)return null;
  const generation=epoch,revision=r.revision;
  return Object.freeze({async send({text,uid:requested,signal}){
   if(requested!==uid||sync()!==uid||epoch!==generation||record?.revision!==revision)throw error('account_changed');
   return request({action:'send',text,revision},uid,signal)
  }})
 },
 open(){const button=document.querySelector('[data-auth-open]');if(button)button.click();else location.href='/gem/?settings=gemini'}
};
window.addEventListener('goldy:account-state',sync);
window.GoldyGeminiAuth=Object.freeze(api);
})();
