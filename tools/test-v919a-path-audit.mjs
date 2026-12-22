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
 return{near,camera,collision};
}
function crossing(name,coords,axis,plane,act,heading=0){
 const {near,camera,collision}=setup(coords,heading),before=camera.position.toArray(),side=camera.position[axis]-plane;assert(side>0,name+' start');const stats=collision.stats();act(near);const after=camera.position.toArray(),crossed=camera.position[axis]<plane;
 const r={name,before,after,plane,axis,collisionQueries:collision.stats().queries-stats.queries,result:crossed?'KNOWN_FAILURE_REPRODUCED':'NO_CROSSING'};results.push(r);assert(crossed,name+' expected baseline failure not reproduced');assert.equal(r.collisionQueries,0);
}
crossing('near-pan',wallZ(12,-100,100),'z',12,n=>n.pan(0,100,null,true));
crossing('near-zoom',wallZ(12,-100,100),'z',12,n=>n.zoom(.5));
crossing('near-rotate',wallX(0,-100,100),'x',0,n=>n.rotate(-1,true),.5);
crossing('near-tilt',quad([-100,7,-100],[100,7,-100],[100,7,100],[-100,7,100]),'y',7,n=>n.tilt(-100,true));
const box=build([...wallX(-2,-2,-.6),...wallX(-2,.6,2),...wallX(2,-2,2),...wallZ(-2,-2,2),...wallZ(2,-2,2)]);
const entry=box.move(-3,0,3,0,flat),inside=box.move(entry.x,entry.z,0,1,flat);
assert(Math.abs(entry.x)<1e-8&&inside.z>.9);assert(box.safe(inside.x,inside.z,flat));assert(!box.safe(inside.x,inside.z,flat,true));
results.push({name:'ground-open-section-interior-disagreement',entry,inside,result:'KNOWN_FAILURE_REPRODUCED',note:'synthetic open shell; not proof of a real building or that an opening should be closed'});
const w=build(wallX(0,-6,6)),end=w.move(-2,0,4,0,flat);assert(end.x<-.27);results.push({name:'ground-wall-positive-control',end,result:'PASS'});
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/v919a-path-results.json',JSON.stringify({baseline:'V9.18',releaseGate:'BLOCKED',results},null,2)+'\n');
console.log(JSON.stringify(results,null,2));
