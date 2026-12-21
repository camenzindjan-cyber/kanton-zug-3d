import assert from 'node:assert/strict';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]);const T=await import(pathToFileURL(root+'/vendor/three/build/three.module.js'));const {installMapTouch}=await import(pathToFileURL(root+'/map-touch.mjs'));
function fixture(){
 const handlers=new Map(),canvas={getBoundingClientRect:()=>({left:0,top:0,width:414,height:896}),setPointerCapture(){},addEventListener(n,fn){handlers.set(n,fn);}};
 const camera=new T.PerspectiveCamera(45,414/896,1,30000);camera.position.set(3500,4000,4500);
 const controls={target:new T.Vector3(),minDistance:10,maxDistance:15000,minPolarAngle:0,maxPolarAngle:Math.PI/2,update(){camera.lookAt(this.target);camera.updateMatrixWorld();}};
 controls.update();let starts=0,ends=0,draws=0;installMapTouch(T,camera,controls,canvas,()=>draws++,{onStart:()=>starts++,onEnd:()=>ends++});
 const event=(type,id,x,y)=>handlers.get(type)({pointerType:'touch',pointerId:id,clientX:x,clientY:y,type,preventDefault(){},stopImmediatePropagation(){}});
 const state=()=>({target:controls.target.clone(),position:camera.position.clone(),distance:camera.position.distanceTo(controls.target),phi:new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target)).phi,starts,ends,draws});
 return {event,state};
}
function checkTilt(step,dir,reverse=false){const {event:e,state}=fixture(),before=state();e('pointerdown',1,140,420);e('pointerdown',2,270,420);
 for(let i=1;i<=Math.ceil(60/step);i++){const y=420+dir*i*step;if(reverse){e('pointermove',2,270,y);e('pointermove',1,140,y);}else{e('pointermove',1,140,y);e('pointermove',2,270,y);}}
 e('pointerup',1,140,420);e('pointerup',2,270,420);const after=state();assert(after.target.distanceTo(before.target)<1e-8,'tilt must not pan target');assert(Math.abs(after.distance-before.distance)<1e-8,'tilt must not zoom');assert(Math.abs(after.phi-before.phi+dir*Math.ceil(60/step)*step*0.004)<1e-8,'tilt changes angle by full centroid movement');assert.equal(after.starts,1);assert.equal(after.ends,1);
}
for(const step of [1,4,12,30,60])for(const dir of [-1,1])for(const rev of [false,true])checkTilt(step,dir,rev);
for(const type of ['pinch','rotate','pan','horizontal','cancel','doubletap']){
 const {event:e,state}=fixture(),a=state();e('pointerdown',1,140,420);
 if(type==='pan'){e('pointermove',1,170,435);e('pointerup',1,170,435);assert(state().target.distanceTo(a.target)>1);}
 else if(type==='doubletap'){e('pointerup',1,140,420);e('pointerdown',1,140,420);e('pointerup',1,140,420);assert(state().distance<a.distance);}
 else{e('pointerdown',2,270,420);if(type==='pinch'){e('pointermove',1,100,420);e('pointermove',2,310,420);assert(state().distance<a.distance);}
 if(type==='rotate'){e('pointermove',1,159,385);e('pointermove',2,251,455);assert(state().position.distanceTo(a.position)>1);}
 if(type==='horizontal'){e('pointermove',1,175,421);e('pointermove',2,305,421);assert(state().target.distanceTo(a.target)>1);}
 if(type==='cancel'){e('pointermove',1,140,435);e('pointercancel',1,140,435);e('pointercancel',2,270,420);assert(state().position.distanceTo(a.position)<1e-8);continue;}
 e('pointerup',1,140,420);e('pointerup',2,270,420);}
}
console.log('PASS: 20 two-finger tilt cases (1–60px event jumps, both directions and contact orders), fixed target/radius; pan, pinch, rotation, doubletap and cancel');
