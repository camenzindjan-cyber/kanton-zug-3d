"""Exact rational triangle intersection loci for the two blocked V9 FIDs."""
import argparse,gzip,hashlib,importlib.util,json,math,zipfile
from fractions import Fraction as F
from pathlib import Path
spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('v8-mesh-audit.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
IDS=(1727,3313)
DIAG='c09bc5cb108045a8dd319382b24b152a53a60318569dd309143680bbee51bc5d'
def sha(b):return hashlib.sha256(b).hexdigest()
def rational(t):return tuple(tuple(F(x) for x in p) for p in t)
def project(p,k):return tuple(x for i,x in enumerate(p) if i!=k)
def section(t,n,p):
    ds=[m.dot(n,m.sub(v,p)) for v in t];out={v for v,d in zip(t,ds) if d==0}
    for i,j in ((0,1),(1,2),(2,0)):
        if ds[i]*ds[j]<0:
            out.add(tuple((a*ds[j]-b*ds[i])/(ds[j]-ds[i]) for a,b in zip(t[i],t[j])))
    return sorted(out)
def hull(points):
    points=sorted(set(points))
    if len(points)<3:return points
    def chain(seq):
        out=[]
        for p in seq:
            while len(out)>1 and m.orient(out[-2],out[-1],p)<=0:out.pop()
            out.append(p)
        return out
    return chain(points)[:-1]+chain(reversed(points))[:-1]
def lift(p,k,n,base):
    coords=list(p);coords.insert(k,F(0))
    coords[k]=base[k]-sum(n[i]*(coords[i]-base[i]) for i in range(3) if i!=k)/n[k]
    return tuple(coords)
def contains(t,p):
    n=m.normal(t);k=max(range(3),key=lambda i:abs(n[i]))
    return m.dot(n,m.sub(p,t[0]))==0 and m.inside(project(p,k),tuple(project(v,k) for v in t))
def locus(t,u):
    nt,nu=m.normal(t),m.normal(u);line=m.cross(nt,nu)
    if not any(line):
        if m.dot(nt,m.sub(u[0],t[0])):return []
        k=max(range(3),key=lambda i:abs(nt[i]))
        a,b=tuple(project(p,k) for p in t),tuple(project(p,k) for p in u)
        points={p for p in a if m.inside(p,b)}|{p for p in b if m.inside(p,a)}
        for x,y in m.edges(a):
            for z,w in m.edges(b):points.update(m.seg_inter(x,y,z,w))
        return [lift(p,k,nt,t[0]) for p in hull(points)]
    k=max(range(3),key=lambda i:abs(line[i]));a=section(t,nu,u[0]);b=section(u,nt,t[0])
    if not a or not b:return []
    lo=max(min(p[k] for p in a),min(p[k] for p in b))
    hi=min(max(p[k] for p in a),max(p[k] for p in b))
    if lo>hi:return []
    p=a[0]
    return [tuple(x+(q-p[k])*v/line[k] for x,v in zip(p,line)) for q in sorted({lo,hi})]
def describe(points):
    if len(points)==1:return {'dimension':0}
    if len(points)==2:
        d=m.sub(points[1],points[0]);sq=m.dot(d,d)
        return {'dimension':1,'length_squared_m2_exact':str(sq),'length_m_approx':math.sqrt(float(sq))}
    v=[F(0)]*3
    for i,p in enumerate(points):
        a=m.cross(m.sub(p,points[0]),m.sub(points[(i+1)%len(points)],points[0]))
        v=[x+y for x,y in zip(v,a)]
    sq=m.dot(v,v)/4
    assert sq>0
    return {'dimension':2,'area_squared_m4_exact':str(sq),'area_m2_approx':math.sqrt(float(sq))}
def selftest():
    a=rational(((0,0,0),(4,0,0),(0,4,0)))
    b=rational(((1,1,-1),(1,1,1),(2,1,0)))
    p=locus(a,b);assert set(p)=={(F(1),F(1),F(0)),(F(2),F(1),F(0))};assert describe(p)['length_m_approx']==1
    b=rational(((0,0,0),(2,0,0),(0,2,0)));p=locus(a,b);assert describe(p)['area_m2_approx']==2
    assert not locus(a,rational(((0,0,1),(2,0,1),(0,2,1))))
    assert locus(a,rational(((0,0,0),(-1,0,1),(0,-1,1))))==[(F(0),F(0),F(0))]
    assert set(locus(b,a))==set(locus(a,b))
    return 6
def main():
    a=argparse.ArgumentParser();a.add_argument('source',type=Path);a.add_argument('diagnosis',type=Path);a.add_argument('out',type=Path);a=a.parse_args()
    assert sha(a.source.read_bytes())==m.EXPECTED_ZIP and sha(a.diagnosis.read_bytes())==DIAG
    ds={x['fid']:x for x in json.loads(a.diagnosis.read_text())['features']};rows=[];checks=selftest()
    with zipfile.ZipFile(a.source) as z:
        for r in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
            fid=r['fid']
            if fid not in IDS:continue
            raw=bytes.fromhex(r['wkb_hex']);assert sha(raw)==ds[fid]['source_wkb_sha256']
            typ,faces=m.parse(raw);audit=m.audit(fid,typ,faces)
            assert audit['intersection_pairs']==[[*p['source_faces'],p['type']] for p in ds[fid]['original_intersections']]
            pairs=[]
            for i,j,k in audit['intersection_pairs']:
                t,u=rational(faces[i]),rational(faces[j]);p=locus(t,u);assert p
                assert set(p)==set(locus(u,t)) and all(contains(t,v) and contains(u,v) for v in p)
                d=describe(p)
                assert d['dimension']==(2 if k=='coplanar_area' else 1)
                pairs.append({'source_faces':[i,j],'type':k,**d,'vertices_lv95_exact':[[str(v) for v in x] for x in p],'vertices_lv95_approx':[[float(v) for v in x] for x in p]})
            rows.append({'fid':fid,'source_wkb_sha256':sha(raw),'pairs':pairs,'decision':'blocked; exact contact locus is diagnostic, not new source or repair vertices'})
    assert tuple(x['fid'] for x in rows)==IDS and sum(len(x['pairs']) for x in rows)==9
    out={'source_zip_sha256':m.EXPECTED_ZIP,'diagnosis_sha256':DIAG,'selftests':checks,'pair_checks':9,'adopted':0,'features':rows}
    a.out.write_text(json.dumps(out,indent=2)+'\n');assert sha(a.source.read_bytes())==m.EXPECTED_ZIP
    for x in rows:
        print(x['fid'],[(p['source_faces'],p['type'],p.get('length_m_approx',p.get('area_m2_approx'))) for p in x['pairs']])
if __name__=='__main__':main()
