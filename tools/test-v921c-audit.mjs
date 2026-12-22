// Read-only triangle/terrain contact audit. Coordinates are the actual float32 render coordinates.
// Every building triangle is clipped in 3D against each intersecting terrain triangle's XZ prism.
// The height difference is affine on each clipped convex polygon; extrema occur at its vertices.
import {localPlan} from './v921c-local-template.mjs';
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const [rootArg,outArg]=process.argv.slice(2);const root=path.resolve(rootArg),out=path.resolve(outArg);
const read=n=>fs.readFileSync(path.join(root,n)),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),index=JSON.parse(read('render/render-index.json')),manifest=JSON.parse(read('terrain/manifest.json')),raw=read('render/positions.bin');
const runtime=process.env.V921B_RUNTIME==='1';const current=process.env.V921C_RUNTIME==='1';const refined=current||process.env.V921C_PATCH==='1';
const known=JSON.parse(fs.readFileSync(new URL(current?'./v921c-manifest.json':runtime?'./v921b-manifest.json':'./v921a-manifest.json',import.meta.url)));
for(const [n,h] of Object.entries(known))assert.equal(sha(read(n)),h,n);
assert.equal(sha(raw),index.positionsSha256);assert.equal(index.crs,'EPSG:2056');assert.equal(Object.keys(index.buildings).length,3459);
const [E,N,H]=index.origin, x0=2681001-E,z0=N-1227999,hi=2499,side=2500;
const f32=b=>new Float32Array(b.buffer,b.byteOffset,b.byteLength/4),grid=new Float32Array(side*side);
for(let id=0;id<100;id++){const b=read('terrain/'+id+'.bin');assert.equal(sha(b),manifest.tiles[id+'.bin'].sha256);const a=f32(b);assert(a.every(Number.isFinite));for(let row=0;row<250;row++)grid.set(a.subarray(row*250,row*250+250),(Math.floor(id/10)*250+row)*side+(id%10)*250);}
const coarse=read('terrain/coarse.bin');assert.equal(sha(coarse),manifest.coarse.sha256);
const c=f32(coarse),idx=i=>i===250?2499:i*10;
for(let j=0;j<=250;j++)for(let i=0;i<=250;i++)assert.equal(c[j*251+i],grid[idx(j)*side+idx(i)],'coarse node mismatch');
const centers=new Map(),b=read('terrain/overview-centers.bin');for(let k=0;k<b.length;k+=8){const id=b.readUInt32LE(k),h=b.readFloatLE(k+4),i=id%250,j=Math.floor(id/250);assert.equal(h,grid[Math.floor((idx(j)+idx(j+1))/2)*side+Math.floor((idx(i)+idx(i+1))/2)]);centers.set(id,h);}assert.equal(centers.size,(current||runtime)?2501:2500);
// Offline-only experiment: add exact existing center samples to two unrefined cells.
// Do not change the runtime package or call this a fix.
const trial=process.env.V921B_TRIAL||'';
if(trial)for(const id of trial==='single'?[42788]:[42788,24933]){assert(!centers.has(id));const i=id%250,j=Math.floor(id/250);centers.set(id,grid[Math.floor((idx(j)+idx(j+1))/2)*side+Math.floor((idx(i)+idx(i+1))/2)]);}

const point=(i,j)=>[x0+2*i,Math.fround(grid[j*side+i]-H),z0+2*j];
const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
const clip=(poly,a,b,sign)=>{
 if(!poly.length)return poly;const v=[];let p=poly.at(-1),d=sign*cross(a,b,p);
 for(const q of poly){const e=sign*cross(a,b,q);if((d>=0)!==(e>=0)){const t=d/(d-e);v.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])]);}if(e>=0)v.push(q);p=q;d=e;}return v;
};
function prism(poly,a,b,c,r){
 const det=cross(a,b,c);assert(det!==0);const sign=Math.sign(det);
 poly=clip(poly,a,b,sign);poly=clip(poly,b,c,sign);poly=clip(poly,c,a,sign);if(!poly.length)return;
 let lo=Infinity,hi=-Infinity;
 for(const p of poly){const u=cross(a,p,c)/det,v=cross(a,b,p)/det,g=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]),d=p[1]-g;
   if(d<r.min){r.min=d;r.minPoint=[...p,g];}if(d>r.max){r.max=d;r.maxPoint=[...p,g];}lo=Math.min(lo,d);hi=Math.max(hi,d);r.points++;}
 r.patches++;if(lo<=0&&hi>=0)r.crossings++;if(lo<-.0002&&hi>.0002)r.strictCrossings++;
}
const blank=()=>({min:Infinity,max:-Infinity,points:0,patches:0,crossings:0,strictCrossings:0,minPoint:null,maxPoint:null});
function fixtures(){
 const a=[0,0,0],b=[0,2,2],c=[2,4,0]; // terrain plane y=2*x+z
 const probes=[
  {p:[[.2,2,.2],[.5,4,.5],[.2,2,.5]],min:1.1,max:2.5},
  {p:[[.25,-1,.25],[.25,3,.25],[.25,3,.75]],min:-1.75,max:2.25},
  {p:[[-1,1,0],[3,1,0],[1,1,3]],min:-3,max:1},
  {p:[[.25,.75,.25],[.5,1.5,.5],[.2,.6,.2]],min:0,max:0},
  {p:[[3,1,3],[4,1,3],[3,1,4]],min:Infinity,max:-Infinity},
  {p:[[.25,-2,.25],[.5,-2,.5],[.25,-2,.5]],min:-3.5,max:-2.75},
 ];
 for(const {p,min,max} of probes){const r=blank();prism(p,a,b,c,r);assert(r.min===min||Math.abs(r.min-min)<1e-10,JSON.stringify(r));assert(r.max===max||Math.abs(r.max-max)<1e-10,JSON.stringify(r));}
}
fixtures();
function cell(p,a,b,c,d,mid,r){if(mid){prism(p,a,b,mid,r);prism(p,b,d,mid,r);prism(p,d,c,mid,r);prism(p,c,a,mid,r);}else{prism(p,a,b,c,r);prism(p,c,b,d,r);}}
function scan(p,s,r){
 const xs=p.map(v=>v[0]),zs=p.map(v=>v[2]),mnx=Math.min(...xs),mxx=Math.max(...xs),mnz=Math.min(...zs),mxz=Math.max(...zs);
 const n=s===1?2499:250,step=2*s,ii=i=>s===1?i:idx(i), clamp=i=>Math.min(n-1,Math.max(0,i));
 if(mxx<x0||mnx>x0+2*hi||mxz<z0||mnz>z0+2*hi)return;
 for(let j=clamp(Math.floor((mnz-z0)/step));j<=clamp(Math.floor((mxz-z0)/step));j++)for(let i=clamp(Math.floor((mnx-x0)/step));i<=clamp(Math.floor((mxx-x0)/step));i++){
   const x=ii(i),y=ii(j),xx=ii(i+1),yy=ii(j+1),a=point(x,y),b=point(x,yy),c=point(xx,y),d=point(xx,yy),mid=s===10&&centers.has(j*250+i)?point(Math.floor((x+xx)/2),Math.floor((y+yy)/2)):null;
   const plan=refined&&s===10?localPlan(x,y,xx,yy,!!mid):null;if(plan){for(const t of plan)prism(p,...t.map(v=>point(...v)),r);}else cell(p,a,b,c,d,mid,r);
 }
}

// Sample the lower envelope at a 1m grid within each projected building and evaluate
// both terrains at identical locations. This is a screen for local overhangs, not
// a support/foundation diagnosis. At narrow features use a triangle centroid fallback.
function heightAt(x,z,s){
 const n=s===1?2499:250,ii=i=>s===1?i:idx(i),i=Math.max(0,Math.min(n-1,Math.floor((x-x0)/(2*s)))),j=Math.max(0,Math.min(n-1,Math.floor((z-z0)/(2*s))));
 const a=point(ii(i),ii(j)),b=point(ii(i),ii(j+1)),c=point(ii(i+1),ii(j)),d=point(ii(i+1),ii(j+1)),m=s===10&&centers.has(j*250+i)?point(Math.floor((ii(i)+ii(i+1))/2),Math.floor((ii(j)+ii(j+1))/2)):null;
 const plan=refined&&s===10?localPlan(ii(i),ii(j),ii(i+1),ii(j+1),!!m):null;for(const [A,B,C] of plan?plan.map(t=>t.map(v=>point(...v))):m?[[a,b,m],[b,d,m],[d,c,m],[c,a,m]]:[[a,b,c],[c,b,d]]){
  const q=[x,0,z],det=cross(A,B,C),u=cross(A,q,C)/det,v=cross(A,B,q)/det;
  if(u>=-1e-10&&v>=-1e-10&&u+v<=1+1e-10)return A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]);
 }throw Error('No terrain triangle for point '+x+','+z);
}
function lowerScreen(faces){
 const map=new Map(),projected=[];
 for(const [a,b,c] of faces){
  const det=cross(a,b,c);if(Math.abs(det)<1e-10)continue;
  projected.push([a,b,c,det]);
  for(let z=Math.ceil(Math.min(a[2],b[2],c[2]));z<=Math.floor(Math.max(a[2],b[2],c[2]));z++)for(let x=Math.ceil(Math.min(a[0],b[0],c[0]));x<=Math.floor(Math.max(a[0],b[0],c[0]));x++){
   const q=[x,0,z],u=cross(a,q,c)/det,v=cross(a,b,q)/det;if(u<0||v<0||u+v>1)continue;
   const y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]),key=x+','+z,prev=map.get(key);if(!prev||y<prev[1])map.set(key,[x,y,z]);
  }
 }
 let fallback=false;if(!map.size&&projected.length){fallback=true;const [a,b,c]=projected[0],x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3,q=[x,0,z];let y=Infinity;
 for(const [A,B,C,det] of projected){const u=cross(A,q,C)/det,v=cross(A,B,q)/det;if(u>=-1e-12&&v>=-1e-12&&u+v<=1+1e-12)y=Math.min(y,A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]));}assert(Number.isFinite(y));map.set('centroid',[x,y,z]);}
 const r={samples:0,nativeAbove:0,overviewAbove:0,overviewOnlyAbove:0,nativeOnlyAbove:0,maxNativeGap:null,maxOverviewGap:null,overviewOnlyWitnesses:[],fallback};
 for(const [x,y,z] of map.values()){if(x<x0||x>x0+2*hi||z<z0||z>z0+2*hi)continue;const a=y-heightAt(x,z,1),b=y-heightAt(x,z,10);r.samples++;if(a>.25)r.nativeAbove++;if(b>.25)r.overviewAbove++;if(b>.25&&a<=.25){r.overviewOnlyAbove++;const i=Math.min(249,Math.max(0,Math.floor((x-x0)/20))),j=Math.min(249,Math.max(0,Math.floor((z-z0)/20)));r.overviewOnlyWitnesses.push({x,y,z,nativeGap:round(a),overviewGap:round(b),cell:j*250+i,alreadyFan:centers.has(j*250+i)});}if(a>.25&&b<=.25)r.nativeOnlyAbove++;if(r.maxNativeGap===null||a>r.maxNativeGap)r.maxNativeGap=a;if(r.maxOverviewGap===null||b>r.maxOverviewGap)r.maxOverviewGap=b;}
 r.maxNativeGap=round(r.maxNativeGap);r.maxOverviewGap=round(r.maxOverviewGap);return r;
}

const tolerance=.25, classify=(r,inside)=>!inside?'PARTIAL_OR_OUTSIDE':!r.points?'NO_COVERAGE':r.min>tolerance?'ABOVE_25CM':r.max<-tolerance?'BELOW_25CM':r.min>.0002?'ABOVE_WITHIN_25CM':r.max<-.0002?'BELOW_WITHIN_25CM':r.strictCrossings?'SURFACE_CROSSING':Math.min(Math.abs(r.min),Math.abs(r.max))<=tolerance?'NEAR_OR_TOUCH':'MIXED_WITHOUT_CROSSING';
const round=v=>Number.isFinite(v)?Math.round(v*1e6)/1e6:null,rows=[];let offset=0,triangles=0;
const data=f32(raw);
for(const [fid,rec] of Object.entries(index.buildings).sort((a,b)=>a[1].byteOffset-b[1].byteOffset)){
 assert.equal(rec.byteOffset,offset);assert.equal(rec.byteLength,rec.triangleCount*36);offset+=rec.byteLength;let inside=true;
 const native=blank(),overview=blank(),faces=[];
 for(let k=rec.byteOffset/4;k<offset/4;k+=9){
  const p=[0,3,6].map(i=>Array.from(data.subarray(k+i,k+i+3)));assert(p.every(v=>v.every(Number.isFinite)));inside&&=p.every(v=>v[0]>=x0&&v[0]<=x0+2*hi&&v[2]>=z0&&v[2]<=z0+2*hi);triangles++;
  faces.push(p);scan(p,1,native);scan(p,10,overview);
 }
 const compact=r=>({...r,min:round(r.min),max:round(r.max),minPoint:r.minPoint?.map(round)??null,maxPoint:r.maxPoint?.map(round)??null,classification:classify(r,inside)});
 rows.push({fid,triangles:rec.triangleCount,inside,native:compact(native),overview:compact(overview),local:lowerScreen(faces)});
}
assert.equal(offset,raw.length);assert.equal(triangles,271570);
const summary={version:'V9.21-C',refined,offlineTrial:trial,scope:'Original float32 triangles vs complete native 2m terrain and static overview 20m terrain with verified native fans; not interior or independent survey verification. Threshold 0.25m is a screening rule, not source accuracy.',crs:index.crs,sourceArchiveSha256:index.sourceSha256,terrainSourceSha256:manifest.sourceSha256,buildings:rows.length,triangles,coarseSamplesVerified:c.length,centersVerified:centers.size,fixtures:6,thresholdM:tolerance,profiles:{}};
for(const mode of ['native','overview']){const counts={},coverage={points:0,patches:0,strictCrossings:0};for(const row of rows){const r=row[mode];counts[r.classification]=(counts[r.classification]||0)+1;for(const k of Object.keys(coverage))coverage[k]+=r[k];}summary.profiles[mode]={counts,...coverage};}
summary.lowerEnvelope={samples:rows.reduce((a,r)=>a+r.local.samples,0),buildingsSampled:rows.filter(r=>r.local.samples>0).length,fallbackBuildings:rows.filter(r=>r.local.fallback).length,nativeAboveSamples:rows.reduce((a,r)=>a+r.local.nativeAbove,0),overviewAboveSamples:rows.reduce((a,r)=>a+r.local.overviewAbove,0),overviewOnlyAboveSamples:rows.reduce((a,r)=>a+r.local.overviewOnlyAbove,0),nativeOnlyAboveSamples:rows.reduce((a,r)=>a+r.local.nativeOnlyAbove,0),nativeAboveBuildings:rows.filter(r=>r.local.nativeAbove>0).length,overviewOnlyAboveBuildings:rows.filter(r=>r.local.overviewOnlyAbove>0).length};
summary.classificationChanges=rows.filter(r=>r.native.classification!==r.overview.classification).length;
summary.exceptional=rows.filter(r=>r.native.classification!=='SURFACE_CROSSING'||r.overview.classification!=='SURFACE_CROSSING').map(r=>({fid:r.fid,native:r.native,overview:r.overview}));
summary.nativeAboveAndOverviewAbove=rows.filter(r=>r.native.classification==='ABOVE_25CM'&&r.overview.classification==='ABOVE_25CM').length;
summary.overviewOnlyAbove=rows.filter(r=>r.overview.classification==='ABOVE_25CM'&&r.native.classification!=='ABOVE_25CM').length;
summary.nativeAbove=rows.filter(r=>r.native.classification==='ABOVE_25CM').sort((a,b)=>b.native.min-a.native.min).map(r=>({fid:r.fid,min:r.native.min,overviewMin:r.overview.min}));
summary.nativeBelow=rows.filter(r=>r.native.classification==='BELOW_25CM').map(r=>({fid:r.fid,max:r.native.max}));
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'contact-audit.json'),JSON.stringify({summary,rows})+'\n');
const keys=['fid','triangles','inside','nativeClassification','nativeMinM','nativeMaxM','nativeStrictCrossings','overviewClassification','overviewMinM','overviewMaxM','overviewStrictCrossings','localSamples','nativeAboveSamples','overviewAboveSamples','overviewOnlyAboveSamples','maxNativeGapM','maxOverviewGapM'];
const lines=rows.map(r=>[r.fid,r.triangles,r.inside,r.native.classification,r.native.min,r.native.max,r.native.strictCrossings,r.overview.classification,r.overview.min,r.overview.max,r.overview.strictCrossings,r.local.samples,r.local.nativeAbove,r.local.overviewAbove,r.local.overviewOnlyAbove,r.local.maxNativeGap,r.local.maxOverviewGap].join(','));
fs.writeFileSync(path.join(out,'contact-audit.csv'),keys.join(',')+'\n'+lines.join('\n')+'\n');
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));

if(process.argv[4]){
 const source=JSON.parse(fs.readFileSync(process.argv[4]));assert.equal(source.allSourceWkbHashesVerified,3459);assert.equal(source.sourceArchiveSha256,index.sourceSha256);
 const result=[];
 for(const r of source.exceptionalFids){const native=blank(),overview=blank();for(const p of r.sourceTrianglesLocalDouble){scan(p,1,native);scan(p,10,overview);}
  const existing=rows.find(x=>x.fid===r.fid);for(const [name,test] of [['native',native],['overview',overview]]){assert.equal(classify(test,true),existing[name].classification);assert(Math.abs(test.min-existing[name].min)<.001);assert(Math.abs(test.max-existing[name].max)<.001);}
  result.push({fid:r.fid,sourceNativeMinM:round(native.min),sourceNativeMaxM:round(native.max),sourceOverviewMinM:round(overview.min),sourceOverviewMaxM:round(overview.max),matchesRenderClassification:true});
 }
 fs.writeFileSync(path.join(out,'source-placement.json'),JSON.stringify(result,null,2)+'\n');
}
