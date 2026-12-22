import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),T=await import(pathToFileURL(root+'/vendor/three/build/three.module.js'));
const {TerrainStore,loadOverviewCenters}=await import(pathToFileURL(root+'/v8-streaming.mjs'));
const {terrainHeightSampler,createNearCamera}=await import(pathToFileURL(root+'/near-camera.mjs'));
const read=async name=>{const b=await fs.readFile(root+'/terrain/'+name);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const overview=await loadOverviewCenters('overview-centers.bin',{fetchImpl:async()=>new Response(await fs.readFile(root+'/terrain/overview-centers.bin'))});
const store=new TerrainStore(await read('coarse.bin'),id=>read(id+'.bin'),36,overview.centers),origin=[2683500,1225500,553.9292602539062];
let checks=0;
for(const [cx,cy] of [[1240,1240],[400,1600],[2100,300]]){
 const m=await store.build(origin,cx,cy,80),height=terrainHeightSampler(m,origin,overview.centers);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(m.positions,3));g.setIndex(new T.BufferAttribute(m.indices,1));const ground=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));ground.updateMatrixWorld();
 const x=2681001+2*cx-origin[0],z=-(1227999-2*cy-origin[1]);
 for(const [dx,dz] of [[.2,.7],[1.5,1.3],[-3.2,5.1],[301.4,321.8],[-411.2,-155.5],[12.34,-20.45]]){const v=h=>Number.isFinite(h);const hh=height(x+dx,z+dz);assert(v(hh));const ray=new T.Raycaster(new T.Vector3(x+dx,2000,z+dz),new T.Vector3(0,-1,0));const hit=ray.intersectObject(ground)[0];assert(hit);assert(Math.abs(hit.point.y-hh)<.0002,JSON.stringify({actual:hit.point.y,sample:hh}));checks++;}
 const camera=new T.PerspectiveCamera(45,414/896,1,30000),controls={target:new T.Vector3(x,0,z),minDistance:10,maxDistance:15000,maxPolarAngle:Math.PI/2,update(){camera.lookAt(this.target);camera.updateMatrixWorld();}};
 camera.position.copy(controls.target).add(new T.Vector3(150,250,150));controls.update();let lastMode;
 const near=createNearCamera(T,camera,controls,{clientHeight:896},{height,onState:m=>lastMode=m});
 assert.equal(near.zoom(.95),false);assert.equal(near.mode,'orbit');
 for(let i=0;i<16&&near.mode!=='ground';i++){assert(near.zoom(.5));assert(camera.position.y-height(camera.position.x,camera.position.z)>=1.699999);}
 assert.equal(near.mode,'ground');assert.equal(lastMode,'ground');assert(Math.abs(camera.position.y-height(camera.position.x,camera.position.z)-1.7)<1e-6);
 let old=camera.position.clone();const f=camera.getWorldDirection(new T.Vector3());f.y=0;f.normalize();near.pan(0,100);let delta=camera.position.clone().sub(old);delta.y=0;assert(Math.abs(delta.dot(f)-9)<1e-6,'down must advance exactly 9m/100px');assert(Math.abs(camera.position.y-height(camera.position.x,camera.position.z)-1.7)<1e-6);
 const forwardPos=camera.position.clone();near.pan(0,-100);delta=camera.position.clone().sub(forwardPos);delta.y=0;assert(Math.abs(delta.dot(f)+9)<1e-6,'up must reverse exactly 9m/100px');assert(camera.position.distanceTo(old)<1e-6);
 const right=new T.Vector3(-f.z,0,f.x);near.pan(100,0);delta=camera.position.clone().sub(old);delta.y=0;assert(Math.abs(delta.dot(right)+9)<1e-6,'horizontal map drag orientation unchanged, 2x gain');near.pan(-100,0);assert(camera.position.distanceTo(old)<1e-6);
 old=camera.position.clone();const dir=camera.getWorldDirection(new T.Vector3());near.rotate(.4);near.tilt(-90);assert(camera.position.distanceTo(old)<1e-6);assert(camera.getWorldDirection(new T.Vector3()).distanceTo(dir)>.2);
 near.start();assert(near.zoom(1.8));assert.equal(near.mode,'near');for(let i=0;i<12&&near.mode!=='orbit';i++)near.zoom(2);
 assert.equal(near.mode,'orbit');assert.equal(camera.near,1);assert.equal(camera.far,30000);assert.equal(controls.minDistance,10);checks++;
}
console.log('PASS: '+checks+' rendered-surface samples/transitions, entry at eye height, signed down/up/lateral 9m per 100px, look and return on three native terrain areas');
