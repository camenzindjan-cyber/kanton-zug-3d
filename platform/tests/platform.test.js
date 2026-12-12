'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDatabaseAdapter}=require('../database/adapter');
const {createCoordinator}=require('../agents/coordinator');
const {assertCapabilities,ROLES}=require('../agents/roles');
test('nine agent roles are registered',()=>{assert.equal(Object.keys(ROLES).length,9);assert.ok(ROLES.geometry.capabilities.includes('geometry.analyze'));});
test('capability boundary rejects ungranted access',()=>{assert.throws(()=>assertCapabilities('geometry',['repository.write']),/Capability denied/);});
test('database adapter uses parameterized SQL and rejects blank IDs',async()=>{
 const calls=[],db=createDatabaseAdapter({query:async(sql,params)=>{calls.push({sql,params});return {rowCount:1,rows:[{building_id:params[0]}]};}});
 await assert.rejects(()=>db.upsertBuilding({buildingId:'  '}),/buildingId/);
 const row=await db.upsertBuilding({buildingId:'zug-1',sourceVersion:141});assert.equal(row.building_id,'zug-1');assert.ok(calls[0].sql.includes('$1'));assert.equal(calls[0].params[0],'zug-1');
});
test('database adapter refuses source version conflict',async()=>{
 const db=createDatabaseAdapter({query:async()=>({rowCount:0,rows:[]})});
 await assert.rejects(()=>db.upsertBuilding({buildingId:'zug-2',sourceVersion:142}),/Source-version conflict/);
});
test('coordinator submits and executes via injected executor only',async()=>{
 const saved=[];const store={async createTask(t){saved.push(t);return {task_id:'task-1',status:'queued'};},async claimTask(){return {task_id:'task-1',role:'geometry',task_type:'inspect',input:{},requested_capabilities:['geometry.analyze']};},async finishTask(id,status,result){saved.push({id,status,result});}};
 let calls=0;const c=createCoordinator({store,executor:async context=>{calls++;assert.equal(context.limits.shell,false);return {findings:0};}});
 const accepted=await c.submit({role:'geometry',type:'inspect',capabilities:['geometry.analyze']});assert.equal(accepted.status,'queued');
 const result=await c.runOne();assert.equal(result.status,'succeeded');assert.equal(calls,1);
});
test('coordinator rejects unknown roles and oversized input',async()=>{
 const store={createTask:async()=>({}),claimTask:async()=>null,finishTask:async()=>{}},c=createCoordinator({store,executor:async()=>({})});
 await assert.rejects(()=>c.submit({role:'root',type:'x'}),/Unknown agent role/);
 await assert.rejects(()=>c.submit({role:'geometry',type:'x',input:{text:'x'.repeat(40000)}}),/exceeds role size limit/);
});
