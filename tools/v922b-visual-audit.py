"""Offline evidence atlas: original WKB triangles, native 2 m terrain, exact sections.
No geometry modification. Python 3 + NumPy + Matplotlib + Pillow.
"""
import argparse, csv, hashlib, json, math
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection, PolyCollection
from matplotlib.ticker import MaxNLocator
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
from PIL import Image, ImageOps, ImageDraw
p=argparse.ArgumentParser()
for a in ['runtime','audit','source','contact','out']:p.add_argument(a,type=Path)
a=p.parse_args(); a.out.mkdir(parents=True,exist_ok=True); (a.out/'images').mkdir(exist_ok=True)
read=lambda p:json.loads(p.read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
idx=read(a.runtime/'render/render-index.json'); manifest=read(a.runtime/'terrain/manifest.json')
known=read(Path(__file__).with_name('v921c-manifest.json'))
for name,h in known.items():assert sha(a.runtime/name)==h,name
E,N,H=idx['origin']; x0,z0=2681001-E,N-1227999
grid=np.empty((2500,2500),dtype=np.float32)
for k in range(100):
 f=a.runtime/'terrain'/f'{k}.bin';assert sha(f)==manifest['tiles'][f'{k}.bin']['sha256']
 grid[k//10*250:k//10*250+250,k%10*250:k%10*250+250]=np.fromfile(f,dtype='<f4').reshape(250,250)
grid=(grid.astype(np.float64)-H).astype(np.float32).astype(np.float64)
def height(x,z):
 u=(np.asarray(x)-x0)/2;v=(np.asarray(z)-z0)/2
 i=np.clip(np.floor(u).astype(int),0,2498);j=np.clip(np.floor(v).astype(int),0,2498);u=u-i;v=v-j
 A,B,C,D=grid[j,i],grid[j+1,i],grid[j,i+1],grid[j+1,i+1]
 return np.where(u+v<=1,A*(1-u-v)+B*v+C*u,B*(1-u)+C*(1-v)+D*(u+v-1))
def section(tris,axis,fixed):
 # axis is horizontal coordinate along section; other horizontal coordinate fixed
 other=2-axis; out=[]
 for tri in tris:
  d=tri[:,other]-fixed; pts=[]
  for j,k in [(0,1),(1,2),(2,0)]:
   if abs(d[j])<=1e-8:pts.append(tri[j,[axis,1]])
   if d[j]*d[k]<0:
    q=tri[j]+d[j]/(d[j]-d[k])*(tri[k]-tri[j]);pts.append(q[[axis,1]])
  unique=[]
  for q in pts:
   if not any(np.max(np.abs(q-r))<1e-8 for r in unique):unique.append(q)
  if len(unique)==1:out.append(np.array([unique[0],unique[0]]))
  elif len(unique)==2:out.append(np.array(unique))
  elif len(unique)==3:
   out.extend(np.array([unique[j],unique[k]]) for j,k in [(0,1),(1,2),(2,0)])
 return out
def section_lower(lines,t):
 values=[]
 for v,w in lines:
  if min(v[0],w[0])-1e-8<=t<=max(v[0],w[0])+1e-8:
   if abs(w[0]-v[0])<1e-8:values.extend([v[1],w[1]])
   else:values.append(v[1]+(t-v[0])*(w[1]-v[1])/(w[0]-v[0]))
 return min(values,default=float('inf'))
def terrain_profile(axis,fixed,lo,hi):
 origin=x0 if axis==0 else z0;other=z0 if axis==0 else x0
 frac=((fixed-other)/2)%1
 k=np.arange(math.floor((lo-origin)/2)-1,math.ceil((hi-origin)/2)+2)
 samples=np.unique(np.r_[lo,hi,origin+2*k,origin+2*(k+1-frac)])
 samples=samples[(samples>=lo)&(samples<=hi)]
 return samples,height(samples,fixed) if axis==0 else height(fixed,samples)
# Synthetic fixtures: crossing, vertical and coplanar triangle, exact section minimum.
t=np.array([[[0,0,0],[2,2,0],[0,4,2]]],dtype=float)
assert abs(section_lower(section(t,0,1),0)-2)<1e-10
assert abs(section_lower(section(t,0,0),1)-1)<1e-10
t=np.array([[[0,0,0],[0,2,0],[0,1,2]]],dtype=float)
assert abs(section_lower(section(t,0,1),0)-.5)<1e-10
t=np.array([[[0,0,0],[2,2,0],[0,4,0]]],dtype=float)
assert abs(section_lower(section(t,0,0),1)-1)<1e-10
audit=read(a.audit); sources={r['fid']:r for r in read(a.source)['candidates']}; prior={r['fid']:r for r in read(a.contact)['rows']}
assert len(sources)==43
labels={'SOURCE_FULLY_ABOVE':('P1','Vollständig oberhalb'), 'SOURCE_FULLY_BELOW':('P1','Vollständig unterhalb'),'SOURCE_PERSISTENT_LOCAL_GAP':('P2','Lokaler Freiraum, stabil'),'SOURCE_EDGE_OR_NARROW_GAP':('P3','Rand / schmaler Freiraum')}
def fine_edge(tris,x,z):
 dd=np.arange(-15,16)*.01+.0037 # offset from original exact line
 xx,zz=np.meshgrid(x+dd,z+dd);low=np.full(xx.shape,np.inf)
 for A,B,C in tris:
  u=B-A;v=C-A;det=u[0]*v[2]-u[2]*v[0]
  if abs(det)<1e-10:continue
  dx=xx-A[0];dz=zz-A[2];a=(dx*v[2]-dz*v[0])/det;b=(u[0]*dz-u[2]*dx)/det
  mask=(a>=-1e-10)&(b>=-1e-10)&(a+b<=1+1e-10)
  low=np.minimum(low,np.where(mask,A[1]+a*u[1]+b*v[1],np.inf))
 finite=np.isfinite(low);g=low-height(xx,zz);pos=finite&(g>.25)
 return {'sampleCount':int(xx.size),'covered':int(finite.sum()),'positive':int(pos.sum()),'maxGap':round(float(g[pos].max()),6) if pos.any() else None,'spacingM':.01,'offsetM':.0037}
rows=[]
for r in sorted(audit['selected'],key=lambda r:(labels[r['classification']][0],-r['stable'],int(r['fid']))):
 fid=r['fid']; source=sources[fid];assert source['sourceWkbSha256']==idx['buildings'][fid]['sourceWkbSha256']
 tri=np.array(source['sourceTrianglesLocalDouble']); assert tri.shape==(source['triangles'],3,3)
 mn=tri.min(axis=(0,1));mx=tri.max(axis=(0,1));center=(mn+mx)/2; margin=4
 positive=[w for w in r['witnesses'] if w['sourceGap'] is not None and w['sourceGap']>.25]
 stable=[w for w in positive if w['positiveNeighbors']==9 and w['neighbors']==9]
 assert len(positive)==r['exactPositive'] and len(stable)==r['stable']
 if positive:
  w=max(stable or positive,key=lambda q:q['sourceGap']);x,z=w['x'],w['z']; gap=w['sourceGap'];witness='stabile Probe' if stable else 'Randprobe'
 else:
  x,_,z,_=prior[fid]['native']['maxPoint'];gap=None;witness='geringste Überdeckung (Render-Extremum)'
 ground=float(height(x,z)); sections=[section(tri,0,z),section(tri,2,x)]
 levels=[section_lower(lines,t) for lines,t in zip(sections,[x,z])]
 if gap is not None:
  assert all(math.isfinite(y) and abs(y-ground-gap)<.00002 for y in levels),(fid,levels,ground,gap)
 assert all(len(v)>0 for v in sections),fid
 # Validate interpolation between terrain breakpoints against direct terrain evaluation.
 profiles=[]
 for ax,fixed,lo,hi in [(0,z,mn[0]-margin,mx[0]+margin),(2,x,mn[2]-margin,mx[2]+margin)]:
  ts,ys=terrain_profile(ax,fixed,lo,hi);mid=(ts[:-1]+ts[1:])/2
  expected=height(mid,fixed) if ax==0 else height(fixed,mid)
  assert np.max(np.abs(expected-(ys[:-1]+ys[1:])/2))<1e-9
  profiles.append((ts,ys))
 # Terrain triangles in the same native tessellation; 3D overview is schematic, not browser screenshot.
 ix=np.arange(max(0,math.floor((mn[0]-margin-x0)/2)),min(2499,math.ceil((mx[0]+margin-x0)/2))+1)
 iz=np.arange(max(0,math.floor((mn[2]-margin-z0)/2)),min(2499,math.ceil((mx[2]+margin-z0)/2))+1)
 X,Z=np.meshgrid(x0+2*ix,z0+2*iz);Y=grid[np.ix_(iz,ix)]
 pts=np.stack((X,Z,Y+H),axis=-1); terrain=np.concatenate([np.stack((pts[:-1,:-1],pts[1:,:-1],pts[:-1,1:]),axis=2).reshape(-1,3,3),np.stack((pts[:-1,1:],pts[1:,:-1],pts[1:,1:]),axis=2).reshape(-1,3,3)])
 prio,label=labels[r['classification']];fine=fine_edge(tri,x,z) if prio=='P3' else None
 fig=plt.figure(figsize=(12,8),dpi=120,layout='constrained');fig.suptitle(f'FID {fid}  |  {prio} – {label}\n{len(positive)} positive Prüfpunkte · {len(stable)} stabil · Originalflächen vs. natives Gelände',fontsize=15,weight='bold')
 ax=fig.add_subplot(221,projection='3d')
 ax.add_collection3d(Poly3DCollection(terrain,facecolor='#7c9b70',edgecolor='#829c78',linewidth=.16,alpha=.42))
 g=tri[:,:,[0,2,1]].copy();g[:,:,2]+=H
 ax.add_collection3d(Poly3DCollection(g,facecolor='#dfc7a0',edgecolor='#665643',linewidth=.28,alpha=.92))
 ax.set(xlim=(X.min(),X.max()),ylim=(Z.min(),Z.max()),zlim=(min(Y.min(),mn[1])+H-1,max(Y.max(),mx[1])+H+1))
 ax.set_box_aspect([np.ptp(X),np.ptp(Z),max(Y.max(),mx[1])-min(Y.min(),mn[1])+2]);ax.view_init(elev=25,azim=-55)
 ax.set_title('3D · Gelände transparent');ax.set_xticks([]);ax.set_yticks([]);ax.zaxis.set_major_locator(MaxNLocator(4));ax.set_zlabel('m ü. M.',fontsize=8)
 ax=fig.add_subplot(222)
 ax.add_collection(PolyCollection(tri[:,:,[0,2]],facecolor='#d8d3c8',edgecolor='#8a8276',linewidth=.35,alpha=.45))
 if positive:ax.scatter([q['x'] for q in positive],[q['z'] for q in positive],s=12,c='#bb532a',label='>25 cm',zorder=4)
 if stable:ax.scatter([q['x'] for q in stable],[q['z'] for q in stable],s=9,c='#992839',label='3×3 stabil',zorder=5)
 ax.axvline(x,color='#316b97',lw=.85);ax.axhline(z,color='#316b97',lw=.85);ax.scatter([x],[z],s=45,marker='+',c='#124c7c',zorder=6)
 ax.set(xlim=(mn[0]-margin,mx[0]+margin),ylim=(mx[2]+margin,mn[2]-margin),aspect='equal',xlabel='Ost / lokal (m)',ylabel='Süd / lokal (m)',title='Draufsicht · Schnittlinien und Befunde')
 ax.xaxis.set_major_locator(MaxNLocator(4));ax.yaxis.set_major_locator(MaxNLocator(5))
 if positive:ax.legend(loc='best',fontsize=8)
 for idx2,(lines,(ts,ys),pos) in enumerate(zip(sections,profiles,[x,z]),start=3):
  ax=fig.add_subplot(2,2,idx2)
  ylo=min(float(ys.min()),mn[1])-1;yhi=max(float(ys.max()),mx[1])+1
  ax.fill_between(ts,ys+H,ylo+H,color='#a7bc94',alpha=.66);ax.plot(ts,ys+H,color='#496a41',lw=1.5,label='Gelände 2 m')
  seg=np.array(lines);seg[:,:,1]+=H;ax.add_collection(LineCollection(seg,colors='#82603f',linewidths=1.8,label='Originalhülle'))
  # Degenerate point intersections are represented explicitly.
  points=np.array([v[0] for v in lines if np.linalg.norm(v[0]-v[1])<1e-8])
  if len(points):ax.scatter(points[:,0],points[:,1]+H,s=7,c='#82603f')
  ax.axvline(pos,color='#316b97',ls=':',lw=1)
  if gap is not None:
   ax.plot([pos,pos],[ground+H,levels[idx2-3]+H],color='#b12d29',lw=2.7,marker='o',ms=3,label=f'Freiraum {gap:.2f} m')
  ax.set(xlim=(ts[0],ts[-1]),ylim=(ylo+H,yhi+H),aspect='equal',xlabel=('Ost' if idx2==3 else 'Süd')+' / lokal (m)',ylabel='m ü. M.',title=('West–Ost' if idx2==3 else 'Nord–Süd')+' · '+witness);ax.xaxis.set_major_locator(MaxNLocator(4));ax.yaxis.set_major_locator(MaxNLocator(5));ax.legend(loc='best',fontsize=7)
 file=a.out/'images'/f'{fid}.png';fig.savefig(file);plt.close(fig)
 rows.append({'fid':fid,'priority':prio,'classification':r['classification'],'description':label,'positive':len(positive),'stable':len(stable),'sourceMin':r['sourceNativeMin'],'sourceMax':r['sourceNativeMax'],'strictCrossings':r['sourceStrictCrossings'],'witnessType':witness,'witnessE':round(x+E,6),'witnessN':round(N-z,6),'witnessGap':gap,'sectionLowerGaps':[round(y-ground,6) if math.isfinite(y) else None for y in levels],'image':f'images/{fid}.png','imageSha256':sha(file),'fineEdge':fine,'repairAuthorized':False})
 print(fid,prio,label,flush=True)
assert len(rows)==43 and len({r['fid'] for r in rows})==43
(a.out/'cases.json').write_text(json.dumps(rows,indent=2)+'\n')
with (a.out/'cases.csv').open('w') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
# Contact sheets for inspection of every generated page.
for i in range(0,len(rows),6):
 subset=rows[i:i+6]; sheet=Image.new('RGB',(1440,480*math.ceil(len(subset)/2)), '#fff')
 for n,r in enumerate(subset):
  im=Image.open(a.out/r['image']).convert('RGB');im.thumbnail((720,480));sheet.paste(im,(n%2*720,n//2*480))
 sheet.save(a.out/f'contact-{i//6+1:02}.jpg',quality=90)
print('PASS: 43 atlas pages; exact witness cross-sections and piecewise terrain interpolation verified.')
