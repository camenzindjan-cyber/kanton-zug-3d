"""Read-only border diagnostics and combined identity audit. Never clip/repair source meshes."""
import argparse,csv,gzip,hashlib,importlib.util,json,math,tempfile
from pathlib import Path
from osgeo import gdal,ogr
def mod(name,file):
 s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file));m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
sc=mod('scope','v924a-scope.py');v=mod('val','v923c-validate.py')
def req(c,m):
 if not c:raise ValueError(m)
def projected_faces(g):
 name=g.GetGeometryName()
 if name in ('TIN','MULTIPOLYGON'):
  for i in range(g.GetGeometryCount()):yield from projected_faces(g.GetGeometryRef(i))
 elif name in ('POLYGON','TRIANGLE'):
  p=ogr.Geometry(ogr.wkbPolygon);points=ogr.Geometry(ogr.wkbMultiPoint);unique=set()
  for i in range(g.GetGeometryCount()):
   r=ogr.Geometry(ogr.wkbLinearRing);ring=g.GetGeometryRef(i)
   for j in range(ring.GetPointCount()):
    x,y,_=ring.GetPoint(j);req(math.isfinite(x) and math.isfinite(y),'nonfinite projection')
    r.AddPoint_2D(x,y)
    if (x,y) not in unique:
     unique.add((x,y));pt=ogr.Geometry(ogr.wkbPoint);pt.AddPoint_2D(x,y);points.AddGeometry(pt)
   r.CloseRings();p.AddGeometry(r)
  req(unique,'empty projected face')
  # A triangle's orthogonal projection is exactly the convex hull of its three
  # projected vertices, including line and point cases. No zero-area threshold.
  # Invalid non-triangular polygons use an enclosing hull only for conservative
  # inside/outside proofs; hull contact is NOT proof of a true crossing.
  if name=='TRIANGLE':
   req(g.GetGeometryCount()==1 and g.GetGeometryRef(0).GetPointCount()==4,'triangle ring')
   hull=points.ConvexHull();req(hull is not None and not hull.IsEmpty() and hull.IsValid(),'invalid triangle hull')
   yield hull,False
  elif p.IsValid() and p.GetArea()>0:yield p,False
  else:
   hull=points.ConvexHull();req(hull is not None and not hull.IsEmpty() and hull.IsValid(),'invalid polygon hull')
   yield hull,hull.GetDimension()==2
 else:raise ValueError('unsupported projected type '+name)
def relation(g,poly):
 try:
  fs=list(projected_faces(g));req(fs,'empty projected surface')
  border=poly.Boundary();inside=outside=touch=uncertain=exactcontact=0;fallback=0
  for f,conservative in fs:
   fallback+=int(conservative)
   if not poly.Intersects(f):outside+=1
   elif poly.Contains(f) and not border.Intersects(f):inside+=1
   else:
    touch+=1
    if conservative:uncertain+=1
    else:exactcontact+=1
  if inside==len(fs):state='all_projected_faces_inside'
  elif outside==len(fs):state='all_projected_faces_outside'
  elif exactcontact or (inside and outside):state='boundary_contact_or_crossing_review'
  else:state='projection_uncertain_review'
  return {'status':state,'projectedFaceParts':len(fs),'insideParts':inside,'outsideParts':outside,'contactOrCrossingParts':touch,'conservativeHullParts':fallback,'uncertainContactParts':uncertain,'exactContactParts':exactcontact}
 except Exception as e:return {'status':'projection_uncertain_review','error':str(e)}
def main():
 p=argparse.ArgumentParser()
 for n in ['a','c','scope','out']:p.add_argument(n,type=Path)
 x=p.parse_args();x.out.mkdir(parents=True,exist_ok=True);rd=lambda f:json.loads(f.read_text())
 b=rd(x.scope/'summary.json');req(v.digest(x.scope/'boundary-original.zip')==b['boundarySha256'],'boundary hash mismatch')
 with tempfile.TemporaryDirectory() as t:poly,_,_=sc.boundary(sc.unpack_boundary(x.scope/'boundary-original.zip',Path(t)))
 req(bytes(poly.ExportToIsoWkb())==(x.scope/'boundary-planar.wkb').read_bytes(),'boundary bytes mismatch')
 scope={}
 for r in (x.scope/'building-scope.csv',x.c/'building-scope.csv'):
  with r.open() as f:
   for row in csv.DictReader(f):
    k=(row['tile'],int(row['fid']));req(k not in scope,'duplicate scope ID');scope[k]=row
 seen=set();hashes={};duplicates=[];details=[];counts={'inside_bbox':0,'outside_bbox':0,'boundary_review':0};total=0;tiles=set()
 with (x.out/'combined-object-scope.csv').open('w',newline='') as f:
  wr=csv.writer(f);wr.writerow(['tile','fid','bboxClassification','wkbSha256','borderStatus'])
  for root in (x.a,x.c):
   report=rd(root/'report.json')
   for r in report['tiles']:
    tile=r['tile'];req(tile not in tiles and r['status']=='verified_original_extraction','tile status');tiles.add(tile)
    p=root/'wkb'/(tile+'.jsonl.gz');req(v.digest(p)==r['wkbSha256'],'WKB stream hash');count=0
    with gzip.open(p,'rt') as src:
     for line in src:
      a=json.loads(line);k=(tile,a['fid']);w=bytes.fromhex(a['wkb_hex']);h=hashlib.sha256(w).hexdigest()
      req(k not in seen and k in scope and a['tile']==tile and a['sourceArchiveSha256']==r['rawSha256'] and h==a['wkbSha256']==scope[k]['wkbSha256'],'identity/hash')
      seen.add(k);count+=1;state=scope[k]['bboxClassification'];counts[state]+=1;bs=''
      if h in hashes:duplicates.append({'first':hashes[h],'other':k,'sha256':h})
      else:hashes[h]=k
      if state=='boundary_review':
       g=ogr.CreateGeometryFromWkb(w);req(g is not None,'missing WKB');z=relation(g,poly);details.append(dict(z,tile=tile,fid=a['fid'],wkbSha256=h));bs=z['status']
      wr.writerow([tile,a['fid'],state,h,bs])
    req(count==r['extracted'],'count discrepancy');total+=count
 req(seen==set(scope) and len(tiles)==30 and total==38676 and counts=={'inside_bbox':24700,'outside_bbox':13965,'boundary_review':11},'combined totals')
 summary={'version':'V9.24-E','sourceTiles':len(tiles),'features':total,'bboxScope':counts,'exactRepeatedWkbHashes':duplicates,'borderCases':details,'geometryChanged':False,'coverageCertified':False,'releaseAllowed':False}
 (x.out/'report.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
if __name__=='__main__':gdal.UseExceptions();ogr.UseExceptions();main()
