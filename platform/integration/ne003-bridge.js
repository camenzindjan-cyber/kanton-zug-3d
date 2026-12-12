'use strict';

// Persists NE-003 audit output as metadata only. It never writes to the V141 source.
async function persistNe003Report(db, report, commitSha) {
 if (!db || typeof db.createAuditRun!=='function' || typeof db.completeAuditRun!=='function' || typeof db.recordFinding!=='function') throw new TypeError('Database adapter lacks audit persistence methods');
 if (!report || report.engine!=='NE-003' || report.sourceVersion!==141 || !report.summary) throw new TypeError('Expected a NE-003 report for immutable V141 source version 141');
 const run=await db.createAuditRun({engine:report.engine,engineVersion:report.engineVersion||'unknown',sourceVersion:141,commitSha:commitSha||null,startedAt:report.startedAt,summary:report.summary});
 let count=0;
 for(const item of (report.issues||[])){
  const list=Array.isArray(item.issues)?item.issues:[{code:'NE003_FINDING',message:'Building has one or more validation findings'}];
  for(const issue of list){
   await db.recordFinding({runId:run.run_id,buildingId:String(item.buildingId),severity:'error',code:String(issue.code||issue.type||'NE003_FINDING'),message:String(issue.message||issue.code||'Geometry finding'),details:{issue,visualStatus:item.visualStatus||'visuell_nicht_geprueft',sourceMutated:false}});
   count++;
  }
 }
 const status=report.safety&&report.safety.sourceMutated?'failed':'passed';
 await db.completeAuditRun(run.run_id,status,{...report.summary,persistedFindingCount:count,sourceMutationReported:!!(report.safety&&report.safety.sourceMutated)});
 return {runId:run.run_id,persistedFindingCount:count,status};
}
module.exports={persistNe003Report};
