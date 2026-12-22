"""Source-traceable indexed GPU render derivation. No source WKB edits."""
import argparse,ctypes as C,ctypes.util,gzip,hashlib,json,math,struct
from collections import Counter
from pathlib import Path
import numpy as np
from osgeo import gdal,ogr
TOL=0.0005 # maximum component roundtrip error, metres, render only
PLANAR=0.000001 # planar face numerical tolerance, metres
def req(c,m):
 if not c:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):return json.loads(p.read_text())
class CDT:
 """Minimal owned GEOS C API binding, WKB in/out; no coordinate mutation."""
 def __init__(self):
  self.lib=C.CDLL(ctypes.util.find_library('geos_c'));P=C.c_void_p;S=C.c_size_t
  def bind(n,ret,args):
   f=getattr(self.lib,n);f.restype=ret;f.argtypes=args;return f
  self.init=bind('GEOS_init_r',P,[]);self.finish=bind('GEOS_finish_r',None,[P])
  self.reader=bind('GEOSWKBReader_create_r',P,[P]);self.reader_destroy=bind('GEOSWKBReader_destroy_r',None,[P,P])
  self.parse=bind('GEOSWKBReader_read_r',P,[P,P,P,S]);self.destroy=bind('GEOSGeom_destroy_r',None,[P,P])
  self.triangulate=bind('GEOSConstrainedDelaunayTriangulation_r',P,[P,P])
  self.writer=bind('GEOSWKBWriter_create_r',P,[P]);self.writer_destroy=bind('GEOSWKBWriter_destroy_r',None,[P,P])
  self.write=bind('GEOSWKBWriter_write_r',P,[P,P,P,C.POINTER(S)]);self.free=bind('GEOSFree_r',None,[P,P])
  self.ctx=self.init();req(self.ctx,'GEOS context')
 def close(self):
  if self.ctx:self.finish(self.ctx);self.ctx=None
 def __call__(self,p):
  ctx=self.ctx;rd=wr=g=tri=out=None
  try:
   rd=self.reader(ctx);wr=self.writer(ctx);req(rd and wr,'GEOS WKB I/O')
   raw=bytes(p.ExportToWkb());buf=C.create_string_buffer(raw);g=self.parse(ctx,rd,buf,len(raw));req(g,'GEOS parse')
   tri=self.triangulate(ctx,g);req(tri,'GEOS constrained triangulation failed')
   n=C.c_size_t();out=self.write(ctx,wr,tri,C.byref(n));req(out and n.value,'GEOS output')
   r=ogr.CreateGeometryFromWkb(C.string_at(out,n.value));req(r is not None,'CDT WKB');return r
  finally:
   if out:self.free(ctx,out)
   if tri:self.destroy(ctx,tri)
   if g:self.destroy(ctx,g)
   if wr:self.writer_destroy(ctx,wr)
   if rd:self.reader_destroy(ctx,rd)
def ring_points(r):
 p=[tuple(r.GetPoint(i)) for i in range(r.GetPointCount())]
 req(len(p)>=4 and p[0]==p[-1] and all(len(x)==3 and all(map(math.isfinite,x)) for x in p),'invalid 3D ring')
 return p[:-1]
def signed_area(r):
 return sum(x[0]*y[1]-x[1]*y[0] for x,y in zip(r,r[1:]+r[:1]))/2
def edge(a,b):return tuple(sorted((a,b)))
def polygon_triangles(g,cdt):
 rings=[ring_points(g.GetGeometryRef(i)) for i in range(g.GetGeometryCount())];req(rings,'empty polygon')
 if len(rings)==1 and len(rings[0])==3:return [tuple(rings[0])],0.0
 pts=np.array(rings[0],dtype=np.float64);o=pts[0];d=pts-o
 n=np.cross(d,np.roll(d,-1,axis=0)).sum(axis=0);norm=np.linalg.norm(n);req(norm>0,'zero-area polygon')
 unit=n/norm;error=max(float(np.max(np.abs((np.array(r)-o)@unit))) for r in rings);req(error<=PLANAR,f'nonplanar source polygon {error:.9g} m')
 drop=int(np.argmax(np.abs(n)));axes=[i for i in range(3) if i!=drop];lookup={};p=ogr.Geometry(ogr.wkbPolygon);expected=Counter();outer=None
 for r in rings:
  xy=[];rr=ogr.Geometry(ogr.wkbLinearRing)
  for v in r:
   q=tuple(float(v[i]-o[i]) for i in axes)
   req(q not in lookup or lookup[q]==v,'ambiguous projected vertex');lookup[q]=v;xy.append(q);rr.AddPoint_2D(*q)
  rr.CloseRings();p.AddGeometry(rr)
  for a,b in zip(xy,xy[1:]+xy[:1]):
   req(a!=b,'zero-length polygon ring edge');expected[edge(a,b)]+=1
  if outer is None:outer=signed_area(xy)
 req(outer and p.IsValid() and p.GetArea()>0,'invalid projected polygon')
 t=cdt(p);req(t.GetGeometryName() in ('GEOMETRYCOLLECTION','MULTIPOLYGON'),'unexpected CDT result')
 triangles=[];ed=Counter();union=ogr.Geometry(ogr.wkbMultiPolygon);areas=0
 for i in range(t.GetGeometryCount()):
  f=t.GetGeometryRef(i);req(f.GetGeometryName()=='POLYGON' and f.GetGeometryCount()==1,'CDT triangle type')
  rr=f.GetGeometryRef(0);req(rr.GetPointCount()==4,'CDT nontriangle')
  xy=[tuple(rr.GetPoint_2D(j)) for j in range(3)]
  req(all(q in lookup for q in xy),'CDT invented vertex')
  area=signed_area(xy);req(area!=0,'CDT degenerate triangle')
  if (area>0)!=(outer>0):xy[1],xy[2]=xy[2],xy[1]
  for a,b in zip(xy,xy[1:]+xy[:1]):ed[edge(a,b)]+=1
  triangles.append(tuple(lookup[q] for q in xy));union.AddGeometry(f);areas+=abs(area)
 req(triangles and all(c in (1,2) for c in ed.values()),'CDT edge multiplicity')
 req(Counter({k:c for k,c in ed.items() if c==1})==expected,'CDT boundary edge mismatch')
 coverage=union.UnionCascaded();req(coverage is not None,'CDT union')
 diff=coverage.SymDifference(p);req(diff is not None and diff.IsEmpty() and abs(areas-p.GetArea())<=max(1.e-9,p.GetArea()*1.e-12),'CDT area/coverage mismatch')
 return triangles,error
def triangles(g,cdt):
 name=g.GetGeometryName()
 if name=='TIN':
  out=[]
  for i in range(g.GetGeometryCount()):
   t=g.GetGeometryRef(i);req(t.GetGeometryName()=='TRIANGLE' and t.GetGeometryCount()==1,'TIN component')
   pts=ring_points(t.GetGeometryRef(0));req(len(pts)==3,'triangle vertices');out.append(tuple(pts))
  return out,0.0
 if name=='MULTIPOLYGON':
  out=[];error=0
  for i in range(g.GetGeometryCount()):
   a,b=polygon_triangles(g.GetGeometryRef(i),cdt);out+=a;error=max(error,b)
  return out,error
 raise ValueError('unsupported source geometry '+name)
def render(g,origin,cdt):
 tris,planarity=triangles(g,cdt);req(tris,'empty triangle set')
 vertices=[];lookup={};indices=[]
 for t in tris:
  for p in t:
   if p not in lookup:lookup[p]=len(vertices);vertices.append(p)
   indices.append(lookup[p])
 orig=np.asarray(vertices,dtype=np.float64);offset=orig-np.array(origin)
 xyz=offset[:,[0,2,1]].copy();xyz[:,2]*=-1;pos=xyz.astype('<f4')
 restored=pos.astype(np.float64)[:,[0,2,1]];restored[:,1]*=-1;restored+=np.array(origin)
 err=float(np.max(np.abs(orig-restored)));req(err<=TOL,'render precision exceeds tolerance')
 ix=np.asarray(indices,dtype='<u4');ids=ix.reshape(-1,3)
 # Preserve exact original face order and multiplicity; detect introduced collapses.
 x=orig[ids];y=pos.astype(np.float64)[ids]
 n=np.cross(x[:,1]-x[:,0],x[:,2]-x[:,0]);m=np.cross(y[:,1]-y[:,0],y[:,2]-y[:,0])
 old=np.any(n!=0,axis=1);new=np.any(m!=0,axis=1);req(not np.any(old&~new),'new degenerate face after float32 encoding');req(not np.any(~old&new),'new area on source-degenerate face')
 # Axis transform determinant +1; winding must not flip.
 nn=n[:,[0,2,1]].copy();nn[:,2]*=-1
 req(not np.any(old&new&(np.einsum('ij,ij->i',nn,m)<=0)),'render winding flipped')
 # Identity-index roundtrip independently checks original ordered triangle vertices.
 req(np.array_equal(orig[ids],np.asarray(tris,dtype=np.float64)),'index source face mismatch')
 return pos,ix,dict(triangles=len(tris),vertices=len(vertices),maxRoundtripErrorM=err,maxPlanarityErrorM=planarity,sourceDegenerateTriangles=int((~old).sum()))
def origin_for(name):
 base=name.removesuffix('.jsonl.gz');cell=base.rsplit('_',2)[1];e,n=map(int,cell.split('-'));return [e*1000+500,n*1000+500,500]
def main():
 p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('out',type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True);(a.out/'chunks').mkdir(exist_ok=True)
 m=read(a.input/'manifest.json');req(m['version']=='V9.25-A' and m['scopeCounts']=={'outside':13968,'inside':24704,'crossing_included':4,'review':0} and not m['geometryChanged'] and not m['releaseAllowed'],'staging gate')
 idxfile=a.input/'building-index.jsonl.gz';req(digest(idxfile)==m['buildingIndexSha256'],'stage index hash')
 expected={}
 with gzip.open(idxfile,'rt') as f:
  for line in f:
   row=json.loads(line);k=(row['tile'],row['fid']);req(k not in expected,'duplicate staged identity');expected[k]=row
 req(len(expected)==24708,'stage count');seen=set();manifest=[];blocked=[];totals=Counter();types=Counter();maxerr=maxplan=0.;cdt=CDT()
 try:
  for ch in m['chunks']:
   name=ch['name'];path=a.input/'chunks'/name;req(digest(path)==ch['sha256'],'staging shard hash');origin=origin_for(name);positions=[];indices=[];objects=[];nv=ni=0;count=0
   with gzip.open(path,'rt') as f:
    for line in f:
     r=json.loads(line);k=(r['tile'],r['fid']);w=bytes.fromhex(r['wkb_hex']);h=sha(w);req(k in expected and k not in seen and expected[k]['chunk']==name and h==r['wkbSha256']==expected[k]['wkbSha256'] and r['sourceArchiveSha256']==expected[k]['sourceSha256'],'source integrity')
     seen.add(k);count+=1;g=ogr.CreateGeometryFromWkb(w);req(g is not None and list(g.GetEnvelope3D())==expected[k]['boundsENH'],'source bbox mismatch');types[g.GetGeometryName()]+=1
     try:
      pos,ix,metrics=render(g,origin,cdt)
      req(nv+len(pos)<2**32,'index overflow')
      pi=pos.tobytes();ii=(ix+nv).astype('<u4').tobytes();positions.append(pi);indices.append(ii)
      objects.append(dict(tile=k[0],fid=k[1],wkbSha256=h,sourceArchiveSha256=r['sourceArchiveSha256'],boundsENH=expected[k]['boundsENH'],scope=expected[k]['status'],vertexOffset=nv,indexOffset=ni,**metrics))
      nv+=len(pos);ni+=len(ix);totals.update({'objects':1,'vertices':len(pos),'triangles':len(ix)//3,'sourceDegenerateTriangles':metrics['sourceDegenerateTriangles']})
      maxerr=max(maxerr,metrics['maxRoundtripErrorM']);maxplan=max(maxplan,metrics['maxPlanarityErrorM'])
     except (ValueError,RuntimeError) as e:blocked.append({'tile':k[0],'fid':k[1],'wkbSha256':h,'type':g.GetGeometryName(),'reason':str(e)})
   req(count==ch['objectCount'],'staging shard count')
   # Binary GPU representation: Float32 XYZ then Uint32 indices, little endian.
   blob=b''.join(positions+indices);dest=a.out/'chunks'/(name.removesuffix('.jsonl.gz')+'.bin');dest.write_bytes(blob)
   req(digest(dest)==sha(blob) and len(blob)==nv*12+ni*4,'written buffer integrity')
   pbuf=np.frombuffer(blob,dtype='<f4',count=nv*3);ibuf=np.frombuffer(blob,dtype='<u4',offset=nv*12)
   req(np.isfinite(pbuf).all() and (not ni or int(ibuf.max())<nv),'buffer bounds')
   for z in objects:
    q=ibuf[z['indexOffset']:z['indexOffset']+z['triangles']*3];req(len(q)==z['triangles']*3 and int(q.min())>=z['vertexOffset'] and int(q.max())<z['vertexOffset']+z['vertices'],'object index span')
   manifest.append({'sourceChunk':name,'name':dest.name,'sha256':sha(blob),'bytes':len(blob),'originENH':origin,'vertexCount':nv,'indexCount':ni,'indexByteOffset':nv*12,'objects':objects,'cells':ch['cells']})
   print(name,'objects',len(objects),'blocked',count-len(objects),flush=True)
 finally:cdt.close()
 req(seen==set(expected) and totals['objects']+len(blocked)==24708,'render inventory mismatch')
 summary={'version':'V9.25-C','sourceObjects':len(seen),'renderObjects':totals['objects'],'blockedObjects':len(blocked),'blockedReasons':dict(Counter(r['reason'] for r in blocked)),'blockedExamples':blocked[:10],'sourceTypes':dict(types),'triangles':totals['triangles'],'indexedVertices':totals['vertices'],'sourceDegenerateTriangles':totals['sourceDegenerateTriangles'],'maxRenderRoundtripErrorM':maxerr,'maxPolygonPlaneErrorM':maxplan,'renderBytes':sum(r['bytes'] for r in manifest),'nonIndexedPositionsBytes':totals['triangles']*36,'chunks':len(manifest),'originalGeometryChanged':False,'releaseAllowed':False,'browserTested':False}
 (a.out/'manifest.json').write_text(json.dumps(dict(summary,chunkRecords=manifest,sourceStageSha256=digest(a.input/'manifest.json'),cells=m['cells']),separators=(',',':'))+'\n')
 (a.out/'blocked.json').write_text(json.dumps(blocked,indent=2)+'\n');(a.out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
 return int(bool(blocked))
if __name__=='__main__':gdal.UseExceptions();ogr.UseExceptions();raise SystemExit(main())
