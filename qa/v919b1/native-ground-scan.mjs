import fs from 'node:fs';
import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);const {createBuildingCollision}=await import(pathToFileURL(root+'/building-collision.mjs'));
const ix=JSON.parse(fs.readFileSync(root+'/render/render-index.json')),raw=fs.readFileSync(root+'/render/positions.bin'),entries=Object.entries(ix.buildings).map(([id,r])=>({id,original:new Float32Array(raw.buffer,raw.byteOffset+r.byteOffset,r.byteLength/4)})),c=createBuildingCollision(entries);
const read=n=>{const b=fs.readFileSync(root+'/terrain/'+n);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4);},tiles=Array.from({length:100},(_,i)=>read(i+'.bin')),coarse=read('coarse.bin'),ci=i=>i===2499?250:i%10===0?i/10:-1;
const at=(x,y)=>{const a=ci(x),b=ci(y);return Math.fround((a>=0&&b>=0?coarse[b*251+a]:tiles[Math.floor(y/250)*10+Math.floor(x/250)][y%250*250+x%250])-ix.origin[2]);};
const h=(x,z)=>{const rx=(x+ix.origin[0]-2681001)/2,ry=(z-ix.origin[1]+1227999)/2;if(rx<0||ry<0||rx>=2499||ry>=2499)return null;const i=Math.floor(rx),j=Math.floor(ry),u=rx-i,v=ry-j,a=at(i,j),b=at(i,j+1),c=at(i+1,j),d=at(i+1,j+1);return u+v<=1?a*(1-u-v)+b*v+c*u:b*(1-u)+c*(1-v)+d*(u+v-1);};
let eligible=0,blocked=0,ambiguous=[],skipped=[];for(const {id,original:p} of entries){let done=false;for(let i=0;i<p.length&&!done;i+=9){const [ax,ay,az,bx,by,bz,cx,cy,cz]=p.subarray(i,i+9),ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,n=Math.hypot(nx,nz);if(n<1e-8||Math.abs(ny)>n*.2)continue;
 // Seek a point clearly supported by the actual triangle at body height.
 for(const [u,v] of [[.333,.333],[.15,.15],[.7,.15],[.15,.7],[.45,.1],[.1,.45]]){const x=ax+ux*u+vx*v,y=ay+uy*u+vy*v,z=az+uz*u+vz*v,g=h(x,z);if(!Number.isFinite(g)||y-g<.6||y-g>1.5)continue;
 for(const s of [-1,1]){const dx=nx/n*s,dz=nz/n*s,sx=x+dx*1.3,sz=z+dz*1.3,ex=x-dx*1.3,ez=z-dz*1.3;if(!c.safe(sx,sz,h,true)||!Number.isFinite(h(ex,ez)))continue;if(Math.abs(h(sx,sz)-g)>.6||Math.abs(h(ex,ez)-g)>.6)continue;
 const before=c.stats(),r=c.move(sx,sz,ex-sx,ez-sz,h),progress=(sx-r.x)*dx+(sz-r.z)*dz,after=c.stats();eligible++;if(progress<1.3&&after.blocks>before.blocks)blocked++;else ambiguous.push({id,progress,blocks:after.blocks-before.blocks,terrainBlocks:after.terrainBlocks-before.terrainBlocks,position:[sx,sz],target:[ex,ez]});done=true;break;
 }if(done)break;}
 }if(!done)skipped.push(id);}
const report={eligible,blocked,ambiguous:ambiguous.length,skipped:skipped.length,examples:ambiguous.slice(0,15),scope:'Native raster 2m, one body-height wall candidate per FID; movement may slide around edge; terrain can block; not device reproduction.'};console.log(JSON.stringify(report,null,2));fs.writeFileSync(out,JSON.stringify({report,ambiguous,skipped},null,2));
