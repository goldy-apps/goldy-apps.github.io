import {createHash} from 'node:crypto';
import {validateRecord} from './records.mjs';
const folder='application/vnd.google-apps.folder';
const id=v=>{if(typeof v!=='string'||! /^[A-Za-z0-9_-]{1,250}$/.test(v))throw Error('Invalid Drive ID');return v;};
const fields='id,parents,trashed,mimeType,appProperties,version,modifiedTime,size';
export function memoryReader(grant,fetcher=fetch){
 const root=id(grant.rootId);
 if(typeof grant.uid!=='string'||!grant.uid||!grant.drivePermissionId||!grant.driveAccessToken||!Number.isFinite(grant.expiresAt))throw Error('Unverified grant');
 const owner=createHash('sha256').update('uid:'+grant.uid).digest('hex');
 const request=async(path,deadline)=>{
  const remaining=Math.min(15000,deadline-Date.now(),grant.expiresAt-Date.now());
  if(remaining<=0)throw Error('Read timed out or authorization expired');
  const r=await fetcher('https://www.googleapis.com/drive/v3/'+path,{headers:{Authorization:'Bearer '+grant.driveAccessToken},redirect:'error',signal:AbortSignal.timeout(remaining)});
  if(!r.ok||!r.body)throw Error('Drive access failed');
  const reader=r.body.getReader(),chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>1500000)throw Error('Drive response exceeds safe size');chunks.push(value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
  if(Date.now()>=grant.expiresAt||Date.now()>=deadline)throw Error('Read timed out or authorization expired');
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
 };
 const metadata=(file,deadline)=>request('files/'+id(file)+'?fields='+encodeURIComponent(fields),deadline);
 const verifyRoot=async deadline=>{
  const f=await metadata(root,deadline);
  if(f.id!==root||f.trashed||f.mimeType!==folder||f.appProperties?.goldyMemoryOwner!==owner||f.appProperties?.goldyMemoryRole!=='root')throw Error('Memory root identity mismatch');
 };
 const verifyRecord=(f,fileId,recordId)=>{if(!f||f.id!==fileId||f.trashed||f.mimeType!=='application/json'||f.parents?.length!==1||f.parents[0]!==root||f.appProperties?.goldyMemoryRecord!==recordId||!f.version||!Number.isFinite(Number(f.size))||Number(f.size)>1000000)throw Error('Record outside authorized memory root');};
 return {async search(query,limit=20){
  if(typeof query!=='string'||query.length>500||!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid search');
  const deadline=Date.now()+25000;
  const account=await request('about?fields=user(permissionId)',deadline);
  if(account.user?.permissionId!==grant.drivePermissionId)throw Error('Drive account mismatch');
  await verifyRoot(deadline);let pageToken='',seen=new Set(),tokens=new Set(),out=[],count=0,pages=0;
  do{
   if(++pages>50)throw Error('Too many pages');
   const p=new URLSearchParams({q:"trashed = false and '"+root+"' in parents and mimeType = 'application/json'",fields:'nextPageToken,incompleteSearch,files('+fields+')',pageSize:'100'});
   if(pageToken)p.set('pageToken',pageToken);
   const list=await request('files?'+p,deadline);
   if(list.incompleteSearch||!Array.isArray(list.files))throw Error('Incomplete memory listing');
   for(const row of list.files){
    if(!row.appProperties?.goldyMemoryRecord)continue;
    if(++count>500)throw Error('Memory library exceeds safe search limit');
    const fileId=id(row.id),recordId=row.appProperties.goldyMemoryRecord;
    await verifyRoot(deadline);
    const f=await metadata(fileId,deadline);verifyRecord(f,fileId,recordId);
    const n=validateRecord(await request('files/'+fileId+'?alt=media',deadline));
    if(n.id!==recordId||seen.has(n.id))throw Error('Record identity conflict');
    const after=await metadata(fileId,deadline);verifyRecord(after,fileId,recordId);
    if(after.version!==f.version)throw Error('Record changed during read');
    seen.add(n.id);
    if([n.text,n.remark,n.document?.title,n.document?.plain].some(x=>typeof x==='string'&&x.toLowerCase().includes(query.toLowerCase())))out.push({id:n.id,text:n.text,remark:n.remark,document:n.document?{title:n.document.title,plain:n.document.plain}:undefined,reminder:n.reminder,created:n.created,updated:n.updated,revision:String(f.version)});
   }
   pageToken=list.nextPageToken||'';if(pageToken&&tokens.has(pageToken))throw Error('Repeated page token');tokens.add(pageToken);
  }while(pageToken);
  await verifyRoot(deadline);
  const records=[];let bytes=0;for(const row of out.sort((a,b)=>b.updated-a.updated).slice(0,limit)){const n=Buffer.byteLength(JSON.stringify(row));if(bytes+n>500000)break;bytes+=n;records.push(row)}
  return {records,matched:out.length,truncated:out.length>records.length};
 }};
}
