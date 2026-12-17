import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareCreate,prepareUpdate} from './records.mjs';
const now=Date.parse('2026-12-17T07:00:00Z');
test('combined request produces a single native record, stable identity and reminder time',()=>{
 const input={request_id:'req1',note:{title:'任务',content:'续缴会员费'},reminder:{remind_at:'2026-12-30T09:00:00+11:00',timezone:'Australia/Hobart'}};
 const a=prepareCreate('create_note_and_reminder',input,'u1',now);
 assert.equal(a.reminder.at,Date.parse(input.reminder.remind_at));assert.equal(a.due,'2026-12-30');assert.equal(a.dueTime,'09:00');assert.equal(a.reminder.method,'local');assert.equal(a.reminder.fired,false);
 assert.equal(a.id,prepareCreate('create_note_and_reminder',input,'u1',now+100).id);assert.notEqual(a.id,prepareCreate('create_note_and_reminder',input,'u2',now).id);
});
test('reject ambiguous reminder and unsafe patch',()=>{
 assert.throws(()=>prepareCreate('create_reminder',{request_id:'r',title:'t',content:'c',remind_at:'2026-12-30T09:00:00'},'u',now));
 const record={id:'x',text:'original',created:now,updated:now,_driveVersion:'2',unknown:123};
 assert.throws(()=>prepareUpdate(record,{text:'new'},'1',now));assert.throws(()=>prepareUpdate(record,{id:'y'},'2',now));
 assert.equal(prepareUpdate(record,{text:'new'},'2',now).unknown,123);
});
test('plain document is escaped and native rich text',()=>{
 const n=prepareCreate('save_document',{request_id:'r',title:'title',content:'<script>alert(1)</script>',format:'plain'},'u',now);
 assert.equal(n.document.kind,'rich-text-v1');assert.ok(n.document.html.includes('&lt;script&gt;'));assert.ok(!n.document.html.includes('<script>'));
});
