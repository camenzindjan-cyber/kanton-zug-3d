"""Read-only exact-dyadic triangle audit for V8 pilot Building_solid.
No weld, snap, triangulation or repair; polygon rings must already be triangles.
"""
import argparse,collections,gzip,hashlib,itertools,json,math,struct,zipfile
from fractions import Fraction as F
from pathlib import Path
import numpy as np
EXPECTED_ZIP='8526e85f9cbf59442a72a0b09516422d469a2a677f26cd4d326832f031fbed29'
EXPECTED_SOURCE='5a4b3bf464d42bfb05da633315be3159b22c5b6c2f57a74a332b7d2851310b3c'
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def cross2(a,b):return a[0]*b[1]-a[1]*b[0]
def orient(a,b,c):return cross2(sub(b,a),sub(c,a))
def normal(t):return cross(sub(t[1],t[0]),sub(t[2],t[0]))
def edges(t):return [(t[i],t[(i+1)%3]) for i in range(3)]
def same_side(ds):return all(x>0 for x in ds) or all(x<0 for x in ds)
def section(t,ds,k):
    points=[F(v[k]) for v,d in zip(t,ds) if d==0]
    for i,j in [(0,1),(1,2),(2,0)]:
        if ds[i]*ds[j]<0:points.append(F(t[i][k]*ds[j]-t[j][k]*ds[i],ds[j]-ds[i]))
    return min(points),max(points)
def inside(p,t):
    a=[orient(u,v,p) for u,v in edges(t)]
    return all(x>=0 for x in a) or all(x<=0 for x in a)
def onseg(p,a,b):
    return orient(a,b,p)==0 and all(min(x,y)<=z<=max(x,y) for x,y,z in zip(a,b,p))
def seg_inter(a,b,c,d):
    u,v=sub(b,a),sub(d,c);w=sub(c,a);den=cross2(u,v)
    if den:
        x,y=F(cross2(w,v),den),F(cross2(w,u),den)
        return [(a[0]+x*u[0],a[1]+x*u[1])] if 0<=x<=1 and 0<=y<=1 else []
    if cross2(w,u):return []
    return [p for p in (a,b,c,d) if onseg(p,a,b) and onseg(p,c,d)]
def intersect(t,u,nt,nu,shared):
    # Returns only contact beyond exactly shared vertices/edge. Degenerate triangles excluded.
    if len(shared)==3:return 'duplicate'
    d=[dot(nt,sub(v,t[0])) for v in u]
    if same_side(d):return None
    e=[dot(nu,sub(v,u[0])) for v in t]
    if same_side(e):return None
    if not any(d):
        k=max(range(3),key=lambda i:abs(nt[i]))
        proj=lambda p:tuple(x for i,x in enumerate(p) if i!=k)
        a,b=tuple(map(proj,t)),tuple(map(proj,u));common=set(map(proj,shared))
        if len(common)==2:
            q,r=common
            x=next(v for v in a if v not in common);y=next(v for v in b if v not in common)
            return 'coplanar_area' if orient(q,r,x)*orient(q,r,y)>0 else None
        p={v for v in a if inside(v,b)}|{v for v in b if inside(v,a)}
        for x,y in edges(a):
            for z,w in edges(b):p.update(seg_inter(x,y,z,w))
        if not (p-common): return None
        if len(p)==1:return 'unshared_point'
        q,r,*rest=p
        return 'coplanar_area' if any(orient(q,r,v) for v in rest) else 'unshared_segment'
    if len(shared)==2:return None  # Distinct planes meet along common edge only.
    line=cross(nt,nu)
    if not any(line):return None  # Parallel, disjoint planes.
    k=max(range(3),key=lambda i:abs(line[i]))
    lo,hi=section(t,e,k);lo2,hi2=section(u,d,k);a,b=max(lo,lo2),min(hi,hi2)
    if a>b:return None
    if a==b:return None if any(v[k]==a for v in shared) else 'unshared_point'
    return 'noncoplanar_edge_contact' if d.count(0)==2 or e.count(0)==2 else 'noncoplanar_crossing'
def parse(b):
    # ISO WKB 3D MultiPolygon/TIN, each face is 3D triangle ring. Reject unknown layouts.
    off=0
    def read(fmt):
        nonlocal off
        n=struct.calcsize(fmt);v=struct.unpack_from(fmt,b,off);off+=n;return v
    def header():
        order,typ=read('<BI')
        if order!=1:raise ValueError('Unexpected endian')
        return typ
    typ=header()
    if typ not in (1006,1016):raise ValueError('Unexpected geometry type')
    n,=read('<I');faces=[]
    for _ in range(n):
        if header()!=(1003 if typ==1006 else 1017):raise ValueError('Unexpected face type')
        nr,k=read('<II')
        if nr!=1 or k!=4:raise ValueError('Nontriangle ring')
        ring=[read('<ddd') for _ in range(4)]
        if ring[0]!=ring[-1] or not all(math.isfinite(v) for p in ring for v in p):raise ValueError('Invalid ring')
        faces.append(tuple(ring[:3]))
    if off!=len(b):raise ValueError('Trailing WKB')
    return typ,faces
def integer_vertices(faces):
    v=list(dict.fromkeys(p for f in faces for p in f))
    ratios=[tuple(c.as_integer_ratio() for c in p) for p in v]
    den=max(q for p in ratios for _,q in p)
    ip=[tuple(a*(den//b) for a,b in p) for p in ratios]
    origin=ip[0]; ip=[sub(p,origin) for p in ip]
    ids={p:i for i,p in enumerate(v)}
    return ip,[tuple(ids[p] for p in f) for f in faces]
def edge_audit(fs):
    incidence=collections.defaultdict(list)
    for i,f in fs:
        for a,b in edges(f):
            if a!=b:incidence[tuple(sorted((a,b)))].append((i,a<b))
    return {'open':sum(len(v)==1 for v in incidence.values()),'overfull':sum(len(v)>2 for v in incidence.values()),
            'orientation_conflicts':sum(len(v)==2 and v[0][1]==v[1][1] for v in incidence.values())}
def vertex_links(fs):
    links=collections.defaultdict(list)
    for _,(a,b,c) in fs:
        links[a].append((b,c));links[b].append((c,a));links[c].append((a,b))
    bad=[]
    for v,es in links.items():
        adj=collections.defaultdict(list)
        for a,b in es:adj[a].append(b);adj[b].append(a)
        seen=set();stack=[next(iter(adj))]
        while stack:
            a=stack.pop()
            if a not in seen:seen.add(a);stack.extend(adj[a])
        degrees=[len(x) for x in adj.values()]
        if len(seen)!=len(adj) or any(x>2 for x in degrees) or degrees.count(1) not in (0,2):bad.append(v)
    return len(bad)
def audit(fid,typ,faces):
    points,fs=integer_vertices(faces); ts=[tuple(points[v] for v in f) for f in fs];ns=[normal(t) for t in ts]
    valid=[i for i,n in enumerate(ns) if any(n)];invalid=[i for i,n in enumerate(ns) if not any(n)]
    raw=edge_audit(list(enumerate(fs)));okfs=[(i,fs[i]) for i in valid];valid_edges=edge_audit(okfs)
    result={'fid':fid,'type':'TIN' if typ==1016 else 'MULTIPOLYGON','faces':len(fs),'degenerate_faces':invalid,'raw_edges':raw,'valid_edges':valid_edges,'nonmanifold_vertex_links':vertex_links(okfs)}
    a=np.array(faces);mins=a.min(1);maxs=a.max(1);v=np.array(valid,dtype=int)
    counts=collections.Counter();pairs=[];candidates=0
    for ix,i in enumerate(valid):
        tail=v[ix+1:]
        js=tail[np.all((mins[tail]<=maxs[i])&(maxs[tail]>=mins[i]),axis=1)]
        candidates+=len(js)
        for j in js:
            shared=set(ts[i])&set(ts[j])
            kind=intersect(ts[i],ts[j],ns[i],ns[j],shared)
            if kind:
                counts[kind]+=1;pairs.append([int(i),int(j),kind])
    result.update({'aabb_candidates':candidates,'intersection_counts':dict(counts),'intersection_pairs':pairs})
    return result
def selftest():
    a=((0,0,0),(4,0,0),(0,4,0))
    cases=[
      (((0,0,0),(4,0,0),(0,-4,0)),None),
      (((0,0,0),(4,0,0),(0,4,1)),None),
      (((0,0,0),(4,0,0),(1,1,0)),'coplanar_area'),
      (((0,0,0),(0,4,0),(4,0,0)),'duplicate'),
      (((1,1,-2),(1,1,2),(2,1,0)),'noncoplanar_crossing'),
      (((1,1,0),(1,1,2),(2,1,2)),'unshared_point'),
      (((4,0,0),(5,0,0),(4,1,1)),None),
      (((8,0,0),(9,0,0),(8,1,0)),None),
      (((1,0,0),(2,0,0),(1,-1,0)),'unshared_segment'),
      (((1,1,0),(2,1,0),(1,2,0)),'coplanar_area'),
      (((0,0,0),(1,1,-1),(1,1,1)),'noncoplanar_crossing'),
      (((0,0,1),(4,0,1),(0,4,1)),None),
      (((2,0,0),(3,-1,0),(1,-1,0)),'unshared_point'),
      (((1,1,0),(2,1,0),(1,1,2)),'noncoplanar_edge_contact')]
    for b,kind in cases:
        assert intersect(a,b,normal(a),normal(b),set(a)&set(b))==kind,(b,kind)
        assert intersect(b,a,normal(b),normal(a),set(a)&set(b))==kind
    tetra=[(0,(0,1,2)),(1,(0,3,1)),(2,(1,3,2)),(3,(2,3,0))]
    assert edge_audit(tetra)=={'open':0,'overfull':0,'orientation_conflicts':0}
    assert vertex_links(tetra)==0
    assert edge_audit(tetra[:-1])['open']==3
    assert vertex_links(tetra+[(4,(0,4,5))])==1
    return len(cases)*2+4
def main():
    p=argparse.ArgumentParser();p.add_argument('zip',type=Path);p.add_argument('out',type=Path);args=p.parse_args()
    tests=selftest();assert hashlib.sha256(args.zip.read_bytes()).hexdigest()==EXPECTED_ZIP
    rows=[];seen=set()
    with zipfile.ZipFile(args.zip) as z:
        assert z.testzip() is None
        meta=json.loads(z.read('report.json'));assert meta['source_sha256']==EXPECTED_SOURCE and meta['layer']=='Building_solid' and meta['crs']=='EPSG:2056'
        for l in gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz')):
            d=json.loads(l);fid=d['fid'];assert fid not in seen;seen.add(fid)
            typ,faces=parse(bytes.fromhex(d['wkb_hex']));rows.append(audit(fid,typ,faces))
    assert len(rows)==3459 and sum(x['faces'] for x in rows)==271570
    sums={'features':len(rows),'faces':sum(x['faces'] for x in rows),'degenerate_faces':sum(len(x['degenerate_faces']) for x in rows),'degenerate_features':sum(bool(x['degenerate_faces']) for x in rows),'aabb_candidates':sum(x['aabb_candidates'] for x in rows),'intersection_features':sum(bool(x['intersection_pairs']) for x in rows),'intersection_pairs':sum(len(x['intersection_pairs']) for x in rows),'nonmanifold_vertex_features':sum(x['nonmanifold_vertex_links']>0 for x in rows)}
    sums['intersection_counts']=dict(sum((collections.Counter(x['intersection_counts']) for x in rows),collections.Counter()))
    sums['edges']={scope:{kind:{'count':sum(x[scope][kind] for x in rows),'features':sum(x[scope][kind]>0 for x in rows)} for kind in ['open','overfull','orientation_conflicts']} for scope in ['raw_edges','valid_edges']}
    sums['flagged_features']=sum(bool(x['degenerate_faces'] or x['intersection_pairs'] or x['nonmanifold_vertex_links'] or any(x['valid_edges'].values())) for x in rows)
    result={'source_zip_sha256':EXPECTED_ZIP,'source_sha256':EXPECTED_SOURCE,'source_run_artifact':17395422963,'layer':'Building_solid','crs':'EPSG:2056','selftests':tests,'numpy':np.__version__,'summary':sums,'features':rows}
    args.out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(sums,indent=2))
if __name__=='__main__':main()
