'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {recordMetric}=require('../monitoring/metrics');
test('metrics collector persists allowlisted finite measurements',async()=>{
 const values=[],db={recordMetric:async x=>values.push(x)};
 await recordMetric(db,{name:'fps',value:58.5,unit:'frames_per_second',buildVersion:'146'});
 assert.equal(values.length,1);assert.equal(values[0].value,58.5);
});
test('metrics collector rejects unknown and invalid measurements',async()=>{
 const db={recordMetric:async()=>{}};
 await assert.rejects(()=>recordMetric(db,{name:'secret',value:1,unit:'x'}),/allowlisted/);
 await assert.rejects(()=>recordMetric(db,{name:'fps',value:NaN,unit:'fps'}),/finite/);
 await assert.rejects(()=>recordMetric(db,{name:'fps',value:-1,unit:'fps'}),/negative/);
});
