// Candidate refinement against the actual F terrain triangles, not contact/footprint certification.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {DataAdapter,sha256,WORLD_ORIGIN} from './v925e-data.mjs';
import {tileData,edgeData,buildTile,buildSeam,buildCorner} from './v925f-terrain.mjs';
const area=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
const bbox=p=>[Math.min(...p.map(v=>v[0])),Math.max(...p.map(v=>v[0])),Math.min(...p.map(v=>v[2])),Math.max(...p.map(v=>v[2]))];
const overlap=(a,b)=>a[0]<=b[1]&&b[0]<=a[1]&&a[2]<=b[3]&&b[2]<=a[3];
// Clip subject 3D polygon by vertical half-planes of a terrain triangle.
// Keep Y by linear interpolation on the original triangle edges, even for vertical faces.
export function clippedClearance(subject,terrain){
 const sign=Math.sign(area(...terrain));assert.notEqual(sign,0);let p=subject;
 for(let k=0;k<3;k++){
  if(!p.length)return null;const a=terrain[k],b=terrain[(k+1)%3],out=[];
  for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length],du=sign*area(a,b,u),dv=sign*area(a,b,v),inside=du>=-1e-10,next=dv>=-1e-10;
   if(inside)out.push(u);if(inside!==next){const f=du/(du-dv);out.push(u.map((x,j)=>x+f*(v[j]-x)))}
  }p=out
 }
 if(!p.length)return null;
 const [a,b,c]=terrain,det=area(a,b,c),gap=p.map(q=>{const u=area(a,q,c)/det,v=area(a,b,q)/det;return q[1]-(a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]))});
 let covered=0;for(let i=1;i<p.length-1;i++)covered+=Math.abs(area(p[0],p[i],p[i+1]))/2;
 return {min:Math.min(...gap),max:Math.max(...gap),covered}
}
function triangles(p,q,fn){
 const P=p.positions,I=p.indices,ox=p.origin[0],oz=p.origin[1];
 const emit=i=>{const v=[];for(let j=0;j<3;j++){const k=I[i+j]*3;v.push([P[k]+ox,P[k+1]-WORLD_ORIGIN[2],P[k+2]+oz])}if(overlap(bbox(v),q))fn(v)};
 if(p.kind==='tile'){const n=p.size,loX=Math.max(0,Math.floor((q[0]-ox)/2)),hiX=Math.min(n-2,Math.floor((q[1]-ox)/2)),loZ=Math.max(0,Math.floor((q[2]-oz)/2)),hiZ=Math.min(n-2,Math.floor((q[3]-oz)/2));
 // Include preceding cell on an exact lattice line (vertical projections).
 for(let z=Math.max(0,loZ-1);z<=hiZ;z++)for(let x=Math.max(0,loX-1);x<=hiX;x++){const i=(z*(n-1)+x)*6;emit(i);emit(i+3)}
 }else for(let i=0;i<I.length;i+=3)emit(i)
}
export async function audit(br,tr,cr,out){
 const b=JSON.parse(await readFile(join(br,'manifest.json'))),t=JSON.parse(await readFile(join(tr,'manifest.json'))),raw=JSON.parse(await readFile(join(cr,'candidates.json'))),classification=JSON.parse(await readFile(join(cr,'summary.json')));
 assert.equal(classification.version,'V9.25-I-A.1');assert.equal(classification.sourceRunId,51122934101);assert.equal(raw.length,52);
 const priorities=raw.filter(r=>r.type==='allSampledLowerVerticesAbove');assert.equal(priorities.length,18);
 const roots={buildings:br,terrain:tr};
 const adapter=new DataAdapter(b,t,{buildingBase:'https://local.invalid/buildings/',terrainBase:'https://local.invalid/terrain/',fetcher:async u=>{const [,kind,...parts]=new URL(u).pathname.split('/');assert.ok(roots[kind]&&parts.every(p=>p!=='.'&&p!=='..'));return new Response(await readFile(join(roots[kind],...parts)))},maxBytes:32*1024*1024});
 const lookup=new Map();for(const [name,c] of adapter.chunks)for(const o of c.objects)lookup.set(JSON.stringify([o.tile,o.fid]),{name,o});
 const rows=[],[E,N,H]=WORLD_ORIGIN;
 for(const r of priorities){
  const {name,o}=lookup.get(JSON.stringify([r.tile,r.fid]));assert.equal(o.wkbSha256,r.wkbSha256);
  const d=await adapter.building(name),B=o.boundsENH,keys=[];
  // Full rectangle including 2m buffer: sufficient condition for complete native patch coverage.
  for(let e=Math.floor((B[0]-2)/1000);e<=Math.floor((B[1]+2)/1000);e++)for(let n=Math.floor((B[2]-2)/1000);n<=Math.floor((B[3]+2)/1000);n++)keys.push(e+'-'+n);
  const missing=keys.filter(k=>!adapter.tiles.has(k)),patches=[],edges=new Map();
  for(const k of keys){const t=adapter.tiles.get(k);if(!t)continue;const data=tileData(t,true,await adapter.detail(k));assert.equal(await sha256(data.heights),t.nativeSampleSha256);patches.push(buildTile(data));edges.set(k,edgeData(data))}
  for(const [k,a] of edges){const n=adapter.tiles.get(k).neighbors,e=edges.get(n.east),s=edges.get(n.south),se=edges.get(n.se);if(e)patches.push(buildSeam(a,e,'east'));if(s)patches.push(buildSeam(a,s,'south'));if(e&&s&&se)patches.push(buildCorner(a,e,s,se))}
  let min=Infinity,max=-Infinity,checked=0,areaExpected=0,areaCovered=0,areaMismatch=0,degenerate=0,unmatched=0,intersections=0;
  for(let i=o.indexOffset;i<o.indexOffset+o.triangles*3;i+=3){
   const subject=[];for(let j=0;j<3;j++){const k=d.indices[i+j]*3;subject.push([d.positions[k]+d.translation[0],d.positions[k+1]+d.translation[1],d.positions[k+2]+d.translation[2]])}
   const q=bbox(subject),A=Math.abs(area(...subject))/2;let covered=0,hits=0;
   for(const p of patches){const R=[p.origin[0]+p.bounds[0],p.origin[0]+p.bounds[1],p.origin[1]+p.bounds[2],p.origin[1]+p.bounds[3]];if(!overlap(q,R))continue;
    triangles(p,q,T=>{const v=clippedClearance(subject,T);if(v){min=Math.min(min,v.min);max=Math.max(max,v.max);covered+=v.covered;hits++;intersections++}})}
   if(!hits)unmatched++;else checked++;
   if(A<1e-10)degenerate++;else if(Math.abs(covered-A)>Math.max(1e-6,A*1e-7))areaMismatch++;
   areaExpected+=A;areaCovered+=covered
  }
  const complete=missing.length===0&&areaMismatch===0&&unmatched===0;
  rows.push({tile:r.tile,fid:r.fid,wkbSha256:r.wkbSha256,triangles:o.triangles,checked,degenerateProjectedTriangles:degenerate,intersections,missingTiles:missing,unmatchedTriangles:unmatched,projectedAreaMismatch:areaMismatch,areaExpected,areaCovered,minimumVerticalGapM:Number.isFinite(min)?min:null,maximumVerticalGapM:Number.isFinite(max)?max:null,complete,classification:!complete?'incomplete':min>.25?'allRenderedMeasuredSurfacesAbove25cm':min<0&&max>0?'terrainIntersectsVerticalRange':'within25cmOrBelow'})
 }
 const counts={};for(const r of rows)counts[r.classification]=(counts[r.classification]??0)+1;
 const report={version:'V9.25-I-B-contact',sourceRunId:51123468077,priorities:18,counts,sourceModified:false,screeningOnly:true,releaseAllowed:false,rows};
 await mkdir(out,{recursive:true});await writeFile(join(out,'contact-refinement.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2))
}
if(process.argv[1]?.endsWith('v925ib-contact.mjs')&&process.argv.length===6)await audit(...process.argv.slice(2));
