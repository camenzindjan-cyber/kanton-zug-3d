import assert from 'node:assert/strict';
import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),T=await import(pathToFileURL(root+'/vendor/three/build/three.module.js'));
const {createNearCamera}=await import(pathToFileURL(root+'/near-camera.mjs'));
const {installMapTouch}=await import(pathToFileURL(root+'/map-touch.mjs'));
let checks=0;
function fixture(distance,heading){
 const handlers=new Map(),canvas={clientHeight:896,getBoundingClientRect:()=>({left:0,top:0,width:414,height:896}),setPointerCapture(){},addEventListener(n,fn){if(!handlers.has(n))handlers.set(n,[]);handlers.get(n).push(fn);}};
 const camera=new T.PerspectiveCamera(45,414/896,1,30000);
 const controls={target:new T.Vector3(),minDistance:10,maxDistance:15000,minPolarAngle:0,maxPolarAngle:Math.PI/2,update(){camera.lookAt(this.target);camera.updateMatrixWorld();}};
 camera.position.setFromSpherical(new T.Spherical(300,1,heading));controls.update();
 const near=createNearCamera(T,camera,controls,canvas,{height:()=>0});
 if(distance<180){assert(near.zoom(distance/300));}
 installMapTouch(T,camera,controls,canvas,()=>{}, {near});
 const event=(type,id,x,y)=>{for(const fn of handlers.get(type))fn({pointerType:'touch',pointerId:id,clientX:x,clientY:y,type,preventDefault(){},stopImmediatePropagation(){}});};
 const drag=(dx,dy)=>{event('pointerdown',1,207,448);event('pointermove',1,207+dx,448+dy);event('pointerup',1,207+dx,448+dy);};
 const pair=(p,q,reverse=false)=>{event('pointerdown',1,142,448);event('pointerdown',2,272,448);for(const i of [1,2,3,4]){const a=()=>event('pointermove',1,142+p[0]*i/4,448+p[1]*i/4),b=()=>event('pointermove',2,272+q[0]*i/4,448+q[1]*i/4);if(reverse){b();a();}else{a();b();}}event('pointerup',1,142+p[0],448+p[1]);event('pointerup',2,272+q[0],448+q[1]);};
 const forward=()=>{const f=camera.getWorldDirection(new T.Vector3());f.y=0;return f.normalize();};
 return {camera,near,controls,drag,pair,forward,event};
}
for(const d of [300,170,100,40,12,8,4,3])for(const h of [0,.7,2.5,-1.7]){
 for(const [dx,dy] of [[0,55],[0,-55],[55,0],[-55,0]]){
  const a=fixture(d,h),p=a.camera.position.clone(),f=a.forward(),r=new T.Vector3(-f.z,0,f.x);a.drag(dx,dy);const delta=a.camera.position.clone().sub(p);
  assert((dy?delta.dot(f)*Math.sign(dy):-delta.dot(r)*Math.sign(dx))>0,JSON.stringify({d,h,dx,dy,delta:delta.toArray(),mode:a.near.mode}));
  if(d<=12)assert(delta.length()>1.5,'close range must retain useful sensitivity');if(a.near.mode==='ground'){assert(Math.abs(a.camera.position.y-1.7)<1e-9);assert(Math.abs(delta.length()-55*.035)<1e-8,'ground touch gain must be 0.035');}
  if(d===12)assert(Math.abs(delta.length()-55*.09)<1e-7,'unchanged gain at 12m');checks++;
 }
 for(const rev of [false,true]){
  const a=fixture(d,h),p=a.controls.target.clone(),q=a.camera.position.clone(),r=new T.Vector3(-a.forward().z,0,a.forward().x);a.pair([44,0],[44,0],rev);assert(a.camera.position.clone().sub(q).dot(r)<0,'two-finger horizontal pan '+d);if(a.near.mode==='ground')assert(Math.abs(a.camera.position.clone().sub(q).dot(r)+44*.035)<1e-8,'two-finger ground gain');checks++;
  const b=fixture(d,h),before=b.camera.getWorldDirection(new T.Vector3()),pos=b.camera.position.clone(),target=b.controls.target.clone();b.pair([0,40],[0,40],rev);assert(b.camera.getWorldDirection(new T.Vector3()).y<before.y,'tilt follows far direction '+d);if(b.near.mode==='ground')assert(b.camera.position.distanceTo(pos)<1e-8);else assert(b.controls.target.distanceTo(target)<1e-8);checks++;
 }
}
for(const rev of [false,true]){
 const a=fixture(3,.5),pos=a.camera.position.clone();a.pair([15,-42],[-15,42],rev);assert(a.camera.position.distanceTo(pos)<1e-8,'symmetric twist must not walk');
 const b=fixture(3,.5),p=b.camera.position.clone();b.pair([-30,0],[30,0],rev);assert(b.near.mode==='ground');assert(b.camera.position.distanceTo(p)<1e-8,'symmetric inward zoom must not walk');
 const c=fixture(3,.5);c.pair([35,0],[-35,0],rev);assert.equal(c.near.mode,'near','outward zoom returns to near');checks+=3;
}
// Reproduce cross-talk: contact B is delivered late; later motion has
// incidental span/twist drift. Locked POV pan must never zoom or rotate.
const pause=ms=>new Promise(r=>setTimeout(r,ms));
for(const reverse of [false,true]){
 const a=fixture(3,.7),e=a.event,dir=a.camera.getWorldDirection(new T.Vector3()),pos=a.camera.position.clone(),right=new T.Vector3(-a.forward().z,0,a.forward().x);
 const pId=reverse?2:1,qId=reverse?1:2,px=reverse?272:142,qx=reverse?142:272;
 e('pointerdown',1,142,448);e('pointerdown',2,272,448);
 e('pointermove',pId,px+30,448);await pause(55);e('pointermove',qId,qx+30,448);
 // Strong asymmetry and vertical noise after horizontal lock.
 e('pointermove',pId,px+70,435);await pause(55);e('pointermove',qId,qx+35,470);
 e('pointerup',pId,px+70,435);
 assert.equal(a.near.mode,'ground');assert(a.camera.getWorldDirection(new T.Vector3()).distanceTo(dir)<1e-8,'POV pan must not turn/tilt');
 assert(Math.abs(a.camera.position.clone().sub(pos).dot(right)+52.5*.035)<1e-8,'pan follows horizontal centroid');
 const after=a.camera.position.clone();e('pointermove',qId,qx+39,470);assert(a.camera.position.distanceTo(after)<1e-8,'remaining finger ignores release jitter');
 e('pointermove',qId,qx+55,470);assert(a.camera.position.distanceTo(after)>0,'intentional remaining-finger drag resumes');e('pointerup',qId,qx+55,470);checks+=4;
 const b=fixture(3,.7),x=b.event,old=b.camera.position.clone(),start=b.camera.getWorldDirection(new T.Vector3());x('pointerdown',1,142,448);x('pointerdown',2,272,448);
 x('pointermove',pId,px,478);await pause(55);x('pointermove',qId,qx,478);x('pointermove',pId,px-40,500);await pause(55);x('pointermove',qId,qx+40,500);
 x('pointerup',pId,px-40,500);x('pointerup',qId,qx+40,500);assert.equal(b.near.mode,'ground');assert(b.camera.position.distanceTo(old)<1e-8,'POV tilt ignores accidental pinch/pan');assert(Math.abs(b.camera.getWorldDirection(new T.Vector3()).y-start.y)>.08);checks+=3;
 const c=fixture(3,.7),ce=c.event,cp=c.camera.position.clone(),cd=c.camera.getWorldDirection(new T.Vector3());ce('pointerdown',1,142,448);ce('pointerdown',2,272,448);ce('pointermove',pId,px+20,448);ce('pointercancel',pId,px+20,448);ce('pointercancel',qId,qx,448);await pause(160);assert(c.camera.position.distanceTo(cp)<1e-8);assert(c.camera.getWorldDirection(new T.Vector3()).distanceTo(cd)<1e-8);checks+=2;
}
console.log('PASS: '+checks+' direction, 0.035 m/px ground touch gain, unchanged 12m gain, two-finger pan, tilt, twist and zoom checks over 8 zoom levels, 4 headings and both contact orders');
