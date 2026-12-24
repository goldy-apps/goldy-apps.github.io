// Local-only visual matching. No external requests, face recognition, or semantic model.
export function screenshotEvidence(x){
 return x?.screenshot===true||/(?:^|[\s_.-])(?:screenshot|screen[\s_-]?shot|screen[\s_-]?capture|截屏|截图|屏幕快照)(?:[\s_.-]|\d|$)/i.test(x?.name||'')||/截图|截屏|屏幕快照/.test(x?.name||'');
}
export function pixelFeature(data,w,h,ratio){
 if(w!==9||h!==8||data.length!==w*h*4)return null;
 const lum=(i)=>{const k=i*4;return .299*data[k]+.587*data[k+1]+.114*data[k+2]};
 let hash='',r=0,g=0,b=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4;r+=data[k];g+=data[k+1];b+=data[k+2];if(x<8)hash+=lum(i)>lum(i+1)?'1':'0'}
 return {hash,rgb:[r,g,b].map(n=>Math.round(n/(w*h))),ratio};
}
export function similar(a,b,max=7){
 if(!a||!b||a.hash?.length!==64||b.hash?.length!==64||!a.ratio||!b.ratio||!a.rgb||!b.rgb)return false;
 if(Math.abs(Math.log(a.ratio/b.ratio))>.22)return false;
 if(a.rgb.reduce((s,n,i)=>s+Math.abs(n-b.rgb[i]),0)>72)return false;
 let d=0;for(let i=0;i<64;i++)if(a.hash[i]!==b.hash[i]&&++d>max)return false;
 return true;
}
export function cluster(rows,features){
 const groups=[];for(const x of rows){const q=features[x.id]?.f;if(!q)continue;const g=groups.find(g=>similar(q,features[g[0].id]?.f));if(g)g.push(x);else groups.push([x]);}
 return groups.filter(g=>g.length>1).map(g=>({id:'sim:'+g[0].id,ids:g.map(x=>x.id)}));
}
export async function imageFeature(blob){
 let img,url;
 try{
  // Decode once; retain the real aspect ratio and downsample only for analysis.
  url=URL.createObjectURL(blob);img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('decode'));i.src=url});
  const ratio=img.naturalWidth/img.naturalHeight;if(!Number.isFinite(ratio)||ratio<=0)return null;
  const canvas=document.createElement('canvas');canvas.width=9;canvas.height=8;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,9,8);ctx.drawImage(img,0,0,9,8);const p=ctx.getImageData(0,0,9,8);const f=pixelFeature(p.data,9,8,ratio);if(!f)return null;
  // Quality heuristic: actual resolution, edge sharpness and usable exposure.
  canvas.width=64;canvas.height=64;ctx.fillStyle='#fff';ctx.fillRect(0,0,64,64);ctx.drawImage(img,0,0,64,64);
  const d=ctx.getImageData(0,0,64,64).data,l=new Float32Array(4096);let clipped=0,edge=0;
  for(let i=0;i<l.length;i++){l[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];if(l[i]<12||l[i]>243)clipped++}
  for(let y=1;y<63;y++)for(let x=1;x<63;x++){const i=y*64+x;edge+=Math.abs(4*l[i]-l[i-1]-l[i+1]-l[i-64]-l[i+64])}
  f.quality=4*Math.log2(Math.max(1,img.naturalWidth*img.naturalHeight))+Math.min(30,edge/3844)*.8-12*clipped/4096;return f;
 }catch{return null}finally{if(img){img.onload=null;img.onerror=null;img.removeAttribute('src')}if(url)URL.revokeObjectURL(url)}
}
