import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const {createBuildingCollision}=await import(pathToFileURL(root+'/building-collision.mjs'));
const {createNearCamera}=await import(pathToFileURL(root+'/near-camera.mjs'));
const T=await import(pathToFileURL(root+'/vendor/three/build/three.module.js'));
const flat=()=>0,quad=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d],wallX=(x,z1,z2)=>quad([x,0,z1],[x,30,z1],[x,30,z2],[x,0,z2]),wallZ=(z,x1,x2)=>quad([x1,0,z],[x1,30,z],[x2,30,z],[x2,0,z]);
const build=coords=>createBuildingCollision([{id:'synthetic',original:Float32Array.from(coords)}]);
const results=[];
function setup(coords,heading=0){
 const collision=build(coords),camera=new T.PerspectiveCamera(45,414/896,1,30000),controls={target:new T.Vector3(),minDistance:10,maxDistance:15000,maxPolarAngle:Math.PI/2,update(){camera.lookAt(this.target);camera.updateMatrixWorld();}};
 camera.position.setFromSpherical(new T.Spherical(300,1,heading));controls.update();
 const near=createNearCamera(T,camera,controls,{clientHeight:896},{height:flat,collision});near.zoom(20/300);assert.equal(near.mode,'near');
 return{near,camera,collision,controls};
}
function crossing(name,coords,axis,plane,act,heading=0){
 const {near,camera,collision}=setup(coords,heading),before=camera.position.toArray(),side=camera.position[axis]-plane;assert(side>0,name+' start');const stats=collision.stats();act(near);const after=camera.position.toArray(),crossed=camera.position[axis]<plane;
 const r={name,before,after,plane,axis,sweepQueries:collision.stats().sweeps-stats.sweeps,result:crossed?'FAIL':'PASS'};results.push(r);assert(!crossed,name+' surface crossing');assert(camera.position[axis]-plane>=.28,name+' clearance');assert(r.sweepQueries>0);assert(collision.stats().sweepBlocks>stats.sweepBlocks);
}
crossing('near-pan',wallZ(12,-100,100),'z',12,n=>n.pan(0,100,null,true));
crossing('near-zoom',wallZ(12,-100,100),'z',12,n=>n.zoom(.5));
crossing('near-rotate',wallX(0,-100,100),'x',0,n=>n.rotate(-1,true),.5);
crossing('near-tilt',quad([-100,7,-100],[100,7,-100],[100,7,100],[-100,7,100]),'y',7,n=>n.tilt(-100,true));
const box=build([...wallX(-2,-2,-.6),...wallX(-2,.6,2),...wallX(2,-2,2),...wallZ(-2,-2,2),...wallZ(2,-2,2)]);
const entry=box.move(-3,0,3,0,flat),inside=box.move(entry.x,entry.z,0,1,flat);
assert(Math.abs(entry.x)<1e-8&&inside.z>.9);assert(box.safe(inside.x,inside.z,flat));assert(box.safe(inside.x,inside.z,flat,true),'open section cannot be called a closed volume');
results.push({name:'ground-open-section-interior-disagreement',entry,inside,result:'PASS_OPEN_SECTION_NOT_CLASSIFIED_SOLID',note:'open shell is traversable deliberately; no invented closure'});
const w=build(wallX(0,-6,6)),end=w.move(-2,0,4,0,flat);assert(end.x<-.27);results.push({name:'ground-wall-positive-control',end,result:'PASS'});
// Continuous contact, grazing, reverse, and near/ground transition checks.
const checks=[];
function check(name,fn){fn();checks.push(name);}
check('sphere-fast-wall-both-directions',()=>{for(const sign of [-1,1])assert(!w.sweep([-100*sign,1.7,0],[100*sign,1.7,0],.295));});
check('sphere-grazing-edge',()=>{assert(!w.sweep([-2,1.7,6.2],[2,1.7,6.2],.295));assert(w.sweep([-2,1.7,6.4],[2,1.7,6.4],.295));});
check('sphere-parallel-to-face',()=>{assert(!w.sweep([.2,1.7,-9],[.2,1.7,9],.295));assert(w.sweep([.4,1.7,-9],[.4,1.7,9],.295));});
check('sphere-roof-and-degenerate',()=>{const c=build(quad([-5,5,-5],[5,5,-5],[5,5,5],[-5,5,5]));assert(!c.sweep([0,10,0],[0,0,0],.295));assert(c.sweep([-8,6,0],[8,6,0],.295));const d=build([0,0,0,0,5,0,0,5,0]);assert(!d.sweep([-5,1.7,0],[5,1.7,0],.295));});
check('ground-closed-section-spawn-and-motion',()=>{const c=build([...wallX(-2,-2,2),...wallX(2,-2,2),...wallZ(-2,-2,2),...wallZ(2,-2,2)]);assert(!c.safe(0,0,flat,true));assert(c.safe(0,0,flat,false));assert(!c.sweep([0,40,0],[0,1.7,0],.295));assert(c.move(-3,0,6,0,flat).x< -2.28);});
check('courtyard-not-solid',()=>{const c=build([...wallX(-5,-5,5),...wallX(5,-5,5),...wallZ(-5,-5,5),...wallZ(5,-5,5),...wallX(-2,-2,2),...wallX(2,-2,2),...wallZ(-2,-2,2),...wallZ(2,-2,2)]);assert(c.safe(0,0,flat,true));assert(!c.safe(3,0,flat,true));});
check('near-retreat-after-block',()=>{const {near,camera}=setup(wallZ(12,-100,100));for(let i=0;i<6;i++)near.pan(0,100,null,true);const z=camera.position.z;assert(z>=12.28&&z<14);near.pan(0,-100,null,true);assert(camera.position.z>z+1);});
check('near-arc-interior-not-just-endpoints',()=>{const {near,camera,collision}=setup(wallX(0,15,18),.9);assert(camera.position.x>1);const b=collision.stats().sweepBlocks;near.rotate(-1.8);assert(collision.stats().sweepBlocks>b);assert(camera.position.x>0);});
check('orbit-native-update-and-touch-pose',()=>{const {camera,controls}=setup([]);/* separate orbit fixture below */const c=build(wallX(0,-20,20));const cam=new T.PerspectiveCamera(45,1,1,30000),ctrl={target:new T.Vector3(-5,0,0),minDistance:10,maxPolarAngle:Math.PI/2,update(){cam.lookAt(this.target);cam.updateMatrixWorld();}};cam.position.set(-5,10,0);ctrl.update();createNearCamera(T,cam,ctrl,{clientHeight:900},{height:flat,collision:c});cam.position.set(5,10,0);ctrl.update();assert(cam.position.x<0);cam.position.set(-8,10,0);ctrl.update();assert.equal(cam.position.x,-8);});
check('profile-current-surface-not-stale',()=>{let current=Float32Array.from(wallX(0,-6,6));const c=createBuildingCollision([{id:'test',original:current,current:()=>current}]);assert(!c.sweep([-2,1.7,0],[2,1.7,0],.295));current=new Float32Array();assert(c.sweep([-2,1.7,0],[2,1.7,0],.295));});
// Ground-positive tests must start OUTSIDE the inferred occupancy (the old
// test checked only wall distance, which could start inside a closed footprint).
const index=JSON.parse(fs.readFileSync(root+'/render/render-index.json')),buf=fs.readFileSync(root+'/render/positions.bin'),entries=Object.entries(index.buildings).map(([id,r])=>({id,original:new Float32Array(buf.buffer,buf.byteOffset+r.byteOffset,r.byteLength/4)})),full=createBuildingCollision(entries);
let real=0;for(const {id,original:p} of entries){if(real>=40)break;for(let i=0;i<p.length;i+=9){
 const a=new T.Vector3(...p.subarray(i,i+3)),b=new T.Vector3(...p.subarray(i+3,i+6)),c=new T.Vector3(...p.subarray(i+6,i+9)),n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(Math.abs(n.y)>.05||Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y)<2)continue;
 n.y=0;n.normalize();const m=a.clone().add(b).add(c).multiplyScalar(1/3),h=()=>m.y-1.03;
 let found=false;for(const sign of [1,-1]){const start=m.clone().addScaledVector(n,sign*1.5),end=m.clone().addScaledVector(n,-sign*1.5);if(!full.safe(start.x,start.z,h,true)||!full.safe(end.x,end.z,h,false))continue;
 const before=full.stats(),q=full.move(start.x,start.z,end.x-start.x,end.z-start.z,h),progress=(q.x-start.x)*(-n.x*sign)+(q.z-start.z)*(-n.z*sign);
 assert(progress>=.05&&progress<1.5,'real outside approach '+id+' progress '+progress);assert(full.stats().blocks>before.blocks);assert(!full.sweep(start.toArray(),end.toArray(),.295),'real swept surface '+id);real++;found=true;break;}
 if(found)break;
}}
assert.equal(real,40);results.push({name:'real-FID-exterior-approach-and-swept-surface',count:real,result:'PASS'});
results.push(...checks.map(name=>({name,result:'PASS'})));
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/v919b-path-results.json',JSON.stringify({version:'V9.19-B',releaseGate:'BLOCKED_PENDING_BROWSER_AND_DEVICE',results},null,2)+'\n');
console.log(JSON.stringify(results,null,2));
