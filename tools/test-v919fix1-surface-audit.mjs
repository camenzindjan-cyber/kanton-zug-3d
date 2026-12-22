import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),out=process.argv[3],{createBuildingCollision}=await import(pathToFileURL(root+'/building-collision.mjs'));
const ix=JSON.parse(fs.readFileSync(root+'/render/render-index.json')),raw=fs.readFileSync(root+'/render/positions.bin'),all=Object.entries(ix.buildings);
let tested=0,buildings=0,fail=[],noWalls=[];
for(const [id,r] of all){const p=new Float32Array(raw.buffer,raw.byteOffset+r.byteOffset,r.byteLength/4),c=createBuildingCollision([{id,original:p}]);let n=0;
 for(let i=0;i<p.length;i+=9){const x=p[i+3]-p[i],y=p[i+4]-p[i+1],z=p[i+5]-p[i+2],u=p[i+6]-p[i],v=p[i+7]-p[i+1],w=p[i+8]-p[i+2],a=y*w-z*v,b=z*u-x*w,d=x*v-y*u,l=Math.hypot(a,b,d);if(l<1e-8||Math.abs(b/l)>.3)continue;
 const m=[(p[i]+p[i+3]+p[i+6])/3,(p[i+1]+p[i+4]+p[i+7])/3,(p[i+2]+p[i+5]+p[i+8])/3],normal=[a/l,b/l,d/l],start=m.map((k,j)=>k+normal[j]*1.5),end=m.map((k,j)=>k-normal[j]*1.5);
 for(const [f,t] of [[start,end],[end,start]]){tested++;if(c.sweep(f,t,.295))fail.push({id,i,from:f,to:t});}n++;
 }
 if(n)buildings++;else noWalls.push(id);
}
const result={buildings:all.length,buildingsWithVerticalFaces:buildings,wallLikeTriangles:tested/2,directedSweeps:tested,failures:fail,noWallLikeFaces:noWalls,scope:"Every nondegenerate original triangle with abs(normal.y)<=0.3; single measured FID, direct normal sweeps; not user device."};
if(out)fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,noWallLikeFaces:noWalls.length,failures:fail.slice(0,10)}));assert.equal(fail.length,0);
