// V9.25-I-A: source-identical indexed building streaming with fail-closed coverage.
// The existing tested triangle collision algorithm is used without modifications.
import {WORLD_ORIGIN,chunkTranslation} from './v925e-data.mjs';
import {createBuildingCollision} from './v925i-building-collision.mjs';
const check=(c,m)=>{if(!c)throw Error(m)},MiB=1024*1024;
const identity=o=>JSON.stringify([o.tile,o.fid]);
function box(o){const b=o.boundsENH,[e,n,h]=WORLD_ORIGIN;return [b[0]-e-.0005,b[1]-e+.0005,b[4]-h-.0005,b[5]-h+.0005,n-b[3]-.0005,n-b[2]+.0005]}
function union(boxes){const b=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];for(const a of boxes)for(let i=0;i<6;i++)b[i]=i%2?Math.max(a[i],b[i]):Math.min(a[i],b[i]);return b}
const overlaps=(a,b)=>a[0]<=b[1]&&a[1]>=b[0]&&a[2]<=b[3]&&a[3]>=b[2]&&a[4]<=b[5]&&a[5]>=b[4];
const horizontal=(b,x,z)=>Math.hypot(Math.max(b[0]-x,0,x-b[1]),Math.max(b[4]-z,0,z-b[5]));
const square=(x,z,r)=>[x-r,x+r,-Infinity,Infinity,z-r,z+r];
export class BuildingCoverage{
 constructor(chunks){
  this.chunks=new Map();
  for(const [name,c] of chunks){const objects=c.objects.map(o=>({id:identity(o),bounds:box(o)}));check(objects.length>0,'Empty building chunk');this.chunks.set(name,{name,objects,bounds:union(objects.map(o=>o.bounds)),bytes:c.bytes,vertexCount:c.vertexCount,indexCount:c.indexCount})}
 }
 required(q){const found=[];for(const c of this.chunks.values())if(overlaps(c.bounds,q)&&c.objects.some(o=>overlaps(o.bounds,q)))found.push(c.name);return found}
 missing(q,loaded){return this.required(q).filter(k=>!loaded.has(k))}
}
// Exact original indexed vertices, expanded once into Float64 world coordinates for
// the legacy triangle collider; no additional Float32 rounding of the world offset.
export function collisionEntries(decoded){
 const {positions:P,indices:I,translation:T,objects}=decoded,entries=[];
 for(const o of objects){
  const p=new Float64Array(o.triangles*9),lo=o.vertexOffset,hi=lo+o.vertices;let j=0;
  for(let i=o.indexOffset;i<o.indexOffset+o.triangles*3;i++){const k=I[i];check(k>=lo&&k<hi,'Object collider index range');const v=k*3;p[j++]=P[v]+T[0];p[j++]=P[v+1]+T[1];p[j++]=P[v+2]+T[2]}
  entries.push({id:identity(o),original:p})
 }
 return entries
}
export function buildingNormals(P,I){
 const N=new Float32Array(P.length);
 for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  for(const j of [a,b,c]){N[j]+=x;N[j+1]+=y;N[j+2]+=z}}
 for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2]);check(Number.isFinite(l),'Nonfinite building normal');if(l){N[i]/=l;N[i+1]/=l;N[i+2]/=l}}
 return N
}
const cost=c=>c.bytes+c.vertexCount*12+c.indexCount*24;
export function chooseBuildings(coverage,focus,{maxChunks=32,budget=24*MiB,guardRadius=180}={}){
 const {x,z,cameraX,cameraZ,distance}=focus;check([x,z,cameraX,cameraZ,distance].every(Number.isFinite)&&distance>=0,'Invalid building focus');
 const required=coverage.required(square(cameraX,cameraZ,guardRadius)),must=new Set(required);
 const selected=new Set();let bytes=0;
 const add=k=>{const c=coverage.chunks.get(k),n=cost(c);if(selected.size>=maxChunks||bytes+n>budget)return false;selected.add(k);bytes+=n;return true};
 for(const k of required.sort((a,b)=>horizontal(coverage.chunks.get(a).bounds,cameraX,cameraZ)-horizontal(coverage.chunks.get(b).bounds,cameraX,cameraZ)||a.localeCompare(b)))check(add(k),'Mandatory collision coverage exceeds budget');
 const radius=Math.min(15000,Math.max(1500,distance*1.5));
 const candidates=[...coverage.chunks.values()].filter(c=>!must.has(c.name)&&horizontal(c.bounds,x,z)<=radius).sort((a,b)=>horizontal(a.bounds,x,z)-horizontal(b.bounds,x,z)||a.name.localeCompare(b.name));
 for(const c of candidates)add(c.name);
 return {names:[...selected].sort(),required:[...must].sort(),bytes,radius,omittedCandidates:candidates.length-(selected.size-must.size)}
}
export function makeResident(name,decoded,descriptor,shared=null){
 const T=chunkTranslation(descriptor);
 check(decoded.translation.every((v,i)=>v===T[i]),'Decoded translation mismatch');
 check(decoded.positions.length===descriptor.vertexCount*3&&decoded.indices.length===descriptor.indexCount,'Decoded chunk counts');
 const entries=collisionEntries(decoded),normals=shared?.normals??buildingNormals(decoded.positions,decoded.indices);
 return {key:name,positions:decoded.positions,indices:decoded.indices,normals,translation:decoded.translation,objects:decoded.objects,entries,bytes:cost(descriptor)}
}
function guarded(coverage,getSnapshot){
 let blocked=0,lastMissing=[];
 const ready=q=>{const s=getSnapshot();lastMissing=coverage.missing(q,s?.batches??new Map());if(lastMissing.length){blocked++;return false}return true};
 const empty=createBuildingCollision([]);
 const raw=()=>getSnapshot()?.collision??empty;
 const finite=(...v)=>v.every(Number.isFinite);
 return {
  sweep(a,b,margin=.3){if(a?.length!==3||b?.length!==3||!finite(...a,...b,margin)||margin<=0)return false;
   const q=[Math.min(a[0],b[0])-margin,Math.max(a[0],b[0])+margin,Math.min(a[1],b[1])-margin,Math.max(a[1],b[1])+margin,Math.min(a[2],b[2])-margin,Math.max(a[2],b[2])+margin];
   return ready(q)&&raw().sweep(a,b,margin)},
  safe(x,z,height,interior=false){return finite(x,z)&&ready(square(x,z,.35))&&raw().safe(x,z,height,interior)},
  spawn(x,z,height){return finite(x,z)&&ready(square(x,z,12.5))?raw().spawn(x,z,height):null},
  move(x,z,dx,dz,height,eyeMargin=.295){if(!finite(x,z,dx,dz,eyeMargin)||eyeMargin<=0)return {x,z};const r=Math.min(40,Math.hypot(dx,dz))+Math.max(eyeMargin,.35);return ready(square(x,z,r))?raw().move(x,z,dx,dz,height,eyeMargin):{x,z}},
  inspectPose(p){return Array.isArray(p)&&p.length===3&&finite(...p)&&ready(square(p[0],p[2],30))?raw().inspectPose(p):null},
  stats(){return {...raw().stats(),coverageBlocks:blocked,lastMissing:[...lastMissing],residentObjects:getSnapshot()?.objects??0}}
 }
}
export class BuildingStream{
 constructor(adapter,{maxChunks=32,budget=24*MiB,transitionBudget=48*MiB,guardRadius=180,onSwap=()=>{},visualBatches=null}={}){
  check(Number.isInteger(maxChunks)&&maxChunks>0&&budget>0&&transitionBudget>=budget&&guardRadius>=50,'Building stream policy');
  this.adapter=adapter;this.visualBatches=visualBatches;this.coverage=new BuildingCoverage(adapter.chunks);this.policy={maxChunks,budget,guardRadius};this.transitionBudget=transitionBudget;this.onSwap=onSwap;this.current=null;this.epoch=0;this.pending=null;this.worker=null;this.closed=false;this.stats={loads:0,commits:0,stale:0,errors:0,peakReservedBytes:0};this.collision=guarded(this.coverage,()=>this.current)
 }
 request(focus){check(!this.closed,'Building stream closed');const epoch=++this.epoch;if(this.pending){this.pending.resolve({status:'superseded'});this.stats.stale++}
  const p=new Promise(resolve=>this.pending={focus:{...focus},epoch,resolve});if(!this.worker)this.worker=this.drain();return p
 }
 async drain(){try{while(this.pending&&!this.closed){const j=this.pending;this.pending=null;try{j.resolve(await this.update(j))}catch(e){this.stats.errors++;j.resolve({status:'error',error:String(e.message??e)})}}}finally{this.worker=null}}
 async update({focus,epoch}){
  const plan=chooseBuildings(this.coverage,focus,this.policy),previous=this.current,old=previous?.batches??new Map();
  if(old.size===plan.names.length&&plan.names.every(k=>old.has(k)))return {status:'unchanged',...plan};
  let reserved=previous?.bytes??0;for(const k of plan.names)if(!old.has(k))reserved+=cost(this.coverage.chunks.get(k));
  check(reserved<=this.transitionBudget,'Building transition budget');this.stats.peakReservedBytes=Math.max(this.stats.peakReservedBytes,reserved);
  const batches=new Map(),added=[];
  for(const k of plan.names){let r=old.get(k);if(!r){this.stats.loads++;const shared=this.visualBatches?.get(k);const descriptor=this.adapter.chunks.get(k);const decoded=shared?{...shared,objects:descriptor.objects}:await this.adapter.building(k);if(this.closed||epoch!==this.epoch){this.stats.stale++;return {status:'superseded'}}r=makeResident(k,decoded,descriptor,shared);added.push(r)}batches.set(k,r)}
  if(this.closed||epoch!==this.epoch){this.stats.stale++;return {status:'superseded'}}
  const entries=[...batches.values()].flatMap(r=>r.entries),objects=entries.length;
  check(new Set(entries.map(e=>e.id)).size===objects,'Duplicate building ID in snapshot');for(const k of plan.required)check(batches.has(k),'Missing mandatory coverage');
  const next={batches,bytes:plan.bytes,objects,collision:createBuildingCollision(entries)},removed=[...old.values()].filter(b=>!batches.has(b.key));
  this.onSwap({next,previous,added,removed});this.current=next;this.stats.commits++;
  return {status:'committed',...plan,objects,added:added.length,removed:removed.length}
 }
 close(){this.closed=true;this.epoch++;if(this.pending){this.pending.resolve({status:'superseded'});this.pending=null}const removed=[...(this.current?.batches.values()??[])];this.current=null;return removed}
}
