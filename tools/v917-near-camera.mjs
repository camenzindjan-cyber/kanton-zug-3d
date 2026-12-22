// V9.14: camera only. All heights are interpolated from the CURRENT rendered terrain.
export function terrainHeightSampler(mesh,origin,centers){
 const {xs,ys,positions}=mesh,nx=xs.length;
 const locate=(a,v)=>{if(v<a[0]||v>a.at(-1))return -1;let l=0,r=a.length-1;while(r-l>1){const m=(l+r)>>1;if(a[m]<=v)l=m;else r=m;}return l;};
 const ci=i=>i===2499?250:i%10===0?i/10:-1;
 return (x,z)=>{
  const rx=(x+origin[0]-2681001)/2,ry=(z-origin[1]+1227999)/2,i=locate(xs,rx),j=locate(ys,ry);if(i<0||j<0)return null;
  const u=(rx-xs[i])/(xs[i+1]-xs[i]),v=(ry-ys[j])/(ys[j+1]-ys[j]),k=j*nx+i;
  const a=positions[k*3+1],b=positions[(k+nx)*3+1],c=positions[(k+1)*3+1],d=positions[(k+nx+1)*3+1];
  const ix=ci(xs[i]),iy=ci(ys[j]),fan=ix>=0&&iy>=0&&ci(xs[i+1])===ix+1&&ci(ys[j+1])===iy+1?centers.get(iy*250+ix):undefined;
  if(fan!==undefined){const h=Math.fround(fan-origin[2]);if(v<=u&&v<=1-u)return a*(1-u-v)+c*(u-v)+h*2*v;if(u<=v&&u<=1-v)return a*(1-u-v)+b*(v-u)+h*2*u;if(1-u<=v&&1-u<=1-v)return c*(u-v)+d*(u+v-1)+h*2*(1-u);return b*(v-u)+d*(u+v-1)+h*2*(1-v);}
  return u+v<=1?a*(1-u-v)+b*v+c*u:b*(1-u)+c*(1-v)+d*(u+v-1);
 };
}
export function createNearCamera(T,camera,controls,canvas,{height,collision=null,onState=()=>{}}){
 const eye=1.7,enter=180,leave=280,groundDistance=3.5;
 const initial={near:camera.near,far:camera.far,min:controls.minDistance,maxPolar:controls.maxPolarAngle};
 let mode='orbit',radius=0,heading=0,phi=1,pitch=0,exitScale=1;
 const up=new T.Vector3(0,1,0),clamp=T.MathUtils.clamp;
 const h=(x,z)=>{const v=height(x,z);return Number.isFinite(v)?v:null;};
 const forward=()=>new T.Vector3(-Math.sin(heading),0,-Math.cos(heading));
 const right=()=>new T.Vector3(Math.cos(heading),0,-Math.sin(heading));
 const setMode=m=>{mode=m;const active=m!=='orbit';camera.near=active?.2:initial.near;camera.far=active?8000:initial.far;controls.minDistance=active?.5:initial.min;controls.maxPolarAngle=m==='ground'?Math.PI-.02:initial.maxPolar;camera.updateProjectionMatrix();onState(mode);};
 function publish(){const surface=h(camera.position.x,camera.position.z);onState(mode,surface===null?null:camera.position.y-surface);}
 function nearPose(){
  const y=h(controls.target.x,controls.target.z);if(y===null)return false;controls.target.y=y;
  const offset=new T.Vector3().setFromSpherical(new T.Spherical(radius,phi,heading));
  camera.position.copy(controls.target).add(offset);
  const surface=h(camera.position.x,camera.position.z);
  // Orbit may look in from beyond the survey boundary; walking never leaves measured ground.
  camera.position.y=Math.max(camera.position.y,(surface??y)+eye);
  controls.update();publish();return true;
 }
 function groundPose(){
  const y=h(camera.position.x,camera.position.z);if(y===null)return false;
  camera.position.y=y+eye;
  const f=forward().multiplyScalar(Math.cos(pitch));f.y=Math.sin(pitch);
  controls.target.copy(camera.position).addScaledVector(f,2);controls.update();publish();return true;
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
  const pivot=centerHit()||controls.target.clone(),y=h(pivot.x,pivot.z);if(y===null)return false;
  pivot.y=y;const offset=camera.position.clone().sub(pivot),s=new T.Spherical().setFromVector3(offset);
  heading=s.theta;phi=clamp(s.phi,.08,Math.PI/2-.05);radius=clamp(s.radius,groundDistance,15000);
  controls.target.copy(pivot);setMode('near');return nearPose();
 }
 function enterGround(){
  const y=h(camera.position.x,camera.position.z);if(y===null)return false;
  if(collision){const p=collision.spawn(camera.position.x,camera.position.z,h);if(!p)return false;camera.position.x=p.x;camera.position.z=p.z;}
  pitch=clamp(phi-Math.PI/2,-.45,.45);exitScale=1;setMode('ground');return groundPose();
 }
 function exitGround(){
  const p=camera.position.clone().addScaledVector(forward(),groundDistance),y=h(p.x,p.z);if(y===null)return false;
  p.y=y;const offset=camera.position.clone().sub(p),s=new T.Spherical().setFromVector3(offset);heading=s.theta;phi=clamp(s.phi,.08,Math.PI/2-.05);radius=Math.max(groundDistance,s.radius);
  controls.target.copy(p);setMode('near');return nearPose();
 }
 function zoom(f){
  if(!(f>0&&Number.isFinite(f)))return false;
  if(mode==='orbit'){if(camera.position.distanceTo(controls.target)*f>enter||f>=1)return false;if(!activate())return false;}
  if(mode==='ground'){exitScale=clamp(exitScale*f,1,4);if(exitScale<1.35)return true;if(!exitGround())return true;f=exitScale;exitScale=1;}
  radius=clamp(radius*f,groundDistance,15000);
  if(radius<=groundDistance&&f<1){nearPose();enterGround();return true;}
  // Approach a horizontal viewing direction continuously as eye height approaches.
  if(radius<12){const t=clamp((12-radius)/(12-groundDistance),0,1);phi=Math.max(phi,Math.PI/2-.05-(1-t)*.5);}
  nearPose();
  if(radius>leave&&f>1){setMode('orbit');controls.update();publish();}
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
  const p=mode==='ground'?camera.position:controls.target,old=p.clone();
  if(mode==='ground'&&collision){const next=collision.move(p.x,p.z,move.x,move.z,h);p.x=next.x;p.z=next.z;}else p.add(move);if(h(p.x,p.z)===null){p.copy(old);return true;}
  if(mode==='ground')groundPose();else if(!nearPose()){p.copy(old);nearPose();}
  return true;
 }
 function tilt(dy,touch=false){if(mode==='orbit')return false;if(mode==='ground'){pitch=clamp(pitch-dy*(touch?.0025:.004),-1.25,1.25);groundPose();}else{phi=clamp(phi-dy*.004,.08,Math.PI/2-.05);nearPose();}return true;}
 function rotate(angle,touch=false){if(mode==='orbit')return false;heading+=angle*(touch&&mode==='ground'?.65:1);if(mode==='ground')groundPose();else nearPose();return true;}
 function refresh(){if(mode==='near')nearPose();else if(mode==='ground')groundPose();}
 function start(){exitScale=1;}
 return {get mode(){return mode;},zoom,pan,tilt,rotate,refresh,start};
}
