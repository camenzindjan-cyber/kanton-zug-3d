// Read-only collision against the rendered, measured building triangles.
// A 0.28m horizontal body radius, feet +0.25m to eye +0.30m.
// Building AABBs are broad phase ONLY: no invented walls or solid box colliders.
export function createBuildingCollision(entries,{radius=.28,cell=24}={}){
 let grid=null,records=[],queries=0,blocks=0,terrainBlocks=0,worldLoY=Infinity,worldHiY=-Infinity;
 const key=(x,z)=>x+':'+z;
 const build=()=>{
  if(grid)return;grid=new Map();
  for(const entry of entries){
   const p=entry.original;let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity,loZ=Infinity,hiZ=-Infinity;
   for(let i=0;i<p.length;i+=3){loX=Math.min(loX,p[i]);hiX=Math.max(hiX,p[i]);loY=Math.min(loY,p[i+1]);hiY=Math.max(hiY,p[i+1]);loZ=Math.min(loZ,p[i+2]);hiZ=Math.max(hiZ,p[i+2]);}
   const r={...entry,loX,hiX,loY,hiY,loZ,hiZ};records.push(r);worldLoY=Math.min(worldLoY,loY);worldHiY=Math.max(worldHiY,hiY);
   for(let x=Math.floor(loX/cell);x<=Math.floor(hiX/cell);x++)for(let z=Math.floor(loZ/cell);z<=Math.floor(hiZ/cell);z++){const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(r);}
  }
 };
 const nearby=(x,z,margin=radius)=>{
  build();const found=new Set();
  for(let i=Math.floor((x-margin)/cell);i<=Math.floor((x+margin)/cell);i++)for(let j=Math.floor((z-margin)/cell);j<=Math.floor((z+margin)/cell);j++)for(const r of grid.get(key(i,j))||[])if(x+margin>=r.loX&&x-margin<=r.hiX&&z+margin>=r.loZ&&z-margin<=r.hiZ)found.add(r);
  return found;
 };
 function clip(poly,y,above){
  const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ina=above?a[1]>=y:a[1]<=y,inb=above?b[1]>=y:b[1]<=y;
   if(ina)out.push(a);if(ina!==inb){const f=(y-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*f,y,a[2]+(b[2]-a[2])*f]);}}
  return out;
 }
 function closePolygon(poly,x,z){
  let pos=false,neg=false,area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[2]-a[2],ux=x-a[0],uz=z-a[2],len=dx*dx+dz*dz;
   const t=len?Math.min(1,Math.max(0,(ux*dx+uz*dz)/len)):0;
   if((ux-t*dx)**2+(uz-t*dz)**2<=radius*radius)return true;
   const cross=dx*uz-dz*ux;pos||=cross>1e-7;neg||=cross< -1e-7;area+=a[0]*b[2]-b[0]*a[2];
  }return Math.abs(area)>1e-8&&!(pos&&neg);
 }
 function touches(x,z,y,rs){
  const lo=y+.25,hi=y+2.0;queries++;
  for(const r of rs){if(x+radius<r.loX||x-radius>r.hiX||z+radius<r.loZ||z-radius>r.hiZ||hi<r.loY||lo>r.hiY)continue;
   const p=r.current?r.current():r.original;
   for(let i=0;i<p.length;i+=9){
    if(Math.max(p[i],p[i+3],p[i+6])<x-radius||Math.min(p[i],p[i+3],p[i+6])>x+radius||
     Math.max(p[i+2],p[i+5],p[i+8])<z-radius||Math.min(p[i+2],p[i+5],p[i+8])>z+radius||
     Math.max(p[i+1],p[i+4],p[i+7])<lo||Math.min(p[i+1],p[i+4],p[i+7])>hi)continue;
    const poly=clip(clip([[p[i],p[i+1],p[i+2]],[p[i+3],p[i+4],p[i+5]],[p[i+6],p[i+7],p[i+8]]],lo,true),hi,false);
    if(poly.length&&closePolygon(poly,x,z))return true;
   }
  }return false;
 }
 // Continuous swept sphere against the actual active triangle surface.
 // Distance segment/triangle = minimum of endpoint/triangle, segment/edge,
 // or intersection with triangle interior. AABB is only broad phase.
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,t)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sq=a=>dot(a,a),clamp=t=>Math.max(0,Math.min(1,t));
 const pointEdge=(p,a,b)=>{const d=sub(b,a),l=sq(d);return sq(sub(p,add(a,d,l?clamp(dot(sub(p,a),d)/l):0)));};
 function edgeEdge(a,b,c,d){
  const u=sub(b,a),v=sub(d,c),w=sub(a,c),A=sq(u),C=sq(v),B=dot(u,v),D=dot(u,w),E=dot(v,w),det=A*C-B*B;
  let q=Math.min(pointEdge(a,c,d),pointEdge(b,c,d),pointEdge(c,a,b),pointEdge(d,a,b));
  if(det>1e-14*A*C){const s=(B*E-C*D)/det,t=(A*E-B*D)/det;if(s>=0&&s<=1&&t>=0&&t<=1)q=Math.min(q,sq(sub(add(a,u,s),add(c,v,t))));}return q;
 }
 function inTriangle(p,a,b,c,n){return dot(cross(sub(b,a),sub(p,a)),n)>=-1e-12*sq(n)&&dot(cross(sub(c,b),sub(p,b)),n)>=-1e-12*sq(n)&&dot(cross(sub(a,c),sub(p,c)),n)>=-1e-12*sq(n);}
 function pointTri(p,a,b,c,n,nn){if(nn>0){const h=dot(sub(p,a),n),project=add(p,n,-h/nn);if(inTriangle(project,a,b,c,n))return h*h/nn;}return Math.min(pointEdge(p,a,b),pointEdge(p,b,c),pointEdge(p,c,a));}
 function sweepTri(p,q,a,b,c,r2,stationary){
  const n=cross(sub(b,a),sub(c,a)),nn=sq(n);
  if(stationary)return pointTri(p,a,b,c,n,nn)<=r2;
  if(nn>0){const h=dot(sub(p,a),n),k=dot(sub(q,a),n);if(h*k<=0&&h!==k&&inTriangle(add(p,sub(q,p),h/(h-k)),a,b,c,n))return true;}
  return pointTri(p,a,b,c,n,nn)<=r2||pointTri(q,a,b,c,n,nn)<=r2||edgeEdge(p,q,a,b)<=r2||edgeEdge(p,q,b,c)<=r2||edgeEdge(p,q,c,a)<=r2;
 }
 let sweeps=0,sweepBlocks=0,lastSweepFID=null,volumeBlocks=0,sectionScans=0,topologyChecks=0,stationarySweeps=0;
 function sweep(from,to,margin=.3){
  if(![...from,...to,margin].every(Number.isFinite)||margin<=0)return false;
  
  build();sweeps++;const stationary=from[0]===to[0]&&from[1]===to[1]&&from[2]===to[2],r2=margin*margin;if(stationary)stationarySweeps++;
  const lo=from.map((x,i)=>Math.min(x,to[i])-margin),hi=from.map((x,i)=>Math.max(x,to[i])+margin);
  if(lo[1]>worldHiY||hi[1]<worldLoY)return true;
  // For large sweeps scan indexed records, not every empty grid cell.
  const nx=Math.floor(hi[0]/cell)-Math.floor(lo[0]/cell)+1,nz=Math.floor(hi[2]/cell)-Math.floor(lo[2]/cell)+1;
  let rs=records;if(nx*nz<records.length){const set=new Set();for(let x=Math.floor(lo[0]/cell);x<=Math.floor(hi[0]/cell);x++)for(let z=Math.floor(lo[2]/cell);z<=Math.floor(hi[2]/cell);z++)for(const r of grid.get(key(x,z))||[])set.add(r);rs=set;}
  for(const r of rs){if(hi[0]<r.loX||lo[0]>r.hiX||hi[1]<r.loY||lo[1]>r.hiY||hi[2]<r.loZ||lo[2]>r.hiZ)continue;
   const p=r.current?r.current():r.original;
   for(let i=0;i<p.length;i+=9){let outside=false;for(let j=0;j<3;j++)if(Math.max(p[i+j],p[i+j+3],p[i+j+6])<lo[j]||Math.min(p[i+j],p[i+j+3],p[i+j+6])>hi[j]){outside=true;break;}if(outside)continue;
    const a=[p[i],p[i+1],p[i+2]],b=[p[i+3],p[i+4],p[i+5]],c=[p[i+6],p[i+7],p[i+8]];
    if(sweepTri(from,to,a,b,c,r2,stationary)){sweepBlocks++;lastSweepFID=r.id??null;return false;}
   }
  }
  if(inside(to[0],to[2],to[1]-1.03,nearby(to[0],to[2],margin))){sweepBlocks++;volumeBlocks++;lastSweepFID=null;return false;}
  return true;
 }

 // Conservative interior test: deduplicated ray intersections in FOUR
 // directions on the measured horizontal cross section, agreement required.
 function inside(x,z,y,rs){
  const h=y+1.03;
  for(const r of rs){if(x<=r.loX||x>=r.hiX||z<=r.loZ||z>=r.hiZ||h<r.loY||h>r.hiY)continue;
   sectionScans++;const hits=[[],[],[],[]],p=r.current?r.current():r.original,segments=[];let ambiguous=false;
   for(let i=0;i<p.length;i+=9){
    const seg=[],edges=[];
    for(let j=0;j<3;j++){const a=i+j*3,b=i+(j+1)%3*3,ay=p[a+1],by=p[b+1];if((ay>h)===(by>h))continue;const t=(h-ay)/(by-ay);if(ay===h||by===h)ambiguous=true;edges.push([a,b]);seg.push([p[a]+(p[b]-p[a])*t,p[a+2]+(p[b+2]-p[a+2])*t]);}
    if(seg.length!==2)continue;const [a,b]=seg;segments.push({a,b,edges});
    if((a[1]>z)!==(b[1]>z)){const v=a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);hits[v>x?0:1].push(v);}
    if((a[0]>x)!==(b[0]>x)){const v=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);hits[v>z?2:3].push(v);}
   }
   const odd=a=>{a.sort((a,b)=>a-b);let n=0,last=-Infinity;for(const v of a)if(v-last>1e-4){n++;last=v;}return n%2===1;};
   if(!hits.every(odd)||ambiguous)continue;
   topologyChecks++;const nodes=new Map(),pairs=new Set();
   const edgeKey=([a,b])=>{const ak=[p[a],p[a+1],p[a+2]].join(","),bk=[p[b],p[b+1],p[b+2]].join(",");return ak<bk?ak+"|"+bk:bk+"|"+ak;};
   for(const seg of segments){const [u,v]=seg.edges.map(edgeKey),k=u<v?u+";"+v:v+";"+u;if(u===v||pairs.has(k)){ambiguous=true;break;}pairs.add(k);nodes.set(u,(nodes.get(u)||0)+1);nodes.set(v,(nodes.get(v)||0)+1);seg.u=u;seg.v=v;}
   if(ambiguous||[...nodes.values()].some(n=>n!==2))continue;
   // Reject self-crossing / overlapping loops, including touching non-neighbour sections.
   const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   const on=(a,b,c)=>Math.abs(orient(a,b,c))<1e-8&&c[0]>=Math.min(a[0],b[0])-1e-8&&c[0]<=Math.max(a[0],b[0])+1e-8&&c[1]>=Math.min(a[1],b[1])-1e-8&&c[1]<=Math.max(a[1],b[1])+1e-8;
   for(let i=0;i<segments.length&&!ambiguous;i++)for(let j=i+1;j<segments.length;j++){const A=segments[i],B=segments[j];if(A.u===B.u||A.u===B.v||A.v===B.u||A.v===B.v)continue;const {a,b}=A,c=B.a,d=B.b;if(orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)){ambiguous=true;break;}}
   if(!ambiguous)return true;
  }return false;
 }
 function safe(x,z,height,interior=false){const y=height(x,z);if(!Number.isFinite(y))return false;const rs=nearby(x,z);return !touches(x,z,y,rs)&&(!interior||!inside(x,z,y,rs));}
 function spawn(x,z,height){
  if(safe(x,z,height,true))return{x,z};
  // Do not teleport far: choose the closest tested valid point within 12m,
  // otherwise keep the near-orbit mode and let the user pick a new location.
  for(let d=.5;d<=12;d+=.5){const n=Math.min(32,Math.max(8,Math.ceil(2*Math.PI*d/.5)));for(let i=0;i<n;i++){const a=i*2*Math.PI/n,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;if(safe(u,v,height,true))return{x:u,z:v};}}
  return null;
 }
 // Ground movement uses the measured height field: cap the local grade at
 // 45 degrees and budget actual 3D walking distance, not horizontal distance.
 // Check both halves of every short step (including sliding components).
 function terrainStep(x,z,dx,dz,height){
  const len=Math.hypot(dx,dz);if(len<1e-8)return null;
  const y=height(x,z),mid=height(x+dx*.5,z+dz*.5),end=height(x+dx,z+dz);
  if(![y,mid,end].every(Number.isFinite))return null;
  const half=len*.5,first=(mid-y)/half,second=(end-mid)/half;
  if(Math.max(Math.abs(first),Math.abs(second))>1+1e-6)return null;
  const distance=Math.hypot(half,mid-y)+Math.hypot(half,end-mid);
  const f=Math.min(1,len/distance),nx=x+dx*f,nz=z+dz*f;
  // A shortened step can cross a triangle edge: recheck its local grade.
  const sy=height(nx,nz),sm=height((nx+x)*.5,(nz+z)*.5);
  if(!Number.isFinite(sy)||!Number.isFinite(sm)||Math.max(Math.abs(sm-y),Math.abs(sy-sm))>half*f+1e-6)return null;
  return{x:nx,z:nz,y:sy};
 }
 function move(x,z,dx,dz,height,eyeMargin=.295){
  if(![x,z,dx,dz,eyeMargin].every(Number.isFinite)||eyeMargin<.295)return{x,z};
  const len=Math.hypot(dx,dz);if(!len)return{x,z};
  // Bounded subdivisions, shorter than collision radius, prevent tunnelling.
  const capped=Math.min(40,len),n=Math.ceil(capped/.12),sx=dx/len*capped/n,sz=dz/len*capped/n;
  const attempt=(ax,az)=>{
   const step=terrainStep(x,z,ax,az,height);
   if(!step){terrainBlocks++;return false;}
   const rs=nearby(step.x,step.z);if(touches(step.x,step.z,step.y,rs)){blocks++;return false;}if(inside(step.x,step.z,step.y,rs)){blocks++;volumeBlocks++;return false;}if(!sweep([x,height(x,z)+1.7,z],[step.x,step.y+1.7,step.z],eyeMargin)){blocks++;return false;}
   x=step.x;z=step.z;return true;
  };
  for(let i=0;i<n;i++){
   const prevX=x,prevZ=z;
   if(attempt(sx,sz))continue;
   // Slide along a wall or an accessible terrain contour. No height snapping.
   if(sx&&sz){attempt(sx,0);attempt(0,sz);}
   if(x===prevX&&z===prevZ)break;
  }return{x,z};
 }
 function inspectPose(pos){
  if(!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isFinite))return null;
  const [x,y,z]=pos;let nearest=null,best=Infinity;for(const r of nearby(x,z,30)){
   const p=r.current?r.current():r.original;for(let i=0;i<p.length;i+=9){const a=[p[i],p[i+1],p[i+2]],b=[p[i+3],p[i+4],p[i+5]],c=[p[i+6],p[i+7],p[i+8]],n=cross(sub(b,a),sub(c,a)),d=pointTri(pos,a,b,c,n,sq(n));if(d<best){best=d;nearest={fid:r.id??null,distance:Math.sqrt(d)};}}
  }return {position:pos,nearest,closedSection:inside(x,z,y-1.03,nearby(x,z)),lastSweepFID};
 }
 return{move,spawn,safe,sweep,inspectPose,stats:()=>({indexed:records.length,cells:grid?.size??0,queries,blocks,terrainBlocks,sweeps,sweepBlocks,lastSweepFID,volumeBlocks,sectionScans,topologyChecks,stationarySweeps})};
}
