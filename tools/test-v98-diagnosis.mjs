import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'diag-v98');
const T=await import(pathToFileURL(path.join(root,'vendor/three/build/three.module.js')));
const {loadBuildingOverlay}=await import(pathToFileURL(path.join(root,'v9-building-overlay.mjs')));
const index=JSON.parse(await fs.readFile(path.join(root,'render/render-index.json'),'utf8'));
const original=await fs.readFile(path.join(root,'render/positions.bin'));
const exact=await fs.readFile(path.join(root,'repair-hypotheses.json'));
let mode='valid';globalThis.fetch=async url=>{
 const name=path.resolve(root,url);
 if(name.endsWith('repair-hypotheses.json')){
  if(mode==='missing')return new Response('',{status:404});
  if(mode==='corrupt')return new Response(exact.subarray(0,exact.length-1));
 }
 return new Response(await fs.readFile(name));
};
const ids=['1135','1179','1519','1830','3135','129','1871','2741','3124'];
for(const kind of ['valid','missing','corrupt']){
 mode=kind;const overlay=await loadBuildingOverlay(T);
 const expected=kind==='valid'?ids:ids.slice(0,5);
 assert.deepEqual(overlay.ids,expected);assert.deepEqual(overlay.hypothesisIds,kind==='valid'?ids.slice(5):[]);
 assert.equal(Boolean(overlay.hypothesisError),kind!=='valid');
 assert.deepEqual(overlay.getActiveIds(),[]);
 const order=Object.entries(index.buildings).sort((a,b)=>a[1].byteOffset-b[1].byteOffset);
 const switchable=order.filter(([id])=>expected.includes(id));
 assert.equal(overlay.group.children.length,expected.length+1);
 const originalGeos=new Map();
 const buffer=g=>Buffer.from(g.attributes.position.array.buffer,g.attributes.position.array.byteOffset,g.attributes.position.array.byteLength);
 for(let i=0;i<switchable.length;i++){
  const [id,r]=switchable[i],mesh=overlay.group.children[i];originalGeos.set(id,mesh.geometry);
  assert.deepEqual(buffer(mesh.geometry),original.subarray(r.byteOffset,r.byteOffset+r.byteLength));
 }
 const rest=Buffer.concat(order.filter(([id])=>!expected.includes(id)).map(([,r])=>original.subarray(r.byteOffset,r.byteOffset+r.byteLength)));
 assert.deepEqual(buffer(overlay.group.children.at(-1).geometry),rest);
 for(let i=0;i<switchable.length;i++){
  const [id,r]=switchable[i],mesh=overlay.group.children[i];
  overlay.setEnabled(id,true);assert.notEqual(mesh.geometry,originalGeos.get(id));
  assert.deepEqual(overlay.getActiveIds(),[id]);
  for(let j=0;j<switchable.length;j++)if(j!==i)assert.equal(overlay.group.children[j].geometry,originalGeos.get(switchable[j][0]));
  overlay.setEnabled(id,false);assert.equal(mesh.geometry,originalGeos.get(id));assert.deepEqual(overlay.getActiveIds(),[]);
 }
 for(const id of expected)overlay.setEnabled(id,true);
 assert.equal(overlay.getActiveIds().length,expected.length);overlay.reset();
 assert.deepEqual(overlay.getActiveIds(),[]);
 for(let i=0;i<switchable.length;i++)assert.equal(overlay.group.children[i].geometry,originalGeos.get(switchable[i][0]));
 for(const id of ['1727','3313','999999'])assert.throws(()=>overlay.setEnabled(id,true),/Unavailable/);
 console.log(kind,'PASS',expected.length,'switchable; original buffers, independent activation and rollback verified');
}
