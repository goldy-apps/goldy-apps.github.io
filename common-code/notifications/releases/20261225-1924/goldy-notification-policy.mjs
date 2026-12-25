/* Goldy Apps notification governance, candidate 20261225-1924.
 * Only category permissions belong here. iOS/Android own display, sound,
 * Focus and Do Not Disturb. Apps own business rules and reminder schedules. */
export const VERSION='20261225-1924';
export const APP_IDS=Object.freeze(['english','ledger','drive','destiny','period','marketing','memory','world','mail','website','angel','resume']);
const categories={
 'mail.gmail.new':{app:'mail',zh:'Gmail 新邮件',en:'New Gmail messages',source:'gmail-inbox',bodyZh:'收到新邮件。',bodyEn:'You have new mail.'},
 'mail.qq.new':{app:'mail',zh:'QQ 新邮件',en:'New QQ messages',source:'qq-inbox',bodyZh:'收到新邮件。',bodyEn:'You have new mail.'},
 'mail.ali.new':{app:'mail',zh:'阿里邮箱新邮件',en:'New Ali Mail messages',source:'ali-inbox',bodyZh:'收到新邮件。',bodyEn:'You have new mail.'},
 'memory.reminder.due':{app:'memory',zh:'定时提醒',en:'Scheduled reminders',source:'memory-user-reminder',bodyZh:'你设置的提醒已到时间。',bodyEn:'A reminder you set is due.'}
};
for(const v of Object.values(categories))Object.freeze(v);
export const CATEGORIES=Object.freeze(categories);
export const validCategory=id=>typeof id==='string'&&Object.hasOwn(CATEGORIES,id);
export const knownApp=app=>typeof app==='string'&&APP_IDS.includes(app);
export const listCategories=app=>Object.entries(CATEGORIES).filter(([,v])=>!app||v.app===app).map(([id,v])=>({id,...v}));
export function strictAllowed(value){if(!Array.isArray(value)||value.length>Object.keys(CATEGORIES).length||value.some(x=>!validCategory(x))||new Set(value).size!==value.length)throw Error('invalid_categories');return [...value].sort()}
export function defaults(){return {schema:1,revision:0,allowed:[],enabledSince:{}}}
export function normalizePrefs(raw){try{if(raw?.schema!==1||!Number.isSafeInteger(raw.revision)||raw.revision<0)return defaults();const allowed=strictAllowed(raw.allowed);if(allowed.some(k=>!Number.isFinite(raw.enabledSince?.[k])||raw.enabledSince[k]<0))return defaults();return{schema:1,revision:raw.revision,allowed,enabledSince:Object.fromEntries(allowed.map(k=>[k,raw.enabledSince[k]]))}}catch{return defaults()}}
export function mayNotify(preferences,device,event,{liveCategories,now=Date.now()}={}){
 const p=normalizePrefs(preferences),rule=CATEGORIES[event?.category];
 // Live producer availability is separate from category registration. Unknown,
 // disabled, promotional, routine sync, history replay and cross-app are denied.
 if(!rule||!validCategory(event.category)||!liveCategories?.has(event.category)||!p.allowed.includes(event.category))return false;
 if(typeof event.uid!=='string'||!event.uid||!device||device.consent!==true||device.active!==true||device.uid!==event.uid||device.app!==rule.app||event.app!==rule.app||event.source!==rule.source||typeof event.eventId!=='string'||!event.eventId||event.eventId.length>256)return false;
 if(!Number.isFinite(event.occurredAt)||!Number.isFinite(device.since)||event.occurredAt<device.since||event.occurredAt<p.enabledSince[event.category]||event.occurredAt>now+60000||now-event.occurredAt>86400000)return false;
 return true;
}
export function notificationText(category,lang,brand){const r=CATEGORIES[category];if(!validCategory(category)||!brand||brand.id!==r.app||typeof brand.brand?.[lang==='en'?'en':'zh']!=='string'||typeof brand.home!=='string'||!/^\/[a-z-]+\/?$/.test(brand.home))throw Error('invalid_notification');return{title:brand.brand[lang==='en'?'en':'zh'],body:lang==='en'?r.bodyEn:r.bodyZh,home:brand.home}}
