import test from 'node:test';
import assert from 'node:assert/strict';
import {stageFullBuildings} from './v925ig-visual.mjs';
function fixture(){const objects=[{tile:'a',fid:1}],positions=new Float32Array([0,0,0,1,0,0,0,1,0]),indices=new Uint32Array([0,1,2]);return {chunks:new Map([['a',{bytes:48,vertexCount:3,indexCount:3,objects}]]),async building(){return {positions,indices,objects,translation:[0,0,0]}}}}
const opts={expectedObjects:1,expectedChunks:1};
test('exact buffers and full coverage',async()=>{const a=fixture(),d=await a.building(),r=await stageFullBuildings(a,opts);assert.equal(r.batches.get('a').positions,d.positions);assert.equal(r.batches.get('a').indices,d.indices);assert.equal(r.objects,1);assert.equal(r.bytes,84)});
test('budget fails before loading',async()=>{const a=fixture();a.building=()=>{throw Error('unexpected load')};await assert.rejects(stageFullBuildings(a,{...opts,budget:83}),/budget/)});
test('missing chunk fails',async()=>assert.rejects(stageFullBuildings(fixture(),{...opts,expectedChunks:2}),/chunk count/));
test('aborted staging fails',async()=>{const c=new AbortController();c.abort();await assert.rejects(stageFullBuildings(fixture(),{...opts,signal:c.signal}),{name:'AbortError'})});
