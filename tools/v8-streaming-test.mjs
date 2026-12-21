import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {TerrainStore, TerrainLoadError, loadTerrainBlock} from './v8-streaming.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const dir=resolve(process.argv[2]);
const {terrain}=await import(pathToFileURL(dir+'/reference.mjs'));
const floats=b=>new Float32Array(b.buffer,b.byteOffset,b.byteLength/4);
const native=floats(readFileSync(dir+'/native.bin'));
const read=name=>floats(gunzipSync(readFileSync(dir+'/terrain/'+name)));
const store=new TerrainStore(read('coarse.bin.gz'),async id=>read(id+'.bin.gz'));
const origin=[2683500,1225500,553.9292602539062];
const checks=[];
for(const [cx,cy] of [[1240,1240],[0,0],[2499,2499],[20,2480],[260,750]])for(const d of [5000,3000,1000,100]){
  const m=await store.build(origin,cx,cy,d),expected=terrain(native,origin,cx,cy,d);
  assert.deepEqual(m.positions,expected.positions);
  assert.deepEqual(m.indices,expected.indices);
  assert.deepEqual(m.xs,expected.xs);assert.deepEqual(m.ys,expected.ys);
  assert(store.cache.size<=36);
  if(cx===1240&&cy===1240&&d===5000)assert.equal(m.tiles,0);
  checks.push({cx,cy,d,triangles:m.indices.length/3,tiles:m.tiles});
}
const fresh=new TerrainStore(read('coarse.bin.gz'),async id=>read(id+'.bin.gz'));
const stress=[];
for(const [cx,cy,d] of [[1240,1240,5000],[1240,1240,3000],[1240,1240,1000],[1240,1240,100],[1240,1240,5000],[1240,1240,100],[1500,1240,100],[1500,1500,100],[1240,1240,100],[2499,0,100],[0,2499,100],[1240,1240,100]]){
  const prior=new Set(fresh.cache.keys()),before=fresh.requests,hits=fresh.hits;
  const m=await fresh.build(origin,cx,cy,d),expected=terrain(native,origin,cx,cy,d);
  assert.deepEqual(m.positions,expected.positions);assert.deepEqual(m.indices,expected.indices);
  assert.deepEqual(m.xs,expected.xs);assert.deepEqual(m.ys,expected.ys);
  assert(fresh.cache.size<=36);
  // Independent expected block IDs from the reference axes, not the cache implementation.
  const ids=new Set();
  for(const y of expected.ys)for(const x of expected.xs)if((x%10!==0&&x!==2499)||(y%10!==0&&y!==2499))ids.add(Math.floor(y/250)*10+Math.floor(x/250));
  const misses=[...ids].filter(id=>!prior.has(id)).length;
  assert.equal(fresh.requests-before,misses);assert.equal(fresh.hits-hits,ids.size-misses);
  stress.push({cx,cy,d,misses,hits:fresh.hits-hits,cache:fresh.cache.size});
}
assert.deepEqual(stress.slice(0,6).map(v=>v.misses),[0,36,0,0,0,0]);
const resilience=[];
const compressed=readFileSync(dir+'/terrain/0.bin.gz'),spec=JSON.parse(readFileSync(dir+'/terrain/manifest.json')).tiles['0.bin.gz'];
const response=()=>new Response(compressed);
let attempts=0;
const recovered=await loadTerrainBlock('tile',spec,{fetchImpl:async()=>++attempts===1?new Response(null,{status:503}):response(),delays:[0]});
assert.deepEqual(recovered,read('0.bin.gz'));assert.equal(attempts,2);resilience.push('HTTP 503 then success');
attempts=0;
await assert.rejects(loadTerrainBlock('tile',spec,{fetchImpl:async()=>{attempts++;return new Response(gzipSync(Buffer.alloc(spec.bytes)));},delays:[0]}),TerrainLoadError);
assert.equal(attempts,2);resilience.push('Wrong checksum rejected');
await assert.rejects(loadTerrainBlock('tile',spec,{fetchImpl:async()=>new Response(compressed.subarray(0,20)),delays:[]}),TerrainLoadError);resilience.push('Truncated gzip rejected');
attempts=0;
await assert.rejects(loadTerrainBlock('tile',spec,{fetchImpl:async(_,{signal})=>{attempts++;return new Promise((_r,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));},timeoutMs:10,delays:[0]}),TerrainLoadError);
assert.equal(attempts,2);resilience.push('Bounded timeout');
let fail=true,active=0,peak=0,calls=0;
const retryStore=new TerrainStore(read('coarse.bin.gz'),async id=>{
  active++;peak=Math.max(peak,active);const index=++calls;
  try{await new Promise(r=>setTimeout(r,index===1?1:5));if(fail&&index===1)throw new TerrainLoadError('Injected failure');return read(id+'.bin.gz');}finally{active--;}
});
await assert.rejects(retryStore.build(origin,1240,1240,3000),TerrainLoadError);
assert.equal(active,0);assert.equal(peak,4);assert.equal(retryStore.cache.size,3);
fail=false;const beforeRetry=calls;
const repaired=await retryStore.build(origin,1240,1240,3000);
assert.equal(calls-beforeRetry,33);assert.deepEqual(repaired.positions,terrain(native,origin,1240,1240,3000).positions);
assert.deepEqual(repaired.indices,terrain(native,origin,1240,1240,3000).indices);
resilience.push('Failed batch drains, valid siblings reused and exact mesh recovered');
console.log(JSON.stringify({status:'passed',checks,stress,resilience},null,2));
