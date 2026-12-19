/* One low-priority inventory scanner. It never plays audio. Shared storage and the
   durable coordinator decide whether synthesis is necessary. */
(()=>{'use strict';
const Voice=window.WMMicrosoftVoice;if(!Voice)return;
const CACHE='wordmatch-microsoft-bilingual-v9',URL_PATH='https://wordmatch-voice.442599013.workers.dev/tts';
// An older Worker can interpret a background request as billable foreground speech.
async function serverReady(){
 try{
  const response=await fetch(new URL('/health',URL_PATH),{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!response.ok)return false;
  const state=await response.json();
  return state?.version==='20261202-0251'&&state.ossAll===true&&state.coordinatorReady===true&&state.sttReady===true;
 }catch{return false;}
}
const pageItems=new Map(),pageDone=new Set(),keyFor=(text,locale)=>locale+'\n'+text;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const deadline=(p,ms=600)=>{let t;return Promise.race([p,new Promise((_,reject)=>t=setTimeout(()=>reject(Error('Cache timeout')),ms))]).finally(()=>clearTimeout(t));};let running=false,stopped=false,manifest=null,controller=null;
function prioritize(items,urgent=false){
 const recent=new Map();
 for(const i of items||[]){if(!i?.text||!i.locale)continue;const text=Voice.speechText(i.text);if(text.trim()&&!pageDone.has(keyFor(text,i.locale)))recent.set(keyFor(text,i.locale),[text,i.locale,0]);}
 if(urgent){const old=[...pageItems];pageItems.clear();for(const [k,v] of recent)pageItems.set(k,v);for(const [k,v] of old)if(!pageItems.has(k))pageItems.set(k,v);}
 else for(const [k,v] of recent)pageItems.set(k,v);
}
window.WMVoiceInventory={prioritize};
function actorKey(){return Voice.voiceFor('en-GB')+'|'+Voice.voiceFor('zh-CN');}
function progressKey(){return 'goldy-voice-inventory-v2:'+actorKey();}
function read(){try{return JSON.parse(localStorage.getItem(progressKey())||'{}')}catch{return {}}}
function store(progress){try{localStorage.setItem(progressKey(),JSON.stringify(progress))}catch{}}
async function request(row){
 const [raw,requested]=row,text=Voice.speechText(raw),locale=String(requested).startsWith('en')?'en-GB':'zh-CN';
 if(!text.trim())return 'local';
 const voice=Voice.voiceFor(locale),key=new URL('./__microsoft_audio_v6432__/'+voice+'/'+encodeURIComponent(text),location.href).href;
 let cache;try{cache=await deadline(caches.open(CACHE));if(await deadline(cache.match(key))||await deadline(cache.match(key.replace('__microsoft_audio_v6432__','__microsoft_audio_louder_v6481__'))))return 'local';}catch{}
 // Never start background work while active reading, recording, or a hidden page.
 if(Voice.busy()||window.WMSpeechInput?.Session?.active||document.hidden)return false;
 controller=new AbortController();const timeout=setTimeout(()=>controller?.abort(),30000);
 try{
  const response=await fetch(URL_PATH,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,locale,voice,background:true}),signal:controller.signal});
  if(!response.ok){window.WMVoiceInventoryDiagnostics={status:response.status,paused:true};return false;}
  if(response.headers.get('X-Microsoft-Voice')!==voice)return false;const blob=await response.blob();if(!blob.size||!blob.type.startsWith('audio/'))return false;
  if(cache)void cache.put(key,new Response(blob)).catch(()=>{});
  window.WMVoiceInventoryDiagnostics={status:200,shared:response.headers.get('X-Audio-Cache'),timing:response.headers.get('Server-Timing')};return 'remote';
 }catch{return false;}finally{clearTimeout(timeout);controller=null;}
}
async function scan(){
 if(running||stopped)return;running=true;
 try{
  if(!(await serverReady()))return;
  if(!manifest){const response=await fetch('content/voice-inventory.json?v=20261202-0251');if(!response.ok)return;manifest={version:'20261202-0251',rows:await response.json()};}
  const actor=actorKey(),progress=read(),done=new Set(progress.done||[]),params=new URLSearchParams(location.search),level=Number(params.get('level'))||0;
  const prioritized=manifest.rows.map((row,index)=>({row,index:row[3]||String(index)})).sort((a,b)=>Number(b.row[2]===level)-Number(a.row[2]===level));
  const identities=new Map(prioritized.map(p=>[keyFor(p.row[0],p.row[1]),p.index]));let localStreak=0,consecutiveFailures=0,checkedAt=Date.now();const deferred=new Map();
  while(!stopped&&!document.hidden&&actor===actorKey()&&document.body?.dataset.goldyVoicePolicy!=='on-demand'){
   if(Voice.busy()||window.WMSpeechInput?.Session?.active){await sleep(1000);continue;}
   const available=row=>!(deferred.get(keyFor(row[0],row[1]))>Date.now());
   const page=[...pageItems.entries()].find(([,row])=>available(row));
   const next=prioritized.find(p=>!done.has(p.index)&&available(p.row));
   if(!page&&!next)break;
   const row=page?page[1]:next.row;
   if(Date.now()-checkedAt>=15000){if(!(await serverReady()))break;checkedAt=Date.now();}
   const result=await request(row);if(result){
    if(actor!==actorKey())break;
    consecutiveFailures=0;
    if(page){pageItems.delete(page[0]);pageDone.add(page[0]);const id=identities.get(page[0]);if(id)done.add(id);}else done.add(next.index);
    if(result==='remote'||++localStreak%20===0){store({done:[...done]});await sleep(result==='remote'?3000:0);}
   }else{deferred.set(keyFor(row[0],row[1]),Date.now()+5*60*1000);consecutiveFailures++;await sleep(consecutiveFailures>=3?60000:15000);}
  }
   if(actor===actorKey())store({done:[...done]});
 }catch{}finally{running=false;if(!stopped&&!document.hidden)setTimeout(start,60000);}
}
// Keep background inventory intact, but never let it compete with homepage startup.
let homeStartupReady=!document.getElementById('home-stage');
function start(){
 if(!homeStartupReady)return;
 if(document.body?.dataset.goldyVoicePolicy==='on-demand')return;
 if(stopped||document.hidden||!['https://442599013-source.github.io','https://goldy-apps.github.io'].includes(location.origin))return;
 if(navigator.locks?.request){void navigator.locks.request('goldy-voice-background',{ifAvailable:true},async lock=>{if(lock)await scan();else setTimeout(start,30000);});}
 else void scan();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)controller?.abort();else start();});
window.addEventListener('pagehide',()=>{stopped=true;controller?.abort();});
window.addEventListener('pageshow',e=>{if(e.persisted){stopped=false;start();}});
window.addEventListener('wm-companions-change',()=>{pageDone.clear();controller?.abort();});
if(homeStartupReady)setTimeout(start,2000);
else{const release=()=>setTimeout(()=>{homeStartupReady=true;start()},10000);if(document.readyState==='complete')release();else window.addEventListener('load',release,{once:true})}
})();
