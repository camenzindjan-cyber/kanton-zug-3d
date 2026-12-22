export function installMapTouch(T,camera,controls,canvas,invalidate,{onStart=()=>{},onEnd=()=>{},near=null}={}){
 const points=new Map();let prev=null,lastTap=null,start=null;
 let pairStart=null,pairMode=null,pending=[],pairTimer=0;
 let pov=null,povTimer=0,residual=null;
 const plane=new T.Plane(new T.Vector3(0,1,0),0),ray=new T.Raycaster();
 function hit(x,y){const r=canvas.getBoundingClientRect();plane.constant=-controls.target.y;camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);return ray.ray.intersectPlane(plane,new T.Vector3());}
 function pan(a,b){if(near?.mode==='ground'){near.pan(b.x-a.x,b.y-a.y,null,true);return;}const x=hit(a.x,a.y),y=hit(b.x,b.y),d=x&&y?x.sub(y):null;if(near?.pan(b.x-a.x,b.y-a.y,d,true))return;if(d&&d.length()<camera.position.distanceTo(controls.target)*2){camera.position.add(d);controls.target.add(d);}}
 function zoom(f,x,y){if(near?.zoom(f))return;const anchor=hit(x,y),v=camera.position.clone().sub(controls.target);const d=T.MathUtils.clamp(v.length()*f,Math.max(controls.minDistance,10),controls.maxDistance);camera.position.copy(controls.target).add(v.setLength(d));camera.updateMatrixWorld();const after=hit(x,y);if(anchor&&after){const delta=anchor.sub(after);camera.position.add(delta);controls.target.add(delta);}}
 function snapshot(){const a=[...points.values()];if(a.length===1)return {...a[0],n:1};if(a.length===2){const [p,q]=a;return {n:2,p:{...p},q:{...q},x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.hypot(q.x-p.x,q.y-p.y),angle:Math.atan2(q.y-p.y,q.x-p.x)};}return null;}
 // Dedicated POV recognizer: one action per two-contact gesture.
 // Do not feed asynchronous centroid, angle and span changes into three
 // camera operations at once. Rebase whenever the contact count changes.
 function resetPov(){clearTimeout(povTimer);povTimer=0;pov=null;residual=null;}
 function beginPov(a,mode=null){clearTimeout(povTimer);povTimer=0;pov={anchor:a,last:a,mode};}
 function povClassify(a,b,allowStationary=false){
  const px=b.p.x-a.p.x,py=b.p.y-a.p.y,qx=b.q.x-a.q.x,qy=b.q.y-a.q.y;
  const ap=Math.hypot(px,py),aq=Math.hypot(qx,qy),dx=(px+qx)/2,dy=(py+qy)/2;
  if(Math.max(ap,aq)<5||(!allowStationary&&Math.min(ap,aq)<3))return null;
  const parallel=ap>0&&aq>0&&(px*qx+py*qy)/(ap*aq)>.55;
  if(parallel&&Math.abs(dy)>Math.abs(dx)*1.35&&Math.abs(dy)>=3)return 'tilt';
  if(parallel&&Math.abs(dx)>=3)return 'pan';
  const radial=Math.abs(b.d-a.d),tangent=Math.abs(Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle)))*(a.d+b.d)/2;
  if(Math.max(radial,tangent)<5)return null;
  return radial>=tangent?'pinch':'twist';
 }
 function povApply(b,allowStationary=false){
  if(!pov||!b||b.n!==2||b.d<2)return;
  clearTimeout(povTimer);povTimer=0;
  if(!pov.mode){pov.mode=povClassify(pov.anchor,b,allowStationary);if(!pov.mode)return;}
  const a=pov.last,angle=Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle));
  if(pov.mode==='pan'){if(near.mode==='ground')near.pan(b.x-a.x,0,null,true);}
  else if(pov.mode==='tilt'){if(near.mode==='ground')near.tilt(b.y-a.y,true);}
  else if(pov.mode==='twist'){if(near.mode==='ground')near.rotate(angle,true);}
  else if(pov.mode==='pinch'){if(Math.abs(Math.log(a.d/b.d))<.012)return;zoom(a.d/b.d,b.x,b.y);}
  pov.last=b;invalidate();
 }
 function povMove(b){
  if(!pov||!b)return;
  const a=pov.last,p=a.p,q=a.q;
  const both=(Math.hypot(p.x-b.p.x,p.y-b.p.y)>=.01&&Math.hypot(q.x-b.q.x,q.y-b.q.y)>=.01);
  if(both){povApply(b);return;}
  if(!povTimer)povTimer=setTimeout(()=>{povTimer=0;if(points.size===2&&pov)povApply(snapshot(),true);},pov.mode?40:140);
 }
 function stop(e){e.preventDefault();e.stopImmediatePropagation();}
 // A two-finger gesture is classified from BOTH contacts, not from one PointerEvent.
 // Lock the mode until the contact count changes; a tilt orbits the existing target.
 function resetPair(){clearTimeout(pairTimer);pairTimer=0;pairStart=null;pairMode=null;pending=[];}
 function transform(a,b){if(a.d<2||b.d<2)return;const angle=Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle));pan(a,b);zoom(a.d/b.d,b.x,b.y);if(near?.rotate(angle))return;const v=camera.position.clone().sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),angle);camera.position.copy(controls.target).add(v);controls.update();}
 function tilt(a,b){const dy=b.y-a.y;if(!dy)return;if(near?.tilt(dy))return;const s=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));s.phi=T.MathUtils.clamp(s.phi-dy*0.004,Math.max(0.08,controls.minPolarAngle||0),Math.min(Math.PI/2-0.05,controls.maxPolarAngle));camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(s));controls.update();}
 function choose(mode){if(!pairStart||!pending.length)return;clearTimeout(pairTimer);pairTimer=0;pairMode=mode;if(mode==='tilt'){tilt(pairStart,pending[pending.length-1]);}else{let a=pairStart;for(const b of pending){if(near?.mode==='ground')break;transform(a,b);a=b;}}pending=[];invalidate();}
 function classify(next){
   const p={x:next.p.x-pairStart.p.x,y:next.p.y-pairStart.p.y},q={x:next.q.x-pairStart.q.x,y:next.q.y-pairStart.q.y};
   const ap=Math.hypot(p.x,p.y),aq=Math.hypot(q.x,q.y),dy=(p.y+q.y)/2,dx=(p.x+q.x)/2;
   if(ap<3||aq<3)return null;
   const sameVertical=p.y*q.y>0&&Math.abs(dy)>=4&&Math.abs(dy)>Math.abs(dx)*1.5&&Math.abs(p.y)>Math.abs(p.x)*1.2&&Math.abs(q.y)>Math.abs(q.x)*1.2&&Math.min(Math.abs(p.y),Math.abs(q.y))>=0.35*Math.max(Math.abs(p.y),Math.abs(q.y));
   if(sameVertical)return 'tilt';
   if(Math.max(ap,aq)>=5)return 'transform';
   return null;
 }
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;stop(e);canvas.setPointerCapture(e.pointerId);const first=points.size===0;points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(first){near?.start();onStart();}prev=snapshot();resetPair();resetPov();if(points.size===2){pairStart=prev;if(near?.mode==='ground')beginPov(prev);}start=points.size===1?{...prev,t:performance.now()}:null;},{capture:true,passive:false});
 canvas.addEventListener('pointermove',e=>{
   if(e.pointerType!=='touch'||!points.has(e.pointerId))return;stop(e);
   points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>=12)start=null;
   const next=snapshot();
   if(prev&&next&&prev.n===next.n){
     if(next.n===1){
       if(residual){const dx=next.x-residual.x,dy=next.y-residual.y,d=Math.hypot(dx,dy);if(d>8){pan({x:residual.x+dx*8/d,y:residual.y+dy*8/d},next);residual=null;invalidate();}}
       else{pan(prev,next);if(!near||near.mode==='orbit')controls.update();invalidate();}
     }
     else if(pov){povMove(next);}
     else if(pairMode==='tilt'){tilt(prev,next);invalidate();}
     else if(pairMode==='transform'){transform(prev,next);invalidate();}
     else if(pairStart&&next.d>=2){
       pending.push(next);const mode=classify(next);
       if(mode)choose(mode);
       // Allow a deliberate gesture around a stationary second finger, without mistaking staggered events for pan.
       else if(!pairTimer&&Math.max(Math.hypot(next.p.x-pairStart.p.x,next.p.y-pairStart.p.y),Math.hypot(next.q.x-pairStart.q.x,next.q.y-pairStart.q.y))>=5)pairTimer=setTimeout(()=>{if(points.size===2&&!pairMode){const n=snapshot();if(n)choose(classify(n)||'transform');}},90);
     }
   }
   if(!pov&&next?.n===2&&near?.mode==='ground'){resetPair();beginPov(next,'pinch');}
   prev=next;
 },{capture:true,passive:false});
 function end(e){if(e.pointerType!=='touch'||!points.has(e.pointerId))return;stop(e);if(pov){if(e.type==='pointerup')povApply(snapshot(),false);resetPov();resetPair();points.delete(e.pointerId);prev=snapshot();start=null;lastTap=null;if(points.size===1)residual=prev;if(points.size===0)onEnd();return;}if(e.type==='pointerup'&&points.size===2&&!pairMode&&pending.length){const n=snapshot(),mode=classify(n);if(mode)choose(mode);else if(Math.max(Math.hypot(n.p.x-pairStart.p.x,n.p.y-pairStart.p.y),Math.hypot(n.q.x-pairStart.q.x,n.q.y-pairStart.q.y))>=5)choose('transform');}resetPair();if(e.type==='pointerup'&&start&&points.size===1&&performance.now()-start.t<250&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<12){const now=performance.now();if(lastTap&&now-lastTap.t<350&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30){zoom(0.5,e.clientX,e.clientY);controls.update();invalidate();lastTap=null;}else lastTap={x:e.clientX,y:e.clientY,t:now};}else lastTap=null;points.delete(e.pointerId);if(points.size===0){resetPov();onEnd();}prev=snapshot();start=null;}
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
