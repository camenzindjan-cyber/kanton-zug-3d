import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),{createBuildingCollision}=await import(pathToFileURL(root+'/building-collision.mjs'));
const T=await import(pathToFileURL(root+'/vendor/three/build/three.module.js'));
const {createNearCamera}=await import(pathToFileURL(root+'/near-camera.mjs'));
const flat=()=>0,quad=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d],wall=(x,z1,z2,lo=0,hi=4)=>quad([x,lo,z1],[x,hi,z1],[x,hi,z2],[x,lo,z2]);
const entry=(p)=>({original:Float32Array.from(p)}),collision=p=>createBuildingCollision([entry(p)]);
let count=0;
const w=collision(wall(0,-6,6));
for(const speed of [1,3,10,40,100])for(const sign of [-1,1]){
 const start=-sign*.9,r=w.move(start,0,sign*speed,0,flat);assert(r.x*sign<=-.27,'no tunnel '+JSON.stringify(r));assert(r.x*sign>=-.41,'stop near actual wall');count++;}
const slide=w.move(-1,-3,4,5,flat);assert(slide.x<-.27&&slide.z>1.9,'wall slide');
const gap=collision([...wall(0,-6,-1),...wall(0,1,6)]);assert(gap.move(-2,0,4,0,flat).x>1.99,'measured opening remains passable');
const roof=collision(quad([-3,3,-3],[3,3,-3],[3,3,3],[-3,3,3]));assert(roof.move(-2,0,4,0,flat).x>1.99,'overhead surface not block ground');
const low=collision(quad([-3,1,-3],[3,1,-3],[3,1,3],[-3,1,3]));assert(!low.safe(0,0,flat),'body height surface blocks');
const box=[...wall(-2,-2,2),...wall(2,-2,2),...quad([-2,0,-2],[-2,4,-2],[2,4,-2],[2,0,-2]),...quad([-2,0,2],[-2,4,2],[2,4,2],[2,0,2])];
const closed=collision(box);assert(!closed.safe(0,0,flat,true),'closed building interior rejected');const spawn=closed.spawn(0,0,flat);assert(spawn&&closed.safe(spawn.x,spawn.z,flat,true));assert(Math.hypot(spawn.x,spawn.z)<=3);assert(!closed.spawn(0,0,()=>null));count+=7;
let active=Float32Array.from(wall(0,-6,6));const dynamic=createBuildingCollision([{original:active,current:()=>active}]);assert(dynamic.move(-2,0,4,0,flat).x<0);active=new Float32Array();assert(dynamic.move(-2,0,4,0,flat).x>1.99);count+=2;
// Integration with the actual near-camera API: ground translation cannot bypass wall.
const camera=new T.PerspectiveCamera(45,414/896,1,30000),controls={target:new T.Vector3(-1,0,0),minDistance:10,maxDistance:15000,maxPolarAngle:Math.PI/2,update(){camera.lookAt(this.target);camera.updateMatrixWorld();}};
camera.position.copy(controls.target).add(new T.Vector3(-150,250,0));controls.update();const near=createNearCamera(T,camera,controls,{clientHeight:896},{height:flat,collision:w});
for(let i=0;i<16&&near.mode!=='ground';i++)near.zoom(.5);assert.equal(near.mode,'ground');assert(camera.position.x<0);near.pan(0,1500,null,true);assert(camera.position.x<-.27);assert(Math.abs(camera.position.y-1.7)<1e-8);assert(w.stats().blocks>0);count++;
// Full original data inventory; select vertical triangle sections and test both
// sides against the actual coordinates, with a controlled local height plane.
const idx=JSON.parse(await fs.readFile(root+'/render/render-index.json','utf8')),bytes=await fs.readFile(root+'/render/positions.bin'),buf=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const entries=Object.entries(idx.buildings).map(([id,r])=>({id,original:new Float32Array(buf,r.byteOffset,r.byteLength/4)})),full=createBuildingCollision(entries);
let tested=0;for(const {id,original:p} of entries){
 if(tested>=40)break;
 for(let i=0;i<p.length;i+=9){
  const a=new T.Vector3(p[i],p[i+1],p[i+2]),b=new T.Vector3(p[i+3],p[i+4],p[i+5]),c=new T.Vector3(p[i+6],p[i+7],p[i+8]);
  const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(Math.abs(n.y)>.05||Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y)<2)continue;
  n.y=0;n.normalize();const m=a.clone().add(b).add(c).multiplyScalar(1/3),h=()=>m.y-1.03;
  const start=m.clone().addScaledVector(n,1.5),end=m.clone().addScaledVector(n,-1.5);
  if(!full.safe(start.x,start.z,h)||!full.safe(end.x,end.z,h))continue;
  const v=full.move(start.x,start.z,end.x-start.x,end.z-start.z,h),side=(v.x-m.x)*n.x+(v.z-m.z)*n.z;
  assert(side>=.27,'actual FID '+id+' crossed wall '+side);tested++;break;
 }
}
assert.equal(tested,40);assert.equal(full.stats().indexed,3459);
console.log('PASS: '+count+' synthetic/integration checks; 40 measured FID wall crossings blocked; '+JSON.stringify(full.stats()));

// Deterministic browser fixture: surveyed FID 1164 and rendered native terrain.
// Real terrain at the city-center fine-grid target, not a flat test plane.
const {TerrainStore,loadOverviewCenters}=await import(pathToFileURL(root+'/v8-streaming.mjs'));
const {terrainHeightSampler}=await import(pathToFileURL(root+'/near-camera.mjs'));
const read=async name=>{const b=await fs.readFile(root+'/terrain/'+name);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const overview=await loadOverviewCenters('overview-centers.bin',{fetchImpl:async()=>new Response(await fs.readFile(root+'/terrain/overview-centers.bin'))});
const store=new TerrainStore(await read('coarse.bin'),id=>read(id+'.bin'),36,overview.centers),origin=idx.origin;
const x=-.30692834349841425,z=31.50862642443404,dx=1.133429772273129,dz=2.7776495371671506;
let sampled=0;
for(const [cx,cy] of [[1240,1240],[1250,1270],[1250,1260],[1260,1270]]){
 const height=terrainHeightSampler(await store.build(origin,cx,cy,80),origin,overview.centers);
 assert(full.safe(x,z,height,true),'real FID 1164 start clear');
 const b=full.stats().blocks,v=full.move(x,z,dx,dz,height),progress=((v.x-x)*dx+(v.z-z)*dz)/3;
 assert(full.stats().blocks>b&&progress>=0&&progress<1.5,'real FID 1164 must block at native terrain height');
 assert(full.safe(v.x,v.z,height),'real FID 1164 endpoint clear');sampled++;
}
console.log('PASS: targeted FID 1164 wall fixture on '+sampled+' rendered terrain windows, actual collision and clearance');
