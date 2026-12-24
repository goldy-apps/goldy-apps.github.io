/* Local, non-destructive freeform photo cropping. */
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function cropDrag(initial,mode,dx,dy,minX=.03,minY=.03){
 let {left,top,right,bottom}=initial;
 if(mode==='move'){
  dx=clamp(dx,-left,1-right);dy=clamp(dy,-top,1-bottom);
  return {left:left+dx,top:top+dy,right:right+dx,bottom:bottom+dy};
 }
 if(mode.includes('w'))left=clamp(left+dx,0,right-minX);
 if(mode.includes('e'))right=clamp(right+dx,left+minX,1);
 if(mode.includes('n'))top=clamp(top+dy,0,bottom-minY);
 if(mode.includes('s'))bottom=clamp(bottom+dy,top+minY,1);
 return {left,top,right,bottom};
}
export function cropPixels(rect,width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||!Object.values(rect).every(Number.isFinite))throw Error('裁剪失败，原照片未修改');
 const x=clamp(Math.floor(rect.left*width),0,width-1),y=clamp(Math.floor(rect.top*height),0,height-1);
 const right=clamp(Math.ceil(rect.right*width),x+1,width),bottom=clamp(Math.ceil(rect.bottom*height),y+1,height);
 return {x,y,width:right-x,height:bottom-y};
}
export function attachPhotoCrop(modal,blob,{onReady,onError}={}){
 const image=modal.querySelector('.drive-crop-image'),surface=modal.querySelector('.drive-crop-surface'),box=modal.querySelector('.drive-crop-box'),size=modal.querySelector('.drive-crop-size'),save=modal.querySelector('[data-act="crop-save"]');
 const url=URL.createObjectURL(blob);let rect={left:0,top:0,right:1,bottom:1},gesture=null,ready=false,disposed=false;
 function draw(){
  box.style.left=rect.left*100+'%';box.style.top=rect.top*100+'%';box.style.width=(rect.right-rect.left)*100+'%';box.style.height=(rect.bottom-rect.top)*100+'%';
  if(ready){const p=cropPixels(rect,image.naturalWidth,image.naturalHeight);size.textContent=p.width+' × '+p.height+' px';save.disabled=rect.left===0&&rect.top===0&&rect.right===1&&rect.bottom===1;}
 }
 image.onload=()=>{if(disposed)return;ready=true;surface.hidden=false;draw();onReady?.()};
 image.onerror=()=>{if(disposed)return;save.disabled=true;onError?.(Error('照片无法用于裁剪'))};
 image.src=url;
 function down(e){if(!ready||gesture||e.button!==0)return;const target=e.target.closest('[data-crop-handle]');if(!target)return;e.preventDefault();const bounds=surface.getBoundingClientRect();gesture={id:e.pointerId,mode:target.dataset.cropHandle,x:e.clientX,y:e.clientY,bounds,initial:{...rect}};surface.setPointerCapture?.(e.pointerId)}
 function move(e){if(!gesture||gesture.id!==e.pointerId)return;e.preventDefault();const g=gesture;rect=cropDrag(g.initial,g.mode,(e.clientX-g.x)/g.bounds.width,(e.clientY-g.y)/g.bounds.height,Math.min(.5,Math.max(.01,14/g.bounds.width)),Math.min(.5,Math.max(.01,14/g.bounds.height)));draw()}
 function end(e){if(gesture?.id===e.pointerId)gesture=null}
 function key(e){const target=e.target.closest('[data-crop-handle]');if(!target||!ready||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const step=e.shiftKey?.05:.01;rect=cropDrag(rect,target.dataset.cropHandle,e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0);draw()}
 surface.addEventListener('pointerdown',down);surface.addEventListener('pointermove',move);surface.addEventListener('pointerup',end);surface.addEventListener('pointercancel',end);surface.addEventListener('lostpointercapture',end);surface.addEventListener('keydown',key);
 return {reset(){rect={left:0,top:0,right:1,bottom:1};draw()},async output(){
  if(!ready||disposed)throw Error('照片无法用于裁剪');
  const p=cropPixels(rect,image.naturalWidth,image.naturalHeight);
  if(p.width===image.naturalWidth&&p.height===image.naturalHeight)throw Error('请先调整裁剪框');
  // Bound canvas memory rather than silently downsampling a user's photo.
  if(p.width>8192||p.height>8192||p.width*p.height>16000000)throw Error('裁剪区域过大，请缩小范围');
  const canvas=document.createElement('canvas');canvas.width=p.width;canvas.height=p.height;
  try{const ctx=canvas.getContext('2d');if(!ctx)throw Error('裁剪失败，原照片未修改');ctx.drawImage(image,p.x,p.y,p.width,p.height,0,0,p.width,p.height);
   const result=await new Promise((resolve,reject)=>canvas.toBlob(b=>b&&b.size?resolve(b):reject(Error('裁剪失败，原照片未修改')),'image/png'));return result;
  }finally{canvas.width=canvas.height=1}
 },dispose(){if(disposed)return;disposed=true;image.onload=image.onerror=null;URL.revokeObjectURL(url);image.removeAttribute('src');gesture=null}};
}
