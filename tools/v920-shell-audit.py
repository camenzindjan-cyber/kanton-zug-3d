#!/usr/bin/env python3
"""Read-only exact float32 edge and support audit. No coordinate welding or repair."""
import argparse, collections as C, csv, hashlib, itertools, json, math, pathlib, struct
from fractions import Fraction

def sha(b): return hashlib.sha256(b).hexdigest()
def sub(a,b): return tuple(x-y for x,y in zip(a,b))
def cross(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a): return math.hypot(*a)
def exactzero(t):
    a,b,c=map(lambda p:tuple(map(Fraction,p)),t)
    return cross(sub(b,a),sub(c,a))==(0,0,0)
def facekey(t): return tuple(sorted(t))
def oriented(t): return min(tuple(t[i:]+t[:i]) for i in range(3))
def edges(faces):
    e=C.defaultdict(list)
    for i,t in faces:
        for a,b in zip(t,t[1:]+t[:1]):
            e[tuple(sorted((a,b)))].append((i,1 if a<b else -1))
    return e

def measure(e): return {'boundary':sum(len(v)==1 for v in e.values()),'nonmanifold':sum(len(v)>2 for v in e.values()),'winding':sum(len(v)==2 and v[0][1]==v[1][1] for v in e.values())}
def analyze(tris):
    assert all(math.isfinite(c) for t in tris for p in t for c in p)
    unique={}; dup=[]; deg=[]; nondeg=[]; seen={}
    for i,t in enumerate(tris):
        k=facekey(t)
        if k in seen: dup.append({'triangle':i,'first':seen[k],'sameOrientation':oriented(t)==oriented(tris[seen[k]])})
        else: seen[k]=i
        n=cross(sub(t[1],t[0]),sub(t[2],t[0]))
        if norm(n)<1e-8 and exactzero(t): deg.append(i); continue
        nondeg.append((i,t))
        if k not in unique: unique[k]=(i,t)
    e=edges(nondeg); ue=edges(unique.values()); bounds=[(k,v) for k,v in e.items() if len(v)==1]
    lo=min(p[1] for t in tris for p in t); hi=max(p[1] for t in tris for p in t)
    boundary=[]
    for (a,b),v in bounds:
        i=v[0][0];t=tris[i]; n=cross(sub(t[1],t[0]),sub(t[2],t[0]));
        boundary.append({'triangle':i,'a':a,'b':b,'lengthM':norm(sub(a,b)),'minRelativeHeight':(min(a[1],b[1])-lo)/(hi-lo) if hi>lo else None,'maxRelativeHeight':(max(a[1],b[1])-lo)/(hi-lo) if hi>lo else None,'incidentAbsNormalY':abs(n[1])/norm(n)})
    # connected boundary chains; triangular cycle area, NOT missing-surface proof.
    adj=C.defaultdict(set)
    for a,b in (k for k,_ in bounds): adj[a].add(b);adj[b].add(a)
    loops=[]; remaining=set(adj)
    while remaining:
        seen_v=set();todo=[min(remaining)]
        while todo:
            v=todo.pop()
            if v in seen_v:continue
            seen_v.add(v);todo.extend(adj[v]-seen_v)
        remaining-=seen_v; verts=sorted(seen_v);closed=all(len(adj[v])==2 for v in verts)
        loops.append({'vertices':verts,'closedCycle':closed,'edgeCount':sum(len(adj[v]) for v in verts)//2,'triangleAreaM2':norm(cross(sub(verts[1],verts[0]),sub(verts[2],verts[0])))/2 if closed and len(verts)==3 else None})
    return {'triangles':len(tris), **measure(e),'duplicate':len(dup),'degenerate':len(deg),'uniqueNondegenerate':len(unique),'dedupTopology':measure(ue),'duplicateDetails':dup,'degenerateIndices':deg,'boundaryDetails':boundary,'boundaryComponents':loops},set(unique),{oriented(t) for _,t in unique.values()}

def exact_split(missing,added):
    # A single oriented parent, subdivided at an existing point strictly on
    # one edge. The two children must match exactly, including orientation.
    if len(missing)!=1 or len(added)!=2:return False
    t=next(iter(missing)); extra=set(p for child in added for p in child)-set(t)
    if len(extra)!=1:return False
    m=next(iter(extra))
    for i in range(3):
        a,b,c=t[i:]+t[:i]
        if m!=a and m!=b and exactzero((a,m,b)) and all(min(x,y)<=z<=max(x,y) for x,y,z in zip(a,b,m)):
            if {oriented((a,m,c)),oriented((m,b,c))}==added:return True
    return False

def fixtures():
    a,b,c,d=(0.,0.,0.),(1.,0.,0.),(0.,1.,0.),(0.,0.,1.)
    t=[(a,c,b),(a,b,d),(a,d,c),(b,c,d)]
    assert measure(edges(enumerate(t)))==dict(boundary=0,nonmanifold=0,winding=0)
    r,_,_=analyze(t[:-1]);assert r['boundary']==3 and r['boundaryComponents'][0]['closedCycle']
    r,_,_=analyze(t+[t[0]]);assert r['duplicate']==1 and r['nonmanifold']==3 and r['dedupTopology']['nonmanifold']==0
    r,_,_=analyze(t+[(a,b,a)]);assert r['degenerate']==1 and r['boundary']==0
    r,_,_=analyze(t+[(a,b,c)]);assert not r['duplicateDetails'][0]['sameOrientation']
    assert not exactzero((a,(1.,1.,0.),(2.,2.,2**-40)))
    assert exactzero((a,(1.,1.,0.),(2.,2.,0.)))
    m=(.5,0.,0.);assert exact_split({oriented((a,b,c))},{oriented((a,m,c)),oriented((m,b,c))})
    assert not exact_split({oriented((a,b,c))},{oriented((a,m,c)),oriented((m,c,b))})

def main():
    p=argparse.ArgumentParser();p.add_argument('root',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);p.add_argument('--prior-csv',type=pathlib.Path,required=True);args=p.parse_args(); fixtures();root=args.root;out=args.out;out.mkdir(parents=True,exist_ok=True)
    raw=(root/'render/positions.bin').read_bytes();indexraw=(root/'render/render-index.json').read_bytes(); idx=json.loads(indexraw);assert sha(raw)==idx['positionsSha256']=='28f00b75f52dd5d1483b0154273a245963f71f8f39c25b112db88419a5312d9b';assert len(raw)==271570*36
    prior={row['id']:row for row in csv.DictReader(args.prior_csv.open())};assert len(prior)==len(idx['buildings'])==3459
    variants={};e,n,h=idx['origin'];
    for filename,key in [('candidate-meshes.json','candidates'),('repair-hypotheses.json','hypotheses')]:
        data=json.loads((root/filename).read_bytes());assert data['source_zip_sha256']==idx['sourceSha256'];
        for v in data[key]:
            fid=str(v['fid']);tri=[tuple(tuple(struct.unpack('<fff',struct.pack('<fff',x-e,z-h,-(y-n)))) for x,y,z in t) for t in v['triangles']];variants.setdefault(fid,[]).append((filename,tri))
    rows=[];detailed=[];offset=0; totals=C.Counter();affected=C.Counter();
    for fid,rec in sorted(idx['buildings'].items(),key=lambda x:x[1]['byteOffset']):
        assert rec['byteOffset']==offset;offset+=rec['byteLength'];assert rec['byteLength']==rec['triangleCount']*36
        tri=[tuple(tuple(a[j:j+3]) for j in range(0,9,3)) for a in struct.iter_unpack('<9f',raw[rec['byteOffset']:offset])];r,s,o=analyze(tri);prev=prior[fid];
        for k in ('boundary','nonmanifold','winding','duplicate','degenerate'): assert r[k]==int(prev[k]),(fid,k,r[k],prev[k]); totals[k]+=r[k];affected[k]+=bool(r[k])
        row={'fid':fid,'triangles':r['triangles'],'boundary':r['boundary'],'nonmanifold':r['nonmanifold'],'winding':r['winding'],'duplicate':r['duplicate'],'degenerate':r['degenerate'],'previousIntersectionPairs':int(prev['intersectionPairs']),'previousClassification':prev['classification']};rows.append(row)
        if prev['classification']!='CLOSED_TOPOLOGY_CANDIDATE' or fid in variants:
            info={'fid':fid,'sourceWkbSha256':rec['sourceWkbSha256'],'original':r,'previousIntersectionPairs':int(prev['intersectionPairs']),'variants':[]}
            for filename,vt in variants.get(fid,[]):
                a,vs,vo=analyze(vt);missing=s-vs;added=vs-s
                info['variants'].append({'source':filename,'topology':{k:a[k] for k in ('triangles','boundary','nonmanifold','winding','duplicate','degenerate')},'uniqueFaceSetIdentical':s==vs,'orientedFaceSetIdentical':o==vo,'exactOrientedEdgeSplit':exact_split(o-vo,vo-o),'removedUniqueFaces':len(missing),'addedUniqueFaces':len(added),'newVertices':len({p for t in vt for p in t}-{p for t in tri for p in t}),'removedVertices':len({p for t in tri for p in t}-{p for t in vt for p in t})})
            detailed.append(info)
    assert offset==len(raw);assert len(rows)==3459;assert sha((root/'render/positions.bin').read_bytes())==sha(raw)
    summary={'version':'V9.20-A','buildings':len(rows),'triangles':sum(r['triangles'] for r in rows),'crs':idx['crs'],'origin':idx['origin'],'sourceSha256':idx['sourceSha256'],'positionsSha256':sha(raw),'indexSha256':sha(indexraw),'fixtureChecks':9,'counts':dict(totals),'affectedBuildings':dict(affected),'priorCandidateCount':sum(r['previousClassification']!='CLOSED_TOPOLOGY_CANDIDATE' for r in rows),'candidateDetails':detailed,'limitations':['Boundary cycles are topological observations, not proof of a missing wall.','A changed triangle set may still have identical geometric support through retriangulation; this audit alone does not prove that.','Exact float32 coordinates; no welding; prior intersection screen reused, not rerun by this script.','No source edits, no interior certification, no physical device test.']}
    (out/'shell-audit.json').write_text(json.dumps(summary,indent=2)+'\n');
    with (out/'fid-audit.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
    print(json.dumps({k:v for k,v in summary.items() if k!='candidateDetails'},indent=2))
    for d in detailed:print(d['fid'],'boundary',d['original']['boundary'],'dedup',d['original']['dedupTopology'],'variants',[(v['source'],v['uniqueFaceSetIdentical'],v['addedUniqueFaces'],v['removedUniqueFaces'],v['newVertices']) for v in d['variants']])
if __name__=='__main__':main()
