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
  assert(store.cache.size<=16);
  if(cx===1240&&cy===1240&&d===5000)assert.equal(m.tiles,0);
  checks.push({cx,cy,d,triangles:m.indices.length/3,tiles:m.tiles});
}
console.log(JSON.stringify({status:'passed',checks},null,2));
