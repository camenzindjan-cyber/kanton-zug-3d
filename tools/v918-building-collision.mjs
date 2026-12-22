// Read-only collision against the rendered, measured building triangles.
// A 0.28m horizontal body radius, feet +0.25m to eye +0.15m.
// Building AABBs are broad phase ONLY: no invented walls or solid box colliders.
export function createBuildingCollision(entries,{radius=.28,cell=24}={}){
 let grid=null,records=[],queries=0,blocks=0,terrainBlocks=0;
 const key=(x,z)=>x+':'+z;
 const build=()=>{
  if(grid)return;grid=new Map();
  for(const entry of entries){
   const p=entry.original;let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity,loZ=Infinity,hiZ=-Infinity;
   for(let i=0;i<p.length;i+=3){loX=Math.min(loX,p[i]);hiX=Math.max(hiX,p[i]);loY=Math.min(loY,p[i+1]);hiY=Math.max(hiY,p[i+1]);loZ=Math.min(loZ,p[i+2]);hiZ=Math.max(hiZ,p[i+2]);}
   const r={...entry,loX,hiX,loY,hiY,loZ,hiZ};records.push(r);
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
  const lo=y+.25,hi=y+1.85;queries++;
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
 // Conservative interior test: deduplicated ray intersections in FOUR
 // directions on the measured horizontal cross section, agreement required.
 function inside(x,z,y,rs){
  const h=y+1.03;
  for(const r of rs){if(x<=r.loX||x>=r.hiX||z<=r.loZ||z>=r.hiZ||h<r.loY||h>r.hiY)continue;
   const hits=[[],[],[],[]],p=r.current?r.current():r.original;
   for(let i=0;i<p.length;i+=9){
    const seg=[];
    for(let j=0;j<3;j++){const a=i+j*3,b=i+(j+1)%3*3,ay=p[a+1],by=p[b+1];if((ay>h)===(by>h))continue;const t=(h-ay)/(by-ay);seg.push([p[a]+(p[b]-p[a])*t,p[a+2]+(p[b+2]-p[a+2])*t]);}
    if(seg.length!==2)continue;const [a,b]=seg;
    if((a[1]>z)!==(b[1]>z)){const v=a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);hits[v>x?0:1].push(v);}
    if((a[0]>x)!==(b[0]>x)){const v=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);hits[v>z?2:3].push(v);}
   }
   const odd=a=>{a.sort((a,b)=>a-b);let n=0,last=-Infinity;for(const v of a)if(v-last>1e-4){n++;last=v;}return n%2===1;};
   if(hits.every(odd))return true;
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
 function move(x,z,dx,dz,height){
  if(![x,z,dx,dz].every(Number.isFinite))return{x,z};
  const len=Math.hypot(dx,dz);if(!len)return{x,z};
  // Bounded subdivisions, shorter than collision radius, prevent tunnelling.
  const capped=Math.min(40,len),n=Math.ceil(capped/.12),sx=dx/len*capped/n,sz=dz/len*capped/n;
  const attempt=(ax,az)=>{
   const step=terrainStep(x,z,ax,az,height);
   if(!step){terrainBlocks++;return false;}
   if(touches(step.x,step.z,step.y,nearby(step.x,step.z))){blocks++;return false;}
   x=step.x;z=step.z;return true;
  };
  for(let i=0;i<n;i++){
   if(attempt(sx,sz))continue;
   // Slide along a wall or an accessible terrain contour. No height snapping.
   if(sx&&sz){attempt(sx,0);attempt(0,sz);}
  }return{x,z};
 }
 return{move,spawn,safe,stats:()=>({indexed:records.length,cells:grid?.size??0,queries,blocks,terrainBlocks})};
}
