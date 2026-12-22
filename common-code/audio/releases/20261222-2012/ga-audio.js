/* GA-AUDIO release build: reuse existing WMMicrosoftVoice synthesis and cache for public
 * content; retain a single native media item so no JS segment transition is needed
 * while the page is suspended. Private text requires an explicitly authorized
 * isolated provider and must never fall through to the public cache. */
(function(g){
 'use strict';
 const RATE=24000, MAX_SAMPLES=RATE*60*30;
 const aborted=()=>new DOMException('Stopped','AbortError');
 function check(signal){if(signal.aborted)throw aborted();}
 function wav(parts){
  const samples=parts.reduce((sum,p)=>sum+p.length,0);
  if(!samples||samples>MAX_SAMPLES)throw Error('Invalid narration length');
  const b=new ArrayBuffer(44+samples*2),v=new DataView(b);
  const tag=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i))};
  tag(0,'RIFF');v.setUint32(4,b.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,samples*2,true);
  let at=44;for(const p of parts)for(const x of p){const y=Math.max(-1,Math.min(1,x));v.setInt16(at,y<0?y*32768:y*32767,true);at+=2}
  return new Blob([b],{type:'audio/wav'});
 }
 // Reuse the English canonical keys and cache container for every consumer.
 // Preserve old app-path entries: copy only a requested public audio on hit.
 function sharedPublicVoice(){
  const Base=g.WMMicrosoftVoice;
  class SharedPublicVoice extends Base {
   audioKey(text,locale){
    const old=super.audioKey(text,locale),canonical=new URL(old.key);
    canonical.pathname='/english/'+canonical.pathname.split('/').slice(-3).join('/');
    return {voice:old.voice,key:canonical.href};
   }
   async getAudio(text,locale,signal){
    check(signal);
    const old=super.audioKey(text,locale),shared=this.audioKey(text,locale);
    if(old.key!==shared.key&&!this.repeatAudio.has(shared.key)){
     const bounded=async(p,ms=350)=>{let t;try{return await Promise.race([p,new Promise((_,reject)=>t=setTimeout(()=>reject(Error('Cache timeout')),ms))])}finally{clearTimeout(t)}};
     const enhanced=k=>k.replace('__microsoft_audio_v6432__','__microsoft_audio_louder_v6481__');
     try{
      const cache=await bounded(caches.open('wordmatch-microsoft-bilingual-v9'));
      const sharedEnhanced=await bounded(cache.match(enhanced(shared.key)));
      const sharedRaw=sharedEnhanced||await bounded(cache.match(shared.key));
      if(!sharedRaw){
       for(const [from,to] of [[enhanced(old.key),enhanced(shared.key)],[old.key,shared.key]]){
        const prior=await bounded(cache.match(from));
        if(!prior)continue;
        const blob=await bounded(prior.blob(),600);
        check(signal);
        if(!blob.size||!blob.type.startsWith('audio/'))continue;
        this.remember(shared.key,blob);
        void cache.put(to,new Response(blob)).catch(()=>{});
        return blob;
       }
      }
     }catch(e){check(signal)}
    }
    return super.getAudio(text,locale,signal);
   }
  }
  return new SharedPublicVoice(new Audio());
 }
 class GoldyAudio {
  constructor({audio=new Audio(),privateProvider=null,onState=()=>{},onError=()=>{}}={}){
   this.audio=audio;this.privateProvider=privateProvider;this.onState=onState;this.onError=onError;this.state='ready';this.session=null;this.voice=null;this.url=null;this.unlockURL=null;this.handlers=[];
   audio.preload='auto';audio.playsInline=true;audio.setAttribute('playsinline','');
   this.listen('play',()=>{if(this.session&&this.url)this.set('playing')});
   this.listen('pause',()=>{if(this.session&&this.url&&!audio.ended)this.set('paused')});
   this.listen('ended',()=>{if(this.url&&this.audio.ended)this.stop()});
   this.listen('error',()=>{if(this.session&&this.url){this.stop();this.onError(Error('Audio playback failed'))}});
   this.listen('timeupdate',()=>this.position());
  }
  listen(type,fn){this.audio.addEventListener(type,fn);this.handlers.push([type,fn]);}
  set(state){this.state=state;this.onState(state);try{if(navigator.mediaSession&&this.session)navigator.mediaSession.playbackState=state==='playing'?'playing':state==='paused'?'paused':'none'}catch{}}
  position(){try{const a=this.audio;if(this.session&&Number.isFinite(a.duration)&&a.duration>0)navigator.mediaSession?.setPositionState({duration:a.duration,position:Math.min(a.currentTime,a.duration),playbackRate:a.playbackRate})}catch{}}
  media(title){
   const m=navigator.mediaSession;if(!m)return;
   try{m.metadata=new MediaMetadata({title,artist:'Goldy Apps'})}catch{}
   const actions={play:()=>void this.resume(),pause:()=>this.pause(),stop:()=>this.stop(),seekto:d=>{if(Number.isFinite(d.seekTime)&&Number.isFinite(this.audio.duration))this.audio.currentTime=Math.min(this.audio.duration,Math.max(0,d.seekTime))}};
   for(const [k,fn] of Object.entries(actions))try{m.setActionHandler(k,fn)}catch{}
  }
  stop(){
   const old=this.session;this.session=null;old?.abort();this.voice?.cancelPageWarm?.();this.audio.pause();this.audio.removeAttribute('src');this.audio.load();if(this.url)URL.revokeObjectURL(this.url);this.url=null;if(this.unlockURL)URL.revokeObjectURL(this.unlockURL);this.unlockURL=null;
   if(old)this.set('ready');else this.state='ready';if(old)try{const m=navigator.mediaSession;if(m){for(const type of ['play','pause','stop','seekto'])try{m.setActionHandler(type,null)}catch{}m.playbackState='none';m.metadata=null;try{m.setPositionState()}catch{}}}catch{}
  }
  pause(){if(this.url&&this.session)this.audio.pause();}
  async resume(){
   if(!this.url||!this.session)return;
   const session=this.session;
   try{g.WMMicrosoftVoice?.restoreOutput?.();await this.audio.play();if(this.session===session)this.set('playing')}
   catch(e){if(this.session===session){this.set('paused');this.onError(e)}}
  }
  unlock(){
   // Set the device playback route during the user's gesture. Safari may still require a second tap after network preparation.
   try{
    g.WMMicrosoftVoice?.restoreOutput?.();if(navigator.audioSession)navigator.audioSession.type='playback';
    if(!this.session&&!this.url){
     if(this.unlockURL)URL.revokeObjectURL(this.unlockURL);
     this.unlockURL=URL.createObjectURL(wav([new Float32Array(RATE/10)]));
     this.audio.src=this.unlockURL;
     // Safari grants media permission per element; prepare this same element within gesture.
     // No visible playing state until real narration is attached.
     Promise.resolve(this.audio.play()).catch(()=>{});
    }
   }catch{}
  }
  async start(items,{privacy='private',rate=1,title='Goldy Apps'}={}){
   if(this.session||this.url)this.stop();
   if(!items.length){this.stop();return;}
   if(privacy!=='public'&&!this.privateProvider){this.stop();this.onError(Object.assign(Error('Private voice provider unavailable'),{code:'PRIVATE_PROVIDER_REQUIRED'}));return;}
   if(privacy==='public'&&!g.WMMicrosoftVoice){this.stop();this.onError(Error('Voice unavailable'));return;}
   const Offline=g.OfflineAudioContext||g.webkitOfflineAudioContext;
   if(!Offline){this.stop();this.onError(Error('Audio preparation unavailable'));return;}
   const session=new AbortController();this.session=session;const signal=session.signal;this.set('loading');
   try{
    // No automatic synthesis or background warming. Fetch one chunk at a time;
    // the existing service's request limit and cache are retained.
    if(privacy==='public'&&!this.voice)this.voice=sharedPublicVoice();
    const parts=[];let total=0;
    for(const item of items){
     check(signal);
     if(!item.text||item.text.length>1500)throw Error('Invalid speech segment');
     const blob=privacy==='public'?await this.voice.getAudio(item.text,item.locale,signal):await this.privateProvider(item,signal);
     check(signal);if(!blob?.size||!blob.type.startsWith('audio/'))throw Error('Invalid audio');
     const decoder=new Offline(1,1,RATE);const decoded=await decoder.decodeAudioData(await blob.arrayBuffer());check(signal);
     if(decoded.sampleRate!==RATE)throw Error('Unexpected sample rate');
     const mono=new Float32Array(decoded.length);
     for(let c=0;c<decoded.numberOfChannels;c++){const d=decoded.getChannelData(c);for(let j=0;j<d.length;j++)mono[j]+=d[j]/decoded.numberOfChannels;}
     total+=mono.length;if(total>MAX_SAMPLES)throw Error('Narration exceeds 30 minutes');parts.push(mono);
    }
    check(signal);this.url=URL.createObjectURL(wav(parts));this.audio.src=this.url;if(this.unlockURL){URL.revokeObjectURL(this.unlockURL);this.unlockURL=null;}this.audio.playbackRate=rate;this.media(title);
    await this.resume();
   }catch(e){if(this.session===session){this.stop();if(e.name!=='AbortError')this.onError(e)}}
  }
  destroy(){this.stop();for(const [type,fn] of this.handlers)this.audio.removeEventListener(type,fn);this.voice?.destroy?.();}
 }
 g.GoldyAudio=GoldyAudio;GoldyAudio.wav=wav;
})(window);
