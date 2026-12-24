// Only short-lived access credentials are returned to the page. Never persist them.
export const DRIVE_PILOT_ORIGIN='https://mcp-test.goldyai.top';
export function createDriveSessionClient({getUser,fetcher=fetch,online=()=>navigator.onLine}={}){
 let pending=null,generation=0,controller=new AbortController();
 const reset=()=>{generation++;controller.abort();controller=new AbortController();pending=null};
 async function request(action,input={}){
  const user=getUser(),uid=user?.uid,version=generation,signal=controller.signal;
  const check=()=>{if(signal.aborted||version!==generation||getUser()?.uid!==uid)throw Object.assign(Error('Goldy Account changed'),{code:'account_changed'})};
  if(!uid)throw Object.assign(Error('Goldy Account not ready'),{code:'account_required'});
  if(!online())throw Object.assign(Error('Offline; retry after reconnecting'),{code:'temporarily_unavailable'});
  try{
   const bearer=await user.getIdToken();check();
   const response=await fetcher(DRIVE_PILOT_ORIGIN+'/drive/browser-session',{method:'POST',headers:{Authorization:'Bearer '+bearer,'Content-Type':'application/json'},body:JSON.stringify({action,...input}),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
   const data=await response.json();check();
   if(!response.ok)throw Object.assign(Error(data.code||'Drive temporarily unavailable'),{code:data.code||'temporarily_unavailable'});
   if(action==='restore'&&(data.uid!==uid||!data.permissionId||!data.email||!data.accessToken||!Number.isFinite(data.expiresIn)||data.expiresIn<=120))throw Object.assign(Error('Drive account could not be verified'),{code:'account_mismatch'});
   return data;
  }catch(e){check();throw e.code?e:Object.assign(Error('Drive temporarily unavailable; retry'),{code:'temporarily_unavailable'})}
 }
 function restore(){const uid=getUser()?.uid;if(pending?.uid===uid&&pending)return pending.job;const job=request('restore');const entry={uid,job};pending=entry;job.finally(()=>{if(pending===entry)pending=null}).catch(()=>{});return job}
 return {restore,request,reset};
}
