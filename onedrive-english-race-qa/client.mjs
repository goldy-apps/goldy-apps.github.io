const CLIENT='ed984905-203e-4cfa-9aec-ee47abd510f3',SCOPE='onedrive-personal-appfolder-english-race-v1';
const MS_SCOPE='https://graph.microsoft.com/Files.ReadWrite.AppFolder https://graph.microsoft.com/User.Read offline_access';
const KEY='goldy.oneDrive.englishRaceQa.pending.v1';
const KEY_RE=/^[A-Za-z0-9_-]{43}$/;
const APP_ROUTES=new Set(['/onedrive-english-race-qa/']);
const bad=code=>Object.assign(Error(code),{code});
const currentFromAccount=async()=>{for(let i=0;i<20&&!window.GoldyAccount?.whenReady;i++)await new Promise(r=>setTimeout(r,50));const service=window.GoldyAccount;if(!service?.whenReady)return null;let timeout;try{const result=await Promise.race([service.whenReady(),new Promise(r=>timeout=setTimeout(()=>r(null),10000))]);return result?.ready?result.user:null}finally{clearTimeout(timeout)}};
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
function backend(endpoint){
 if(!endpoint)return '';
 const u=new URL(endpoint);
 if(u.protocol!=='https:'||u.hostname!=='goldy-onedrive-english-race-qa.442599013.workers.dev'||u.pathname!=='/'||u.search||u.hash||u.username||u.password||u.port)throw bad('invalid_endpoint');
 return u.origin;
}
export function createOneDriveClient({endpoint='',getUser=currentFromAccount,fetcher=fetch,storage=globalThis.sessionStorage,clock=()=>Date.now(),navigate=url=>location.assign(url),currentUser=()=>window.GoldyAccount?.state?.()||null,language=()=>document.documentElement.lang||'zh'}={}){
 const origin=backend(endpoint);
 async function requireUser(){
  const u=await getUser();
  if(!u?.uid||u.emailVerified!==true||typeof u.getIdToken!=='function'||currentUser()?.uid!==u.uid)throw bad('verified_goldy_account_required');
  return u;
 }
 function still(u){if(currentUser()?.uid!==u.uid||currentUser()?.emailVerified!==true)throw bad('goldy_account_changed')}
 async function request(op,payload={},opts={}){
  if(!origin)throw bad('onedrive_unavailable');
  const u=opts.user||await requireUser();still(u);const token=await u.getIdToken();still(u);
  const isBinary=opts.binary===true;
  const r=await fetcher(origin+'/onedrive/api/'+op+(opts.query||''),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':isBinary?'application/octet-stream':'application/json'},body:isBinary?payload:JSON.stringify(payload),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  still(u);
  if(!r.ok){let j;try{j=await r.json()}catch{}throw bad(typeof j?.code==='string'&&/^[a-z0-9_]{1,64}$/.test(j.code)?j.code:'onedrive_unavailable')}
  if(opts.response==='binary'){const b=await r.arrayBuffer();still(u);return b}
  const j=await r.json();still(u);return j;
 }
 function pending(){
  try{const p=JSON.parse(storage.getItem(KEY)||'null');if(!p||!KEY_RE.test(p.finishKey)||typeof p.uid!=='string'||!Number.isSafeInteger(p.expires)||p.expires<=clock()||!APP_ROUTES.has(p.returnPath)||p.expires>clock()+10*60*1000){storage.removeItem(KEY);return null}return p}catch{return null}
 }
 function clear(){try{storage.removeItem(KEY)}catch{}}
 async function status(){const s=await request('status');if(s.mode!=='english-synthetic-race-qa-v1')throw bad('race_unavailable');return s}
 async function start(returnPath='/onedrive-english-race-qa/'){
  if(!APP_ROUTES.has(returnPath))throw bad('invalid_return');
  const u=await requireUser(),existing=pending();
  if(existing&&existing.uid!==u.uid)clear();
  // Must be called by a user click after visible OneDrive consent disclosure.
  const j=await request('start',{scope:SCOPE,confirmed:true},{user:u});still(u);
  const url=new URL(j.authorizeUrl);
  if(url.origin!=='https://login.microsoftonline.com'||url.pathname!=='/consumers/oauth2/v2.0/authorize'||url.searchParams.get('client_id')!==CLIENT||url.searchParams.get('redirect_uri')!==origin+'/onedrive/oauth/callback'||url.searchParams.get('response_mode')!=='form_post'||url.searchParams.get('response_type')!=='code'||url.searchParams.get('scope')!==MS_SCOPE||url.username||url.password||url.port||url.hash||url.searchParams.get('code_challenge_method')!=='S256'||!KEY_RE.test(url.searchParams.get('state'))||!KEY_RE.test(url.searchParams.get('code_challenge'))||!KEY_RE.test(j.finishKey)||!Number.isSafeInteger(j.expires)||j.expires<=clock()||j.expires>clock()+10*60*1000)throw bad('invalid_authorization_url');
  try{storage.setItem(KEY,JSON.stringify({uid:u.uid,finishKey:j.finishKey,expires:j.expires,returnPath}));if(pending()?.finishKey!==j.finishKey)throw Error('storage')}catch{throw bad('device_storage_unavailable')}
  still(u);navigate(url.href);
 }
 async function finish(){
  const p=pending();if(!p)throw bad('no_pending_on_this_device');
  const u=await requireUser();if(u.uid!==p.uid){clear();throw bad('goldy_account_changed')}
  const j=await request('finish',{finishKey:p.finishKey},{user:u});if(j.bound!==true)throw bad('authorization_not_confirmed');
  clear();return {bound:true,returnPath:p.returnPath};
 }
 async function disconnect(){const r=await request('disconnect',{confirmed:true});if(r.bound!==false)throw bad('disconnect_not_confirmed');clear();return r}
 async function runRace(){const u=await requireUser(),s=await request('status',{}, {user:u});if(s.mode!=='english-synthetic-race-qa-v1'||s.raceReady!==true||s.bound!==true)throw bad('race_unavailable');const p=await request('race-prepare',{confirmed:true},{user:u});if(!KEY_RE.test(p.nonce)||p.oneUse!==true||!Number.isSafeInteger(p.expires)||p.expires<=clock()||p.expires>clock()+120000)throw bad('race_unavailable');still(u);return request('race-execute',{nonce:p.nonce},{user:u})}
 return {available:()=>!!origin,pending,status,start,finish,disconnect,probe:()=>request('probe'),runRace};
}
