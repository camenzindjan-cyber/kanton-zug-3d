/* Node-Tests: node new-engine/tests/node-tests.js */
const fs=require('fs'),vm=require('vm');
const ctx={console,Map,Number,Math,Array,Object,Set,Float32Array,Uint32Array};ctx.globalThis=ctx;ctx.setTimeout=setTimeout;vm.createContext(ctx);
for(const f of ['new-engine/core/schema.js','new-engine/data/legacy-adapter.js','new-engine/validation/polygon-validator.js','new-engine/geometry/wall-generator.js','new-engine/core/pipeline.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
const v=ctx.ZUG_NEW_ENGINE.polygonValidator;
const cases=[
 ['simple-square',[[0,0],[10,0],[10,10],[0,10]],true],
 ['concave-L',[[0,0],[8,0],[8,3],[3,3],[3,8],[0,8]],true],
 ['duplicate-point',[[0,0],[10,0],[10,10],[10,0],[0,10]],false],
 ['bow-tie',[[0,0],[10,10],[0,10],[10,0]],false],
 ['zero-area',[[0,0],[1,0],[2,0]],false],
 ['bad-number',[[0,0],[1,0],[NaN,1]],false]
];
let failed=0,passed=0;
function check(name,ok){console.log((ok?'PASS ':'FAIL ')+name);if(ok)passed++;else failed++;}
for(const [name,ring,want] of cases)check(name,v.validate(ring).valid===want);
// Read-only adapter contract: returned arrays must be defensive copies.
ctx.__ZUG_LEGACY_BRIDGE={sourceVersion:141,getBuildingCount:()=>1,getBuildingRecord:()=>({id:0,ring:[[0,0],[5,0],[5,5],[0,5]],attributes:[100,0,0,0,0,0],roofMeasurementDatasetPresent:true,roofUVDatasetPresent:false}),getTerrainHeight:()=>10,getRoofTileKeys:()=>[],getMetadata:()=>({buildingCount:1})};
const rec=ctx.ZUG_NEW_ENGINE.adapter.getBuilding(0);rec.footprint[0][0]=999;rec.sourceAttributes[0]=999;check('adapter-defensive-copy',ctx.ZUG_NEW_ENGINE.adapter.getBuilding(0).footprint[0][0]===0&&ctx.ZUG_NEW_ENGINE.adapter.getBuilding(0).sourceAttributes[0]===100);check('adapter-lru-cache-hit',ctx.ZUG_NEW_ENGINE.adapter.cacheStats().hits>=2&&ctx.ZUG_NEW_ENGINE.adapter.cacheStats().entries===1);check('adapter-fresh-read-bypasses-cache',ctx.ZUG_NEW_ENGINE.adapter.getBuildingFresh(0).footprint[0][0]===0);
// LRU capacity/recency test: a recently used entry must survive eviction.
ctx.ZUG_NEW_ENGINE.adapter.clearCache();
ctx.__ZUG_LEGACY_BRIDGE.getBuildingCount=()=>514;
ctx.__ZUG_LEGACY_BRIDGE.getBuildingRecord=id=>({id,ring:[[0,0],[5,0],[5,5],[0,5]],attributes:[100,0,0,0,0,0]});
for(let id=0;id<512;id++)ctx.ZUG_NEW_ENGINE.adapter.getBuilding(id);
ctx.ZUG_NEW_ENGINE.adapter.getBuilding(0); // promote 0 to most-recently-used
ctx.ZUG_NEW_ENGINE.adapter.getBuilding(512); // evicts 1, not 0
const beforeEvictedRead=ctx.ZUG_NEW_ENGINE.adapter.cacheStats();
ctx.ZUG_NEW_ENGINE.adapter.getBuilding(1);
const afterEvictedRead=ctx.ZUG_NEW_ENGINE.adapter.cacheStats();
check('adapter-lru-promotes-recent-hit-and-evicts-oldest',beforeEvictedRead.entries===512&&beforeEvictedRead.hits===1&&afterEvictedRead.misses===514&&afterEvictedRead.entries===512&&afterEvictedRead.policy==='LRU-O(1)');
ctx.ZUG_NEW_ENGINE.adapter.clearCache();
ctx.__ZUG_LEGACY_BRIDGE.getBuildingCount=()=>1;
// Minimal Three.js mock tests wall-candidate generation without a renderer.
class MockGeometry{constructor(){this.attributes={};}setAttribute(k,v){this.attributes[k]=v;}computeVertexNormals(){}computeBoundingBox(){}}
class MockAttr{constructor(array,itemSize){this.array=array;this.itemSize=itemSize;}}
ctx.THREE={BufferGeometry:MockGeometry,Float32BufferAttribute:MockAttr};
const rec2=ctx.ZUG_NEW_ENGINE.adapter.getBuilding(0);const candidate=ctx.ZUG_NEW_ENGINE.wallGenerator.buildCandidate(rec2,()=>10,ctx.THREE);
check('wall-candidate-created',candidate.ok===true&&candidate.metadata.triangles===8&&candidate.metadata.insertedIntoMainScene===false);
const mesh=ctx.ZUG_NEW_ENGINE.wallGenerator.validateGeometry(candidate.geometry);
check('wall-mesh-has-no-degenerate-duplicate-or-nonmanifold-faces',mesh.valid===true&&mesh.triangleCount===8&&mesh.degenerateTriangles===0&&mesh.duplicateFaces===0&&mesh.nonManifoldEdges===0);
check('wall-mesh-open-top-bottom-boundaries-explicitly-reported',mesh.boundaryEdges===8&&mesh.closedManifold===false);
const roof=new MockGeometry();roof.setAttribute('position',new MockAttr([-2.5,20,-2.5,2.5,20,2.5,2.5,20,-2.5,-2.5,20,-2.5,-2.5,20,2.5,2.5,20,2.5],3));
const roofCheck=ctx.ZUG_NEW_ENGINE.wallGenerator.validateRoofGeometry(roof,candidate.geometry);
check('roof-mesh-upward-facing-and-top-edge-matches-wall',roofCheck.valid&&roofCheck.orientation.upwardTriangles===2&&roofCheck.orientation.downwardTriangles===0&&roofCheck.roofWallConnection.valid&&roofCheck.roofWallConnection.matchedRoofEdges===4);
const invertedRoof=new MockGeometry();invertedRoof.setAttribute('position',new MockAttr([-2.5,20,-2.5,2.5,20,-2.5,2.5,20,2.5,-2.5,20,-2.5,2.5,20,2.5,-2.5,20,2.5],3));
const invertedCheck=ctx.ZUG_NEW_ENGINE.wallGenerator.validateRoofGeometry(invertedRoof,candidate.geometry);
check('roof-mesh-inverted-winding-is-rejected',!invertedCheck.valid&&invertedCheck.orientation.downwardTriangles===2);
const bad=ctx.ZUG_NEW_ENGINE.wallGenerator.buildCandidate({id:2,footprint:[[0,0],[10,10],[0,10],[10,0]],sourceAttributes:[100]},()=>10,ctx.THREE);
check('invalid-ring-blocks-wall-generation',bad.ok===false&&bad.geometry===null);
if(failed)process.exit(1);
console.log('All tests passed: '+passed+'.');
