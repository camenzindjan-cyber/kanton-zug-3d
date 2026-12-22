// V9.14: camera only. All heights are interpolated from the CURRENT rendered terrain.
export function terrainHeightSampler(mesh,origin,centers){
 const {xs,ys,positions}=mesh,nx=xs.length;
 const locate=(a,v)=>{if(v<a[0]||v>a.at(-1))return -1;let l=0,r=a.length-1;while(r-l>1){const m=(l+r)>>1;if(a[m]<=v)l=m;else r=m;}return l;};
 const ci=i=>i===2499?250:i%10===0?i/10:-1;
 return (x,z)=>{
  const rx=(x+origin[0]-2681001)/2,ry=(z-origin[1]+1227999)/2,i=locate(xs,rx),j=locate(ys,ry);if(i<0||j<0)return null;
  const patch=mesh.localPatches?.get(j*(nx-1)+i);
  if(patch){
   // Sample the actual indexed rendered triangles, not another interpolated surface.
   const I=mesh.indices,P=positions;
   for(let k=patch.start;k<patch.start+patch.count*3;k+=3){
    const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,ax=P[a],az=P[a+2],bx=P[b]-ax,bz=P[b+2]-az,cx=P[c]-ax,cz=P[c+2]-az,dx=x-ax,dz=z-az,det=bx*cz-bz*cx,u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
    if(u>=-1e-10&&v>=-1e-10&&u+v<=1+1e-10)return P[a+1]+u*(P[b+1]-P[a+1])+v*(P[c+1]-P[a+1]);
   }
   return null;
  }
  const u=(rx-xs[i])/(xs[i+1]-xs[i]),v=(ry-ys[j])/(ys[j+1]-ys[j]),k=j*nx+i;
  const a=positions[k*3+1],b=positions[(k+nx)*3+1],c=positions[(k+1)*3+1],d=positions[(k+nx+1)*3+1];
  const ix=ci(xs[i]),iy=ci(ys[j]),fan=ix>=0&&iy>=0&&ci(xs[i+1])===ix+1&&ci(ys[j+1])===iy+1?centers.get(iy*250+ix):undefined;
  if(fan!==undefined){
   const h=Math.fround(fan-origin[2]);
   // TerrainStore uses integer grid indices for the rendered fan center.
   const cx=(Math.floor((xs[i]+xs[i+1])/2)-xs[i])/(xs[i+1]-xs[i]);
   const cy=(Math.floor((ys[j]+ys[j+1])/2)-ys[j])/(ys[j+1]-ys[j]);
   if(cx===.5&&cy===.5){if(v<=u&&v<=1-u)return a*(1-u-v)+c*(u-v)+h*2*v;if(u<=v&&u<=1-v)return a*(1-u-v)+b*(v-u)+h*2*u;if(1-u<=v&&1-u<=1-v)return c*(u-v)+d*(u+v-1)+h*2*(1-u);return b*(v-u)+d*(u+v-1)+h*2*(1-v);}
   const top=v/cy,left=u/cx,right=(1-u)/(1-cx),bottom=(1-v)/(1-cy),w=Math.min(top,left,right,bottom);
   if(w===top){const q=u-w*cx;return a*(1-w-q)+c*q+h*w;}
   if(w===left){const q=v-w*cy;return a*(1-w-q)+b*q+h*w;}
   if(w===right){const q=v-w*cy;return c*(1-w-q)+d*q+h*w;}
   const q=u-w*cx;return b*(1-w-q)+d*q+h*w;
  }
  return u+v<=1?a*(1-u-v)+b*v+c*u:b*(1-u)+c*(1-v)+d*(u+v-1);
 };
}
export function createNearCamera(T,camera,controls,canvas,{height,collision=null,onState=()=>{}}){
 const eye=1.7,enter=180,leave=280,groundDistance=3.5;
 const initial={near:camera.near,far:camera.far,min:controls.minDistance,maxPolar:controls.maxPolarAngle};
 let mode='orbit',radius=0,heading=0,phi=1,pitch=0,exitScale=1;
 const up=new T.Vector3(0,1,0),clamp=T.MathUtils.clamp;
 const capture=()=>({mode,radius,heading,phi,pitch,exitScale,pos:camera.position.clone(),target:controls.target.clone()});
 const margin=()=>Math.max(.28,camera.near*Math.hypot(1,Math.tan(camera.fov*Math.PI/360),Math.tan(camera.fov*Math.PI/360)*camera.aspect))+.015;
 const clear=(a,b,r=margin(),force=false)=>!collision?.sweep||(!force&&a.distanceToSquared(b)<1e-18)||collision.sweep(a.toArray(),b.toArray(),r);
 let orbitPose=capture();
 // OrbitControls also handles native mouse/wheel and direct map-touch updates.
 // Guard the final pose before any frame can render it.
 if(collision?.sweep){
  const update=controls.update.bind(controls);
  controls.update=(...args)=>{
   const result=update(...args);
   if(mode==='orbit'){
    if(!orbitPath(orbitPose)){camera.position.copy(orbitPose.pos);controls.target.copy(orbitPose.target);update(...args);}
    orbitPose=capture();
   }
   return result;
  };
 }
 function orbitPath(s){
  const end=camera.position.clone(),target=controls.target.clone();
  if(!clear(s.pos,end))return false;
  if(s.pos.distanceToSquared(end)<1e-18)return true;
  const a=new T.Spherical().setFromVector3(s.pos.clone().sub(s.target)),b=new T.Spherical().setFromVector3(end.clone().sub(target));
  const turn=Math.atan2(Math.sin(b.theta-a.theta),Math.cos(b.theta-a.theta)),angle=Math.abs(turn)+Math.abs(b.phi-a.phi),R=Math.max(a.radius,b.radius);
  const n=Math.min(128,Math.max(1,Math.ceil(angle*Math.sqrt(Math.max(1,R)/.16))));
  if(n===1&&angle<1e-9)return true;
  const pad=R*angle*angle/(8*n*n)+Math.abs(b.radius-a.radius)*angle/(4*n*n);let prev=s.pos;
  for(let i=1;i<=n;i++){const t=i/n,p=i===n?end:s.target.clone().lerp(target,t).add(new T.Vector3().setFromSpherical(new T.Spherical(T.MathUtils.lerp(a.radius,b.radius,t),T.MathUtils.lerp(a.phi,b.phi,t),a.theta+turn*t)));if(!clear(prev,p,margin()+pad))return false;prev=p;}return true;
 }
 function restore(s){const changed=mode!==s.mode;radius=s.radius;heading=s.heading;phi=s.phi;pitch=s.pitch;exitScale=s.exitScale;camera.position.copy(s.pos);controls.target.copy(s.target);if(changed)setMode(s.mode);orbitPose=capture();controls.update();publish();}
 // Sample the requested spherical arc; each chord is swept with a conservative
 // sagitta allowance. A bounded failure is a blocked gesture, never an unchecked jump.
 function nearPath(s){
  if(!collision?.sweep||s.mode!=='near')return clear(s.pos,camera.position);
  if(!clear(s.pos,camera.position))return false;
  const a=Math.abs(heading-s.heading)+Math.abs(phi-s.phi),R=Math.max(radius,s.radius),n=Math.max(1,Math.ceil(a*Math.sqrt(Math.max(1,R)/.16)));
  if(n>128)return false;if(n===1&&a<1e-9)return true;
  const end=camera.position.clone(),target=controls.target.clone();let prev=s.pos;
  for(let i=1;i<=n;i++){
   const t=i/n,p=i===n?end:s.target.clone().lerp(target,t).add(new T.Vector3().setFromSpherical(new T.Spherical(T.MathUtils.lerp(s.radius,radius,t),T.MathUtils.lerp(s.phi,phi,t),T.MathUtils.lerp(s.heading,heading,t))));
   const y=h(p.x,p.z);if(y!==null)p.y=Math.max(p.y,y+eye);
   const pad=R*a*a/(8*n*n)+Math.abs(radius-s.radius)*a/(4*n*n);
   if(!clear(prev,p,margin()+pad))return false;prev=p;
  }return true;
 }

 const h=(x,z)=>{const v=height(x,z);return Number.isFinite(v)?v:null;};
 const forward=()=>new T.Vector3(-Math.sin(heading),0,-Math.cos(heading));
 const right=()=>new T.Vector3(Math.cos(heading),0,-Math.sin(heading));
 const setMode=m=>{mode=m;const active=m!=='orbit';camera.near=active?.2:initial.near;camera.far=active?8000:initial.far;controls.minDistance=active?.5:initial.min;controls.maxPolarAngle=m==='ground'?Math.PI-.02:initial.maxPolar;camera.updateProjectionMatrix();onState(mode);};
 function publish(){const surface=h(camera.position.x,camera.position.z);onState(mode,surface===null?null:camera.position.y-surface);}
 function nearPose(before=capture(),partial=true){
  const y=h(controls.target.x,controls.target.z);if(y===null){restore(before);return false;}controls.target.y=y;
  const offset=new T.Vector3().setFromSpherical(new T.Spherical(radius,phi,heading));
  camera.position.copy(controls.target).add(offset);
  const surface=h(camera.position.x,camera.position.z);
  // Orbit may look in from beyond the survey boundary; walking never leaves measured ground.
  camera.position.y=Math.max(camera.position.y,(surface??y)+eye);
  controls.update();if(!nearPath(before)){
   const requested=capture();restore(before);
   // A large drag or pinch may hit a surface; advance a safe fraction rather
   // than freezing until the user happens to send a smaller gesture.
   if(partial&&before.mode==='near'&&requested.mode==='near'){
    for(const t of [.5,.25,.125,.0625,.03125]){
     radius=T.MathUtils.lerp(before.radius,requested.radius,t);heading=T.MathUtils.lerp(before.heading,requested.heading,t);phi=T.MathUtils.lerp(before.phi,requested.phi,t);controls.target.copy(before.target).lerp(requested.target,t);
     if(nearPose(before,false))return true;
    }
   }return false;
  }publish();return true;
 }
 function groundPose(before=capture()){
  const y=h(camera.position.x,camera.position.z);if(y===null)return false;
  camera.position.y=y+eye;
  const f=forward().multiplyScalar(Math.cos(pitch));f.y=Math.sin(pitch);
  const expected=camera.position.clone();
  controls.target.copy(camera.position).addScaledVector(f,2);controls.update();
  // OrbitControls may adjust the requested pose. Verify actual camera centre
  // and the full current near-clip margin, including on landscape devices.
  if(!clear(expected,camera.position,margin(),true)){restore(before);return false;}
  publish();return true;
 }
 // Find the first crossing along the center sight ray against the rendered height field.
 // Bounded work independent of mesh size; bisection gives a stable terrain pivot.
 function centerHit(){
  camera.updateMatrixWorld();const dir=camera.getWorldDirection(new T.Vector3());const point=t=>camera.position.clone().addScaledVector(dir,t);
  const old=controls.target.distanceTo(camera.position),limit=Math.max(600,old*2.5);
  let prevT=0,prevY=null;
  for(let i=0;i<=64;i++){const t=limit*i/64,p=point(t),y=h(p.x,p.z),gap=y===null?null:p.y-y;
   if(gap!==null&&gap<=0&&prevY!==null&&prevY>0){let a=prevT,b=t;for(let j=0;j<18;j++){const mid=(a+b)/2,q=point(mid),qy=h(q.x,q.z);if(qy===null||q.y>qy)a=mid;else b=mid;}const q=point((a+b)/2);q.y=h(q.x,q.z);return q;}
   prevT=t;prevY=gap;
  }return null;
 }
 function activate(){
  // The touch transform can stage an orbit pan before calling zoom. Commit
  // that motion through the orbit guard BEFORE changing mode/capturing pose.
  if(mode==='orbit'&&collision?.sweep)controls.update();
  const before=capture(),pivot=centerHit()||controls.target.clone(),y=h(pivot.x,pivot.z);if(y===null)return false;
  pivot.y=y;const offset=camera.position.clone().sub(pivot),s=new T.Spherical().setFromVector3(offset);
  heading=s.theta;phi=clamp(s.phi,.08,Math.PI/2-.05);radius=clamp(s.radius,groundDistance,15000);
  controls.target.copy(pivot);setMode('near');return nearPose(before);
 }
 function enterGround(){
  const before=capture(),y=h(camera.position.x,camera.position.z);if(y===null)return false;
  if(collision){const p=collision.spawn(camera.position.x,camera.position.z,h);if(!p)return false;camera.position.x=p.x;camera.position.z=p.z;}
  const dest=camera.position.clone();dest.y=h(dest.x,dest.z)+eye;
  if(!clear(before.pos,dest,margin(),true)){restore(before);return false;}
  pitch=clamp(phi-Math.PI/2,-.45,.45);exitScale=1;setMode('ground');return groundPose(before);
 }
 function exitGround(){
  const before=capture(),p=camera.position.clone().addScaledVector(forward(),groundDistance),y=h(p.x,p.z);if(y===null)return false;
  p.y=y;const offset=camera.position.clone().sub(p),s=new T.Spherical().setFromVector3(offset);heading=s.theta;phi=clamp(s.phi,.08,Math.PI/2-.05);radius=Math.max(groundDistance,s.radius);
  controls.target.copy(p);setMode('near');return nearPose(before);
 }
 function zoom(f){
  if(!(f>0&&Number.isFinite(f)))return false;
  if(mode==='orbit'){if(camera.position.distanceTo(controls.target)*f>enter||f>=1)return false;if(!activate())return false;}
  if(mode==='ground'){exitScale=clamp(exitScale*f,1,4);if(exitScale<1.35)return true;if(!exitGround())return true;f=exitScale;exitScale=1;}
  const before=capture();radius=clamp(radius*f,groundDistance,15000);
  if(radius<=groundDistance&&f<1){if(nearPose(before)&&radius<=groundDistance+1e-8)enterGround();return true;}
  // Approach a horizontal viewing direction continuously as eye height approaches.
  if(radius<12){const t=clamp((12-radius)/(12-groundDistance),0,1);phi=Math.max(phi,Math.PI/2-.05-(1-t)*.5);}
  if(!nearPose(before))return true;
  if(radius>leave&&f>1&&clear(camera.position,camera.position,Math.max(.28,initial.near*Math.hypot(1,Math.tan(camera.fov*Math.PI/360),Math.tan(camera.fov*Math.PI/360)*camera.aspect))+.015,true)){setMode('orbit');orbitPose=capture();controls.update();publish();}
  return true;
 }
 function pan(dx,dy,projected=null,touch=false){
  if(mode==='orbit')return false;
  // Same map-drag convention at every zoom: down advances, right moves left.
  // Preserve exact ray-plane drag in the upper near range; blend toward a
  // bounded walk-scale as the view approaches the horizon and ground.
  const blend=mode==='ground'?0:T.MathUtils.smoothstep(radius,12,120);
  const viewScale=2*radius*Math.tan(camera.fov*Math.PI/360)/Math.max(1,canvas.clientHeight);
  // Touch-only fine control: Fine walking gain at eye height, smooth return
  // to the established gain by 12m radius. Mouse behavior is unchanged.
  const fine=touch?(mode==='ground'?(.035/.09):T.MathUtils.lerp(.035/.09,1,T.MathUtils.smoothstep(radius,groundDistance,12))):1;
  const scale=T.MathUtils.lerp(.09,Math.max(.09,viewScale),blend)*fine;
  const depthScale=T.MathUtils.lerp(scale,scale/Math.max(.35,Math.cos(phi)),blend);
  const move=right().multiplyScalar(-dx*scale).addScaledVector(forward(),dy*depthScale);
  if(blend>0&&projected&&Number.isFinite(projected.x)&&Number.isFinite(projected.z)){
   const flat=new T.Vector3(projected.x,0,projected.z);
   // A horizon crossing must never fling the camera or reverse a drag.
   if(flat.dot(move)>0&&flat.length()<=Math.max(move.length()*4,.001))move.lerp(flat,blend);
  }
  const before=capture(),p=mode==='ground'?camera.position:controls.target,old=p.clone();
  if(mode==='ground'&&collision){const next=collision.move(p.x,p.z,move.x,move.z,h,margin());p.x=next.x;p.z=next.z;}else p.add(move);if(h(p.x,p.z)===null){p.copy(old);return true;}
  if(mode==='ground')groundPose(before);else if(!nearPose(before)){
   // Preserve directional input: if a diagonal is blocked, try each component
   // separately using exactly the same swept check.
   if(move.x&&move.z){for(const [x,z] of [[move.x,0],[0,move.z]]){const s=capture();controls.target.x+=x;controls.target.z+=z;if(h(controls.target.x,controls.target.z)===null)restore(s);else nearPose(s);}}
  }
  return true;
 }
 function tilt(dy,touch=false){if(mode==='orbit')return false;if(mode==='ground'){const before=capture();pitch=clamp(pitch-dy*(touch?.0025:.004),-1.25,1.25);groundPose(before);}else{const before=capture();phi=clamp(phi-dy*.004,.08,Math.PI/2-.05);nearPose(before);}return true;}
 function rotate(angle,touch=false){if(mode==='orbit')return false;const before=capture();heading+=angle*(touch&&mode==='ground'?.65:1);if(mode==='ground')groundPose(before);else nearPose(before);return true;}
 function refresh(){if(mode==='near')return nearPose(capture(),false);else if(mode==='ground'){
  const before=capture(),y=h(camera.position.x,camera.position.z);
  if(y!==null&&(!collision||collision.safe(camera.position.x,camera.position.z,h,true))&&clear(before.pos,new T.Vector3(before.pos.x,y+eye,before.pos.z),margin(),true))return groundPose(before);
  publish();return false;
 }return true;}
 function validPose(){return clear(camera.position,camera.position,margin(),true)&&(mode!=='ground'||!collision||collision.safe(camera.position.x,camera.position.z,h,true));}
 function start(){exitScale=1;}
 return {get mode(){return mode;},zoom,pan,tilt,rotate,refresh,validPose,start};
}
