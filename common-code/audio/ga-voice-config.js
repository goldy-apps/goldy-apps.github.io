/* One Goldy Apps private voice endpoint. Only change ACTIVE_HOST after verified rollout.
 * workers.dev remains the current compatible address; future custom domain is allowed here.
 * Never accept an arbitrary user-entered origin for a Firebase bearer token. */
(function(g){
 'use strict';
 const ACTIVE_HOST='wordmatch-voice.442599013.workers.dev';
 const APPROVED_HOSTS=new Set(['wordmatch-voice.442599013.workers.dev','voice.goldyai.top']);
 if(!APPROVED_HOSTS.has(ACTIVE_HOST))throw Error('Invalid unified voice host');
 g.GoldyVoiceConfig=Object.freeze({privateEndpoint:'https://'+ACTIVE_HOST+'/ga-audio-private-v1'});
})(window);
