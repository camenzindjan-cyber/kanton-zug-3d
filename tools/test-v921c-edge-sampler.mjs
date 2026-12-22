import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),baseline=path.resolve(process.argv[3]),out=process.argv[4];
const {TerrainStore,loadOverviewCenters}=await import(pathToFileURL(root+'/v8-streaming.mjs'));
const {terrainHeightSampler}=await import(pathToFileURL(root+'/near-camera.mjs'));
const {terrainHeightSampler:oldSampler}=await import(pathToFileURL(baseline+'/near-camera.mjs'));
const read=n=>{const b=fs.readFileSync(root+'/terrain/'+n);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)},origin=[2683500,1225500,553.9292602539062],overview=await loadOverviewCenters('centers',{fetchImpl:async()=>new Response(fs.readFileSync(root+'/terrain/overview-centers.bin'))});assert.equal(overview.centers.size,2501);
const store=new TerrainStore(read('coarse.bin'),i=>read(i+'.bin'),36,overview.centers),ci=i=>i===2499?250:i%10===0?i/10:-1;
const weights=[[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6],[.5,.5,0],[.5,0,.5],[0,.5,.5],[1,0,0],[0,1,0],[0,0,1]];
let refined=0,tested=0,regular=0,irregular=0,oldFailures=0,newFailures=0,maxOld=0,maxNew=0,unchangedRegular=0;const byCell=new Map(),builds=[];
for(const [cx,cy,d] of [[1240,1240,8000],[2460,420,80],[1340,2460,80],[2420,2420,1400]]){
 const m=await store.build(origin,cx,cy,d),now=terrainHeightSampler(m,origin,overview.centers),old=oldSampler(m,origin,overview.centers),nx=m.xs.length;let p=0,checks=0,fans=0;
 for(let j=0;j<m.ys.length-1;j++)for(let i=0;i<nx-1;i++){
  const a=ci(m.xs[i]),b=ci(m.ys[j]),id=b*250+a,fan=a>=0&&b>=0&&ci(m.xs[i+1])===a+1&&ci(m.ys[j+1])===b+1&&overview.centers.has(id);
  const patch=m.localPatches.get(j*(nx-1)+i),count=patch?patch.count:fan?4:2,edge=!patch&&fan&&(m.xs[i+1]-m.xs[i]!==10||m.ys[j+1]-m.ys[j]!==10);
  if(fan&&!patch)fans++;
  // All fans; additionally stratified regular non-fan cells and native cells.
  if(patch||fan||((i+j*nx)%103===0))for(let k=0;k<count;k++){
   const tri=[0,1,2].map(l=>Array.from(m.positions.subarray(m.indices[p+k*3+l]*3,m.indices[p+k*3+l]*3+3)));
   for(const w of weights){
    const q=[0,1,2].map(l=>tri.reduce((s,v,n)=>s+w[n]*v[l],0));const v=now(q[0],q[2]),u=old(q[0],q[2]);assert(Number.isFinite(v)&&Number.isFinite(u));
    const en=Math.abs(v-q[1]),eo=Math.abs(u-q[1]);maxOld=Math.max(maxOld,eo);maxNew=Math.max(maxNew,en);tested++;checks++;
    if(patch){refined++;}else if(edge){irregular++;let r=byCell.get(id)||{id,samples:0,oldMax:0,newMax:0};r.samples++;r.oldMax=Math.max(r.oldMax,eo);r.newMax=Math.max(r.newMax,en);byCell.set(id,r);}else{regular++;if(v===u)unchangedRegular++;}
    if(eo>.0002)oldFailures++;if(en>.0002)newFailures++;
   }
  }
  p+=count*3;
 }
 assert.equal(p,m.indices.length);assert.equal(fans,m.fans);builds.push({cx,cy,d,fans,checks});
}
const result={scope:'Actual rendered triangle barycentric points, current and old sampler; overview and native/transitional LODs. No physical FPS claims.',refined,tested,regular,irregular,unchangedRegular,oldFailures,newFailures,maxOld,maxNew,boundaryFans:[...byCell.values()].sort((a,b)=>a.id-b.id),builds};console.log(JSON.stringify(result,null,2));if(out)fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');assert.equal(byCell.size,10);assert(oldFailures>0);assert.equal(newFailures,0);assert.equal(unchangedRegular,regular);
