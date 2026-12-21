import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'diag-v99');
const T=await import(pathToFileURL(path.join(root,'vendor/three/build/three.module.js')));
const {loadBuildingOverlay}=await import(pathToFileURL(path.join(root,'v9-building-overlay.mjs')));
const index=JSON.parse(await fs.readFile(path.join(root,'render/render-index.json'),'utf8'));
const original=await fs.readFile(path.join(root,'render/positions.bin'));
const candidates=JSON.parse(await fs.readFile(path.join(root,'candidate-meshes.json'),'utf8')).candidates;
let blockedFetch=0;
globalThis.fetch=async url=>{const name=path.resolve(root,url);if(name.endsWith('repair-hypotheses.json')){blockedFetch++;throw Error('Blocked data must never be fetched');}return new Response(await fs.readFile(name));};
const ids=['1135','1179','1519','1830','3135'],blocked=['129','1727','1871','2741','3124','3313'];
const overlay=await loadBuildingOverlay(T);
assert.deepEqual(overlay.ids,ids);assert.deepEqual(overlay.hypothesisIds,[]);assert.deepEqual(overlay.getActiveIds(),[]);assert.equal(blockedFetch,0);
const order=Object.entries(index.buildings).sort((a,b)=>a[1].byteOffset-b[1].byteOffset);
const switchable=order.filter(([id])=>ids.includes(id));assert.equal(overlay.group.children.length,29);assert.equal(overlay.chunkCount,24);
const buffer=g=>Buffer.from(g.attributes.position.array.buffer,g.attributes.position.array.byteOffset,g.attributes.position.array.byteLength);
const originalGeos=new Map(),candidateBuffers=new Map();
const [e,n,h]=index.origin;
for(const c of candidates){const values=Float32Array.from(c.triangles.flatMap(t=>t.flatMap(([x,y,z])=>[x-e,z-h,-(y-n)])));candidateBuffers.set(String(c.fid),Buffer.from(values.buffer));}
for(let i=0;i<switchable.length;i++){const [id,r]=switchable[i],g=overlay.group.children[i].geometry;originalGeos.set(id,g);assert.deepEqual(buffer(g),original.subarray(r.byteOffset,r.byteOffset+r.byteLength));}
const expected=new Map();
for(const [id,r] of order.filter(([id])=>!ids.includes(id))){
 const v=new Float32Array(original.buffer,original.byteOffset+r.byteOffset,r.byteLength/4);
 const center=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(v,3)).getCenter(new T.Vector3());
 const k=Math.floor(center.x/750)+':'+Math.floor(center.z/750);
 if(!expected.has(k))expected.set(k,[]);expected.get(k).push(original.subarray(r.byteOffset,r.byteOffset+r.byteLength));
}
assert.equal(expected.size,24);
const chunks=new Map();let tri=0;
for(const m of overlay.group.children.slice(5)){
 const k=m.name.replace('building-chunk:','');assert(expected.has(k)&&!chunks.has(k));
 const expectedBuffer=Buffer.concat(expected.get(k));assert.deepEqual(buffer(m.geometry),expectedBuffer);
 const pos=m.geometry.attributes.position.array,sphere=m.geometry.boundingSphere;
 for(let i=0;i<pos.length;i+=3)assert(Math.hypot(pos[i]-sphere.center.x,pos[i+1]-sphere.center.y,pos[i+2]-sphere.center.z)<=sphere.radius+1e-7);
 // Independent expected normals in the original source order within this group.
 const ref=new T.BufferGeometry();ref.setAttribute('position',new T.BufferAttribute(new Float32Array(expectedBuffer.buffer,expectedBuffer.byteOffset,expectedBuffer.byteLength/4),3));ref.computeVertexNormals();
 assert.deepEqual(m.geometry.attributes.normal.array,ref.attributes.normal.array);
 chunks.set(k,{m,g:m.geometry,expectedBuffer});tri+=pos.length/9;
}
assert.equal(tri+switchable.reduce((n,[id,r])=>n+r.triangleCount,0),271570);
function verify(active){assert.deepEqual(overlay.getActiveIds(),active);for(let i=0;i<switchable.length;i++){const [id]=switchable[i],g=overlay.group.children[i].geometry;if(active.includes(id))assert.deepEqual(buffer(g),candidateBuffers.get(id));else assert.equal(g,originalGeos.get(id));}for(const {m,g,expectedBuffer} of chunks.values()){assert.equal(m.geometry,g);assert.deepEqual(buffer(g),expectedBuffer);}}
for(const id of ids){overlay.setEnabled(id,true);verify([id]);overlay.setEnabled(id,false);verify([]);}
for(let i=0;i<10;i++){overlay.setExactProfile(true);verify(ids);overlay.setEnabled(ids[0],false);verify(ids.slice(1));overlay.setExactProfile(false);verify([]);}
for(const id of blocked)assert.throws(()=>overlay.setEnabled(id,true),/Unavailable/);
assert.throws(()=>overlay.setExactProfile('true'),/Invalid/);verify([]);
overlay.setExactProfile(true);overlay.reset();verify([]);
assert.equal(blockedFetch,0);
console.log('PASS: 5 exact variants, 6 blocked FIDs, 10 profile cycles, byte-exact candidate/original buffers, 24 spatial chunks, all unchanged source vertices/normals, conservative bounding spheres; blocked review data never fetched');
