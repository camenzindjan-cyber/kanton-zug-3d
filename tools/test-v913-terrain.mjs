import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),T=await import(pathToFileURL(root+'/vendor/three/build/three.module.js'));
const {TerrainStore,loadOverviewCenters,terrainRenderMeshes}=await import(pathToFileURL(root+'/v8-streaming.mjs'));
const read=async name=>{const b=await fs.readFile(root+'/terrain/'+name);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const overview=await loadOverviewCenters('overview-centers.bin',{fetchImpl:async()=>new Response(await fs.readFile(root+'/terrain/overview-centers.bin'))});
assert.equal(overview.error,null);const store=new TerrainStore(await read('coarse.bin'),id=>read(id+'.bin'),36,overview.centers);
const origin=[2683500,1225500,553.9292602539062];const report=[];
for(const [cx,cy] of [[1240,1240],[400,1600],[0,2480]]){
 const m=await store.build(origin,cx,cy,80);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(m.positions,3));g.setIndex(new T.BufferAttribute(m.indices,1));g.computeVertexNormals();
 const mesh=new T.Mesh(g),chunks=terrainRenderMeshes(T,g,mesh.material);
 const key=(a,b,c)=>a+':'+b+':'+c,expected=new Map();
 for(let i=0;i<m.indices.length;i+=3){const k=key(...m.indices.subarray(i,i+3));expected.set(k,(expected.get(k)||0)+1);}
 const vertex=new T.Vector3();let total=0;
 for(const c of chunks){const cg=c.geometry;assert.equal(cg.attributes.position,g.attributes.position);assert.equal(cg.attributes.normal,g.attributes.normal);
 for(let i=0;i<cg.index.count;i+=3){const k=key(...cg.index.array.subarray(i,i+3));assert(expected.get(k)>0,'triangle changed/duplicated');expected.set(k,expected.get(k)-1);}
 for(const i of cg.index.array){vertex.fromBufferAttribute(cg.attributes.position,i);assert(cg.boundingSphere.containsPoint(vertex));}total+=cg.index.count/3;}
 assert.equal(total,m.indices.length/3);assert([...expected.values()].every(v=>v===0));
 const ground=new T.Vector3(2681001+2*cx-origin[0],0,-(1227999-2*cy-origin[1]));let poses=[];
 for(const d of [400,150,60,20])for(const aspect of [414/896,1280/720])for(const azimuth of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
 const camera=new T.PerspectiveCamera(45,aspect,1,30000);camera.position.copy(ground).add(new T.Vector3().setFromSpherical(new T.Spherical(d,0.85,azimuth)));camera.lookAt(ground);camera.updateMatrixWorld();const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const visible=chunks.filter(c=>f.intersectsObject(c));poses.push({d,aspect,triangles:visible.reduce((s,c)=>s+c.geometry.index.count/3,0),draws:visible.length});}
 const near=poses.filter(p=>p.d<=60&&p.aspect<1);const avg=near.reduce((s,p)=>s+p.triangles,0)/near.length;assert(avg<total*.6);report.push({cx,cy,total,chunks:chunks.length,nearAvg:avg,reduction:1-avg/total,poses});
}
console.log(JSON.stringify(report.map(({poses,...o})=>o)));console.log('PASS: exact oriented triangle multisets, shared global normals and positions, conservative spheres, 96 frustum samples');
