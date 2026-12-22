// V9.25-F: geometry only. Native pixel centres, no synthetic heights.
// Positions: tile-/patch-local metres X/Z, original absolute Float32 H.
// Translation: [offsetX, -WORLD_ORIGIN[2], offsetZ].
import {WORLD_ORIGIN,lodAxis,sampleDetail} from './v925e-data.mjs';
const check=(x,m)=>{if(!x)throw Error(m)};
const validKey=k=>typeof k==='string'&&/^\d{4}-\d{4}$/.test(k);
const keyOf=(e,n)=>e+'-'+n;
const neighbor=(key,de,dn)=>{const [e,n]=key.split('-').map(Number);return keyOf(e+de,n+dn)};
const span=998;
export function tileData(record,detail,raw){
 check(validKey(record.key),'Tile key');const [e,n]=record.key.split('-').map(Number);
 check(record.sampleOriginEN[0]===e*1000+1&&record.sampleOriginEN[1]===(n+1)*1000-1,'Native origin');
 const axis=lodAxis(detail),size=axis.length;
 check(detail?raw instanceof ArrayBuffer&&raw.byteLength===1000000:raw instanceof Float32Array&&raw.length===size*size,'Height layout');
 // Native Float32 values kept unchanged; no resampling.
 const heights=new Float32Array(size*size);
 if(detail){for(let y=0;y<size;y++)for(let x=0;x<size;x++)heights[y*size+x]=sampleDetail(raw,x,y)}
 else heights.set(raw);
 for(const h of heights)check(Number.isFinite(h),'Nonfinite height');
 const origin=[record.sampleOriginEN[0]-WORLD_ORIGIN[0],WORLD_ORIGIN[1]-record.sampleOriginEN[1]];
 return {key:record.key,detail,axis:Array.from(axis,x=>x*2),size,heights,origin};
}
export function edgeData(t){
 const {size:n,heights:h}=t,edges={north:h.slice(0,n),south:h.slice((n-1)*n),west:new Float32Array(n),east:new Float32Array(n)};
 for(let y=0;y<n;y++){edges.west[y]=h[y*n];edges.east[y]=h[y*n+n-1]}
 return {key:t.key,detail:t.detail,axis:t.axis,size:n,origin:t.origin,edges};
}
function patch(kind,key,origin,positions,indices,boundary,bounds,extra={}){
 // Accumulate area-weighted unnormalised face normals. Upward winding is mandatory.
 const sums=new Float64Array(positions.length);
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  check(ny>0&&Number.isFinite(nx)&&Number.isFinite(nz),'Invalid upward triangle');
  for(const j of [a,b,c]){sums[j]+=nx;sums[j+1]+=ny;sums[j+2]+=nz}
 }
 return {kind,key,origin,translation:[origin[0],-WORLD_ORIGIN[2],origin[1]],positions,indices,boundary,bounds,sums,normals:new Float32Array(positions.length),...extra};
}
export function buildTile(t){
 const {size:n,axis,heights,origin,key}=t,positions=new Float32Array(n*n*3),indices=new Uint32Array((n-1)*(n-1)*6),boundary=[];
 let i=0;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const j=y*n+x;positions.set([axis[x],heights[j],axis[y]],j*3);if(x===0||y===0||x===n-1||y===n-1)boundary.push(j)}
 for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const a=y*n+x,b=a+n,c=a+1,d=b+1;indices.set([a,b,c,c,b,d],i);i+=6}
 return patch('tile',key,origin,positions,indices,boundary,[0,span,0,span],{axis,size:n});
}
function pushUp(pos,indices,a,b,c){
 const ax=pos[a*3],az=pos[a*3+2],bx=pos[b*3],bz=pos[b*3+2],cx=pos[c*3],cz=pos[c*3+2];
 const cross=(bz-az)*(cx-ax)-(bx-ax)*(cz-az);check(cross!==0,'Zero projected area');
 indices.push(a,...(cross>0?[b,c]:[c,b]))
}
export function buildSeam(a,b,dir){
 check(dir==='east'||dir==='south','Seam direction');
 const east=dir==='east',other=east?'west':'north';
 check(b.key===neighbor(a.key,east?1:0,east?0:-1),'Nonadjacent seam');
 check(b.origin[0]-a.origin[0]===(east?1000:0)&&b.origin[1]-a.origin[1]===(east?0:1000),'Seam origin');
 const origin=[a.origin[0]+(east?span:0),a.origin[1]+(east?0:span)],n=a.size,m=b.size,pos=[],idx=[];
 for(const [d,side,gap] of [[a,dir,0],[b,other,2]])for(let i=0;i<d.size;i++){const u=d.axis[i],h=d.edges[side][i];pos.push(east?gap:u,h,east?u:gap)}
 let i=0,j=0;
 while(i<n-1||j<m-1){
  if(j===m-1||(i<n-1&&a.axis[i+1]<=b.axis[j+1])){pushUp(pos,idx,i,i+1,n+j);i++}
  else{pushUp(pos,idx,i,n+j,n+j+1);j++}
 }
 return patch('seam',a.key+':'+dir,origin,Float32Array.from(pos),Uint32Array.from(idx),Array.from({length:n+m},(_,i)=>i),east?[0,2,0,span]:[0,span,0,2],{direction:dir,lineSizes:[n,m]});
}
export function buildCorner(nw,ne,sw,se){
 check(ne.key===neighbor(nw.key,1,0)&&sw.key===neighbor(nw.key,0,-1)&&se.key===neighbor(nw.key,1,-1),'Corner neighbors');
 const origin=[nw.origin[0]+span,nw.origin[1]+span],pos=Float32Array.from([0,nw.edges.south.at(-1),0,2,ne.edges.south[0],0,0,sw.edges.north.at(-1),2,2,se.edges.north[0],2]);
 return patch('corner',nw.key+':corner',origin,pos,Uint32Array.from([0,2,1,1,2,3]),[0,1,2,3],[0,2,0,2]);
}
function unit(out,i,x,y,z){const len=Math.hypot(x,y,z);check(len>0&&y>0&&Number.isFinite(len),'Invalid normal');out[i]=x/len;out[i+1]=y/len;out[i+2]=z/len}
export function finishNormals(patches){
 const shared=new Map();
 for(const p of patches){
  for(let k=0;k<p.sums.length;k+=3)unit(p.normals,k,p.sums[k],p.sums[k+1],p.sums[k+2]);
  for(const v of p.boundary){const i=v*3,k=(p.origin[0]+p.positions[i])+','+(p.origin[1]+p.positions[i+2]);let row=shared.get(k);
   if(!row){row={h:p.positions[i+1],x:0,y:0,z:0,refs:[]};shared.set(k,row)}
   check(Object.is(row.h,p.positions[i+1]),'Shared height mismatch');row.x+=p.sums[i];row.y+=p.sums[i+1];row.z+=p.sums[i+2];row.refs.push([p,i]);
  }
 }
 let sharedVertices=0;
 for(const r of shared.values()){if(r.refs.length>1)sharedVertices++;for(const [p,i] of r.refs)unit(p.normals,i,r.x,r.y,r.z)}
 return sharedVertices;
}
// Assemble only currently resident tiles. Never bridge absent neighbours.
// Caller swaps complete region (meshes + sampler) atomically on LOD changes.
export function buildRegion(tiles){
 const map=new Map(),edges=new Map(),patches=[],byKey=new Map();
 for(const t of tiles){check(!map.has(t.key),'Duplicate tile');map.set(t.key,t);edges.set(t.key,edgeData(t));const p=buildTile(t);patches.push(p);byKey.set(p.key,p)}
 for(const [k,a] of edges){
  const e=edges.get(neighbor(k,1,0)),s=edges.get(neighbor(k,0,-1)),se=edges.get(neighbor(k,1,-1));
  for(const p of [e&&buildSeam(a,e,'east'),s&&buildSeam(a,s,'south'),e&&s&&se&&buildCorner(a,e,s,se)].filter(Boolean)){patches.push(p);byKey.set(p.key,p)}
 }
 const sharedVertices=finishNormals(patches);
 return {patches,byKey,sharedVertices,height:(x,z)=>regionHeight(byKey,x,z)};
}
function interval(a,u){let l=0,r=a.length-1;while(r-l>1){const m=(l+r)>>1;if(a[m]<=u)l=m;else r=m}return l}
// Exact barycentric interpolation of the same Float32 position/index triangle as rendering.
export function triangleHeight(p,offset,x,z){
 const a=p.indices[offset]*3,b=p.indices[offset+1]*3,c=p.indices[offset+2]*3,P=p.positions;
 const ax=P[a],az=P[a+2],bx=P[b],bz=P[b+2],cx=P[c],cz=P[c+2],det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
 const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det,w=1-u-v;
 if(Math.min(u,v,w)<-1e-10||Math.max(u,v,w)>1+1e-10)return null;
 return u*P[a+1]+v*P[b+1]+w*P[c+1]-WORLD_ORIGIN[2];
}
export function patchHeight(p,x,z){
 x-=p.origin[0];z-=p.origin[1];const [lo,hi,top,bottom]=p.bounds;
 if(x<lo||x>hi||z<top||z>bottom)return null;
 if(p.kind==='tile'){const i=interval(p.axis,x),j=interval(p.axis,z),o=(j*(p.size-1)+i)*6;return triangleHeight(p,o,x,z)??triangleHeight(p,o+3,x,z)}
 // Seam triangles at most 998; query only on a 2m strip, never scan tile's triangles.
 for(let i=0;i<p.indices.length;i+=3){const h=triangleHeight(p,i,x,z);if(h!==null)return h}return null
}
export function regionHeight(byKey,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 const e=Math.floor((x+WORLD_ORIGIN[0])/1000),n=Math.floor((WORLD_ORIGIN[1]-z)/1000);
 // Pixel-centre gaps span nominal tile boundary. Look also in adjacent cells.
 for(const suffix of ['',':east',':south',':corner'])for(const de of [0,-1,1])for(const dn of [0,1,-1]){
  const p=byKey.get(keyOf(e+de,n+dn)+suffix);if(p){const h=patchHeight(p,x,z);if(h!==null)return h}
 }
 return null
}
