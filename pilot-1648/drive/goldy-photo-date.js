/* Goldy Drive: bounded, read-only photo date metadata reader. No image decode or upload. */
const MAX=4*1024*1024;
const str=(v,p,n)=>{let s='';for(let i=0;i<n;i++)s+=String.fromCharCode(v.getUint8(p+i));return s};
const slice=async(b,p,n)=>{if(!Number.isSafeInteger(p)||!Number.isSafeInteger(n)||p<0||n<0||n>MAX||p+n>b.size)throw Error('metadata range');return new DataView(await b.slice(p,p+n).arrayBuffer())};
const valid=n=>Number.isFinite(n)&&n>0&&n<253402300800000;
function parseDate(value,offset){
 const m=String(value||'').trim().match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
 if(!m)return null;
 const [y,mo,d,h,mi,s]=m.slice(1).map(Number);
 if(y<1900||mo<1||mo>12||d<1||d>31||h>23||mi>59||s>59)return null;
 const check=new Date(Date.UTC(y,mo-1,d,h,mi,s));
 if(check.getUTCFullYear()!==y||check.getUTCMonth()!==mo-1||check.getUTCDate()!==d)return null;
 const z=String(offset||'').trim().match(/^([+-])(\d{2}):(\d{2})$/);
 let time=new Date(y,mo-1,d,h,mi,s).getTime();
 if(z&&Number(z[2])<=14&&Number(z[3])<=59)time=check.getTime()-(z[1]==='+'?1:-1)*(Number(z[2])*60+Number(z[3]))*60000;
 return valid(time)?time:null;
}
function tiff(v,start=0){
 try{
  if(start+8>v.byteLength)return null;
  const byteOrder=str(v,start,2),little=byteOrder==='II';if(!little&&byteOrder!=='MM')return null;
  const u16=p=>v.getUint16(start+p,little),u32=p=>v.getUint32(start+p,little),size=v.byteLength-start;
  if(u16(2)!==42)return null;
  const fields=new Map(),seen=new Set();
  function ifd(p,depth){
   if(depth>2||seen.has(p)||p<8||p+2>size)return;seen.add(p);
   const n=u16(p);if(n>4096||p+2+n*12>size)return;
   for(let i=0;i<n;i++){
    const q=p+2+i*12,tag=u16(q),type=u16(q+2),count=u32(q+4);
    if(tag===0x8769&&type===4&&count===1){ifd(u32(q+8),depth+1);continue}
    if(![0x9003,0x9004,0x9011,0x9012].includes(tag)||type!==2||count<1||count>128)continue;
    const loc=count<=4?q+8:u32(q+8);if(loc+count>size)continue;
    fields.set(tag,str(v,start+loc,count).split('\0')[0]);
   }
  }
  ifd(u32(4),0);
  const original=parseDate(fields.get(0x9003),fields.get(0x9011));
  if(original)return {photoTakenAt:original,photoDateSource:'exif-original'};
  const created=parseDate(fields.get(0x9004),fields.get(0x9012));
  return created?{photoTakenAt:created,photoDateSource:'exif-digitized'}:null;
 }catch{return null}
}
function exif(v){return tiff(v,v.byteLength>=6&&str(v,0,6)==='Exif\0\0'?6:0)}
async function jpeg(b){
 let p=2;
 for(let i=0;i<256&&p+4<=b.size;i++){
  const v=await slice(b,p,4);if(v.getUint8(0)!==255)break;
  const code=v.getUint8(1);if(code===255){p++;continue}if(code===0xda||code===0xd9)break;
  if(code===1||code>=0xd0&&code<=0xd7){p+=2;continue}
  const len=v.getUint16(2);if(len<2||p+2+len>b.size)break;
  if(code===0xe1&&len>=8){const m=await slice(b,p+4,len-2);if(str(m,0,6)==='Exif\0\0'){const result=exif(m);if(result)return result}}
  p+=2+len;
 }
 return null;
}
async function png(b){
 let p=8;
 for(let i=0;i<512&&p+12<=b.size;i++){
  const v=await slice(b,p,8),n=v.getUint32(0),type=str(v,4,4);
  if(p+12+n>b.size||type==='IEND')break;
  if(type==='eXIf'&&n<=MAX){const result=exif(await slice(b,p+8,n));if(result)return result}
  p+=12+n;
 }return null;
}
async function webp(b){
 let p=12;
 for(let i=0;i<256&&p+8<=b.size;i++){
  const v=await slice(b,p,8),n=v.getUint32(4,true);
  if(p+8+n>b.size)break;
  if(str(v,0,4)==='EXIF'&&n<=MAX){const result=exif(await slice(b,p+8,n));if(result)return result}
  p+=8+n+(n%2);
 }return null;
}
function boxes(v,from,end){
 const out=[];let p=from;
 while(p+8<=end&&out.length<2048){let n=v.getUint32(p),header=8;const type=str(v,p+4,4);if(n===1){if(p+16>end)break;n=v.getUint32(p+8)*4294967296+v.getUint32(p+12);header=16}else if(n===0)n=end-p;
  if(!Number.isSafeInteger(n)||n<header||p+n>end)break;out.push({type,p:p+header,end:p+n});p+=n;
 }return out;
}
// HEIF/HEIC: locate a single Exif item by iinf and iloc, not by scanning pixels.
// Ambiguous multiple EXIF items or unsupported external references fall back safely.
async function heif(b){
 let pos=0,meta=null,metaFile=0;
 for(let i=0;i<512&&pos+8<=b.size;i++){
  const v=await slice(b,pos,Math.min(16,b.size-pos));let n=v.getUint32(0),header=8;
  if(n===1){if(v.byteLength<16)return null;n=v.getUint32(8)*4294967296+v.getUint32(12);header=16}else if(n===0)n=b.size-pos;
  if(!Number.isSafeInteger(n)||n<header||pos+n>b.size)return null;
  if(str(v,4,4)==='meta'){if(n-header>MAX)return null;metaFile=pos+header;meta=await slice(b,metaFile,n-header);break}pos+=n;
 }
 if(!meta||meta.byteLength<4)return null;
 const children=boxes(meta,4,meta.byteLength),info=children.find(x=>x.type==='iinf'),loc=children.find(x=>x.type==='iloc'),idat=children.find(x=>x.type==='idat');if(!info||!loc)return null;
 const iv=meta.getUint8(info.p),entries=boxes(meta,info.p+4+(iv===0?2:4),info.end),ids=[];
 for(const e of entries){if(e.type!=='infe'||e.p+12>e.end)continue;const ver=meta.getUint8(e.p);if(ver!==2&&ver!==3)continue;const wide=ver===3,at=e.p+4,id=wide?meta.getUint32(at):meta.getUint16(at),typeAt=at+(wide?4:2)+2;if(typeAt+4<=e.end&&str(meta,typeAt,4)==='Exif')ids.push(id)}
 if(ids.length!==1)return null;
 let p=loc.p,ver=meta.getUint8(p);if(ver>2)return null;p+=4;
 const a=meta.getUint8(p++),c=meta.getUint8(p++),os=a>>4,ls=a&15,bs=c>>4,is=ver?c&15:0;
 if([os,ls,bs,is].some(n=>n>8))return null;
 function num(n){if(p+n>loc.end)throw Error('iloc range');let x=0;while(n--)x=x*256+meta.getUint8(p++);if(!Number.isSafeInteger(x))throw Error('iloc overflow');return x}
 const count=num(ver===2?4:2);if(count>10000)return null;
 for(let i=0;i<count;i++){
  const id=num(ver===2?4:2),method=ver?num(2)&15:0,ref=num(2),base=num(bs),extents=num(2);
  if(extents>256)return null;let ranges=[],total=0;
  for(let j=0;j<extents;j++){if(is)num(is);const off=num(os),len=num(ls);if(id===ids[0]){ranges.push({off:base+off,len});total+=len}}
  if(id!==ids[0])continue;
  if(ref||method>1||!total||total>MAX||method===1&&!idat)return null;
  const bytes=new Uint8Array(total);let at=0;
  for(const e of ranges){if(method===1&&e.off+e.len>idat.end-idat.p)return null;const start=method===1?metaFile+idat.p+e.off:e.off;const v=await slice(b,start,e.len);bytes.set(new Uint8Array(v.buffer),at);at+=e.len}
  const v=new DataView(bytes.buffer);if(v.byteLength<12)return null;
  const tiffStart=4+v.getUint32(0);return tiff(v,tiffStart);
 }return null;
}
export async function readPhotoDate(b){
 try{
  if(!b||b.size<8)return null;const v=await slice(b,0,Math.min(16,b.size));
  if(v.getUint16(0)===0xffd8)return await jpeg(b);
  if(v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a)return await png(b);
  if(v.byteLength>=12&&str(v,0,4)==='RIFF'&&str(v,8,4)==='WEBP')return await webp(b);
  if(str(v,4,4)==='ftyp')return await heif(b);
  if(['II','MM'].includes(str(v,0,2)))return tiff(await slice(b,0,Math.min(b.size,MAX)));
 }catch{}return null;
}
export const photoSortTime=x=>valid(x.photoTakenAt)?x.photoTakenAt:(Number.isFinite(x.date)?x.date:0);
