/* GA-ACCOUNT live provider: shared UI; optional existing application auth identity preserves its original session namespace. No business data access. */
(()=>{'use strict';
let auth, sdk, ready=false, failure=false, busy=false, lastMail=0, cached=null, context=null, activeKey='', pendingNotice='';
const init=(async()=>{try{
 const [app,a,{firebaseConfig,goldyFirebaseAppName}]=await Promise.all([import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),import('/english/shared/onboarding/20261215-1332/firebase-config.js')]);
 sdk=a;const legacy=window.GoldyOnboardingAdapter?.accountIdentity;const name=legacy?.name||goldyFirebaseAppName,config=legacy?.config||firebaseConfig;
 const instance=app.getApps().find(x=>x.name===name)||app.initializeApp(config,name);
 auth=a.getAuth(instance);
 await auth.authStateReady();ready=true;
 if(legacy?.stateEvent)a.onAuthStateChanged(auth,()=>window.dispatchEvent(new Event(legacy.stateEvent)));
 }catch{failure=true}finally{if(cached?.isConnected)render(cached,context)}})();
const errors={
 'auth/email-already-in-use':['该邮箱已注册，请登录或重设密码。','This email is already registered. Sign in or reset your password.'],
 'auth/invalid-credential':['邮箱或密码不正确。','Incorrect email or password.'],
 'auth/invalid-email':['请输入有效的电子邮箱。','Enter a valid email address.'],
 'auth/weak-password':['密码不符合要求。','Password does not meet the requirements.'],
 'auth/too-many-requests':['操作太频繁，请稍后重试。','Too many requests. Try again later.'],
 'auth/network-request-failed':['网络连接失败，请重试。','Network error. Try again.'],
 'auth/user-disabled':['账号已停用。','This account is disabled.']};
function render(box,c){if(!c)return;const {tr:t,node:n,link:b,field:f,mode,go,finish}=c;box.replaceChildren();
 const p=(z,e)=>n('p','mkt-description',t(z,e));
 const msg=n('p','mkt-status-msg');msg.setAttribute('role','status');
 const notice=(pair,err=false)=>{msg.textContent=t(...pair);msg.classList.toggle('err',err)};
 const button=(z,e,fn,cls='mkt-primary')=>{const v=b(t(z,e),fn,cls);v.disabled=busy;return v};
 const primary=(z,e,fn)=>button(z,e,fn);
 const user=ready&&c.lang?auth?.currentUser:null;
 box.append(p(c.localNoticeZh||'登录使用统一 Goldy Account。',c.localNoticeEn||'Sign in with your shared Goldy Account.'));
 const visible=()=>cached===box&&box.isConnected;
 const rerender=()=>{if(visible())render(box,c)};
 async function run(fn){if(busy||!ready||!c.lang)return;busy=true;const controls=[...box.querySelectorAll('button,input')];const states=controls.map(x=>x.disabled);controls.forEach(x=>x.disabled=true);try{await fn()}catch(e){notice(errors[e?.code]||['操作未成功，请重试。','Unable to complete the request. Try again.'],true)}finally{busy=false;controls.forEach((x,i)=>x.disabled=states[i]);if(cached!==box&&cached?.isConnected)render(cached,context);window.dispatchEvent(new Event('goldy:account-settled'))}}
 async function sendVerify(u){if(Date.now()-lastMail<60000)return ['请先检查收件箱及垃圾邮件，稍后再重发。','Check your inbox and spam folder before resending.'];try{await sdk.sendEmailVerification(u);lastMail=Date.now();return ['验证邮件已发送。','Verification email sent.']}catch{return ['验证邮件发送失败，请点击重发。','Could not send verification email. Please resend.']}}
 const heading=mode==='first';if(heading)box.append(n('h3','',t('登录您的账号','Sign in to Your Account')));
 // Render the real form even while language or authentication is pending.
 if(user){
  if(!user.emailVerified){box.append(n('h3','',t('验证电子邮箱','Verify Email')),p(user.email||'',user.email||''),p('请打开邮箱中的验证链接，然后返回此页面。','Open the verification link in your email, then return here.'));
   if(pendingNotice)notice(pendingNotice)
   box.append(primary('我已验证','I Have Verified',()=>run(async()=>{await sdk.reload(user);if(!user.emailVerified){pendingNotice=null;notice(['邮箱尚未验证。','Email has not been verified.'],true);return}if(visible())finish()})),button('重发验证邮件','Resend Verification Email',()=>run(async()=>{pendingNotice=await sendVerify(user);notice(pendingNotice)}),'mkt-secondary'),button('退出登录','Sign Out',()=>run(async()=>{await sdk.signOut(auth);pendingNotice=null;if(visible())go(mode==='first'?'first':'account')}),'mkt-link'),msg);
  }else{box.append(n('h3','',t('已登录 Goldy Account','Signed in to Goldy Account')),p(user.email||'',user.email||''),p('邮箱已验证。','Email verified.'),primary('继续使用','Continue',finish),button('退出登录','Sign Out',()=>run(async()=>{await sdk.signOut(auth);pendingNotice=null;if(visible())go(mode==='first'?'first':'account')}),'mkt-secondary'),msg)}
  if(!c.lang)box.querySelectorAll('button,input').forEach(x=>x.disabled=true);
  return;
 }
 const register=mode==='register',reset=mode==='reset';
 if(!register&&!reset)box.append(p('登录您的 Goldy Account。','Sign in to your Goldy Account.'));
 else if(register)box.append(p('创建您的 Goldy Account。','Create your Goldy Account.'));
 else box.append(p('请输入注册邮箱，我们将发送密码重置链接。','Enter your registered email to receive a password reset link.'));
 const form=n('form','mkt-account-form');form.method='post';form.autocomplete='on';form.addEventListener('submit',e=>e.preventDefault());
 const email=f(t('电子邮箱','Email address'),false);const em=email.querySelector('input');em.type='email';em.required=true;em.autocomplete='email';em.maxLength=254;form.append(email);
 let pw,confirm,agree;
 if(!reset){const row=f(register?t('设置密码','Create password'):t('密码','Password'),true);pw=row.querySelector('input');pw.required=true;pw.autocomplete=register?'new-password':'current-password';pw.maxLength=256;if(register)pw.minLength=6;form.append(row)}
 if(register){const row=f(t('确认密码','Confirm password'),true);confirm=row.querySelector('input');confirm.required=true;confirm.minLength=6;confirm.maxLength=256;confirm.autocomplete='new-password';form.append(row,p('密码至少需要6个字符。','Use at least 6 characters for your password.'));
  const terms=n('label','mkt-terms');agree=n('input');agree.type='checkbox';agree.required=true;const copy=n('span');copy.append(document.createTextNode(t('我已阅读并同意','I agree to the ')));const policy=n('a','mkt-terms-title',t('使用条款与隐私政策','Terms of Service and Privacy Policy'));policy.href='/terms/';policy.textContent=t('使用条款','Terms of Service');policy.target='_blank';policy.rel='noopener';const privacy=n('a','mkt-terms-title',t('隐私政策','Privacy Policy'));privacy.href='/privacy/';privacy.target='_blank';privacy.rel='noopener';copy.append(policy,document.createTextNode(t('及',' and ')),privacy);terms.append(agree,copy);form.append(terms)}
 const submit=n('button','mkt-primary',register?t('注册账号','Create Account'):reset?t('发送重置邮件','Send Reset Email'):t('登录','Sign In'));submit.type='submit';submit.disabled=busy;form.append(submit);box.append(form);
 form.onsubmit=e=>{e.preventDefault();if(!c.lang||!ready||busy)return;if(!form.reportValidity())return;if(register&&pw.value!==confirm.value){notice(['两次输入的密码不一致。','Passwords do not match.'],true);return}const address=em.value.trim(),secret=pw?.value; if(pw)pw.value='';if(confirm)confirm.value='';run(async()=>{
   if(reset){try{await sdk.sendPasswordResetEmail(auth,address)}catch(e){if(e.code!=='auth/user-not-found')throw e}notice(['如果该邮箱已注册，您将收到密码重置邮件。','If an account exists, you will receive a password reset email.']);return}
   if(register){const result=await sdk.createUserWithEmailAndPassword(auth,address,secret);const pair=await sendVerify(result.user);if(visible()){pendingNotice=pair;go('verify')}return}
   const result=await sdk.signInWithEmailAndPassword(auth,address,secret);if(visible()){if(result.user.emailVerified)finish();else go('verify')}
 })};
 const links=n('div','mkt-links');if(register||reset){links.style.justifyContent='center';if(register)links.append(p('已有账号？','Already have an account?'));links.append(button('返回登录','Sign In',()=>go('back'),'mkt-link'))}else{links.append(button('注册账号','Create account',()=>go('register'),'mkt-link'),button('忘记密码？','Forgot password?',()=>go('reset'),'mkt-link'))}box.append(links,msg);
 if(!c.lang||!ready){box.querySelectorAll('button,input').forEach(x=>x.disabled=true)}
 if(!ready&&c.lang)notice(failure?['无法连接账号服务，请刷新后重试。','Unable to connect to the account service. Refresh and try again.']:['正在连接 Goldy Account…','Connecting to Goldy Account…'],failure);
}
window.GoldyAccount={get available(){return true},get busy(){return busy},whenReady(){return init.then(()=>({ready,user:ready?auth.currentUser:null}))},mount(c){const key=c.mode+'|'+c.lang;if(cached&&activeKey===key){context=c;return cached}if(cached)cached.querySelectorAll('input').forEach(x=>{if(x.type!=='checkbox')x.value=''});context=c;activeKey=key;cached=c.node('section','mkt-custom mkt-account');render(cached,c);return cached},clear(){if(cached)cached.querySelectorAll('input').forEach(x=>{if(x.type!=='checkbox')x.value=''});cached=null;context=null;activeKey=''},state(){return ready?auth.currentUser:null}};
})();
