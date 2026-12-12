'use strict';
async function persistNe003Report(db,report,commitSha){
 if(!db||typeof db.createAuditRun!=='function'||typeof db.completeAuditRun!=='function'||typeof db.recordFinding!=='function'||typeof db.upsertBuilding!=='function')throw new TypeError('Database adapter lacks NE-003 persistence methods');
 if(!report||report.engine!=='NE-003'||report.sourceVersion!==141||!report.summary||!Array.isArray(report.issues))throw new TypeError('Expected a NE-003 full-scan report for immutable V141 source version 141');
 if(report.safety&&report.safety.sourceMutated===true)throw new Error('Report rejected: source mutation was reported');
 const run=await db.createAuditRun({engine:'NE-003',engineVersion:report.engineVersion||'unknown',sourceVersion:141,commitSha:commitSha||null,startedAt:report.startedAt,summary:report.summary});let count=0;
 try{
  const unique=new Map(),findings=[];
  for(const item of report.issues){if(item.buildingId===undefined||item.buildingId===null)throw new Error('Finding without building ID rejected');const id=String(item.buildingId);unique.set(id,{buildingId:id,sourceVersion:141,municipality:'Zug'});
   for(const issue of (Array.isArray(item.issues)?item.issues:[])){const code=typeof issue==='string'?'NE003_FINDING':String(issue.code||issue.type||'NE003_FINDING'),message=typeof issue==='string'?issue:String(issue.message||issue.code||issue.type||'Geometry finding');
    findings.push({run_id:run.run_id,building_id:id,severity:'error',code,message,details:{issue,visualStatus:item.visualStatus||'visuell_nicht_geprueft',sourceVersion:141,sourceMutated:false}});}}
  const buildings=Array.from(unique.values());
  if(typeof db.upsertBuildings==='function')await db.upsertBuildings(buildings);else for(const item of buildings)await db.upsertBuilding(item);
  for(let i=0;i<findings.length;i+=250){const batch=findings.slice(i,i+250);if(typeof db.recordFindingsBatch==='function')await db.recordFindingsBatch(batch);else for(const item of batch)await db.recordFinding({runId:item.run_id,buildingId:item.building_id,severity:item.severity,code:item.code,message:item.message,details:item.details});count+=batch.length;}
  await db.completeAuditRun(run.run_id,'passed',{...report.summary,persistedFindingCount:count,sourceMutationReported:false});return {runId:run.run_id,persistedFindingCount:count,status:'passed'};
 }catch(e){await db.completeAuditRun(run.run_id,'failed',{...report.summary,persistenceError:String(e.message||e)});throw e;}
}
module.exports={persistNe003Report};
