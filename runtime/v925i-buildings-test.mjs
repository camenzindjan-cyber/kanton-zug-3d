import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD_ORIGIN,chunkTranslation} from './v925e-data.mjs';
import {BuildingStream,BuildingCoverage,chooseBuildings,collisionEntries,buildingNormals} from './v925i-buildings.mjs';
const [E,N,H]=WORLD_ORIGIN;
function chunk(name,x=0,z=0){
 const c={name,originENH:[E,N,500],vertexCount:4,indexCount:6,bytes:72,objects:[{tile:name,fid:1,vertexOffset:0,vertices:4,indexOffset:0,triangles:2,boundsENH:[E+x,E+x,N-z-5,N-z+5,H-1,H+5]}]};
 const p=Float32Array.from([x,H-501,z-5,x,H-495,z-5,x,H-501,z+5,x,H-495,z+5]),i=Uint32Array.from([0,1,2,2,1,3]);
 return [c,{positions:p,indices:i,translation:chunkTranslation(c),objects:c.objects}]
}
function adapter(...cs){const chunks=new Map(cs.map(([c])=>[c.name,c])),d=new Map(cs.map(([c,v])=>[c.name,v]));return{chunks,loads:0,async building(k){this.loads++;return d.get(k)}}}
const f=(x=0,z=0,distance=10)=>({x,z,cameraX:x,cameraZ:z,distance});
test('same indexed render world vertices for collider, no added vertex rounding',()=>{const [c,d]=chunk('a');const e=collisionEntries(d);assert.equal(e.length,1);assert.equal(e[0].original.length,18);for(let i=0;i<d.indices.length;i++)for(let j=0;j<3;j++)assert.equal(e[0].original[i*3+j],d.positions[d.indices[i]*3+j]+d.translation[j]);const n=buildingNormals(d.positions,d.indices);assert.ok(n.every(Number.isFinite))});
test('missing chunk fails closed, actual wall blocks sweep after loading',async()=>{const a=adapter(chunk('wall')),s=new BuildingStream(a);assert.equal(s.collision.sweep([-2,2,0],[2,2,0]),false);assert.equal(s.collision.sweep([-2,100,0],[2,100,0]),true);assert.equal((await s.request(f())).status,'committed');assert.equal(s.collision.sweep([-2,2,0],[2,2,0]),false);assert.equal(s.collision.sweep([-2,2,0],[-1,2,0]),true);assert.ok(s.collision.stats().sweepBlocks>0);assert.equal(s.collision.safe(0,0,()=>0),false)});
test('collision boundary coverage mandatory even if visual target elsewhere',()=>{const a=adapter(chunk('camera',0),chunk('view',3000));const c=new BuildingCoverage(a.chunks);const p=chooseBuildings(c,{x:3000,z:0,cameraX:0,cameraZ:0,distance:50},{maxChunks:1});assert.deepEqual(p.names,['camera']);assert.deepEqual(p.required,['camera'])});
test('coverage does not treat broad phase AABB as solid building',()=>{const a=adapter(chunk('wall')),c=new BuildingCoverage(a.chunks);assert.deepEqual(c.required([-2,-1,0,3,-1,1]),[]);assert.deepEqual(c.required([-2,2,0,3,-1,1]),['wall'])});
test('mandatory budget failure before fetching',async()=>{const a=adapter(chunk('a'),chunk('b',10));const s=new BuildingStream(a,{maxChunks:1});assert.equal((await s.request(f())).status,'error');assert.equal(a.loads,0);assert.equal(s.current,null)});
test('missing guard prevents unsafe ground move and spawn',()=>{const s=new BuildingStream(adapter(chunk('wall')));assert.deepEqual(s.collision.move(-2,0,4,0,()=>0),{x:-2,z:0});assert.equal(s.collision.spawn(-2,0,()=>0),null)});
test('stale request, reuse, rollback on hook failure',async()=>{const a=adapter(chunk('a'),chunk('b',3000));const original=a.building.bind(a);let release,fail=false;a.building=k=>k==='a'&&!release?new Promise(r=>release=()=>r(original(k))):original(k);const s=new BuildingStream(a,{onSwap(){if(fail)throw Error('reject')}});const p=s.request(f()),q=s.request(f(3000));release();assert.equal((await p).status,'superseded');assert.equal((await q).status,'committed');const old=s.current;fail=true;assert.equal((await s.request(f())).status,'error');assert.equal(s.current,old);fail=false;assert.equal((await s.request(f(3000))).status,'unchanged');assert.equal(s.close().length,1)});
test('collision entries retain unique tile and FID identities',()=>{const [,a]=chunk('a'),[,b]=chunk('b');assert.notEqual(collisionEntries(a)[0].id,collisionEntries(b)[0].id)});
