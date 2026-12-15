#!/usr/bin/env node
/* Central GA-COMMON completeness gate. Validates reported integration evidence; does not run browsers or auth. */
import {readFileSync} from 'node:fs';
function audit(reg,plan){
 const errors=[],blockers=[],warnings=[];
 if(!plan||typeof plan!=="object"||!plan.app||!plan.baseCommit||!Array.isArray(plan.modules))return {errors:["app, baseCommit and modules required"],blockers:[],warnings:[],fullSyncEligible:false};
 if(!/^[0-9a-f]{40}$/i.test(plan.baseCommit))errors.push("baseCommit must be full 40-character SHA");
 if(plan.registryRevision!==reg.revision)errors.push("Registry revision is not current");
 if(!["full","limited"].includes(plan.scope))errors.push("scope must be full or limited");
 if(plan.scope==="limited"){if(!plan.scopeEvidence)errors.push("Limited scope requires explicit user instruction evidence");blockers.push("Limited scope is not full synchronization")}
 const known=new Map(reg.modules.map(m=>[m.id,m])),reported=new Map();
 for(const row of plan.modules){if(!row||!known.has(row.id)){errors.push("Unknown module: "+row?.id);continue}if(reported.has(row.id))errors.push("Duplicate module: "+row.id);reported.set(row.id,row)}
 const nonempty=x=>typeof x==="string"&&x.trim().length>0;
 for(const m of reg.modules){
  const row=reported.get(m.id);
  if(!row){errors.push("Missing module: "+m.id);continue}
  if(row.status==="out-of-scope"){if(plan.scope!=="limited"||!nonempty(row.reason))errors.push(m.id+": unauthorized scope exclusion");continue}
  if(row.status==="not-applicable"){
   if(m.exception==="none"||row.exception!==m.exception||!nonempty(row.evidence))errors.push(m.id+": unsupported exception or missing evidence");
   continue;
  }
  if(row.status==="blocked"){if(!nonempty(row.reason))errors.push(m.id+": blocker reason missing");blockers.push(m.id+": "+(row.reason||"blocked"));continue}
  if(row.status!=="integrated"){errors.push(m.id+": invalid status");continue}
  if(m.status!=="ready")blockers.push(m.id+": central runtime "+m.status);
  if(!Array.isArray(row.references)||m.runtime.some(path=>!row.references.includes(path)))errors.push(m.id+": required runtime references missing");
  for(const dep of m.depends){const d=reported.get(dep);if(d?.status!=="integrated"&&!(d?.status==="not-applicable"&&known.get(dep)?.exception==="explicit-user-deferral"&&d.exception==="explicit-user-deferral"&&nonempty(d.evidence)))errors.push(m.id+": unresolved dependency "+dep)}
  for(const field of ["referenceEvidence","conflictCheck","staticEvidence","runtimeEvidence"])if(!nonempty(row[field]))blockers.push(m.id+": missing "+field);
  if(!Array.isArray(row.checks))errors.push(m.id+": verification checklist missing");
  else for(const check of m.checks){const result=row.checks.find(x=>x?.check===check);if(!result||result.status!=="passed"||!nonempty(result.evidence))blockers.push(m.id+": unverified "+check)}
 }
 if(!nonempty(plan.deploymentEvidence))blockers.push("Deployment not verified");
 warnings.push("This checks records only, not the actual browser, source changes, or external service.");
 return {errors,blockers,warnings,fullSyncEligible:plan.scope==="full"&&!errors.length&&!blockers.length};
}
const load=p=>JSON.parse(readFileSync(p,'utf8'));
try{if(!process.argv[2])throw Error('Usage: node check-integration.mjs <integration-record.json>');const registry=load(new URL('./module-registry.json',import.meta.url));const result=audit(registry,load(process.argv[2]));console.log(JSON.stringify(result,null,2));process.exitCode=result.fullSyncEligible?0:1;}catch(e){console.error(String(e));process.exitCode=2;}
