import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256,DataAdapter,WORLD_ORIGIN} from './v925e-data.mjs';
import {tileData,edgeData,buildTile,buildSeam,buildCorner,buildRegion,regionHeight} from './v925f-terrain.mjs';
import {BuildingStream,collisionEntries,buildingNormals} from './v925i-buildings.mjs';
const [br,tr,out]=process.argv.slice(2),b=JSON.parse(await readFile(join(br,'manifest.json'))),t=JSON.parse(await readFile(join(tr,'manifest.json')));
const roots={buildings:br,terrain:tr};
const adapter=new DataAdapter(b,t,{buildingBase:'https://local.invalid/buildings/',terrainBase:'https://local.invalid/terrain/',fetcher:async u=>{const [,kind,...parts]=new URL(u).pathname.split('/');assert.ok(roots[kind]&&parts.every(p=>p!=='.'&&p!=='..'));return new Response(await readFile(join(roots[kind],...parts)))},maxBytes:32*1024*1024});
const result=new Map(),probes=new Map();let objects=0,triangles=0,vertices=0,colliderScalars=0,probeCount=0;
const [E,N,H]=WORLD_ORIGIN;const keyOf=(x,z)=>Math.floor((x+E)/1000)+'-'+Math.floor((N-z)/1000);
for(const [name,c] of adapter.chunks){
 const d=await adapter.building(name),entries=collisionEntries(d),normals=buildingNormals(d.positions,d.indices);
 assert.equal(normals.length,d.positions.length);for(const n of normals)assert.ok(Number.isFinite(n));
 for(let j=0;j<c.objects.length;j++){const o=c.objects[j],entry=entries[j],id=entry.id;assert.ok(!result.has(id));assert.equal(entry.original.length,o.triangles*9);
  let i=0;for(let k=o.indexOffset;k<o.indexOffset+o.triangles*3;k++)for(let l=0;l<3;l++)assert.equal(entry.original[i++],d.positions[d.indices[k]*3+l]+d.translation[l]);
  colliderScalars+=entry.original.length;
  const row={tile:o.tile,fid:o.fid,wkbSha256:o.wkbSha256,scope:o.scope,probes:0,nativeValid:0,overviewValid:0,minNative:Infinity,maxNative:-Infinity,minOverview:Infinity,maxOverview:-Infinity};result.set(id,row);
  let lo=Infinity;for(let k=o.vertexOffset;k<o.vertexOffset+o.vertices;k++)lo=Math.min(lo,d.positions[k*3+1]);
  for(let k=o.vertexOffset;k<o.vertexOffset+o.vertices;k++){const j=k*3;if(d.positions[j+1]>lo+.10)continue;const x=d.positions[j]+d.translation[0],y=d.positions[j+1]+d.translation[1],z=d.positions[j+2]+d.translation[2],key=keyOf(x,z);if(!probes.has(key))probes.set(key,[]);probes.get(key).push({id,x,y,z});row.probes++;probeCount++}
  objects++;triangles+=o.triangles;vertices+=o.vertices;
 }
}
assert.equal(objects,24708);assert.equal(triangles,1752383);assert.equal(colliderScalars,triangles*9);
// Audit actual measured terrain. Coarse full region + native seam/corner patches.
const edges=new Map(),coarse=[];
for(const [k,r] of adapter.tiles){const raw=await adapter.detail(k),d=tileData(r,true,raw),v=await adapter.overview(k);
 assert.equal(await sha256(d.heights),r.nativeSampleSha256);edges.set(k,edgeData(d));coarse.push(tileData(r,false,v))}
const overviewRegion=buildRegion(coarse),seams=new Map();
for(const [k,d] of edges){const r=adapter.tiles.get(k),e=edges.get(r.neighbors.east),s=edges.get(r.neighbors.south),se=edges.get(r.neighbors.se);
 for(const p of [e&&buildSeam(d,e,'east'),s&&buildSeam(d,s,'south'),e&&s&&se&&buildCorner(d,e,s,se)].filter(Boolean))seams.set(p.key,p)}
for(const [key,points] of [...probes].sort(([a],[b])=>a.localeCompare(b))){
 const r=adapter.tiles.get(key);if(r){const d=tileData(r,true,await adapter.detail(key));seams.set(key,buildTile(d))}
 for(const p of points){const row=result.get(p.id),h=regionHeight(seams,p.x,p.z),c=overviewRegion.height(p.x,p.z);
  if(h!==null){const d=p.y-h;row.nativeValid++;row.minNative=Math.min(row.minNative,d);row.maxNative=Math.max(row.maxNative,d)}
  if(c!==null){const d=p.y-c;row.overviewValid++;row.minOverview=Math.min(row.minOverview,d);row.maxOverview=Math.max(row.maxOverview,d)}
 }
 seams.delete(key)
}
const threshold=.25;let nativeAbove=0,nativeBelow=0,nativeBoth=0,nativeMissing=0,nativeNoFlag=0,overviewAbove=0,overviewBelow=0,overviewMissing=0,nativeProbes=0,overviewProbes=0;
const rows=[];
for(const r of result.values()){
 nativeProbes+=r.nativeValid;overviewProbes+=r.overviewValid;
 const above=r.nativeValid>0&&r.maxNative>threshold,below=r.nativeValid>0&&r.minNative< -threshold;
 if(above)nativeAbove++;if(below)nativeBelow++;if(above&&below)nativeBoth++;if(r.nativeValid<r.probes)nativeMissing++;if(!above&&!below&&r.nativeValid===r.probes)nativeNoFlag++;
 if(r.overviewValid&&r.maxOverview>threshold)overviewAbove++;if(r.overviewValid&&r.minOverview< -threshold)overviewBelow++;if(r.overviewValid<r.probes)overviewMissing++;
 rows.push({...r,minNative:r.nativeValid?r.minNative:null,maxNative:r.nativeValid?r.maxNative:null,minOverview:r.overviewValid?r.minOverview:null,maxOverview:r.overviewValid?r.maxOverview:null,above,below})
}
// Exercise actual streaming transitions. Collision triangles correspond exactly
// to each committed visible chunk. No browser/real camera assertion here.
const events=[],stream=new BuildingStream(adapter,{onSwap({next,previous,added,removed}){for(const p of removed)assert.notEqual(next.batches.get(p.key),p);events.push({objects:next.objects,chunks:next.batches.size,bytes:next.bytes,added:added.length,removed:removed.length})}});
const centers=[...adapter.cells.keys()].sort(),focus=k=>{const [e,n]=k.split('-').map(Number);const x=e*1000+500-E,z=N-(n*1000+500);return {x,z,cameraX:x,cameraZ:z,distance:200}};
let successful=0,wallWitnesses=0;
for(const k of [centers[Math.floor(centers.length/2)],centers[0],centers.at(-1),centers[Math.floor(centers.length/3)]]){
 const r=await stream.request(focus(k));assert.ok(r.status==='committed'||r.status==='unchanged',JSON.stringify(r));successful++;
 for(const req of r.required)assert.ok(stream.current.batches.has(req));
 // Find actual non-horizontal wall triangle and test a continuous crossing.
 let witness=false;outer:for(const p of stream.current.batches.values())for(const e of p.entries){
  const P=e.original;for(let i=0;i<P.length;i+=9){const a=P.subarray(i,i+3),b=P.subarray(i+3,i+6),c=P.subarray(i+6,i+9),u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]),nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0],l=Math.hypot(nx,nz);
   if(l<1||Math.abs(ny)>l*.4)continue;
   const m=a.map((x,j)=>(x+b[j]+c[j])/3),d=[nx/l*.7,0,nz/l*.7],from=Array.from(m,(x,j)=>x-d[j]),to=Array.from(m,(x,j)=>x+d[j]);
   if(stream.coverage.missing([Math.min(from[0],to[0])-.3,Math.max(from[0],to[0])+.3,m[1]-.3,m[1]+.3,Math.min(from[2],to[2])-.3,Math.max(from[2],to[2])+.3],stream.current.batches).length)continue;
   const before=stream.collision.stats().sweepBlocks;assert.equal(stream.collision.sweep(from,to),false);assert.ok(stream.collision.stats().sweepBlocks>before);wallWitnesses++;witness=true;break outer
  }
 }assert.ok(witness,'No wall witness for selected region')
}
const closed=stream.close();assert.ok(closed.length>0);
const summary={version:'V9.25-I-A',objects,triangles,vertices,colliderScalars,probeCount,nativeProbes,overviewProbes,screeningThresholdM:threshold,lowerVertexBandM:.10,nativeAbove,nativeBelow,nativeBoth,nativeMissing,nativeNoFlag,overviewAbove,overviewBelow,overviewMissing,streamTransitions:successful,wallWitnesses,events,streamStats:stream.stats,sourceModified:false,browserTested:false,releaseAllowed:false,screeningOnly:true};
await mkdir(out,{recursive:true});await writeFile(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');await writeFile(join(out,'lower-envelope.json'),JSON.stringify(rows));console.log(JSON.stringify(summary,null,2));
