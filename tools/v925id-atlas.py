"""Exact source-double triangles vs native 2m detail surface; read-only atlas."""
import argparse,gzip,hashlib,html,importlib.util,json,math
from pathlib import Path
import numpy as np
from osgeo import ogr
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection,PolyCollection
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
from matplotlib.ticker import MaxNLocator
from PIL import Image
spec=importlib.util.spec_from_file_location('source',Path(__file__).with_name('v925ic-source-audit.py'))
source=importlib.util.module_from_spec(spec);spec.loader.exec_module(source)
read=source.read;require=source.require;digest=source.digest;sha=source.sha
def area(a,b,c):
 u=b-a;v=c-a;return float(u[0]*v[1]-u[1]*v[0])
def clip_clearance(s,t):
 # ENH coordinates relative to local origin. Clip by terrain triangle vertical planes.
 p=list(s);det=area(*t);require(det!=0,'degenerate terrain');sign=math.copysign(1,det)
 for j in range(3):
  if not p:return None
  a,b=t[j],t[(j+1)%3];out=[]
  for u,v in zip(p,p[1:]+p[:1]):
   du=sign*area(a,b,u);dv=sign*area(a,b,v);inside=du>=-1e-10;nextin=dv>=-1e-10
   if inside:out.append(u)
   if inside!=nextin:out.append(u+du/(du-dv)*(v-u))
  p=out
 if not p:return None
 a,b,c=t
 def gap(q):
  u=area(a,q,c)/det;v=area(a,b,q)/det;return q[2]-(a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]))
 vals=[gap(q) for q in p];i=int(np.argmin(vals));covered=sum(abs(area(p[0],p[i],p[i+1]))/2 for i in range(1,len(p)-1))
 return float(min(vals)),float(max(vals)),p[i],float(covered)
def section(tris,axis,fixed):
 other=1-axis;out=[]
 for tri in tris:
  d=tri[:,other]-fixed;pts=[]
  for j,k in ((0,1),(1,2),(2,0)):
   if abs(d[j])<1e-8:pts.append(tri[j,[axis,2]])
   if d[j]*d[k]<0:pts.append((tri[j]+d[j]/(d[j]-d[k])*(tri[k]-tri[j]))[[axis,2]])
  unique=[]
  for p in pts:
   if not any(np.max(np.abs(p-q))<1e-8 for q in unique):unique.append(p)
  if len(unique)==1:out.append([unique[0],unique[0]])
  elif len(unique)==2:out.append(unique)
  elif len(unique)==3:out.extend([[unique[j],unique[k]] for j,k in ((0,1),(1,2),(2,0))])
 return np.asarray(out,dtype=float).reshape(-1,2,2)
class NativeTerrain:
 def __init__(self,root):
  self.root=root;self.m=read(root/'manifest.json');require(self.m['version']=='V9.25-D' and self.m['tiles']==289 and not self.m['heightResampled'],'native terrain gate')
  self.by={t['key']:t for t in self.m['tileRecords']};self.cache={}
 def sample(self,e,n):
  require(e%2==1 and n%2==1,'native sample lattice');key=f'{e//1000}-{n//1000}'
  if key not in self.cache:
   t=self.by[key];d=t['detail'];b=(self.root/d['file']).read_bytes();require(len(b)==d['bytes']==1000000 and sha(b)==d['sha256'],'terrain tile checksum')
   a=np.empty((500,500),dtype='<f4')
   for row in d['blocks']:
    x,y=row['xOffset'],row['yOffset'];bb=b[row['offset']:row['offset']+row['bytes']];require(sha(bb)==row['sha256'],'terrain block hash');a[y:y+250,x:x+250]=np.frombuffer(bb,dtype='<f4').reshape(250,250)
   require(sha(a.tobytes())==t['nativeSampleSha256'] and np.isfinite(a).all(),'native height checksum');self.cache[key]=a
  a=self.cache[key];return float(a[(999-n%1000)//2,(e%1000-1)//2])
 def grid(self,b,origin,margin=4):
  # North indexed ascending in ENH, while F starts at north and indexes south.
  lo=2*math.floor((b[0]-margin-1)/2)+1;hi=2*math.ceil((b[1]+margin-1)/2)+1
  bot=2*math.floor((b[2]-margin-1)/2)+1;top=2*math.ceil((b[3]+margin-1)/2)+1
  es=np.arange(lo,hi+1,2);ns=np.arange(top,bot-1,-2)
  require(len(es)*len(ns)<=120000,'atlas patch larger than review budget')
  z=np.array([[self.sample(int(e),int(n)) for e in es] for n in ns]);E,N=np.meshgrid(es,ns)
  pts=np.stack((E,N,z),axis=-1)-origin
  # Exact V9.25-F tile, equal-native seam and corner diagonal.
  tris=np.stack((np.stack((pts[:-1,:-1],pts[1:,:-1],pts[:-1,1:]),axis=2),np.stack((pts[:-1,1:],pts[1:,:-1],pts[1:,1:]),axis=2)),axis=2)
  return pts,tris
def check_gap(tris,grid):
 nt,nx=grid.shape[:2];x0=grid[0,0,0,0,0];n0=grid[0,0,0,0,1];low=math.inf;high=-math.inf;witness=None;checked=0;area_error=0;hits=0
 for s in tris:
  xmin,ymin,_=s.min(axis=0);xmax,ymax,_=s.max(axis=0);x1=max(0,math.floor((xmin-x0)/2)-1);x2=min(nx-1,math.floor((xmax-x0)/2));y1=max(0,math.floor((n0-ymax)/2)-1);y2=min(nt-1,math.floor((n0-ymin)/2))
  covered=0;count=0
  for j in range(y1,y2+1):
   for i in range(x1,x2+1):
    for t in grid[j,i]:
     r=clip_clearance(s,t)
     if r is None:continue
     mn,mx,p,A=r;covered+=A;count+=1;hits+=1
     if mn<low:low=mn;witness=p.copy()
     high=max(high,mx)
  require(count>0,'source triangle without native terrain');checked+=1
  A=abs(area(*s))/2
  if A>1e-10:require(abs(covered-A)<=max(1e-6,A*1e-7),'source projected area incomplete');area_error=max(area_error,abs(covered-A))
 return low,high,witness,checked,area_error,hits
def lower(lines,coordinate):
 ys=[]
 for a,b in lines:
  if min(a[0],b[0])-1e-8<=coordinate<=max(a[0],b[0])+1e-8:
   if abs(a[0]-b[0])<1e-8:ys.extend([a[1],b[1]])
   else:ys.append(a[1]+(b[1]-a[1])*(coordinate-a[0])/(b[0]-a[0]))
 return float(min(ys,default=math.inf))
def draw(tris,terrain,pts,w,low,ground,origin,row,path):
 tf=terrain.reshape(-1,3,3);fig=plt.figure(figsize=(12,8),dpi=125,layout='constrained');flat=row['topologyClass']=='flat_source_surface'
 fig.suptitle(f"{row['tile']} · FID {row['fid']}  |  {'Flache Originalfläche' if flat else 'Kantengeschlossene Originalhülle'}\nMinimaler vertikaler Abstand: {low:.3f} m · Originaldaten unverändert",fontsize=16,weight='bold')
 ax=fig.add_subplot(221,projection='3d');ax.add_collection3d(Poly3DCollection(tf,facecolor='#809b70',edgecolor='#73896a',linewidth=.15,alpha=.45));ax.add_collection3d(Poly3DCollection(tris,facecolor='#d9b988',edgecolor='#775c3a',linewidth=.35,alpha=.95))
 ax.plot([w[0],w[0]],[w[1],w[1]],[ground,w[2]],color='#bf3f26',lw=2.2,marker='o',markersize=3)
 lo=pts.min(axis=(0,1));hi=pts.max(axis=(0,1));lo[2]=min(lo[2],tris[:,:,2].min())-.5;hi[2]=max(hi[2],tris[:,:,2].max())+.5
 ax.set(xlim=(lo[0],hi[0]),ylim=(lo[1],hi[1]),zlim=(lo[2],hi[2]));ax.set_box_aspect(hi-lo);ax.set_proj_type('ortho');ax.view_init(elev=23,azim=-55);ax.set_title('3D · Gelände transparent');ax.set_xlabel('Ost (m)');ax.set_ylabel('Nord (m)');ax.set_zlabel('Höhe lokal (m)');ax.zaxis.set_major_locator(MaxNLocator(4))
 ax=fig.add_subplot(222);ax.add_collection(PolyCollection(tris[:,:,:2],facecolor='#d9b988',edgecolor='#775c3a',linewidth=.4,alpha=.6));ax.axvline(w[0],color='#376b91',lw=1);ax.axhline(w[1],color='#376b91',lw=1);ax.scatter(*w[:2],c='#bf3f26',s=35,marker='+',zorder=5);ax.set(xlim=(lo[0],hi[0]),ylim=(lo[1],hi[1]),aspect='equal',xlabel='Ost (m)',ylabel='Nord (m)',title='Draufsicht · Schnitte am Minimalabstand')
 sections=[]
 for axis in (0,1):
  a=fig.add_subplot(223+axis);s=section(tris,axis,w[1-axis]);t=section(tf,axis,w[1-axis])
  sy=lower(s,w[axis]);ty=lower(t,w[axis]);require(math.isfinite(sy) and math.isfinite(ty) and abs(sy-ty-low)<2e-6,'section does not reproduce witness');sections.append(sy-ty)
  a.add_collection(LineCollection(t,colors='#58734a',linewidths=1.6,label='Natives Gelände'));a.add_collection(LineCollection(s,colors='#805c33',linewidths=2,label='Originalflächen'))
  for z in (s,t):
   dots=z[np.linalg.norm(z[:,0]-z[:,1],axis=1)<1e-8,0]
   if len(dots):a.scatter(dots[:,0],dots[:,1],s=6,c='#805c33')
  a.plot([w[axis]]*2,[ty,sy],color='#bf3f26',lw=2.4,marker='o',markersize=3,label=f'{low:.3f} m');a.set(xlim=(lo[axis],hi[axis]),ylim=(lo[2],hi[2]),aspect='equal',xlabel=('Ost' if axis==0 else 'Nord')+' (m)',ylabel='Höhe lokal (m)',title='West–Ost' if axis==0 else 'Süd–Nord');a.legend(fontsize=8);a.grid(alpha=.14)
 fig.supxlabel(f"Lokaler Ursprung LV95: E {origin[0]:.3f}, N {origin[1]:.3f}, H {origin[2]:.3f} m · Keine Höhenüberhöhung",fontsize=9)
 fig.savefig(path);plt.close(fig)
 with Image.open(path) as im:require(im.size==(1500,1000),'atlas dimensions');im.verify()
 return sections
def main(stage,terrain,audit,contact,out):
 a=read(audit);c=read(contact);require(a['version']=='V9.25-I-C' and len(a['rows'])==17 and not a['sourceModified'] and a['contactReportSha256']==digest(contact),'audit provenance')
 want={source.key(r):r for r in a['rows']};prior={source.key(r):r for r in c['rows']};m=read(stage/'manifest.json');idxp=stage/'building-index.jsonl.gz';require(digest(idxp)==m['buildingIndexSha256'],'index hash')
 with gzip.open(idxp,'rt') as f:idx={source.key(x):x for x in map(json.loads,f)}
 chunks={idx[k]['chunk'] for k in want};assert len(chunks)>0
 native=NativeTerrain(terrain);out.mkdir(parents=True,exist_ok=True);(out/'images').mkdir(exist_ok=True);rows=[];cdt=source.derive.CDT()
 try:
  for ch in m['chunks']:
   if ch['name'] not in chunks:continue
   p=stage/'chunks'/ch['name'];require(digest(p)==ch['sha256'],'source chunk hash')
   with gzip.open(p,'rt') as f:
    for r in map(json.loads,f):
     k=source.key(r)
     if k not in want:continue
     row=want[k];b=bytes.fromhex(r['wkb_hex']);require(sha(b)==row['wkbSha256']==prior[k]['wkbSha256']==idx[k]['wkbSha256'],'source hash')
     g=ogr.CreateGeometryFromWkb(b);bbox=list(g.GetEnvelope3D());require(bbox==idx[k]['boundsENH'],'source bounds')
     t,_=source.derive.triangles(g,cdt);require(len(t)==prior[k]['triangles'],'triangle count')
     origin=np.array([(bbox[0]+bbox[1])/2,(bbox[2]+bbox[3])/2,bbox[4]]);tri=np.asarray(t,dtype=float)-origin;pts,grid=native.grid(bbox,origin)
     low,high,w,checked,err,hits=check_gap(tri,grid);ground=w[2]-low
     slope=0.
     for q in grid.reshape(-1,3,3):
      n=np.cross(q[1]-q[0],q[2]-q[0]);slope=max(slope,float((abs(n[0])+abs(n[1]))/abs(n[2])))
     bound=(1+slope)*row['renderMaxRoundtripErrorM']+1e-5
     delta=abs(low-prior[k]['minimumVerticalGapM']);require(delta<=bound,'source/render min gap disagrees with precision bound')
     name=f"{k[0]}-{k[1]}.png";path=out/'images'/name
     sections=draw(tri,grid,pts,w,low,ground,origin,row,path)
     rows.append({'tile':k[0],'fid':k[1],'wkbSha256':row['wkbSha256'],'topologyClass':row['topologyClass'],'sourceDoubleMinimumGapM':low,'sourceDoubleMaximumGapM':high,'renderMinimumGapM':prior[k]['minimumVerticalGapM'],'sourceRenderGapDifferenceM':delta,'precisionBoundM':bound,'trianglesChecked':checked,'projectedAreaMaxErrorM2':err,'overlapIntersections':hits,'witnessENH':(w+origin).tolist(),'terrainHeightAtWitnessM':float(ground+origin[2]),'sectionGapsM':sections,'image':'images/'+name,'imageSha256':digest(path),'repairAuthorized':False})
     print(k,low,delta,flush=True)
 finally:cdt.close()
 require(len(rows)==17 and len({source.key(r) for r in rows})==17,'atlas coverage')
 rows.sort(key=lambda r:-r['sourceDoubleMinimumGapM'])
 report={'version':'V9.25-I-D','sourceRunId':51105397461,'terrainRunId':51111069513,'sourceAuditRunId':51127765867,'candidateCount':len(rows),'above25cm':sum(int(x['sourceDoubleMinimumGapM']>.25) for x in rows),'sourceGeometryChanged':False,'releaseAllowed':False,'visualization':'Orthographic 3D and exact 2D intersections at minimum clearance; isolated source object, native terrain only, no physical support determination.','rows':rows}
 (out/'atlas.json').write_text(json.dumps(report,indent=2)+'\n')
 cards=''.join(f'<article><h2>{html.escape(r["tile"])} · FID {r["fid"]} – {r["sourceDoubleMinimumGapM"]:.3f} m</h2><a href="{r["image"]}"><img src="{r["image"]}" alt="3D und Schnitte FID {r["fid"]}" loading="lazy"></a></article>' for r in rows)
 (out/'index.html').write_text('<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZUG3D V9.25-I-D Prüfatlas</title><style>body{font:16px system-ui;background:#eff1ec;color:#17271d;margin:16px auto;max-width:1100px;padding:0 12px}article{background:white;padding:12px;margin:14px 0;border-radius:12px}img{max-width:100%;height:auto}h2{font-size:1.15rem}</style><h1>V9.25-I-D · Prüfatlas</h1><p>17 Originalobjekte und natives 2-m-Gelände. Keine Geometrieänderung. Diagnose, kein Release.</p>'+cards+'</html>')
 for i in range(0,len(rows),6):
  subset=rows[i:i+6];sheet=Image.new('RGB',(1200,400*math.ceil(len(subset)/2)),'white')
  for k,r in enumerate(subset):
   with Image.open(out/r['image']) as im:sheet.paste(im.resize((600,400)),((k%2)*600,(k//2)*400))
  sheet.save(out/f'overview-{i//6+1}.jpg',quality=87)
 print(json.dumps(report,indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for name in ('stage','terrain','audit','contact','out'):p.add_argument(name,type=Path)
 a=p.parse_args();main(a.stage,a.terrain,a.audit,a.contact,a.out)
