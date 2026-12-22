/* GA-AUDIO: authenticated, no-shared-cache Microsoft synthesis. Session-only LRU. */
(function(g){
 'use strict';
 let owner=null;const cache=new Map();let bytes=0;
 function clear(uid=null){if(uid===owner)return;cache.clear();bytes=0;owner=uid}
 function fail(message,status,code){return Object.assign(Error(message),{status,code})}
 async function getAudio(item,signal){
  const user=g.GoldyAccount?.state?.();if(!user?.uid||!user.emailVerified)throw fail('Sign in required',401,'AUTH_REQUIRED');
  clear(user.uid);
  const uid=user.uid,locale=item.locale,voice=g.WMMicrosoftVoice?.voiceFor(locale);
  if(!voice)throw Error('Voice unavailable');
  const key=voice+'\0'+item.text;
  if(signal.aborted)throw new DOMException('Stopped','AbortError');
  const check=()=>{if(signal.aborted||g.GoldyAccount?.state?.()?.uid!==uid)throw new DOMException('Stopped','AbortError')};
  if(cache.has(key)){const hit=cache.get(key);cache.delete(key);cache.set(key,hit);check();return hit;}
  const token=await user.getIdToken();check();
  const aborter=new AbortController(),abort=()=>aborter.abort();signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();
  const timer=setTimeout(abort,35000);
  try{
   const result=await fetch('https://wordmatch-voice.442599013.workers.dev/ga-audio-private-v1',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({text:item.text,locale,voice}),cache:'no-store',credentials:'omit',redirect:'error',signal:aborter.signal});
   if(!result.ok)throw fail('Private voice unavailable',result.status,result.status===401?'AUTH_REQUIRED':undefined);
   g.WMMicrosoftVoice.verifyVoice(result,voice);
   const blob=await result.blob();check();
   if(!blob.size||blob.size>8*1024*1024||!/^audio\//.test(blob.type))throw Error('Invalid audio');
   if(!cache.has(key)){cache.set(key,blob);bytes+=blob.size}
   while(cache.size>24||bytes>16*1024*1024){const k=cache.keys().next().value;bytes-=cache.get(k).size;cache.delete(k)}
   return blob;
  }finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
 }
 g.GoldyPrivateVoice={getAudio,clear,reset(){clear(null)}};
})(window);
