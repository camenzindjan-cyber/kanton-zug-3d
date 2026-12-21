"""Measure lengths of the exact noncoplanar intersections reported by the audit."""
import gzip,hashlib,importlib.util,json,math,sys,zipfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('v8-mesh-audit.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
source,report,out=map(Path,sys.argv[1:4])
assert hashlib.sha256(source.read_bytes()).hexdigest()==m.EXPECTED_ZIP
r=json.loads(report.read_text())
assert r['source_zip_sha256']==m.EXPECTED_ZIP
flags={v['fid']:v for v in r['features'] if v['intersection_pairs']}
rows=[]
with zipfile.ZipFile(source) as z:
 for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
  fid=rec['fid']
  if fid not in flags:continue
  _,faces=m.parse(bytes.fromhex(rec['wkb_hex']));p,fs=m.integer_vertices(faces)
  den=max(c.as_integer_ratio()[1] for f in faces for v in f for c in v)
  for i,j,kind in flags[fid]['intersection_pairs']:
   if kind not in ('noncoplanar_crossing','noncoplanar_edge_contact'):continue
   t,u=[tuple(p[v] for v in fs[n]) for n in [i,j]]
   nt,nu=m.normal(t),m.normal(u);line=m.cross(nt,nu);axis=max(range(3),key=lambda k:abs(line[k]))
   assert m.intersect(t,u,nt,nu,set(t)&set(u))==kind
   d1=[m.dot(nt,m.sub(v,t[0])) for v in u];d2=[m.dot(nu,m.sub(v,u[0])) for v in t]
   a,b=m.section(t,d2,axis);c,d=m.section(u,d1,axis)
   length=float((min(b,d)-max(a,c))/den)*math.hypot(*line)/abs(line[axis])
   assert math.isfinite(length) and length>0
   rows.append({'fid':fid,'face_indices':[i,j],'kind':kind,'intersection_segment_m':length})
assert len(rows)==12
out.write_text(json.dumps({'source_zip_sha256':m.EXPECTED_ZIP,'audit_sha256':hashlib.sha256(report.read_bytes()).hexdigest(),'method':'exact rational interval, final Euclidean length rounded to binary64; not displacement or clearance','segments':rows},indent=2)+'\n')
