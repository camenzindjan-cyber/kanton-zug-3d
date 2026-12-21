import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {TerrainStore} from './v8-streaming.mjs';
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
console.log(JSON.stringify({status:'passed',checks,stress},null,2));
