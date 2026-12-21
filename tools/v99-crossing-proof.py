"""Read-only rational witness for unavoidable non-manifold support in blocked WKB solids."""
import argparse,gzip,hashlib,importlib.util,json,math,zipfile
from fractions import Fraction as F
from pathlib import Path
here=Path(__file__).resolve().parent
p=here/'v8-mesh-audit.py'
spec=importlib.util.spec_from_file_location('audit',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def rational(t):return tuple(tuple(F(x) for x in p) for p in t)
def project(p,k):return tuple(x for i,x in enumerate(p) if i!=k)
def section(t,n,p):
    ds=[m.dot(n,m.sub(v,p)) for v in t];out={v for v,d in zip(t,ds) if d==0}
    for i,j in ((0,1),(1,2),(2,0)):
        if ds[i]*ds[j]<0:out.add(tuple((a*ds[j]-b*ds[i])/(ds[j]-ds[i]) for a,b in zip(t[i],t[j])))
    return sorted(out)
def locus(t,u):
    nt,nu=m.normal(t),m.normal(u);line=m.cross(nt,nu);assert any(line)
    k=max(range(3),key=lambda i:abs(line[i]));a=section(t,nu,u[0]);b=section(u,nt,t[0])
    assert a and b
    lo=max(min(p[k] for p in a),min(p[k] for p in b));hi=min(max(p[k] for p in a),max(p[k] for p in b))
    assert lo<hi
    p=a[0]
    return [tuple(x+(q-p[k])*v/line[k] for x,v in zip(p,line)) for q in (lo,hi)]
def bary(t,x):
    n=m.normal(t);assert any(n) and m.dot(n,m.sub(x,t[0]))==0
    k=max(range(3),key=lambda i:abs(n[i]))
    a,b,c=map(lambda v:project(v,k),t);q=project(x,k)
    den=m.orient(a,b,c)
    w=[m.orient(q,b,c)/den,m.orient(a,q,c)/den,m.orient(a,b,q)/den]
    assert sum(w)==1
    assert tuple(sum(wi*v[i] for wi,v in zip(w,t)) for i in range(3))==x
    return w
def edge_radius_squared(t,x):
    ds=[]
    for a,b in m.edges(t):
        edge=m.sub(b,a);c=m.cross(edge,m.sub(x,a))
        ds.append(m.dot(c,c)/m.dot(edge,edge))
    return min(ds)/4 # half the minimum edge-line distance, strictly inside both triangles
def witness(t,u):
    nt,nu=m.normal(t),m.normal(u);assert any(m.cross(nt,nu))
    points=locus(t,u);assert len(points)==2 and points[0]!=points[1]
    q=tuple((a+b)/2 for a,b in zip(*points));a,b=bary(t,q),bary(u,q)
    if not all(w>0 for w in a+b):return None
    radius2=min(edge_radius_squared(t,q),edge_radius_squared(u,q));assert radius2>0
    cos=abs(float(m.dot(nt,nu))/math.sqrt(float(m.dot(nt,nt)*m.dot(nu,nu))))
    return {'midpoint_lv95_exact':[str(v) for v in q],'midpoint_lv95_approx':[float(v) for v in q],'barycentric_first_exact':[str(v) for v in a],'barycentric_second_exact':[str(v) for v in b],'intersection_length_m_approx':math.sqrt(float(m.dot(m.sub(*points),m.sub(*points)))),'interior_disk_radius_squared_m2_exact':str(radius2),'interior_disk_radius_m_approx':math.sqrt(float(radius2)),'acute_plane_angle_degrees_approx':math.degrees(math.acos(min(1,cos)))}
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
    assert sha(a.source.read_bytes())==m.EXPECTED_ZIP
    # Interior/interior crossing and edge-only touch must be distinguished.
    t=rational(((0,0,0),(4,0,0),(0,4,0)))
    u=rational(((1,1,-1),(1,1,1),(2,1,0)))
    assert witness(t,u) is not None
    u=rational(((1,1,0),(2,1,0),(1,1,1)));assert witness(t,u) is None
    rows=[]
    with zipfile.ZipFile(a.source) as z:
      for r in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        fid=r['fid']
        if fid not in (1727,3313):continue
        raw=bytes.fromhex(r['wkb_hex']);typ,faces=m.parse(raw);a0=m.audit(fid,typ,faces);proofs=[]
        for i,j,k in a0['intersection_pairs']:
            if k!='noncoplanar_crossing':continue
            proof=witness(rational(faces[i]),rational(faces[j]))
            if proof:proofs.append({'source_faces':[i,j],**proof})
        assert proofs,('No transverse interior witness',fid)
        rows.append({'fid':fid,'source_wkb_sha256':sha(raw),'intersection_pairs':len(a0['intersection_pairs']),'interior_crossing_witnesses':proofs,'decision':'blocked: exact unchanged surface support contains crossing open planar disks; re-triangulation or winding alone cannot make an embedded manifold'})
    assert {r['fid'] for r in rows}=={1727,3313}
    out={'scope':'exact rational witnesses on original binary64 WKB; no repair or source edits; no claim about intended real-world surface','source_zip_sha256':m.EXPECTED_ZIP,'selftests':m.selftest()+2,'features':rows,'adopted':0}
    a.out.write_text(json.dumps(out,indent=2)+'\n')
    for row in rows:print(row['fid'],'transverse interior witnesses',[(x['source_faces'],round(x['intersection_length_m_approx'],4),round(x['interior_disk_radius_m_approx'],8)) for x in row['interior_crossing_witnesses']])
if __name__=='__main__':main()
