/* Website-only GA-ME adapter: approved profile layout; existing shared settings and login guide untouched. */
(()=>{'use strict';
function mountWebsiteProfile(host,opt={}){
if(!host||!window.GoldyPersonalCenter)return null;
const lang=opt.lang||(()=>document.documentElement.lang.toLowerCase().startsWith('en')?'en':'zh'),t=(z,e)=>lang()==='en'?e:z,available=()=>window.GoldyOnboarding,user=opt.user||(()=>window.GoldyAccount?.state?.()||null);
const actions=opt.actions||{
get account(){return available()?.openAccount&&window.GoldyAccount?.available?()=>available().openAccount():null},
get theme(){return available()?.openTheme?()=>available().openTheme():null},
get language(){return available()?.chooseLanguage?()=>available().chooseLanguage():null},
get share(){return document.getElementById('goldy-header-share')?()=>document.getElementById('goldy-header-share')?.click():null},
get install(){return available()?.openGuide?()=>available().openGuide():null}};
const profileApi=()=>available()?.profile;
const inline=profileApi()?{
 getThemes:()=>profileApi()?.getThemes(),getTheme:()=>profileApi()?.getTheme(),getLanguage:()=>profileApi()?.getLanguage(),
 setTheme:id=>available()?.setTheme?.(id),setLanguage:id=>available()?.setLanguage?.(id),
 getShareUrl:()=>profileApi()?.getShareUrl(),copyLink:()=>profileApi()?.copyLink(),mountInstall:(target,done)=>profileApi()?.mountInstall(target,done),unmountInstall:()=>profileApi()?.unmountInstall()
}:null;
const instance=window.GoldyPersonalCenter.mount(host,{app:opt.app||'website',layout:'website',lang,user,brand:opt.brand||(()=>t('金耀系列应用','Goldy Apps')),actions,inline});
if(inline&&(opt.app||'website')==='website'&&window.GoldyOnboardingAdapter){window.GoldyOnboardingAdapter.openSettings=()=>instance.open('settings');window.GoldyOnboardingAdapter.openShare=()=>instance.open('share')}
const apps=[
['英语','English','/english/','/english/goldy-icon-f065b48025-180.png'],
['云盘','Drive','/drive/','/drive/goldy-album-icon-27592f8be8-180.png'],
['记账本','Ledger','/ledger/','/ledger/goldy-icon-e0558dd204-180.png'],
['命理','Destiny','/destiny/','/destiny/destiny-install-blue-180.png'],
['记忆','Memory','/memory/','/memory/icons/memory-winged-180.png'],
['世界','World','/world/','/world/apple-touch-icon.png'],
['邮箱','Mail','/mail/','/mail/goldy-mail-icon-180.png'],
['营销','Marketing','/marketing/','/marketing/app-icon.jpg'],
['生理期','Period','/period/','/period/app-icon.jpg']];
const labels={avatar:['头像','Avatar'],nickname:['昵称','Nickname'],name:['姓名','Name'],gender:['性别','Gender'],region:['地区','Region'],phone:['手机号码','Phone number']};
const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
const btn=(cls,txt,fn)=>{const b=node('button',cls,txt);b.type='button';b.onclick=fn;return b};
function svg(d,cls){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');if(cls)s.setAttribute('class',cls);const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',d);s.append(p);return s}
const arrow=()=>svg('M9 4l7 8-7 8','gp-website-arrow');
const key=uid=>'goldy.website.account-profile.v1.'+uid;
function read(u){if(!u?.uid)return {};try{const v=JSON.parse(localStorage.getItem(key(u.uid))||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}}
function write(u,patch){if(user()?.uid!==u.uid)throw Error('Account changed');localStorage.setItem(key(u.uid),JSON.stringify({...read(u),...patch}))}
function nickname(u){return u?.displayName||u?.email?.split('@')[0]||t('未设置昵称','No nickname')}
function avatar(u){const a=node('span','gp-website-avatar'),v=read(u).avatar;if(typeof v==='string'&&/^data:image\/jpeg;base64,/.test(v)){const i=node('img');i.alt='';i.src=v;a.append(i)}else a.append(svg('M12 11a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9 M4 22v-3a8 8 0 0 1 16 0v3'));return a}
function hero(u,inner,fn){const b=btn('gp-website-hero',null,fn),c=node('div','gp-website-copy');c.append(node('div','gp-website-name',inner?nickname(u):'Goldy Account'));if(u?.email)c.append(node('span','gp-website-email',u.email));b.append(avatar(u),c,arrow());return b}
const screen=node('section');screen.id='website-account-screen';screen.hidden=true;screen.setAttribute('aria-label','Goldy Account');document.body.append(screen);
let route='me',editKey='',activeUid='',previousOverflow='',busy=false;
function close(){route='me';activeUid='';screen.hidden=true;screen.replaceChildren();document.body.style.overflow=previousOverflow;instance.refresh();decorate()}
function open(){const u=user();if(!u?.uid||!u.emailVerified){actions.account?.();return}activeUid=u.uid;previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';screen.hidden=false;route='account';draw()}
function decorate(){const wrap=host.querySelector('.goldy-profile');if(!wrap)return;const first=wrap.querySelector('.gp-card:first-child .gp-row:first-child');if(!first||first.querySelector('.gp-copy strong')?.textContent!=='Goldy Account')return;const b=hero(user(),false,open);b.disabled=!actions.account;const slot=first.parentElement;first.remove();if(slot.classList.contains('gp-website-account-slot')&&!slot.children.length)slot.remove();wrap.prepend(b)}
const observer=new MutationObserver(decorate);observer.observe(host,{childList:true,subtree:true});decorate();
function goto(next,k){if(busy)return;route=next;editKey=k||'';draw()}
function top(shell,title,back){const h=node('div','ga-top'),b=btn('ga-back',null,back);b.setAttribute('aria-label',t('返回','Back'));b.append(svg('M15 4l-8 8 8 8'));h.append(b,node('span','',title));shell.append(h)}
function content(shell){const c=node('div','ga-content');shell.append(c);return c}
function row(c,label,value,fn){const r=fn?btn('ga-row',null,fn):node('div','ga-row');r.append(node('span','',label));if(value instanceof Node)r.append(value);else r.append(node('span','ga-value',value));if(fn)r.append(arrow());c.append(r);return r}
function message(c,txt){let e=c.querySelector('.ga-error');if(!e){e=node('p','ga-error');e.setAttribute('role','status');c.append(e)}e.textContent=txt}
async function authSDK(){const [a,f,{goldyFirebaseAppName}]=await Promise.all([import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),import('/english/shared/onboarding/20261215-1332/firebase-config.js')]);const auth=f.getAuth(a.getApp(goldyFirebaseAppName));if(auth.currentUser?.uid!==activeUid)throw Error('Account changed');return {auth,f}}
async function photo(file){if(!file||!file.type.startsWith('image/')||file.size>20*1024*1024)throw Error('Invalid image');const url=URL.createObjectURL(file);try{const i=new Image();i.src=url;await i.decode();const scale=Math.min(1,320/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*scale));c.height=Math.max(1,Math.round(i.height*scale));c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.86)}finally{URL.revokeObjectURL(url)}}
function draw(){const u=user();if(!u?.uid||u.uid!==activeUid){close();return}screen.replaceChildren();const shell=node('div','ga-shell');screen.append(shell);screen.scrollTop=0;const p=read(u);
if(route==='account'){
 top(shell,'Goldy Account',close);shell.append(hero(u,true,()=>goto('personal')));const c=content(shell);c.append(node('div','ga-title',t('可登录的系列应用','Apps you can sign in to')));const grid=node('div','ga-apps');for(const [z,e,url,src] of apps){const a=node('a','ga-app');a.href=url;const icon=node('span','ga-icon'),i=node('img');i.alt='';i.src=src;icon.append(i);a.append(icon,node('span','',t('金耀魔法'+z,'Goldy Magic '+e)));grid.append(a)}c.append(grid,btn('ga-btn',t('退出登录','Sign out'),()=>goto('logout')));return
}
if(route==='personal'){
 top(shell,t('个人资料','Personal profile'),()=>goto('account'));const c=content(shell),rows=node('div','ga-rows');row(rows,t(...labels.avatar),avatar(u),()=>goto('edit','avatar'));for(const k of ['nickname','name','gender','region','phone']){const v=k==='nickname'?nickname(u):k==='gender'?({male:t('男','Male'),female:t('女','Female'),private:t('不透露','Prefer not to say')}[p.gender]||''):p[k];row(rows,t(...labels[k]),v||t('未填写','Not set'),()=>goto('edit',k))}row(rows,t('登录邮箱','Sign-in email'),u.email||'');c.append(rows);return
}
if(route==='logout'){
 top(shell,t('退出登录','Sign out'),()=>goto('account'));const c=content(shell),q=node('p','',t('是否退出登录？','Sign out?'));q.style.textAlign='center';c.append(q);const yes=btn('ga-btn',t('确认退出','Sign out'),async()=>{if(busy)return;busy=true;yes.disabled=true;try{const {auth,f}=await authSDK();await f.signOut(auth);close();window.dispatchEvent(new Event('goldy:account-settled'))}catch{message(c,t('退出失败，请重试。','Sign out failed. Try again.'))}finally{busy=false;yes.disabled=false}});c.append(yes,btn('ga-btn',t('取消','Cancel'),()=>goto('account')));return
}
if(route==='edit'&&labels[editKey]){
 const k=editKey;top(shell,t(...labels[k]),()=>goto('personal'));const c=content(shell);let field;
 if(k==='avatar'){const a=node('div');a.style.cssText='display:grid;place-items:center';a.append(avatar(u));c.append(a);field=node('input','ga-field');field.type='file';field.accept='image/*'}
 else if(k==='gender'){field=node('select','ga-field');for(const [v,z,e] of [['','未填写','Not set'],['male','男','Male'],['female','女','Female'],['private','不透露','Prefer not to say']]){const o=node('option','',t(z,e));o.value=v;field.append(o)}field.value=p.gender||''}
 else{field=node('input','ga-field');field.type=k==='phone'?'tel':'text';field.maxLength=k==='phone'?40:100;field.value=k==='nickname'?(u.displayName||''):(p[k]||'');field.placeholder=t('请输入'+labels[k][0],'Enter '+labels[k][1].toLowerCase())}
 field.setAttribute('aria-label',t(...labels[k]));c.append(field);const save=btn('ga-btn ga-save',t('保存','Save'),async()=>{if(busy)return;busy=true;save.disabled=true;try{if(k==='avatar'){if(field.files?.[0])write(u,{avatar:await photo(field.files[0])})}else if(k==='nickname'){const {auth,f}=await authSDK();await f.updateProfile(auth.currentUser,{displayName:field.value.trim()});if(user()?.uid!==u.uid)throw Error('Account changed')}else write(u,{[k]:field.value.trim()});route='personal';instance.refresh();decorate();draw()}catch{message(c,t('保存失败，请重试。','Could not save. Try again.'))}finally{busy=false;save.disabled=false}});c.append(save);return
}
close()
}
let accountObserved=false,observedUid=null,lastLanguage=lang();
function refresh(){instance.refresh();decorate();const id=user()?.uid||null;if(!screen.hidden&&id!==activeUid)close();else if(!screen.hidden&&id===activeUid&&lastLanguage!==lang())draw();lastLanguage=lang();observedUid=id}
function ready(){refresh();if(!accountObserved&&window.GoldyAccount?.whenReady){accountObserved=true;Promise.resolve(window.GoldyAccount.whenReady()).then(refresh,refresh)}}
document.addEventListener('goldy:chrome-ready',ready);
for(const event of ['goldy:languagechange','goldy:account-settled','pageshow'])window.addEventListener(event,ready);
new MutationObserver(()=>{if(lastLanguage!==lang())refresh()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
window.GoldyChromeReady?.then?.(ready,refresh);ready();
return {refresh:ready,open:next=>instance.open(next)};
}
window.GoldyWebsiteProfile={mount:mountWebsiteProfile};
const host=document.getElementById('website-profile');if(host)mountWebsiteProfile(host);
})();