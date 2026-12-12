'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {persistNe003Report}=require('../integration/ne003-bridge');
test('NE-003 report bridge persists findings without mutating source data',async()=>{
 const calls=[],db={async createAuditRun(x){calls.push(['start',x]);return {run_id:'run-1'};},async recordFinding(x){calls.push(['finding',x]);},async completeAuditRun(...x){calls.push(['finish',...x]);}};
 const result=await persistNe003Report(db,{engine:'NE-003',sourceVersion:141,engineVersion:'1.0',summary:{total:1},issues:[{buildingId:17524,issues:[{code:'OPEN_EDGE',message:'Open edge'}]}],safety:{sourceMutated:false}},'abc123');
 assert.equal(result.persistedFindingCount,1);assert.equal(result.status,'passed');assert.equal(calls[1][1].buildingId,'17524');assert.equal(calls[1][1].details.sourceMutated,false);
});
test('NE-003 report bridge rejects non-V141 or other engine input',async()=>{
 const db={createAuditRun:async()=>({run_id:'x'}),recordFinding:async()=>{},completeAuditRun:async()=>{}};
 await assert.rejects(()=>persistNe003Report(db,{engine:'other',sourceVersion:141,summary:{} }),/NE-003/);
 await assert.rejects(()=>persistNe003Report(db,{engine:'NE-003',sourceVersion:142,summary:{} }),/version 141/);
});
