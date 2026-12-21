import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'diag-v910');
const {TerrainStore,loadOverviewCenters}=await import(pathToFileURL(path.join(root,'v8-streaming.mjs')));
const raw=await fs.readFile(path.join(root,'terrain/overview-centers.bin'));
const fetchImpl=async()=>new Response(raw);
const ok=await loadOverviewCenters('test',{fetchImpl});assert.equal(ok.error,null);assert.equal(ok.centers.size,2500);
for(const f of [async()=>new Response('',{status:404}),async()=>new Response(raw.subarray(1)),async()=>{const bad=Buffer.from(raw);bad[8]^=1;return new Response(bad);}]){const r=await loadOverviewCenters('test',{fetchImpl:f});assert.equal(r.centers.size,0);assert(r.error);}
const timeout=await loadOverviewCenters('test',{timeoutMs:5,fetchImpl:(_,o)=>new Promise((resolve,reject)=>o.signal.addEventListener('abort',()=>reject(Error('timeout')),{once:true}))});assert(timeout.error&&timeout.centers.size===0);
const read=async n=>{const b=await fs.readFile(path.join(root,'terrain',n));return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const native=new Map(),load=async id=>{if(!native.has(id))native.set(id,await read(id+'.bin'));return native.get(id);};
const coarse=await read('coarse.bin'),origin=[2683500,1225500,553.9292602539062];
const index=i=>i===2499?250:i%10===0?i/10:-1;
const fan=new TerrainStore(coarse,load,36,ok.centers),base=new TerrainStore(coarse,load);
for(const [id,h] of ok.centers){const x0=id%250*10,y0=Math.floor(id/250)*10,x=Math.floor((x0+Math.min(x0+10,2499))/2),y=Math.floor((y0+Math.min(y0+10,2499))/2),tile=await load(Math.floor(y/250)*10+Math.floor(x/250));assert.equal(h,tile[(y%250)*250+x%250]);}
let builds=0,centerChecks=0,nativeChecks=0;
for(const [cx,cy] of [[1240,1240],[0,0],[2499,2499],[240,1740]])for(const distance of [8000,3000,1000,300]){
 const a=await fan.build(origin,cx,cy,distance),b=await base.build(origin,cx,cy,distance),nx=a.xs.length,ny=a.ys.length;
 assert.deepEqual(a.xs,b.xs);assert.deepEqual(a.ys,b.ys);assert.deepEqual(a.positions.subarray(0,b.positions.length),b.positions);
 assert.equal(a.indices.length,b.indices.length+a.fans*6);assert.equal(a.positions.length,b.positions.length+a.fans*3);assert.equal(fan.requests,base.requests);assert(fan.cache.size<=36);
 let i=0,v=nx*ny,count=0;
 for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const tl=y*nx+x,bl=tl+nx,tr=tl+1,br=bl+1,ix=index(a.xs[x]),iy=index(a.ys[y]),id=iy*250+ix;
  if(ix>=0&&iy>=0&&index(a.xs[x+1])===ix+1&&index(a.ys[y+1])===iy+1&&ok.centers.has(id)){
   assert.deepEqual([...a.indices.subarray(i,i+12)],[tl,bl,v,bl,br,v,br,tr,v,tr,tl,v]);i+=12;
   assert.deepEqual([...a.positions.subarray(v*3,v*3+3)],[Math.fround(2681001+2*Math.floor((a.xs[x]+a.xs[x+1])/2)-origin[0]),Math.fround(ok.centers.get(id)-origin[2]),Math.fround(-(1227999-2*Math.floor((a.ys[y]+a.ys[y+1])/2)-origin[1]))]);v++;count++;centerChecks++;
  }else{assert.deepEqual([...a.indices.subarray(i,i+6)],[tl,bl,tr,tr,bl,br]);i+=6;nativeChecks++;}
 }
 assert.equal(count,a.fans);assert.equal(i,a.indices.length);assert.equal(v,a.positions.length/3);
 if(cx===1240&&cy===1240&&distance===8000){assert.equal(a.fans,2500);assert.equal(a.indices.length/3,130000);assert.equal(b.indices.length/3,125000);}
 builds++;
}
console.log(JSON.stringify({status:'PASS',builds,centerChecks,nativeCellsUnchanged:nativeChecks,cacheCap:36,records:2500,invalidDataFallbacks:4}));
