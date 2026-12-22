import fs from 'node:fs';
import path from 'node:path';import os from 'node:os';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),reportFile=path.resolve(process.argv[3]);const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'zug3d-trace-'));const file=path.join(tmp,'collision.mjs');let source=fs.readFileSync(root+'/building-collision.mjs','utf8');const key='x=step.x;z=step.z;return true;';if(source.split(key).length!==2)throw Error('Unexpected movement code');fs.writeFileSync(file,source.replace(key,'globalThis.__trace?.push([step.x,step.y,step.z]);'+key));const {createBuildingCollision}=await import(pathToFileURL(file));
const ix=JSON.parse(fs.readFileSync(root+'/render/render-index.json')),raw=fs.readFileSync(root+'/render/positions.bin'),entries=Object.entries(ix.buildings).map(([id,r])=>({id,original:new Float32Array(raw.buffer,raw.byteOffset+r.byteOffset,r.byteLength/4)})),c=createBuildingCollision(entries);
const read=n=>{const b=fs.readFileSync(root+'/terrain/'+n);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4);},tiles=Array.from({length:100},(_,i)=>read(i+'.bin')),coarse=read('coarse.bin'),ci=i=>i===2499?250:i%10===0?i/10:-1;
const at=(x,y)=>{const a=ci(x),b=ci(y);return Math.fround((a>=0&&b>=0?coarse[b*251+a]:tiles[Math.floor(y/250)*10+Math.floor(x/250)][y%250*250+x%250])-ix.origin[2]);};
const h=(x,z)=>{const rx=(x+ix.origin[0]-2681001)/2,ry=(z-ix.origin[1]+1227999)/2;if(rx<0||ry<0||rx>=2499||ry>=2499)return null;const i=Math.floor(rx),j=Math.floor(ry),u=rx-i,v=ry-j,a=at(i,j),b=at(i,j+1),c=at(i+1,j),d=at(i+1,j+1);return u+v<=1?a*(1-u-v)+b*v+c*u:b*(1-u)+c*(1-v)+d*(u+v-1);};

const {Vector3,Ray}=await import(pathToFileURL(root+'/vendor/three/build/three.module.js'));
const cases=JSON.parse(fs.readFileSync(reportFile)).ambiguous;let checked=0,hits=[],inside=[],terrain=0,slide=0;
for(const item of cases){const [x,z]=item.position,[ex,ez]=item.target;globalThis.__trace=[[x,h(x,z),z]];const end=c.move(x,z,ex-x,ez-z,h);const trace=globalThis.__trace;delete globalThis.__trace;
 if(!item.blocks)terrain++;else slide++;
 for(let i=1;i<trace.length;i++)for(const y of [.25,1.03,1.7,2]){const a=new Vector3(trace[i-1][0],trace[i-1][1]+y,trace[i-1][2]),b=new Vector3(trace[i][0],trace[i][1]+y,trace[i][2]),v=b.clone().sub(a),len=v.length();if(len<1e-8)continue;const ray=new Ray(a,v.normalize()),target=new Vector3();for(const {id,original:p} of entries){if(id!==item.id)continue;for(let j=0;j<p.length;j+=9){const q=ray.intersectTriangle(new Vector3(...p.subarray(j,j+3)),new Vector3(...p.subarray(j+3,j+6)),new Vector3(...p.subarray(j+6,j+9)),false,target);if(q&&q.distanceTo(a)<=len+1e-8)hits.push({id,step:i,height:y});}}checked++;}
 if(!c.safe(end.x,end.z,h,true))inside.push({id:item.id,end});
}
console.log(JSON.stringify({cases:cases.length,terrainBlocks:terrain,wallSlide:slide,segmentsAtBodyHeight:checked,actualTriangleCrossings:hits,unsafeEndpoints:inside},null,2));

fs.rmSync(tmp,{recursive:true,force:true});
