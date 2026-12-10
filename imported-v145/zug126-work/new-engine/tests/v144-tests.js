/* V144 baseline automation/repair safety/regression tests: node new-engine/tests/v144-tests.js */
const fs=require('fs'),vm=require('vm'),path=require('path');
const base=path.resolve(__dirname,'..');
const ctx={console,Map,Number,Math,Array,Object,Set,Float32Array,Uint32Array,Date,Promise,setTimeout,clearTimeout};ctx.globalThis=ctx;vm.createContext(ctx);
const files=['core/schema.js','data/legacy-adapter.js','validation/polygon-validator.js','geometry/wall-generator.js','core/pipeline.js','ne002/analyzer.js','repair/safe-candidates.js','storage/audit-store.js','regression/fingerprint.js','regression/compare.js','automation/audit-runner.js'];
for(const f of files)vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx,{filename:f});
const api=ctx.ZUG_NEW_ENGINE;let failures=0;
function check(n,v){console.log((v?'PASS ':'FAIL ')+n);if(!v)failures++;}
const data={0:{id:0,ring:[[0,0],[10,0],[10,10],[0,10]],attributes:[100]},1:{id:1,ring:[[0,0],[10,0],[10,0],[10,10],[0,10]],attributes:[100]},2:{id:2,ring:[[0,0],[10,10],[0,10],[10,0]],attributes:[100]}};
const before=JSON.stringify(data);
ctx.__ZUG_LEGACY_BRIDGE={sourceVersion:141,getBuildingCount:()=>3,getBuildingRecord:id=>data[id]||null,getTerrainHeight:()=>0,getRoofTileKeys:()=>[],getMetadata:()=>({buildingCount:3})};
const rec=api.adapter.getBuilding(1),candidate=api.safeCandidates.propose(rec,api.polygonValidator);
check('safe-candidate-created-for-adjacent-exact-duplicate',candidate.status==='sicherer_kandidat_nicht_uebernommen'&&candidate.after.issueCount===0);
check('candidate-does-not-mutate-source',JSON.stringify(data)===before&&candidate.applied===false&&candidate.sourceMutated===false);
const ambiguous=api.safeCandidates.propose(api.adapter.getBuilding(2),api.polygonValidator);
check('self-crossing-is-not-auto-repaired',ambiguous.status==='keine_sichere_korrektur');
const fp=api.fingerprint.hash(rec),reg0=api.regression.compare({'1':fp},null),reg1=api.regression.compare({'1':fp},{'1':fp}),reg2=api.regression.compare({'1':'changed'},{'1':fp});
check('first-run-creates-baseline',reg0.baselineCreated&&reg0.added===1);
check('matching-baseline-has-no-regression',reg1.status==='keine_quellabweichung');
check('changed-source-is-detected',reg2.status==='quellabweichung'&&reg2.changed===1);
(async()=>{
 const report=await api.auditRunner.run({batchSize:1});
 check('automatic-full-scan-covers-all-fixture-buildings',report.summary.total===3);
 check('full-scan-identifies-valid-invalid-counts',report.summary.valid===1&&report.summary.invalid===2);
 check('full-scan-does-not-apply-repairs',report.summary.automaticRepairsApplied===0&&report.safety.automaticRepairApplied===false);
 check('full-scan-explicitly-leaves-visual-check-open',report.summary.visualChecksCompleted===0&&report.safety.visualStatus==='not_run');
 check('audit-store-saves-run', (await api.auditStore.getRuns()).length===1);
 check('original-fixture-unchanged-after-complete-pipeline',JSON.stringify(data)===before);
 if(failures)process.exit(1);console.log('V144 tests passed: 11.');
})().catch(e=>{console.error(e);process.exit(1);});
