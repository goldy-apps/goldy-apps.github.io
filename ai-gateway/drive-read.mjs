import {createHash} from 'node:crypto';
import {validateRecord} from './records.mjs';
const folder='application/vnd.google-apps.folder';
const id=v=>{if(typeof v!=='string'||! /^[A-Za-z0-9_-]{1,250}$/.test(v))throw Error('Invalid Drive ID');return v;};
const fields='id,parents,trashed,mimeType,appProperties,version,modifiedTime,size';
export function memoryReader(grant,fetcher=fetch){
 const root=id(grant.rootId);
 if(typeof grant.uid!=='string'||!grant.uid||!grant.drivePermissionId||!grant.driveAccessToken)throw Error('Unverified grant');
 const owner=createHash('sha256').update('uid:'+grant.uid).digest('hex');
 const request=async path=>{
  const r=await fetcher('https://www.googleapis.com/drive/v3/'+path,{headers:{Authorization:'Bearer '+grant.driveAccessToken},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('Drive access failed');
  const bytes=await r.arrayBuffer();
  if(bytes.byteLength>1500000)throw Error('Drive response exceeds safe size');
  return JSON.parse(new TextDecoder().decode(bytes));
 };
 const metadata=async file=>request('files/'+id(file)+'?fields='+encodeURIComponent(fields));
 const verifyRoot=async()=>{
  const f=await metadata(root);
  if(f.id!==root||f.trashed||f.mimeType!==folder||f.appProperties?.goldyMemoryOwner!==owner||f.appProperties?.goldyMemoryRole!=='root')throw Error('Memory root identity mismatch');
 };
 const verifyRecord=(f,recordId)=>{if(!f||f.trashed||f.mimeType!=='application/json'||f.parents?.length!==1||f.parents[0]!==root||f.appProperties?.goldyMemoryRecord!==recordId||!f.version||Number(f.size)>1000000)throw Error('Record outside authorized memory root');};
 return {async search(query,limit=20){
  if(typeof query!=='string'||query.length>500||!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid search');
  const account=await request('about?fields=user(permissionId)');
  if(account.user?.permissionId!==grant.drivePermissionId)throw Error('Drive account mismatch');
  await verifyRoot();let pageToken='',seen=new Set(),out=[],count=0;
  do{
   const p=new URLSearchParams({q:"trashed = false and '"+root+"' in parents and mimeType = 'application/json' and appProperties has { key='goldyMemoryRecord' and value='placeholder' }".replace(" and appProperties has { key='goldyMemoryRecord' and value='placeholder' }",""),fields:'nextPageToken,incompleteSearch,files('+fields+')',pageSize:'100'});
   if(pageToken)p.set('pageToken',pageToken);
   const list=await request('files?'+p);
   if(list.incompleteSearch||!Array.isArray(list.files))throw Error('Incomplete memory listing');
   for(const row of list.files){
    if(!row.appProperties?.goldyMemoryRecord)continue;
    if(++count>500)throw Error('Memory library exceeds safe search limit');
    const f=await metadata(id(row.id));verifyRecord(f,row.appProperties.goldyMemoryRecord);
    const n=validateRecord(await request('files/'+id(f.id)+'?alt=media'));
    if(n.id!==f.appProperties.goldyMemoryRecord||seen.has(n.id))throw Error('Record identity conflict');
    const after=await metadata(f.id);verifyRecord(after,n.id);
    if(after.version!==f.version)throw Error('Record changed during read');
    seen.add(n.id);
    if([n.text,n.remark,n.document?.title,n.document?.plain].some(x=>typeof x==='string'&&x.toLowerCase().includes(query.toLowerCase())))out.push({id:n.id,text:n.text,remark:n.remark,document:n.document?{title:n.document.title,plain:n.document.plain}:undefined,reminder:n.reminder,created:n.created,updated:n.updated,revision:String(f.version)});
   }
   const next=list.nextPageToken||'';if(next&&next===pageToken)throw Error('Repeated page token');pageToken=next;
   if(++this.pages>50)throw Error('Too many pages');
  }while(pageToken);
  await verifyRoot();
  return {records:out.sort((a,b)=>b.updated-a.updated).slice(0,limit),matched:out.length,truncated:out.length>limit};
 },pages:0};
}
