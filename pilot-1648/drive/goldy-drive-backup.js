// Standard store-only ZIP with one copy of each original and a restore manifest.
const MAX=0xffffffff,enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
async function crc(blob){let n=MAX;for(let p=0;p<blob.size;p+=1048576){for(const x of new Uint8Array(await blob.slice(p,p+1048576).arrayBuffer()))n=table[(n^x)&255]^(n>>>8)}return (n^MAX)>>>0}
const pack=n=>{const a=new Uint8Array(n),v=new DataView(a.buffer);return {a,u16:(p,x)=>v.setUint16(p,x,true),u32:(p,x)=>v.setUint32(p,x,true)}};
const clean=s=>String(s||'file').replace(/[\/\\:*?"<>|\u0000-\u001f]/g,'_').replace(/^\.+$/,'_').slice(0,160)||'file';
export function archivePath(x,i,folders=[]){const category=['photos','videos'].includes(x.kind)?'我的相册':x.kind==='contacts'?'我的通讯录':'我的文件';const folder=folders.find(f=>f.id===x.backupFolder);let group;if(x.deleted)group=['回收站'];else if(folder){const chain=[],seen=new Set();let f=folder;while(f&&!seen.has(f.id)){seen.add(f.id);chain.unshift(clean(f.name));f=folders.find(y=>y.id===f.parent)}group=['自定义文件夹',...chain]}else group=category==='我的相册'?[category,clean(x.groups?.[0]||'全部照片')]:[category,...(x.groups?.length?[clean(x.groups[0])]:[])];return [...group,clean(x.name)].join('/')}
export async function makeBackup(records,meta={},progress=()=>{}){
 if(!Array.isArray(records)||records.length>65534)throw Error('备份文件过多，请分批备份');
 const seen=new Set(),usedPaths=new Set(),entries=records.map((x,i)=>{if(!(x.blob instanceof Blob)||typeof x.id!=='string'||seen.has(x.id))throw Error('文件无法备份');seen.add(x.id);const {blob,...record}=x;const original=archivePath(x,i,Array.isArray(meta.folders)?meta.folders:[]);let path=original,suffix=2;while(usedPaths.has(path)){const slash=original.lastIndexOf('/'),dot=original.lastIndexOf('.'),at=dot>slash+1?dot:original.length;path=original.slice(0,at)+' ('+suffix+++')'+original.slice(at)}usedPaths.add(path);return {path,blob,record:{...record,groups:Array.isArray(x.groups)?x.groups.filter(g=>typeof g==='string'):[],size:blob.size}}});
 const manifest={format:'GoldyDriveBackup',version:1,createdAt:Date.now(),albums:meta.albums||[],folders:meta.folders||[],legacyFolders:meta.legacyFolders||[],records:entries.map(({path,record})=>({path,record}))};
 const files=[{path:'Goldy-backup.json',blob:new Blob([JSON.stringify(manifest)],{type:'application/json'})},...entries];
 if(files.reduce((n,x)=>n+x.blob.size+256+enc.encode(x.path).length*2,22)>=MAX)throw Error('单个备份超过4GB，请分批备份');
 let offset=0,centralSize=0;const parts=[],central=[];
 for(const [i,{path,blob}] of files.entries()){
  const name=enc.encode(path),checksum=await crc(blob),h=pack(30),c=pack(46);
  h.u32(0,0x04034b50);h.u16(4,20);h.u16(6,0x800);h.u16(12,33);h.u32(14,checksum);h.u32(18,blob.size);h.u32(22,blob.size);h.u16(26,name.length);
  c.u32(0,0x02014b50);c.u16(4,20);c.u16(6,20);c.u16(8,0x800);c.u16(14,33);c.u32(16,checksum);c.u32(20,blob.size);c.u32(24,blob.size);c.u16(28,name.length);c.u32(42,offset);
  parts.push(h.a,name,blob);central.push(c.a,name);offset+=30+name.length+blob.size;centralSize+=46+name.length;progress(i+1,files.length)
 }
 const e=pack(22);e.u32(0,0x06054b50);e.u16(8,files.length);e.u16(10,files.length);e.u32(12,centralSize);e.u32(16,offset);
 return new Blob([...parts,...central,e.a],{type:'application/zip'})
}
export async function readBackup(file,progress=()=>{}){
 if(file.size<22||file.size>=MAX)throw Error('不支持的备份文件');
 let p=0;const entries=new Map();
 while(p+30<=file.size){const z=new DataView(await file.slice(p,p+30).arrayBuffer());const sig=z.getUint32(0,true);if(sig===0x02014b50)break;if(sig!==0x04034b50||z.getUint16(6,true)!==0x800||z.getUint16(8,true)!==0)throw Error('不是本软件生成的备份');
  const len=z.getUint16(26,true),extra=z.getUint16(28,true),size=z.getUint32(18,true),start=p+30+len+extra,end=start+size;if(!len||end>file.size||size!==z.getUint32(22,true)||entries.size>=65535)throw Error('备份已损坏');
  const path=dec.decode(await file.slice(p+30,p+30+len).arrayBuffer());if(entries.has(path))throw Error('备份文件重复');const blob=file.slice(start,end);if(await crc(blob)!==z.getUint32(14,true))throw Error('备份校验失败');entries.set(path,blob);p=end;progress(entries.size);
 }
 const end=new DataView(await file.slice(file.size-22).arrayBuffer());if(end.getUint32(0,true)!==0x06054b50||end.getUint32(16,true)!==p||end.getUint16(10,true)!==entries.size||p+end.getUint32(12,true)!==file.size-22)throw Error('备份已损坏');
 const m=entries.get('Goldy-backup.json');if(!m||m.size>20*1024*1024)throw Error('备份清单无效');const meta=JSON.parse(await m.text());if(meta.format!=='GoldyDriveBackup'||meta.version!==1||!Array.isArray(meta.records)||meta.records.length!==entries.size-1)throw Error('备份清单无效');
 const ids=new Set(),names=new Set();const records=meta.records.map(({path,record:x})=>{const b=entries.get(path);if(!b||path==='Goldy-backup.json'||names.has(path)||!x||typeof x.id!=='string'||!x.id||ids.has(x.id)||typeof x.name!=='string'||b.size!==x.size||!Array.isArray(x.groups)||!x.groups.every(g=>typeof g==='string'))throw Error('备份记录无效');ids.add(x.id);names.add(path);return {...x,blob:b.slice(0,b.size,typeof x.type==='string'?x.type:'application/octet-stream')}});
 return {meta,records}
}
