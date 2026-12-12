'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createServer}=require('../api/server');
test('task API requires bearer token',async()=>{const db={health:async()=>({ok:true,postgisVersion:'test'}),listTasks:async()=>[],listAuditRuns:async()=>[],listMetrics:async()=>[]};const server=createServer({db,controlToken:'correct',coordinator:{submit:async()=>({task_id:'x'})}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{const bad=await fetch(url+'/api/tasks',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer wrong'},body:'{}'});assert.equal(bad.status,401);
 const overview=await fetch(url+'/api/overview');assert.equal(overview.status,401);const overviewOk=await fetch(url+'/api/overview',{headers:{authorization:'Bearer correct'}});assert.equal(overviewOk.status,200);const good=await fetch(url+'/api/tasks',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer correct'},body:JSON.stringify({role:'qa',type:'test'})});assert.equal(good.status,202);}finally{await new Promise(r=>server.close(r));}});
