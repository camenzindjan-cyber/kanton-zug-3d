import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),base=path.resolve(process.argv[3]),audit=JSON.parse(fs.readFileSync(process.argv[4])),out=process.argv[5];
const {TerrainStore,loadOverviewCenters}=await import(pathToFileURL(root+'/v8-streaming.mjs')),{TerrainStore:OldStore}=await import(pathToFileURL(base+'/v8-streaming.mjs'));
const {terrainHeightSampler}=await import(pathToFileURL(root+'/near-camera.mjs')),{terrainHeightSampler:oldSample}=await import(pathToFileURL(base+'/near-camera.mjs'));
const {localCellIds,localTriangles,localHeight}=await import(pathToFileURL(root+'/v921c-local-terrain.mjs'));
const origin=[2683500,1225500,553.9292602539062],read=n=>{const b=fs.readFileSync(root+'/terrain/'+n);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)},centers=(await loadOverviewCenters('x',{fetchImpl:async()=>new Response(fs.readFileSync(root+'/terrain/overview-centers.bin'))})).centers;
assert.equal(centers.size,2501);const tiles=Array.from({length:100},(_,i)=>read(i+'.bin')),native=(x,y)=>tiles[Math.floor(y/250)*10+Math.floor(x/250)][y%250*250+x%250],coarse=read('coarse.bin');
let nativeValues=0;for(const id of localCellIds){const x=id%250*10,y=Math.floor(id/250)*10;for(let j=0;j<=10;j++)for(let i=0;i<=10;i++){assert.equal(localHeight(id,x+i,y+j),native(x+i,y+j));nativeValues++;}}
function validate(t,x0,y0,x1,y1){const edges=new Map();let area=0;for(const p of t){const [a,b,c]=p,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);assert(det<0);area-=det;for(let i=0;i<3;i++){const A=p[i].join(','),B=p[(i+1)%3].join(','),k=[A,B].sort().join('|'),r=edges.get(k)||[0,0];r[0]++;r[1]+=A<B?1:-1;edges.set(k,r);}}assert.equal(area,2*(x1-x0)*(y1-y0));let perimeter=0;for(const [k,v] of edges){if(v[0]===1){const [a,b]=k.split('|').map(s=>s.split(',').map(Number));assert((a[0]===b[0]&&(a[0]===x0||a[0]===x1))||(a[1]===b[1]&&(a[1]===y0||a[1]===y1)));perimeter+=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);}else assert.deepEqual(v,[2,0]);}assert.equal(perimeter,2*(x1-x0+y1-y0));}
for(let w=2;w<=10;w++)for(let h=2;h<=10;h++)validate(localTriangles(0,0,w,h),0,0,w,h);
const store=new TerrainStore(coarse,i=>tiles[i],36,centers),old=new OldStore(coarse,i=>tiles[i],36,centers);
const poses=[[1240,1240,8000]];for(const id of localCellIds){const x=id%250*10,y=Math.floor(id/250)*10;for(const d of [80,700,2000,8000])for(const [dx,dy] of [[5,5],[103,105],[-95,-97],[101,5]])poses.push([x+dx,y+dy,d]);}
const weights=[[1/3,1/3,1/3],[.5,.25,.25],[.25,.5,.25],[.25,.25,.5],[.5,.5,0],[.5,0,.5],[0,.5,.5],[1,0,0],[0,1,0],[0,0,1]];
let points=0,maxError=0,patches=0,sourceVertices=0,edgeSamples=0,maxBorderDelta=0,witnessChecks=0,witnessBad=[],newWitnessBad=[],oldWorst=0,newWorst=0,peakExtraTriangles=0,peakExtraVertices=0,peakTiles=0;const rows=[];
const witnesses=audit.rows.flatMap(r=>r.local.overviewOnlyWitnesses.map(w=>({fid:r.fid,...w})));
for(const [cx,cy,d] of poses){
 const m=await store.build(origin,cx,cy,d),b=await old.build(origin,cx,cy,d),sample=terrainHeightSampler(m,origin,centers),prior=oldSample(b,origin,centers),nx=m.xs.length;assert.deepEqual(m.xs,b.xs);assert.deepEqual(m.ys,b.ys);assert.equal(m.tiles,b.tiles);
 peakTiles=Math.max(peakTiles,m.tiles);peakExtraTriangles=Math.max(peakExtraTriangles,(m.indices.length-b.indices.length)/3);peakExtraVertices=Math.max(peakExtraVertices,(m.positions.length-b.positions.length)/3);
 const patchEdges=new Map(),ek=(a,b)=>Math.min(a,b)+":"+Math.max(a,b);
 for(const [id,p] of m.localPatches){patches++;const i=id%(nx-1),j=Math.floor(id/(nx-1)),x0=m.xs[i],x1=m.xs[i+1],y0=m.ys[j],y1=m.ys[j+1];const t=[];
  for(let k=p.start;k<p.start+p.count*3;k+=3){const ids=[m.indices[k],m.indices[k+1],m.indices[k+2]];for(let q=0;q<3;q++){const a=ids[q],b=ids[(q+1)%3],key=ek(a,b);if(!patchEdges.has(key))patchEdges.set(key,{a,b,count:0,balance:0});}const tri=ids.map(q=>Array.from(m.positions.subarray(q*3,q*3+3)));t.push(tri.map(v=>[(v[0]+2499)/2,(v[2]+2499)/2]));
   for(const v of tri){const X=(v[0]+2499)/2,Y=(v[2]+2499)/2;assert.equal(v[1],Math.fround(native(X,Y)-origin[2]));sourceVertices++;}
   for(const w of weights){const q=[0,1,2].map(l=>tri.reduce((s,v,k)=>s+w[k]*v[l],0)),v=sample(q[0],q[2]);assert(Number.isFinite(v));const e=Math.abs(v-q[1]);assert(e<.0002,JSON.stringify({q,v,e}));maxError=Math.max(maxError,e);points++;}
  }validate(t,x0,y0,x1,y1);
 }
 // Every edge of a patch must occur twice in the global indexed mesh, with
 // opposite orientations. No T-junctions, cracks, or duplicated edge vertices.
 for(let k=0;k<m.indices.length;k+=3)for(let j=0;j<3;j++){const a=m.indices[k+j],b=m.indices[k+(j+1)%3],p=patchEdges.get(ek(a,b));if(p){p.count++;p.balance+=a<b?1:-1;}}
 for(const p of patchEdges.values()){assert.equal(p.count,2,JSON.stringify(p));assert.equal(p.balance,0);const a=m.positions.subarray(p.a*3,p.a*3+3),b=m.positions.subarray(p.b*3,p.b*3+3);for(let l=0;l<=4;l++){const u=l/4,q=Array.from(a,(v,i)=>v+(b[i]-v)*u),got=sample(q[0],q[2]),e=Math.abs(got-q[1]);assert(e<.0002,JSON.stringify({q,got,e}));maxBorderDelta=Math.max(maxBorderDelta,e);edgeSamples++;}}
 for(const w of witnesses){const a=w.y-prior(w.x,w.z),b=w.y-sample(w.x,w.z);oldWorst=Math.max(oldWorst,a);newWorst=Math.max(newWorst,b);witnessChecks++;if(b>.25){witnessBad.push({cx,cy,d,fid:w.fid,b,a});if(a<=.25)newWitnessBad.push({cx,cy,d,fid:w.fid,b,a});}}
 rows.push({cx,cy,d,patches:m.localPatches.size,extraTriangles:(m.indices.length-b.indices.length)/3,extraVertices:(m.positions.length-b.positions.length)/3,tiles:m.tiles});
}
const result={nativeValues,templateShapes:81,poses:poses.length,patches,sourceVertices,points,maxErrorM:maxError,edgeSamples,maxBorderDeltaM:maxBorderDelta,witnessChecks,witnessBad,newWitnessBad,oldWorstM:oldWorst,newWorstM:newWorst,peakExtraTriangles,peakExtraVertices,peakTiles,rows};
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,rows:undefined}));assert.equal(newWitnessBad.length,0);assert.equal(witnessBad.length,0);
