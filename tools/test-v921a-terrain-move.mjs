import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),{createBuildingCollision}=await import(pathToFileURL(root+'/building-collision.mjs'));
let checks=0;const c=createBuildingCollision([]);
for(const grade of [-1,-.8,-.5,-.1,0,.1,.5,.8,1])for(const sign of [-1,1]){
 const h=x=>grade*x,dist=3,p=c.move(0,0,sign*dist,0,h);
 assert(Math.abs(p.x-sign*dist/Math.hypot(1,grade))<1e-8,'constant walk distance '+grade);
 assert(Math.abs(Math.hypot(p.x,h(p.x))-dist)<1e-8);checks++;
}
for(const grade of [-1.01,-2,1.01,2]){const b=c.stats().terrainBlocks,p=c.move(0,0,3,0,x=>x*grade);assert.equal(p.x,0);assert(c.stats().terrainBlocks>b);checks++;}
const cliff=x=>x<1?0:3;const edge=c.move(0,0,20,0,cliff);assert(edge.x<1&&edge.x>.8,'cliff crossing blocked');
const hole=x=>x<1?0:null;assert(c.move(0,0,20,0,hole).x<1);
const contour=c.move(0,0,3,3,x=>2*x);assert(contour.x<.001&&contour.z>2.9,'steep direction blocked, contour remains accessible');checks+=3;
const {TerrainStore,loadOverviewCenters}=await import(pathToFileURL(root+'/v8-streaming.mjs'));const {terrainHeightSampler}=await import(pathToFileURL(root+'/near-camera.mjs'));
const read=async name=>{const b=await fs.readFile(root+'/terrain/'+name);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const overview=await loadOverviewCenters('overview-centers.bin',{fetchImpl:async()=>new Response(await fs.readFile(root+'/terrain/overview-centers.bin'))}),store=new TerrainStore(await read('coarse.bin'),id=>read(id+'.bin'),36,overview.centers);
const idx=JSON.parse(await fs.readFile(root+'/render/render-index.json','utf8')),bytes=await fs.readFile(root+'/render/positions.bin'),buf=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),full=createBuildingCollision(Object.entries(idx.buildings).map(([id,r])=>({id,original:new Float32Array(buf,r.byteOffset,r.byteLength/4)})));
for(const [cx,cy] of [[1240,1240],[1270,1230],[1260,1220],[1280,1210]]){
 const h=terrainHeightSampler(await store.build(idx.origin,cx,cy,80),idx.origin,overview.centers);
 assert(full.safe(52,-60,h,true));const b=full.stats(),p=full.move(52,-60,3,0,h),a=full.stats();
 assert(p.x-52>2.5&&p.x-52<2.95&&Math.abs(p.z+60)<1e-9&&h(p.x,p.z)<h(52,-60)-.8);
 assert(a.blocks===b.blocks&&a.terrainBlocks===b.terrainBlocks);checks++;
 assert(full.safe(32,-76,h,true));const steep=full.move(32,-76,0,1,h);
 assert(Math.hypot(steep.x-32,steep.z+76)<.9&&full.stats().terrainBlocks>a.terrainBlocks);checks++;
}
console.log('PASS: '+checks+' slope, boundary, cliff, contour and native-terrain checks; 45-degree grade limit and 3D walk distance');
