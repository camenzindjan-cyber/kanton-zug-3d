#!/usr/bin/env python3
"""Exact rational surface coverage and transverse crossing witnesses; read only."""
import argparse, hashlib, itertools, json, math, struct, gzip, zipfile
from fractions import Fraction as F
from pathlib import Path
IDS=(129,1871,2741,3124,3313)
SOURCE='8526e85f9cbf59442a72a0b09516422d469a2a677f26cd4d326832f031fbed29'
POS='28f00b75f52dd5d1483b0154273a245963f71f8f39c25b112db88419a5312d9b'
def sha(b):return hashlib.sha256(b).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def normal(t):return cross(sub(t[1],t[0]),sub(t[2],t[0]))
def rat(t):return tuple(tuple(F(v) for v in p) for p in t)
def oriented(t):return min(t[i:]+t[:i] for i in range(3))
def key(t):return tuple(sorted(t))
def orient(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def area(p):return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1])))/2
def clip(p,a,b,sign):
    out=[]
    for x,y in zip(p,p[1:]+p[:1]):
        dx,dy=sign*orient(a,b,x),sign*orient(a,b,y)
        if dx>=0:out.append(x)
        if dx*dy<0:out.append(tuple((u*dy-v*dx)/(dy-dx) for u,v in zip(x,y)))
    return out
def subtract(p,t):
    # Partition p into disjoint convex outside pieces by successive halfplanes.
    # Boundary duplication has zero area and does not affect exact area equality.
    sign=1 if orient(*t)>0 else -1
    pieces=[]
    for a,b in zip(t,t[1:]+t[:1]):
        outside=clip(p,a,b,-sign)
        if area(outside)>0:pieces.append(outside)
        p=clip(p,a,b,sign)
        if area(p)==0:break
    return pieces
def project(p,k):return tuple(v for i,v in enumerate(p) if i!=k)
def cover(t,faces,oriented_only=False):
    n=normal(t);assert any(n);k=max(range(3),key=lambda i:abs(n[i]));p=list(map(lambda v:project(v,k),t));initial=area(p);remaining=[p];used=[]
    for i,u in faces:
        m=normal(u)
        if not any(m) or any(dot(n,sub(v,t[0])) for v in u):continue
        if oriented_only and dot(m,n)<=0:continue
        u2=list(map(lambda v:project(v,k),u));old=sum(map(area,remaining));remaining=[q for piece in remaining for q in subtract(piece,u2)]
        if sum(map(area,remaining))<old:used.append(i)
        if not remaining:break
    uncovered=sum(map(area,remaining));assert 0<=uncovered<=initial
    return {'projectionAxis':k,'projectedAreaExact':str(initial),'uncoveredProjectedAreaExact':str(uncovered),'uncoveredFractionExact':str(uncovered/initial),'uncoveredFractionApprox':float(uncovered/initial),'coveringFaceIndices':used,'covered':uncovered==0}
def compare(original,variant):
    a={key(t):(i,t) for i,t in enumerate(original) if any(normal(t))}
    b={key(t):(i,t) for i,t in enumerate(variant) if any(normal(t))}
    missing=sorted(set(a)-set(b));added=sorted(set(b)-set(a));rows=[]
    for k in missing:
        i,t=a[k];c=cover(t,list(b.values()));co=cover(t,list(b.values()),True)
        rows.append({'removedFaceIndex':i,'areaM2Approx':math.sqrt(float(dot(normal(t),normal(t))))/2,'unoriented':c,'sameOrientation':co})
    return {'missingUniqueFaces':len(missing),'addedUniqueFaces':len(added),'newVertices':len({p for t in variant for p in t}-{p for t in original for p in t}),'removedFaces':rows,'supportPreserved':not added and all(x['unoriented']['covered'] for x in rows),'orientedSupportPreserved':not added and all(x['sameOrientation']['covered'] for x in rows) and all(oriented(t)==oriented(b[k][1]) for k,(_,t) in a.items() if k in b)}
def section(t,n,p):
    ds=[dot(n,sub(x,p)) for x in t];out={x for x,d in zip(t,ds) if d==0}
    for i,j in ((0,1),(1,2),(2,0)):
        if ds[i]*ds[j]<0:out.add(tuple((a*ds[j]-b*ds[i])/(ds[j]-ds[i]) for a,b in zip(t[i],t[j])))
    return sorted(out)
def bary(t,p):
    n=normal(t);k=max(range(3),key=lambda i:abs(n[i]));a,b,c=map(lambda v:project(v,k),t);q=project(p,k);den=orient(a,b,c)
    w=(orient(q,b,c)/den,orient(a,q,c)/den,orient(a,b,q)/den)
    assert sum(w)==1 and tuple(sum(wi*v[i] for wi,v in zip(w,t)) for i in range(3))==p
    return w
def crossing(t,u):
    n,m=normal(t),normal(u);line=cross(n,m)
    if not any(line):return None
    a,b=section(t,m,u[0]),section(u,n,t[0])
    if not a or not b:return None
    k=max(range(3),key=lambda i:abs(line[i]));lo=max(min(p[k] for p in a),min(p[k] for p in b));hi=min(max(p[k] for p in a),max(p[k] for p in b))
    if lo>=hi:return None
    q=tuple(x+((lo+hi)/2-a[0][k])*v/line[k] for x,v in zip(a[0],line));w,z=bary(t,q),bary(u,q)
    if not all(v>0 for v in w+z):return None
    length2=(hi-lo)**2*dot(line,line)/line[k]**2
    return {'witnessExact':[str(v) for v in q],'barycentric1Exact':[str(v) for v in w],'barycentric2Exact':[str(v) for v in z],'lengthSquaredExact':str(length2),'lengthMApprox':math.sqrt(float(length2))}
def scan_cross(tris):
    bounds=[[(min(p[k] for p in t),max(p[k] for p in t)) for k in range(3)] for t in tris];out=[]
    for i,j in itertools.combinations(range(len(tris)),2):
        if any(b< c or d<a for (a,b),(c,d) in zip(bounds[i],bounds[j])):continue
        w=crossing(tris[i],tris[j])
        if w:out.append({'faces':[i,j],**w})
    return out
def parse(raw):
    off=0
    def read(f):
        nonlocal off
        a=struct.unpack_from(f,raw,off);off+=struct.calcsize(f);return a
    order,typ=read('<BI');assert order==1 and typ in (1006,1016)
    count,=read('<I');faces=[]
    for _ in range(count):
        assert read('<BI')==(1,1003 if typ==1006 else 1017)
        assert read('<II')==(1,4)
        t=tuple(read('<ddd') for _ in range(4));assert t[0]==t[3];faces.append(t[:3])
    assert off==len(raw);return faces
def fixtures():
    a,b,c=(F(0),F(0),F(0)),(F(4),F(0),F(0)),(F(0),F(4),F(0));t=(a,b,c);m=(F(2),F(0),F(0))
    u=(a,m,c);v=(m,b,c)
    assert cover(t,[(0,u),(1,v)])['covered']
    assert cover(t,[(0,u),(1,u)])['uncoveredFractionExact']=='1/2'
    assert cover(t,[(0,tuple(reversed(t)))])['covered']
    assert not cover(t,[(0,tuple(reversed(t)))],True)['covered']
    assert not cover(t,[(0,tuple((x,y,z+1) for x,y,z in t))])['covered']
    assert crossing(t,rat(((1,1,-1),(1,1,1),(2,1,0))))
    assert crossing(t,rat(((1,1,0),(2,1,0),(1,1,1)))) is None
    assert crossing(t,rat(((10,10,-1),(10,10,1),(11,10,0)))) is None
    assert crossing(t,t) is None
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('runtime',type=Path);p.add_argument('out',type=Path);a=p.parse_args();fixtures()
    if a.source.suffix=='.zip':assert sha(a.source.read_bytes())==SOURCE
    else:assert json.loads(a.source.read_bytes())['sourceZipSha256']==SOURCE
    idx=json.loads((a.runtime/'render/render-index.json').read_bytes());raw=(a.runtime/'render/positions.bin').read_bytes();assert sha(raw)==idx['positionsSha256']==POS and idx['sourceSha256']==SOURCE
    hyp=json.loads((a.runtime/'repair-hypotheses.json').read_bytes());assert hyp['source_zip_sha256']==SOURCE
    candidates={x['fid']:x for x in hyp['hypotheses']};assert set(candidates)==set(IDS[:-1])
    rows=[];e,n,h=idx['origin']
    def source_rows():
        if a.source.suffix=='.zip':
            with zipfile.ZipFile(a.source) as z:
                yield from map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz')))
        else:yield from json.loads(a.source.read_bytes())['rows']
    for x in source_rows():
        fid=x['fid']
        if fid not in IDS:continue
        wkb=bytes.fromhex(x['wkb_hex']);rec=idx['buildings'][str(fid)];assert sha(wkb)==rec['sourceWkbSha256']
        src=list(map(rat,parse(wkb)));fb=raw[rec['byteOffset']:rec['byteOffset']+rec['byteLength']]
        ren=[rat(tuple(tuple(t[i:i+3]) for i in (0,3,6))) for t in struct.iter_unpack('<9f',fb)]
        row={'fid':fid,'sourceWkbSha256':sha(wkb),'sourceTriangles':len(src),'renderTriangles':len(ren)}
        if fid!=3313:
            v=candidates[fid];assert v['source_wkb_sha256']==sha(wkb) and sha(b''.join(struct.pack('<ddd',*p) for t in v['triangles'] for p in t))==v['mesh_sha256_float64_le']
            vs=list(map(rat,v['triangles']));vr=[rat(tuple(struct.unpack('<fff',struct.pack('<fff',x-e,z-h,-(y-n))) for x,y,z in t)) for t in v['triangles']]
            row.update(source=compare(src,vs),render=compare(ren,vr),decision='BLOCKED' )
        else:
            row.update(sourceCrossings=scan_cross(src),renderCrossings=scan_cross(ren),decision='BLOCKED_TRANSVERSE_CROSSING')
        rows.append(row)
    assert {r['fid'] for r in rows}==set(IDS)
    for r in rows:
        if r['fid']==3313:assert r['sourceCrossings'] and r['renderCrossings']
        else:assert r['source']['missingUniqueFaces']==r['render']['missingUniqueFaces']==1 and not r['source']['supportPreserved'] and not r['render']['supportPreserved']
    report={'version':'V9.20-B','scope':'Exact rational arithmetic on original binary64 WKB and actual float32 render triangles; no geometry changes. Only transverse interior crossings are classified, not all contact types.','sourceSha256':SOURCE,'positionsSha256':POS,'fixtureChecks':9,'rows':rows}
    a.out.write_text(json.dumps(report,indent=2)+'\n')
    for r in rows:
        if r['fid']==3313:print(r['fid'],'crossings',[(v['faces'],v['lengthMApprox']) for v in r['sourceCrossings']],[(v['faces'],v['lengthMApprox']) for v in r['renderCrossings']])
        else:print(r['fid'],'source/render uncovered fractions',r['source']['removedFaces'][0]['unoriented']['uncoveredFractionApprox'],r['render']['removedFaces'][0]['unoriented']['uncoveredFractionApprox'],'area',r['source']['removedFaces'][0]['areaM2Approx'])
if __name__=='__main__':main()
