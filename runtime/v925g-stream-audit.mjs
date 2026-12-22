import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256,WORLD_ORIGIN} from './v925e-data.mjs';
import {TerrainStream,accountedBytes} from './v925g-stream.mjs';
const [root,out]=process.argv.slice(2),manifest=JSON.parse(await readFile(join(root,'manifest.json')));
assert.equal(manifest.version,'V9.25-D');assert.equal(manifest.geometryChanged,false);assert.equal(manifest.heightResampled,false);
const records=new Map(manifest.tileRecords.map(r=>[r.key,r]));assert.equal(records.size,289);
const raw=await readFile(join(root,manifest.overview.file));assert.equal(await sha256(raw),manifest.overview.sha256);const overview=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const fetched=[];let block=null,fail=false;
const adapter={tiles:records,async overview(k){const r=records.get(k).coarse,v=new Float32Array(overview,r.offset,r.bytes/4);assert.equal(await sha256(v),r.sha256);return v},async detail(k){
 fetched.push(k);if(block){const b=block;block=null;await b.promise}
 if(fail){fail=false;throw Error('injected network failure')}
 const r=records.get(k).detail,b=await readFile(join(root,r.file));assert.equal(await sha256(b),r.sha256);for(const p of r.blocks)assert.equal(await sha256(b.subarray(p.offset,p.offset+p.bytes)),p.sha256);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}};
const events=[];let maxCpu=0,maxGpu=0,maxBatches=0,verticesVerified=0,samplerChecks=0,sharedNormalsChecked=0,reusedBatches=0;let peakCpuTransition=0,peakGpuTransition=0;
const bytesOf=s=>accountedBytes(s);
const stream=new TerrainStream(adapter,{onSwap({next,previous,added,removed}){
 // independently inspect every newly assembled GPU upload buffer against
 // the non-batched patches used by the height sampler.
 for(const b of added){let v=0,i=0;for(const p of b.parts){for(let j=0;j<p.positions.length;j+=3){
  if(b.positions[v*3+j]+b.origin[0]!==p.positions[j]+p.origin[0]||!Object.is(b.positions[v*3+j+1],p.positions[j+1])||b.positions[v*3+j+2]+b.origin[1]!==p.positions[j+2]+p.origin[1])throw Error('Batch coordinate mismatch '+JSON.stringify({batch:b.key,patch:p.key,j,v,bOrigin:b.origin,pOrigin:p.origin,b:[...b.positions.subarray(v*3+j,v*3+j+3)],p:[...p.positions.subarray(j,j+3)]}));
  for(let k=0;k<3;k++)if(!Object.is(b.normals[v*3+j+k],p.normals[j+k]))throw Error('Batch normal mismatch');verticesVerified++}
  for(let j=0;j<p.indices.length;j++)if(b.indices[i+j]!==p.indices[j]+v)throw Error('Batch index mismatch');
  v+=p.positions.length/3;i+=p.indices.length}assert.equal(v*3,b.positions.length);assert.equal(i,b.indices.length)}
 const shared=new Map();for(const p of next.patches.values()){
  for(const v of p.boundary){const i=v*3,k=(p.origin[0]+p.positions[i])+','+(p.origin[1]+p.positions[i+2]),r=[p.positions[i+1],...p.normals.subarray(i,i+3)];if(shared.has(k)){assert.deepEqual(r,shared.get(k));sharedNormalsChecked++}else shared.set(k,r)}
  const n=p.indices.length/3,off=Math.floor(n/2)*3;let x=0,z=0,h=0;for(let j=0;j<3;j++){const k=p.indices[off+j]*3;x+=p.positions[k]/3;z+=p.positions[k+2]/3;h+=p.positions[k+1]/3}
  const actual=next.height(x+p.origin[0],z+p.origin[1]);assert.notEqual(actual,null);assert.ok(Math.abs(actual-(h-WORLD_ORIGIN[2]))<1e-7);samplerChecks++;
 }
 for(const b of removed)assert.notEqual(next.batches.get(b.key),b);
 const s=bytesOf(next),peak=accountedBytes(previous,next);maxCpu=Math.max(maxCpu,s.cpuBytes);maxGpu=Math.max(maxGpu,s.gpuUploadBytes);peakCpuTransition=Math.max(peakCpuTransition,peak.cpuBytes);peakGpuTransition=Math.max(peakGpuTransition,peak.gpuUploadBytes);maxBatches=Math.max(maxBatches,next.batches.size);
 if(previous)reusedBatches+=next.batches.size-added.length;
 events.push({detail:[...next.tiles.values()].filter(t=>t.detail).map(t=>t.key),patches:next.patches.size,batches:next.batches.size,added:added.length,removed:removed.length,rebuilt:next.rebuilt,normalCopies:next.normalCopies,...s})
}});
function focus(k,distance=40){const r=records.get(k);return {x:r.sampleOriginEN[0]-WORLD_ORIGIN[0]+500,z:WORLD_ORIGIN[1]-r.sampleOriginEN[1]+500,distance}}
const init=await stream.init();assert.equal(init.status,'committed');assert.equal(stream.current.patches.size,1065);assert.ok(stream.current.batches.size<1065);console.log('Overview batches',stream.current.batches.size);
const ordered=[...records.keys()].sort(),a=ordered[Math.floor(ordered.length/2)],adj=records.get(a).neighbors.east??records.get(a).neighbors.south??ordered[0],far=ordered.at(-1),other=ordered[0];
for(const k of [a,adj,far]){const r=await stream.request(focus(k));assert.equal(r.status,'committed',JSON.stringify(r));assert.deepEqual(stream.active,[k]);assert.ok(r.rebuilt<1065);console.log('Detail switch',k,r.added,r.rebuilt)}
let r=await stream.request(focus(far));assert.equal(r.status,'unchanged');
fail=true;const old=stream.current;r=await stream.request(focus(other));assert.equal(r.status,'error');assert.equal(stream.current,old);
let release;block={promise:new Promise(res=>release=res)};const p=stream.request(focus(other)),q=stream.request(focus(a)),w=stream.request(focus(adj));assert.equal((await q).status,'superseded');release();assert.equal((await p).status,'superseded');assert.equal((await w).status,'committed');assert.deepEqual(stream.active,[adj]);
r=await stream.request(focus(adj,5000));assert.equal(r.status,'committed');assert.deepEqual(stream.active,[]);const coarseBatches=stream.current.batches.size;assert.equal(coarseBatches,events[0].batches);
const close=stream.close();assert.equal(close.length,coarseBatches);assert.equal(stream.current,null);
const summary={version:'V9.25-G',tiles:records.size,baselinePatches:events[0].patches,baselineBatches:coarseBatches,maxBatches,commits:events.length,events,detailFetches:fetched.length,staleRequests:stream.metrics.stale,expectedFailures:stream.metrics.errors,reusedBatches,verticesVerified,samplerChecks,sharedNormalsChecked,maxCpuTypedArrayBytes:maxCpu,maxGpuUploadBytes:maxGpu,peakCpuTransitionBytes:peakCpuTransition,peakGpuTransitionBytes:peakGpuTransition,peakReservedCpuBytes:stream.metrics.peakReservedCpuBytes,peakReservedGpuBytes:stream.metrics.peakReservedGpuBytes,cpuBudget:stream.cpuBudget,gpuBudget:stream.gpuBudget,browserTested:false,releaseAllowed:false,geometryChanged:false};
assert.ok(summary.peakReservedCpuBytes<=summary.cpuBudget&&summary.peakReservedGpuBytes<=summary.gpuBudget);await mkdir(out,{recursive:true});await writeFile(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
