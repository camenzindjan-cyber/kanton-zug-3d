// V9.25-G bounded terrain snapshots. No renderer calls; renderer must commit atomically.
import {WORLD_ORIGIN} from './v925e-data.mjs';
import {tileData,edgeData,buildTile,buildSeam,buildCorner,finishNormals,regionHeight} from './v925f-terrain.mjs';
const MiB=1024*1024,check=(c,m)=>{if(!c)throw Error(m)};
const neighbor=(k,e,n)=>{const [x,y]=k.split('-').map(Number);return (x+e)+'-'+(y+n)};
const owner=k=>k.split(':')[0];
const groupKey=p=>{const k=owner(p.key),[e,n]=k.split('-').map(Number);return p.kind==='tile'&&p.detail?'detail:'+k:'coarse:'+Math.floor(e/4)+','+Math.floor(n/4)};
const count=p=>p.positions.length/3;
const keysEqual=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
function descriptions(tiles){
 const map=new Map();
 for(const [k,t] of tiles){
  map.set(k,{kind:'tile',deps:[k]});
  const e=neighbor(k,1,0),s=neighbor(k,0,-1),se=neighbor(k,1,-1);
  if(tiles.has(e))map.set(k+':east',{kind:'east',deps:[k,e]});
  if(tiles.has(s))map.set(k+':south',{kind:'south',deps:[k,s]});
  if(tiles.has(e)&&tiles.has(s)&&tiles.has(se))map.set(k+':corner',{kind:'corner',deps:[k,e,s,se]});
 }
 return map
}
function shape(d,tiles){
 const n=d.deps.map(k=>tiles.get(k).size);return d.kind==='tile'?[n[0]**2,6*(n[0]-1)**2]:d.kind==='corner'?[4,6]:[n[0]+n[1],3*(n[0]+n[1]-2)]
}
function tileRect(r){return [r.sampleOriginEN[0]-WORLD_ORIGIN[0],WORLD_ORIGIN[1]-r.sampleOriginEN[1]]}
function dist(r,x,z){const [a,b]=tileRect(r),dx=Math.max(a-x,0,x-a-998),dz=Math.max(b-z,0,z-b-998);return Math.hypot(dx,dz)}
export function selectDetail(records,focus,active=[],{maxDetail=1,enter=1400,exit=1800,hysteresis=80}={}){
 check(Number.isFinite(focus.x)&&Number.isFinite(focus.z)&&Number.isFinite(focus.distance)&&focus.distance>=0,'Invalid focus');
 if(focus.distance>(active.length?exit:enter)||maxDetail===0)return [];
 const rows=[...records.values()].map(r=>({k:r.key,d:dist(r,focus.x,focus.z)})).filter(r=>r.d<=1000);
 rows.sort((a,b)=>(a.d-(active.includes(a.k)?hysteresis:0))-(b.d-(active.includes(b.k)?hysteresis:0))||a.k.localeCompare(b.k));
 return rows.slice(0,maxDetail).map(r=>r.k).sort()
}
function makePatch(k,d,tiles,edges){
 const a=tiles.get(d.deps[0]);let p;
 if(d.kind==='tile'){p=buildTile(a);p.detail=a.detail}
 else{const es=d.deps.map(id=>{if(!edges.has(id))edges.set(id,edgeData(tiles.get(id)));return edges.get(id)});
  p=d.kind==='corner'?buildCorner(...es):buildSeam(es[0],es[1],d.kind)}
 finishNormals([p]);return p
}
// Recalculate border normals from every incident face sum, but copy a reused
// patch only if its normal actually changes. Never mutate the visible snapshot.
function sharedNormals(patches,fresh){
 const shared=new Map();let copies=0;
 for(const p of patches.values())for(const v of p.boundary){
  const i=v*3,k=(p.origin[0]+p.positions[i])+','+(p.origin[1]+p.positions[i+2]);let r=shared.get(k);
  if(!r){r={h:p.positions[i+1],sum:[0,0,0],refs:[]};shared.set(k,r)}
  check(Object.is(r.h,p.positions[i+1]),'Shared height mismatch');
  for(let j=0;j<3;j++)r.sum[j]+=p.sums[i+j];r.refs.push([p.key,i])
 }
 for(const r of shared.values()){
  const l=Math.hypot(...r.sum),v=r.sum.map(x=>Math.fround(x/l));check(l>0&&v[1]>0,'Invalid normal');
  for(const [k,i] of r.refs){let p=patches.get(k);
   if(v.every((x,j)=>Object.is(x,p.normals[i+j])))continue;
   if(!fresh.has(k)){p={...p,normals:p.normals.slice()};patches.set(k,p);fresh.add(k);copies++}
   p.normals.set(v,i)
  }
 }
 return copies
}
function buildBatches(patches,old){
 const groups=new Map(),batches=new Map();
 for(const p of patches.values()){const k=groupKey(p);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p)}
 for(const [key,ps] of groups){
  const prev=old?.batches.get(key);
  if(prev&&keysEqual(prev.parts,ps)){batches.set(key,prev);continue}
  const verts=ps.reduce((n,p)=>n+count(p),0),ni=ps.reduce((n,p)=>n+p.indices.length,0);
  const origin=ps[0].origin.slice(),positions=new Float32Array(verts*3),normals=new Float32Array(verts*3),indices=new Uint32Array(ni);let v=0,i=0;
  for(const p of ps){const dx=p.origin[0]-origin[0],dz=p.origin[1]-origin[1],offset=v*3;
   // Copy original height bits unchanged; translate only horizontal coordinates.
   new Uint32Array(positions.buffer,offset*4,p.positions.length).set(new Uint32Array(p.positions.buffer,p.positions.byteOffset,p.positions.length));
   for(let j=0;j<p.positions.length;j+=3){positions[offset+j]=p.positions[j]+dx;positions[offset+j+2]=p.positions[j+2]+dz;
    check(positions[offset+j]+origin[0]===p.positions[j]+p.origin[0]&&positions[offset+j+2]+origin[1]===p.positions[j+2]+p.origin[1],'Batch horizontal precision '+key+' '+p.key+' '+j)}
   normals.set(p.normals,v*3);for(let j=0;j<p.indices.length;j++)indices[i+j]=p.indices[j]+v;v+=count(p);i+=p.indices.length
  }
  batches.set(key,{key,parts:ps,origin,translation:[origin[0],-WORLD_ORIGIN[2],origin[1]],positions,normals,indices})
 }
 return batches
}
export function accountedBytes(...snapshots){
 const cpu=new Set(),gpu=new Set();
 const add=(set,...views)=>{for(const v of views)set.add(v.buffer)};
 for(const s of snapshots.filter(Boolean)){
  for(const t of s.tiles.values())add(cpu,t.heights);
  for(const p of s.patches.values())add(cpu,p.positions,p.indices,p.sums,p.normals);
  for(const b of s.batches.values()){add(cpu,b.positions,b.indices,b.normals);add(gpu,b.positions,b.indices,b.normals)}
 }
 return {cpuBytes:[...cpu].reduce((n,b)=>n+b.byteLength,0),gpuUploadBytes:[...gpu].reduce((n,b)=>n+b.byteLength,0)}
}
function estimate(tiles,desc,old,coarse){
 // Conservative typed-array reservation before building a candidate:
 // old buffers + new geometry + potentially changed normals + affected spatial batches.
 // Small temporary edge arrays and fetched detail copies reserved separately.
 const oldBytes=accountedBytes(old),base=oldBytes.cpuBytes;
 let geom=0,norm=0,upload=0,edge=0,heights=0;
 for(const [k,t] of tiles)if(t!==old?.tiles.get(k)&&t.detail)heights+=t.size*t.size*4;
 for(const t of tiles.values())edge+=t.size*16;
 const changed=new Set(),affectedOwners=new Set(),affectedGroups=new Set();
 const group=(k,d)=>groupKey({key:k,kind:d.kind,detail:tiles.get(owner(k)).detail});
 for(const [k,d] of desc)if(!old?.descriptions.has(k)||!d.deps.every(x=>tiles.get(x)===old.tiles.get(x))){changed.add(k);for(let e=-1;e<=1;e++)for(let n=-1;n<=1;n++)affectedOwners.add(neighbor(owner(k),e,n))}
 for(const [k,d] of desc)if(affectedOwners.has(owner(k))){affectedGroups.add(group(k,d));const p=old?.patches.get(k);if(p)affectedGroups.add(groupKey(p))}
 for(const [k,d] of desc){const [v,i]=shape(d,tiles);if(changed.has(k))geom+=v*48+i*4;else if(affectedOwners.has(owner(k)))norm+=v*12;if(affectedGroups.has(group(k,d)))upload+=v*24+i*4}
 // Initial coarse heights already live; subsequent old snapshots may point at a detail
 // while its coarse fallback is still retained. Always count fallback if not in old.
 let fallback=0;for(const [k,t] of coarse)if(old?.tiles.get(k)!==t)fallback+=t.heights.byteLength;
 return {cpuBytes:base+geom+norm+upload+edge+heights+fallback,gpuUploadBytes:oldBytes.gpuUploadBytes+upload}
}
function snapshot(tiles,desc,old){
 const patches=new Map(),fresh=new Set(),edges=new Map();
 for(const [k,d] of desc){const reuse=old?.descriptions.has(k)&&d.deps.every(x=>tiles.get(x)===old.tiles.get(x));if(reuse)patches.set(k,old.patches.get(k));else{patches.set(k,makePatch(k,d,tiles,edges));fresh.add(k)}}
 const rebuilt=fresh.size,normalCopies=sharedNormals(patches,fresh),batches=buildBatches(patches,old);
 return {tiles,descriptions:desc,patches,batches,rebuilt,normalCopies,height:(x,z)=>regionHeight(patches,x,z)}
}
export class TerrainStream{
 constructor(adapter,{maxDetail=1,enter=1400,exit=1800,hysteresis=80,cpuBudget=192*MiB,gpuBudget=128*MiB,onSwap=()=>{}}={}){
  check(Number.isInteger(maxDetail)&&maxDetail>=0&&maxDetail<=2&&enter>0&&exit>=enter&&hysteresis>=0,'Stream policy');
  check(Number.isSafeInteger(cpuBudget)&&Number.isSafeInteger(gpuBudget)&&cpuBudget>0&&gpuBudget>0,'Stream budgets');
  this.adapter=adapter;this.policy={maxDetail,enter,exit,hysteresis};this.cpuBudget=cpuBudget;this.gpuBudget=gpuBudget;this.onSwap=onSwap;this.coarse=new Map();this.current=null;this.active=[];this.epoch=0;this.pending=null;this.worker=null;this.closed=false;this.initializing=false;this.metrics={commits:0,stale:0,errors:0,detailLoads:0,peakReservedCpuBytes:0,peakReservedGpuBytes:0};
 }
 reserve(tiles,d){
  const e=estimate(tiles,d,this.current,this.coarse);
  check(e.cpuBytes<=this.cpuBudget&&e.gpuUploadBytes<=this.gpuBudget,'Terrain snapshot budget');
  this.metrics.peakReservedCpuBytes=Math.max(this.metrics.peakReservedCpuBytes,e.cpuBytes);this.metrics.peakReservedGpuBytes=Math.max(this.metrics.peakReservedGpuBytes,e.gpuUploadBytes);return e
 }
 publish(next,active){
  const old=this.current,added=[...next.batches.values()].filter(b=>old?.batches.get(b.key)!==b),removed=old?[...old.batches.values()].filter(b=>next.batches.get(b.key)!==b):[];
  const m=accountedBytes(old,next);let fallback=0;for(const [k,t] of this.coarse)if(old?.tiles.get(k)!==t&&next.tiles.get(k)!==t)fallback+=t.heights.byteLength;
  check(m.cpuBytes+fallback<=this.cpuBudget&&m.gpuUploadBytes<=this.gpuBudget,'Actual terrain snapshot budget');
  // Synchronous transactional hook: renderer stages added batches and may reject
  // before visible state changes. Removed batches can be disposed after success.
  this.onSwap({next,previous:old,added,removed});this.current=next;this.active=active;this.metrics.commits++;
  return {status:'committed',active:[...active],added:added.length,removed:removed.length,rebuilt:next.rebuilt,normalCopies:next.normalCopies,...accountedBytes(next)}
 }
 async init(){
  check(!this.closed&&!this.current&&!this.initializing,'Stream init state');this.initializing=true;
  try{
   // Fail before downloading if baseline cannot fit (all 51x51 overview tiles).
   const fake=new Map([...this.adapter.tiles].map(([k])=>[k,{size:51,detail:false}]));
   const desc=descriptions(fake);const pre=estimate(fake,desc,null,new Map());const heightBytes=fake.size*51*51*4;
   check(pre.cpuBytes+heightBytes<=this.cpuBudget&&pre.gpuUploadBytes<=this.gpuBudget,'Terrain startup budget');
   for(const [k,r] of this.adapter.tiles){const a=await this.adapter.overview(k);check(!this.closed,'Stream closed');this.coarse.set(k,tileData(r,false,a))}
   const d=descriptions(this.coarse);this.reserve(this.coarse,d);return this.publish(snapshot(new Map(this.coarse),d,null),[])
  }catch(e){this.coarse.clear();throw e}finally{this.initializing=false}
 }
 request(focus){
  check(this.current&&!this.closed,'Stream not available');const epoch=++this.epoch;
  if(this.pending){this.pending.resolve({status:'superseded'});this.metrics.stale++}
  const p=new Promise(resolve=>{this.pending={focus:{...focus},epoch,resolve}});
  if(!this.worker)this.worker=this.drain();return p
 }
 async drain(){
  try{while(this.pending&&!this.closed){const job=this.pending;this.pending=null;
   try{const r=await this.update(job);job.resolve(r)}catch(e){this.metrics.errors++;job.resolve({status:'error',error:String(e.message??e)})}
  }}finally{this.worker=null}
 }
 async update({focus,epoch}){
  const active=selectDetail(this.adapter.tiles,focus,this.active,this.policy);
  if(keysEqual(active,this.active))return {status:'unchanged',active:[...active]};
  const tiles=new Map(this.coarse);
  // Preflight with placeholders: do not fetch detail if budget is insufficient.
  for(const k of active)tiles.set(k,this.current.tiles.get(k)?.detail?this.current.tiles.get(k):{size:500,detail:true});
  this.reserve(tiles,descriptions(tiles));
  for(const k of active){
   if(tiles.get(k).heights)continue;
   this.metrics.detailLoads++;const raw=await this.adapter.detail(k);
   if(this.closed||epoch!==this.epoch){this.metrics.stale++;return {status:'superseded'}}
   tiles.set(k,tileData(this.adapter.tiles.get(k),true,raw))
  }
  if(this.closed||epoch!==this.epoch){this.metrics.stale++;return {status:'superseded'}}
  const desc=descriptions(tiles);this.reserve(tiles,desc);
  const next=snapshot(tiles,desc,this.current);
  if(this.closed||epoch!==this.epoch){this.metrics.stale++;return {status:'superseded'}}
  return this.publish(next,active)
 }
 height(x,z){return this.current?.height(x,z)??null}
 close(){this.closed=true;this.epoch++;if(this.pending){this.pending.resolve({status:'superseded'});this.pending=null}const removed=this.current?[...this.current.batches.values()]:[];this.current=null;this.coarse.clear();this.active=[];return removed}
}
