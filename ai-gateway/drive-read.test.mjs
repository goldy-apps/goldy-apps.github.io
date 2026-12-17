import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {memoryReader} from './drive-read.mjs';
function fixture({wrongAccount=false,wrongRoot=false,moved=false,changed=false,duplicate=false,cycle=false}={}){
 const owner=createHash('sha256').update('uid:user1').digest('hex');
 const grant={uid:'user1',rootId:'root1',drivePermissionId:'account1',driveAccessToken:'test-only',expiresAt:Date.now()+60000};
 const root={id:'root1',mimeType:'application/vnd.google-apps.folder',appProperties:{goldyMemoryOwner:wrongRoot?'other':owner,goldyMemoryRole:'root'}};
 const item={id:'file1',parents:[moved?'outside':'root1'],mimeType:'application/json',appProperties:{goldyMemoryRecord:'record1'},version:'1',size:'100'};
 let metaReads=0,mediaReads=0;
 const fetcher=async url=>{const u=new URL(url);assert.equal(u.origin,'https://www.googleapis.com');const path=u.pathname.split('/').slice(3).join('/');let result;
 if(path==='about')result={user:{permissionId:wrongAccount?'other':'account1'}};
 else if(path==='files/root1')result=root;
 else if(path==='files'){assert.match(u.searchParams.get('q'),/'root1' in parents/);result={files:cycle?[]:duplicate?[item,item]:[item],nextPageToken:cycle?'same':undefined};}
 else if(path==='files/file1'&&u.searchParams.get('alt')==='media'){mediaReads++;result={id:'record1',text:'测试便签',created:1,updated:2};}
 else if(path==='files/file1'){metaReads++;result={...item,version:changed&&metaReads>1?'2':'1'};}
 else throw Error('Unexpected path '+path);
 return new Response(JSON.stringify(result));};
 return {reader:memoryReader(grant,fetcher),mediaReads:()=>mediaReads};
}
test('reads only bound root and returns native record revision',async()=>{const f=fixture();const r=await f.reader.search('测试');assert.equal(r.records[0].id,'record1');assert.equal(r.records[0].revision,'1');assert.equal(r.matched,1)});
test('refuses wrong account or root before reading content',async()=>{for(const opts of [{wrongAccount:true},{wrongRoot:true}]){const f=fixture(opts);await assert.rejects(f.reader.search(''));assert.equal(f.mediaReads(),0)}});
test('refuses moved record before reading content',async()=>{const f=fixture({moved:true});await assert.rejects(f.reader.search(''));assert.equal(f.mediaReads(),0)});
test('refuses changed revision, duplicate record and pagination cycle',async()=>{for(const opts of [{changed:true},{duplicate:true},{cycle:true}])await assert.rejects(fixture(opts).reader.search(''))});
