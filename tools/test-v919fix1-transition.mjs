import assert from 'node:assert/strict';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),T=await import(pathToFileURL(root+'/vendor/three/build/three.module.js')),{createNearCamera}=await import(pathToFileURL(root+'/near-camera.mjs')),{createBuildingCollision}=await import(pathToFileURL(root+'/building-collision.mjs')),{installMapTouch}=await import(pathToFileURL(root+'/map-touch.mjs'));
const p=Float32Array.from([0,0,-100,0,300,-100,0,300,100,0,0,-100,0,300,100,0,0,100]);
function fixture(){const c=createBuildingCollision([{id:'wall',original:p}]),cam=new T.PerspectiveCamera(45,414/896,1,30000),ctrl={target:new T.Vector3(-5,0,0),minDistance:10,maxDistance:15000,maxPolarAngle:Math.PI/2,update(){cam.lookAt(this.target);cam.updateMatrixWorld();}};
 const handlers=new Map(),canvas={clientHeight:896,getBoundingClientRect:()=>({left:0,top:0,width:414,height:896}),setPointerCapture(){},addEventListener(n,fn){if(!handlers.has(n))handlers.set(n,[]);handlers.get(n).push(fn);}};
 cam.position.set(-5,100,60);ctrl.update();const near=createNearCamera(T,cam,ctrl,canvas,{height:()=>0,collision:c});installMapTouch(T,cam,ctrl,canvas,()=>{},{near});
 const event=(type,id,x,y)=>{for(const fn of handlers.get(type))fn({pointerType:'touch',pointerId:id,clientX:x,clientY:y,type,preventDefault(){},stopImmediatePropagation(){}});};
 return {c,cam,ctrl,near,event};}
const a=fixture();a.cam.position.x+=10;a.ctrl.target.x+=10;a.near.zoom(.5);
assert.equal(a.near.mode,'near');assert(a.cam.position.x<0,'staged orbit pan crossed wall before near activation');assert(a.c.stats().sweepBlocks>0);
console.log('PASS staged orbit-to-near bypass');
for(const rev of [false,true]){const b=fixture(),e=b.event;e('pointerdown',1,162,448);e('pointerdown',2,252,448);const f=()=>e('pointermove',1,42,448),g=()=>e('pointermove',2,222,448);if(rev){g();f();}else{f();g();}e('pointerup',1,42,448);e('pointerup',2,222,448);assert.equal(b.near.mode,'near');assert(b.cam.position.x<0,'actual simultaneous touch pan + pinch crossed wall');assert(b.c.stats().sweepBlocks>0);console.log('PASS real gesture contact order',rev,b.cam.position.toArray());}
const b=fixture();assert.equal(b.c.inspectPose([-2,1.7,0]).nearest.fid,'wall');assert.equal(b.c.inspectPose([-2,1.7,0]).nearest.distance,2);
const v=b.c.move(-2,0,1.5,0,()=>0,.8);assert(v.x<=-.8);assert(v.x> -1.1);console.log('PASS current camera near-clip margin and FID diagnostic');
