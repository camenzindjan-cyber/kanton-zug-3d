import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
const root=path.resolve(process.argv[2]||'diag-v98');
const {TerrainStore,loadTerrainBlock}=await import(pathToFileURL(path.join(root,'v8-streaming.mjs')));
const manifest=JSON.parse(await fs.readFile(path.join(root,'terrain/manifest.json'),'utf8'));
const origin=[2683500,1225500,553.9292602539062];
const expected={...manifest.tiles,'coarse.bin':manifest.coarse};
let fetched=0;const fetchImpl=async name=>{fetched++;return new Response(await fs.readFile(path.join(root,'terrain',name)));};
const load=name=>loadTerrainBlock(name,expected[name],{fetchImpl,delays:[0,0]});
const coarse=await load('coarse.bin'),store=new TerrainStore(coarse,id=>load(id+'.bin'));
// Independently check every native block hash via runtime loader and retain an oracle for vertex comparison.
const native=new Map();
for(let i=0;i<100;i++)native.set(i,await load(i+'.bin'));
const centers=[[0,0],[2499,2499],[0,2499],[2499,0],[250,250],[1250,1250],[249,249],[500,500],[1000,2000],[2000,1000],[1750,1750],[1250,1250]];
const report={node:process.version,platform:process.platform,scope:'Node local CPU; exact V9.8 terrain blocks; not physical device performance',builds:[],retry:[]};
for(const [cx,cy] of centers)for(const distance of [8000,3000,1000,300]){
 const t=performance.now(),mesh=await store.build(origin,cx,cy,distance),ms=performance.now()-t;
 let i=0;
 for(const y of mesh.ys)for(const x of mesh.xs){
  const id=Math.floor(y/250)*10+Math.floor(x/250),h=native.get(id)[(y%250)*250+(x%250)];
  assert.equal(mesh.positions[i++],Math.fround(2681001+2*x-origin[0]));
  assert.equal(mesh.positions[i++],Math.fround(h-origin[2]));
  assert.equal(mesh.positions[i++],Math.fround(-(1227999-2*y-origin[1])));
 }
 assert.equal(i,mesh.positions.length);assert.equal(mesh.indices.length,(mesh.xs.length-1)*(mesh.ys.length-1)*6);
 assert(store.cache.size<=36);assert(store.cache.size*250*250*4<=9000000);
 report.builds.push({cx,cy,distance,ms,vertices:mesh.positions.length/3,triangles:mesh.indices.length/3,cacheTiles:store.cache.size,cacheBytes:store.cache.size*250*250*4,requests:store.requests,hits:store.hits});
}
// Verify corrupt and unavailable payloads retry, reject and recover.
const good=await fs.readFile(path.join(root,'terrain/0.bin'));
for(const mode of ['http','corrupt']){
 let attempts=0,failures=0;
 const bad=()=>mode==='http'?new Response('',{status:503}):new Response(good.subarray(0,good.length-4));
 const value=await loadTerrainBlock('0.bin',expected['0.bin'],{delays:[0,0],fetchImpl:async()=>{attempts++;return attempts<3?bad():new Response(good);},onFailure:()=>failures++});
 assert.equal(attempts,3);assert.equal(failures,2);assert.deepEqual(value,native.get(0));
 let terminal=0;
 await assert.rejects(loadTerrainBlock('0.bin',expected['0.bin'],{delays:[0,0],fetchImpl:async()=>{terminal++;return bad();}}),/Geländeblock nicht verfügbar/);assert.equal(terminal,3);
 report.retry.push({mode,successfulAttempts:attempts,failedBeforeRecovery:failures,terminalAttempts:terminal});
}
report.summary={builds:report.builds.length,validatedVertices:report.builds.reduce((s,r)=>s+r.vertices,0),peakCacheBytes:Math.max(...report.builds.map(r=>r.cacheBytes)),maxBuildMs:Math.max(...report.builds.map(r=>r.ms)),medianBuildMs:report.builds.map(r=>r.ms).sort((a,b)=>a-b)[Math.floor(report.builds.length/2)],totalTileRequests:store.requests,cacheHits:store.hits};
await fs.writeFile(process.argv[3]||'v98-stream-stress-report.json',JSON.stringify(report,null,2)+'\n');
console.log(report.summary,report.retry);
