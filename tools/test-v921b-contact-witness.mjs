// Compare independent clipping witnesses with actual runtime TerrainStore and camera height sampler.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),report=JSON.parse(fs.readFileSync(process.argv[3])),out=process.argv[4],index=JSON.parse(fs.readFileSync(root+'/render/render-index.json')),origin=index.origin;
const {TerrainStore,loadOverviewCenters}=await import(pathToFileURL(root+'/v8-streaming.mjs'));
const {terrainHeightSampler}=await import(pathToFileURL(root+'/near-camera.mjs'));
const read=n=>{const b=fs.readFileSync(root+'/terrain/'+n);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)};
const overview=await loadOverviewCenters('centers',{fetchImpl:async()=>new Response(fs.readFileSync(root+'/terrain/overview-centers.bin'))});assert.equal(overview.centers.size,report.summary.centersVerified);
const store=new TerrainStore(read('coarse.bin'),i=>read(i+'.bin'),36,overview.centers);
const witnessRows=report.rows,overviewMesh=await store.build(origin,1240,1240,8000),far=terrainHeightSampler(overviewMesh,origin,overview.centers);
let farCount=0,nativeCount=0,maxError=0;const nearRows=[];
function verify(fn,p){const got=fn(p[0],p[2]);assert(Number.isFinite(got));const e=Math.abs(got-p[3]);maxError=Math.max(e,maxError);assert(e<.0002,JSON.stringify({got,p,e}));}
for(const r of witnessRows){for(const p of [r.overview.minPoint,r.overview.maxPoint]){verify(far,p);farCount++;}}
for(const r of witnessRows.filter((r,i)=>i%83===0||r.native.classification!=='SURFACE_CROSSING')){
 const p=r.native.minPoint,cx=(p[0]+origin[0]-2681001)/2,cy=(p[2]-origin[1]+1227999)/2,m=await store.build(origin,cx,cy,80),fn=terrainHeightSampler(m,origin,overview.centers);
 for(const p of [r.native.minPoint,r.native.maxPoint]){const rx=(p[0]+origin[0]-2681001)/2,ry=(p[2]-origin[1]+1227999)/2;
  // Both axes must actually be at native spacing around the witness.
  const x=m.xs.findIndex(x=>x>rx),y=m.ys.findIndex(y=>y>ry);
  if(x<=0||y<=0||m.xs[x]-m.xs[x-1]!==1||m.ys[y]-m.ys[y-1]!==1){const m2=await store.build(origin,rx,ry,80);verify(terrainHeightSampler(m2,origin,overview.centers),p);}else verify(fn,p);
  nativeCount++;
 }nearRows.push(r.fid);
}
assert.equal(farCount,6918);assert(nativeCount>=84);
const result={overviewWitnesses:farCount,nativeWitnesses:nativeCount,nearFids:nearRows,maxErrorM:maxError,toleranceM:.0002};fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
