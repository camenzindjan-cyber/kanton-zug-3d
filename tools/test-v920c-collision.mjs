import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),out=process.argv[3],{createBuildingCollision}=await import(pathToFileURL(root+'/building-collision.mjs'));
const ix=JSON.parse(fs.readFileSync(root+'/render/render-index.json')),raw=fs.readFileSync(root+'/render/positions.bin'),[e,n,h]=ix.origin;
const rows=JSON.parse(fs.readFileSync(root+'/candidate-meshes.json')).candidates;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b,t)=>a.map((x,i)=>x+b[i]*t);
let active;
const report={scope:'Actual collision module, isolated FID, original and candidate, both surface sets sampled; interior classification changes distinguished from surface regression; no device FPS',rows:[]};
for(const r of rows){const id=String(r.fid),rec=ix.buildings[id],original=new Float32Array(raw.buffer,raw.byteOffset+rec.byteOffset,rec.byteLength/4),candidate=Float32Array.from(r.triangles.flatMap(t=>t.flatMap(([x,y,z])=>[x-e,z-h,-(y-n)])));
 const A=createBuildingCollision([{id,original}]),B=createBuildingCollision([{id,original,current:()=>active}]);active=candidate;
 const row={id,normalSweeps:0,sweepComparisons:0,stationaryComparisons:0,interiorComparisons:0,interiorNewBlocks:0,interiorLostBlocks:0,surfaceMismatches:[],stationaryNewVolumeBlocks:0,sampleInteriorChanges:[]};
 function compare(f,t,radius,expected,fixture){const old=B.stats().volumeBlocks,a=A.sweep(f,t,radius),b=B.sweep(f,t,radius),volume=B.stats().volumeBlocks>old;row.sweepComparisons++;if(f===t)row.stationaryComparisons++;
  if(f===t&&a&&!b&&volume){row.stationaryNewVolumeBlocks++;assert(B.inspectPose(t).closedSection);return;}if(a!==b||expected!==null&&(a!==expected||b!==expected))row.surfaceMismatches.push({f,t,radius,a,b,fixture,volume});}
 for(const [label,p] of [['original',original],['candidate',candidate]])for(let i=0;i<p.length;i+=9){
  const a=Array.from(p.subarray(i,i+3)),b=Array.from(p.subarray(i+3,i+6)),c=Array.from(p.subarray(i+6,i+9)),n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n);if(l<1e-8)continue;
  const normal=n.map(v=>v/l),m=a.map((v,j)=>(v+b[j]+c[j])/3);
  for(const radius of [.295,.5,1.2]){const f=add(m,normal,1.5),t=add(m,normal,-1.5);compare(f,t,radius,false,label);compare(t,f,radius,false,label);row.normalSweeps+=2;
   for(const d of [0,radius*.5,radius+0.05,1.8]){const q=add(m,normal,d);compare(q,q,radius,null,label);const w=add(m,normal,-d);compare(w,w,radius,null,label);}
  }
 }
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<original.length;i++) {const j=i%3;min[j]=Math.min(min[j],original[i]);max[j]=Math.max(max[j],original[i]);}
 // Uniform deterministic points at body-height offsets, including actual interior and exterior.
 for(let i=0;i<=12;i++)for(let j=0;j<=12;j++)for(const k of [.15,.35,.55,.75,.95]){
  const x=min[0]-1+(max[0]-min[0]+2)*(i+.37)/13,z=min[2]-1+(max[2]-min[2]+2)*(j+.61)/13,y=min[1]+(max[1]-min[1])*k-1.03,height=()=>y;
  const a=A.safe(x,z,height,true),b=B.safe(x,z,height,true);row.interiorComparisons++;
  if(a&&!b)row.interiorNewBlocks++;if(!a&&b)row.interiorLostBlocks++;
  if(a!==b&&row.sampleInteriorChanges.length<12)row.sampleInteriorChanges.push({x,z,y,originalSafe:a,candidateSafe:b});
 }
 // Restore original buffer identity and compare after toggling.
 active=original;for(let i=0;i<original.length;i+=9){const q=Array.from(original.subarray(i,i+3));assert.equal(A.sweep(q,q,.295),B.sweep(q,q,.295));}
 report.rows.push(row);console.log(id,JSON.stringify({normal:row.normalSweeps,sweep:row.sweepComparisons,mismatches:row.surfaceMismatches.length,stationaryNewVolumeBlocks:row.stationaryNewVolumeBlocks,interiorNewBlocks:row.interiorNewBlocks,interiorLostBlocks:row.interiorLostBlocks}));
}
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
if(report.rows.some(r=>r.surfaceMismatches.length||r.interiorLostBlocks))process.exitCode=1;
