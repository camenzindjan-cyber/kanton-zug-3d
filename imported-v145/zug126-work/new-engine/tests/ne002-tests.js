/* NE-002 regression tests: node new-engine/tests/ne002-tests.js */
const fs=require('fs'),path=require('path'),vm=require('vm');
const here=__dirname,base=path.resolve(here,'..');
const records=JSON.parse(fs.readFileSync(path.join(here,'fixtures/ne002-targets-v141.json'),'utf8'));
const ids=[374,824,826,2286,2294,5454,12847,14501,14502,17244,17524,18549,20843,20856];
const ctx={console,Map,Number,Math,Array,Object,Set,Float32Array,Uint32Array,Date};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['core/schema.js','data/legacy-adapter.js','validation/polygon-validator.js','ne002/analyzer.js'])vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx,{filename:f});
ctx.__ZUG_LEGACY_BRIDGE={sourceVersion:141,getBuildingCount:()=>21573,getBuildingRecord:id=>records[String(id)]||null,getTerrainHeight:()=>0,getRoofTileKeys:()=>[],getMetadata:()=>({buildingCount:21573})};
const api=ctx.ZUG_NEW_ENGINE.ne002;let failed=0;
function check(name,ok){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)failed++;}
check('target-list-exactly-14',api.targetIds.length===14&&api.targetIds.join(',')===ids.join(','));
const report=api.analyze();
check('report-scope-14',report.results.length===14&&report.summary.total===14);
check('all-14-match-NE001-baseline',report.summary.baselineMatched===14&&report.summary.baselineMismatch===0);
check('issue-totals-match-NE001',JSON.stringify(report.summary.issueCounts)===JSON.stringify({doppelter_punkt:8,t_kontakt:42,kollinear_kontakt:2,kollinear_ueberlappung:1,kreuzung:1}));
check('crossing-is-isolated-to-20856',report.summary.criticalBuildings.length===1&&report.summary.criticalBuildings[0]===20856);
check('report-read-only',report.safety.readOnly&&report.safety.sourceMutated===false&&report.summary.sourceMutated===false);
check('no-repair-or-scene-integration',report.safety.automaticRepair===false&&report.safety.mainSceneIntegration===false&&report.summary.automaticRepairs===0&&report.summary.sceneIntegrations===0);
check('per-building-source-version',report.results.every(r=>r.sourceVersion===141));
check('coordinate-evidence-present',report.results.every(r=>r.issues.every(i=>i.coordinate||i.edgeA&&i.edgeB)));
check('missing-building-not-assessed',api.inspect(99999).status==='nicht_bewertbar');
const before=JSON.stringify(records['374'].ring);api.inspect(374);check('source-fixture-unchanged',before===JSON.stringify(records['374'].ring));
if(failed)process.exit(1);console.log('NE-002 tests passed: 10.');
