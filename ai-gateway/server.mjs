import express from 'express';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {z} from 'zod';
import {memoryReader} from './drive-read.mjs';
const app=express();app.disable('x-powered-by');
const {GOLDY_RESOURCE_URL:resource,GOLDY_AUTH_ISSUER:issuer,GOLDY_GRANT_ENDPOINT:broker,GOLDY_GRANT_SERVICE_SECRET:secret}=process.env;
const secure=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.hash;}catch{return false}};
const configured=secure(resource)&&secure(issuer)&&secure(broker)&&typeof secret==='string'&&secret.length>=32&&new URL(resource).pathname==='/mcp';
app.use((req,res,next)=>{res.set('Cache-Control','no-store');next()});
app.get('/healthz',(_req,res)=>res.json({service:'goldy-apps-ai-gateway',version:'20261217-1819',authorizationConfigured:!!configured,writesEnabled:false}));
app.get('/.well-known/oauth-protected-resource/mcp',(_req,res)=>{if(!configured)return res.sendStatus(503);res.json({resource,authorization_servers:[issuer],scopes_supported:['memory:read'],bearer_methods_supported:['header']})});
app.use(express.json({limit:'256kb'}));
async function authorize(req){
 if(!configured)throw Error('Authorization not configured');
 const header=req.get('authorization')||'';
 if(!/^Bearer [A-Za-z0-9._~+\/=-]{1,8192}$/.test(header))throw Error('Authorization required');
 // This endpoint is an independently authenticated, server-side authorization broker.
 // It MUST validate issuer, audience, active grant, Firebase account, consent,
 // expiry/revocation and Drive binding. No caller-supplied uid or Drive token.
 const r=await fetch(broker,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({access_token:header.slice(7),resource,scope:'memory:read'}),redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('Authorization denied');
 const grant=await r.json();
 if(grant.active!==true||grant.issuer!==issuer||grant.resource!==resource||grant.projectId!=='goldy-apps-account'||!Number.isFinite(grant.expiresAt)||grant.expiresAt<=Date.now()||!Array.isArray(grant.scopes)||!grant.scopes.includes('memory:read')||!grant.uid||!grant.rootId||!grant.drivePermissionId||!grant.driveAccessToken)throw Error('Authorization denied');
 return grant;
}
app.all('/mcp',async(req,res)=>{
 if(!configured)return res.status(503).json({error:'authorization_not_configured'});
 if(req.get('host')!==new URL(resource).host||req.get('origin')&&req.get('origin')!==new URL(resource).origin)return res.sendStatus(403);
 let grant;try{grant=await authorize(req)}catch{res.set('WWW-Authenticate','Bearer resource_metadata="'+new URL('/.well-known/oauth-protected-resource/mcp',resource).href+'"');return res.sendStatus(401)}
 if(req.method!=='POST')return res.sendStatus(405);
 const server=new McpServer({name:'Goldy Apps AI Gateway',version:'2026.12.17'});
 server.registerTool('search_memory',{description:'Search only authorized Goldy Magic Memory records.',inputSchema:{query:z.string().max(500),limit:z.number().int().min(1).max(50).default(20)},annotations:{readOnlyHint:true}},async({query,limit})=>{
  try{const data=await memoryReader(grant).search(query,limit);return {content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data};}
  catch{return {isError:true,content:[{type:'text',text:'Memory read failed; verify account, folder authorization and data integrity.'}]};}
 });
 const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
 res.on('close',()=>{void transport.close();void server.close()});
 try{await server.connect(transport);await transport.handleRequest(req,res,req.body)}catch{if(!res.headersSent)res.status(500).json({error:'mcp_request_failed'});}
});
app.listen(Number(process.env.PORT||10000),'0.0.0.0');
