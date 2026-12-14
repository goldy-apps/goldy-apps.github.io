/* GA-SHARE / GA-INSTALL targeted source migration; based on current Period and Marketing actual code.
 * Run: node apply-share-guide.mjs path/to/goldy-header.js
 * Refuses unexpected old code, so never replaces an entire application's header or business logic.
 */
import {readFileSync,writeFileSync} from 'node:fs';
const pairs=[
  [
    "let device=ios?'ios':'android',directMode=false;",
    "let device=ios?'ios':'android',directMode=false,manualGuide=false;"
  ],
  [
    "menu.append(menuClose,menuTitle,copy,install,copyStatus);",
    "menu.append(menuClose,menuTitle,copy,copyStatus,install);"
  ],
  [
    "copyStatus.textContent='';draw()",
    "copyStatus.textContent='';delete copyStatus.dataset.result;draw()"
  ],
  [
    "install.hidden=standalone();",
    "install.hidden=false;"
  ],
  [
    "panel.hidden=!choosing&&(!lang||!step||standalone());",
    "panel.hidden=!choosing&&(!lang||!step||(standalone()&&!manualGuide));"
  ],
  [
    "if(!choosing&&step&&!standalone()){renderGuide()}",
    "if(!choosing&&step&&(!standalone()||manualGuide)){renderGuide()}"
  ],
  [
    "if(menuOpen){const r=share.getBoundingClientRect();menu.style.top=Math.max(8,r.bottom+8)+'px';menu.style.right=Math.max(8,innerWidth-r.right)+'px';}",
    "if(menuOpen){const r=share.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight,vw=document.documentElement.clientWidth,vh=window.innerHeight;const left=Math.max(8,Math.min(r.right-w,vw-w-8));const below=r.bottom+6,above=r.top-h-6;const top=below+h<=vh-8?below:above>=8?above:Math.max(8,vh-h-8);menu.style.left=left+'px';menu.style.right='auto';menu.style.top=top+'px';}"
  ],
  [
    "function start(first){if(standalone()){step=0;draw();return}menuOpen=false;device=ios?'ios':'android';directMode=device==='android'&&!!pending;step=1;status.textContent='';draw()}",
    "function start(first){manualGuide=first===false;menuOpen=false;if(standalone()&&!manualGuide){step=0;draw();return}device=ios?'ios':'android';directMode=device==='android'&&!!pending&&!standalone();step=1;status.textContent='';draw()}"
  ],
  [
    "function finish(){step=0;draw()}",
    "function finish(){step=0;manualGuide=false;draw()}"
  ],
  [
    "directMode=v==='android'&&!!pending&&!ios;",
    "directMode=v==='android'&&!!pending&&!ios&&!standalone();"
  ],
  [
    "copyStatus.textContent=t().copied}catch{copyStatus.textContent=t().manual+' '+url}",
    "copyStatus.dataset.result='success';copyStatus.textContent=t().copied}catch{copyStatus.dataset.result='error';copyStatus.textContent=t().manual+' '+url}"
  ],
  [
    "if(step===1&&device==='android')directMode=true;",
    "if(step===1&&device==='android'&&!standalone())directMode=true;"
  ],
  [
    "if(standalone())step=0;draw()",
    "if(standalone()){directMode=false;if(!manualGuide)step=0;}draw()"
  ],
  [
    "if(e.persisted&&lang&&!choosing)start(true);else draw()",
    "if(e.persisted&&lang&&!choosing&&!manualGuide)start(true);else draw()"
  ]
];
export function patchHeader(source){
 for(const [from,to] of pairs){
   if(source.split(from).length!==2)throw new Error('Expected exactly one match; inspect current source: '+from);
   source=source.replace(from,to);
 }
 return source;
}
if(process.argv[2]){
 const path=process.argv[2],source=readFileSync(path,'utf8'),updated=patchHeader(source);
 writeFileSync(path,updated,'utf8');
 console.log('GA-SHARE / GA-INSTALL patch applied to '+path);
}
