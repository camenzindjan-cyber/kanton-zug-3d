// V9.25-I-G: exact visual coverage, independent of local collision residency.
import {buildingNormals} from './v925i-buildings.mjs';
export async function stageFullBuildings(adapter,{budget=64*1024*1024,expectedObjects=24708,expectedChunks=371,signal}={}){
 const check=(v,m)=>{if(!v)throw Error(m)};
 check(Number.isSafeInteger(budget)&&budget>0,'Visual budget');
 check(adapter.chunks.size===expectedChunks,'Visual chunk count');
 let bytes=0,objects=0;
 for(const c of adapter.chunks.values()){bytes+=c.bytes+c.vertexCount*12;objects+=c.objects.length}
 check(bytes<=budget&&objects===expectedObjects,'Visual coverage/budget');
 const batches=new Map(),ids=new Set();
 for(const [key,c] of adapter.chunks){
  signal?.throwIfAborted();
  const d=await adapter.building(key);
  signal?.throwIfAborted();
  check(d.positions.length===c.vertexCount*3&&d.indices.length===c.indexCount&&d.objects.length===c.objects.length,'Visual buffer counts');
  for(const o of d.objects){const id=JSON.stringify([o.tile,o.fid]);check(!ids.has(id),'Duplicate visual object');ids.add(id)}
  batches.set(key,{key,positions:d.positions,indices:d.indices,normals:buildingNormals(d.positions,d.indices),translation:d.translation});
 }
 check(ids.size===expectedObjects&&batches.size===expectedChunks,'Incomplete visual coverage');
 return {batches,objects:ids.size,bytes};
}
