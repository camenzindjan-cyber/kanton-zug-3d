import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'diag-v9102'),out=process.argv[3]||'sync/v9102-culling-study.json';
const T=await import(pathToFileURL(path.join(root,'vendor/three/build/three.module.js')));
const idx=JSON.parse(await fs.readFile(path.join(root,'render/render-index.json'),'utf8')),raw=await fs.readFile(path.join(root,'render/positions.bin'));
assert.equal(createHash('sha256').update(raw).digest('hex'),idx.positionsSha256);assert.equal(raw.length,271570*36);
const fixed=new Set(['1135','1179','1519','1830','3135']),list=[];
for(const [id,r] of Object.entries(idx.buildings)){const b=new Float32Array(raw.buffer,raw.byteOffset+r.byteOffset,r.byteLength/4);const box=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(b,3));list.push({id,r,b,center:box.getCenter(new T.Vector3())});}
function batches(size){const groups=new Map();for(const o of list){const k=fixed.has(o.id)?'fid-'+o.id:size===0?'all':Math.floor(o.center.x/size)+':'+Math.floor(o.center.z/size);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);}
return [...groups.entries()].map(([id,rows])=>{const n=rows.reduce((s,o)=>s+o.b.length,0),p=new Float32Array(n);let off=0;for(const o of rows){p.set(o.b,off);off+=o.b.length;}assert.equal(off,n);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.computeBoundingSphere();return{id,triangles:n/9,sphere:g.boundingSphere.clone()};});}
const cases=[];const centers=[[0,0],[-1200,0],[1200,1200],[-900,-1800],[1600,-1000]];
for(const aspect of [414/896,16/9])for(const distance of [6964,2650,1000,350])for(const [x,z] of centers)for(const az of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
 const target=new T.Vector3(x,0,z),camera=new T.PerspectiveCamera(45,aspect,1,30000);camera.position.copy(target).add(new T.Vector3(Math.sin(az)*distance*.82,distance*.572,Math.cos(az)*distance*.82));camera.lookAt(target);camera.updateMatrixWorld();const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));cases.push({aspect,distance,frustum:f});}
const result={scope:'Read-only conservative bounding sphere frustum checks using bundled Three.js; submitted building triangle and batch counts, not device FPS or total scene',cases:cases.length,profiles:[]};
for(const size of [0,1000,750,500,250]){const groups=batches(size);assert.equal(groups.reduce((s,g)=>s+g.triangles,0),271570);const rows=[];
for(const c of cases){const visible=groups.filter(g=>c.frustum.intersectsSphere(g.sphere));rows.push({distance:c.distance,aspect:c.aspect,draws:visible.length,triangles:visible.reduce((s,g)=>s+g.triangles,0)});}
const summary=[];for(const aspect of [414/896,16/9])for(const distance of [6964,2650,1000,350]){const a=rows.filter(r=>r.aspect===aspect&&r.distance===distance);summary.push({aspect,distance,meanTriangles:a.reduce((s,r)=>s+r.triangles,0)/a.length,meanDraws:a.reduce((s,r)=>s+r.draws,0)/a.length,maxDraws:Math.max(...a.map(r=>r.draws))});}
result.profiles.push({size,batches:groups.length,summary});console.log(size,groups.length,summary.filter(x=>x.aspect<1).map(x=>[x.distance,Math.round(x.meanTriangles),x.meanDraws.toFixed(1)]));}
await fs.writeFile(out,JSON.stringify(result,null,2)+'\n');
