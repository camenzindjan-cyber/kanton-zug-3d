/* V146 pipeline scheduling regression tests. */
const fs=require('fs'),vm=require('vm');
const ctx={console,Map,Number,Math,Array,Object,Set,Float32Array,Uint32Array,setTimeout};ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../core/pipeline.js'),'utf8'),ctx,{filename:'pipeline.js'});
let inspected=0;
ctx.ZUG_NEW_ENGINE.adapter={getCount:()=>37};
ctx.ZUG_NEW_ENGINE.polygonValidator={validate:()=>({status:'geometrisch_gueltig',valid:true,pointCount:4,area:100,orientation:'ccw',issues:[],relations:{}})};
ctx.ZUG_NEW_ENGINE.adapter.getBuilding=id=>({id,sourceVersion:141,footprint:[[0,0],[10,0],[10,10],[0,10]],sourceAttributes:[],sourceFlags:{}});
const original=ctx.ZUG_NEW_ENGINE.pipeline.inspectBuilding;
ctx.ZUG_NEW_ENGINE.pipeline.inspectBuilding=function(id){inspected++;return original(id);};
function check(name,ok){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1;}
const empty=ctx.ZUG_NEW_ENGINE.pipeline.scan([],()=>{},(results,summary)=>{
  check('empty scan completes without inspecting an undefined ID',results.length===0&&summary.total===0&&inspected===0);
});
check('scan exposes bounded time-slice metadata',empty.total===0&&empty.timeBudgetMs===8&&empty.batchSize>=1);
const run=ctx.ZUG_NEW_ENGINE.pipeline.scan(null,(done,total)=>{},(results,summary)=>{
  check('full scan processes every requested record',results.length===37&&summary.total===37&&summary.valid===37&&inspected===37);
  console.log('V146 pipeline tests completed.');
},7);
check('caller batch size remains an upper bound',run.batchSize===7);
