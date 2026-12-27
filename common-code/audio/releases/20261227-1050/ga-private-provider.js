/* GA-AUDIO: reuse the single existing audio CacheStorage with owner-keyed,
 * encrypted personal entries. The key-only IndexedDB stores no audio or text.
 * Do not fall through to public TTS or public OSS/KV. The existing authenticated
 * synthesis endpoint remains the only network miss path. */
(function(g){
 'use strict';
 const CACHE='wordmatch-microsoft-bilingual-v9',ROOT='/english/__goldy_account_audio_v1__/',DB='goldy-audio-device-keys-v1',MAX_BYTES=64*1024*1024,MAX_FILES=64;
 const encoder=new TextEncoder(),hex=a=>Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,'0')).join('');
 const memory=new Map(),jobs=new Map(),consentSession=new Set();let owner=null,keyJob=null,bytes=0;
 function fail(message,status,code){return Object.assign(Error(message),{status,code})}
 const abortError=()=>new DOMException('Stopped','AbortError');
 function clear(uid=null){
  if(uid===owner)return;
  for(const job of jobs.values())job.controller.abort();
  jobs.clear();memory.clear();bytes=0;keyJob=null;owner=uid;
 }
 const current=()=>g.GoldyAccount?.state?.();
 function check(uid,signal){
  const user=current();
  if(signal.aborted||owner!==uid||user?.uid!==uid||!user?.emailVerified)throw abortError();
 }
 const deadline=(promise,ms=g.navigator?.onLine===false?8000:1300)=>{let t;return Promise.race([promise,new Promise((_,reject)=>t=setTimeout(()=>reject(Error('Local cache timeout')),ms))]).finally(()=>clearTimeout(t))};
 const request=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Storage failure'))});
 function consentKey(uid){return 'goldy-audio-account-cache-consent-v1:'+uid}
 function hasConsent(uid){if(consentSession.has(uid))return true;try{return localStorage.getItem(consentKey(uid))==='yes'}catch{return false}}
 function allowConsent(uid){consentSession.add(uid);try{localStorage.setItem(consentKey(uid),'yes')}catch{}}
 async function getKeys(tag){
  const open=indexedDB.open(DB,1);
  open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('keys'))open.result.createObjectStore('keys')};
  const db=await request(open);
  try{
   let existing=await request(db.transaction('keys','readonly').objectStore('keys').get(tag));
   if(existing?.enc&&existing?.mac)return existing;
   const enc=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   const mac=await crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256',length:256},false,['sign']);
   // Re-read inside a write transaction; concurrent tabs share the same key.
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction('keys','readwrite'),store=tx.objectStore('keys'),get=store.get(tag);let value;
    get.onsuccess=()=>{value=get.result;if(!value?.enc||!value?.mac){value={enc,mac};store.put(value,tag)}};
    tx.oncomplete=()=>resolve(value);
    tx.onerror=tx.onabort=()=>reject(tx.error||Error('Key storage failure'));
   });
  }finally{db.close()}
 }
 // The four opted-in multilingual voices require effective locale in cache identity.
 const multilingual=new Set(['zh-CN-XiaoxiaoMultilingualNeural','zh-CN-XiaoyouMultilingualNeural','zh-CN-YunyiMultilingualNeural','zh-CN-YunfanMultilingualNeural']);
 const effectiveLocale=(locale,voice)=>multilingual.has(voice)?(String(locale).toLowerCase().startsWith('zh')?'zh-CN':'en-US'):g.WMMicrosoftVoice?.legacyVoice?.()?g.WMMicrosoftVoice.effectiveLocale(locale,voice):locale;
 const identity=(voice,locale)=>multilingual.has(voice)?voice+'\0'+effectiveLocale(locale,voice):voice;
 async function context(uid,voice,locale,text,signal){
  check(uid,signal);
  if(!g.crypto?.subtle||!g.indexedDB||!g.caches)return null;
  const tag=hex(await crypto.subtle.digest('SHA-256',encoder.encode('goldy-audio-owner-v1\0'+uid)));
  check(uid,signal);
  if(!keyJob){const promise=getKeys(tag);keyJob=promise;promise.catch(()=>{if(keyJob===promise)keyJob=null})}
  const keys=await deadline(keyJob);
  check(uid,signal);
  const digest=hex(await crypto.subtle.sign('HMAC',keys.mac,encoder.encode('azure-v1\0'+identity(voice,locale)+'\0'+text)));
  const prefix=new URL(ROOT+tag+'/',location.origin).href;
  const url=prefix+digest;
  const cache=await deadline(caches.open(CACHE));
  check(uid,signal);return {keys,url,prefix,cache};
 }
 async function readLocal(ctx,uid,signal){
  if(!ctx)return null;
  const hit=await deadline(ctx.cache.match(ctx.url));check(uid,signal);
  if(!hit)return null;
  const type=hit.headers.get('X-Goldy-Audio-Type'),ivHex=hit.headers.get('X-Goldy-Audio-IV');
  if(!/^audio\//.test(type||'')||!(/^[0-9a-f]{24}$/).test(ivHex||''))return null;
  const iv=Uint8Array.from(ivHex.match(/../g),x=>parseInt(x,16));
  const encrypted=await deadline(hit.arrayBuffer());
  if(encrypted.byteLength>8*1024*1024+16)return null;
  const data=await deadline(crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:encoder.encode(ctx.url)},ctx.keys.enc,encrypted));
  check(uid,signal);return data.byteLength?new Blob([data],{type}):null;
 }
 async function prune(ctx){
  // Only keys belonging to this authenticated owner are considered for pruning.
  const list=(await ctx.cache.keys()).filter(req=>req.url.startsWith(ctx.prefix)),rows=[];
  for(const req of list){const response=await ctx.cache.match(req);if(response)rows.push({req,at:Number(response.headers.get('X-Goldy-Audio-At'))||0,size:Number(response.headers.get('X-Goldy-Audio-Bytes'))||0})}
  rows.sort((a,b)=>b.at-a.at);let total=0;
  for(let i=0;i<rows.length;i++){total+=rows[i].size;if(i>=MAX_FILES||total>MAX_BYTES)await ctx.cache.delete(rows[i].req)}
 }
 async function writeLocal(ctx,blob,uid,signal){
  if(!ctx||!blob.size||blob.size>8*1024*1024)return;
  check(uid,signal);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(ctx.url)},ctx.keys.enc,await blob.arrayBuffer());
  check(uid,signal);
  await ctx.cache.put(ctx.url,new Response(encrypted,{headers:{'Content-Type':'application/octet-stream','X-Goldy-Audio-Type':blob.type,'X-Goldy-Audio-IV':hex(iv),'X-Goldy-Audio-At':String(Date.now()),'X-Goldy-Audio-Bytes':String(encrypted.byteLength)}}));
  void prune(ctx).catch(()=>{});
 }
 function remember(key,blob){
  if(!memory.has(key)){memory.set(key,blob);bytes+=blob.size}
  while(memory.size>24||bytes>16*1024*1024){const k=memory.keys().next().value;bytes-=memory.get(k).size;memory.delete(k)}
 }
 async function fetchAudio(item,user,voice,key,signal){
  const uid=user.uid;let ctx=null;
  try{
   ctx=await context(uid,voice,item.locale,item.text,signal);
   const cached=await readLocal(ctx,uid,signal);
   if(cached){remember(key,cached);return cached}
  }catch(e){check(uid,signal)}
  check(uid,signal);
  // Offline cache miss is explicit; do not attempt token refresh, synthesis, or public fallback.
  if(g.navigator?.onLine===false)throw fail('Offline audio not cached',0,'OFFLINE_AUDIO_MISS');
  const token=await user.getIdToken();check(uid,signal);
  const aborter=new AbortController(),abort=()=>aborter.abort();signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();
  const timer=setTimeout(abort,35000);
  try{
   const result=await fetch(g.GoldyVoiceConfig.privateEndpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({text:item.text,locale:effectiveLocale(item.locale,voice),voice}),cache:'no-store',credentials:'omit',redirect:'error',signal:aborter.signal});
   if(!result.ok)throw fail('Private voice unavailable',result.status,result.status===401?'AUTH_REQUIRED':undefined);
   g.WMMicrosoftVoice.verifyVoice(result,voice);
   const blob=await result.blob();check(uid,signal);
   if(!blob.size||blob.size>8*1024*1024||!/^audio\//.test(blob.type))throw Error('Invalid audio');
   remember(key,blob);
   // Complete local write before returning to cover the next click/reload.
   try{await deadline(writeLocal(ctx,blob,uid,signal),1800)}catch(e){check(uid,signal)}
   return blob;
  }finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
 }
 async function getAudio(item,signal){
  const user=current();if(!user?.uid||!user.emailVerified)throw fail('Sign in required',401,'AUTH_REQUIRED');
  clear(user.uid);const uid=user.uid,voice=g.WMMicrosoftVoice?.voiceFor(item.locale);check(uid,signal);
  if(!hasConsent(uid))throw fail('Audio consent required',403,'CONSENT_REQUIRED');
  if(!voice)throw Error('Voice unavailable');
  const key=identity(voice,item.locale)+'\0'+item.text;
  if(memory.has(key)){const hit=memory.get(key);memory.delete(key);memory.set(key,hit);return hit}
  let job=jobs.get(key);
  if(!job){
   const controller=new AbortController();
   job={controller,promise:null};
   const itemJob=job;
   job.promise=fetchAudio(item,user,voice,key,controller.signal).finally(()=>{if(jobs.get(key)===itemJob)jobs.delete(key)});
   jobs.set(key,job);
  }
  let abort;
  try{
   const blob=await Promise.race([job.promise,new Promise((_,reject)=>{abort=()=>reject(abortError());signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort()})]);
   check(uid,signal);return blob;
  }finally{signal.removeEventListener('abort',abort)}
 }
 g.GoldyPrivateVoice={getAudio,clear,reset(){clear(null)},hasConsent,allowConsent};
 })(window);
