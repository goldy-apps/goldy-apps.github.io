import {ENDPOINT} from '../config.mjs';
import {createOneDriveClient} from '../client.mjs';
const status=document.getElementById('status'),back=document.getElementById('return');
const errors={onedrive_unavailable:'功能尚未开通。',no_pending_on_this_device:'此设备没有可确认的绑定记录，请回到原设备重新开始。',verified_goldy_account_required:'请返回原设备并登录发起绑定的已验证 Goldy 账户。',goldy_account_changed:'Goldy 账户已切换，本次绑定取消。请使用正确账号重新开始。',authorization_not_ready:'微软授权未完成、已拒绝或已过期，请返回重新开始。',finish_denied_or_account_in_use:'无法完成绑定；请核对当前账户或解除旧绑定后重试。'};
try{
 const client=createOneDriveClient({endpoint:ENDPOINT});
 if(!client.available())throw Object.assign(Error(),{code:'onedrive_unavailable'});
 // No codes or tokens are read from Location; Worker form_post exchanges server-side.
 const result=await client.finish();
 status.textContent='绑定成功 · Connected。尚未自动上传任何历史文件。';
 back.href=result.returnPath;back.textContent='返回原应用';
}catch(e){status.textContent=errors[e.code]||'绑定未确认，请返回原设备重试。'}
