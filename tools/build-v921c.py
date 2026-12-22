"""Local conforming 2m interior refinements for three known 20m terrain cells."""
import hashlib,json,sys,struct
from pathlib import Path
root=Path(sys.argv[1]);d=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
before=json.loads((d/'v921b-manifest.json').read_text());assert inventory()==before
def replace(p,a,b):
 s=p.read_text();assert s.count(a)==1,(p,a);p.write_text(s.replace(a,b))
p=root/'index.html';s=p.read_text();assert s.count('V9.21-B')==4;p.write_text(s.replace('V9.21-B','V9.21-C'))
# Derived values from the already approved native tiles; no fetching, no edits to measured inputs.
cells=[18285,24933,28689];data={};tiles={}
for c in cells:
 x0=c%250*10;y0=c//250*10;v=[]
 for y in range(y0,y0+11):
  for x in range(x0,x0+11):
   key=y//250*10+x//250
   if key not in tiles:tiles[key]=(root/'terrain'/f'{key}.bin').read_bytes()
   v.append(struct.unpack_from('<f',tiles[key],4*((y%250)*250+x%250))[0])
 data[str(c)]=v
module=(d/'v921c-local-template.mjs').read_text()+'\nconst heights='+json.dumps(data,separators=(',',':'))+';\nexport function localHeight(id,x,y){const i=x-id%250*10,j=y-Math.floor(id/250)*10;if(i<0||i>10||j<0||j>10)throw Error("Refinement out of bounds");return heights[id][j*11+i];}\n'
(root/'v921c-local-terrain.mjs').write_text(module)
p=root/'v8-streaming.mjs';replace(p,'// Exact native samples;','import {localPlan,localSampleCell,localHeight,localCellIds} from "./v921c-local-terrain.mjs";\n// Exact native samples;')
replace(p,'    const positions=new Float32Array((nx*ny+fans.size)*3),indices=new Uint32Array((nx-1)*(ny-1)*6+fans.size*6);','''    // Three native cells plus shared edge stitches in adjacent cells.
    // If a regular LOD axis splits the cell, use exact native triangles in its subcells.
    const specs=new Map(),localPatches=new Map(),extra=new Map(),vertexKey=(X,Y)=>Y*2500+X;let extraTriangles=0;
    // Search only three small 3x3 coarse-cell neighborhoods, not the global mesh.
    for(const cell of localCellIds){
      const cx=cell%250,cy=Math.floor(cell/250),x0=xs.indexOf((cx-1)*10),x1=xs.indexOf((cx+2)*10),y0=ys.indexOf((cy-1)*10),y1=ys.indexOf((cy+2)*10);
      if(x0<0||x1<0||y0<0||y1<0)throw Error("Missing local refinement neighborhood");
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const k=y*(nx-1)+x;if(specs.has(k))continue;const t=localPlan(xs[x],ys[y],xs[x+1],ys[y+1],fans.has(k));if(!t)continue;
      const fan=fans.get(k),mx=Math.floor((xs[x]+xs[x+1])/2),my=Math.floor((ys[y]+ys[y+1])/2);fans.delete(k);specs.set(k,t);extraTriangles+=t.length-2;
      for(const tri of t)for(const [X,Y] of tri){
        if((X===xs[x]||X===xs[x+1])&&(Y===ys[y]||Y===ys[y+1]))continue;
        const id=localSampleCell(X,Y),h=id!==null?localHeight(id,X,Y):X===mx&&Y===my?fan:undefined;if(!Number.isFinite(h))throw Error("Missing local terrain sample");
        const k=vertexKey(X,Y),old=extra.get(k);if(old&&old.h!==h)throw Error("Inconsistent shared height");if(!old)extra.set(k,{X,Y,h,index:-1});
      }
    }
    }
    const positions=new Float32Array((nx*ny+fans.size+extra.size)*3),indices=new Uint32Array((nx-1)*(ny-1)*6+fans.size*6+extraTriangles*3);''')
replace(p,'    for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){\n      const a=y*nx+x,bl=a+nx,tr=a+1,br=a+nx+1,id=y*(nx-1)+x;', """    for(const e of extra.values()){e.index=p/3;positions[p++]=2681001+2*e.X-origin[0];positions[p++]=e.h-origin[2];positions[p++]=-(1227999-2*e.Y-origin[1]);}
    for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
      const a=y*nx+x,bl=a+nx,tr=a+1,br=a+nx+1,id=y*(nx-1)+x;""")
replace(p,'      if(fans.has(id)){',"""      if(specs.has(id)){
        const t=specs.get(id),map=new Map([[vertexKey(xs[x],ys[y]),a],[vertexKey(xs[x],ys[y+1]),bl],[vertexKey(xs[x+1],ys[y]),tr],[vertexKey(xs[x+1],ys[y+1]),br]]);
        localPatches.set(id,{start:k,count:t.length});
        for(const tri of t)for(const [X,Y] of tri){const v=map.get(vertexKey(X,Y))??extra.get(vertexKey(X,Y))?.index;if(!Number.isInteger(v))throw Error("Missing shared vertex");indices[k++]=v;}
      }else if(fans.has(id)){""")
replace(p,'return {positions,indices,xs,ys,tiles:needed.size,fans:fans.size};','return {positions,indices,xs,ys,tiles:needed.size,fans:fans.size,localPatches};')
p=root/'near-camera.mjs';replace(p,'  const u=(rx-xs[i])','''  const patch=mesh.localPatches?.get(j*(nx-1)+i);
  if(patch){
   // Sample the actual indexed rendered triangles, not another interpolated surface.
   const I=mesh.indices,P=positions;
   for(let k=patch.start;k<patch.start+patch.count*3;k+=3){
    const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,ax=P[a],az=P[a+2],bx=P[b]-ax,bz=P[b+2]-az,cx=P[c]-ax,cz=P[c+2]-az,dx=x-ax,dz=z-az,det=bx*cz-bz*cx,u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
    if(u>=-1e-10&&v>=-1e-10&&u+v<=1+1e-10)return P[a+1]+u*(P[b+1]-P[a+1])+v*(P[c+1]-P[a+1]);
   }
   return null;
  }
  const u=(rx-xs[i])''')
after=inventory();assert set(after)-set(before)=={'v921c-local-terrain.mjs'} and {k for k in before if before[k]!=after[k]}=={'index.html','v8-streaming.mjs','near-camera.mjs'}
if '--record' in sys.argv:(d/'v921c-manifest.json').write_text(json.dumps(after,indent=2,sort_keys=True)+'\n')
else:assert after==json.loads((d/'v921c-manifest.json').read_text())
print('PASS: 118 baseline files unchanged, 363 existing native samples, three local cells, no external sources or changed measurements')
