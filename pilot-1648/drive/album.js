import {createDriveSessionClient} from './goldy-drive-session.js?v=20261224-1648';
import {screenshotEvidence,imageFeature,similar,cluster} from './goldy-smart-sort.js?v=20261217-1345';
import {renderMePage,configureDriveHome,refreshDriveHome} from './goldy-drive-me.js?v=20261218-0000';
import {makeBackup,readBackup} from './goldy-drive-backup.js?v=20261216-0038';
import {attachPhotoCrop} from './goldy-photo-crop.js?v=20261215-2333';
import {sameBytes,findImportMatch,checkpoint,bumpCover,pickCover} from './goldy-drive-import.js?v=20261215-2312';
import {readPhotoDate,photoSortTime} from './goldy-photo-date.js?v=20261215-2301';
import {createQuickSort} from "./goldy-quick-sort.js?v=20261217-0743";
import {t,localize,currentLanguage,setLanguage} from "./goldy-drive-language.js?v=20261217-1159";
import {createMemoryScope,aiRevisions,aiHasUpdates} from './goldy-memory-library-scope.js?v=20261217-1547';
import {photoQualityDialog,normalizeQuality,isPhoto,optimizePhoto} from './goldy-photo-quality.js?v=20261220-0739';
const VERSION='20261224-1648', $=s=>document.querySelector(s), app=$('#app'), modal=$('#modal'), picker=$('#picker');
const at=(zh,en)=>currentLanguage()==='en'?en:zh;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const userText=x=>'<span data-drive-user>'+esc(x)+'</span>';
const memoryLibrary=document.body.dataset.driveLibrary==='memory';
const memoryEditorBridge=memoryLibrary&&new URLSearchParams(location.search).get('mode')==='editor';if(memoryEditorBridge)document.body.dataset.memoryEditorBridge='true';
const storageKey=k=>'goldy.pilot1648.'+((memoryLibrary&&!k.startsWith('driveHintV1:')?'goldy.memory.library.':'goldy.album.')+k);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(storageKey(k)))??d}catch{return d}}, save=(k,v)=>localStorage.setItem(storageKey(k),JSON.stringify(v));
const modules=[['photos','照片与相册','▧'],['videos','视频','▷'],['files','文件','▤'],['contacts','通讯录','♙'],['audio','录音','♫'],['notes','笔记','▣'],['favorites','收藏','♡'],['trash','最近删除','♲']];
let layouts=load('layouts',{Local:['photos','videos','files','contacts'],Cloud:['photos','videos','files','contacts']}),tab=load('tab','Album'),source=load('source','Local'),view=load('view','按时间'),group='',category='',selected=new Set(),selecting=false,query='',items=[],cloud=[],albums=load('albums',[]),prefs=load('prefs',{auto:{},client:'',provider:'Google Drive'}),user=null,auth=null,token='',tokenUntil=0,cloudAccount='',cloudBusy=false,pickContext='all';
let fileSource=load('fileSourceV1','Cloud')==='Local'?'Local':'Cloud',fileView='按时间',fileFolder='',fileAscending=false,cloudFiles=[],cloudFolders=[],cloudFilesReady=false;
if(memoryLibrary){tab='Cloud';source='Cloud';fileSource=new URLSearchParams(location.search).get('source')==='local'?'Local':'Cloud'}
let localMemoryRows=[],localMemoryFolders=[],localMemoryReady=false;
// File viewing state is transient; never alters local or Drive records.
let openedFileId='',openedFileText='',openedFileLoading=false,openedFileError='';
function requestLocalMemory(){if(memoryLibrary&&parent!==window)parent.postMessage({type:'goldy-memory-library-request'},location.origin)}
function sendLocalMemoryAction(action,id){if(memoryLibrary&&parent!==window&&localMemoryRows.some(x=>x.id===id))parent.postMessage({type:'goldy-memory-library-action',action,id},location.origin)}
window.addEventListener('message',e=>{if(!memoryLibrary||e.origin!==location.origin||e.source!==parent||e.data?.type!=='goldy-memory-library-data')return;const d=e.data;if(!Array.isArray(d.records)||!Array.isArray(d.folders))return;localMemoryRows=d.records.filter(x=>typeof x.id==='string'&&typeof x.name==='string').map(x=>({id:x.id,name:x.name,type:'text/plain',date:Number(x.date)||0,created:Number(x.date)||0,size:0,groups:typeof x.category==='string'?[x.category]:[],important:!!x.important,favorite:!!x.favorite}));localMemoryFolders=d.folders.filter(f=>typeof f.id==='string'&&typeof f.name==='string').map(f=>({id:'memory:'+f.id,name:f.name}));localMemoryReady=true;if(fileSource==='Local'){if(fileFolder&&!localMemoryFolders.some(f=>f.id===fileFolder))fileFolder='';render()}});

const icons={Album:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',Local:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v6c0 4 16 4 16 0v-6"/>',Cloud:'<path d="M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8z"/>',Me:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/>'};
const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(memoryLibrary?'goldy-pilot1648-memory-library-isolated-v1':'goldy-pilot1648-album-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('items',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)}).catch(err=>{app.textContent=t('此浏览器无法打开本地相册。请用 Safari 或 Chrome 打开，切勿为了重试而清空网站数据。');throw err});
function tx(mode,fn){return new Promise((resolve,reject)=>{const t=db.transaction('items',mode),r=fn(t.objectStore('items'));t.oncomplete=()=>resolve(r?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
const virtualAlbums=['全部照片','个人收藏'];

const savedCoverRecent=load('albumCoverRecentV1',{}),coverRecent=Object.assign(Object.create(null),savedCoverRecent&&typeof savedCoverRecent==='object'&&!Array.isArray(savedCoverRecent)?savedCoverRecent:{});
function rememberCoverChanges(before,after){
 if(!after||!media(after)||after.deleted)return;
 const fresh=!before||!!before.deleted,old=before?.groups||[],next=after.groups||[],names=[];
 if(fresh)names.push('全部照片');
 for(const n of next)if(albums.includes(n)&&(fresh||!old.includes(n)))names.push(n);
 if(after.favorite&&(fresh||!before?.favorite))names.push('个人收藏');
 if(!names.length)return;for(const n of new Set(names))bumpCover(coverRecent,n,after.id);
 try{save('albumCoverRecentV1',coverRecent)}catch{}
}
function albumCover(name,members){return pickCover(members,coverRecent[name],photoSortTime)}

let albumRecent=load('albumRecentV1',[]);if(!Array.isArray(albumRecent))albumRecent=[];
function touchAlbums(names){const valid=[...new Set(names)].filter(n=>n==='个人收藏'||albums.includes(n));if(!valid.length)return;albumRecent=[...valid,...albumRecent.filter(n=>!valid.includes(n))].filter(n=>n==='个人收藏'||albums.includes(n));try{save('albumRecentV1',albumRecent)}catch{}}
function trackAlbumChange(before,after){if(!after||!media(after))return;rememberCoverChanges(before,after);const old=before?.groups||[],next=after.groups||[],added=next.filter(n=>!old.includes(n)),removed=old.filter(n=>!next.includes(n)),other=!before||before.name!==after.name||!!before.deleted!==!!after.deleted,fChanged=!!before?.favorite!==!!after.favorite;if(other)touchAlbums([...next,...old,...(before?.favorite||after.favorite?['个人收藏']:[])]);if(fChanged)touchAlbums(['个人收藏']);if(added.length||removed.length)touchAlbums([...added,...removed])}
function albumNameValid(n){return !!n&&!/[\x00-\x1f\x7f]/.test(n)&&Array.from(n).reduce((sum,c)=>sum+(/\s/.test(c)?0.25:/^[\x20-\x7e]$/.test(c)?0.5:1),0)<=4.25&&Array.from(n).filter(c=>/[\u3400-\u9fff]/.test(c)).length<=4}
function addAlbum(n){if(!albumNameValid(n))throw Error('相册名称最多4个汉字或等宽英文');if(albums.includes(n)||virtualAlbums.includes(n))throw Error('请输入未使用的相册名称');const next=[...albums,n];save('albums',next);albums=next;touchAlbums([n])}
function sortedAlbumNames(){const all=['个人收藏',...albums];return ['全部照片',...new Set([...albumRecent.filter(n=>all.includes(n)),...all])]}
const put=async x=>{const before=items.find(y=>y.id===x.id);const result=await tx('readwrite',s=>s.put(x));trackAlbumChange(before,x);return result},erase=id=>tx('readwrite',s=>s.delete(id));async function refresh(){items=await tx('readonly',s=>s.getAll());render()}
function toast(s){const x=$('#toast');x.textContent=t(s);x.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>x.style.display='none',3200)}
function fail(e){toast(e?.message||String(e))}const run=fn=>Promise.resolve().then(fn).catch(fail);
let driveDialogLock=null;
function positionDriveDialog(){if(!modal.open)return;const v=window.visualViewport;if(v){modal.style.setProperty('--drive-dialog-top',Math.max(0,v.offsetTop+v.height/2)+'px');modal.style.setProperty('--drive-dialog-max',Math.max(100,v.height-24)+'px')}}
function lockDriveDialog(){if(driveDialogLock)return;const body=document.body;driveDialogLock={x:window.scrollX,y:window.scrollY,position:body.style.position,top:body.style.top,left:body.style.left,width:body.style.width};body.style.position='fixed';body.style.top=-driveDialogLock.y+'px';body.style.left=-driveDialogLock.x+'px';body.style.width='100%'}
function unlockDriveDialog(){if(!driveDialogLock||modal.open)return;const d=driveDialogLock,body=document.body;driveDialogLock=null;body.style.position=d.position;body.style.top=d.top;body.style.left=d.left;body.style.width=d.width;window.scrollTo(d.x,d.y)}
window.visualViewport?.addEventListener('resize',positionDriveDialog);window.visualViewport?.addEventListener('scroll',positionDriveDialog);
modal.addEventListener('close',unlockDriveDialog);
function show(html){modal.innerHTML=html;modal.classList.toggle('drive-compact-name',!!modal.querySelector('.drive-name-inline'));modal.classList.toggle('drive-compact-import',!!modal.querySelector('.drive-import-entry'));localize(modal);if(!modal.open){lockDriveDialog();modal.showModal()}positionDriveDialog()}
function close(){if(modal.open){modal.close();unlockDriveDialog()}}function title(label,raw=false){return `<div class="row between"><h2>${raw?userText(label):esc(label)}</h2><button class="flat" data-act="close" aria-label="关闭">✕</button></div>`}function btn(t,a,v='',cl=''){return `<button class="${cl}" data-act="${a}" data-val="${esc(v)}">${t}</button>`}function seg(values,v,a){return `<div class="seg">${values.map(x=>btn(esc(x),a,x,x===v?'active':'')).join('')}</div>`}function empty(t){return `<div class="empty">${esc(t)}</div>`}const fmt=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.round(n/1024)+' KB';
function kind(x){return x.kind|| (x.type?.startsWith('image/')?'photos':x.type?.startsWith('video/')?'videos':x.type?.startsWith('audio/')?'audio':'files')}
// Shared local media loading. The original IndexedDB record is read only.
const previewNodes=new Map(),previewSelector='img[data-drive-preview],video[data-drive-preview]';
// Preserve existing preview nodes on UI-only refreshes. The same ID may be
// displayed in the grid, a cover and a large viewer; never mix those contexts.
function previewKey(el){const role=el.closest('.drive-shortcut-cover')?'shortcut':el.closest('.qs-album-cover,.albumCard')?'cover':el.closest('.qs-trash-preview')?'trash':el.closest('.qs-photo,.drive-detail-large')?'viewer':el.closest('.drive-detail-tile,.photos')?'grid':'other';return JSON.stringify([el.dataset.driveSource||'Local',el.dataset.drivePreview,el.tagName,role,el.hasAttribute('controls'),el.getAttribute('loading')||''])}
function renderPreservingPreviews(root,html){
 const old=new Map();for(const el of root.querySelectorAll(previewSelector)){if(!previewNodes.has(el))continue;const key=previewKey(el);if(!old.has(key))old.set(key,[]);old.get(key).push(el)}
 const template=document.createElement('template');template.innerHTML=html;
 for(const next of template.content.querySelectorAll(previewSelector)){const bucket=old.get(previewKey(next)),el=bucket?.shift();if(el)next.replaceWith(el)}
 root.replaceChildren(template.content);
}
// Refresh only the committed records. Do not reload every original Blob for a metadata edit.
async function readChangedRecords(ids){const unique=[...new Set(ids)],fresh=new Map();if(!unique.length)return fresh;await tx('readonly',store=>{for(const id of unique){const r=store.get(id);r.onsuccess=()=>fresh.set(id,r.result||null)}});const seen=new Set();items=items.flatMap(x=>{if(!fresh.has(x.id))return [x];seen.add(x.id);const current=fresh.get(x.id);return current?[current]:[]});for(const [id,x] of fresh)if(x&&!seen.has(id))items.push(x);return fresh}

function previewMarkup(x,large=false,eager=false){const id=esc(x.id);return kind(x)==='videos'?'<video data-drive-preview="'+id+'" '+(large?'data-drive-full="1" controls playsinline':'muted preload="none"')+'></video>':'<img data-drive-preview="'+id+'" '+(large?'data-drive-full="1" ':'')+'loading="'+(large?'eager':'lazy')+'" decoding="async" draggable="false" alt="">'}
// 0930: one thumbnail decode at a time; offscreen previews release their URLs.
const fullPreview=el=>el.dataset.driveFull==='1'||!!el.closest('.drive-detail-large,.qs-photo')||el.hasAttribute('controls');
let thumbQueue=Promise.resolve(),cloudThumbQueue=Promise.resolve();
function thumbnailBlob(blob){
 const job=thumbQueue.then(async()=>{
  let bitmap=null,img=null,url=null,canvas=null;
  try{
   // Decode only one original at a time and discard it after downsampling.
   if(typeof createImageBitmap==='function'){
    try{bitmap=await createImageBitmap(blob)}catch{}
   }
   if(!bitmap){
    url=URL.createObjectURL(blob);img=new Image();
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});
   }
   const source=bitmap||img,w=bitmap?bitmap.width:img.naturalWidth,h=bitmap?bitmap.height:img.naturalHeight;
   if(!w||!h)throw Error('invalid image');
   const scale=Math.min(1,320/Math.max(w,h));canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('thumbnail canvas unavailable');
   ctx.drawImage(source,0,0,canvas.width,canvas.height);
   return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('thumbnail unavailable')),'image/png'));
  }finally{bitmap?.close();if(img){img.onload=null;img.onerror=null;img.removeAttribute('src')}if(url)URL.revokeObjectURL(url);if(canvas){canvas.width=1;canvas.height=1}}
 });
 thumbQueue=job.catch(()=>{});return job;
}
function unloadPreview(el,s){clearTimeout(s.timer);s.generation++;s.loading=false;s.attempt=0;delete el.dataset.driveLoaded;el.removeAttribute('src');if(s.url){URL.revokeObjectURL(s.url);s.url=null}}
function releasePreview(el){const s=previewNodes.get(el);if(!s)return;previewObserver?.unobserve(el);el.removeEventListener('error',s.error);el.removeEventListener('load',s.loaded);el.removeEventListener('loadeddata',s.loaded);unloadPreview(el,s);previewNodes.delete(el)}
function previewFailure(el,s){if(!el.isConnected||previewNodes.get(el)!==s)return;const box=document.createElement('span');box.className='drive-preview-failure';box.dataset.driveRetry=el.dataset.drivePreview;box.dataset.driveSource=el.dataset.driveSource||'Local';box.dataset.video=el.tagName==='VIDEO'?'1':'0';box.dataset.large=fullPreview(el)?'1':'0';box.tabIndex=0;box.setAttribute('role','button');box.textContent=t('照片暂时无法显示，点击重新加载');el.replaceWith(box);releasePreview(el)}
function dataAddress(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob)})}
async function loadPreview(el,s,retry=false){
 if(!el.isConnected||previewNodes.get(el)!==s||s.loading||(!s.visible&&!fullPreview(el)))return;
 const generation=++s.generation,valid=()=>el.isConnected&&previewNodes.get(el)===s&&s.generation===generation&&(s.visible||fullPreview(el));s.loading=true;
 try{
  const id=el.dataset.drivePreview;let blob;
  if(el.dataset.driveSource==='Cloud'){
   const epoch=bindingEpoch,job=cloudThumbQueue.then(async()=>{if(!valid()||!connected()||epoch!==bindingEpoch)return null;const x=cloud.find(x=>x.id===id);if(!x||x.size<=0||x.size>8*1024*1024)return null;const file=await cloudBlob(id);if(!valid()||epoch!==bindingEpoch||file.size>8*1024*1024)return null;return thumbnailBlob(file)});
   cloudThumbQueue=job.catch(()=>{});blob=await job;if(!blob||!valid())return;
  }else{
   let x=retry?await tx('readonly',store=>store.get(id)):items.find(x=>x.id===id);if(!x?.blob?.size)x=await tx('readonly',store=>store.get(id));
   if(!valid())return;if(!(x?.blob instanceof Blob)||!x.blob.size)throw Error('missing blob');blob=x.blob;
   if(el.tagName==='IMG'&&!fullPreview(el)){blob=await thumbnailBlob(blob);if(!valid())return}
  }
  const next=s.attempt===3&&el.tagName==='IMG'&&fullPreview(el)&&blob.size<=20*1024*1024?await dataAddress(blob):URL.createObjectURL(blob);
  if(!valid()){if(next.startsWith('blob:'))URL.revokeObjectURL(next);return}
  const old=s.url;s.url=next.startsWith('blob:')?next:null;el.src=next;if(old)URL.revokeObjectURL(old);
 }catch{if(valid())s.error()}finally{if(s.generation===generation)s.loading=false}
}
function mountPreview(el){
 if(!el.isConnected||previewNodes.has(el)||el.closest('.qs-ghost,.drive-detail-ghost'))return;
 const s={attempt:0,url:null,timer:0,loading:false,generation:0,visible:fullPreview(el)||!previewObserver};
 s.error=()=>{if(!el.isConnected||previewNodes.get(el)!==s||(!s.visible&&!fullPreview(el))||(!el.hasAttribute('src')&&!s.loading))return;clearTimeout(s.timer);if(++s.attempt>3){previewFailure(el,s);return}s.timer=setTimeout(()=>loadPreview(el,s,true),s.attempt*180)};
 s.loaded=()=>{clearTimeout(s.timer);el.dataset.driveLoaded='1'};
 previewNodes.set(el,s);el.addEventListener('error',s.error);el.addEventListener('load',s.loaded);el.addEventListener('loadeddata',s.loaded);
 if(previewObserver&&!fullPreview(el))previewObserver.observe(el);else loadPreview(el,s)
}
const previewObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const e of entries){const el=e.target,s=previewNodes.get(el);if(!s)continue;s.visible=e.isIntersecting;
  if(s.visible){if(!s.url&&!el.dataset.driveLoaded)loadPreview(el,s)}else if(!fullPreview(el))unloadPreview(el,s)
 }
},{rootMargin:'120px'}):null;
function syncPreviews(){for(const el of previewNodes.keys())if(!el.isConnected)releasePreview(el);document.querySelectorAll(previewSelector).forEach(mountPreview)}
new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length||r.removedNodes.length))syncPreviews()}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncPreviews();for(const [el,s] of previewNodes)if(el.isConnected&&!el.dataset.driveLoaded&&!s.loading&&el.closest('.drive-shortcut-cover'))loadPreview(el,s,true)}});
function retryPreview(e){const b=e.target.closest('[data-drive-retry]');if(!b||e.type==='keydown'&&!['Enter',' '].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();const x=(b.dataset.driveSource==='Cloud'?cloud:items).find(y=>y.id===b.dataset.driveRetry);if(!x)return;const el=document.createElement(b.dataset.video==='1'?'video':'img');el.dataset.drivePreview=x.id;if(b.dataset.driveSource==='Cloud')el.dataset.driveSource='Cloud';if(b.dataset.large==='1')el.dataset.driveFull='1';if(el.tagName==='IMG'){el.alt='';el.draggable=false;el.loading='eager'}else if(b.dataset.large==='1'){el.controls=true;el.playsInline=true}else el.muted=true;b.replaceWith(el);mountPreview(el)}
document.addEventListener('click',retryPreview,true);document.addEventListener('keydown',retryPreview,true);

const isLive=x=>!x.deleted, media=x=>['photos','videos'].includes(kind(x));function connected(){return !!token&&Date.now()<tokenUntil&&!!cloudAccount&&(driveBoundOwner===driveOwner())&&(!!driveBoundOwner)}function dataset(s){return s==='Cloud'?cloud:items}function favorite(x,s){return s==='Cloud'?x.starred:x.favorite}function visible(s=source){return dataset(s).filter(x=>isLive(x)&&(!query||x.name.toLowerCase().includes(query.toLowerCase())))}
function thumb(x,s,large=false,eager=false){if(s==='Local'&&media(x))return previewMarkup(x,large,eager);if(s==='Cloud'&&connected()&&kind(x)==='photos'&&x.size>0&&x.size<=8*1024*1024)return '<img data-drive-preview="'+esc(x.id)+'" data-drive-source="Cloud" loading="lazy" decoding="async" draggable="false" alt="">';return '<span>'+(kind(x)==='photos'?'▧':kind(x)==='videos'?'▷':'▤')+'</span>'}
function photoGrid(list,s){return detailGrid(list,s)}
function emptyPhotos(files=false){
 const importAct=files?'file-import':customAlbum()?'albumaddphotos':'import';
 return '<div class="drive-empty-import"><p>'+(files?at('暂无文件，请导入或复制粘贴文件','No files. Import or paste files.'):at('暂无照片，请导入或粘贴照片','Import or paste your first photo'))+'</p><div class="drive-empty-actions">'+
  btn(emptyCoverIcon+'<span>'+(files?at('导入文件','Import files'):at('导入照片','Import photos'))+'</span>',importAct,files?'':'media')+
  btn(ai('<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m8 17 3-3 2 2 2-3 2 4"/>')+'<span>'+(files?at('粘贴文件','Paste files'):at('粘贴照片','Paste photos'))+'</span>',files?'file-paste':'paste-photos')+'</div></div>';
}
const emptyCoverIcon='<svg class="drive-empty-cover-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="17" height="18" rx="3"/><circle cx="8" cy="8" r="1.6"/><path d="m3 18 5-5 4 4 4-5 4 4M20 2v6m-3-3h6"/></svg>';
function albumsView(list,s){let names=s==='Local'?sortedAlbumNames():['全部照片','个人收藏',...new Set(list.flatMap(x=>x.groups||[]))];return `<div class="grid album-cover-grid">${names.map(n=>{let sub=n==='全部照片'?list:n==='个人收藏'?list.filter(x=>favorite(x,s)):list.filter(x=>(x.groups||[]).includes(n));return `<button class="albumCard" data-act="group" data-val="${esc(n)}"><div class="cover">${(s==='Local'?albumCover(n,sub):sub[0])?thumb(s==='Local'?albumCover(n,sub):sub[0],s):emptyCoverIcon}</div><b>${['全部照片','个人收藏'].includes(n)?esc(n):userText(n)} <small>${sub.length}</small></b></button>`}).join('')}</div>`}
function toolbar(files=false){const svg=path=>'<svg class="drive-tool-icon" viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';const tools=[['导入','import','media','<rect x="2" y="3" width="15" height="17" rx="2"/><circle cx="7" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 3-3M20 9v11m-3-3 3 3 3-3"/>'],['搜索','search','','<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'],['新建相册','albumadd','','<path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm5 6h8m-4-4v8"/>'],['极速整理','sort','','<path d="m3 20 12-12 3 3L6 23 3 20Zm10-10 3 3M7 2v6M4 5h6M19 1v6m-3-3h6M20 15v6m-3-3h6"/>'],[currentLanguage()==='en'?'Auto sort':'自动整理','auto-sort-open','','<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>']];if(files){tools[0][1]='file-import';tools[0][2]='';tools[1][1]='file-search';tools[2][0]=at('新建文件','New file');tools[2][1]='file-new';tools[3][1]='file-sort';tools[4][1]='file-auto-sort'}return '<div class="tools album-tools">'+tools.map(([n,act,val,path])=>btn(svg(path)+'<span class="drive-tool-label">'+n+'</span>',act,val)).join('')+'</div>'}
function sourceTabs(selectedSource,backup=false,files=false){
 const icon=p=>'<svg class="drive-source-icon" viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
 const phone=icon('<rect x="5" y="1.5" width="14" height="21" rx="4" fill="currentColor" stroke="none"/><rect x="7.5" y="4.5" width="9" height="14" rx="1.6" fill="white" fill-opacity=".68" stroke="none"/><circle cx="12" cy="20.5" r="1" fill="white" stroke="none"/>'),cloudIcon=icon('<path d="M6 20a5.5 5.5 0 0 1-.3-11A7.4 7.4 0 0 1 20 11a4.5 4.5 0 0 1-1 9Z" fill="currentColor" stroke="none"/><path d="M5 13Q6 10 9 11Q12 5 17 9" stroke="white" stroke-opacity=".62" stroke-width="1.4" fill="none"/>');
 const arrow=up=>'<svg class="drive-source-direction" viewBox="0 0 12 12" aria-hidden="true"><path d="'+(up?'M6 2 11 10H1Z':'M1 2H11L6 10Z')+'"/></svg>';
 const options=files?[['Local',at('本地数据','Local data'),phone,true],['Cloud',at('云端数据','Cloud data'),cloudIcon,false]]:backup?[['local',at('本地数据','Local data'),phone,true],['cloud',at('云端数据','Cloud data'),cloudIcon,false]]:[['Local',at('本地照片','Local photos'),phone,true],['Cloud',at('云端照片','Cloud photos'),cloudIcon,false]];
 return '<div class="seg album-sources drive-photo-sources">'+options.map(([key,n,img,up])=>'<button type="button" data-act="'+(files?'file-source':backup?'backup-preview-source':'source')+'" data-val="'+key+'" class="'+(selectedSource===key?'active':'')+'" aria-pressed="'+(selectedSource===key)+'"><span class="drive-source-inner">'+img+'<span>'+n+'</span>'+arrow(up)+'</span></button>').join('')+'</div>';
}
function photoSources(backup=false){
 if(backup)return '<div class="seg album-sources">'+[['Local','本地'],['Cloud','云端']].map(([v,n])=>btn(n,'backup-source',v,backupSource===v?'active':'')).join('')+'</div>';
 return sourceTabs(tab==='Cloud'?'Cloud':source);
}
const heartPath='<path d="M12 21S2 14 2 8.5C2 3 8 1 12 6c4-5 10-3 10 2.5C22 14 12 21 12 21Z"/>';
const sharePath='<path d="M12 15V3m-4 4 4-4 4 4M7 10H4v11h16V10h-3"/>';
const trashPath='<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>';
let detailId=null,detailGesture=null,detailBusy=false,detailScroll=0,detailHistory=false;
const localGallery=()=>tab==='Album'&&source==='Local';
const albumDetail=()=>localGallery()&&!!group;
const customAlbum=()=>albumDetail()&&albums.includes(group);
const cloudAlbumEditable=()=>source==='Cloud'&&!!group&&group!==ALL_ALBUM&&group!=='个人收藏'&&[...cloudAlbumNames.values()].includes(group);
function detailItems(){return visible('Local').filter(media).filter(x=>!group||group==='全部照片'||(group==='个人收藏'?x.favorite:(x.groups||[]).includes(group))).filter(x=>view!=='视频'||kind(x)==='videos').filter(x=>view!=='收藏'||x.favorite).sort(view==='按时间'?dateCompare:latestPhotoFirst)}
const minusFolder='<path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm5 6h8"/>';
const pencilPath='<path d="m14 5 5 5M4 20l4-1L20 7l-4-4L4 15z"/>';
function detailHeart(x,forceHeart=false,network=false){const multi=selecting&&!forceHeart,checked=multi?selected.has(x.id):!!(network?x.starred:x.favorite);const label=multi?(checked?'取消选择':'选择'):(checked?'取消收藏':'收藏');return '<button type="button" class="drive-detail-heart '+(multi?'drive-select-circle ':'')+(checked?'is-favorite':'')+'" data-act="'+(multi?'detailpick':'detailheart')+'" data-val="'+esc(x.id)+'" aria-label="'+esc(label)+'" aria-pressed="'+checked+'"><svg viewBox="0 0 24 24">'+(multi?'<circle cx="12" cy="12" r="9.5"/>'+(checked?'<path class="drive-checkmark" d="m7 12 3 3 7-7"/>':''):heartPath)+'</svg></button>'}
function detailGrid(list,s){
 const network=s==='Cloud';
 return list.length?'<div class="photos">'+list.map(x=>'<div class="drive-detail-tile"><button type="button" class="photo" data-act="'+(network?'cloudview':'openitem')+'" data-val="'+esc(x.id)+'" draggable="true" data-drag-id="'+esc(x.id)+'" aria-label="'+esc(x.name)+'">'+thumb(x,s)+'</button>'+detailHeart(x,false,network)+'</div>').join('')+'</div>':emptyPhotos();
}
function detailBar(s,rows){
 const all=rows.length&&rows.every(x=>selected.has(x.id));
 return '<div class="drive-detail-header" '+(!group&&!selecting?'hidden':'')+'><span class="drive-detail-title">'+(group?(['全部照片','个人收藏'].includes(group)?esc(group):userText(group)):'')+'</span>'+(customAlbum()||cloudAlbumEditable()?'<button type="button" class="drive-album-edit" data-act="albumrename" aria-label="修改相册名称"><svg viewBox="0 0 24 24">'+pencilPath+'</svg></button>':'')+'<button type="button" data-act="detailall" '+(!selecting?'hidden ':'')+'aria-pressed="'+!!all+'">'+(all?'取消全选':'全选')+'</button></div>';
}
function detailDock(x,files=false){const html='<div class="drive-detail-dock"><button type="button" data-act="detailshare" class="drive-detail-share" aria-label="分享"><svg viewBox="0 0 24 24">'+sharePath+'</svg><span>分享</span></button>' + (!x?'<button type="button" data-act="albumaddphotos" class="drive-detail-add" aria-label="添加照片"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><circle cx="8" cy="10" r="2"/><path d="m3 17 5-4 4 4 4-4 5 5M17 2v6m-3-3h6"/></svg><span>添加照片</span></button>':'')+'<button type="button" data-act="detailremove" class="drive-detail-remove" aria-label="移除" '+(!(files?fileSource==='Local'&&!!fileFolder:customAlbum()||cloudAlbumEditable())?'disabled':'')+'><svg viewBox="0 0 24 24">'+minusFolder+'</svg><span>移除</span></button><button type="button" data-act="detailtrash" class="drive-detail-trash" aria-label="回收站"><svg viewBox="0 0 24 24">'+trashPath+'</svg><span>回收站</span></button>'+(x&&kind(x)==='photos'?'<button type="button" data-act="detailcrop" class="drive-detail-crop" aria-label="裁剪"><svg viewBox="0 0 24 24"><path d="M6 2v16h16M2 6h16v16"/></svg><span>裁剪</span></button>':'')+(detailId?'<button type="button" data-act="detailback" class="drive-detail-return" aria-label="返回"><svg viewBox="0 0 24 24"><path d="m9 5-5 5 5 5M4 10h10a6 6 0 0 1 0 12"/></svg><span>返回</span></button>':'')+'</div>';return files?html.replaceAll('data-act="detailshare"','data-act="file-share"').replaceAll('data-act="albumaddphotos"','data-act="file-import"').replaceAll('添加照片',at('添加文件','Add files')).replaceAll('data-act="detailremove"','data-act="file-remove"').replaceAll('data-act="detailtrash"','data-act="file-trash"'):html}
function detailViewer(x){return '<section class="drive-full-photo" aria-label="照片浏览"><div class="drive-photo-top"><button type="button" data-act="detailback" aria-label="返回"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button type="button" data-act="detailclose" class="drive-photo-close" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div class="drive-detail-large" data-drag-id="'+esc(x.id)+'">'+thumb(x,'Local',true).replace('loading="lazy"','loading="eager"')+detailHeart(x,true)+'</div><div class="drive-detail-view-meta"><span data-drive-user>'+esc(x.name)+'</span><button type="button" class="drive-rename" data-act="detailrename" data-val="'+esc(x.id)+'" aria-label="重命名"><svg viewBox="0 0 24 24">'+pencilPath+'</svg></button></div>'+detailDock(x)+'</section>'}

let cropSession=null,cropSaving=false;
function disposeCrop(){if(cropSession){cropSession.editor?.dispose();cropSession=null}}
modal.addEventListener('close',()=>{if(!modal.open)disposeCrop()});
modal.addEventListener('cancel',e=>{if(cropSaving||backupBusy)e.preventDefault()});
modal.addEventListener('close',()=>{if(!modal.open&&!backupBusy)backupPrepared=null});
function openCrop(){
 if(cropSession||cropSaving)return;
 const x=items.find(y=>y.id===detailId&&!y.deleted&&kind(y)==='photos');if(!x||!x.blob?.size)return;
 const session={id:x.id,editor:null};cropSession=session;
 const handles=['nw','n','ne','e','se','s','sw','w'].map((p,i)=>'<button type="button" class="drive-crop-handle drive-crop-'+p+'" data-crop-handle="'+p+'" aria-label="调整裁剪边界" title="调整裁剪边界"></button>').join('');
 show(title('裁剪照片')+'<p class="drive-crop-instruction">拖动边角调整裁剪范围，拖动框内移动选区。</p><div class="drive-crop-stage"><div class="drive-crop-surface" hidden><img class="drive-crop-image" alt="" draggable="false"><div class="drive-crop-box"><div class="drive-crop-move" data-crop-handle="move" role="button" tabindex="0" aria-label="移动裁剪框"></div>'+handles+'</div></div></div><p class="drive-crop-size" data-drive-user></p><p class="muted">保存裁剪副本，原照片保持不变。</p><div class="drive-crop-actions">'+btn('重置','crop-reset')+btn('保存副本','crop-save','','primary')+'</div>');
 modal.querySelector('[data-act="crop-save"]').disabled=true;
 session.editor=attachPhotoCrop(modal,x.blob,{onError:e=>{if(cropSession===session)fail(e)}});
}
async function saveCrop(){
 const session=cropSession;if(!session||cropSaving)return;cropSaving=true;
 const saveButton=modal.querySelector('[data-act="crop-save"]');if(saveButton)saveButton.disabled=true;
 try{
  const blob=await session.editor.output();
  let original=null,copy=null;
  await tx('readwrite',store=>{const req=store.get(session.id);req.onsuccess=()=>{const x=req.result;if(!x||x.deleted||kind(x)!=='photos')return;original=x;const dot=x.name.lastIndexOf('.'),stem=dot>0?x.name.slice(0,dot):x.name;
   copy={id:crypto.randomUUID(),name:stem+'-crop.png',type:'image/png',size:blob.size,date:x.date,blob,kind:'photos',groups:[...(x.groups||[])],favorite:!!x.favorite,importedAt:Date.now(),photoDateChecked:1,photoDateSource:x.photoDateSource||'legacy-reference'};
   if(Number.isFinite(x.photoTakenAt))copy.photoTakenAt=x.photoTakenAt;store.add(copy)
  }});
  if(!original||!copy)throw Error('原照片已不存在');
  trackAlbumChange(null,copy);await readChangedRecords([copy.id]);disposeCrop();close();if(detailId===original.id)detailId=copy.id;render();toast('裁剪副本已保存');
 }catch(e){fail(e);if(saveButton?.isConnected)saveButton.disabled=false}finally{cropSaving=false}
}

function detailStep(delta){const xs=detailItems(),i=xs.findIndex(x=>x.id===detailId),x=xs[i+delta];if(x){detailId=x.id;render()}}
function openDetail(id){if(!detailId){detailScroll=window.scrollY;try{history.pushState({...history.state,goldyDrivePhoto:true},'');detailHistory=true}catch{}}detailId=id;render()}
function closeDetail(fromHistory=false){if(!detailId&&!detailHistory)return;detailId=null;const restore=detailScroll,had=detailHistory;detailHistory=false;if(had&&!fromHistory&&history.state?.goldyDrivePhoto)history.back();render();requestAnimationFrame(()=>window.scrollTo(0,restore))}
window.addEventListener('popstate',()=>{if(cropSession&&!cropSaving){disposeCrop();close()}if(detailId||detailHistory)closeDetail(true)});
document.addEventListener('keydown',e=>{if(detailId&&!modal.open&&e.key==='Escape'){e.preventDefault();closeDetail()}else if(detailId&&!modal.open&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();detailStep(e.key==='ArrowLeft'?1:-1)}else if(selecting&&localGallery()&&!detailId&&e.key==='Escape'){selected.clear();selecting=false;render()}});
function syncSelectionUI(){const bar=app.querySelector('.drive-detail-header'),all=bar?.querySelector('[data-act="detailall"]'),xs=source==='Cloud'?cloudDetailItems():detailItems();if(bar)bar.hidden=!group&&!selecting;if(all){all.hidden=!selecting;const checked=xs.length>0&&xs.every(x=>selected.has(x.id));all.textContent=t(checked?'取消全选':'全选');all.setAttribute('aria-pressed',String(checked))}for(const b of app.querySelectorAll('.drive-detail-tile>.drive-detail-heart')){const x=(source==='Cloud'?cloud:items).find(y=>y.id===b.dataset.val);if(x){b.outerHTML=detailHeart(x,false,source==='Cloud')}}localize(app)}
function toggleDetailPick(id){const xs=source==='Cloud'?cloudDetailItems():detailItems();if(!xs.some(x=>x.id===id))return;selected.has(id)?selected.delete(id):selected.add(id);selecting=selected.size>0;render()}
function detailRename(id){const x=items.find(y=>y.id===id&&!y.deleted);if(!x)return;const i=x.name.lastIndexOf('.'),ext=i>0&&i<x.name.length-1?x.name.slice(i):'',stem=ext?x.name.slice(0,-ext.length):x.name;show(title('重命名')+'<div class="row drive-rename-field"><input id="driveRenameInput" value="'+esc(stem)+'" maxlength="240" aria-label="照片名称"><span data-drive-user>'+esc(ext)+'</span></div>'+btn('保存','detailsavename',id,'primary'));const input=$('#driveRenameInput');input?.focus();input?.select()}
async function saveDetailName(id){const x=items.find(y=>y.id===id&&!y.deleted),input=$('#driveRenameInput');if(!x||!input)return;const i=x.name.lastIndexOf('.'),ext=i>0&&i<x.name.length-1?x.name.slice(i):'';let stem=input.value.trim();if(ext&&stem.toLowerCase().endsWith(ext.toLowerCase()))stem=stem.slice(0,-ext.length).trim();if(!stem||stem==='.'||stem==='..'||/[\/\\\x00-\x1f]/.test(stem)){toast('请输入有效的文件名称');return}const name=stem+ext;if(name===x.name){close();return}if(!await guardedSortWrite(id,{name},{name:x.name,deleted:null}))throw Error('重命名失败');appendDetailUndo([{id,field:'name',before:x.name,after:name}]);close();render();toast('已重命名')}
function appendDetailUndo(entries){if(!entries.length)return;try{const h=load('sortUndoV2',[]);save('sortUndoV2',[...(Array.isArray(h)?h:[]),...entries])}catch{toast('撤销记录无法保存到本机')}}
const ALL_ALBUM='全部照片';
function sameGroups(a,b){return JSON.stringify(a||[])===JSON.stringify(b||[])}
async function moveAlbumRecords(ids,name){const target=name===ALL_ALBUM?[]:albums.includes(name)?[name]:null;if(!target)throw Error('目标相册不存在');const unique=[...new Set(ids)].filter(id=>typeof id==='string'&&id);const results=[];await tx('readwrite',store=>{for(const id of unique){const r=store.get(id);r.onsuccess=()=>{const x=r.result;if(!x||x.deleted||!media(x)){results.push({id,status:'missing'});return}const before=[...(x.groups||[])];if(sameGroups(before,target)){results.push({id,status:'same',before,after:target,record:x});return}store.put({...x,groups:[...target]});results.push({id,status:'moved',before,after:[...target],record:x})}}});const fresh=await readChangedRecords(unique);for(const r of results){if(r.status==='missing')continue;const x=fresh.get(r.id);if(!x||x.deleted||!media(x)||!sameGroups(x.groups,target)){r.status='failed';continue}if(r.status==='moved')trackAlbumChange(r.record,x)}return results}
function moveResultMessage(results,name){const moved=results.filter(r=>r.status==='moved').length,same=results.filter(r=>r.status==='same').length,failed=results.length-moved-same;if(failed)return moved?'部分照片移动成功，其余未保存':'移动失败，请重试';if(moved)return name===ALL_ALBUM?'已移除相册归属':'已归入相册';if(same&&same===results.length)return name===ALL_ALBUM?'照片已无相册归属':'已在该相册';return '未选择有效照片'}
function moveUndoEntries(results){return results.filter(r=>r.status==='moved').map(r=>({id:r.id,field:'groups',before:r.before,after:r.after}))}
let shortcutOffset=0;
let dateAscending=load('albumDateAscendingV1',false)===true;
const latestPhotoFirst=(a,b)=>photoSortTime(b)-photoSortTime(a)||String(a.id).localeCompare(String(b.id));
const dateCompare=(a,b)=>dateAscending?(photoSortTime(a)-photoSortTime(b)||String(a.id).localeCompare(String(b.id))):latestPhotoFirst;
const shortcutFolder='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v10H3ZM12 10v6m-3-3h6"/></svg>';
function albumShortcutBar(sorter=false,network=false){const photos=(network?(connected()?cloud:[]):items).filter(x=>media(x)&&!x.deleted),names=[ALL_ALBUM,...(network?(connected()?[...new Set([...cloudAlbumNames.values(),...photos.flatMap(x=>x.groups||[])])]:[]):albums)],cards=names.map(n=>{const all=n===ALL_ALBUM,members=all?photos:photos.filter(x=>(x.groups||[]).includes(n)),cover=network?members[0]:albumCover(n,members),label=all?'全部':n;const attrs=sorter?'data-qs="assign" data-album="'+esc(n)+'"':'data-act="group" data-val="'+esc(n)+'" data-drop-album="'+esc(n)+'"';return '<button type="button" class="drive-shortcut" '+attrs+' aria-label="'+esc(label)+'"><span class="drive-shortcut-cover">'+(cover?thumb(cover,network?'Cloud':'Local',false,true):emptyCoverIcon)+'</span><span class="drive-shortcut-label"><span class="drive-shortcut-name" '+(all?'':'data-drive-user')+'>'+esc(label)+'</span><span class="drive-shortcut-count">'+members.filter(x=>kind(x)==='photos').length+'</span></span></button>'}).join('');return shortcutRail(cards,names.length,sorter,'albumadd','新建相册')}
function shortcutRail(cards,count,sorter,newAct,newLabel){const spaces=Array.from({length:Math.max(0,4-count)},()=>'<span class="drive-shortcut drive-shortcut-empty" aria-hidden="true"></span>').join('');return '<div class="drive-shortcut-bar'+(sorter?' qs-album-bar':'')+'"><div class="drive-shortcut-scroll'+(sorter?' qs-scroll':'')+'">'+cards+spaces+'</div><button type="button" class="drive-shortcut drive-shortcut-new" '+(sorter?'data-qs="new"':'data-act="'+newAct+'"')+'>'+shortcutFolder+'<span class="drive-shortcut-new-label">'+newLabel+'</span></button></div>'}
function fitShortcutLabels(root=app){if(!root?.querySelectorAll)root=app;for(const el of root.querySelectorAll('.drive-shortcut-label')){const name=el.querySelector('.drive-shortcut-name');if(!name)continue;el.style.fontSize='10.5px';for(let s=10.25;s>=6.75&&name.scrollWidth>name.clientWidth;s-=.25)el.style.fontSize=s+'px'}}
window.addEventListener('resize',fitShortcutLabels);
function albumFilterBar(files=false){const picked=files?fileView:view,action=files?'file-view':'view',ascending=files?fileAscending:dateAscending;return '<div class="seg">'+(files?['按时间','按文件','收藏','重要']:['按时间','按相册','视频','收藏']).map(n=>n==='按时间'?'<button type="button" class="drive-time-sort '+(picked===n?'active':'')+'" data-act="'+action+'" data-val="按时间" aria-label="'+esc(ascending?'按时间：从旧到新':'按时间：从新到旧')+'"><span>按时间</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20V4m-4 4 4-4 4 4M17 4v16m-4-4 4 4 4-4"/></svg></button>':btn(esc(files&&n==='按文件'?at('按文件','By file'):files&&n==='重要'?at('重要','Important'):n),action,n,n===picked?'active':'')).join('')+'</div>'}
function pinAlbumShortcuts(){return tab==='Cloud'?!autoSortPage:tab==='Album'&&!detailId&&((view==='按时间'||view==='视频'||view==='收藏'||!!group))}
function cloudDetailItems(){return (connected()?visible('Cloud'):[]).filter(media).filter(x=>!group||group==='全部照片'||(group==='个人收藏'?x.starred:(x.groups||[]).includes(group))).filter(x=>view!=='视频'||kind(x)==='videos').filter(x=>view!=='收藏'||x.starred).sort(view==='按时间'?dateCompare:latestPhotoFirst)}
function albumPage(network=source==='Cloud'){
 if(autoSortPage&&!network)return autoSortMarkup();
 const list=network?(connected()?visible('Cloud').filter(media):[]):visible().filter(media),display=network?(connected()?cloudDetailItems():[]):detailItems(),x=!network?display.find(y=>y.id===detailId):null;
 if(x)return detailViewer(x);if(detailId){detailId=null;detailHistory=false}
 const coverMode=view==='按相册'&&!group&&!selecting;
 const s=network?'Cloud':'Local';
 const content=!list.length?emptyPhotos():coverMode?albumsView(list,s):dateGrid(display,s);
 return photoSources()+toolbar()+'<div class="album-filters">'+albumFilterBar()+'</div>'+'<div class="drive-sticky-albums"><div class="drive-grid-top"><button data-act="gridback" aria-label="返回"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button data-act="gridclose" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>'+albumShortcutBar(false,network)+'</div>'+(!coverMode?detailBar(s,display):'')+'<div class="album-photo-content">'+content+'</div>'+(!coverMode?detailDock():'');
}
function dateGrid(list,s){if(!list.length)return photoGrid([],s);const groups=new Map();[...list].sort(view==='按时间'?dateCompare:latestPhotoFirst).forEach(x=>{const key=new Date(photoSortTime(x)).toLocaleDateString(currentLanguage()==='en'?'en-AU':'zh-CN',{year:'numeric',month:'long'});if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x)});return [...groups].map(([k,l])=>`<h2>${esc(k)}</h2>${photoGrid(l,s)}`).join('')}
function selectionBar(){return `<div class="card row">已选 ${selected.size} 项 ${btn('取消选择','select')} ${btn('全选','selectall')}${source==='Local'?btn('归入相册','assignselected'):''}${btn('收藏','favselected')}${source==='Local'?btn('移至回收站','trashselected','','danger'):btn('下载','downloadselected')}</div>`}
function storagePage(s){if(s==='Cloud')return cloudPage();if(category)return categoryPage(s);let total=dataset(s).filter(isLive).reduce((n,x)=>n+x.size,0);return `<h1>${s==='Local'?'本地空间':'云端空间'}</h1><div class="card"><div class="row between"><b>${s==='Local'?'软件内本地数据':connected()?'Google Drive · 已授权':'未连接云盘'}</b><small>${fmt(total)}</small></div><p class="muted">${s==='Local'?'仅显示已导入软件的数据；不是系统全部文件。':'原文件存放在个人云盘。'}</p><div class="row">${btn('读取本地照片','localsync','','primary')}</div></div><div class="grid">${layouts[s].map(k=>{let m=modules.find(x=>x[0]===k);if(!m)return '';let n=dataset(s).filter(x=>k==='trash'?x.deleted:isLive(x)&&(k==='favorites'?favorite(x,s):kind(x)===k)).length;return `<div class="tile"><button class="remove" data-act="hideModule" data-val="${k}" aria-label="隐藏${m[1]}">−</button><button class="open" data-act="category" data-val="${k}"><span style="font-size:25px;color:var(--gold)">${m[2]}</span><br><b>${m[1]}</b><br><small>${n} 项</small></button></div>`}).join('')}</div><div class="plusline">${btn('+','addModule')}</div>`}
function categoryList(s){return dataset(s).filter(x=>(category==='trash'?x.deleted:isLive(x)&&(category==='favorites'?favorite(x,s):kind(x)===category))&&(!group||(x.groups||[]).includes(group))&&(!query||x.name.toLowerCase().includes(query.toLowerCase())))}
function categoryPage(s){const m=modules.find(x=>x[0]===category),list=categoryList(s);return `<div class="row between">${btn('‹ 返回','category','')}<h1>${m?.[1]||''}</h1><span></span></div><div class="row">${s==='Local'&&!['trash','favorites'].includes(category)?btn('导入','import',category,'primary'):''}${s==='Local'&&['photos','videos'].includes(category)?btn('读取本地照片','localsync'):''}${s==='Local'&&category==='contacts'?btn('新建联系人','newcontact'):''}${s==='Local'&&category==='notes'?btn('新建笔记','newnote'):''}${s==='Local'&&category==='files'?btn('新建文件夹','newfolder'):''}</div>${category==='files'&&s==='Local'?`<p>${['',...load('folders',[])].map(n=>btn(n?userText(n):esc('全部文件'),'group',n,n===group?'primary':'')).join(' ')}</p>`:''}<div class="card" style="margin-top:12px">${list.length?list.map(x=>`<div class="listitem"><span>${media(x)?'▧':'▤'}</span><div class="grow"><b>${userText(x.name)}</b><br><small>${fmt(x.size)}${x.backupId?' · 已备份':''}</small></div>${category==='trash'?btn('恢复','restore',x.id)+btn('彻底删除','purge',x.id,'danger'):btn('查看','openitem',x.id)}</div>`).join(''):empty('暂无数据')}</div>`}
function mePage(){return renderMePage(currentLanguage())}
function qualityDefault(){return normalizeQuality(load('photoQualityV1','standard'))}
async function photoSettings(){close();const q=await photoQualityDialog({lang:currentLanguage(),initial:qualityDefault(),settings:true});if(q!==null){save('photoQualityV1',q);toast(at('已保存照片画质设置','Photo quality saved'))}}
async function chooseBatchQuality(files,cloud=false){if(memoryLibrary||!files.some(isPhoto))return 'original';close();return photoQualityDialog({lang:currentLanguage(),initial:qualityDefault(),cloud})}
function profilePage(){const u=window.GoldyAccount?.state?.();show(title(at('个人资料','Personal profile'))+(u?'<p>'+at('姓名','Name')+'：'+userText(u.displayName||at('尚未设置','Not set'))+'</p><p>'+at('账号邮箱','Account email')+'：'+userText(u.email||'')+'</p><p class="muted">'+at('个人简介、居住地及跨应用资料同步尚未接通。','Bio, residence and cross-app profile sync are not connected yet.')+'</p>':'<p>'+at('请先登录 Goldy Account','Sign in to Goldy Account first')+'</p>'+btn(at('我的账号','My account'),'profile-account')))}
function driveSettingsPage(){show(title(at('设置','Settings'))+'<div class="drive-me-settings">'+[['photo-settings',at('照片保存设置','Photo save settings')],['connect',at('绑定网盘','Connect drive')],['profile-language',at('语言设置','Language')],['profile-share',at('分享软件','Share app')],['profile-install',at('添加到主屏幕','Add to Home Screen')],['about',at('关于软件','About')]].map(([k,z])=>btn(esc(z),k)).join('')+'<button type="button" data-drive-diagnostic="open">'+esc(at('本地数据检测','Local data check'))+'</button><a href="/ip/?app=drive" target="_blank" rel="noopener noreferrer">'+esc(at('知识产权保护','Intellectual Property'))+'</a><a href="/privacy/?lang='+currentLanguage()+'" target="_blank" rel="noopener noreferrer">'+esc(at('隐私政策','Privacy Policy'))+'</a><a href="/terms/?lang='+currentLanguage()+'" target="_blank" rel="noopener noreferrer">'+esc(at('服务条款','Terms of Service'))+'</a></div>')}
function profileAction(key){if(key==='account'){close();document.getElementById('goldy-header-account')?.click();return}if(key==='profile')return profilePage();if(key==='settings')return driveSettingsPage();if(key==='photo-settings')return photoSettings();if(key==='share'){close();document.getElementById('goldy-header-share')?.click();return}if(key==='install'){close();window.GoldyOnboarding?.openGuide?.();return}if(key==='language'){show(title(at('语言设置','Language'))+btn('简体中文','profile-lang','zh')+btn('English','profile-lang','en'));return}if(['Album','Local','Cloud'].includes(key))return act('tab',key);if(['connect','about'].includes(key))return act(key)}
if(!memoryLibrary)configureDriveHome({open:key=>run(()=>profileAction(key)),lang:currentLanguage});

/* Temporary recovery diagnostic: existing database only, no writes, no migration. */
async function localDataDiagnostic(){
 const heading=at('本地数据检测','Local data check');
 show(title(heading)+'<p data-drive-diagnostic-progress>'+esc(at('正在只读检查本机数据库…','Reading the local database…'))+'</p>');
 const marker=modal.querySelector('[data-drive-diagnostic-progress]');
 const stats={total:0,live:0,trash:0,bytes:0,blobs:0,missing:0};
 try{
  await new Promise((resolve,reject)=>{
   const transaction=db.transaction('items','readonly'),request=transaction.objectStore('items').openCursor();
   request.onsuccess=()=>{const cursor=request.result;if(!cursor)return;const x=cursor.value||{};stats.total++;if(x.deleted)stats.trash++;else stats.live++;if(x.blob instanceof Blob){stats.blobs++;stats.bytes+=x.blob.size}else stats.missing++;cursor.continue()};
   transaction.oncomplete=resolve;transaction.onerror=()=>reject(transaction.error||Error('Read failed'));transaction.onabort=()=>reject(transaction.error||Error('Read aborted'));
  });
  let dbs=at('此浏览器不支持列出其他数据库','Database enumeration is not supported');
  if(typeof indexedDB.databases==='function'){try{const list=await indexedDB.databases();const names=list.map(x=>x.name||'').filter(n=>/^goldy.*(?:album|drive|memory)/i.test(n));dbs=names.length?names.join(' / '):at('没有列出匹配的数据库名称','No matching database names listed')}catch{dbs=at('无法列出数据库名称','Could not list database names')}}
  if(!modal.open||!marker.isConnected)return;
  const row=(label,value)=>'<p>'+esc(label)+'：<strong>'+esc(String(value))+'</strong></p>';
  show(title(heading)+row(at('当前数据库','Current database'),db.name)+row(at('总记录','Total records'),stats.total)+row(at('正常记录','Active records'),stats.live)+row(at('回收站记录','Trash records'),stats.trash)+row(at('含文件内容的记录','Records containing file data'),stats.blobs)+row(at('无 Blob 内容的记录','Records without Blob data'),stats.missing)+row(at('文件内容大小','File data size'),fmt(stats.bytes))+row(at('可见相关数据库名称（未读取其他库）','Related database names (not inspected)'),dbs)+'<p>'+esc(stats.total?at('此数据库仍有记录；不代表所有原文件都完整。','Records remain in this database; this does not prove every original is intact.'):at('当前存储环境的数据库没有记录。不能据此认定原设备数据已删除。','This database is empty in the current storage context. This does not establish that the original data was deleted.'))+'</p><p>'+esc(at('本检测不写入、不删除、不上传任何文件。','This check does not write, delete or upload files.'))+'</p><button type="button" data-drive-diagnostic="back">'+esc(at('返回设置','Back to settings'))+'</button>');
 }catch(e){if(modal.open&&marker.isConnected)show(title(heading)+'<p>'+esc(at('数据库读取失败：','Database read failed: ')+String(e?.message||e))+'</p><button type="button" data-drive-diagnostic="back">'+esc(at('返回设置','Back to settings'))+'</button>')}
}
if(!memoryLibrary){
 window.addEventListener('goldy:drive-open-settings',()=>run(()=>driveSettingsPage()));
 modal.addEventListener('click',e=>{const b=e.target.closest('[data-drive-diagnostic]');if(!b)return;if(b.dataset.driveDiagnostic==='open')void localDataDiagnostic();else if(b.dataset.driveDiagnostic==='back')driveSettingsPage()});
}


// Measure the actual shared sticky header, including any native viewport inset.
// Keep the real shortcut row in document flow; no duplicate drop targets.
const shortcutHeader=document.querySelector('body > header');
let shortcutTopFrame=0;
function syncShortcutHeaderTop(){
 if(document.body.dataset.drivePinShortcuts!=='1'||!shortcutHeader){document.body.dataset.driveCompact='0';return}
 const bar=app.querySelector('.drive-sticky-albums');const compact=!!bar&&window.scrollY>8&&bar.getBoundingClientRect().top<=Math.max(0,shortcutHeader.getBoundingClientRect().bottom)+2;document.body.dataset.driveCompact=compact?'1':'0';const bottom=0;
 const value=bottom+'px';
 if(app.style.getPropertyValue('--drive-shortcut-top')!==value)app.style.setProperty('--drive-shortcut-top',value);
}
function queueShortcutHeaderTop(){if(shortcutTopFrame)return;shortcutTopFrame=requestAnimationFrame(()=>{shortcutTopFrame=0;syncShortcutHeaderTop()})}
if(shortcutHeader&&typeof ResizeObserver==='function')new ResizeObserver(queueShortcutHeaderTop).observe(shortcutHeader);
window.addEventListener('scroll',queueShortcutHeaderTop,{passive:true});
window.addEventListener('resize',queueShortcutHeaderTop,{passive:true});
window.visualViewport?.addEventListener('resize',queueShortcutHeaderTop,{passive:true});
window.visualViewport?.addEventListener('scroll',queueShortcutHeaderTop,{passive:true});

function render(){const smartOffsets=Array.from(app.querySelectorAll('[data-smart-scroll]')).map(e=>[e.dataset.smartScroll,e.scrollLeft]);const smartHome=app.querySelector('[data-smart-scroll="category"]');if(smartHome)smartHomeOffset=smartHome.scrollLeft;const shortcut=app.querySelector('.drive-shortcut-scroll');if(shortcut)shortcutOffset=shortcut.scrollLeft;document.body.dataset.driveTab=tab;document.body.dataset.driveAlbumDetail=!autoSortPage&&(tab==='Cloud'||(tab==='Album'&&!(view==='按相册'&&!group&&!selecting)))?'1':'0';document.documentElement.style.setProperty('--drive-photo-cols',String(photoColumns));$('#nav').innerHTML=['Album','Local','Cloud','Me'].map(t=>`<button data-act="tab" data-val="${t}" class="${tab===t?'active':''}" ${tab===t?'aria-current="page"':''}><svg viewBox="0 0 24 24">${icons[t]}</svg>${t==='Local'?(currentLanguage()==='en'?'Backup':'备份'):t}</button>`).join('');if(tab!=='Me'||!app.querySelector('#drive-shared-home'))renderPreservingPreviews(app,tab==='Album'?albumPage():tab==='Me'?mePage():tab==='Local'?backupPreviewPage():storagePage(tab));if(tab==='Me')refreshDriveHome();document.body.dataset.driveFullPhoto=app.querySelector('.drive-full-photo')?'1':'0';document.body.dataset.drivePinShortcuts=!autoSortPage&&pinAlbumShortcuts()?'1':'0';syncShortcutHeaderTop();localize(app);const newShortcut=app.querySelector('.drive-shortcut-scroll');if(newShortcut)newShortcut.scrollLeft=shortcutOffset;fitShortcutLabels();const nextSmartHome=app.querySelector('[data-smart-scroll="category"]');if(nextSmartHome)nextSmartHome.scrollLeft=smartHomeOffset;for(const [key,left] of smartOffsets){const el=app.querySelector('[data-smart-scroll="'+key+'"]');if(el)el.scrollLeft=left}positionPhotoGuide();if(window.GoldyOnboardingAdapter)window.GoldyOnboardingAdapter.afterRender(currentLanguage())}
function activeSource(){return tab==='Album'?source:tab==='Cloud'?fileSource:'Local'}function current(id){return (tab==='Cloud'&&fileSource==='Cloud'?cloudFiles:dataset(activeSource())).find(x=>x.id===id)}


let backupSource=load('backupSourceV1','Local')==='Cloud'?'Cloud':'Local',backupSection='',backupAlbum='',backupImportFolder='',backupBusy=false,backupPrepared=null,restorePrepared=null;
let backupFolders=load('backupFoldersV1',[]);if(!Array.isArray(backupFolders))backupFolders=[];
const backupDefs=[['photos','我的相册','<rect x="34" y="36" width="32" height="26" rx="4"/><circle cx="43" cy="44" r="3"/><path d="M35 57 45 49 51 55 58 46 65 54"/>'],['files','我的文件','<path d="M39 34H54L62 42V65H39ZM54 34V43H62M44 50H57M44 56H57"/>'],['videos','我的视频','<rect x="32" y="38" width="26" height="24" rx="4"/><path d="M58 46 69 39V61L58 54Z"/>'],['contacts','我的通讯录','<rect x="33" y="35" width="34" height="30" rx="4"/><circle cx="50" cy="45" r="5"/><path d="M40 59Q40 51 50 51T60 59"/>'],['favorites','我的收藏','<path fill="#df414b" stroke="#c92c39" d="M50 65C43 59 28 50 34 41C39 34 47 37 50 43C54 37 62 34 67 41C74 50 57 61 50 65Z"/>'],['important','重要','<path fill="#ffbf26" stroke="#b88b28" d="M50 32 56 44 70 46 60 56 62 70 50 63 38 70 40 56 30 46 44 44Z"/>']];
const folderPlus='<path d="M50 37V63M37 50H63" stroke-width="3.5"/>';
const folderPlain='<path d="M36 51H64" />';
function folderCard(label,act,val,shape=folderPlain,raw=false){return '<button class="drive-backup-folder" data-act="'+act+'" data-val="'+esc(val)+'"><svg viewBox="0 0 100 85" aria-hidden="true"><path d="M5 16Q5 9 12 9H35L46 20H87Q95 20 95 28V70Q95 77 88 77H12Q5 77 5 70Z" style="fill:var(--drive-folder-mid)" opacity=".8"/><rect x="5" y="25" width="90" height="52" rx="6" style="fill:var(--drive-folder-light);stroke:var(--drive-folder-mid)" opacity=".8"/><g fill="none" style="stroke:var(--drive-folder-deep)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+shape+'</g></svg><span '+(raw?'data-drive-user':'')+'>'+esc(label)+'</span></button>'}
function backupRecords(){const xs=items.filter(isLive);if(backupSection==='photos')return xs.filter(media).filter(x=>!backupAlbum||backupAlbum===ALL_ALBUM||(backupAlbum==='个人收藏'?x.favorite:(x.groups||[]).includes(backupAlbum)));if(backupSection==='favorites')return xs.filter(x=>x.favorite);if(backupSection==='important')return xs.filter(x=>x.important);if(backupSection==='custom')return xs.filter(x=>x.backupFolder===backupAlbum);if(backupSection==='legacy')return xs.filter(x=>kind(x)==='files'&&(x.groups||[]).includes(backupAlbum));if(backupSection)return xs.filter(x=>kind(x)===backupSection);return items.slice()}

/* Backup UI-only preview. No provider calls, tokens, persistence or upload jobs. */

function backupPreviewRows(){
 const rows=backupDefs.map(([id,label])=>({id:'category:'+id,label:id==='important'?'重要文件':label,raw:false,icon:id==='favorites'?'heart':id==='important'?'star':'folder'}));
 for(const n of albums)if(typeof n==='string'&&!virtualAlbums.includes(n))rows.push({id:'album:'+n,label:n,raw:true,icon:'folder'});
 for(const f of backupFolders)if(f&&typeof f.id==='string'&&typeof f.name==='string')rows.push({id:'custom:'+f.id,label:f.name,raw:true,icon:'folder'});
 for(const n of load('folders',[]))if(typeof n==='string')rows.push({id:'legacy:'+n,label:n,raw:true,icon:'folder'});
 return [...new Map(rows.map(r=>[r.id,r])).values()];
}
function backupPreviewLabel(zh,en){return currentLanguage()==='en'?en:zh}
const backupPreviewIcons={
 google:'<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#0F9D58" d="M17 5h13L11 38 4 26z"/><path fill="#F4B400" d="M17 5h13l14 25H31z"/><path fill="#4285F4" d="M11 38l7-12h26l-7 12z"/></svg>',
 baidu:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 31C4 22 17 11 25 20L35 30C40 39 25 43 19 34" stroke="#168aff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M13 30L29 13C37 5 46 20 34 28" stroke="#f34b4b" stroke-width="7" fill="none" stroke-linecap="round"/></svg>',
 folder:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#D5AA48" d="M2 5h8l3 3h9v12H2z"/><rect x="2" y="9" width="20" height="11" rx="2" fill="#F2D89A"/></svg>',
 heart:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#E65060" d="M12 21S2 15 2 8c0-6 7-7 10-2 3-5 10-4 10 2 0 7-10 13-10 13z"/></svg>',
 star:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#D5AA48" d="m12 1 3.2 7.1 7.8.8-5.8 5.3 1.6 7.8-6.8-4-6.8 4 1.6-7.8L1 8.9l7.8-.8z"/></svg>'
};

/* Cloud navigation: interactive preview only; no network calls or stored transfer preferences. */
let bpSource='local',bpFolder=null,bpMulti=false,bpPicked=new Set(),bpPending=null,bpBound=new Set(),bpHold=null,bpSuppressUntil=0;
const bpChoices={local:new Map(),cloud:new Map()};
function backupPreviewChoice(id,s=bpSource){const map=bpChoices[s];if(!map.has(id))map.set(id,{google:false,baidu:false,auto:false});return map.get(id)}
function bpTargets(id){return id==='*'?backupPreviewRows():backupPreviewRows().filter(r=>r.id===id)}
function bpOn(id,k,s=bpSource){const rows=bpTargets(id);return rows.length>0&&rows.every(r=>backupPreviewChoice(r.id,s)[k])}
function bpLabel(id){const r=backupPreviewRows().find(x=>x.id===id);return id==='*'?backupPreviewLabel('全部文件','all files'):r?(r.raw?r.label:r.id==='category:important'?backupPreviewLabel('重要文件','Important files'):t(r.label)):''}
function bpProviders(id,s=bpSource){return ['google','baidu'].filter(p=>bpBound.has(p)&&bpOn(id,p,s))}
function bpBrand(id,p){const on=bpBound.has(p)&&bpOn(id,p);return '<button class="drive-bp-brand'+(on?' is-on':'')+'" data-act="backup-preview-toggle" data-val="'+esc(JSON.stringify([id,p]))+'" aria-label="'+(p==='google'?'Google Drive':'Baidu Netdisk')+'" aria-pressed="'+on+'">'+backupPreviewIcons[p]+'</button>'}

/* Per-folder color preferences are appearance only, shared by both directions. */
const bpPalette=[
 ['theme','主题色','Theme',null],['pink','粉色','Pink',['#ed98bd','#ffe5f1','#ca6194']],['blue','蓝色','Blue',['#81b6ec','#d5edff','#4b8acb']],['green','绿色','Green',['#81c5a7','#d9f8e7','#45997b']],['purple','紫色','Purple',['#b29ae6','#eee2ff','#8064bf']],['gold','金色','Gold',['#ecc16b','#fff3c7','#c39132']],['orange','橙色','Orange',['#efaa72','#ffe9d5','#d4814a']],['red','红色','Red',['#ed8b98','#ffe1e5','#cc526b']],['gray','灰色','Gray',['#a5b7cd','#e8eff8','#768ba7']]
];
let bpColors=load('folderColorsV1',{}),bpArtSeq=0;
if(!bpColors||typeof bpColors!=='object'||Array.isArray(bpColors))bpColors={};
function bpColorFor(id){return bpPalette.some(p=>p[0]===bpColors[id])?bpColors[id]:'theme'}
function bpColorable(id){return id!=='*'&&bpTargets(id).some(r=>r.icon==='folder')}
function bpArt(kind,key='theme'){
 const id='gd-pearl-'+(++bpArtSeq),gold=kind==='star',heart=kind==='heart';
 const p=bpPalette.find(x=>x[0]===key)||bpPalette[0],c=p[3]||['var(--drive-folder-mid) ','var(--drive-folder-light)','var(--drive-folder-deep)'];
 const stops=gold?['#fffbd4','#ffe58a','#ffc94d','#d89b1d']:heart?['#ffe0ea','#ff8fa8','#ff5c7a','#d9365a']:[c[1],c[0],c[0],c[2]];
 const edge=gold?'#bd8c26':heart?'#ce4265':c[2];
 const shape=gold?'M16 1.8L20.4 10.6L30.2 12L23.1 19L24.8 29L16 24.3L7.2 29L8.9 19L1.8 12L11.6 10.6Z':heart?'M16 29C10 24 1 18 1.5 10.5C2 2 12 1 16 8C20 1 30 2 30.5 10.5C31 18 22 24 16 29Z':'M2 8Q2 5 5 5H12L16 9H29Q31 9 31 12V27Q31 29 28 29H4Q1 29 1 26Z';
 const gloss=gold?'<path d="M16 4L13 11L5 12.8L16 16Z" fill="#fff" opacity=".65"/><path d="M16 16L23 26L16 22Z" fill="#ba7b19" opacity=".16"/>':heart?'<ellipse cx="9" cy="9" rx="4.5" ry="2.7" fill="#fff" opacity=".68" transform="rotate(-25 9 9)"/><path d="M6 17Q9 23 16 27" stroke="#ffcfde" fill="none" stroke-width=".7"/>':'<path d="M4 14H27" stroke="#fff" stroke-opacity=".85" stroke-width="1.4" stroke-linecap="round"/>';
 return '<svg class="drive-bp-pearl" viewBox="0 0 34 34" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0%" y1="0%" x2="40%" y2="100%">'+stops.map((s,i)=>'<stop offset="'+[0,.32,.65,1][i]+'" style="stop-color:'+s+'"/>').join('')+'</linearGradient><linearGradient id="'+id+'f" x1="0%" y1="0%" x2="20%" y2="100%"><stop stop-color="#fff"/><stop offset=".6" style="stop-color:'+stops[1]+'"/><stop offset="1" style="stop-color:'+stops[3]+'"/></linearGradient></defs><g opacity=".8"><path d="'+shape+'" fill="url(#'+id+')" style="stroke:'+edge+'" stroke-width=".65"/>'+(!gold&&!heart?'<rect x="1.5" y="12.5" width="29" height="16" rx="2.5" fill="url(#'+id+'f)"/>':'')+'</g>'+gloss+'<path d="M27 2L28.2 5.7L32 7L28.2 8.3L27 12L25.8 8.3L22 7L25.8 5.7Z" fill="#fff" style="stroke:'+stops[1]+'" stroke-width=".35"/><circle cx="5" cy="4" r="1" fill="#fff"/></svg>';
}
function bpColorDialog(id){
 if(!bpColorable(id))return;
 const tr=backupPreviewLabel;
 show(title(bpLabel(id)+' · '+tr('自定义颜色','Custom color'),true)+'<div class="drive-bp-palette">'+bpPalette.map(p=>'<button class="drive-bp-color'+(bpColorFor(id)===p[0]?' active':'')+'" data-act="backup-preview-color-save" data-val="'+esc(JSON.stringify([id,p[0]]))+'" aria-pressed="'+(bpColorFor(id)===p[0])+'">'+bpArt('folder',p[0])+'<span>'+tr(p[1],p[2])+'</span></button>').join('')+'</div>');
}
function bpColorSave(v){
 const [id,k]=JSON.parse(v);
 if(!bpColorable(id)||!bpPalette.some(p=>p[0]===k))return;
 const next={...bpColors};if(k==='theme')delete next[id];else next[id]=k;
 save('folderColorsV1',next);bpColors=next;close();render()
}

function bpTabs(){return sourceTabs(bpSource,true)}
function bpRecords(){
 if(bpFolder===null)return [];
 if(bpSource==='cloud')return Array.from({length:3},(_,i)=>({id:'demo:'+i,name:backupPreviewLabel('示例文件 ','Sample file ')+(i+1),demo:true}));
 const xs=items.filter(isLive),id=bpFolder;
 if(id==='*')return xs;
 if(id.startsWith('album:'))return xs.filter(x=>media(x)&&(x.groups||[]).includes(id.slice(6)));
 if(id.startsWith('custom:'))return xs.filter(x=>x.backupFolder===id.slice(7));
 if(id.startsWith('legacy:'))return xs.filter(x=>kind(x)==='files'&&(x.groups||[]).includes(id.slice(7)));
 const k=id.slice(9);return xs.filter(x=>k==='favorites'?x.favorite:k==='important'?x.important:k==='photos'?media(x):kind(x)===k);
}
function bpDetail(){
 const tr=backupPreviewLabel,rows=bpRecords(),n=rows.filter(r=>bpPicked.has(String(r.id))).length;
 return bpTabs()+'<div class="drive-bp-detailhead">'+btn(tr('‹ 返回','‹ Back'),'backup-preview-back')+'<b data-drive-user>'+esc(bpLabel(bpFolder))+'</b>'+btn(n&&n===rows.length?tr('取消全选','Deselect all'):tr('全选','Select all'),'backup-preview-all')+'</div><div class="drive-bp-detailbrands">'+bpBrand(bpFolder,'google')+bpBrand(bpFolder,'baidu')+'</div><p class="drive-bp-note">'+(bpSource==='cloud'?tr('云端文件为示例，尚未接入下载接口。','Sample cloud files; downloads are not connected.'):tr('点击单选，长按进入多选。仅预览，不上传文件。','Tap to select; long press for multiple. Preview only.'))+'</p><div class="drive-bp-files">'+rows.map(x=>{const picked=bpPicked.has(String(x.id));return '<button class="drive-bp-file'+(picked?' chosen':'')+'" data-act="backup-preview-file" data-val="'+esc(x.id)+'" aria-pressed="'+picked+'"><span class="drive-bp-thumb">'+(!x.demo&&media(x)?thumb(x,'Local'):backupPreviewIcons.folder)+'</span><span class="drive-bp-filelabel" data-drive-user>'+esc(x.name)+'</span><span class="drive-bp-check">'+(picked?'✓':'')+'</span></button>'}).join('')+'</div>'+(rows.length?'':'<p class="drive-bp-note">'+tr('暂无文件','No files')+'</p>')+'<button class="drive-bp-transfer" data-act="backup-preview-transfer" '+(!n?'disabled':'')+'>'+tr(bpSource==='local'?'上传':'下载',bpSource==='local'?'Upload':'Download')+(n?'（'+n+'）':'')+'</button>';
}

function backupPreviewPage(){
 const tr=backupPreviewLabel,rows=backupPreviewRows(),isLocal=bpSource==='local';
 if(bpFolder!==null)return '<section class="drive-bp">'+bpDetail()+'</section>';
 const draw=r=>{
 const on=bpOn(r.id,'auto'),label=r.id==='category:important'?tr('重要文件','Important files'):r.raw?r.label:t(r.label),canColor=bpColorable(r.id);
 const icon=bpArt(r.icon,bpColorFor(r.id)),id=esc(r.id);
 return '<div class="drive-bp-row">'+(canColor?'<button class="drive-bp-folder-art" data-act="backup-preview-color" data-val="'+id+'" aria-label="'+esc(label+' · '+tr('自定义颜色','Custom color'))+'">'+icon+'</button>':'<span class="drive-bp-folder-art">'+icon+'</span>')+'<button class="drive-bp-folderbtn" data-act="backup-preview-folder" data-val="'+id+'"><span class="drive-bp-name" '+(r.raw?'data-drive-user':'')+'>'+esc(label)+'</span></button>'+bpBrand(r.id,'google')+bpBrand(r.id,'baidu')+'<button class="drive-bp-switch'+(on?' is-on':'')+'" role="switch" aria-checked="'+on+'" aria-label="'+esc(tr(isLocal?'自动上传：':'从网盘下载：',isLocal?'Auto upload: ':'Download: ')+label)+'" data-act="backup-preview-toggle" data-val="'+esc(JSON.stringify([r.id,'auto']))+'"><span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="'+(isLocal?'M8 4L12 11H4Z':'M4 5H12L8 12Z')+'" fill="currentColor"/></svg></span></button></div>';
 };
 return '<section class="drive-bp">'+bpTabs()+'<svg class="drive-bp-head-art" viewBox="0 0 340 30" width="100%" role="img" aria-label="'+esc(tr(isLocal?'自定义上传，自动上传至网盘':'自定义下载，自动下载至手机',isLocal?'Custom upload, auto upload to drive':'Custom download, auto download to phone'))+'"><text x="3" y="15" dominant-baseline="central" font-size="14" font-weight="600" fill="currentColor">'+tr(isLocal?'自定义上传':'自定义下载',isLocal?'Custom upload':'Custom download')+'</text><text x="337" y="27" text-anchor="end" font-size="11.5" fill="#657587">'+tr(isLocal?'自动上传至网盘':'自动下载至手机',isLocal?'Auto upload to drive':'Auto download to phone')+'</text><line x1="0" x2="340" y1="29.5" y2="29.5" stroke="#BCC6D1"/></svg>'+draw({id:'*',label:tr('全部','All'),icon:'folder',raw:true})+rows.map(draw).join('')+'<p class="drive-bp-note">'+tr('交互预览 · 模拟授权与设置，不上传或下载文件。','Interactive preview · simulated authorization and settings; no file transfer.')+'</p></section>';
}
function bpNotice(zh,en){show(title(backupPreviewLabel('提示','Notice'))+'<p>'+esc(backupPreviewLabel(zh,en))+'</p>'+btn(backupPreviewLabel('确定','OK'),'close'))}
function toggleBackupPreview(v){
 const [id,k]=JSON.parse(v),rows=bpTargets(id),tr=backupPreviewLabel;if(!rows.length||!['google','baidu','auto'].includes(k))return;
 if(k!=='auto'){
  if(!bpBound.has(k)){bpPending={type:'bind',id,k,source:bpSource};show(title(tr(k==='google'?'请绑定谷歌账号':'请绑定百度账号',k==='google'?'Connect Google account':'Connect Baidu account'))+'<p>'+tr('正式授权尚未接入，本次仅模拟绑定，不访问真实账号。','Real authorization is not connected. This only simulates binding.')+'</p><div class="row">'+btn(tr('取消','Cancel'),'close')+btn(tr('模拟绑定','Simulate binding'),'backup-preview-bind','','primary')+'</div>');return}
  const next=!bpOn(id,k);for(const r of rows){const p=backupPreviewChoice(r.id);p[k]=next;p.auto=false}render();return;
 }
 if(bpOn(id,'auto')){for(const r of rows)backupPreviewChoice(r.id).auto=false;render();return}
 if(rows.some(r=>!bpProviders(r.id).length)){bpNotice('请先为所选分类绑定并选择网盘。','Connect and select a drive for each selected category first.');return}
 bpPending={type:'auto',id,source:bpSource};
 const name=id==='*'?tr('全部文件','all files'):tr('「','“')+bpLabel(id)+tr('」文件夹','” folder');
 const msg=bpSource==='local'?tr('您确定要将','Upload ')+name+tr('自动上传至所选网盘吗？',' automatically to the selected drives?'):tr('您确定要将','Download ')+name+tr('从网盘下载到手机吗？',' from the drive to your phone?');
 show(title(tr(bpSource==='local'?'确认上传':'确认下载',bpSource==='local'?'Confirm upload':'Confirm download'))+'<p data-drive-user>'+esc(msg)+'</p><div class="row">'+btn(tr('取消','Cancel'),'close')+btn(tr('确认','Confirm'),'backup-preview-confirm','','primary')+'</div>');
}
function bpConfirmBind(){
 const p=bpPending;if(!p||p.type!=='bind'||p.source!==bpSource||!bpTargets(p.id).length)return;
 const first=bpBound.size===0;bpBound.add(p.k);
 if(first){for(const s of ['local','cloud'])for(const r of backupPreviewRows())backupPreviewChoice(r.id,s)[p.k]=true}
 else for(const r of bpTargets(p.id)){const x=backupPreviewChoice(r.id);x[p.k]=true;x.auto=false}
 bpPending=null;close();render()
}
function bpConfirmAuto(){
 const p=bpPending;if(!p||p.type!=='auto'||p.source!==bpSource)return;
 const rows=bpTargets(p.id);if(!rows.length||rows.some(r=>!bpProviders(r.id).length)){bpPending=null;close();return}
 for(const r of rows)backupPreviewChoice(r.id).auto=true;
 bpPending=null;close();render()
}
function bpResetDetail(){bpFolder=null;bpPicked.clear();bpMulti=false;bpPending=null}
function bpSelectFile(id){if(Date.now()<bpSuppressUntil)return;if(!bpRecords().some(x=>String(x.id)===id))return;if(bpMulti){if(bpPicked.has(id))bpPicked.delete(id);else bpPicked.add(id)}else{const same=bpPicked.has(id);bpPicked.clear();if(!same)bpPicked.add(id)}render()}
function bpTransfer(){const n=bpRecords().filter(r=>bpPicked.has(String(r.id))).length;if(!n)return;const p=bpProviders(bpFolder);if(!p.length){bpNotice('请先选择网盘并完成模拟绑定。','Select a drive and complete simulated binding.');return}bpNotice('已选择 '+n+' 项，本次仅演示，不传输文件。','Selected '+n+' files. Preview only; no transfer.')}
document.addEventListener('pointerdown',e=>{const el=e.target.closest?.('[data-act="backup-preview-file"]');if(!el)return;clearTimeout(bpHold);const id=el.dataset.val;bpHold=setTimeout(()=>{if(tab!=='Local'||!bpRecords().some(x=>String(x.id)===id))return;bpMulti=true;bpPicked.add(id);bpSuppressUntil=Date.now()+700;render()},500)});
for(const ev of ['pointerup','pointercancel','pointermove'])document.addEventListener(ev,e=>{if(ev==='pointermove'&&Math.abs(e.movementX||0)+Math.abs(e.movementY||0)<8)return;clearTimeout(bpHold)});
document.addEventListener('contextmenu',e=>{const color=e.target.closest?.('[data-act="backup-preview-color"]');if(color){e.preventDefault();bpColorDialog(color.dataset.val);return}if(e.target.closest?.('[data-act="backup-preview-file"]'))e.preventDefault()});
modal.addEventListener('close',()=>{if(!modal.open)bpPending=null});

function backupPage(){const tabs=photoSources(true);if(backupSource==='Cloud')return tabs+'<div class="card"><h2>个人云盘备份</h2><p>通过系统分享保存备份到个人云盘，或从文件选择器选取云盘备份。分类自动备份暂未接通；手动文件上传请使用云端文件页。</p>'+btn('绑定网盘','connect')+'</div>';
 if(!backupSection)return tabs+'<div class="drive-backup-grid">'+backupDefs.map(([id,label,shape])=>folderCard(label,'backup-open',id,shape)).join('')+backupFolders.filter(x=>!x.parent).map(x=>folderCard(x.name,'backup-folder',x.id,folderPlain,true)).join('')+folderCard('新建文件夹','backup-new','',folderPlus)+'</div>';
 const name=backupSection==='custom'?backupFolders.find(f=>f.id===backupAlbum)?.name:backupSection==='legacy'?backupAlbum:backupDefs.find(x=>x[0]===backupSection)?.[1];
 const top=tabs+'<div class="row between drive-backup-heading">'+btn('‹ 返回','backup-back')+'<h2>'+((backupSection==='custom'||backupSection==='legacy')?userText(name||''):esc(name||''))+'</h2><span></span></div>';
 if(backupSection==='photos'&&!backupAlbum)return top+'<div class="drive-backup-grid">'+sortedAlbumNames().map(n=>folderCard(n,'backup-album',n,backupDefs[0][2],!virtualAlbums.includes(n))).join('')+'</div>';
 const rows=backupRecords();let tools='';
 if(['files','videos','contacts','photos','custom','legacy'].includes(backupSection))tools+=btn('导入','backup-import');
 if(backupSection==='contacts')tools+=btn('新建联系人','newcontact')+'<p class="muted">导入苹果通讯录导出的 VCF 文件。</p>';
 if(backupSection==='custom')tools+=btn('新建文件夹','backup-new',backupAlbum);
 const sub=backupSection==='files'?load('folders',[]).map(n=>folderCard(n,'backup-legacy',n,folderPlain,true)).join(''):backupSection==='custom'?backupFolders.filter(f=>f.parent===backupAlbum).map(f=>folderCard(f.name,'backup-folder',f.id,folderPlain,true)).join(''):'';
 return top+(backupSection==='photos'?'<h2>'+userText(backupAlbum)+'</h2>':'')+'<div class="row">'+tools+'</div>'+(sub?'<div class="drive-backup-grid">'+sub+'</div>':'')+'<div class="card">'+(rows.length?rows.map(x=>'<div class="listitem drive-backup-item"><span class="drive-backup-preview">'+(media(x)?thumb(x,'Local'):emptyCoverIcon)+'</span><div class="grow"><b>'+userText(x.name)+'</b><br><small>'+fmt(x.size)+'</small></div>'+btn('查看','openitem',x.id)+btn('★','backup-important',x.id,x.important?'active':'')+'</div>').join(''):empty('暂无数据'))+'</div>'
}
function shareFiles(files,onUnsupported){if(!files.length)return toast('请先选择照片');if(typeof navigator.share!=='function'||!navigator.canShare?.({files})){if(onUnsupported)onUnsupported();else toast('此设备不支持文件分享，请使用下载');return}try{navigator.share({files}).catch(e=>{if(e.name!=='AbortError')fail(e)})}catch(e){fail(e)}}
function shareRecords(records){const files=records.filter(x=>x.blob instanceof Blob).map(x=>new File([x.blob],x.name,{type:x.type||x.blob.type,lastModified:x.date||Date.now()}));if(!files.length)return toast('请先选择照片');shareFiles(files,()=>{if(files.length===1)download(files[0],files[0].name);else show(title('分享')+'<p>此设备不支持批量分享，请逐个下载或使用备份。</p>'+btn('备份所选','backup-selected',JSON.stringify(records.map(x=>x.id)))+records.map(x=>btn(userText(x.name),'backup-download-one',x.id)).join(' '))})}
function clearTemporaryBackup(){const had=!!backupPrepared;backupPrepared=null;close();toast(had?backupPreviewLabel('已清除当前临时备份包','Temporary backup released'):backupPreviewLabel('当前页面没有临时备份包','No temporary backup on this page'))}
function requestBackup(destination){if(destination==='Cloud'){show(title(backupPreviewLabel('云端备份','Cloud backup'))+'<p>'+backupPreviewLabel(connected()?'分类云备份尚未开放。未生成任何备份包。':'请先绑定网盘并取得上传权限。未生成任何备份包。','Automatic cloud backup is not enabled. No backup was generated.')+'</p>'+btn(backupPreviewLabel('备份设置（预览）','Backup settings (preview)'),'backup-preview-open'));return}if(backupSource==='Cloud'||!backupSection){show(title(backupPreviewLabel('选择备份范围','Choose backup scope'))+'<p>'+backupPreviewLabel('请先进入需要备份的文件夹或相册。默认不备份全部。','Open the folder or album to back up. All files are not selected by default.')+'</p>'+btn(backupPreviewLabel('选择分类','Choose category'),'backup-select-scope')+btn(backupPreviewLabel('备份全部（手动确认）','Back up all (confirm)'),'backup-confirm-all'));return}return prepareBackup('Local')}
function backupProgress(label,n){show('<h2>'+label+'</h2><p data-drive-user>'+esc(n)+'</p>')}
async function prepareBackup(destination,override=null){if(backupBusy)return;backupBusy=true;backupPrepared=null;try{const rows=override||(backupSource==='Cloud'?items.slice():backupRecords());if(!rows.length&&!albums.length&&!backupFolders.length)throw Error('暂无数据');backupProgress('正在生成备份','0');const blob=await makeBackup(rows,{albums,folders:backupFolders,legacyFolders:load('folders',[])},(i,n)=>backupProgress('正在生成备份',i+' / '+n));const name='Goldy-Drive-'+new Date().toISOString().replace(/[:.]/g,'-')+'.zip';backupPrepared=new File([blob],name,{type:'application/zip'});show(title('备份文件已生成')+'<p data-drive-user>'+esc(name)+' · '+fmt(blob.size)+'</p><p>'+(destination==='Cloud'?'请选择系统分享菜单中的个人云盘。是否真正保存成功，以目标云盘为准。':'可下载或通过系统分享保存到本地文件。')+'</p>'+btn('保存 / 分享文件','backup-send')+btn('下载备份','backup-download')+btn(backupPreviewLabel('删除临时备份包','Delete temporary backup'),'backup-clear-temp','','danger')+'<p class="muted">'+backupPreviewLabel('仅临时保存在当前页面；关闭或删除即可释放引用，原始文件不受影响。已下载或分享出去的副本需在目标位置删除。','Temporary page memory only. Close or delete to release it; originals are unaffected. Delete exported copies at their destination.')+'</p>')}catch(e){close();throw e}finally{backupBusy=false}}
function pickRestore(){const input=document.createElement('input');input.type='file';input.accept='.zip,application/zip';input.onchange=()=>{const file=input.files[0];if(file)run(async()=>{backupBusy=true;restorePrepared=null;try{backupProgress('正在核对备份','0');restorePrepared=await readBackup(file,n=>backupProgress('正在核对备份',String(n)));show(title('恢复备份')+'<p>仅添加不存在的文件，保留已有文件及原记录，不覆盖。</p><p data-drive-user>'+restorePrepared.records.length+' 项</p>'+btn('确认恢复','backup-apply','','primary'))}catch(e){close();throw e}finally{backupBusy=false}})};input.click()}
async function applyBackup(){if(backupBusy||!restorePrepared)return;backupBusy=true;try{const {meta,records}=restorePrepared;const existing=new Set((await tx('readonly',s=>s.getAllKeys())).map(String)),fresh=records.filter(x=>!existing.has(x.id));await tx('readwrite',s=>{for(const x of fresh)s.add(x)});
 const next=[...new Set([...albums,...(Array.isArray(meta.albums)?meta.albums.filter(n=>typeof n==='string'&&n&&!virtualAlbums.includes(n)):[])])];save('albums',next);albums=next;
 const known=new Set(backupFolders.map(x=>x.id));for(const x of Array.isArray(meta.folders)?meta.folders:[]){if(x&&typeof x.id==='string'&&typeof x.name==='string'&&!known.has(x.id)){backupFolders.push({id:x.id,name:x.name,parent:typeof x.parent==='string'?x.parent:''});known.add(x.id)}}save('backupFoldersV1',backupFolders);
 save('folders',[...new Set([...load('folders',[]),...(Array.isArray(meta.legacyFolders)?meta.legacyFolders.filter(n=>typeof n==='string'):[])])]);restorePrepared=null;close();await refresh();toast('已恢复 '+fresh.length+' 项；已有 '+(records.length-fresh.length)+' 项未覆盖')
 }finally{backupBusy=false}}
async function backupAct(a,v){if(backupBusy)return;switch(a){
 case 'backup-preview-open':close();tab='Local';save('tab',tab);render();break;
 case 'backup-preview-close':close();break;
 case 'backup-preview-toggle':toggleBackupPreview(v);break;
 case 'backup-preview-color':bpColorDialog(v);break;
 case 'backup-preview-color-save':bpColorSave(v);break;
 case 'backup-preview-source':if(['local','cloud'].includes(v)){bpSource=v;bpResetDetail();render()}break;
 case 'backup-preview-folder':if(bpTargets(v).length){bpFolder=v;bpPicked.clear();bpMulti=false;render()}break;
 case 'backup-preview-back':bpResetDetail();render();break;
 case 'backup-preview-all':{const rows=bpRecords();bpMulti=true;bpPicked=rows.length&&rows.every(x=>bpPicked.has(String(x.id)))?new Set():new Set(rows.map(x=>String(x.id)));render();break}
 case 'backup-preview-file':bpSelectFile(v);break;
 case 'backup-preview-transfer':bpTransfer();break;
 case 'backup-preview-bind':bpConfirmBind();break;
 case 'backup-preview-confirm':bpConfirmAuto();break;
 case 'backup-source':group='';backupSource=v==='Cloud'?'Cloud':'Local';save('backupSourceV1',backupSource);backupSection=backupAlbum='';render();break;
 case 'backup-open':group='';backupSection=v;backupAlbum='';render();break;
 case 'backup-album':backupAlbum=v;render();break;
 case 'backup-folder':group='';backupSection='custom';backupAlbum=v;render();break;
 case 'backup-legacy':backupSection='legacy';backupAlbum=v;render();break;
 case 'backup-back':group='';if(backupSection==='photos'&&backupAlbum)backupAlbum='';else if(backupSection==='custom'&&backupFolders.find(f=>f.id===backupAlbum)?.parent)backupAlbum=backupFolders.find(f=>f.id===backupAlbum).parent;else if(backupSection==='legacy'){backupSection='files';backupAlbum=''}else backupSection=backupAlbum='';render();break;
 case 'backup-new':show(title('新建文件夹')+'<input id="backupFolderName" maxlength="80" placeholder="名称">'+btn('确认','backup-new-save',v,'primary'));break;
 case 'backup-new-save':{const name=$('#backupFolderName').value.trim();if(!name||backupFolders.some(f=>f.parent===v&&f.name===name))throw Error('请输入未使用的文件夹名称');const next=[...backupFolders,{id:crypto.randomUUID(),name,parent:v}];save('backupFoldersV1',next);backupFolders=next;close();render();break}
 case 'backup-import':group='';if(backupSection==='photos'){chooseImport('media');break}if(backupSection==='legacy')group=backupAlbum;openImportPicker(backupSection==='videos'?'videos':backupSection==='contacts'?'contacts':'files',backupSection==='custom'?backupAlbum:'');break;
 case 'backup-important':{await tx('readwrite',s=>{const r=s.get(v);r.onsuccess=()=>{const x=r.result;if(x&&!x.deleted)s.put({...x,important:!x.important})}});await readChangedRecords([v]);close();render();break}
 case 'backup-assign':if(!backupFolders.length)return toast('请先新建文件夹');show(title('存入文件夹')+backupFolders.map(f=>btn(userText(f.name),'backup-assign-save',JSON.stringify([v,f.id]))).join(' '));break;
 case 'backup-assign-save':{const [id,folder]=JSON.parse(v);if(!backupFolders.some(f=>f.id===folder))return;await tx('readwrite',s=>{const r=s.get(id);r.onsuccess=()=>{const x=r.result;if(x&&!x.deleted)s.put({...x,backupFolder:folder})}});await readChangedRecords([id]);close();render();break}
 case 'backup-share-one':shareRecords(items.filter(x=>x.id===v&&!x.deleted));break;
 case 'backup-download-one':{const x=items.find(x=>x.id===v&&!x.deleted);if(x)download(x.blob,x.name);break}
 case 'backup-create':await requestBackup(v);break;
 case 'backup-clear-temp':clearTemporaryBackup();break;
 case 'backup-select-scope':backupSource='Local';save('backupSourceV1','Local');backupSection=backupAlbum='';close();render();break;
 case 'backup-confirm-all':if(confirm(backupPreviewLabel('确认备份全部本地数据？','Confirm backup of all local data?')))await prepareBackup('Local',items.slice());break;case 'backup-one':await prepareBackup('Local',items.filter(x=>x.id===v&&!x.deleted));break;case 'backup-selected':{const ids=new Set(JSON.parse(v));await prepareBackup('Local',items.filter(x=>ids.has(x.id)&&!x.deleted));break}
 case 'backup-send':if(backupPrepared)shareFiles([backupPrepared],()=>download(backupPrepared,backupPrepared.name));break;
 case 'backup-download':if(backupPrepared)download(backupPrepared,backupPrepared.name);break;
 case 'backup-restore':pickRestore();break;
 case 'backup-apply':await applyBackup();break;
}}

let importBusy=false,trashDecision=null;
const importHistoryKey='photoImportHistoryV1';
function importHistory(){const x=load(importHistoryKey,{});return {entries:Array.isArray(x?.entries)?x.entries:[],latest:x?.latest||null}}
function historyDate(n){return Number.isFinite(n)&&n>0?new Date(n).toLocaleString(currentLanguage()==='en'?'en-AU':'zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'—'}
function stat(label,n){return '<span>'+label+'：<b data-drive-user>'+Number(n||0)+'</b></span>'}
function historyStats(x){return '<div class="drive-import-stats">'+stat('选择',x.selected)+stat('新增',x.added)+stat('重复跳过',x.duplicates)+stat('回收站未导入',x.trashSkipped)+stat('失败',x.errors)+'</div>'}
function historyGrid(rows){
 const cells=rows.map(row=>{const x=items.find(y=>y.id===row.id);return '<span class="drive-import-cell">'+(x&&kind(x)==='photos'&&x.blob?.size?thumb(x,'Local',false,true):emptyCoverIcon)+'</span>'});
 while(cells.length<9)cells.push('<span class="drive-import-cell drive-import-cell-empty"></span>');
 return '<div class="drive-import-nine" aria-label="末尾九张照片">'+cells.join('')+'</div>';
}
function showImportHistory(){
 const history=importHistory(),latest=history.latest,entry=history.entries[0];
 if(!entry){show(title('导入历史')+'<p>暂无导入历史</p>');return}
 const rows=latest?.rows||[],end=rows[rows.length-1],reference=!!end&&!['exif-original','exif-digitized'].includes(end.source);
 const recent='<div class="drive-import-recent">'+historyGrid(rows)+'<div class="drive-import-info"><strong>最近一次导入</strong><span data-drive-user>'+esc(historyDate(entry.time))+'</span>'+historyStats(entry)+(end?'<div><span>'+(reference?'末尾参考日期':'末尾照片日期')+'：</span><span data-drive-user>'+esc(historyDate(end.date))+'</span></div>':'')+'</div></div>';
 const earlier=history.entries.slice(1).map(x=>'<div class="drive-import-past"><span data-drive-user>'+esc(historyDate(x.time))+'</span>'+historyStats(x)+'</div>').join('');
 show(title('导入历史')+recent+(earlier?'<h3>历史导入记录</h3>'+earlier:'')+'<p class="muted">末尾缩略图仅为选图进度参考，不代表此前所有照片均已导入。</p>');
}
function finishTrashDecision(yes){if(!trashDecision)return;const decide=trashDecision;trashDecision=null;decide(yes===true)}
modal.addEventListener('cancel',e=>{if(!importBusy)return;e.preventDefault();if(trashDecision)finishTrashDecision(false)});
modal.addEventListener('close',()=>{if(!modal.open&&trashDecision)finishTrashDecision(false)});
function confirmTrashImports(pending){
 const list=pending.map(p=>'<div class="drive-import-trash-item"><span class="drive-import-trash-preview">'+(kind(p.match)==='photos'?thumb(p.match,'Local',false,true):emptyCoverIcon)+'</span><span data-drive-user>'+esc(p.file.name)+'</span></div>').join('');
 return new Promise(resolve=>{trashDecision=resolve;show(title('回收站照片导入确认')+'<p>以下照片目前已在回收站，请问是否继续导入？</p><div class="drive-import-trash-list">'+list+'</div><div class="drive-import-actions">'+btn('否，不导入','import-trash-no')+btn('是，继续导入','import-trash-yes','','primary')+'</div>')});
}
let pickAlbumTarget=null;
function openImportPicker(k,folder='',albumTarget=null){cloudPick=null;backupImportFolder=folder;pickContext=k;pickAlbumTarget=albumTarget;picker.accept=k==='media'||k==='photos'?'image/*,video/*':k==='videos'?'video/*':k==='audio'?'audio/*':k==='contacts'?'.vcf,.vcard,text/vcard':k==='notes'?'.txt,.md,text/plain':'';close();picker.click()}
function chooseImport(k){if(!importBusy)openImportPicker(k)}
function pasteTarget(){return customAlbum()?group:''}
async function pastePhotos(){
 if(activeSource()==='Cloud'){if(!connected())return restoreDriveOnGesture();const parent=albumCloudParent(),ctx=cloudContext();let files=[];try{if(navigator.clipboard?.read)for(const entry of await navigator.clipboard.read()){const type=entry.types.find(t=>t.startsWith('image/'));if(type)files.push(new File([await entry.getType(type)],'photo-'+crypto.randomUUID()+'.'+type.split('/')[1].split('+')[0],{type}))}}catch{};if(files.length)return uploadCloudFiles(files,{ctx,parent});return pickCloudPhotos()}
 if(!localGallery()||importBusy)return;
 const target=pasteTarget();
 let files=[];
 try{
  if(navigator.clipboard?.read){
   for(const entry of await navigator.clipboard.read()){
    const type=entry.types.find(type=>type.startsWith('image/'));
    if(type)files.push(new File([await entry.getType(type)],'粘贴照片-'+crypto.randomUUID()+'.'+(type.split('/')[1].split('+')[0]),{type}));
   }
  }
 }catch{}
 if(!localGallery()||importBusy)return;
 if(files.length){await importFiles(files,'media','',target);return}
 show(title(at('粘贴照片','Paste photos'))+'<p>'+at('复制照片后，长按输入框选择「粘贴」，或按 ⌘V / Ctrl+V。','Copy a photo, then use Paste or press ⌘V / Ctrl+V here.')+'</p><textarea id="drivePasteTarget" rows="2" aria-label="'+at('在此粘贴照片','Paste a photo here')+'"></textarea>');
 $('#drivePasteTarget').focus();
}
document.addEventListener('paste',e=>{
 if(!localGallery()||importBusy||e.defaultPrevented)return;
 const pasteField=e.target.id==='drivePasteTarget';
 if(!pasteField&&(modal.open||e.target.closest?.('input,textarea,[contenteditable]')))return;
 const data=e.clipboardData;
 const files=[...(data?.items||[])].filter(item=>item.kind==='file'&&item.type.startsWith('image/')).map(item=>item.getAsFile()).filter(Boolean);
 if(!files.length)files.push(...[...(data?.files||[])].filter(file=>file.type.startsWith('image/')));
 if(!files.length){if(pasteField){e.preventDefault();toast(at('剪贴板中没有照片','No photo in the clipboard'))}return}
 e.preventDefault();run(()=>importFiles(files,'media','',pasteTarget()));
});

async function importFiles(files,forced,folder='',albumTarget=null){
 if(importBusy||!files.length)return;
 // Preserve the old non-media import behavior; only the persistent media path is deduplicated.
 if(['contacts','notes','files','audio'].includes(forced)){let ok=0,errors=0;for(const f of files){try{const x={id:crypto.randomUUID(),name:f.name,type:f.type||'application/octet-stream',size:f.size,date:f.lastModified||Date.now(),blob:f,groups:group&&!['全部照片','个人收藏'].includes(group)?[group]:[],favorite:false};x.kind=['contacts','notes','files'].includes(forced)?forced:kind(x);if(folder)x.backupFolder=folder;if(forced==='audio'&&x.kind!=='audio'){errors++;continue}await put(x);ok++}catch{errors++}}await refresh();toast('已导入 '+ok+' 项'+(errors?'，失败或不支持 '+errors+' 项':''));return}
 const quality=await chooseBatchQuality(files);if(quality===null||importBusy)return;
 importBusy=true;const batch={time:Date.now(),selected:files.length,added:0,duplicates:0,trashSkipped:0,errors:0},ascending=dateAscending,chosenGroup=albumTarget!==null?(albums.includes(albumTarget)?[albumTarget]:[]):(tab==='Local'&&backupSection==='photos'&&albums.includes(backupAlbum))?[backupAlbum]:group&&albums.includes(group)?[group]:[],cache=new WeakMap(),rows=[],pending=[];
 const updateProgress=(n)=>{show('<h2>'+at(forced==='file-page'?'正在导入文件':'正在导入照片',forced==='file-page'?'Importing files':'Importing photos')+'</h2><p data-drive-user>'+n+' / '+files.length+'</p><progress max="'+files.length+'" value="'+n+'"></progress>')};
 const addRow=(x,order)=>{if(kind(x)==='photos')rows.push({id:x.id,date:photoSortTime(x),source:x.photoDateSource||'legacy-reference',order})};
 const index=new Map(),indexAdd=x=>{if(!media(x)||!x.blob)return;const size=x.blob.size;if(!index.has(size))index.set(size,[]);index.get(size).push(x)};
 let addedPhoto=false;
 const saveNew=async x=>{await put(x);items.push(x);indexAdd(x);batch.added++;addedPhoto ||= kind(x)==='photos'};
 try{
  updateProgress(0);items=await tx('readonly',store=>store.getAll());for(const x of items)indexAdd(x);
  for(let i=0;i<files.length;i++){
   const original=files[i];try{
    const f=await optimizePhoto(original,quality);
    const x={id:crypto.randomUUID(),name:f.name,type:f.type||'application/octet-stream',size:f.size,date:f.lastModified||Date.now(),blob:f,groups:[...chosenGroup],favorite:false,importedAt:Date.now()};x.kind=kind(x);if(forced==='file-page'&&folder.startsWith('custom:'))x.backupFolder=folder.slice(7);if(forced==='file-page'&&folder.startsWith('legacy:')&&!media(x))x.groups=[folder.slice(7)];
    if((['media','photos'].includes(forced)&&!media(x))||(forced==='videos'&&x.kind!=='videos')){batch.errors++;continue}
    if(!media(x)){await put(x);items.push(x);batch.added++;continue}
    if(x.kind==='photos'){const meta=await readPhotoDate(original);Object.assign(x,meta||{photoDateSource:'file-reference'},{photoDateChecked:1})}
    const originalMatch=f!==original?await findImportMatch(original,index.get(original.size)||[],cache):null;const match=originalMatch?.kind==='active'?originalMatch:await findImportMatch(f,index.get(f.size)||[],cache);
    if(match.kind==='active'){batch.duplicates++;addRow(match.record,i)}
    else if(match.kind==='trash'){pending.push({file:f,x,match:match.record,order:i})}
    else{await saveNew(x);addRow(x,i)}
   }catch{batch.errors++}finally{updateProgress(i+1)}
  }
  if(pending.length){
   const yes=await confirmTrashImports(pending);updateProgress(files.length);
   for(const p of pending){try{
    if(!yes){batch.trashSkipped++;addRow(p.match,p.order);continue}
    const match=await findImportMatch(p.file,index.get(p.file.size)||[],cache);
    if(match.kind==='active'){batch.duplicates++;addRow(match.record,p.order);continue}
    // Explicit consent creates a new local copy; never restore or edit the trash record.
    await saveNew(p.x);addRow(p.x,p.order);
   }catch{batch.errors++}}
  }
  batch.time=Date.now();
  const old=importHistory();try{save(importHistoryKey,{entries:[batch,...old.entries],latest:{rows:checkpoint(rows,ascending)}})}catch{toast('导入历史无法保存，请检查本机空间')}
  if(addedPhoto&&!load('photoGuideDoneV1',false))photoGuidePending=true;
  render();
  show(title(forced==='file-page'?at('文件导入完成','Files imported'):'照片导入完成')+historyStats(batch)+'<div class="drive-import-actions">'+btn('导入历史','import-history')+btn('完成','close','','primary')+'</div>');
 }catch(e){render();close();fail(e)}finally{importBusy=false;trashDecision=null;setTimeout(runAutoSort,500)}
}

picker.addEventListener('change',()=>{const f=[...picker.files],folder=backupImportFolder,target=pickAlbumTarget,context=pickContext,pick=cloudPick;cloudPick=null;backupImportFolder='';pickAlbumTarget=null;picker.value='';run(()=>pick?uploadCloudFiles(f,pick):importFiles(f,context,folder,target))});
let photoGuidePending=false,photoGuideStep=0,photoGuideTarget=null,photoGuideFocus=null;
const photoGuideLessons=[
 ['.drive-shortcut-new','新建相册','New album','点击新建相册，创建一个存放照片的相册。','Create an album to organize your photos.'],
 ['.album-photo-content [data-drag-id]','拖动照片','Move photos','长按照片并拖到上方的目标相册，松手后照片会归入该相册。','Press and hold a photo, then drop it on an album above.'],
 ['.drive-detail-share','分享','Share','将照片拖到分享按钮，打开分享操作。','Drop a photo on Share to open sharing.'],
 ['.drive-detail-add','添加照片','Add photos','点击添加照片，打开系统照片选择器。','Tap Add photos to open the system picker.'],
 ['.drive-detail-remove','移除','Remove','在自建相册中，将照片拖到移除按钮，即可从当前相册移除。','In a custom album, drop a photo on Remove to take it out of that album.'],
 ['.drive-detail-trash','回收站','Trash','将照片拖到回收站，之后可以从回收站恢复。','Drop a photo on Trash. You can restore it later from Trash.']
];
const photoGuide=Object.assign(document.createElement('aside'),{id:'drive-photo-guide',hidden:true});
photoGuide.setAttribute('role','dialog');
photoGuide.setAttribute('aria-label',at('首次照片操作指引','First photo guide'));
document.body.append(photoGuide);
function positionPhotoGuide(){
 if(photoGuide.hidden)return;
 photoGuideTarget?.classList.remove('drive-guide-target');
 photoGuideTarget=app.querySelector(photoGuideLessons[photoGuideStep][0]);
 photoGuideTarget?.classList.add('drive-guide-target');
 const rect=photoGuideTarget?.getBoundingClientRect();
 const width=photoGuide.offsetWidth,height=photoGuide.offsetHeight;
 const above=rect&&rect.top>height+22&&rect.top<innerHeight;
 const center=rect?rect.left+rect.width/2:innerWidth/2;
 const left=Math.max(12,Math.min(center-width/2,innerWidth-width-12));
 const top=rect?(above?rect.top-height-12:rect.bottom+12):(innerHeight-height)/2;
 photoGuide.style.left=left+'px';
 photoGuide.style.top=Math.max(12,Math.min(top,innerHeight-height-12))+'px';
 photoGuide.style.setProperty('--guide-arrow',Math.max(14,Math.min(center-left,width-14))+'px');
 photoGuide.dataset.arrow=rect?(above?'down':'up'):'none';
}
function renderPhotoGuide(){
 const [,zh,en,bodyZh,bodyEn]=photoGuideLessons[photoGuideStep];
 photoGuide.innerHTML='<strong>'+at(zh,en)+'</strong><p>'+at(bodyZh,bodyEn)+'</p><div class="drive-guide-buttons">'+
 btn(at('跳过','Skip'),'photo-guide','finish')+
 btn(at('上一步','Back'),'photo-guide','back',photoGuideStep===0?'drive-guide-first':'')+
 btn(photoGuideStep===photoGuideLessons.length-1?at('完成','Done'):at('下一步','Next'),'photo-guide','next','primary')+'</div>';
 positionPhotoGuide();
 photoGuide.querySelector('[data-val="next"]').focus({preventScroll:true});
}
function maybeStartPhotoGuide(){
 if(!photoGuidePending||!localGallery()||autoSortPage||detailId||modal.open||importBusy)return;
 if(load('photoGuideDoneV1',false)){photoGuidePending=false;return}
 if(!app.querySelector('.album-photo-content [data-drag-id]')){view='按时间';query='';render()}
 photoGuidePending=false;photoGuideStep=0;photoGuideFocus=document.activeElement;
 photoGuide.hidden=false;renderPhotoGuide();
}
function photoGuideAct(action){
 if(photoGuide.hidden)return;
 if(action==='finish'||action==='next'&&photoGuideStep===photoGuideLessons.length-1){
  photoGuide.hidden=true;photoGuideTarget?.classList.remove('drive-guide-target');photoGuideTarget=null;
  try{save('photoGuideDoneV1',true)}catch{}
  if(photoGuideFocus?.isConnected)photoGuideFocus.focus({preventScroll:true});
  return;
 }
 photoGuideStep=Math.max(0,photoGuideStep+(action==='back'?-1:1));
 renderPhotoGuide();
}
modal.addEventListener('close',()=>requestAnimationFrame(maybeStartPhotoGuide));
window.addEventListener('scroll',positionPhotoGuide,{passive:true});
window.addEventListener('resize',positionPhotoGuide);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!photoGuide.hidden&&!modal.open){e.preventDefault();photoGuideAct('finish')}
});

function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
async function showItem(x,s){if(!x)return;const body=kind(x)==='photos'||kind(x)==='videos'?thumb(x,s,true):`<p>${fmt(x.size)}</p>`;show(title(x.name,true)+`<div style="text-align:center">${body}</div><div class="row">${btn('下载 / 导出','download',x.id)+(s==='Local'?btn('分享','backup-share-one',x.id)+btn('备份','backup-one',x.id)+btn(x.important?'取消重要':'标记重要','backup-important',x.id)+btn('存入文件夹','backup-assign',x.id):'')}${btn(favorite(x,s)?'取消收藏':'收藏','favorite',x.id)}${s==='Local'?btn('归类','assignone',x.id)+btn('移至回收站','trash',x.id,'danger'):btn('存入文件夹','assignone',x.id)+btn('移至回收站','trash',x.id,'danger')}</div>`);if(s==='Cloud'&&media(x)){try{const blob=await cloudBlob(x.id);if(modal.open&&modal.querySelector('h2')?.textContent===x.name){const el=document.createElement(kind(x)==='photos'?'img':'video');const url=URL.createObjectURL(blob);el.src=url;if(el.tagName==='VIDEO')el.controls=true;modal.querySelector('div[style]').replaceChildren(el);modal.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})}}catch(e){fail(e)}}}
function newName(label,action,value=''){show(title(label)+'<div class="drive-name-inline"><input id="newName" type="text" name="drive-custom-label" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="相册名称" maxlength="'+(action==='savealbum'||action==='savealbumrename'?16:80)+'" placeholder="名称" value="'+esc(value)+'">'+btn('确认 ✓',action,value,'primary')+'</div>');const input=$('#newName');input?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run(()=>act(action,value))}})}
async function renameAlbum(oldName,next){
 if(!albums.includes(oldName)||group!==oldName||importBusy||backupBusy||autoSortBusy||smartBusy)throw Error('请稍后重试');
 if(oldName===next){close();return}
 if(!albumNameValid(next))throw Error('相册名称最多4个汉字或等宽英文');
 if(albums.includes(next)||virtualAlbums.includes(next))throw Error('请输入未使用的相册名称');
 const names=albums.map(n=>n===oldName?next:n),rename=n=>n===oldName?next:n,renamedRecent=albumRecent.map(rename),newCover=Object.assign(Object.create(null),coverRecent);
 if(Object.prototype.hasOwnProperty.call(newCover,oldName)){newCover[next]=newCover[oldName];delete newCover[oldName]}
 const undo=load('sortUndoV2',[]),newUndo=Array.isArray(undo)?undo.map(e=>e.field==='groups'?{...e,before:Array.isArray(e.before)?e.before.map(rename):e.before,after:Array.isArray(e.after)?e.after.map(rename):e.after}:e):undo;
 const colors={...bpColors},oldKey='album:'+oldName,newKey='album:'+next;if(Object.prototype.hasOwnProperty.call(colors,oldKey)){colors[newKey]=colors[oldKey];delete colors[oldKey]}
 const changes=[['albums',names],['albumRecentV1',renamedRecent],['albumCoverRecentV1',newCover],['sortUndoV2',newUndo],['folderColorsV1',colors]],previous=changes.map(([k])=>[k,localStorage.getItem('goldy.album.'+k)]);
 const restore=()=>{for(const [k,v] of previous){if(v===null)localStorage.removeItem('goldy.album.'+k);else localStorage.setItem('goldy.album.'+k,v)}};
 const confirmButton=modal.querySelector('[data-act="savealbumrename"]');if(confirmButton?.disabled)return;if(confirmButton)confirmButton.disabled=true;
 try{for(const [k,v] of changes)save(k,v);await tx('readwrite',store=>{const r=store.openCursor();r.onsuccess=()=>{const cursor=r.result;if(!cursor)return;const record=cursor.value;if(media(record)&&(record.groups||[]).includes(oldName))cursor.update({...record,groups:record.groups.map(rename)});cursor.continue()}})}catch(e){restore();if(confirmButton)confirmButton.disabled=false;throw e}
 albums=names;albumRecent=renamedRecent;for(const k of Object.keys(coverRecent))delete coverRecent[k];Object.assign(coverRecent,newCover);bpColors=colors;for(const map of Object.values(bpChoices)){if(map.has(oldKey)){map.set(newKey,map.get(oldKey));map.delete(oldKey)}}if(backupSection==='photos'&&backupAlbum===oldName)backupAlbum=next;if(bpFolder===oldKey)bpFolder=newKey;group=next;close();await refresh()
}
function chooseGroups(ids){if(source==='Cloud'){const folders=cloudFolders.filter(f=>!f.protected);if(!folders.length){toast(at('暂无云端相册文件夹','No cloud album folders'));return}show(title(at('存入云端相册','Move to cloud album'))+folders.map(f=>btn(userText(f.name),'applygroup',JSON.stringify({ids,folder:f.id}))).join(' '));return}const files=ids.length&&ids.every(id=>kind(items.find(x=>x.id===id)||{})==='files');const names=files?load('folders',[]):albums;const label=files?'文件夹':'相册';if(!names.length){toast('请先新建'+label);return}show(title('存入'+label)+names.map(n=>btn(userText(n),'applygroup',JSON.stringify({ids,n}))).join(' '))}
async function groupApply(ids,n,folder){if(source==='Cloud'){if(folder)await cloudMoveToFolder(ids,folder);close();return}const mediaIds=ids.filter(id=>media(items.find(y=>y.id===id)||{}));let results=[];if(mediaIds.length){results=await moveAlbumRecords(mediaIds,n);appendDetailUndo(moveUndoEntries(results))}for(const id of ids.filter(id=>!mediaIds.includes(id))){const x=items.find(y=>y.id===id&&!y.deleted);if(x)await put({...x,groups:[...new Set([...(x.groups||[]),n])]})}close();if(ids.some(id=>!mediaIds.includes(id)))await refresh();else render();toast(mediaIds.length?moveResultMessage(results,n):'已归入相册')}
async function softDelete(ids){for(const id of ids){let x=items.find(y=>y.id===id);if(x)await put({...x,deleted:Date.now()})}selected.clear();selecting=false;close();await refresh()}
async function digest(x){let b=await x.blob.arrayBuffer();return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(n=>n.toString(16).padStart(2,'0')).join('')}
// Permanent cleanup is confined to already-trashed, imported media in the local DB.
async function purgeSortTrash(selection=null){
 const chosen=selection===null?null:new Map(selection),removed=[];
 await tx('readwrite',store=>{const request=store.openCursor();request.onsuccess=()=>{const c=request.result;if(!c)return;const x=c.value,p=load('sortTrashRetention',null),valid=p&&['1','7','30','custom'].includes(p.mode)&&Number.isInteger(p.days)&&p.days>=1&&p.days<=3650&&(p.mode==='custom'||Number(p.mode)===p.days);
 const eligible=media(x)&&Number.isFinite(x.deleted)&&x.deleted>0&&(chosen?chosen.has(x.id)&&chosen.get(x.id)===x.deleted:valid&&Date.now()-x.deleted>=p.days*86400000);
 if(eligible){c.delete();removed.push(x.id)}c.continue()};});
 items=await tx('readonly',store=>store.getAll());return removed;
}
// Compare the changed field in the same transaction; never overwrite unrelated metadata.
async function guardedSortWrite(id,patch,expected){
 let changed=false,before=null,after=null;const value=(x,k)=>k==='groups'?[...(x.groups||[])]:k==='favorite'?!!x.favorite:k==='deleted'?x.deleted??null:x[k];
 await tx('readwrite',store=>{const r=store.get(id);r.onsuccess=()=>{const x=r.result;if(!x||!media(x)||!Object.entries(expected).every(([k,v])=>JSON.stringify(value(x,k))===JSON.stringify(v)))return;before=x;after={...x,...patch};store.put(after);changed=true}});
 await readChangedRecords([id]);if(changed)trackAlbumChange(before,after);return changed;
}
const quickSort=createQuickSort({albumCover,renderPreservingPreviews,guardedWrite:guardedSortWrite,moveAlbumRecords,moveResultMessage,moveUndoEntries,shortcutBar:()=>albumShortcutBar(true),fitShortcutLabels,esc,load,save,media,thumb,toast,render,purgeExpired:()=>purgeSortTrash(),purgeSelected:ids=>purgeSortTrash(ids),items:()=>items,albums:()=>albums,addAlbum,write:async(id,patch)=>{let before=null,after=null;await tx('readwrite',store=>{const r=store.get(id);r.onsuccess=()=>{if(!r.result){r.transaction.abort();return}before=r.result;after={...before,...patch};store.put(after)}});await readChangedRecords([id]);trackAlbumChange(before,after)}});

/* Auto sort candidate: local imported photos only. Never delete external originals. */
let autoSortPage=false,autoSortDetail='',autoSortBusy=false,autoSortSignature='',autoLiveChanged=[],autoLiveScanned=[],autoRuleSelected='';
const ap=()=>({enabled:false,duplicate:true,similar:false,category:false,similarity:false,...load('autoSortPrefs',{})});
const al=()=>{const x=load('autoSortLog',{});return {scanned:Array.isArray(x.scanned)?x.scanned:[],events:Array.isArray(x.events)?x.events:[]}};
const autoPhoto=x=>!!x&&!x.deleted&&kind(x)==='photos'&&x.blob instanceof Blob&&x.blob.size>0;
const autoMeta=x=>JSON.stringify({groups:[...(x.groups||[])].sort(),favorite:!!x.favorite,important:!!x.important,backupFolder:x.backupFolder||'',backupId:x.backupId||'',photoTakenAt:x.photoTakenAt||null,photoDateSource:x.photoDateSource||null,date:x.photoTakenAt?null:x.date||null});
const autoKey=x=>JSON.stringify([x.id,x.blob.size,x.type,autoMeta(x),x.autoSortedAt||null]);
const ai=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
function autoRuleCounts(){
 const log=al(),sets=smartGroups(true),groups=sets.similarity.filter(g=>g.id.startsWith('sim:')&&g.id!=='sim:screens'&&g.ids.length>1);
 return {duplicate:new Set([...log.events.flatMap(e=>e.ids||[]),...autoLiveChanged]).size,similar:new Set(groups.flatMap(g=>g.ids)).size,category:new Set(sets.category.flatMap(g=>g.ids)).size,cleanup:items.filter(x=>media(x)&&x.deleted).length};
}
function updateAutoSortView(){
 if(!autoSortPage||document.hidden||modal.open||detailId||selecting||document.body.classList.contains('qs-open'))return;
 if(autoSortDetail==='similar-review'&&(similarEditBusy||Date.now()<similarMotionUntil)){clearTimeout(similarRefreshTimer);similarRefreshTimer=setTimeout(updateAutoSortView,Math.max(80,similarMotionUntil-Date.now()+20));return}
 if(['','smart-group','similar-review','similarity'].includes(autoSortDetail))render();
}
function autoSortMarkup(){
 const p=ap(),log=al(),trash=items.filter(x=>media(x)&&x.deleted),policy=load('sortTrashRetention',null),clean=!!policy&&policy.mode!=='never'&&Number.isInteger(policy.days);
 const stats=[['已扫描','Scanned',(autoSortBusy?autoLiveScanned.length:log.scanned.length),'scanned','<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8"/>'],['已整理','Sorted',autoRuleCounts().duplicate,'sorted','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'],['回收站','Trash',trash.length,'trash','<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>']];
 const top='<div class="drive-auto-top"><button type="button" class="drive-auto-back" data-act="auto-sort-back" aria-label="'+at('返回','Back')+'">'+ai('<path d="m15 5-7 7 7 7"/>')+'</button><div class="drive-auto-heading"><h2>'+at('自动整理中心','Auto sort center')+'</h2>'+autoSwitch('enabled',p.enabled,at('自动整理','Auto sort'))+'</div><button type="button" class="drive-auto-close" data-act="auto-sort-close" aria-label="'+at('关闭','Close')+'">'+ai('<path d="m6 6 12 12M18 6 6 18"/>')+'</button></div>';
 if(autoSortDetail==='face'||autoSortDetail==='similarity'||autoSortDetail==='smart-group'||autoSortDetail==='similar-review')return smartMarkup(top);
 if(autoSortDetail){
  const ids=autoSortDetail==='scanned'?log.scanned:log.events.flatMap(e=>e.ids||[]);
  const heading=autoSortDetail==='history'?at('整理记录','Sort history'):autoSortDetail==='scanned'?at('已扫描','Scanned'):at('已整理','Sorted');
  const rows=autoSortDetail==='history'?log.events.map(e=>'<div class="drive-auto-record"><time>'+esc(historyDate(e.time))+'</time><span>'+esc(String(e.scanned))+' / '+esc(String(e.ids.length))+'</span></div>').join(''):[...new Set(ids)].map(id=>{const x=items.find(y=>y.id===id);return x?'<div class="drive-auto-file">'+thumb(x,'Local')+'<span data-drive-user>'+esc(x.name)+'</span></div>':''}).join('');
  return '<section class="drive-auto">'+top+'<h2>'+heading+'</h2>'+(rows||'<p class="muted">'+at('暂无数据','No data')+'</p>')+'</section>';
 }
 const rules=[
  ['duplicate',p.duplicate,'重复照片','Duplicates','<rect x="3" y="3" width="12" height="12" rx="2"/><path d="M8 17v2a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-2"/>'],
  ['similar',p.similar,'相似照片','Similar photos',icons.Album],
  ['category',p.category||p.similarity,'智能分类','Smart albums','<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'],
  ['cleanup',clean,'自动清空','Auto empty',trashPath]
 ];
 const counts=autoRuleCounts();
 const ruleCards=rules.map(([key,on,zh,en,path])=>'<div class="drive-auto-rule'+(autoRuleSelected===key?' is-selected':'')+'"><button type="button" class="drive-auto-rule-open" data-act="auto-sort-rule-open" data-val="'+key+'" aria-label="'+at(zh,en)+' · '+counts[key]+'"></button><div class="drive-auto-rule-controls">'+ai(path)+autoSwitch(key,on,at(zh,en))+'</div><span class="drive-auto-rule-label">'+at(zh,en)+'</span><strong class="drive-auto-rule-count">'+counts[key]+'</strong></div>').join('');
 return '<section class="drive-auto">'+top+'<div class="drive-auto-stats">'+stats.map(([zh,en,n,key,path])=>'<button type="button" data-act="auto-sort-detail" data-val="'+key+'">'+ai(path)+'<strong>'+n+'</strong><span>'+at(zh,en)+'</span></button>').join('')+'</div><h2 class="drive-auto-rule-title">'+at('自动整理规则','Auto sort rules')+'</h2><div class="drive-auto-rules">'+ruleCards+'</div>'+smartOverview()+'<button type="button" class="drive-auto-history" data-act="auto-sort-detail" data-val="history">'+ai('<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>')+'<span>'+at('整理记录','Sort history')+'</span>›</button></section>';
}
function autoSwitch(key,on,label){
 return '<button type="button" role="switch" aria-checked="'+!!on+'" aria-label="'+label+'" class="drive-auto-switch" data-act="auto-sort-toggle" data-val="'+key+'"><span></span></button>';
}
async function autoSortAct(a,v){
 if(a.startsWith('auto-sort-smart-'))return smartAct(a,v);
 if(a==='auto-sort-open'){if(source!=='Local')return;autoSortPage=true;autoSortDetail='';autoRuleSelected='';render();runAutoSort();return}
 if(a==='auto-sort-close'){autoSortPage=false;autoSortDetail='';autoRuleSelected='';smartPicked.clear();render();return}
 if(a==='auto-sort-back'){if(autoSortDetail==='smart-group'){autoSortDetail=smartParent;smartPicked.clear()}else if(autoSortDetail)autoSortDetail='';else autoSortPage=false;render();return}
 if(a==='auto-sort-rule-open'){
  autoRuleSelected=v;
  if(v==='similar'){openSimilarReview();return}
  if(v==='category'){render();app.querySelector('.drive-smart-section')?.scrollIntoView({block:'nearest'});runSmart();return}
  if(v==='duplicate'){autoSortDetail='sorted';render();return}
  if(v==='cleanup'){quickSort.open({trash:true});return}
  return
 }
 if(a==='auto-sort-detail'){if(v==='trash'){quickSort.open({trash:true});return}autoSortDetail=v;render();return}
 if(a!=='auto-sort-toggle')return;
 if(v==='cleanup'){
  const p=load('sortTrashRetention',null),on=!!p&&p.mode!=='never'&&Number.isInteger(p.days);
  if(!on&&items.some(x=>media(x)&&x.deleted&&Date.now()-x.deleted>=30*86400000)&&!confirm(at('已有超过30天的回收站照片，开启后将永久删除。确认？','Trash contains items older than 30 days. Permanently delete them?')))return;
  save('sortTrashRetention',on?{mode:'never',days:null}:{mode:'30',days:30});render();if(!on)await quickSort.checkExpiry();return
 }
 if(!['enabled','duplicate','similar','category','similarity'].includes(v))return;
 const p=ap();if(v==='category'&&!autoSortDetail){p.category=p.similarity=!(p.category||p.similarity)}else p[v]=!p[v];save('autoSortPrefs',p);autoSortSignature='';render();if(p.enabled)runAutoSort()
}
async function runAutoSort(){
 if(!autoSortPage)return;
 await runSmart();
 const allowed=()=>autoSortPage&&autoSortDetail!=='similar-review'&&!document.hidden&&!importBusy&&!modal.open&&!detailId&&!selecting&&!document.body.classList.contains('qs-open')&&ap().enabled&&ap().duplicate;
 if(autoSortBusy||smartBusy||!allowed())return;
 autoSortBusy=true;autoLiveChanged=[];autoLiveScanned=[];
 try{
  const rows=(await tx('readonly',s=>s.getAll())).filter(autoPhoto).sort((a,b)=>(a.importedAt||a.date||0)-(b.importedAt||b.date||0)||String(a.id).localeCompare(String(b.id)));
  const signature=rows.map(autoKey).join('|');if(signature===autoSortSignature)return;
  const buckets=new Map(),cache=new WeakMap(),scanned=autoLiveScanned,changed=autoLiveChanged;updateAutoSortView();
  for(const x of rows){
   if(!allowed())break;
   const key=JSON.stringify([x.blob.size,x.type,autoMeta(x)]),peers=buckets.get(key)||[];
   let keeper=null;for(const y of peers){if(await sameBytes(x.blob,y.blob,cache)){keeper=y;break}}
   scanned.push(x.id);if(scanned.length%20===0)updateAutoSortView();
   if(!keeper||x.autoSortedAt){peers.push(x);buckets.set(key,peers);continue}
   let before,after;const stamp=Date.now();
   await tx('readwrite',s=>{const k=s.get(keeper.id);k.onsuccess=()=>{const keep=k.result;if(!autoPhoto(keep)||autoKey(keep)!==autoKey(keeper))return;const r=s.get(x.id);r.onsuccess=()=>{const fresh=r.result;if(!allowed()||!autoPhoto(fresh)||autoKey(fresh)!==autoKey(x)||fresh.autoSortedAt)return;before=fresh;after={...fresh,deleted:stamp,autoSortedAt:stamp};s.put(after)}}});
   if(after){changed.push(x.id);await readChangedRecords([x.id]);trackAlbumChange(before,after);updateAutoSortView()}
  }
  const log=al();if(scanned.length===rows.length)autoSortSignature=rows.filter(x=>!changed.includes(x.id)).map(autoKey).join('|');
  if(scanned.length||!rows.length){log.scanned=scanned;if(changed.length||!log.events.length)log.events=[{time:Date.now(),scanned:scanned.length,ids:changed},...log.events].slice(0,100);save('autoSortLog',log)}
  if((changed.length||autoSortPage)&&!modal.open&&!detailId&&!selecting&&!document.body.classList.contains('qs-open'))render();
 }catch(e){console.warn('Auto sort stopped',e);toast(at('自动整理未完成','Auto sort incomplete'))}finally{autoSortBusy=false;autoLiveChanged=[];autoLiveScanned=[];updateAutoSortView()}
}


/* Smart albums are virtual references to existing imported photos. */
let smartProgress={done:0,total:0,failed:0},smartBusy=false,smartFeatures=load('smartPhotoFeaturesV1',{}),smartPicked=new Set(),smartGroup='',smartParent='',smartFailed=0,smartMembership=load('smartAlbumMatchesV1',{});
const smartConfig=()=>{const p=load('smartAlbumRulesV1',{});return {names:p.names||{},custom:Array.isArray(p.custom)?p.custom:[],refs:p.refs||{}}};
const smartPhotos=()=>items.filter(autoPhoto).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
const smartDefaults=[['logo','Logo','Logo'],['landscape','风景','Scenery'],['screens','截图','Screenshots'],['family','全家福','Family photos'],['pets','宠物','Pets'],['food','美食','Food'],['buildings','建筑','Buildings']];
const smartFeatureKey=x=>JSON.stringify([x.blob.size,x.type,x.name,x.importedAt||x.date||0,'quality-v2']);
function smartGroups(review=false){
 const cfg=smartConfig(),xs=smartPhotos(),byId=new Set(xs.map(x=>x.id));
 const live=ids=>[...new Set(Array.isArray(ids)?ids:[])].filter(id=>byId.has(id));
 const name=(key,zh,en)=>cfg.names[key]||at(zh,en);
 const useRefs=(key,section)=>live([...(cfg.refs[key]||[]),...((section==='category'?smartMembership.category:section==='similarity'?smartMembership.customSimilarity:{})?.[key]||[])]);
 const ss=live(smartMembership.screens);
 const cats=smartDefaults.map(([id,zh,en])=>({id:'cat:'+id,name:name('cat:'+id,zh,en),ids:id==='screens'?ss:useRefs('cat:'+id,'category'),section:'category',refs:id!=='screens'}));
 const faces=[],sims=[{id:'sim:screens',name:name('sim:screens','截图','Screenshots'),ids:ss,section:'similarity'}];
 const groups=review?smartMembership.review:smartMembership.similarity;
 (Array.isArray(groups)?groups:[]).forEach((g,i)=>{const ids=live(g.ids);if(ids.length>1)sims.push({...g,ids,name:name(g.id,'相似组'+(i+1),'Similar '+(i+1)),section:'similarity'})});
 for(const g of cfg.custom){if(!g?.id||!['category','face','similarity'].includes(g.section))continue;const row={id:g.id,name:name(g.id,g.name||'',g.name||''),ids:useRefs(g.id,g.section),section:g.section,refs:true};(g.section==='category'?cats:g.section==='face'?faces:sims).push(row)}
 return {category:cats,face:faces,similarity:sims};
}
function smartUpdateMembership(xs,p){
 const cfg=smartConfig(),byId=new Map(xs.map(x=>[x.id,x])),feature=x=>x&&smartFeatures[x.id]?.k===smartFeatureKey(x)?smartFeatures[x.id].f:null;
 const filtered=Object.fromEntries(xs.map(x=>[x.id,{f:feature(x)}]));
 const match=key=>{const refs=(cfg.refs[key]||[]).filter(id=>byId.has(id));return xs.filter(x=>refs.includes(x.id)||refs.some(id=>similar(feature(x),feature(byId.get(id)),5))).map(x=>x.id)};
 const next={...smartMembership};
 if(p.category||p.similarity)next.screens=xs.filter(screenshotEvidence).map(x=>x.id);
 if(p.category){const keys=[...smartDefaults.filter(g=>g[0]!=='screens').map(g=>'cat:'+g[0]),...cfg.custom.filter(g=>g.section==='category').map(g=>g.id)];next.category=Object.fromEntries(keys.map(key=>[key,match(key)]))}
 if(p.similarity)next.customSimilarity=Object.fromEntries(cfg.custom.filter(g=>g.section==='similarity').map(g=>[g.id,match(g.id)]));
 if(p.similarity||p.similar){
  const old=[...(smartMembership.similarity||[]),...(smartMembership.review||[])],used=new Set();
  const groups=cluster(xs,filtered).map(g=>{const prior=old.find(o=>!used.has(o.id)&&g.ids.filter(id=>o.ids.includes(id)).length>=2);const id=prior?.id||g.id;used.add(id);return {...g,id}});
  if(p.similarity)next.similarity=groups;if(p.similar)next.review=groups;
 }
 if(JSON.stringify(next)!==JSON.stringify(smartMembership)){smartMembership=next;save('smartAlbumMatchesV1',next);return true}return false;
}
const smartIcon=ai('<path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm5 6h8m-4-4v8"/>');
const smartPen=ai('<path d="m13 6 5 5M4 20l4-1 12-12-5-5L3 14l1 6z"/>');
const smartCard=(g,level=false)=>{const x=items.find(x=>x.id===g.ids[0]&&autoPhoto(x));return '<div class="drive-smart-card"><button class="drive-smart-cover" data-act="'+(level?'auto-sort-smart-level':'auto-sort-smart-group')+'" data-val="'+esc(g.id)+'" aria-label="'+esc(g.name)+'">'+(x?thumb(x,'Local'):ai('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 17 5-5 4 4 5-6 4 5"/>'))+'</button><div class="drive-smart-caption"><span data-drive-user>'+esc(g.name)+'</span>'+(level?'':'<button data-act="auto-sort-smart-edit" data-val="'+esc(g.id)+'" aria-label="'+at('编辑','Edit')+'">'+smartPen+'</button>')+'</div><small>'+(level?g.count:g.ids.length)+'</small></div>'};

/* Similar review: single visible rail, protected quality keeper, manual trash and undo. */
const similarUndo=[],similarKeepers=new Map();
let similarEditBusy=false,similarMotionUntil=0,similarRefreshTimer=0;
function openSimilarReview(){
 const p=ap();p.similar=true;save('autoSortPrefs',p);autoSortDetail='similar-review';
 similarKeepers.clear();render();if(p.enabled)runSmart();
}
function similarQuality(x){
 const f=smartFeatures[x.id]?.f;
 return Number.isFinite(f?.quality)?f.quality:Math.log2(1+(x.blob?.size||0))*.01;
}
function similarReviewGroups(){
 const byId=new Map(smartPhotos().map(x=>[x.id,x]));
 return smartGroups(true).similarity.filter(g=>g.id.startsWith('sim:')&&g.id!=='sim:screens'&&g.ids.length>1).map(g=>{
  const rows=g.ids.map(id=>byId.get(id)).filter(Boolean);
  const ranked=rows.slice().sort((a,b)=>similarQuality(b)-similarQuality(a)||String(a.id).localeCompare(String(b.id)));
  const old=similarKeepers.get(g.id);
  const keep=old&&ranked.some(x=>x.id===old)?old:ranked[0]?.id;
  if(old||(!smartBusy&&rows.every(x=>Number.isFinite(smartFeatures[x.id]?.f?.quality))))similarKeepers.set(g.id,keep);
  return {...g,ids:[keep,...rows.map(x=>x.id).filter(id=>id!==keep)],byId,qualityReady:rows.every(x=>Number.isFinite(smartFeatures[x.id]?.f?.quality))};
 }).filter(g=>g.ids.length>1&&g.qualityReady);
}
function similarReviewMarkup(top){
 const p=ap(),groups=p.enabled&&p.similar?similarReviewGroups():[];
 const undo=ai('<path d="M9 4 3 10l6 6M3 10h11a7 7 0 0 1 0 14" transform="translate(0,-1) scale(1,.9)"/>');
 const title='<div class="drive-similar-title"><h2>'+at('相似照片','Similar photos')+'</h2><button type="button" class="drive-similar-undo" data-act="auto-sort-smart-similar-undo" aria-label="'+at('撤销删除','Undo delete')+'" '+(similarUndo.length?'':'disabled')+'>'+undo+'</button></div>';
 const rows=groups.map((g,i)=>'<div class="drive-similar-group"><div class="drive-similar-info"><b>'+at('第 '+(i+1)+' 组','Group '+(i+1))+'</b><span>'+g.ids.length+at(' 张 · ',' photos · ')+Math.max(0,g.ids.length-4)+at(' 张排队',' queued')+'</span></div><div class="drive-similar-viewport"><div class="drive-similar-track">'+g.ids.slice(0,4).map((id,j)=>{
  const x=g.byId.get(id);if(!x)return '';
  return '<div class="drive-similar-slot" data-similar-id="'+esc(id)+'"><div class="drive-similar-photo '+(j===0?'is-keeper':'is-editable')+'">'+thumb(x,'Local')+(j===0?'<span class="drive-similar-keep">'+at('推荐保留','Keep recommended')+'</span>':'<button type="button" class="drive-similar-cross" data-act="auto-sort-smart-similar-delete" data-val="'+esc(id)+'" aria-label="'+at('删除照片','Delete photo')+'">×</button>')+'</div></div>';
 }).join('')+'</div></div></div>').join('');
 const content=!p.enabled||!p.similar?'<button type="button" class="drive-similar-enable" data-act="auto-sort-smart-similar-enable">'+at('开启相似照片','Enable similar photos')+'</button>':rows||'<div class="drive-similar-empty">'+(smartBusy?at('正在识别','Scanning'):smartProgress.failed?at('未找到相似照片 · 部分照片无法读取','No similar photos · some photos unreadable'):at('✓ 相似照片整理完成','✓ Similar photos organized'))+'</div>';
 return '<section class="drive-auto drive-similar-review">'+top+title+'<div class="drive-similar-groups">'+content+'</div><div class="drive-similar-status" aria-live="polite">'+(groups.length?at('点击照片右上角的 × 进行整理','Tap × on a photo to organize'):'')+'</div></section>';
}
function similarPositions(){
 return new Map(Array.from(app.querySelectorAll('.drive-similar-slot')).map(el=>[el.dataset.similarId,el.getBoundingClientRect()]));
}
function similarAnimate(old){
 similarMotionUntil=Date.now()+340;
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 for(const el of app.querySelectorAll('.drive-similar-slot')){
  const box=el.getBoundingClientRect(),prev=old.get(el.dataset.similarId);
  if(el.querySelector('.is-keeper'))continue;
  const dx=prev?prev.left-box.left:el.closest('.drive-similar-track').getBoundingClientRect().right-box.left+10;
  if(Math.abs(dx)>1&&el.animate)el.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX(0)'}],{duration:290,easing:'cubic-bezier(.2,.7,.2,1)'});
 }
}
async function editSimilarReview(id){
 if(similarEditBusy||autoSortDetail!=='similar-review'||!autoSortPage)return;
 const p=ap();if(id!==null&&(!p.enabled||!p.similar))return;
 const entry=id===null?similarUndo[similarUndo.length-1]:null;
 const g=id===null?null:similarReviewGroups().find(g=>g.ids.indexOf(id)>0);
 if(id===null?!entry:!g)return;
 similarEditBusy=true;
 const old=similarPositions();let fading;
 try{
  if(id!==null){
   const el=Array.from(app.querySelectorAll('.drive-similar-slot')).find(e=>e.dataset.similarId===id);
   if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)fading=el?.animate?.([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});
   const stamp=Date.now();
   if(!await guardedSortWrite(id,{deleted:stamp},{deleted:null})){fading?.cancel();return}
   similarKeepers.set(g.id,g.ids[0]);similarUndo.push({id,stamp,feature:smartFeatures[id],group:{id:g.id,ids:g.ids.slice()}});
  }else{
   if(!await guardedSortWrite(entry.id,{deleted:null},{deleted:entry.stamp})){
    similarUndo.pop();toast(at('该照片已不在回收站','Photo is no longer in trash'));render();return;
   }
   similarUndo.pop();if(entry.feature){smartFeatures[entry.id]=entry.feature;try{save('smartPhotoFeaturesV1',smartFeatures)}catch{}}
   const current=Array.isArray(smartMembership.review)?smartMembership.review:[];
   const group=current.find(x=>x.id===entry.group.id||x.ids.includes(entry.group.ids[0]));
   const live=new Set(smartPhotos().map(x=>x.id));
   const restored={id:group?.id||entry.group.id,ids:[...new Set([...entry.group.ids,...(group?.ids||[])])].filter(x=>live.has(x))};
   const next=current.map(x=>x===group?restored:x).filter((x,i,arr)=>arr.findIndex(y=>y.id===x.id)===i);if(!group)next.push(restored);smartMembership={...smartMembership,review:next};
   try{save('smartAlbumMatchesV1',smartMembership)}catch{}
   similarKeepers.set(restored.id,entry.group.ids[0]);
  }
  if(autoSortPage&&autoSortDetail==='similar-review'){
   render();similarAnimate(old);
   const status=app.querySelector('.drive-similar-status');if(status)status.textContent=id===null?at('已撤销上一次删除','Last deletion undone'):at('已移至回收站','Moved to trash');
  }
 }catch(e){fading?.cancel();throw e}finally{similarEditBusy=false}
}

function smartMarkup(top){
 const sets=smartGroups(autoSortDetail==='similar-review'||(autoSortDetail==='smart-group'&&smartParent==='similar-review')),all=Object.values(sets).flat(),p=ap();
 if(autoSortDetail==='smart-group'){
  const g=all.find(x=>x.id===smartGroup);if(!g)return '<section class="drive-auto">'+top+empty(at('暂无数据','No data'))+'</section>';
  const xs=smartPhotos().filter(x=>g.ids.includes(x.id));smartPicked=new Set([...smartPicked].filter(id=>xs.some(x=>x.id===id)));
  return '<section class="drive-auto">'+top+'<h2 data-drive-user>'+esc(g.name)+'</h2><div class="drive-smart-actions">'+btn(at('全选','Select all'),'auto-sort-smart-all')+btn(at('移至回收站','Move to trash'),'auto-sort-smart-trash','','danger')+'<span>'+smartPicked.size+' / '+xs.length+'</span></div><div class="drive-smart-grid">'+xs.map(x=>'<button class="drive-smart-tile'+(smartPicked.has(x.id)?' picked':'')+'" data-act="auto-sort-smart-pick" data-val="'+esc(x.id)+'" aria-pressed="'+smartPicked.has(x.id)+'">'+thumb(x,'Local')+'<span>'+ (smartPicked.has(x.id)?'✓':'○')+'</span></button>').join('')+'</div>'+(xs.length?'':empty(at('暂无数据','No data')))+(g.id.endsWith(':screens')?'<p class="muted">'+at('仅识别带截图文件名或已有截图标记的照片。','Matches screenshot filenames or existing screenshot flags only.')+'</p>':'')+'</section>';
 }
 if(autoSortDetail==='similar-review')return similarReviewMarkup(top);
 const key=autoSortDetail;
 const label=key==='face'?at('人脸分类','People'):at('相似度分类','Similarity');
 const note=key==='face'?'<small class="muted">'+at('人脸识别模型未接入，可手动创建人物相册。','Face recognition is unavailable. You can create people albums manually.')+'</small>':'';
 return '<section class="drive-auto drive-smart">'+top+'<div class="drive-smart-title"><h2>'+label+'</h2>'+(key==='similarity'?autoSwitch(key,p[key],label):'')+'</div>'+note+smartRow(sets[key],key)+'</section>';
}
function smartRow(groups,key,levels=[]){
 return '<div class="drive-smart-scroll" data-smart-scroll="'+key+'">'+groups.map(g=>smartCard(g)).join('')+levels.map(g=>smartCard(g,true)).join('')+'<div class="drive-smart-card"><button class="drive-smart-cover" data-act="auto-sort-smart-add" data-val="'+key+'" aria-label="'+at('新增','Add')+'">'+smartIcon+'</button><div class="drive-smart-caption">'+at('新增','Add')+'</div></div></div>';
}
let smartHomeOffset=0;
function smartOverview(){
 const sets=smartGroups(),levels=[['face','人脸分类','People'],['similarity','相似度分类','Similarity']].map(([id,zh,en])=>({id,name:at(zh,en),ids:sets[id].flatMap(g=>g.ids),count:sets[id].length}));
 const p=ap(),status=smartBusy?at('正在识别 ','Scanning ')+smartProgress.done+' / '+smartProgress.total:(p.enabled&&(p.category||p.similarity)&&smartProgress.total?at('已识别 ','Processed ')+smartProgress.done+' / '+smartProgress.total:'');
 const note=p.category?at('Logo、风景、全家福等可选择参考照片进行匹配；截图按文件名或标记识别。','Logo, scenery and family albums match selected reference photos; screenshots use names or flags.'):'';
 return '<section class="drive-smart-section"><div class="drive-smart-title"><h2>'+at('智能分类','Smart albums')+'</h2></div>'+smartRow(sets.category,'category',levels)+(status?'<small class="muted" aria-live="polite">'+status+(smartProgress.failed?' · '+at('未能读取 ','Unreadable ')+smartProgress.failed:'')+'</small>':'')+(note?'<small class="muted">'+note+'</small>':'')+'</section>';
}
async function smartAct(a,v){
 if(a==='auto-sort-smart-similar-delete')return editSimilarReview(v);
 if(a==='auto-sort-smart-similar-undo')return editSimilarReview(null);
 if(a==='auto-sort-smart-similar-enable'){const p=ap();p.enabled=true;p.similar=true;save('autoSortPrefs',p);render();runSmart();return}

 const cfg=smartConfig(),sets=smartGroups(autoSortDetail==='similar-review'||(autoSortDetail==='smart-group'&&smartParent==='similar-review')),g=Object.values(sets).flat().find(x=>x.id===v);
 if(a==='auto-sort-smart-level'&&['face','similarity'].includes(v)){autoSortDetail=v;render();return}
 if(a==='auto-sort-smart-review'){openSimilarReview();return}
 if(a==='auto-sort-smart-group'&&g){smartParent=autoSortDetail;autoSortDetail='smart-group';smartGroup=g.id;smartPicked.clear();render();return}
 if(a==='auto-sort-smart-pick'){if(smartPhotos().some(x=>x.id===v)){smartPicked.has(v)?smartPicked.delete(v):smartPicked.add(v);render()}return}
 if(a==='auto-sort-smart-all'){const group=Object.values(sets).flat().find(x=>x.id===smartGroup);if(!group)return;smartPicked=smartPicked.size===group.ids.length?new Set():new Set(group.ids);render();return}
 if(a==='auto-sort-smart-trash'){
  const group=Object.values(sets).flat().find(x=>x.id===smartGroup);const ids=[...smartPicked].filter(id=>group?.ids.includes(id));if(!ids.length||!confirm(at('将选中的照片移至软件回收站？','Move selected photos to the app trash?')))return;
  const stamp=Date.now();for(const id of ids)await guardedSortWrite(id,{deleted:stamp},{deleted:null});smartPicked.clear();render();return;
 }
 if(a==='auto-sort-smart-add'&&['category','face','similarity'].includes(v)){
  const n=prompt(at('相册名称','Album name'),'');if(!n?.trim())return;
  const id='custom:'+crypto.randomUUID();cfg.custom.push({id,section:v,name:n.trim()});save('smartAlbumRulesV1',cfg);render();smartEditRefs(id);return;
 }
 if(a==='auto-sort-smart-edit'&&g){const n=prompt(at('相册名称','Album name'),g.name);if(!n?.trim())return;cfg.names[g.id]=n.trim();save('smartAlbumRulesV1',cfg);render();if(g.refs)smartEditRefs(g.id);return}
 if(a==='auto-sort-smart-save-refs'){
  const el=$('#smartRefPicker');if(!el)return;cfg.refs[v]=[...el.selectedOptions].map(o=>o.value).filter(id=>smartPhotos().some(x=>x.id===id));save('smartAlbumRulesV1',cfg);for(const key of ['category','customSimilarity'])if(smartMembership[key])delete smartMembership[key][v];save('smartAlbumMatchesV1',smartMembership);close();render();runSmart();return
 }
}
function smartEditRefs(id){
 const cfg=smartConfig(),chosen=new Set(cfg.refs[id]||[]),xs=smartPhotos();
 show(title(at('选择参考照片','Choose reference photos'))+'<select id="smartRefPicker" multiple size="8" data-drive-user>'+xs.map(x=>'<option value="'+esc(x.id)+'" '+(chosen.has(x.id)?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>'+btn(at('保存','Save'),'auto-sort-smart-save-refs',id,'primary'));
}
async function runSmart(){
 const allowed=()=>{const p=ap();return autoSortPage&&p.enabled&&(p.similar||p.category||p.similarity)&&!document.hidden&&!importBusy&&!modal.open&&!document.body.classList.contains('qs-open')};
 if(smartBusy||!allowed())return;smartBusy=true;
 let dirty=false,changed=false;
 try{
  const xs=smartPhotos(),valid=new Set(xs.map(x=>x.id));smartProgress={done:0,total:xs.length,failed:0};for(const id of Object.keys(smartFeatures))if(!valid.has(id)){delete smartFeatures[id];dirty=true}updateAutoSortView();
  for(const x of xs){
   if(!allowed())break;const k=smartFeatureKey(x),prev=smartFeatures[x.id];
   if(!(prev?.k===k&&(prev.f||Date.now()-prev.failedAt<86400000))){
    const q=await imageFeature(x.blob);
    smartFeatures[x.id]=q?{k,f:q}:{k,f:null,failedAt:Date.now()};if(!q)smartFailed++;dirty=true;
    await new Promise(r=>setTimeout(r,12));
   }
   smartProgress.done++;if(!smartFeatures[x.id]?.f)smartProgress.failed++;
   if(smartProgress.done%20===0&&allowed()){changed=smartUpdateMembership(smartPhotos(),ap())||changed;updateAutoSortView()}
  }
  if(dirty)try{save('smartPhotoFeaturesV1',smartFeatures)}catch{console.warn('Smart feature storage unavailable')}
  if(allowed())changed=smartUpdateMembership(smartPhotos(),ap())||changed;
 }catch(e){console.warn('Smart scan stopped',e)}finally{smartBusy=false;updateAutoSortView()}
}
function startSort(){if(source==='Cloud')return previewNotice('云端暂未开放');quickSort.open()}
// Read-only access: no upload or automatic deletion.
const DRIVE_SCOPE='https://www.googleapis.com/auth/drive';
let gisPromise=null,bindingEpoch=0,localRefs=[],localRefPage=0,localRefFolder=null;

function fileFolderRows(){
 // Hide only protected system roots from the shortcut rail; descendants and files remain visible.
 if(fileSource==='Cloud')return connected()&&(!memoryLibrary||cloudFilesReady)?cloudFolders.filter(f=>!(f.protected&&f.parents?.includes(goldyDriveRootId))).map(f=>({id:'remote:'+f.id,name:f.name,protected:!!f.protected})):[];
 if(memoryLibrary)return localMemoryFolders;
 return [...backupFolders.filter(f=>f&&typeof f.id==='string'&&typeof f.name==='string').map(f=>({id:'custom:'+f.id,name:f.name})),...load('folders',[]).filter(n=>typeof n==='string').map(n=>({id:'legacy:'+n,name:n}))];
}
function fileBase(){return (fileSource==='Cloud'?(connected()&&(!memoryLibrary||cloudFilesReady)?cloudFiles:[]):memoryLibrary?localMemoryRows:items).filter(isLive)}
function fileInFolder(x,id){if(!id)return true;if(memoryLibrary&&id.startsWith('memory:'))return (x.groups||[]).includes(id.slice(7));if(id.startsWith('remote:'))return (x.parents||[]).includes(id.slice(7));if(id.startsWith('custom:'))return x.backupFolder===id.slice(7);return !media(x)&&(x.groups||[]).includes(id.slice(7))}
function fileImportant(x){return fileSource==='Cloud'?!!x.important:!!x.important}
function fileRows(){return fileBase().filter(x=>fileInFolder(x,fileFolder)&&(!query||x.name.toLowerCase().includes(query.toLowerCase()))).filter(x=>fileView==='收藏'?favorite(x,fileSource):fileView==='重要'?fileImportant(x):true).sort(fileView==='按时间'?(fileAscending?(a,b)=>photoSortTime(a)-photoSortTime(b):latestPhotoFirst):(a,b)=>xName(a).localeCompare(xName(b),currentLanguage()==='en'?'en':'zh'))}
function xName(x){return String(x.name||'')}
const fileFolderIcon='<svg class="drive-empty-cover-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V5h7l3 3h8v12H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
function fileShortcutBar(){
 const base=fileBase(),folders=[{id:'',name:at('全部文件','All files')},...fileFolderRows()];
 const cards=folders.map(f=>'<button type="button" class="drive-shortcut'+(fileFolder===f.id?' file-folder-selected':'')+'" data-act="file-folder" data-val="'+esc(f.id)+'" aria-pressed="'+(fileFolder===f.id)+'"><span class="drive-shortcut-cover">'+fileFolderIcon+(memoryLibrary&&scopedDrive&&f.id==='remote:'+scopedDrive.aiId&&libraryUnread?'<span class="drive-ai-unread" role="img" aria-label="'+at('有新文件','New files')+'"></span>':'')+'</span><span class="drive-shortcut-label"><span class="drive-shortcut-name" '+(f.id?'data-drive-user':'')+'>'+esc(f.name)+'</span><span class="drive-shortcut-count">'+base.filter(x=>fileInFolder(x,f.id)).length+'</span></span>'+'</button>').join('');
 return shortcutRail(cards,folders.length,false,'file-new',at('新建文件','New file'));
}
function fileFolderHeader(){const f=fileFolderRows().find(x=>x.id===fileFolder);if(!f)return '';const memorySystem=f.appProperties?.goldySystemRole==='app:memory';const canRename=!memoryLibrary&&(!f.protected||memorySystem);return '<div class="drive-detail-header drive-file-folder-header"><span class="drive-detail-title" data-drive-user>'+esc(f.name)+'</span>'+(canRename?'<button type="button" class="drive-album-edit" data-act="file-folder-rename" data-val="'+esc(f.id)+'" aria-label="'+at('修改文件夹名称','Rename folder')+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+pencilPath+'</svg></button>':'')+'</div>'}
function fileGlyph(x){return media(x)?thumb(x,fileSource):'<svg class="file-tile-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h9l5 5v15H5zM14 2v6h5M8 13h8m-8 4h8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'}
function fileGrid(rows){if(!rows.length)return emptyPhotos(true);return '<div class="photos">'+rows.map(x=>{const h=detailHeart(x,false,selecting?false:fileSource==='Cloud').replaceAll('data-act="detailpick"','data-act="file-pick"').replaceAll('data-act="detailheart"','data-act="file-favorite"');return '<div class="drive-detail-tile file-tile"><button type="button" class="photo" data-act="file-open" data-val="'+esc(x.id)+'" aria-label="'+esc(x.name)+'"><span class="file-tile-preview">'+fileGlyph(x)+'</span><span class="file-tile-name" data-drive-user>'+esc(x.name)+'</span></button>'+h+'</div>'}).join('')+'</div>'}
function fileContent(rows){if(!rows.length||fileView!=='按时间')return fileGrid(rows);const g=new Map();for(const x of rows){const k=new Date(photoSortTime(x)).toLocaleDateString(currentLanguage()==='en'?'en-AU':'zh-CN',{year:'numeric',month:'long'});if(!g.has(k))g.set(k,[]);g.get(k).push(x)}return [...g].map(([k,l])=>'<h2>'+esc(k)+'</h2>'+fileGrid(l)).join('')}
function openedFilePage(){
 const x=cloudFiles.find(x=>x.id===openedFileId);if(!x)return '<div class="drive-file-viewer">'+btn(at('返回文件夹','Back to folder'),'file-back')+'</div>';
 const canRename=!memoryLibrary;
 const heading='<div class="drive-file-viewer-heading"><button type="button" class="drive-file-back" data-act="file-back" aria-label="'+at('返回','Back')+'">‹</button><h1 data-drive-user>'+esc(x.name)+'</h1>'+(canRename?'<button type="button" class="drive-file-title-edit" data-act="file-cloud-rename" data-val="'+esc(x.id)+'" aria-label="'+at('修改文件名','Rename file')+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+pencilPath+'</svg></button>':'')+'</div>';
 const link='<a class="drive-file-external" target="_blank" rel="noopener noreferrer" href="https://drive.google.com/open?id='+encodeURIComponent(x.id)+'">'+at('在 Google Drive 打开','Open in Google Drive')+'</a>';
 const content=openedFileLoading?'<p>'+at('正在读取文件内容…','Loading file…')+'</p>':openedFileError?'<p class="drive-file-error">'+esc(openedFileError)+'</p>':openedFileText!==null?'<pre class="drive-file-text" data-drive-user>'+esc(openedFileText)+'</pre>':'<p>'+at('此文件类型请在 Google Drive 中打开。','Open this file type in Google Drive.')+'</p>';
 return '<section class="drive-file-viewer">'+heading+'<div class="drive-file-viewer-body">'+content+'</div><div class="drive-file-viewer-tools">'+link+btn(x.important?at('取消重要','Unmark important'):at('标记重要','Mark important'),'file-remote-important',x.id)+btn(at('移动','Move'),'file-cloud-move',x.id)+'</div></section>';
}
async function openCloudFile(id){
 const x=cloudFiles.find(x=>x.id===id);if(!x)return;
 openedFileId=id;openedFileText=null;openedFileLoading=false;openedFileError='';render();
 const mime=x.type||'',textual=mime.startsWith('text/')||/\.(txt|md|csv|json|xml|log|yaml|yml|ini)$/i.test(x.name);
 if(!textual)return;
 if(x.size>2*1024*1024){openedFileError=at('文件超过 2 MB，请在 Google Drive 打开。','File exceeds 2 MB; open in Google Drive.');render();return}
 const epoch=bindingEpoch;openedFileLoading=true;render();
 try{const blob=await cloudBlob(id);if(epoch!==bindingEpoch||openedFileId!==id)return;openedFileText=await blob.text()}
 catch(e){if(openedFileId===id)openedFileError=e?.message||at('文件读取失败','Unable to read file')}
 finally{if(openedFileId===id){openedFileLoading=false;render()}}
}
function cloudPage(){
 if(openedFileId&&fileSource==='Cloud')return openedFilePage();
 if(autoSortPage&&fileSource==='Local')return autoSortMarkup();
 const rows=fileRows(),all=rows.length&&rows.every(x=>selected.has(x.id));
 const scopedStatus='';
 return sourceTabs(fileSource,false,true)+scopedStatus+toolbar(true)+'<div class="album-filters">'+albumFilterBar(true)+'</div><div class="drive-sticky-albums">'+fileShortcutBar()+'</div>'+fileFolderHeader()+
 (selecting?'<div class="drive-detail-header"><span class="drive-detail-title">'+at('已选','Selected')+' '+selected.size+'</span>'+btn(all?at('取消全选','Deselect all'):at('全选','Select all'),'file-all')+'</div>':'')+
 '<div class="album-photo-content">'+fileContent(rows)+'</div>'+detailDock(null,true);
}
function fileReadOnly(){if(!connected())connectDialog();else toast(at('此云端操作尚未开放','This cloud operation is not enabled'))}
function fileLocalRename(id){const x=items.find(y=>y.id===id&&!y.deleted);if(x)detailRename(id)}
function fileFolderRename(id){
 if(!id||memoryLibrary)return;
 if(fileSource==='Cloud'&&id.startsWith('remote:')&&isGoldySystemFolder(id.slice(7))&&!cloudFolders.find(f=>f.id===id.slice(7))?.appProperties?.goldySystemRole?.includes('app:memory')){toast(at('系统文件夹受保护，不能改名','System folders are protected and cannot be renamed'));return}
 if(fileSource==='Cloud')return cloudEditDialog('folder-rename',id);
 const custom=id.startsWith('custom:')?backupFolders.find(f=>f.id===id.slice(7)):null;
 const legacy=id.startsWith('legacy:')?id.slice(7):'';
 const old=custom?.name||legacy;if(!old)return;
 show(title(at('修改文件夹名称','Rename folder'))+'<input id="fileFolderRenameInput" maxlength="80" value="'+esc(old)+'">'+btn(at('保存','Save'),'file-folder-rename-save',id,'primary'));
 $('#fileFolderRenameInput')?.focus();
}
function fileReset(){selected.clear();selecting=false}
function fileTrashList(){show(title('回收站')+(items.filter(x=>x.deleted).map(x=>'<div class="listitem"><span class="grow">'+userText(x.name)+'</span>'+btn('恢复','file-restore',x.id)+btn('彻底删除','file-purge',x.id,'danger')+'</div>').join('')||empty('暂无文件')))}
function fileTarget(){return fileFolder.startsWith('custom:')?fileFolder:fileFolder.startsWith('legacy:')?fileFolder:''}
// Clipboard reading varies by browser; native paste into the fallback field works on iOS.
function pasteFileName(type){const ext=type==='text/plain'?'txt':type==='image/jpeg'?'jpg':type.split('/')[1]?.split('+')[0]||'bin';const date=new Date().toISOString().replace(/[-:]/g,'').replace('T','-').slice(0,15);return at('粘贴文件','Pasted file')+'-'+date+'-'+crypto.randomUUID().slice(0,4)+'.'+ext}
async function savePastedFiles(files){
 if(!files.length||tab!=='Cloud'||importBusy)return;
 if(fileSource==='Cloud'){
  if(!connected())return restoreDriveOnGesture();
  return uploadCloudFiles(files,{ctx:cloudContext(),parent:remoteParent()});
 }
 return importFiles(files,'file-page',fileTarget(),'');
}
async function filePaste(){
 if(importBusy)return;
 if(fileSource==='Cloud'&&!connected())return restoreDriveOnGesture();
 const files=[];
 try{
  if(navigator.clipboard?.read)for(const item of await navigator.clipboard.read()){
   const type=item.types.find(t=>/^(image|audio|video|application)\//.test(t));
   if(type)files.push(new File([await item.getType(type)],pasteFileName(type),{type}));
  }
 }catch{}
 if(!files.length){try{const value=await navigator.clipboard?.readText?.();if(value)files.push(new File([value],pasteFileName('text/plain'),{type:'text/plain'}))}catch{}}
 if(files.length)return savePastedFiles(files);
 show(title(at('粘贴文件','Paste files'))+'<p>'+at('长按输入框粘贴文字，将自动保存为 TXT 文件；也可以粘贴图片或文件。','Long press to paste text and automatically save it as a TXT file, or paste an image or file.')+'</p><textarea id="driveFilePasteTarget" rows="3" aria-label="'+at('在此粘贴文件','Paste files here')+'"></textarea>');
 $('#driveFilePasteTarget')?.focus();
}
document.addEventListener('paste',e=>{
 if(tab!=='Cloud'||importBusy||e.defaultPrevented)return;
 const field=e.target.id==='driveFilePasteTarget';
 if(!field&&(modal.open||e.target.closest?.('input,textarea,[contenteditable]')))return;
 const data=e.clipboardData;
 let files=[...(data?.items||[])].filter(x=>x.kind==='file').map(x=>x.getAsFile()).filter(Boolean);
 if(!files.length)files=[...(data?.files||[])];
 if(!files.length){const value=data?.getData('text/plain')||'';if(value)files=[new File([value],pasteFileName('text/plain'),{type:'text/plain'})]}
 if(!files.length){if(field)toast(at('剪贴板没有可粘贴的内容','No clipboard content to paste'));return}
 e.preventDefault();run(()=>savePastedFiles(files));
});
let fileHold=null,fileHoldUntil=0;
function cancelFileHold(){if(fileHold){clearTimeout(fileHold.timer);fileHold=null}}
app.addEventListener('pointerdown',e=>{if(tab!=='Cloud'||autoSortPage||e.button!==0)return;const b=e.target.closest('[data-act="file-open"]');if(!b)return;cancelFileHold();const id=b.dataset.val;fileHold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{fileHold=null;fileHoldUntil=Date.now()+600;selecting=true;selected.add(id);render()},450)}});
app.addEventListener('pointermove',e=>{if(fileHold&&Math.hypot(e.clientX-fileHold.x,e.clientY-fileHold.y)>9)cancelFileHold()});for(const name of ['pointerup','pointercancel','pointerleave'])app.addEventListener(name,cancelFileHold);app.addEventListener('contextmenu',e=>{if(tab==='Cloud'&&e.target.closest('[data-act="file-open"]'))e.preventDefault()});
async function fileAct(a,v){
 if(memoryLibrary){if(a==='file-source'&&v==='Local'){fileSource='Local';fileFolder=query='';fileReset();requestLocalMemory();render();return}if(fileSource==='Local'&&a!=='file-source'){if(a==='file-open'){if(selecting)return fileAct('file-pick',v);return sendLocalMemoryAction('open',v)}if(a==='file-favorite')return sendLocalMemoryAction('favorite',v);if(!['file-view','file-folder','file-search','file-all','file-pick'].includes(a))return toast(at('请在原记忆编辑器管理本地记录','Manage local records in the original memory editor'))}if(!['file-source','file-view','file-folder','file-folder-rename','file-folder-rename-save','file-search','file-import','file-paste','file-new','file-new-save','file-all','file-pick','file-open','file-back','file-rename','file-cloud-rename','file-cloud-move','file-cloud-edit-save','file-cloud-star','file-remote-important','file-favorite','file-share','file-trash'].includes(a))return toast(at('此目录操作尚未开放','This library operation is not enabled'));if(fileSource==='Cloud'&&!['file-source','file-view','file-search'].includes(a)&&!connected())return restoreDriveOnGesture();if(fileSource==='Cloud'&&!['file-source','file-view','file-search'].includes(a)&&!cloudFilesReady)return toast(at('请先读取专属目录','Load the library first'))}
 switch(a){
 case 'file-source':if(!['Local','Cloud'].includes(v))return;openedFileId='';autoSortPage=false;fileSource=v;save('fileSourceV1',v);fileFolder=query='';fileReset();render();if(v==='Cloud'){if(connected()&&!cloudFilesReady)await refreshCloud();else if(!connected())restoreDriveOnGesture()}return;
 case 'file-view':if(!['按时间','按文件','收藏','重要'].includes(v))return;if(v==='按时间'&&fileView===v)fileAscending=!fileAscending;fileView=v;fileReset();render();return;
 case 'file-folder':if(v&&!fileFolderRows().some(f=>f.id===v))return;openedFileId='';fileFolder=v;query='';fileReset();if(memoryLibrary&&fileSource==='Cloud'&&v==='remote:'+scopedDrive?.aiId){await refreshCloud();if(cloudFilesReady&&fileFolder===v){markLibrarySeen();render()}return}render();return;
 case 'file-folder-rename':return fileFolderRename(v);
 case 'file-folder-rename-save':{if(fileSource==='Cloud'){const edit=cloudEdit;if(!edit||edit.mode!=='folder-rename')return;const name=$('#fileFolderRenameInput')?.value.trim();if(!name)throw Error(at('请输入名称','Enter a name'));const folder=cloudFolders.find(f=>f.id===edit.id);if(!folder)return;if(name===folder.name){close();return}await cloudMutation(edit.ctx,()=>cloudPatch(edit.ctx,edit.id,{name}),at('已修改云端文件夹名称','Drive folder renamed'));cloudEdit=null;return}const name=$('#fileFolderRenameInput')?.value.trim();if(!name)throw Error(at('请输入名称','Enter a name'));const id=v;if(id.startsWith('custom:')){const f=backupFolders.find(x=>x.id===id.slice(7));if(!f)return;if(backupFolders.some(x=>x.id!==f.id&&x.name===name))throw Error(at('文件夹名称已存在','Folder name already exists'));f.name=name;save('backupFoldersV1',backupFolders)}else if(id.startsWith('legacy:')){const old=id.slice(7),names=load('folders',[]);if(names.some(x=>x!==old&&x===name))throw Error(at('文件夹名称已存在','Folder name already exists'));save('folders',names.map(x=>x===old?name:x))}else return;close();render();return}
 case 'file-search':{const q=prompt(t('输入文件名搜索（留空清除）'),query);if(q!==null){query=q.trim();fileReset();render()}return}
 case 'file-import':if(fileSource==='Cloud'){return pickCloudFiles()}if(!importBusy)openImportPicker('file-page',fileTarget(),'');return;
 case 'file-paste':return filePaste();
 case 'file-new':if(fileSource==='Cloud'){if(!connected())return restoreDriveOnGesture();cloudEdit={ctx:cloudContext(),parent:remoteParent(),mode:'folder'};}else cloudEdit=null;show(title(at('新建文件','New file'))+'<input id="backupFolderName" maxlength="80" placeholder="'+at('名称','Name')+'">'+btn('确认','file-new-save','','primary'));return;
 case 'file-new-save':{const n=$('#backupFolderName')?.value.trim();if(fileSource==='Cloud'){if(!n)throw Error(at('请输入文件夹名称','Enter a folder name'));const edit=cloudEdit;if(!edit||edit.mode!=='folder')throw Error(at('请重新打开新建窗口','Reopen the new folder dialog'));const created=await cloudMutation(edit.ctx,()=>cloudCreateFolder(edit.ctx,n,edit.parent),at('已新建云端文件夹','Drive folder created'));if(created.id&&cloudFolders.some(f=>f.id===created.id)&&tab==='Cloud'&&fileSource==='Cloud'){fileFolder='remote:'+created.id;render()}cloudEdit=null;return}if(!n||backupFolders.some(f=>!f.parent&&f.name===n))throw Error('请输入未使用的文件夹名称');const id=crypto.randomUUID(),next=[...backupFolders,{id,name:n,parent:''}];save('backupFoldersV1',next);backupFolders=next;fileFolder='custom:'+id;close();fileReset();render();return}
 case 'file-sort':if(fileSource==='Cloud')return fileReadOnly();quickSort.open();return;
 case 'file-auto-sort':if(fileSource==='Cloud')return fileReadOnly();autoSortPage=true;autoSortDetail='';autoRuleSelected='';render();runAutoSort();return;
 case 'file-all':{const rows=fileRows();if(rows.length&&rows.every(x=>selected.has(x.id)))fileReset();else{selected=new Set(rows.map(x=>x.id));selecting=selected.size>0}render();return}
 case 'file-pick':if(!fileRows().some(x=>x.id===v))return;selected.has(v)?selected.delete(v):selected.add(v);selecting=selected.size>0;render();return;
 case 'file-back':openedFileId='';openedFileText='';openedFileError='';render();return;
 case 'file-open':{if(Date.now()<fileHoldUntil)return;if(selecting)return fileAct('file-pick',v);const x=current(v);if(!x)return;if(fileSource==='Local')return showItem(x,'Local');if(!connected())return connectDialog();if(memoryLibrary)await scopedDrive.verifyFile(v);if(media(x))return cloudPreview(v,true);return openCloudFile(v)}
 case 'file-rename':if(fileSource==='Local')return fileLocalRename(v);return;
 case 'file-cloud-rename':if(fileSource==='Cloud')return cloudEditDialog('rename',v);return;
 case 'file-cloud-move':if(fileSource==='Cloud')return cloudEditDialog('move',v);return;
 case 'file-cloud-edit-save':if(fileSource==='Cloud')return cloudEditSave();return;
 case 'file-cloud-star':{if(fileSource!=='Cloud')return;const x=cloudFiles.find(x=>x.id===v);if(x){const ctx=cloudContext();await cloudMutation(ctx,()=>cloudPatch(ctx,x.id,{starred:!x.starred}),at('已更新云端收藏','Drive star updated'))}return}
 case 'file-remote-important':{if(fileSource!=='Cloud'||!connected())return;const x=cloudFiles.find(x=>x.id===v);if(!x)return;const k='fileImportantV1:'+cloudAccount,ids=new Set(load(k,[]));ids.has(v)?ids.delete(v):ids.add(v);save(k,[...ids]);x.important=ids.has(v);close();render();return}
 case 'file-favorite':{if(fileSource==='Cloud'){if(memoryLibrary)return fileAct('file-cloud-star',v);return fileReadOnly()}let before,after;await tx('readwrite',store=>{const r=store.get(v);r.onsuccess=()=>{const x=r.result;if(!x||x.deleted)return;before=x;after={...x,favorite:!x.favorite};store.put(after)}});await readChangedRecords([v]);if(after)trackAlbumChange(before,after);render();return}
 case 'file-share':{const xs=fileRows().filter(x=>selected.has(x.id));if(!xs.length)return toast(at('请先选择文件','Choose files first'));if(fileSource==='Local')return shareRecords(xs);if(!connected())return connectDialog();if(memoryLibrary)for(const x of xs)await scopedDrive.verifyFile(x.id);return show(title('分享')+xs.map(x=>'<p><a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/open?id='+encodeURIComponent(x.id)+'">'+userText(x.name)+'</a></p>').join(''))}
 case 'file-remove':{if(fileSource!=='Local'||!fileFolder)return;const ids=fileRows().filter(x=>selected.has(x.id)).map(x=>x.id);if(!ids.length)return toast(at('请先选择文件','Choose files first'));const target=fileFolder;await tx('readwrite',store=>{for(const id of ids){const r=store.get(id);r.onsuccess=()=>{const x=r.result;if(!x||x.deleted||!fileInFolder(x,target))return;store.put(target.startsWith('custom:')?{...x,backupFolder:''}:{...x,groups:(x.groups||[]).filter(n=>n!==target.slice(7))})}}});await readChangedRecords(ids);fileReset();render();return}
 case 'file-trash':{if(fileSource==='Cloud'){if(!connected())return connectDialog();const xs=fileRows().filter(x=>selected.has(x.id));if(!xs.length)return toast(at('请先选择文件','Choose files first'));const ctx=cloudContext();if(!confirm(at('将选中的 '+xs.length+' 项真实移入 Google Drive 回收站？','Move '+xs.length+' selected files to Google Drive trash?')))return;let done=0;try{await cloudMutation(ctx,async()=>{for(const x of xs){await cloudPatch(ctx,x.id,{trashed:true});done++}},at('已移入云端回收站','Moved to Drive trash'))}catch(e){cloudFilesReady=false;if(connected()&&ctx.epoch===bindingEpoch&&tab==='Cloud'&&fileSource==='Cloud')try{await refreshCloud()}catch{};throw Error(at('已确认移入回收站 ','Confirmed trashed ')+done+'/'+xs.length+' · '+e.message)}return}const ids=fileRows().filter(x=>selected.has(x.id)).map(x=>x.id);if(!ids.length)return fileTrashList();if(confirm(t('将 '+ids.length+' 项移至软件回收站？')))await softDelete(ids);return}
 case 'file-restore':{const x=items.find(y=>y.id===v&&y.deleted);if(x){await put({...x,deleted:null});await refresh();fileTrashList()}return}
 case 'file-purge':{const x=items.find(y=>y.id===v&&y.deleted);if(x&&confirm(t('彻底删除软件内的这份文件？此操作不可撤销。'))){await erase(v);await refresh();fileTrashList()}return}
 }
}

const DRIVE_CLIENT_ID='374148900270-tra5mrpruka57ohigi23q67c2tm8b1v6.apps.googleusercontent.com';
let oauthReady=false,driveAuthorizing=false,driveBoundOwner=null;
function driveOwner(){try{const u=window.GoldyAccount?.state?.();return u?.uid?'uid:'+u.uid:null}catch{return null}}
function driveHint(owner=driveOwner()){if(!owner)return '';try{return String(JSON.parse(localStorage.getItem('goldy.album.driveHintV1:'+owner)||'""')||load('driveHintV1:'+owner,'')||'')}catch{return ''}}
function saveDriveHint(owner,email){if(owner)try{save('driveHintV1:'+owner,email)}catch{}}
const sessionClient=createDriveSessionClient({getUser:()=>window.GoldyAccount?.state?.()});
let sessionOwner=null,restoreJob=null,authPending=false,authDeadline=0,retryAfter=0,sessionStatus='temporarily_unavailable';
function checkDriveOwner(){
 const owner=driveOwner();
 if(owner!==sessionOwner){sessionOwner=owner;sessionClient.reset();restoreJob=null;authPending=false;authDeadline=0;retryAfter=0;sessionStatus='temporarily_unavailable';driveBoundOwner=null;clearBinding();if(modal.open)close();render()}
 return owner;
}
async function recoverDrive({interactive=false}={}){
 let owner=checkDriveOwner();
 if(!owner){try{await window.GoldyAccount?.whenReady?.()}catch{}owner=checkDriveOwner()}
 if(!owner)throw Object.assign(Error('请先登录 Goldy Account'),{code:'account_required'});
 if(connected())return true;
 if(!restoreJob){
  const epoch=bindingEpoch,job=(async()=>{
   const data=await sessionClient.restore();
   if(epoch!==bindingEpoch||owner!==driveOwner())throw Object.assign(Error('Goldy Account changed'),{code:'account_changed'});
   const hint=driveHint(owner);
   if(hint&&data.email.toLowerCase()!==hint.toLowerCase())throw Object.assign(Error('原云盘身份不同，已保留原授权'),{code:'account_mismatch'});
   // New short-lived token invalidates all older mutation contexts; never replay writes.
   bindingEpoch++;scopedDrive=null;cloudFilesReady=false;token=data.accessToken;tokenUntil=Date.now()+(data.expiresIn-60)*1000;cloudAccount=data.email;driveBoundOwner=owner;libraryDriveId=data.permissionId;saveDriveHint(owner,data.email);sessionStatus='connected';return true;
  })();
  restoreJob=job;job.finally(()=>{if(restoreJob===job)restoreJob=null}).catch(()=>{});
 }
 try{return await restoreJob}catch(e){sessionStatus=e.code||'temporarily_unavailable';if(interactive&&e.code==='authorization_required'&&owner===driveOwner()){showDriveAuthorization();if(memoryEditorBridge)memoryReply('goldy-memory-editor-needs-auth');}throw e}
}
async function restoreDriveOnGesture(){
 try{await recoverDrive({interactive:true});await refreshCloud()}catch(e){if(e.code!=='authorization_required')toast(e.message||'网盘暂不可用，请稍后重试')}
}
async function reconnectVisible(){
 if(!window.GoldyAccount?.state?.()?.uid||(!authPending&&(memoryEditorBridge||activeSource()!=='Cloud'))||cloudBusy||cloudWriting||memoryRecordBusy)return;
 if(authPending&&Date.now()>authDeadline){authPending=false;return}if(!authPending&&(sessionStatus==='authorization_required'||Date.now()<retryAfter))return;
 const was=connected();
 try{await recoverDrive();if(authPending){authPending=false;close();if(memoryEditorBridge)memoryReply('goldy-memory-editor-authorized',{owner:driveOwner()})}if(!memoryEditorBridge&&!was){await refreshCloud()}}catch{retryAfter=Date.now()+60000}
}
for(const ev of ['goldy:account-settled','goldy:account-state'])window.addEventListener(ev,()=>{checkDriveOwner();void reconnectVisible()});
window.addEventListener('storage',e=>{if(e.key==='goldy.drive.disconnect:'+driveOwner()){sessionClient.reset();restoreJob=null;authPending=false;driveBoundOwner=null;clearBinding();render()}});
for(const ev of ['online','focus','pageshow'])window.addEventListener(ev,()=>void reconnectVisible());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void reconnectVisible()});
setInterval(()=>{if(!document.hidden)void reconnectVisible()},15000);
const driveLogo='<svg class="drive-provider-logo" viewBox="0 0 48 48" aria-hidden="true"><path d="M16 5h15l16 28H32Z" fill="#FFCA28"/><path d="M16 5 1 32l8 13 16-28Z" fill="#1FA463"/><path d="M9 45h30l8-13H17Z" fill="#4285F4"/></svg>';
function showDriveAuthorization(){
 show('<section class="drive-bind-panel">'+title('Google Drive')+'<p>'+at('现有长期授权不可恢复。仅需确认一次原 Google 账号，权限保持不变。','Existing long-term grant unavailable. Confirm the original Google account once; scopes stay unchanged.')+'</p><button type="button" class="drive-bind-provider" data-act="authorize">'+driveLogo+'<span>Google Drive</span></button></section>');
}
async function connectDialog(){
 if(connected())return show(title('网盘绑定')+'<p>Google Drive · '+esc(cloudAccount)+'</p>'+btn('解除绑定','disconnect'));
 try{await recoverDrive({interactive:true});return show(title('网盘绑定')+'<p>Google Drive · '+esc(cloudAccount)+'</p>'+btn('解除绑定','disconnect'))}catch(e){if(e.code!=='authorization_required')toast(e.message||'网盘暂不可用，请重试')}
}
function loadGIS(){
 if(globalThis.google?.accounts?.oauth2){oauthReady=true;return Promise.resolve()}
 if(!gisPromise)gisPromise=new Promise((resolve,reject)=>{const sdk=document.createElement('script');sdk.src='https://accounts.google.com/gsi/client';sdk.async=true;const fail=()=>{sdk.remove();gisPromise=null;oauthReady=false;reject(Error('Google 授权组件加载失败'))};sdk.onload=()=>{if(!globalThis.google?.accounts?.oauth2)return fail();oauthReady=true;resolve()};sdk.onerror=fail;document.head.append(sdk)});
 return gisPromise;
}
function clearBinding(){bindingEpoch++;scopedDrive=null;libraryDriveId='';libraryUnread=false;libraryRevisions={};goldySystemFolderIds=new Set();goldyDriveRootId='root';token='';tokenUntil=0;cloudAccount='';cloud=[];cloudFiles=[];cloudFolders=[];cloudAlbumNames.clear();cloudFilesReady=false;if(fileSource==='Cloud'){fileFolder='';fileReset()}}
async function authorizeDrive(){
 if(driveAuthorizing)return;driveAuthorizing=true;const owner=checkDriveOwner();
 try{
  const data=await sessionClient.request('start',{hint:driveHint(owner)});
  if(owner!==driveOwner())throw Error('Goldy Account changed');
  const url=new URL(data.url);if(url.origin!=='https://accounts.google.com'||url.pathname!=='/o/oauth2/v2/auth')throw Error('Invalid authorization URL');
  authPending=true;authDeadline=Date.now()+600000;
  show(title('Google Drive')+'<p>'+at('请打开 Google 确认原账号，完成后返回这里。','Open Google and confirm the original account, then return here.')+'</p><p><a target="_blank" rel="noopener noreferrer" href="'+esc(url.href)+'">'+at('继续 Google 授权','Continue to Google')+'</a></p>'+btn(at('检查连接','Check connection'),'cloudrefresh'));
 }finally{driveAuthorizing=false}
}
async function driveFetch(path){const t=token,epoch=bindingEpoch;if(!t||Date.now()>=tokenUntil)throw Error('网盘连接需要恢复，请重试当前操作');const r=await fetch('https://www.googleapis.com/drive/v3/'+path,{headers:{Authorization:'Bearer '+t},cache:'no-store',credentials:'omit',redirect:'error'});if(epoch!==bindingEpoch||t!==token||driveBoundOwner!==driveOwner())throw Error('网盘连接已变更');if(r.status===401){tokenUntil=0;throw Error('网盘连接需要恢复，请重试当前操作')}if(!r.ok)throw Error('网盘读取失败（'+r.status+'）');return r}
async function driveJSON(path){return (await driveFetch(path)).json()}
async function cloudBlob(id){if(!connected())throw Error('请先绑定网盘');if(memoryLibrary){if(!scopedDrive)throw Error('Library not initialized');await scopedDrive.verifyFile(id)}return (await driveFetch('files/'+encodeURIComponent(id)+'?alt=media')).blob()}
// Explicit file operations; no background upload or deletion.
let cloudWriting=false, cloudPick=null, cloudEdit=null, cloudAlbumNames=new Map(),scopedDrive=null,libraryDriveId='',libraryUnread=false,libraryRevisions={};
const GOLDY_SYSTEM_FOLDERS=[
 {id:'drive',name:'Drive'},
 {id:'memory',name:'Memory'},
 {id:'english',name:'English'},
 {id:'ledger',name:'Ledger'},
 {id:'period',name:'Period'},
 {id:'marketing',name:'Marketing'},
 {id:'destiny',name:'Destiny'}
];
let goldySystemFolderIds=new Set(),goldyDriveRootId='root';
function isGoldySystemFolder(id){return !!id&&goldySystemFolderIds.has(id)}
function systemFolderQuery(key,value){return new URLSearchParams({q:"trashed = false and mimeType = 'application/vnd.google-apps.folder' and appProperties has { key='"+key+"' and value='"+value+"' }",fields:'files(id,name,parents,starred,appProperties,description)',pageSize:'100'}).toString()}
async function listGoldySystemFolders(key,value){return (await driveJSON('files?'+systemFolderQuery(key,value))).files||[]}
async function ensureGoldySystemFolders(ctx){
 assertCloudContext(ctx);
 const rootInfo=await driveJSON('files/root?fields=id');
 const rootId=String(rootInfo?.id||'');
 if(!rootId)throw Error(at('无法确认 Google Drive 根目录','Could not identify the Google Drive root'));
 goldyDriveRootId=rootId;
 goldySystemFolderIds=new Set();
 for(const spec of GOLDY_SYSTEM_FOLDERS){
  let matches=await listGoldySystemFolders('goldySystemRole','app:'+spec.id);
  if(!matches.length&&spec.id==='memory')matches=await listGoldySystemFolders('goldyMemoryRole','root');
  if(matches.length>1)throw Error(at('检测到重复的系统应用文件夹：','Duplicate system app folder detected: ')+spec.name);
  let folder=matches[0];
  if(folder&&(!folder.parents||!folder.parents.includes(rootId)))throw Error(at('系统文件夹位置异常，已停止自动处理：','System folder is outside the Drive root: ')+spec.name);
  if(!folder){
   folder=await cloudWriteRequest(ctx,cloudApi+'?fields='+encodeURIComponent(cloudFields),'POST',JSON.stringify({name:spec.name,mimeType:'application/vnd.google-apps.folder',parents:[rootId],starred:true,description:'系统数据，请勿删除 / System data — do not delete',appProperties:{goldySystemRole:'app:'+spec.id,goldySystemVersion:'1'}}));
  }else if(folder.starred!==true||folder.description!=='系统数据，请勿删除 / System data — do not delete'||folder.appProperties?.goldySystemRole!=='app:'+spec.id){
   folder=await cloudPatch(ctx,folder.id,{starred:true,description:'系统数据，请勿删除 / System data — do not delete',appProperties:{...(folder.appProperties||{}),goldySystemRole:'app:'+spec.id,goldySystemVersion:'1'}});
  }
  goldySystemFolderIds.add(folder.id);
 }
}
function librarySeenKey(){return 'aiSeenV1:'+JSON.stringify([driveOwner(),libraryDriveId,scopedDrive?.aiId])}
function markLibrarySeen(){if(!memoryLibrary||!connected()||!cloudFilesReady||!scopedDrive)return;save(librarySeenKey(),libraryRevisions);libraryUnread=false}
async function refreshMemoryLibrary(){
 if(!connected()){await recoverDrive();}if(cloudBusy)return;cloudBusy=true;const ctx=cloudContext();cloudFilesReady=false;
 try{let snapshot;if(!scopedDrive){const owner=driveOwner();const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(owner));assertCloudContext(ctx);const key=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
  const candidate=createMemoryScope({uid:owner,ownerKey:key,assertSession:()=>assertCloudContext(ctx),read:driveJSON,create:()=>{throw Error('Pilot requires existing Memory and AI folders; no folder creation')}});
  snapshot=await candidate.initialize();assertCloudContext(ctx);scopedDrive=candidate
 }else snapshot=await scopedDrive.refresh();
 assertCloudContext(ctx);const important=new Set(load('fileImportantV1:'+cloudAccount,[]));cloudFolders=snapshot.folders;
 cloudFolders.sort((a,b)=>a.id===snapshot.aiId?-1:b.id===snapshot.aiId?1:0);const names=new Map(cloudFolders.map(f=>[f.id,f.name]));cloudFiles=snapshot.files.map(x=>({id:x.id,name:x.name,type:x.mimeType,size:Number(x.size)||0,date:Date.parse(x.modifiedTime)||0,starred:!!x.starred,parents:x.parents||[],groups:(x.parents||[]).map(id=>names.get(id)).filter(Boolean),important:important.has(x.id)}));cloud=cloudFiles.filter(media);
 libraryRevisions=aiRevisions(snapshot);libraryUnread=aiHasUpdates(libraryRevisions,load(librarySeenKey(),{}));cloudFilesReady=true;
 if(fileFolder&&!fileFolderRows().some(f=>f.id===fileFolder))fileFolder='';render();
 }catch(e){cloudFiles=[];cloudFolders=[];cloud=[];cloudFilesReady=false;render();throw e}finally{cloudBusy=false}
}

function cloudContext(){if(!connected())throw Error(at('请先绑定网盘','Connect Google Drive first'));return {epoch:bindingEpoch,token,account:cloudAccount}}
function assertCloudContext(ctx){if(!connected()||ctx.epoch!==bindingEpoch||ctx.token!==token||ctx.account!==cloudAccount)throw Error(at('网盘连接已变更，请重新操作','Drive connection changed; retry explicitly'))}
function remoteParent(){if(memoryLibrary&&!scopedDrive)throw Error('Library not initialized');return fileFolder.startsWith('remote:')?fileFolder.slice(7):memoryLibrary?scopedDrive.rootId:'root'}
const cloudFields='id,name,parents,trashed,starred,appProperties,description',cloudApi='https://www.googleapis.com/drive/v3/files';
async function cloudWriteRequest(ctx,url,method,body,contentType='application/json',conditional={}){
 assertCloudContext(ctx);if(!memoryEditorBridge||!memoryRecordBusy)throw Error('Isolated preview: only the single Memory test record may be written');
 const r=await fetch(url,{method,headers:{Authorization:'Bearer '+ctx.token,'Content-Type':contentType,...conditional},body,cache:'no-store',credentials:'omit',redirect:'error'});
 assertCloudContext(ctx);
 if(r.status===401){tokenUntil=0;throw Error(at('网盘连接需要恢复，请重试当前操作','Drive session needs recovery; retry explicitly'))}
 if(!r.ok)throw Error(at('Google Drive 写入失败','Google Drive write failed')+' ('+r.status+')');
 const result=await r.json();assertCloudContext(ctx);if(!result.id)throw Error('Google Drive did not return a file ID');return result
}
async function cloudPatch(ctx,id,patch,extra={}){
 if(memoryLibrary){if(!scopedDrive)throw Error('Library not initialized');await scopedDrive.verifyFile(id);if(extra.addParents)await scopedDrive.verifyParent(extra.addParents);assertCloudContext(ctx)}
 return cloudWriteRequest(ctx,cloudApi+'/'+encodeURIComponent(id)+'?'+new URLSearchParams({fields:cloudFields,...extra}),'PATCH',JSON.stringify(patch))
}
async function cloudCreateFolder(ctx,name,parent){
 if(memoryLibrary){if(!scopedDrive)throw Error('Library not initialized');if(parent!==scopedDrive.rootId)throw Error(at('请在全部文件中创建文件夹','Create folders from All files'));await scopedDrive.verifyParent(parent);assertCloudContext(ctx)}
 return cloudWriteRequest(ctx,cloudApi+'?fields='+encodeURIComponent(cloudFields),'POST',JSON.stringify({name,mimeType:'application/vnd.google-apps.folder',parents:[parent]}))
}

/* Shared Memory editor RPC. No OAuth tokens or Google account credentials leave this frame. */
let memoryRecordSnapshot=null, memoryRecordBusy=false;
const pilotIdKey=()=> 'goldy.pilot1648.testnote.'+driveOwner();
function pilotRecordId(){return localStorage.getItem(pilotIdKey())||''}
function allowPilotRecord(n,first=false){if(!n?.id?.startsWith('dot1648-'))throw Error('Only isolated test note permitted');let id=pilotRecordId();if(!id&&first){localStorage.setItem(pilotIdKey(),n.id);id=n.id}if(id!==n.id)throw Error('Only one test note permitted');}
const memoryReply=(type,data={})=>{if(memoryEditorBridge&&parent!==window)parent.postMessage({type,...data},location.origin)};
function memoryRecordOwner(){return driveOwner()}
function validateMemoryRecord(n){if(!n||typeof n!=='object'||! /^[a-zA-Z0-9_-]{1,128}$/.test(n.id)||typeof n.text!=='string'||!Number.isFinite(n.created)||!Number.isFinite(n.updated)||JSON.stringify(n).length>1000000)throw Error('Invalid memory record');return n}
async function readMemoryRecords(known=[]){
 const ctx=cloudContext();if(!scopedDrive||!cloudFilesReady)throw Error('Library not ready');
 const snap=scopedDrive.snapshot();const found=snap.files.filter(x=>x.parents?.includes(snap.rootId)&&x.appProperties?.goldyMemoryRecord===pilotRecordId()&&x.mimeType==='application/json');
 if(found.length>500)throw Error('Memory library exceeds current 500-record read limit');
 const records=[];const seen=new Set();const knownMap=new Map((Array.isArray(known)?known:[]).slice(0,500).map(x=>[x.id,x]));
 for(const f of found){const k=knownMap.get(f.appProperties.goldyMemoryRecord);if(!k?.dirty&&k?.fileId===f.id&&k.version===String(f.version??f.modifiedTime??''))continue;await scopedDrive.verifyFile(f.id);assertCloudContext(ctx);const n=validateMemoryRecord(await driveJSON('files/'+encodeURIComponent(f.id)+'?alt=media'));if(n.id!==f.appProperties.goldyMemoryRecord||seen.has(n.id))throw Error('Duplicate or invalid record identity');seen.add(n.id);records.push({...n,_driveId:f.id,_driveVersion:String(f.version??f.modifiedTime??'')})}
 const deleted=[];const present=found.map(f=>f.appProperties.goldyMemoryRecord);
 for(const k of knownMap.values()){if(present.includes(k.id)||!k.fileId)continue;try{await scopedDrive.verifyParent(snap.rootId);assertCloudContext(ctx);const f=await driveJSON('files/'+encodeURIComponent(k.fileId)+'?fields=id,version,modifiedTime,parents,trashed,appProperties,mimeType');assertCloudContext(ctx);if(f.id===k.fileId&&f.trashed===true&&f.parents?.length===1&&f.parents[0]===snap.rootId&&f.appProperties?.goldyMemoryRecord===k.id&&f.mimeType==='application/json')deleted.push({id:k.id,fileId:k.fileId,version:String(f.version??f.modifiedTime??'')})}catch{}}
 assertCloudContext(ctx);memoryRecordSnapshot=records;return {records,present,deleted};
}
async function writeMemoryRecord(n){
 validateMemoryRecord(n);allowPilotRecord(n,true);const ctx=cloudContext();if(!scopedDrive||!cloudFilesReady||cloudBusy||cloudWriting||memoryRecordBusy)throw Error('Cloud library busy or not ready');
 memoryRecordBusy=true;
 try{
 const snap=await scopedDrive.refresh();assertCloudContext(ctx);const matches=snap.files.filter(f=>f.parents?.includes(snap.rootId)&&f.appProperties?.goldyMemoryRecord===n.id);
 if(matches.length>1)throw Error('Duplicate memory record');
 const old=matches[0];if(old){await scopedDrive.verifyFile(old.id);if(n._driveId!==old.id||String(old.version??old.modifiedTime??'')!==n._driveVersion)throw Error('Cloud record changed; refresh before editing')}else if(n._driveId)throw Error('Cloud record no longer exists');
 await scopedDrive.verifyParent(snap.rootId);assertCloudContext(ctx);
 let conditional={};if(old){const r=await driveFetch('files/'+encodeURIComponent(old.id)+'?fields=id,version,modifiedTime,parents,trashed,appProperties');const meta=await r.json();assertCloudContext(ctx);const etag=r.headers.get('etag');if(!etag||meta.trashed||meta.parents?.length!==1||meta.parents[0]!==snap.rootId||meta.appProperties?.goldyMemoryRecord!==n.id||String(meta.version??meta.modifiedTime??'')!==n._driveVersion)throw Error('Conditional write unavailable or cloud record changed');conditional={'If-Match':etag}}
 const record={...n};delete record._driveId;delete record._driveVersion;
 const label=String(n.document?.title||n.text).replace(/[\x00-\x1f]/g,' ').slice(0,80)||'Memory';
 const metadata=old?{name:label+'.json'}:{name:label+'.json',mimeType:'application/json',parents:[snap.rootId],appProperties:{goldyMemoryRecord:n.id}};
 const boundary='goldy_'+crypto.randomUUID(),body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(metadata)+'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n'+JSON.stringify(record)+'\r\n--'+boundary+'--\r\n']);
 const result=await cloudWriteRequest(ctx,'https://www.googleapis.com/upload/drive/v3/files'+(old?'/'+encodeURIComponent(old.id):'')+'?uploadType=multipart&fields=id,version,modifiedTime',old?'PATCH':'POST',body,'multipart/related; boundary='+boundary,conditional);
 assertCloudContext(ctx);const fresh=await scopedDrive.refresh();assertCloudContext(ctx);const verified=fresh.files.find(f=>f.id===result.id&&f.parents?.includes(fresh.rootId)&&f.appProperties?.goldyMemoryRecord===record.id);if(!verified)throw Error('Drive write not confirmed');await scopedDrive.verifyFile(result.id);const actual=validateMemoryRecord(await driveJSON('files/'+encodeURIComponent(result.id)+'?alt=media'));assertCloudContext(ctx);const stable=x=>JSON.stringify(Object.keys(x).sort().map(k=>[k,x[k]]));if(stable(actual)!==stable(record))throw Error('Drive write does not match saved record');const saved={...actual,_driveId:result.id,_driveVersion:String(verified.version??verified.modifiedTime??'')};cloudFilesReady=false;
 return saved;
 }finally{memoryRecordBusy=false}
}
async function trashMemoryRecord(n){
 validateMemoryRecord(n);allowPilotRecord(n);const ctx=cloudContext();if(!scopedDrive||!cloudFilesReady||cloudBusy||cloudWriting||memoryRecordBusy)throw Error('Cloud library busy or not ready');
 if(typeof n._driveId!=='string'||! /^[a-zA-Z0-9_-]{1,250}$/.test(n._driveId)||!n._driveVersion)throw Error('Delete pending: file identity unknown');
 memoryRecordBusy=true;
 try{const snap=await scopedDrive.refresh();assertCloudContext(ctx);const fileId=n._driveId;
 const verify=async()=>{await scopedDrive.verifyParent(snap.rootId);assertCloudContext(ctx);const r=await driveFetch('files/'+encodeURIComponent(fileId)+'?fields=id,version,modifiedTime,parents,trashed,appProperties,mimeType');const meta=await r.json();assertCloudContext(ctx);const version=String(meta.version??meta.modifiedTime??'');if(meta.id!==fileId||meta.mimeType!=='application/json'||meta.parents?.length!==1||meta.parents[0]!==snap.rootId||meta.appProperties?.goldyMemoryRecord!==n.id||!version)throw Error('Delete pending: file identity cannot be verified');return {meta,version,etag:r.headers.get('etag')}};
 const before=await verify();if(before.meta.trashed===true)return {id:n.id,fileId,version:before.version,trashed:true};
 if(before.meta.trashed!==false||!before.etag||before.version!==n._driveVersion)throw Error('Cloud record changed; refresh before deleting');
 await cloudWriteRequest(ctx,cloudApi+'/'+encodeURIComponent(fileId)+'?fields=id,trashed','PATCH',JSON.stringify({trashed:true}),'application/json',{'If-Match':before.etag});assertCloudContext(ctx);
 const after=await verify();if(after.meta.trashed!==true)throw Error('Drive trash not confirmed');
 cloudFilesReady=false;return {id:n.id,fileId,version:after.version,trashed:true};
 }finally{memoryRecordBusy=false}
}
if(memoryEditorBridge){
 window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='goldy-memory-editor-request')return;
 const d=e.data;const reply=(ok,data={})=>memoryReply('goldy-memory-editor-response',{requestId:d.requestId,ok,...data});
 run(async()=>{
 try{
 if(d.owner!==memoryRecordOwner()){try{await window.GoldyAccount?.whenReady?.()}catch{}if(d.owner!==memoryRecordOwner())throw Error('Account mismatch')}
 if(!connected()){if(cloudBusy||cloudWriting||memoryRecordBusy){reply(false,{code:'temporarily_unavailable',error:'Cloud operation still in progress'});return}try{await recoverDrive({interactive:!d.background})}catch(e){reply(false,{code:e.code==='authorization_required'?'auth':e.code||'temporarily_unavailable',error:e.message});return}}
 if(d.owner!==memoryRecordOwner())throw Error('Account mismatch');
 if(!cloudFilesReady){if(cloudBusy)throw Error('Cloud library loading');await refreshMemoryLibrary()}
 if(d.action==='connect'||d.action==='read'){await scopedDrive.refresh();reply(true,await readMemoryRecords(d.known));return}
 if(d.action==='save'){const record=await writeMemoryRecord(d.record);reply(true,{record});try{await refreshMemoryLibrary()}catch{}return}
 if(d.action==='trash'){const receipt=await trashMemoryRecord(d.record);reply(true,receipt);try{await refreshMemoryLibrary()}catch{}return}
 throw Error('Unsupported action');
 }catch(err){reply(false,{error:String(err?.message||err)})}
 });
 });
 modal.addEventListener('close',()=>memoryReply('goldy-memory-editor-dialog-closed'));
}

async function cloudUpload(ctx,file,parent){
 if(memoryLibrary){if(!scopedDrive)throw Error('Library not initialized');await scopedDrive.verifyParent(parent);assertCloudContext(ctx)}
 if(file.size>5*1024*1024){if(memoryLibrary)throw Error(at('本版单文件上传上限 5 MiB','This version supports files up to 5 MiB'));return cloudUploadLarge(ctx,file,parent)}
 const boundary='goldy_'+crypto.randomUUID(),type=/^[\w.+-]+\/[\w.+-]+$/.test(file.type)?file.type:'application/octet-stream';
 const metadata=JSON.stringify({name:file.name,mimeType:type,parents:[parent]});
 const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+metadata+'\r\n--'+boundary+'\r\nContent-Type: '+type+'\r\n\r\n',file,'\r\n--'+boundary+'--\r\n']);
 return cloudWriteRequest(ctx,'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields='+encodeURIComponent(cloudFields),'POST',body,'multipart/related; boundary='+boundary)
}
async function cloudUploadLarge(ctx,file,parent){
 const type=/^[\w.+-]+\/[\w.+-]+$/.test(file.type)?file.type:'application/octet-stream';
 async function request(url,method,headers,body){
  assertCloudContext(ctx);const r=await fetch(url,{method,headers:{Authorization:'Bearer '+ctx.token,...headers},body,cache:'no-store',credentials:'omit',redirect:'manual'});assertCloudContext(ctx);
  if(r.status===401){tokenUntil=0;throw Error(at('网盘连接需要恢复，请重试当前操作','Drive session needs recovery; retry explicitly'))}return r
 }
 const initial=await request('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields='+encodeURIComponent(cloudFields),'POST',{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':type,'X-Upload-Content-Length':String(file.size)},JSON.stringify({name:file.name,mimeType:type,parents:[parent]}));
 if(!initial.ok)throw Error(at('Google Drive 上传初始化失败','Drive upload initialization failed')+' ('+initial.status+')');
 const locationHeader=initial.headers.get('Location');if(!locationHeader)throw Error(at('浏览器未提供上传会话地址','Browser did not expose upload session URL'));
 const url=new URL(locationHeader);if(url.origin!=='https://www.googleapis.com'||url.pathname!=='/upload/drive/v3/files'||url.username||url.password||url.hash||url.searchParams.get('uploadType')!=='resumable'||!url.searchParams.get('upload_id'))throw Error(at('无效的上传会话','Invalid upload session'));
 let start=0,retries=0;const chunk=4*1024*1024;
 while(start<file.size){
  const end=Math.min(file.size,start+chunk);let r;
  try{r=await request(url.href,'PUT',{'Content-Type':type,'Content-Range':'bytes '+start+'-'+(end-1)+'/'+file.size},file.slice(start,end,type));if(r.status>=500)throw Error('Temporary upload failure')}
  catch(e){assertCloudContext(ctx);if(++retries>3)throw e;r=await request(url.href,'PUT',{'Content-Range':'bytes */'+file.size},new Blob([]))}
  if(r.status===200||r.status===201){const result=await r.json();assertCloudContext(ctx);if(!result.id)throw Error('Google Drive did not return a file ID');return result}
  if(r.status!==308)throw Error(at('Google Drive 上传失败','Drive upload failed')+' ('+r.status+')');
  const m=/^bytes=0-(\d+)$/.exec(r.headers.get('Range')||''),next=m?Number(m[1])+1:0;
  if(next<start||next>end||next>=file.size||next===start&&++retries>3)throw Error(at('上传进度无法确认，请重试','Upload progress cannot be verified; retry'));
  if(next>start)retries=0;start=next;
 }
 throw Error(at('未收到上传完成确认','Upload completion not confirmed'))
}

async function cloudMutation(ctx,fn,success){
 if(cloudWriting)throw Error(at('正在写入网盘','Drive write in progress'));
 assertCloudContext(ctx);cloudWriting=true;
 try{const result=await fn();assertCloudContext(ctx);cloudFilesReady=false;fileReset();close();if(activeSource()==='Cloud'){try{await refreshCloud()}catch(e){toast(at('写入成功；列表刷新失败','Write succeeded; refresh failed'));return result}}if(success)toast(success);return result}finally{cloudWriting=false}
}
function albumCloudParent(){if(!group||group===ALL_ALBUM||group==='个人收藏')return 'root';const matches=[...cloudAlbumNames].filter(([,name])=>name===group);if(matches.length!==1)throw Error(at('请重新选择云端相册','Select the cloud album again'));return matches[0][0]}
function pickCloudPhotos(){if(!connected())return restoreDriveOnGesture();if(cloudWriting)return;cloudPick={ctx:cloudContext(),parent:albumCloudParent()};picker.accept='image/*,video/*';picker.value='';close();picker.click()}
async function cloudResolveRoot(ctx){if(memoryLibrary&&scopedDrive)return scopedDrive.rootId;const r=await driveJSON('files/root?fields=id');return r.id}
async function cloudMoveToFolder(ids,folderId){if(!connected())return restoreDriveOnGesture();const ctx=cloudContext();let done=0;await cloudMutation(ctx,async()=>{for(const id of ids){const fresh=await driveJSON('files/'+encodeURIComponent(id)+'?fields=parents');const old=fresh.parents||[];if(old.includes(folderId))continue;await cloudPatch(ctx,id,{},{addParents:folderId,...(old.length?{removeParents:old.join(',')}:{})});done++}});selected.clear();selecting=false;await refreshCloud();toast(at('已归入云端相册','Moved to cloud album'))}
async function cloudMoveOut(ids){if(!connected())return restoreDriveOnGesture();const folderId=albumCloudParent();const ctx=cloudContext();const rootId=await cloudResolveRoot(ctx);if(!confirm(at('将选中的 '+ids.length+' 项移出当前云端相册？','Move '+ids.length+' selected items out of this cloud album?')))return;let done=0;await cloudMutation(ctx,async()=>{for(const id of ids){const fresh=await driveJSON('files/'+encodeURIComponent(id)+'?fields=parents');const old=fresh.parents||[];const next=old.filter(p=>p!==folderId);const extra={removeParents:folderId};if(!next.length)extra.addParents=rootId;await cloudPatch(ctx,id,{},extra);done++}});selected.clear();selecting=false;await refreshCloud();toast(at('已移出云端相册','Removed from cloud album'))}
async function cloudTrash(ids){if(!connected())return restoreDriveOnGesture();if(!ids.length)return toast(at('请先选择照片','Choose photos first'));if(!confirm(at('将选中的 '+ids.length+' 项移入 Google Drive 回收站？','Move '+ids.length+' selected items to Google Drive trash?')))return;const ctx=cloudContext();let done=0;try{await cloudMutation(ctx,async()=>{for(const id of ids){await cloudPatch(ctx,id,{trashed:true});done++}});selected.clear();selecting=false;await refreshCloud();toast(at('已移入云端回收站','Moved to Drive trash'))}catch(e){throw Error(at('已确认移入回收站 ','Confirmed trashed ')+done+'/'+ids.length+' · '+e.message)}}
async function cloudShare(ids){const xs=(connected()?cloud:[]).filter(x=>ids.includes(x.id));if(!xs.length)return toast(at('请先选择照片','Choose photos first'));return show(title(at('分享','Share'))+xs.map(x=>'<p><a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/open?id='+encodeURIComponent(x.id)+'">'+userText(x.name)+'</a></p>').join(''))}
function cloudAlbumRename(){const id=albumCloudParent();const folder=cloudFolders.find(f=>f.id===id);if(!folder)return;newName('修改相册名称','savealbumrename',folder.name)}
async function cloudSaveAlbumRename(){const id=albumCloudParent(),name=$('#newName')?.value.trim();if(!name)throw Error(at('请输入相册名称','Enter an album name'));const ctx=cloudContext();const updated=await cloudMutation(ctx,()=>cloudPatch(ctx,id,{name}),at('已修改云端相册名称','Drive folder renamed'));const idx=cloudFolders.findIndex(f=>f.id===id);if(idx>=0)cloudFolders[idx]={...cloudFolders[idx],name:updated.name};cloudAlbumNames.set(id,updated.name);for(const f of cloud)f.groups=(f.parents||[]).map(p=>cloudAlbumNames.get(p)).filter(Boolean);group=updated.name;close();await refreshCloud()}
async function albumCloudAction(a,v){
 if(!connected())return restoreDriveOnGesture();const ctx=cloudContext();
 if(a==='albumaddphotos'||a==='import')return pickCloudPhotos();
 if(a==='albumadd'){cloudEdit={ctx,mode:'album-folder',parent:'root'};return newName('新建相册','savealbum')}
 if(a==='savealbum'){const edit=cloudEdit,name=$('#newName')?.value.trim();if(!name||!edit||edit.mode!=='album-folder')throw Error(at('请输入相册名称','Enter an album name'));assertCloudContext(edit.ctx);const created=await cloudMutation(edit.ctx,()=>cloudCreateFolder(edit.ctx,name,edit.parent),at('已新建云端相册','Cloud album created'));const label=cloudAlbumNames.get(created.id);if(label&&tab==='Album'&&source==='Cloud'){group=label;view='按相册';render()}cloudEdit=null;return}
 if(a==='albumrename')return cloudAlbumRename();
 if(a==='savealbumrename')return cloudSaveAlbumRename();
 const xs=cloudDetailItems().filter(x=>['favorite','detailheart','trash','trashselected','detailtrash'].includes(a)?x.id===v||selected.has(x.id):selected.has(x.id));
 if(a==='detailshare')return cloudShare(xs.map(x=>x.id));
 if(['favorite','detailheart','favselected'].includes(a)){if(!xs.length)return;return cloudMutation(ctx,async()=>{for(const x of xs)await cloudPatch(ctx,x.id,{starred:a==='favselected'?true:!x.starred})},at('已更新云端收藏','Drive star updated'))}
 if(['trash','trashselected','detailtrash'].includes(a))return cloudTrash(xs.map(x=>x.id));
 return toast(at('此云端操作尚未开放','This cloud operation is not enabled'))
}
function openUploadProgress(total){
 const onCancel=e=>{e.preventDefault()};
 modal.addEventListener('cancel',onCancel);
 show(`<div class="upload-progress">
  <div class="up-spinner" aria-hidden="true"></div>
  <h2>${at('正在上传','Uploading')}</h2>
  <p class="up-count" id="upCount">${at('已上传','Uploaded')} 0 / ${total}</p>
  <div class="up-bar" aria-hidden="true"><div class="up-bar-fill" id="upFill" style="width:0%"></div></div>
  <p class="up-note">${at('上传需要一点时间，请勿关闭页面','Uploading takes a moment; please keep this page open')}</p>
 </div>`);
 const handle={done:0,total,
  tick(){handle.done++;const c=$('#upCount'),f=$('#upFill');const p=total?Math.min(100,Math.round(handle.done/total*100)):100;if(c)c.textContent=at('已上传','Uploaded')+' '+handle.done+' / '+total;if(f)f.style.width=p+'%'},
  release(){modal.removeEventListener('cancel',onCancel)}};
 return handle
}
function pickCloudFiles(){if(!connected())return restoreDriveOnGesture();if(cloudWriting)return;cloudPick={ctx:cloudContext(),parent:remoteParent()};picker.accept='';picker.value='';close();picker.click()}
async function uploadCloudFiles(files,pick){
 if(!files.length||cloudWriting)return;assertCloudContext(pick.ctx);
 if(memoryLibrary&&files.some(f=>f.size>5*1024*1024))throw Error(at('本版单文件上传上限 5 MiB；本次未上传','5 MiB per file limit; nothing uploaded'));
 const quality=await chooseBatchQuality(files,true);if(quality===null)return;assertCloudContext(pick.ctx);
 let done=0;
 const progress=openUploadProgress(files.length);
 try{
  await cloudMutation(pick.ctx,async()=>{for(const original of files){assertCloudContext(pick.ctx);const f=await optimizePhoto(original,quality);await cloudUpload(pick.ctx,f,pick.parent);done++;progress.tick()}},at('已上传 ','Uploaded ')+files.length);
  progress.release();
 }
 catch(e){progress.release();close();cloudFilesReady=false;if(connected()&&pick.ctx.epoch===bindingEpoch&&tab==='Cloud'&&fileSource==='Cloud')try{await refreshCloud()}catch{};throw Error(at('已确认上传 ','Confirmed uploads ')+done+'/'+files.length+' · '+e.message)}
}
function remoteFileMenu(x){return btn(at('重命名','Rename'),'file-cloud-rename',x.id)+btn(at('移动','Move'),'file-cloud-move',x.id)+btn(x.starred?at('取消收藏','Unstar'):at('收藏','Star'),'file-cloud-star',x.id)}
function cloudEditDialog(mode,id){
 const x=cloudFiles.find(x=>x.id===id),folder=cloudFolders.find(x=>x.id===id);if(mode==='rename'&&!x)return;if(mode==='folder-rename'&&!folder)return;cloudEdit={ctx:cloudContext(),id,mode};
 if(mode==='rename'||mode==='folder-rename')show(title(at('重命名','Rename'))+'<input id="cloudEditName" maxlength="240" value="'+esc((x||folder).name)+'">'+btn(at('保存','Save'),'file-cloud-edit-save','','primary'));
 else show(title(at('移动','Move'))+'<select id="cloudEditParent"><option value="root">'+at('我的云端硬盘','My Drive')+'</option>'+cloudFolders.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('')+'</select>'+btn(at('确认','Confirm'),'file-cloud-edit-save','','primary'))
}
async function cloudEditSave(){
 const edit=cloudEdit;if(!edit)return;assertCloudContext(edit.ctx);const x=cloudFiles.find(x=>x.id===edit.id);if(edit.mode==='rename'||edit.mode==='folder-rename'){if(edit.mode==='folder-rename'&&isGoldySystemFolder(edit.id)&&!cloudFolders.find(f=>f.id===edit.id)?.appProperties?.goldySystemRole?.includes('app:memory'))throw Error(at('系统文件夹受保护，不能改名','System folders are protected and cannot be renamed'));const target=edit.mode==='rename'?x:cloudFolders.find(f=>f.id===edit.id);if(!target)throw Error(at('对象已不在当前列表','Item no longer in list'));const name=$('#cloudEditName')?.value.trim();if(!name)throw Error(at('请输入名称','Enter a name'));if(name===target.name){close();return}await cloudMutation(edit.ctx,()=>cloudPatch(edit.ctx,edit.id,{name}),edit.mode==='rename'?at('已修改云端文件名','Drive file renamed'):at('已修改云端文件夹名称','Drive folder renamed'))}
 else if(edit.mode==='move'){const parent=$('#cloudEditParent')?.value;if(!parent||parent!=='root'&&!cloudFolders.some(f=>f.id===parent))throw Error(at('请选择有效文件夹','Choose a valid folder'));const fresh=await driveJSON('files/'+encodeURIComponent(x.id)+'?fields=parents');assertCloudContext(edit.ctx);const old=fresh.parents||[];const target=parent==='root'?(memoryLibrary?scopedDrive.rootId:(await driveJSON('files/root?fields=id')).id):parent;assertCloudContext(edit.ctx);if(old.includes(target)){close();return}await cloudMutation(edit.ctx,()=>cloudPatch(edit.ctx,x.id,{}, {addParents:target,...(old.length?{removeParents:old.join(',')}: {})}),at('已移动云端文件','Drive file moved'))}
 cloudEdit=null
}
async function refreshCloud(){
 if(memoryLibrary)return refreshMemoryLibrary();
 if(!connected()){await recoverDrive();}if(cloudBusy)return;cloudBusy=true;const epoch=bindingEpoch,wantFiles=tab==='Cloud'&&fileSource==='Cloud';
 try{
  let next='',all=[],folders=new Map();do{const p=new URLSearchParams({q:"trashed = false and mimeType = 'application/vnd.google-apps.folder'",fields:'nextPageToken,files(id,name,parents,starred,appProperties,description)',pageSize:'1000'});if(next)p.set('pageToken',next);const r=await driveJSON('files?'+p);if(epoch!==bindingEpoch)return;for(const f of r.files||[])folders.set(f.id,f);next=r.nextPageToken||''}while(next);
  const root=await driveJSON('files/root?fields=id');if(epoch!==bindingEpoch)return;goldyDriveRootId=root.id;goldySystemFolderIds=new Set([...folders.values()].filter(f=>String(f.appProperties?.goldySystemRole||'').startsWith('app:')&&f.parents?.includes(goldyDriveRootId)).map(f=>f.id));
  cloudFolders=[...folders.values()].map(f=>({id:f.id,name:f.name,parents:f.parents||[],starred:!!f.starred,appProperties:f.appProperties||{},description:f.description||'',protected:isGoldySystemFolder(f.id)}));const counts=new Map();for(const f of folders.values())counts.set(f.name,(counts.get(f.name)||0)+1);const reserved=new Set(['全部照片','个人收藏']);for(const [id,f] of folders)if(counts.get(f.name)>1||reserved.has(f.name))folders.set(id,{...f,name:f.name+' · '+id});
  next='';do{const p=new URLSearchParams({q:wantFiles?"trashed = false and mimeType != 'application/vnd.google-apps.folder'":"trashed = false and (mimeType contains 'image/' or mimeType contains 'video/')",fields:'nextPageToken,files(id,name,mimeType,size,modifiedTime,sha256Checksum,trashed,starred,parents,webViewLink)',pageSize:'1000'});if(next)p.set('pageToken',next);const r=await driveJSON('files?'+p);if(epoch!==bindingEpoch)return;all.push(...(r.files||[]));next=r.nextPageToken||''}while(next);
  cloudAlbumNames=new Map([...folders].map(([id,f])=>[id,f.name]));const read=all.map(x=>({id:x.id,name:x.name,type:x.mimeType,size:Number(x.size)||0,date:Date.parse(x.modifiedTime)||0,sha256:x.sha256Checksum||'',starred:!!x.starred,parents:x.parents||[],groups:(x.parents||[]).map(id=>cloudAlbumNames.get(id)).filter(Boolean)}));if(wantFiles){const ids=new Set(load('fileImportantV1:'+cloudAccount,[]));cloudFiles=read.map(x=>({...x,important:ids.has(x.id)}));cloudFilesReady=true;cloud=read.filter(media)}else cloud=read;render();toast(wantFiles?at('已读取 '+cloudFiles.length+' 项网络文件','Read '+cloudFiles.length+' network files'):'已读取 '+cloud.length+' 项云端媒体')
 }finally{cloudBusy=false;if(!wantFiles&&connected()&&tab==='Cloud'&&fileSource==='Cloud'&&!cloudFilesReady)run(refreshCloud)}
}
function previewBlob(f,label,video,back=''){const u=URL.createObjectURL(f);show(title(label,true)+'<div id="readOnlyPreview"></div>'+back);const el=document.createElement(video?'video':'img');el.src=u;el.controls=true;el.style.maxWidth='100%';$('#readOnlyPreview').append(el);const observer=new MutationObserver(()=>{if(!el.isConnected){URL.revokeObjectURL(u);observer.disconnect()}});observer.observe(modal,{childList:true,subtree:true});modal.addEventListener('close',()=>{URL.revokeObjectURL(u);observer.disconnect()},{once:true})}
async function cloudPreview(id,files=false){if(!connected()||activeSource()!=='Cloud')throw Error('请先绑定网盘');const x=cloud.find(v=>v.id===id),epoch=bindingEpoch;if(!x)return;const important=files?btn(cloudFiles.find(v=>v.id===id)?.important?at('取消重要','Unmark important'):at('标记重要','Mark important'),'file-remote-important',id)+remoteFileMenu(x):btn(x.starred?at('取消收藏','Unstar'):at('收藏','Star'),'favorite',id)+btn(at('移至回收站','Move to trash'),'trash',id,'danger');if(x.size>32*1024*1024||kind(x)==='videos'){show(title(x.name,true)+'<a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/open?id='+encodeURIComponent(id)+'">'+t('在 Google Drive 打开')+'</a>'+important);return}const b=await cloudBlob(id);if(epoch!==bindingEpoch||!connected()||activeSource()!=='Cloud')return;previewBlob(b,x.name,false,btn('下载 / 导出','download',id)+important)}
async function scanVerified(){if(activeSource()!=='Cloud'||!connected())throw Error('只有已绑定的云端页面可以识别已备份副本');const epoch=bindingEpoch;show(title('识别本地已有照片')+'<p>正在核对云端文件和本地浏览器副本…</p>');const matches=[],remote=cloud.filter(x=>x.sha256);for(const x of items.filter(v=>isLive(v)&&media(v))){if(epoch!==bindingEpoch||!connected())throw Error('网盘连接已变更');let possible=remote.filter(y=>y.size===x.size);if(!possible.length)continue;let h=await digest(x);for(const y of possible.filter(y=>y.sha256.toLowerCase()===h)){const fresh=await driveJSON('files/'+encodeURIComponent(y.id)+'?fields=id,trashed,size,sha256Checksum');if(!fresh.trashed&&Number(fresh.size)===x.size&&fresh.sha256Checksum?.toLowerCase()===h){matches.push(x);break}}}if(epoch!==bindingEpoch||!connected()||activeSource()!=='Cloud')throw Error('网盘连接已变更');show(title('已核实的浏览器副本')+'<p>发现 '+matches.length+' 项内容完全一致，共 '+fmt(matches.reduce((n,x)=>n+x.size,0))+'。</p>'+matches.map(x=>'<p>'+userText(x.name)+'</p>').join('')+'<p class="notice">仅核实已经导入本软件的副本，不代表已扫描手机全部照片。网页版无法安全删除系统原图，本版不自动删除任何照片。</p>')}
function localSyncDialog(){show(title('读取本地照片')+'<p>本地照片与云端照片独立。本入口只临时读取你选择的文件，不上传、不写入浏览器数据库、不复制原件。</p>'+(typeof window.showDirectoryPicker==='function'?btn('选择整个照片文件夹','localfolder','','primary')+'<p>支持的浏览器可一次读取整个文件夹及子文件夹。</p>':'<p class="notice">iPhone 网页无法获得系统相册持续访问权限。真正的自动同步须安装 iOS 原生版；原生版尚未发布。系统照片选择器可能从 iCloud 下载原件，网页无法保证此过程零流量。</p>')+btn('选择多张照片（临时查看）','localpick')+(localRefs.length?btn('查看本次已读取的照片','localrefs'):'')+'<p class="muted">仅本次网页会话有效；不等于自动同步。云端照片及主动上传是独立功能，本次不接入。</p>')}
function localRefView(){let count=localRefs.length,max=Math.max(0,Math.ceil(count/40)-1);localRefPage=Math.min(max,Math.max(0,localRefPage));show(title('本地照片 · 临时读取')+'<p>'+count+' 项 · 未上传、未复制</p><div class="row">'+btn('上一页','localprev')+btn('下一页','localnext')+(localRefFolder?btn('刷新文件夹','localrescan'):'')+'</div>'+localRefs.slice(localRefPage*40,(localRefPage+1)*40).map((f,i)=>'<div class="listitem"><div class="grow">'+userText(f.name)+'</div>'+btn('查看','localrefview',String(localRefPage*40+i))+'</div>').join('')+'<p>'+ (localRefPage+1)+' / '+(max+1)+'</p>')}
function isMediaFile(f){return /^(image|video)\//.test(f.type)||/\.(heic|heif|jpg|jpeg|png|gif|webp|avif|mov|mp4|m4v|webm)$/i.test(f.name)}
async function readFolder(handle){const list=[];async function walk(dir){for await(const h of dir.values()){if(h.kind==='directory')await walk(h);else{const f=await h.getFile();if(isMediaFile(f))list.push(f)}}}await walk(handle);localRefs=list;localRefPage=0;localRefFolder=handle;localRefView()}
async function localFolder(){if(typeof window.showDirectoryPicker!=='function')return localSyncDialog();try{const h=await window.showDirectoryPicker({mode:'read'});await readFolder(h)}catch(e){if(e.name!=='AbortError')throw e}}
function localPick(){const input=document.createElement('input');input.type='file';input.multiple=true;input.accept='image/*,video/*';input.addEventListener('change',()=>{localRefs=[...input.files].filter(isMediaFile);localRefFolder=null;localRefPage=0;localRefView()},{once:true});input.click()}
function localRefPreview(i){const f=localRefs[i];if(f)previewBlob(f,f.name,f.type.startsWith('video/')||/\.(mov|mp4|m4v|webm)$/i.test(f.name),btn('返回照片列表','localrefs'))}
function backupSettings(){return previewNotice('云备份暂未开放')}
async function backup(){return previewNotice('云备份暂未开放')}
async function autoBackup(){}
const pendingCloud=new Set(['cloudfavorites','backupall','backupone','backupselected','backupcategory','backupsettings','saveprefs','history','cloudtolocal','downloadselected']);
const pendingAccount=new Set(['auth','login','register','reset','logout']);
function previewNotice(name){show(title(name)+'<p class="notice">首版暂未开放此功能。资料仅保存在当前浏览器，不会上传到云端。</p>');}
async function act(a,v=''){if(!['close','connect','authorize','cloudrefresh'].includes(a))return;if(memoryLibrary&&!a.startsWith('file-')&&!['close','connect','authorize','disconnect','cloudrefresh','download'].includes(a))return;if(a.startsWith('file-')){if(tab!=='Cloud')return;return fileAct(a,v)}if(tab==='Album'&&source==='Cloud'&&['albumadd','albumaddphotos','import','sort','auto-sort-open','detailshare','detailremove','detailtrash','detailheart','detailrename','albumrename','savealbum','savealbumrename','trash','trashselected','favorite','favselected'].includes(a))return albumCloudAction(a,v);if(a.startsWith('auto-sort-'))return autoSortAct(a,v);if(a==='tab'||a==='source')autoSortPage=false;if(a.startsWith('backup-'))return backupAct(a,v);if(pendingCloud.has(a))return previewNotice('云端暂未开放');if(pendingAccount.has(a))return previewNotice('账户登录暂未开放');switch(a){case 'photo-settings':await photoSettings();break;case 'profile-account':profileAction('account');break;case 'profile-language':profileAction('language');break;case 'profile-share':profileAction('share');break;case 'profile-install':profileAction('install');break;case 'profile-lang':if(['zh','en'].includes(v)){close();window.GoldyOnboarding?.setLanguage(v)}break;case 'close':if(cropSaving||backupBusy)break;backupPrepared=restorePrepared=null;if(cropSession)disposeCrop();if(trashDecision){finishTrashDecision(false);break}if(!importBusy)close();break;case 'tab':if(v==='Album'&&photoGuidePending)requestAnimationFrame(maybeStartPhotoGuide);bpResetDetail();detailId=null;backupSection='';backupAlbum='';tab=v;save('tab',v);category=group=query='';selected.clear();selecting=false;render();if(activeSource()==='Cloud'){if(connected())await refreshCloud();else restoreDriveOnGesture()}break;case 'source':if(v==='Local'&&photoGuidePending)requestAnimationFrame(maybeStartPhotoGuide);detailId=null;if(tab==='Cloud'){tab='Album';save('tab',tab)}source=v;save('source',v);group=query='';selected.clear();selecting=false;render();if(source==='Cloud'){if(connected()&&!cloud.length)await refreshCloud();else if(!connected())restoreDriveOnGesture()}break;case 'view':if(v==='按时间'&&view===v){dateAscending=!dateAscending;save('albumDateAscendingV1',dateAscending)}detailId=null;selected.clear();selecting=false;view=v;save('view',v);group='';render();break;case 'group':group=v;if(v===ALL_ALBUM||albums.includes(v)||(activeSource()==='Cloud'&&[...cloudAlbumNames.values()].includes(v))){view='按相册';save('view',view);query=''}detailId=null;selected.clear();selecting=false;render();break;case 'category':category=v;group='';render();break;case 'search':$('#searchButton').click();break;case 'import':if(activeSource()==='Cloud'){if(connected())await refreshCloud();else connectDialog()}else chooseImport(v);break;case 'photo-guide':photoGuideAct(v);break;case 'paste-photos':await pastePhotos();break;case 'import-history':if(!importBusy)showImportHistory();break;case 'import-trash-yes':finishTrashDecision(true);break;case 'import-trash-no':finishTrashDecision(false);break;case 'select':selecting=!selecting;selected.clear();render();break;case 'selectall':{let list=source==='Cloud'?cloudDetailItems():visible().filter(media).filter(x=>!group||group==='全部照片'||(group==='个人收藏'?favorite(x,source):(x.groups||[]).includes(group))).filter(x=>view!=='视频'||kind(x)==='videos').filter(x=>view!=='收藏'||favorite(x,source));selected=new Set(list.map(x=>x.id));render();break}case 'openitem':{let x=current(v);if(localGallery()&&x){if(selecting)toggleDetailPick(v);else openDetail(v);break}if(selecting&&tab==='Album'){selected.has(v)?selected.delete(v):selected.add(v);render()}else await showItem(x,activeSource());break}case 'gridback':case 'gridclose':{selected.clear();selecting=false;if(group||a==='gridclose'){group='';view='按相册';save('view',view)}render();window.scrollTo(0,0);queueShortcutHeaderTop();break}case 'detailshare':shareRecords(detailId?items.filter(x=>x.id===detailId&&!x.deleted):detailItems().filter(x=>selected.has(x.id)));break;case 'detailback':case 'detailclose':closeDetail();break;case 'detailcrop':openCrop();break;case 'crop-reset':if(!cropSaving)cropSession?.editor.reset();break;case 'crop-save':await saveCrop();break;case 'detailpick':toggleDetailPick(v);break;case 'detailrename':detailRename(v);break;case 'detailsavename':await saveDetailName(v);break;case 'detailall':{const xs=source==='Cloud'?cloudDetailItems():detailItems();if(xs.length&&xs.every(x=>selected.has(x.id))){selected.clear();selecting=false}else{selected=new Set(xs.map(x=>x.id));selecting=selected.size>0}render();break}case 'detailheart':{const x=items.find(y=>y.id===v&&!y.deleted);if(x)await guardedSortWrite(x.id,{favorite:!x.favorite},{favorite:!!x.favorite});render();break}case 'detailremove':{const ids=detailId?[detailId]:(source==='Cloud'?cloudDetailItems():detailItems()).filter(x=>selected.has(x.id)).map(x=>x.id);if(source==='Cloud'){if(!cloudAlbumEditable())break;if(ids.length)await cloudMoveOut(ids);else toast('请先选择照片');break}if(!customAlbum())break;if(ids.length)await detailRemove(ids);else toast('请先选择照片');break}case 'detailtrash':{const ids=detailId?[detailId]:detailItems().filter(x=>selected.has(x.id)).map(x=>x.id);if(ids.length){if(confirm(t('将 '+ids.length+' 项移至软件回收站？')))await detailDelete(ids)}else quickSort.open({trash:true});break}case 'albumaddphotos':if(!importBusy&&localGallery()&&!detailId)openImportPicker('media','',customAlbum()?group:'');break;case 'albumrename':if(customAlbum())newName('修改相册名称','savealbumrename',group);break;case 'savealbumrename':await renameAlbum(v,$('#newName').value.trim());break;case 'albumadd':newName('新建相册','savealbum');break;case 'savealbum':{let n=$('#newName').value.trim();if(!n||albums.includes(n)||['全部照片','个人收藏'].includes(n))throw Error('请输入未使用的相册名称');addAlbum(n);close();view='按相册';group=n;query='';selecting=false;selected.clear();save('view',view);render();break}case 'newfolder':newName('新建文件夹','savefolder');break;case 'savefolder':{let n=$('#newName').value.trim(),f=load('folders',[]);if(!n||f.includes(n))throw Error('请输入未使用的文件夹名称');f.push(n);save('folders',f);close();render();break}case 'newcontact':show(title('新建联系人')+'<input id="contactName" placeholder="姓名"><input id="contactPhone" type="tel" placeholder="电话"><input id="contactEmail" type="email" placeholder="邮箱">'+btn('保存','savecontact','','primary'));break;case 'savecontact':{let n=$('#contactName').value.trim(),p=$('#contactPhone').value.trim(),e=$('#contactEmail').value.trim();if(!n)throw Error('请填写姓名');const safe=s=>s.replace(/[\r\n]/g,' ').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,');let b=new File([`BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${safe(n)}\r\nN:${safe(n)};;;;\r\nTEL:${safe(p)}\r\nEMAIL:${safe(e)}\r\nEND:VCARD\r\n`],n+'.vcf',{type:'text/vcard'});close();await importFiles([b],'contacts');break}case 'newnote':show(title('新建笔记')+'<input id="noteName" placeholder="标题"><textarea id="noteBody" rows="6" placeholder="内容"></textarea>'+btn('保存','savenote','','primary'));break;case 'savenote':{let n=$('#noteName').value.trim();if(!n)throw Error('请填写标题');let b=new File([$('#noteBody').value],n+'.txt',{type:'text/plain'});close();await importFiles([b],'notes');break}case 'hideModule':layouts[tab]=layouts[tab].filter(x=>x!==v);save('layouts',layouts);render();break;case 'addModule':show(title('添加模块')+modules.filter(x=>!layouts[tab].includes(x[0])).map(([k,n])=>`<div class="listitem"><span class="grow">${n}</span>${btn('+','enableModule',k)}</div>`).join('')+`<p class="muted">隐藏模块不删除数据，也不改变备份规则。</p>`);break;case 'enableModule':layouts[tab].push(v);save('layouts',layouts);render();close();break;case 'assignone':chooseGroups([v]);break;case 'assignselected':chooseGroups([...selected]);break;case 'applygroup':{let o=JSON.parse(v);await groupApply(o.ids,o.n,o.folder);break}case 'favorite':case 'favselected':{let s=activeSource(),ids=a==='favorite'?[v]:[...selected];for(let id of ids){let x=dataset(s).find(y=>y.id===id);if(!x)continue;if(s==='Local')await put({...x,favorite:a==='favorite'?!x.favorite:true});else await cloudPatch(id,{starred:a==='favorite'?!x.starred:true})}close();await refresh();if(s==='Cloud')await refreshCloud();break}case 'trash':case 'trashselected':{let ids=a==='trash'?[v]:[...selected];if(ids.length&&confirm(t(`将 ${ids.length} 项移至软件回收站？`)))await softDelete(ids);break}case 'restore':{let x=items.find(y=>y.id===v);await put({...x,deleted:null});await refresh();break}case 'purge':if(confirm(t('彻底删除软件内的这份文件？此操作不可撤销。'))){await erase(v);await refresh()}break;case 'clean':await scanVerified();break;case 'applyclean':throw Error('本版不支持自动删除');case 'connect':if(memoryLibrary)restoreDriveOnGesture();else connectDialog();break;case 'authorize':await authorizeDrive();break;case 'disconnect':{const owner=checkDriveOwner();await sessionClient.request('disconnect');if(owner!==driveOwner())break;sessionClient.reset();authPending=false;driveBoundOwner=null;clearBinding();if(owner)try{localStorage.removeItem('goldy.album.driveHintV1:'+owner)}catch{};if(owner)try{localStorage.setItem('goldy.drive.disconnect:'+owner,crypto.randomUUID())}catch{};close();render();break}case 'cloudrefresh':if(authPending)await reconnectVisible();else await refreshCloud();break;case 'cloudview':await cloudPreview(v);break;case 'localsync':localSyncDialog();break;case 'localfolder':await localFolder();break;case 'localrescan':if(localRefFolder)await readFolder(localRefFolder);break;case 'localpick':localPick();break;case 'localrefs':localRefView();break;case 'localprev':localRefPage--;localRefView();break;case 'localnext':localRefPage++;localRefView();break;case 'localrefview':localRefPreview(Number(v));break;case 'sort':startSort();break;case 'cloudimport':if(!connected())connectDialog();else await refreshCloud();break;case 'download':{let x=current(v);if(x){if(activeSource()==='Cloud'&&x.size>32*1024*1024){show(title(x.name,true)+'<a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/open?id='+encodeURIComponent(v)+'">'+t('在 Google Drive 打开')+'</a>');break}download(activeSource()==='Local'?x.blob:await cloudBlob(v),x.name)}break}case 'about':show(title('关于软件')+`<p>Goldy Magic Drive · 金耀魔法云盘</p><p>${VERSION}</p><p>应用网址 · <a href="https://goldy-apps.github.io/drive/">https://goldy-apps.github.io/drive/</a></p><p>由浏览器保管已导入副本；临时读取不写入数据库。没有云备份和系统原图删除功能。</p>`);break}}

/* Photo grid zoom only. No media bytes are modified or duplicated. */
let photoColumns=Math.max(1,Math.min(5,Math.round(Number(load('photoColumns',3))||3)));
let pinch=null, suppressPhotoClickUntil=0, holdTimer=0, holdPoint=null;
function cancelPhotoHold(){clearTimeout(holdTimer);holdTimer=0;holdPoint=null}
function photoTileAt(x,y){const p=document.elementFromPoint(x,y)?.closest('.photo,.albumCard');return p&&app.contains(p)?p:null}
function touchDistance(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
function changePhotoColumns(next,anchor){next=Math.max(1,Math.min(5,next));if(next===photoColumns)return;const before=anchor?.isConnected?anchor.getBoundingClientRect().top:null;photoColumns=next;document.documentElement.style.setProperty('--drive-photo-cols',String(next));try{save('photoColumns',next)}catch{}if(before!==null){const delta=anchor.getBoundingClientRect().top-before;if(Math.abs(delta)>1)window.scrollBy(0,delta)}}
app.addEventListener('touchstart',e=>{
 if(detailId)return;
 if(e.touches.length===2){
  clearDetailGesture();cancelPhotoHold();
  const a=e.touches[0],b=e.touches[1],x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;
  if(!e.target.closest('.album-photo-content')&&!document.elementFromPoint(x,y)?.closest('.album-photo-content'))return;
  pinch={distance:touchDistance(e.touches),anchor:photoTileAt(x,y)||e.target.closest('.photo,.albumCard')};
  suppressPhotoClickUntil=Date.now()+600;if(e.cancelable)e.preventDefault();return;
 }
 if(e.touches.length===1&&!pinch&&(localGallery()||source==='Cloud')){beginDetailGesture(e);return}if(e.touches.length===1&&!pinch){const tile=e.target.closest('.photo');if(!tile)return;const t=e.touches[0];holdPoint={x:t.clientX,y:t.clientY};holdTimer=setTimeout(()=>{if(!holdPoint||pinch)return;suppressPhotoClickUntil=Date.now()+900;if(!selecting){selecting=true;selected.clear()}selected.add(tile.dataset.val);render();cancelPhotoHold()},550)}
},{passive:false});
app.addEventListener('touchmove',e=>{
 if(detailGesture&&e.touches.length===1){moveDetailGesture(e);return}
 if(holdPoint&&e.touches.length===1&&Math.hypot(e.touches[0].clientX-holdPoint.x,e.touches[0].clientY-holdPoint.y)>10)cancelPhotoHold();
 if(!pinch||e.touches.length!==2)return;
 if(e.cancelable)e.preventDefault();suppressPhotoClickUntil=Date.now()+600;
 const d=touchDistance(e.touches);if(pinch.distance<8){pinch.distance=d;return}
 const ratio=d/pinch.distance;
 if(ratio>=1.20){changePhotoColumns(photoColumns-1,pinch.anchor);pinch.distance=d}
 else if(ratio<=1/1.20){changePhotoColumns(photoColumns+1,pinch.anchor);pinch.distance=d}
},{passive:false});
async function changeDetailItems(ids,action){if(detailBusy)return;if(action==='remove'&&!customAlbum())return;const targetGroup=group,allowed=new Set(detailItems().map(x=>x.id)),chosen=[...new Set(ids)].filter(id=>allowed.has(id));if(!chosen.length)return;detailBusy=true;try{const entries=[];await tx('readwrite',s=>{for(const id of chosen){const r=s.get(id);r.onsuccess=()=>{const x=r.result;if(!x||x.deleted||!media(x))return;if(action==='remove'){const before=[...(x.groups||[])];if(!before.includes(targetGroup))return;const after=before.filter(n=>n!==targetGroup);s.put({...x,groups:after});entries.push({id,field:'groups',before,after})}else{const deleted=Date.now();s.put({...x,deleted});entries.push({id,field:'deleted',before:null,after:deleted})}}}});for(const u of entries){const before=items.find(x=>x.id===u.id);if(before)trackAlbumChange(before,{...before,[u.field]:u.after})}appendDetailUndo(entries);selected.clear();selecting=false;const closed=entries.some(u=>u.id===detailId);await readChangedRecords(entries.map(u=>u.id));if(closed)closeDetail();else render();if(entries.length)toast(action==='remove'?'已从相册移除':'已移入回收站，可撤销')}catch(e){fail(e)}finally{detailBusy=false}}
const detailDelete=ids=>changeDetailItems(ids,'trash'),detailRemove=ids=>changeDetailItems(ids,'remove');
async function moveToShortcut(ids,name){if(detailBusy)return;const chosen=[...new Set(ids)].filter(id=>typeof id==='string'&&id);if(!chosen.length){toast('未选择有效照片');return}detailBusy=true;try{const results=await moveAlbumRecords(chosen,name);appendDetailUndo(moveUndoEntries(results));selected.clear();selecting=false;render();toast(moveResultMessage(results,name))}catch(e){fail(e)}finally{detailBusy=false}}
function clearDetailGesture(){const g=detailGesture;if(!g)return;clearTimeout(g.timer);g.ghost?.remove();g.target?.classList.remove('drive-drop-target');detailGesture=null}
function beginDetailGesture(e){if(detailBusy||e.target.closest('.drive-detail-heart,video,.drive-rename,.drive-shortcut-bar'))return;const cover=e.target.closest('.albumCard');const el=e.target.closest('[data-drag-id]');if(!el&&!cover)return;const p=e.touches[0];detailGesture={id:el?.dataset.dragId,cover:cover?.dataset.val,x:p.clientX,y:p.clientY,el:el||cover,armed:false,drag:false,viewer:!!detailId};const g=detailGesture;g.timer=setTimeout(()=>{if(detailGesture!==g)return;g.armed=true;if(!g.viewer&&!g.cover){selecting=true;selected.add(g.id);syncSelectionUI()}},400)}
function detailTarget(x,y){const target=document.elementFromPoint(x,y)?.closest('.drive-detail-share,.drive-detail-trash,.drive-detail-remove,[data-drop-album]');if(!target||target.disabled)return null;if(target.dataset.dropAlbum){const r=target.getBoundingClientRect(),sc=target.closest('.drive-shortcut-scroll').getBoundingClientRect();if(x<r.left+3||x>r.right-3||y<r.top+3||y>r.bottom-3||x<sc.left||x>sc.right)return null}return target}
function moveDetailGesture(e){const g=detailGesture,p=e.touches[0],dx=p.clientX-g.x,dy=p.clientY-g.y;if(g.cover){if(Math.hypot(dx,dy)>12)clearDetailGesture();return}if(!g.armed){if(Math.hypot(dx,dy)>12){clearTimeout(g.timer);if(!g.viewer)clearDetailGesture();else if(e.cancelable)e.preventDefault()}return}if(e.cancelable)e.preventDefault();if(Math.hypot(dx,dy)>12)g.drag=true;if(!g.drag)return;if(!g.ghost){const img=g.el.querySelector('img');if(img){g.ghost=img.cloneNode();g.ghost.className='drive-detail-ghost';g.ghost.removeAttribute('data-drive-preview');document.body.append(g.ghost)}}if(g.ghost){g.ghost.style.left=p.clientX+'px';g.ghost.style.top=p.clientY+'px'}const target=detailTarget(p.clientX,p.clientY);g.target?.classList.remove('drive-drop-target');g.target=target;target?.classList.add('drive-drop-target')}
function finishDetailGesture(e){const g=detailGesture,p=e.changedTouches[0];if(!g||!p){clearDetailGesture();return}const dx=p.clientX-g.x,dy=p.clientY-g.y,drop=g.drag&&g.target&&detailTarget(p.clientX,p.clientY)===g.target?g.target:null;clearDetailGesture();if(drop){if(e.cancelable)e.preventDefault();suppressPhotoClickUntil=Date.now()+600;const ids=!g.viewer&&selected.has(g.id)?[...selected]:[g.id];dropDetailPhotos(drop,ids);return}if(g.armed){if(e.cancelable)e.preventDefault();suppressPhotoClickUntil=Date.now()+600;if(g.cover){group=g.cover;view='按相册';save('view',view);selected.clear();selecting=true;render()}else if(!g.viewer)syncSelectionUI();return}if(g.viewer){if(dy>65&&dy>Math.abs(dx)*1.2){if(e.cancelable)e.preventDefault();closeDetail()}else if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.2){if(e.cancelable)e.preventDefault();detailStep(dx<0?1:-1)}}}
function dropDetailPhotos(drop,ids){
 if(source==='Cloud'){
  if(drop.hasAttribute('data-drop-album')){const folder=cloudFolders.find(f=>f.name===drop.dataset.dropAlbum);if(folder)return cloudMoveToFolder(ids,folder.id);return}
  if(drop.classList.contains('drive-detail-share'))return cloudShare(ids);
  if(drop.classList.contains('drive-detail-remove'))return cloudMoveOut(ids);
  return cloudTrash(ids);
 }
 if(drop.hasAttribute('data-drop-album'))moveToShortcut(ids,drop.dataset.dropAlbum);
 else if(drop.classList.contains('drive-detail-share'))shareRecords(detailItems().filter(x=>ids.includes(x.id)));
 else if(drop.classList.contains('drive-detail-remove'))detailRemove(ids);
 else detailDelete(ids);
}
let desktopDrag=null;
function clearDesktopDrag(){desktopDrag?.target?.classList.remove('drive-drop-target');desktopDrag=null}
app.addEventListener('dragstart',e=>{
 if(!localGallery()&&source!=='Cloud')return;
 const id=e.target.closest('.photo[data-drag-id]')?.dataset.dragId;
 if(!id||!e.dataTransfer)return;
 desktopDrag={id,target:null};
 e.dataTransfer.effectAllowed='move';
 e.dataTransfer.setData('text/plain','');
});
app.addEventListener('dragover',e=>{
 if(!desktopDrag)return;
 const target=detailTarget(e.clientX,e.clientY);
 desktopDrag.target?.classList.remove('drive-drop-target');
 desktopDrag.target=target;
 if(target){e.preventDefault();target.classList.add('drive-drop-target')}
});
app.addEventListener('drop',e=>{
 if(!desktopDrag)return;
 const {id}=desktopDrag,target=detailTarget(e.clientX,e.clientY);
 clearDesktopDrag();
 if(!target||(!localGallery()&&source!=='Cloud'))return;
 e.preventDefault();
 dropDetailPhotos(target,selected.has(id)?[...selected]:[id]);
});
app.addEventListener('dragend',clearDesktopDrag);

function finishPhotoTouch(e){if(detailGesture){finishDetailGesture(e);return}cancelPhotoHold();if(pinch&&e.touches.length<2){pinch=null;suppressPhotoClickUntil=Date.now()+450;if(e.cancelable)e.preventDefault()}}
app.addEventListener('touchend',finishPhotoTouch,{passive:false});
app.addEventListener('touchcancel',()=>{clearDetailGesture();cancelPhotoHold();pinch=null;suppressPhotoClickUntil=Date.now()+450});
app.addEventListener('contextmenu',e=>{if(e.target.closest('.photo,.drive-detail-large,.albumCard,.drive-shortcut')&&(localGallery()||source==='Cloud')){e.preventDefault();if(!detailId&&!detailGesture){const id=e.target.closest('[data-drag-id]')?.dataset.dragId;if(id){selected.add(id);selecting=true;syncSelectionUI()}}}});
app.addEventListener('click',e=>{if(Date.now()<suppressPhotoClickUntil&&e.target.closest('.photo,.albumCard,.drive-detail-large,.drive-detail-heart,.drive-shortcut')){e.preventDefault();e.stopImmediatePropagation()}},true);

window.addEventListener('goldy:drive-language',e=>{if(setLanguage(e.detail)){render();localize(modal);localize(document.getElementById('goldy-quick-sort'));localize(document.querySelector('.goldy-drive-search-row'));localize(document.getElementById('nav'))}});localize(document.querySelector('.goldy-drive-search-row'));
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){e.preventDefault();if(b.classList.contains('drive-inline-rename'))e.stopPropagation();act(b.dataset.act,b.dataset.val||'').catch(fail)}});$('#searchButton').onclick=()=>{let q=prompt(t('输入文件名搜索（留空清除）'),query);if(q!==null){query=q.trim();render()}};if(!memoryLibrary&&'serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});void loadGIS().catch(()=>{});await refresh();void reconnectVisible();if(memoryLibrary){requestLocalMemory();if(memoryEditorBridge){parent.postMessage({type:'goldy-memory-editor-ready'},location.origin)}else if(fileSource==='Cloud'&&!connected())void reconnectVisible();setInterval(()=>{if(!memoryEditorBridge&&fileSource==='Cloud'&&connected()&&!document.hidden&&!modal.open&&!selecting&&!cloudWriting&&!cloudBusy)run(refreshMemoryLibrary)},30000)}else setTimeout(()=>{if(!document.hidden)quickSort.checkExpiry().catch(fail)},5000);
// Upgrade dates of existing local copies in small foreground batches; never
// replace the historical date or original bytes, nor overwrite newer metadata.
let photoDatePass=false,photoDateNeedsRender=false;
async function backfillPhotoDates(){
 if(photoDatePass||document.hidden||importBusy)return;photoDatePass=true;
 try{
  const pending=items.filter(x=>kind(x)==='photos'&&!x.photoDateChecked&&x.blob instanceof Blob);
  for(let i=0;i<pending.length;i+=6){
   if(document.hidden||importBusy)break;
   const candidates=[];for(const x of pending.slice(i,i+6)){const meta=await readPhotoDate(x.blob);candidates.push({id:x.id,patch:{...(meta||{photoDateSource:'legacy-reference'}),photoDateChecked:1}})}
   const committed=new Map();
   await tx('readwrite',store=>{for(const {id,patch} of candidates){const req=store.get(id);req.onsuccess=()=>{const current=req.result;if(!current||current.photoDateChecked||kind(current)!=='photos')return;store.put({...current,...patch});committed.set(id,patch)}}});
   for(const x of items){const patch=committed.get(x.id);if(patch&&!x.photoDateChecked){Object.assign(x,patch);if(patch.photoTakenAt)photoDateNeedsRender=true}}
   await new Promise(resolve=>setTimeout(resolve,25));
  }
 }catch(e){console.warn('Photo date scan deferred',e)}finally{photoDatePass=false}
 flushPhotoDateView();
}
function flushPhotoDateView(){if(!photoDateNeedsRender||document.hidden||detailGesture||detailBusy||detailId||selecting||modal.open||document.body.classList.contains('qs-open'))return;photoDateNeedsRender=false;if(localGallery())render()}

// Emergency: defer historical date backfill; imported photos still read their dates.
document.addEventListener('visibilitychange',()=>{if(!memoryLibrary&&!document.hidden){quickSort.checkExpiry().catch(fail);if(autoSortPage)runAutoSort()}});setInterval(flushPhotoDateView,500);setInterval(()=>{if(!memoryLibrary&&!document.hidden){quickSort.checkExpiry().catch(fail);if(autoSortPage)runAutoSort()}},60000);
