/* Drive photo save: client-side, original format and existing alpha only. */
const M=1024*1024, limits={original:Infinity,hd:6*M,standard:2*M,saving:512*1024};
export const photoQualities=['original','hd','standard','saving'];
export const normalizeQuality=q=>photoQualities.includes(q)?q:'standard';
export const isPhoto=f=>/^image\//i.test(f?.type||'')||/\.(png|jpe?g|webp|heic|heif|gif|avif|bmp|tiff?|svg)$/i.test(f?.name||'');
const tr=(en,zh,eng)=>en?eng:zh;
let active=false;
export async function photoQualityDialog({lang='zh',initial='standard',settings=false,cloud=false}={}){
 if(active)return null;active=true;const en=lang==='en',T=(z,e)=>tr(en,z,e);let choice=normalizeQuality(initial);
 const d=document.createElement('dialog');d.className='drive-photo-quality';d.setAttribute('aria-label',T('照片保存设置','Photo save settings'));
 const title=document.createElement('h2');title.textContent=T('照片保存设置','Photo save settings');
 const handle=document.createElement('div');handle.className='dpq-handle';
 const label=document.createElement('div');label.className='dpq-label';const strong=document.createElement('b');strong.textContent=T(settings?'默认画质':'保存画质',settings?'Default quality':'Quality');const note=document.createElement('small');note.textContent=T('单张参考容量，移动网络上传将消耗流量','Approx. per photo; uploads use mobile data');label.append(strong,note);
 const row=document.createElement('div');row.className='dpq-options';
 const labels=[[T('原图','Original'),T('原始大小','Original size')],[T('高清','HD'),'3–6 MB'],[T('标准','Standard'),'1–2 MB'],[T('节省','Saver'),'200–500 KB']];
 const defaultChoice=normalizeQuality(initial);
 const buttons=photoQualities.map((q,i)=>{const b=document.createElement('button'),name=document.createElement('span'),size=document.createElement('small'),defaultTag=document.createElement('small');b.type='button';name.textContent=labels[i][0];size.textContent=labels[i][1];if(q===defaultChoice){defaultTag.className='dpq-default';defaultTag.textContent=T('默认','Default')}b.append(name,size,...(defaultTag.textContent?[defaultTag]:[]));b.onclick=()=>{choice=q;sync()};row.append(b);return b});
 function sync(){buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(photoQualities[i]===choice)))}
 const actions=document.createElement('div');actions.className='dpq-actions';const cancel=document.createElement('button'),confirm=document.createElement('button');cancel.type=confirm.type='button';cancel.textContent=T('取消','Cancel');confirm.textContent=settings?T('确认保存','Save'):cloud?T('确认上传','Upload'):T('确认导入','Import');actions.append(cancel,confirm);d.append(handle,title,label,row,actions);sync();document.body.append(d);
 return new Promise(resolve=>{let done=false;function finish(v){if(done)return;done=true;if(d.open)d.close();d.remove();active=false;resolve(v)}cancel.onclick=()=>finish(null);confirm.onclick=()=>finish(choice);d.addEventListener('cancel',e=>{e.preventDefault();finish(null)});d.addEventListener('close',()=>finish(null));try{d.showModal();if(document.activeElement&&document.activeElement!==d)document.activeElement.blur()}catch{finish(null)}});
}
function mime(file){return String(file.type||'').toLowerCase()||(/\.(jpg|jpeg)$/i.test(file.name)?'image/jpeg':/\.png$/i.test(file.name)?'image/png':/\.webp$/i.test(file.name)?'image/webp':'')}
async function staticRaster(f,type){
 // Preserve animated or unusual originals; never flatten multi-frame images.
 if(type==='image/jpeg')return true;
 const a=new Uint8Array(await f.arrayBuffer()),v=new DataView(a.buffer);
 if(type==='image/png'){if(a.length<33||v.getUint32(0)!==0x89504e47||v.getUint32(4)!==0x0d0a1a0a)return false;for(let p=8;p+12<=a.length;){const n=v.getUint32(p),tag=String.fromCharCode(...a.subarray(p+4,p+8));if(n>a.length-p-12)return false;if(tag==='acTL'||tag==='fcTL'||tag==='fdAT')return false;if(tag==='IEND')return true;p+=n+12}return false}
 if(type==='image/webp'){if(a.length<12||String.fromCharCode(...a.subarray(0,4))!=='RIFF'||String.fromCharCode(...a.subarray(8,12))!=='WEBP')return false;for(let p=12;p+8<=a.length;){const n=v.getUint32(p+4,true),tag=String.fromCharCode(...a.subarray(p,p+4));if(n>a.length-p-8)return false;if(tag==='ANIM'||tag==='ANMF'||(tag==='VP8X'&&(a[p+8]&2)))return false;p+=8+n+(n%2)}return true}
 return false;
}
async function decode(f){if(typeof createImageBitmap==='function'){try{const b=await createImageBitmap(f,{imageOrientation:'from-image'});return {img:b,w:b.width,h:b.height,dispose:()=>b.close()}}catch{}}const url=URL.createObjectURL(f);try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});return {img,w:img.naturalWidth,h:img.naturalHeight,dispose:()=>URL.revokeObjectURL(url)}}catch(e){URL.revokeObjectURL(url);throw e}}
const encode=(canvas,type,q)=>new Promise(resolve=>canvas.toBlob(resolve,type,q));
function alphaKind(ctx,w,h){const a=ctx.getImageData(0,0,w,h).data;for(let i=3;i<a.length;i+=4)if(a[i]!==255)return true;return false}
export async function optimizePhoto(file,quality){
 const target=limits[normalizeQuality(quality)],type=mime(file);
 if(!isPhoto(file)||file.size<=target||!['image/jpeg','image/png','image/webp'].includes(type)||file.size>64*M)return file;
 let d=null,verified=null,c=null,check=null;
 try{
  if(!await staticRaster(file,type))return file;
  d=await decode(file);if(!d.w||!d.h||d.w*d.h>28e6)return file;
  // A non-opaque input must remain non-opaque. Refuse encoder fallbacks or lost alpha.
  c=document.createElement('canvas');check=document.createElement('canvas');c.width=d.w;c.height=d.h;let cx=c.getContext('2d',{willReadFrequently:true});if(!cx)return file;cx.drawImage(d.img,0,0);const alpha=type!=='image/jpeg'&&alphaKind(cx,d.w,d.h);
  let best=null,scale=1;
  for(let i=0;i<8;i++){
   const w=Math.max(1,Math.round(d.w*scale)),h=Math.max(1,Math.round(d.h*scale));c.width=w;c.height=h;cx=c.getContext('2d');cx.drawImage(d.img,0,0,w,h);
   const q=quality==='hd'?.91:quality==='standard'?.84:.73;
   const b=await encode(c,type,q);if(!b||b.type!==type||b.size>=file.size){scale*=.78;continue}
   if(alpha){verified=await decode(b);check.width=w;check.height=h;const ctx=check.getContext('2d',{willReadFrequently:true});ctx.drawImage(verified.img,0,0,w,h);const transparent=alphaKind(ctx,w,h);verified.dispose();verified=null;if(!transparent)return file}
   if(!best||b.size<best.size)best=b;if(b.size<=target)break;scale*=Math.min(.9,Math.max(.55,Math.sqrt(target/b.size)*.94));
  }
  if(!best)return file;return new File([best],file.name,{type,lastModified:file.lastModified});
 }catch{return file}finally{d?.dispose();verified?.dispose();if(c)c.width=c.height=1;if(check)check.width=check.height=1}
}
