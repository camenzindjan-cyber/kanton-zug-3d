// Diagnostic-only. Complete 1m raster of projected building columns, with
// edge/vertical triangle intersections included (previous scan skipped them).
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const [rootArg,priorArg,sourceArg,outArg]=process.argv.slice(2),root=path.resolve(rootArg),out=path.resolve(outArg);
const read=n=>fs.readFileSync(path.join(root,n)),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),idx=JSON.parse(read('render/render-index.json')),raw=read('render/positions.bin'),prior=JSON.parse(fs.readFileSync(priorArg)),source=JSON.parse(fs.readFileSync(sourceArg)),expected=JSON.parse(fs.readFileSync(new URL('./v921c-manifest.json',import.meta.url)));
for(const [n,h] of Object.entries(expected))assert.equal(sha(read(n)),h,n);assert.equal(Object.keys(expected).length,122);
assert.equal(sha(raw),idx.positionsSha256);assert.equal(source.sourceArchiveSha256,idx.sourceSha256);const priorMap=new Map(prior.rows.map(r=>[r.fid,r])),sources=new Map(source.candidates.map(r=>[r.fid,r]));assert.equal(sources.size,43);
const [E,N,H]=idx.origin,x0=2681001-E,z0=N-1227999,side=2500,grid=new Float32Array(side*side),f32=b=>new Float32Array(b.buffer,b.byteOffset,b.byteLength/4),manifest=JSON.parse(read('terrain/manifest.json'));
for(let id=0;id<100;id++){const b=read('terrain/'+id+'.bin');assert.equal(sha(b),manifest.tiles[id+'.bin'].sha256);const a=f32(b);for(let j=0;j<250;j++)grid.set(a.subarray(j*250,j*250+250),(Math.floor(id/10)*250+j)*side+id%10*250);}
function ground(x,z){const rx=(x-x0)/2,rz=(z-z0)/2,i=Math.max(0,Math.min(2498,Math.floor(rx))),j=Math.max(0,Math.min(2498,Math.floor(rz))),u=rx-i,v=rz-j,at=(i,j)=>Math.fround(grid[j*side+i]-H),a=at(i,j),b=at(i,j+1),c=at(i+1,j),d=at(i+1,j+1);return u+v<=1?a*(1-u-v)+b*v+c*u:b*(1-u)+c*(1-v)+d*(u+v-1);}
const cross=(a,b,x,z)=>(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
const point=(i,j)=>[x0+2*i,Math.fround(grid[j*side+i]-H),z0+2*j];
const crossPrism=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
const clip=(poly,a,b,sign)=>{
 if(!poly.length)return poly;const v=[];let p=poly.at(-1),d=sign*crossPrism(a,b,p);
 for(const q of poly){const e=sign*crossPrism(a,b,q);if((d>=0)!==(e>=0)){const t=d/(d-e);v.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])]);}if(e>=0)v.push(q);p=q;d=e;}return v;
};
function prism(poly,a,b,c,r){
 const det=crossPrism(a,b,c);assert(det!==0);const sign=Math.sign(det);
 poly=clip(poly,a,b,sign);poly=clip(poly,b,c,sign);poly=clip(poly,c,a,sign);if(!poly.length)return;
 let lo=Infinity,hi=-Infinity;
 for(const p of poly){const u=crossPrism(a,p,c)/det,v=crossPrism(a,b,p)/det,g=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]),d=p[1]-g;
   if(d<r.min){r.min=d;r.minPoint=[...p,g];}if(d>r.max){r.max=d;r.maxPoint=[...p,g];}lo=Math.min(lo,d);hi=Math.max(hi,d);r.points++;}
 r.patches++;if(lo<=0&&hi>=0)r.crossings++;if(lo<-.0002&&hi>.0002)r.strictCrossings++;
}
const blank=()=>({min:Infinity,max:-Infinity,points:0,patches:0,crossings:0,strictCrossings:0,minPoint:null,maxPoint:null});

function exactNative(faces){
 const r=blank();
 for(const {t:p,loX,hiX,loZ,hiZ} of faces){
  if(hiX<x0||loX>x0+4998||hiZ<z0||loZ>z0+4998) continue;
  const cell=(x,o)=>Math.max(0,Math.min(2498,Math.floor((x-o)/2)));
  for(let j=cell(loZ,z0);j<=cell(hiZ,z0);j++)for(let i=cell(loX,x0);i<=cell(hiX,x0);i++){
   const a=point(i,j),b=point(i,j+1),c=point(i+1,j),d=point(i+1,j+1);
   prism(p,a,b,c,r);prism(p,c,b,d,r);
  }
 }
 return r;
}

const prep=t=>{const [a,b,c]=t;return {t,det:cross(a,b,c[0],c[2]),loX:Math.min(...t.map(p=>p[0])),hiX:Math.max(...t.map(p=>p[0])),loZ:Math.min(...t.map(p=>p[2])),hiZ:Math.max(...t.map(p=>p[2]))};};
const EPS=1e-8, BCEPS=1e-10;
function columnHeight(f,x,z,legacy=false){
 const {t,det}=f,[a,b,c]=t;if(x<f.loX-EPS||x>f.hiX+EPS||z<f.loZ-EPS||z>f.hiZ+EPS)return Infinity;
 if(Math.abs(det)>=1e-10){
  const u=-cross(a,c,x,z)/det,v=cross(a,b,x,z)/det,eps=legacy?0:BCEPS;
  return u>=-eps&&v>=-eps&&u+v<=1+eps?a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]):Infinity;
 }
 if(legacy)return Infinity;
 // Vertical projected line/point: the column intersects edges at extrema.
 let y=Infinity;for(let k=0;k<3;k++){
  const p=t[k],q=t[(k+1)%3],dx=q[0]-p[0],dz=q[2]-p[2],d=dx*dx+dz*dz;
  if(d<EPS*EPS){if(Math.hypot(x-p[0],z-p[2])<=EPS)y=Math.min(y,p[1],q[1]);continue;}
  const u=((x-p[0])*dx+(z-p[2])*dz)/d;if(u<-EPS/Math.sqrt(d)||u>1+EPS/Math.sqrt(d))continue;
  if(Math.abs(dx*(z-p[2])-dz*(x-p[0]))<=EPS*Math.sqrt(d))y=Math.min(y,p[1]+Math.max(0,Math.min(1,u))*(q[1]-p[1]));
 }return y;
}
function lowest(faces,x,z,legacy=false){let h=Infinity;for(const f of faces)h=Math.min(h,columnHeight(f,x,z,legacy));return h;}
function fixtures(){
 let f=prep([[0,0,0],[0,4,0],[0,4,2]]);assert.equal(columnHeight(f,0,1),2);assert.equal(columnHeight(f,0,1,true),Infinity);assert.equal(columnHeight(f,.01,1),Infinity);
 f=prep([[1,3,1],[1,-2,1],[1,5,1]]);assert.equal(columnHeight(f,1,1),-2);
 f=prep([[0,0,0],[0,4,2],[2,8,0]]);assert.equal(columnHeight(f,1,1),6);assert.equal(columnHeight(f,2,2),Infinity);
 const roof=prep([[0,8,0],[0,8,2],[2,8,0]]),wall=prep([[0,-2,0],[0,8,0],[0,-2,2]]);assert.equal(lowest([roof,wall],0,1),-2);assert.equal(lowest([roof,wall],0,1,true),8);
 const free=prep([[0,3,0],[0,3,2],[2,3,0]]);assert.equal(lowest([free],.25,.25),3);
}
fixtures();
function scan(faces){
 const old=new Map(),updated=new Map(),key=(x,z)=>x+','+z;
 for(const f of faces){for(let z=Math.ceil(f.loZ);z<=Math.floor(f.hiZ);z++)for(let x=Math.ceil(f.loX);x<=Math.floor(f.hiX);x++){
  if(x<x0||x>x0+4998||z<z0||z>z0+4998)continue;
  const a=columnHeight(f,x,z,true),b=columnHeight(f,x,z),k=key(x,z);
  if(Number.isFinite(a))old.set(k,Math.min(old.get(k)??Infinity,a));
  if(Number.isFinite(b))updated.set(k,Math.min(updated.get(k)??Infinity,b));
 }}
 const points=[];let legacyAbove=0,correctedAbove=0,addedColumns=0,removed=0,lowered=0,verticalOnly=0,maxLegacy=-Infinity,maxCorrected=-Infinity;
 for(const [k,h] of old){const [x,z]=k.split(',').map(Number),g=ground(x,z),a=h-g,b=(updated.get(k)??Infinity)-g;assert(Number.isFinite(b)&&b<=a+1e-7);maxLegacy=Math.max(maxLegacy,a);if(a>.25){legacyAbove++;if(b<=.25){removed++;if(lowest(faces.filter(f=>Math.abs(f.det)>=1e-10),x,z)>.25+g)verticalOnly++;}points.push({x,z,terrainY:g,legacyGap:a,correctedGap:b,legacyColumnY:h,correctedColumnY:b+g});}if(b<a-1e-7)lowered++;}
 for(const [k,h] of updated){const [x,z]=k.split(',').map(Number),g=ground(x,z),b=h-g;maxCorrected=Math.max(maxCorrected,b);if(b>.25)correctedAbove++;if(!old.has(k)){addedColumns++;if(b>.25)points.push({x,z,terrainY:g,legacyGap:null,correctedGap:b,legacyColumnY:null,correctedColumnY:h});}}
 return {legacySamples:old.size,correctedSamples:updated.size,legacyAbove,correctedAbove,addedColumns,removed,lowered,verticalOnly,maxLegacy,maxCorrected,points};
}
function shell(faces){
 const edges=new Map(),adj=faces.map(()=>[]);let minY=Infinity,maxY=-Infinity;const pkey=p=>p.map(x=>Object.is(x,-0)?0:x).join(',');
 for(let i=0;i<faces.length;i++){const t=faces[i].t;for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],A=pkey(a),B=pkey(b),k=[A,B].sort().join('|'),e=edges.get(k)||[];e.push([i,A<B?1:-1]);edges.set(k,e);minY=Math.min(minY,a[1]);maxY=Math.max(maxY,a[1]);}}
 let boundary=0,nonmanifold=0,winding=0;for(const e of edges.values()){if(e.length===1)boundary++;if(e.length>2)nonmanifold++;if(e.length===2&&e[0][1]===e[1][1])winding++;for(let j=1;j<e.length;j++){adj[e[0][0]].push(e[j][0]);adj[e[j][0]].push(e[0][0]);}}
 let components=0,seen=new Set();for(let i=0;i<faces.length;i++)if(!seen.has(i)){components++;const todo=[i];while(todo.length){const p=todo.pop();if(seen.has(p))continue;seen.add(p);todo.push(...adj[p]);}}
 return {boundary,nonmanifold,winding,components,minY,maxY};
}
const round=x=>Number.isFinite(x)?Math.round(x*1e6)/1e6:null,data=f32(raw),rows=[],selected=[];
let totalLegacy=0,totalCorrected=0,legacySamples=0,correctedSamples=0,removed=0,verticalOnly=0,added=0,lowered=0,newCandidates=[];
for(const [fid,rec] of Object.entries(idx.buildings)){
 const faces=[];for(let i=rec.byteOffset/4;i<(rec.byteOffset+rec.byteLength)/4;i+=9)faces.push(prep([0,3,6].map(j=>Array.from(data.subarray(i+j,i+j+3)))));
 const r=scan(faces),p=priorMap.get(fid);assert.equal(r.legacySamples,p.local.samples,fid);assert.equal(r.legacyAbove,p.local.nativeAbove,fid);
 totalLegacy+=r.legacyAbove;totalCorrected+=r.correctedAbove;legacySamples+=r.legacySamples;correctedSamples+=r.correctedSamples;removed+=r.removed;verticalOnly+=r.verticalOnly;added+=r.addedColumns;lowered+=r.lowered;
 rows.push({fid,legacySamples:r.legacySamples,correctedSamples:r.correctedSamples,legacyAbove:r.legacyAbove,correctedAbove:r.correctedAbove,removed:r.removed,verticalOnly:r.verticalOnly,addedColumns:r.addedColumns,lowered:r.lowered,maxLegacy:round(r.maxLegacy),maxCorrected:round(r.maxCorrected)});
 if(!r.legacyAbove&&r.correctedAbove)newCandidates.push(fid);
 if(!sources.has(fid))continue;
 const src=sources.get(fid);assert.equal(src.sourceWkbSha256,rec.sourceWkbSha256);assert(src.sourceRenderUnorientedTriangleMultisetIdentical);const sf=src.sourceTrianglesLocalDouble.map(prep),topology=shell(sf);
 const nativeSource=exactNative(sf);assert(nativeSource.points>0);assert(Math.abs(nativeSource.min-p.native.min)<.002,fid);assert(Math.abs(nativeSource.max-p.native.max)<.002,fid);
 const witnesses=[];let stable=0,exactPositive=0,sourceMissing=0,sourceNotPositive=0,sourceMeshLowered=0,maxStableGap=0;
 for(const w of r.points){
  const {x,z,terrainY:g}=w,sy=lowest(sf,x,z),gap=sy-g;let neighbors=0,positive=0,nearMin=Infinity,nearMax=-Infinity;
  for(const dx of [-.1,0,.1])for(const dz of [-.1,0,.1]){const X=x+dx,Z=z+dz,Y=lowest(sf,X,Z);if(!Number.isFinite(Y))continue;const a=Y-ground(X,Z);neighbors++;if(a>.25)positive++;nearMin=Math.min(nearMin,a);nearMax=Math.max(nearMax,a);}
  if(w.correctedGap>.25){if(!Number.isFinite(sy))sourceMissing++;else if(gap<=.25)sourceNotPositive++;else {exactPositive++;if(neighbors===9&&positive===9){stable++;maxStableGap=Math.max(maxStableGap,gap);}}}
  else if(w.legacyGap!==null&&w.legacyGap>.25)sourceMeshLowered++;
  witnesses.push({x,z,terrainY:round(g),legacyGap:round(w.legacyGap),correctedGap:round(w.correctedGap),sourceGap:round(gap),neighbors,positiveNeighbors:positive,nearMin:round(nearMin),nearMax:round(nearMax)});
 }
 let classification=nativeSource.max<-.0002?'SOURCE_FULLY_BELOW':nativeSource.min>.0002?'SOURCE_FULLY_ABOVE':stable>0?'SOURCE_PERSISTENT_LOCAL_GAP':exactPositive>0?'SOURCE_EDGE_OR_NARROW_GAP':r.correctedAbove===0?'LEGACY_SCREEN_FALSE_POSITIVE':'SOURCE_RENDER_COLUMN_DISCREPANCY';
 selected.push({fid,classification,topology,sourceWkbSha256:src.sourceWkbSha256,sourceTriangles:sf.length,legacyAbove:r.legacyAbove,correctedAbove:r.correctedAbove,removed:r.removed,verticalOnly:r.verticalOnly,exactPositive,stable,sourceMissing,sourceNotPositive,sourceMeshLowered,maxStableGap:round(maxStableGap),nativeMin:p.native.min,nativeMax:p.native.max,sourceNativeMin:round(nativeSource.min),sourceNativeMax:round(nativeSource.max),sourceStrictCrossings:nativeSource.strictCrossings,witnesses});
}
assert.equal(totalLegacy,1290);assert.equal(legacySamples,964160);assert.equal(rows.length,3459);
const counts={};for(const r of selected)counts[r.classification]=(counts[r.classification]||0)+1;
const summary={version:'V9.22-A',scope:'Diagnostic-only 1m column screening on all original rendered triangle faces, with projected line/point extrema and edge tolerance; selected 43 source WKB meshes independently compared at original candidates and a 3x3 0.1m neighborhood. Not an engineering/foundation or survey-intent certification.',buildings:rows.length,legacySamples,correctedSamples,legacyAbove:totalLegacy,correctedAbove:totalCorrected,legacyCandidateBuildings:rows.filter(r=>r.legacyAbove).length,correctedCandidateBuildings:rows.filter(r=>r.correctedAbove).length,removed,verticalOnly,addedColumns:added,lowered,newCandidates,selected:43,classifications:counts,sourceWkbHashesVerified:source.allSourceWkbHashesVerified,sourceConnectedClosedEdgeShells:selected.filter(r=>r.topology.components===1&&!r.topology.boundary&&!r.topology.nonmanifold&&!r.topology.winding).length,sourceTerrainCrossingBuildings:selected.filter(r=>r.sourceStrictCrossings>0).length,maxSourceRenderExtremumDifference:round(Math.max(...selected.flatMap(r=>[Math.abs(r.sourceNativeMin-r.nativeMin),Math.abs(r.sourceNativeMax-r.nativeMax)]))),sourceStableWitnesses:selected.reduce((a,r)=>a+r.stable,0),sourcePositiveWitnesses:selected.reduce((a,r)=>a+r.exactPositive,0),sourceMissing:selected.reduce((a,r)=>a+r.sourceMissing,0),sourceNotPositive:selected.reduce((a,r)=>a+r.sourceNotPositive,0)};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');fs.writeFileSync(path.join(out,'underside-audit.json'),JSON.stringify({summary,rows,selected})+'\n');
const cols=['fid','classification','legacyAbove','correctedAbove','removed','verticalOnly','exactPositive','stable','sourceMissing','sourceNotPositive','maxStableGap','nativeMin','nativeMax','sourceNativeMin','sourceNativeMax','sourceStrictCrossings'];fs.writeFileSync(path.join(out,'candidates.csv'),cols.join(',')+'\n'+selected.map(r=>cols.map(k=>r[k]).join(',')).join('\n')+'\n');
console.log(JSON.stringify(summary,null,2));
