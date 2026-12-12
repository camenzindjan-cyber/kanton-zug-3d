'use strict';
const {getRole,assertCapabilities}=require('./roles');
function createCoordinator({store,executor,workerId='zug-agent-worker',maxInputBytes=32768}){
 if(!store||typeof store.createTask!=='function'||typeof store.claimTask!=='function'||typeof store.finishTask!=='function')throw new TypeError('Persistent task store required');
 if(typeof executor!=='function')throw new TypeError('Explicitly configured agent executor required');
 async function submit(task){
  const role=getRole(task.role),encoded=JSON.stringify(task.input||{});
  if(Buffer.byteLength(encoded,'utf8')>Math.min(maxInputBytes,role.maxInputBytes))throw new Error('Task input exceeds role size limit');
  assertCapabilities(task.role,task.capabilities||[]);
  return store.createTask(task);
 }
 async function runOne(){
  const task=await store.claimTask(workerId);if(!task)return {processed:false};
  try{
   const role=getRole(task.role);assertCapabilities(task.role,task.requested_capabilities||[]);
   const result=await executor({task:Object.freeze({id:task.task_id,type:task.task_type,input:task.input}),
    role:Object.freeze({name:task.role,capabilities:role.capabilities}),
    limits:Object.freeze({maxInputBytes:role.maxInputBytes,shell:false,repositoryWrite:false})});
   await store.finishTask(task.task_id,'succeeded',result,null);
   return {processed:true,taskId:task.task_id,status:'succeeded'};
  }catch(error){
   await store.finishTask(task.task_id,'failed',null,String(error&&error.message||error));
   return {processed:true,taskId:task.task_id,status:'failed'};
  }
 }
 return Object.freeze({submit,runOne});
}
module.exports={createCoordinator};
