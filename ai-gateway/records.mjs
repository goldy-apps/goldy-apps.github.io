import {createHash} from 'node:crypto';
export const ID=/^[a-zA-Z0-9_-]{1,128}$/;
const fail=message=>{throw new Error(message)};
const text=(v,max=200000)=>typeof v==='string'&&v.trim()&&v.length<=max?v:fail('Invalid text');
const escapeHtml=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function validateRecord(n){
 if(!n||!ID.test(n.id||'')||typeof n.text!=='string'||!Number.isFinite(n.created)||!Number.isFinite(n.updated)||JSON.stringify(n).length>1000000)fail('Invalid native record');
 return n;
}
export function prepareCreate(operation,input,uid,now=Date.now()){
 if(!uid||!ID.test(input.request_id||''))fail('Missing identity or request ID');
 const id='ai_'+createHash('sha256').update(JSON.stringify([uid,input.request_id])).digest('hex');
 const n={id,created:now,updated:now,category:null,reminder:null};
 if(operation==='save_document'){
  if(input.format!=='plain')fail('Only plain text document input is currently supported');
  const title=text(input.title,200),plain=text(input.content);
  n.text=title;n.document={kind:'rich-text-v1',title,plain,html:plain.split(/\r?\n/).map(s=>'<p>'+escapeHtml(s)+'</p>').join('')};
 }else if(['create_note','create_reminder','create_note_and_reminder'].includes(operation)){
  const note=operation==='create_note_and_reminder'?input.note:input;
  if(!note)fail('Missing note');n.text=[text(note.title,200),text(note.content)].join('\n');
  if(operation!=='create_note'){
   const r=operation==='create_note_and_reminder'?input.reminder:input;
   if(!r||typeof r.remind_at!=='string'||!/(?:Z|[+-]\d\d:\d\d)$/.test(r.remind_at))fail('Explicit timezone offset required');
   const at=Date.parse(r.remind_at);
   if(!Number.isFinite(at)||at<=now)fail('Future reminder time required');
   const tz=r.timezone||'Australia/Hobart';
   const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
   const p=Object.fromEntries(fmt.formatToParts(at).map(x=>[x.type,x.value]));
   n.due=p.year+'-'+p.month+'-'+p.day;n.dueTime=p.hour+':'+p.minute;
   n.reminder={at,method:'local',repeat:'none',fired:false};
   if(r.due_date&&r.due_date!==n.due)fail('Separate deadline cannot be represented as reminder date without losing information');
  }
 }else fail('Unknown operation');
 return validateRecord(n);
}
export function prepareUpdate(existing,patch,expectedRevision,now=Date.now()){
 validateRecord(existing);
 if(!expectedRevision||String(existing._driveVersion)!==expectedRevision)fail('Revision conflict');
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||!Object.keys(patch).length||Object.keys(patch).some(k=>!['text','remark'].includes(k)))fail('Unsupported patch');
 if(existing.document&&Object.hasOwn(patch,'text'))fail('Document edits require document-specific adapter');
 const next={...existing,updated:now};
 if(Object.hasOwn(patch,'text'))next.text=text(patch.text);
 if(Object.hasOwn(patch,'remark')){if(typeof patch.remark!=='string'||patch.remark.length>10000)fail('Invalid remark');next.remark=patch.remark;}
 return validateRecord(next);
}
