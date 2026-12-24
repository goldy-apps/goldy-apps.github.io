/* Local-only exact duplicate comparison and compact import checkpoint. */
const HASH_LIMIT=32*1024*1024,CHUNK=1024*1024;
async function hash(blob,cache){
 if(cache.has(blob))return cache.get(blob);
 const pending=(async()=>{const buf=await blob.arrayBuffer();return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),b=>b.toString(16).padStart(2,'0')).join('')})();
 cache.set(blob,pending);try{return await pending}catch(e){cache.delete(blob);throw e}
}
export async function sameBytes(a,b,cache){
 if(!a||!b||a.size!==b.size)return false;if(a===b)return true;
 if(a.size<=HASH_LIMIT&&globalThis.crypto?.subtle){if(await hash(a,cache)!==await hash(b,cache))return false;return true}
 for(let p=0;p<a.size;p+=CHUNK){const [x,y]=await Promise.all([a.slice(p,p+CHUNK).arrayBuffer(),b.slice(p,p+CHUNK).arrayBuffer()]);const A=new Uint8Array(x),B=new Uint8Array(y);if(A.length!==B.length)return false;for(let i=0;i<A.length;i++)if(A[i]!==B[i])return false}return true;
}
export async function findImportMatch(file,candidates,cache){
 let trashed=null;
 for(const x of candidates){if(!x?.blob||x.blob.size!==file.size)continue;if(await sameBytes(file,x.blob,cache)){if(!x.deleted)return {kind:'active',record:x};if(!trashed)trashed=x}}
 return trashed?{kind:'trash',record:trashed}:{kind:'new',record:null};
}
export function checkpoint(rows,ascending){
 const sorted=[...rows].sort((a,b)=>(ascending?a.date-b.date:b.date-a.date)||a.order-b.order);
 const seen=new Set(),tail=[];for(let i=sorted.length-1;i>=0&&tail.length<9;i--){const row=sorted[i];if(row.id&&!seen.has(row.id)){seen.add(row.id);tail.push(row)}}
 return tail.reverse().map(({id,date,source})=>({id,date,source}));
}
export function bumpCover(map,name,id){const old=Array.isArray(map[name])?map[name]:[];map[name]=[id,...old.filter(v=>v!==id)].slice(0,32)}
export function pickCover(records,recent,sortTime){
 const photos=records.filter(x=>x.blob?.size&&!(x.kind==='videos'||x.type?.startsWith('video/')));
 const eligible=photos.length?photos:records.filter(x=>x.blob?.size);
 const index=new Map(eligible.map(x=>[x.id,x]));
 for(const id of Array.isArray(recent)?recent:[]){if(index.has(id))return index.get(id)}
 return [...eligible].sort((a,b)=>(b.importedAt||sortTime(b))-(a.importedAt||sortTime(a))||String(a.id).localeCompare(String(b.id)))[0];
}
