export function installMapTouch(T,camera,controls,canvas,invalidate,{onStart=()=>{},onEnd=()=>{},near=null}={}){
 const points=new Map();let prev=null,lastTap=null,start=null;
 let pairStart=null,pairMode=null,pending=[],pairTimer=0,groundPair=null,groundTimer=0;
 const plane=new T.Plane(new T.Vector3(0,1,0),0),ray=new T.Raycaster();
 function hit(x,y){const r=canvas.getBoundingClientRect();plane.constant=-controls.target.y;camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);return ray.ray.intersectPlane(plane,new T.Vector3());}
 function pan(a,b){if(near?.mode==='ground'){near.pan(b.x-a.x,b.y-a.y,null,true);return;}const x=hit(a.x,a.y),y=hit(b.x,b.y),d=x&&y?x.sub(y):null;if(near?.pan(b.x-a.x,b.y-a.y,d,true))return;if(d&&d.length()<camera.position.distanceTo(controls.target)*2){camera.position.add(d);controls.target.add(d);}}
 function zoom(f,x,y){if(near?.zoom(f))return;const anchor=hit(x,y),v=camera.position.clone().sub(controls.target);const d=T.MathUtils.clamp(v.length()*f,Math.max(controls.minDistance,10),controls.maxDistance);camera.position.copy(controls.target).add(v.setLength(d));camera.updateMatrixWorld();const after=hit(x,y);if(anchor&&after){const delta=anchor.sub(after);camera.position.add(delta);controls.target.add(delta);}}
 function snapshot(){const a=[...points.values()];if(a.length===1)return {...a[0],n:1};if(a.length===2){const [p,q]=a;return {n:2,p:{...p},q:{...q},x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.hypot(q.x-p.x,q.y-p.y),angle:Math.atan2(q.y-p.y,q.x-p.x)};}return null;}
 function stop(e){e.preventDefault();e.stopImmediatePropagation();}
 // A two-finger gesture is classified from BOTH contacts, not from one PointerEvent.
 // Lock the mode until the contact count changes; a tilt orbits the existing target.
 function resetPair(){clearTimeout(pairTimer);clearTimeout(groundTimer);pairTimer=0;groundTimer=0;groundPair=null;pairStart=null;pairMode=null;pending=[];}
 function transform(a,b){if(a.d<2||b.d<2)return;const angle=Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle));pan(a,b);zoom(a.d/b.d,b.x,b.y);if(near?.rotate(angle))return;const v=camera.position.clone().sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),angle);camera.position.copy(controls.target).add(v);controls.update();}
 function tilt(a,b){const dy=b.y-a.y;if(!dy)return;if(near?.tilt(dy))return;const s=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));s.phi=T.MathUtils.clamp(s.phi-dy*0.004,Math.max(0.08,controls.minPolarAngle||0),Math.min(Math.PI/2-0.05,controls.maxPolarAngle));camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(s));controls.update();}
 // At ground level, combine staggered contact events before applying the
 // centroid. A symmetric pinch/twist must not accidentally walk sideways.
 function flushGround(next){clearTimeout(groundTimer);groundTimer=0;if(!groundPair||!next)return;const a=groundPair;groundPair=next;transform(a,next);invalidate();}
 function queueGround(a,b){if(!groundPair)groundPair=a;const p=groundPair.p,q=groundPair.q;if((p.x!==b.p.x||p.y!==b.p.y)&&(q.x!==b.q.x||q.y!==b.q.y))flushGround(b);else if(!groundTimer)groundTimer=setTimeout(()=>{groundTimer=0;if(points.size===2&&pairMode==='transform')flushGround(snapshot());},16);}
 function choose(mode){if(!pairStart||!pending.length)return;clearTimeout(pairTimer);pairTimer=0;pairMode=mode;if(mode==='tilt'){tilt(pairStart,pending[pending.length-1]);}else if(near?.mode==='ground'){groundPair=pairStart;flushGround(pending[pending.length-1]);}else{let a=pairStart;for(const b of pending){if(near?.mode==='ground')queueGround(a,b);else transform(a,b);a=b;}}pending=[];invalidate();}
 function classify(next){
   const p={x:next.p.x-pairStart.p.x,y:next.p.y-pairStart.p.y},q={x:next.q.x-pairStart.q.x,y:next.q.y-pairStart.q.y};
   const ap=Math.hypot(p.x,p.y),aq=Math.hypot(q.x,q.y),dy=(p.y+q.y)/2,dx=(p.x+q.x)/2;
   if(ap<3||aq<3)return null;
   const sameVertical=p.y*q.y>0&&Math.abs(dy)>=4&&Math.abs(dy)>Math.abs(dx)*1.5&&Math.abs(p.y)>Math.abs(p.x)*1.2&&Math.abs(q.y)>Math.abs(q.x)*1.2&&Math.min(Math.abs(p.y),Math.abs(q.y))>=0.35*Math.max(Math.abs(p.y),Math.abs(q.y));
   if(sameVertical)return 'tilt';
   if(Math.max(ap,aq)>=5)return 'transform';
   return null;
 }
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;stop(e);canvas.setPointerCapture(e.pointerId);const first=points.size===0;points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(first){near?.start();onStart();}prev=snapshot();resetPair();if(points.size===2)pairStart=prev;start=points.size===1?{...prev,t:performance.now()}:null;},{capture:true,passive:false});
 canvas.addEventListener('pointermove',e=>{
   if(e.pointerType!=='touch'||!points.has(e.pointerId))return;stop(e);
   points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>=12)start=null;
   const next=snapshot();
   if(prev&&next&&prev.n===next.n){
     if(next.n===1){pan(prev,next);controls.update();invalidate();}
     else if(pairMode==='tilt'){tilt(prev,next);invalidate();}
     else if(pairMode==='transform'){if(near?.mode==='ground'||groundPair)queueGround(prev,next);else{transform(prev,next);invalidate();}}
     else if(pairStart&&next.d>=2){
       pending.push(next);const mode=classify(next);
       if(mode)choose(mode);
       // Allow a deliberate gesture around a stationary second finger, without mistaking staggered events for pan.
       else if(!pairTimer&&Math.max(Math.hypot(next.p.x-pairStart.p.x,next.p.y-pairStart.p.y),Math.hypot(next.q.x-pairStart.q.x,next.q.y-pairStart.q.y))>=5)pairTimer=setTimeout(()=>{if(points.size===2&&!pairMode){const n=snapshot();if(n)choose(classify(n)||'transform');}},90);
     }
   }
   prev=next;
 },{capture:true,passive:false});
 function end(e){if(e.pointerType!=='touch'||!points.has(e.pointerId))return;stop(e);if(e.type==='pointerup'&&points.size===2&&!pairMode&&pending.length){const n=snapshot(),mode=classify(n);if(mode)choose(mode);else if(Math.max(Math.hypot(n.p.x-pairStart.p.x,n.p.y-pairStart.p.y),Math.hypot(n.q.x-pairStart.q.x,n.q.y-pairStart.q.y))>=5)choose('transform');}if(e.type==='pointerup'&&points.size===2&&groundPair&&groundTimer)flushGround(snapshot());resetPair();if(e.type==='pointerup'&&start&&points.size===1&&performance.now()-start.t<250&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<12){const now=performance.now();if(lastTap&&now-lastTap.t<350&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30){zoom(0.5,e.clientX,e.clientY);controls.update();invalidate();lastTap=null;}else lastTap={x:e.clientX,y:e.clientY,t:now};}else lastTap=null;points.delete(e.pointerId);if(points.size===0)onEnd();prev=snapshot();start=null;}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end,{capture:true,passive:false});
 if(near){
  canvas.addEventListener('wheel',e=>{const f=Math.exp(Math.max(-240,Math.min(240,e.deltaY))*.002);if(near.zoom(f)){stop(e);onStart();onEnd();invalidate();}},{capture:true,passive:false});
  let mouse=null;
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||near.mode==='orbit'||(e.button!==0&&e.button!==2))return;stop(e);canvas.setPointerCapture(e.pointerId);mouse={id:e.pointerId,x:e.clientX,y:e.clientY,look:e.button===2};near.start();onStart();},{capture:true,passive:false});
  canvas.addEventListener('pointermove',e=>{if(!mouse||e.pointerId!==mouse.id)return;stop(e);const dx=e.clientX-mouse.x,dy=e.clientY-mouse.y;if(mouse.look){near.rotate(-dx*.004);near.tilt(dy);}else near.pan(dx,dy);mouse.x=e.clientX;mouse.y=e.clientY;invalidate();},{capture:true,passive:false});
  for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{if(mouse&&e.pointerId===mouse.id){stop(e);mouse=null;onEnd();}},{capture:true,passive:false});
 }
 for(const name of ['gesturestart','gesturechange','gestureend'])canvas.addEventListener(name,e=>e.preventDefault(),{passive:false});
}
