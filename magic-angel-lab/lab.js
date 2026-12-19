(()=>{
  'use strict';
  const canvas=document.getElementById('angel-canvas');
  const ctx=canvas.getContext('2d');
  const angleInput=document.getElementById('angle');
  const angleValue=document.getElementById('angle-value');
  const loading=document.getElementById('loading');
  const floatToggle=document.getElementById('float-toggle');
  const blinkToggle=document.getElementById('blink-toggle');
  const S=.5, W=1248, H=1520, OX=64, LOGICAL_W=1086, LOGICAL_H=1448;
  let angle=0, floating=true, blinking=true, blinkProgress=0, started=0;
  const headImage=new Image(), bodyImage=new Image();
  const head=document.createElement('canvas');head.width=543;head.height=724;
  const body=document.createElement('canvas');body.width=543;body.height=724;
  const headCtx=head.getContext('2d'), bodyCtx=body.getContext('2d');
  let ready=false;

  function load(image,src){
    return new Promise((resolve,reject)=>{
      image.onload=()=>resolve(image);
      image.onerror=()=>reject(new Error('素材加载失败：'+src));
      image.src=src;
    });
  }
  function prepare(){
    headCtx.clearRect(0,0,543,724);
    // Only the open-eye Cal head sprite is extracted from the copied atlas.
    headCtx.drawImage(headImage,0,0,207,230,164,44,207,230);
    bodyCtx.clearRect(0,0,543,724);
    // Only the first white outfit sprite is extracted from the copied atlas.
    bodyCtx.drawImage(bodyImage,0,0,543,713,0,10,543,713);
    ready=true;loading.hidden=true;render();
  }
  function drawBlinkOverlay(progress,turn){
    if(!blinking||progress<=0)return;
    const p=Math.sin(Math.min(1,progress)*Math.PI);
    const skin='rgba(239,208,180,'+(0.88*p)+')';
    ctx.save();
    // Test eyelids are deliberately subtle and stay attached to the face during the turn.
    const centerX=(OX+543)*S;
    const eyeY=(460+Math.abs(turn)*2)*S;
    const eyeGap=38*S;
    ctx.strokeStyle=skin;ctx.lineWidth=Math.max(2,8*S*p);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(centerX-eyeGap-10*S,eyeY);ctx.quadraticCurveTo(centerX-eyeGap,eyeY+6*S*p,centerX-eyeGap+10*S,eyeY);ctx.stroke();
    ctx.beginPath();ctx.moveTo(centerX+eyeGap-10*S,eyeY);ctx.quadraticCurveTo(centerX+eyeGap,eyeY+6*S*p,centerX+eyeGap+10*S,eyeY);ctx.stroke();
    ctx.restore();
  }
  function render(now=performance.now()){
    if(!ready)return;
    const elapsed=(now-started)/1000;
    const bob=floating?Math.sin(elapsed*1.55)*7:0;
    const turn=Math.min(30,Math.max(0,angle));
    const factor=Math.max(.72,Math.cos(turn*Math.PI/180));
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.scale(S,S);ctx.translate(0,bob);
    // Body and head are independently compressed around the centreline to test a gentle turn.
    ctx.save();ctx.translate(OX+543,0);ctx.scale(factor,1);ctx.translate(-(OX+543),0);
    ctx.drawImage(body,-10,-35,LOGICAL_W+20,LOGICAL_H+20);
    ctx.restore();
    ctx.save();ctx.translate(OX+543,0);ctx.scale(Math.max(.78,factor+.04),1);ctx.translate(-(OX+543),0);
    ctx.drawImage(head,0,5,LOGICAL_W,LOGICAL_H);
    ctx.restore();
    ctx.restore();
    drawBlinkOverlay(blinkProgress,turn);
    requestAnimationFrame(render);
  }
  function startBlink(){
    if(!blinking){blinkProgress=0;return}
    const began=performance.now();
    const step=now=>{if(!blinking){blinkProgress=0;return}const t=(now-began)/420;blinkProgress=t<1?t:0;if(t<1)requestAnimationFrame(step);};
    requestAnimationFrame(step);
  }
  angleInput.addEventListener('input',()=>{angle=Number(angleInput.value);angleValue.textContent=angle+'°';});
  document.querySelectorAll('[data-angle]').forEach(button=>button.addEventListener('click',()=>{angle=Number(button.dataset.angle);angleInput.value=String(angle);angleValue.textContent=angle+'°';}));
  floatToggle.addEventListener('click',()=>{floating=!floating;floatToggle.textContent='上下浮动：'+(floating?'开':'关');floatToggle.setAttribute('aria-pressed',String(floating));});
  blinkToggle.addEventListener('click',()=>{blinking=!blinking;blinkToggle.textContent='眨眼测试：'+(blinking?'开':'关');blinkToggle.setAttribute('aria-pressed',String(blinking));if(!blinking)blinkProgress=0;});
  canvas.addEventListener('click',startBlink);
  Promise.all([load(headImage,'./assets/cal-head-base.webp'),load(bodyImage,'./assets/white-body-base.webp')]).then(prepare).catch(error=>{loading.textContent=error.message;});
  started=performance.now();
  setInterval(()=>{if(blinking)startBlink();},3500);
})();
