import {ENDPOINT} from './config.mjs';
import {createOneDriveClient} from './client.mjs';
const client=createOneDriveClient({endpoint:ENDPOINT});
const id=x=>document.getElementById(x),status=id('status'),connect=id('connect'),probe=id('probe'),test=id('test'),disconnect=id('disconnect'),confirm=id('confirm-disconnect');
let busy=false;
const errors={onedrive_unavailable:'OneDrive 候选尚未开通，其他保存方式不受影响。',verified_goldy_account_required:'请先使用已验证 Goldy Account 登录。',goldy_account_changed:'账号已切换，本操作取消。',already_connected_or_pending:'已有绑定或尚未结束的请求，请先解除再重试。'};
function err(e){status.textContent=errors[e.code]||'操作未确认。请检查绑定状态并重试。'}
async function refresh(){
 if(!client.available()){connect.disabled=true;status.textContent=errors.onedrive_unavailable;return}
 try{const s=await client.status();connect.disabled=!s.ready||s.bound||s.pending;probe.hidden=test.hidden=!s.bound;disconnect.hidden=!(s.bound||s.pending||s.stage==='expired');confirm.hidden=true;status.textContent=s.bound?'账号已绑定。按验证按钮确认当前微软授权；尚未上传任何历史资料。':s.pending?'绑定尚未完成；如需重试，请先解除本次请求。':s.stage==='expired'?'授权已失效；请重新绑定。':'尚未绑定微软 OneDrive。'}catch(e){connect.disabled=true;probe.hidden=test.hidden=disconnect.hidden=confirm.hidden=true;err(e)}
}
async function run(fn){if(busy)return;busy=true;for(const b of [connect,probe,test,disconnect,confirm])b.disabled=true;try{await fn()}catch(e){err(e)}finally{busy=false;for(const b of [probe,test,disconnect,confirm])b.disabled=false}}
connect.onclick=()=>run(async()=>{try{await client.start('/onedrive/')}catch(e){connect.disabled=false;throw e}});
probe.onclick=()=>run(async()=>{const r=await client.probe();status.textContent=r.appFolderVerified?'当前微软账号与专用文件夹验证通过。':'验证未确认。'});
test.onclick=()=>run(async()=>{
 const content='Goldy Apps QA synthetic file v1. No personal information.';
 const r=await client.uploadPortable('qa',new Blob([content],{type:'application/octet-stream'}));
 const restored=await client.downloadPortable('qa',r.hash);
 if(await restored.text()!==content)throw Error('bad');
 status.textContent='合成测试文件上传与读回通过；没有读取或上传真实资料。'
});
disconnect.onclick=()=>{confirm.hidden=false;status.textContent='确认解除绑定会停止新的云端访问；已保存的 OneDrive 文件不会删除。'};
confirm.onclick=()=>run(async()=>{await client.disconnect();await refresh();status.textContent='已解除绑定；云盘现有文件保留。'});
window.addEventListener('goldy:account-state',()=>{if(!busy)void refresh()});
await refresh();
