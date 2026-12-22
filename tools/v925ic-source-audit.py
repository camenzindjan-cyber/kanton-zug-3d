"""Read-only source topology and exact neighbouring edge audit for V9.25-I-B candidates."""
import argparse,gzip,hashlib,importlib.util,json,math
from collections import Counter,defaultdict
from pathlib import Path
import numpy as np
from osgeo import ogr,gdal
spec=importlib.util.spec_from_file_location('derive',Path(__file__).with_name('v925c-render.py'))
derive=importlib.util.module_from_spec(spec);spec.loader.exec_module(derive)
gdal.UseExceptions();ogr.UseExceptions()
def require(c,msg):
 if not c:raise ValueError(msg)
def read(p):return json.loads(p.read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def key(r):return r['tile'],r['fid']
def near(a,b,pad=.5):
 return all(a[i]<=b[i+1]+pad and b[i]<=a[i+1]+pad for i in (0,2,4))
def topology(g):
 """Exact 3D source ring edges, not a tolerance weld or self-intersection test."""
 require(g.GetGeometryName() in ('TIN','MULTIPOLYGON'),'unsupported source geometry')
 vertices=set();edges=defaultdict(list);parent=list(range(g.GetGeometryCount()));faces=[];zero=0
 def root(i):
  while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
  return i
 def union(i,j):parent[root(i)]=root(j)
 down=up=0.;flat=vertical=0
 for i in range(g.GetGeometryCount()):
  face=g.GetGeometryRef(i);rs=[derive.ring_points(face.GetGeometryRef(j)) for j in range(face.GetGeometryCount())];require(rs,'empty face')
  points=set(v for r in rs for v in r);vertices.update(points);faces.append(points)
  # Outer normal and hole-subtracted projected area independent of hole winding.
  normal=[]
  for r in rs:
   q=np.asarray(r,dtype=np.float64);q=q-q[0];normal.append(np.cross(q,np.roll(q,-1,axis=0)).sum(axis=0)/2)
  n=normal[0];norm=float(np.linalg.norm(n));proj=max(0.,abs(float(n[2]))-sum(abs(float(m[2])) for m in normal[1:]))
  if norm==0:zero+=1
  else:
   if abs(n[2])/norm>=.995:flat+=1
   if abs(n[2])/norm<=.005:vertical+=1
   if n[2]>0:up+=proj
   elif n[2]<0:down+=proj
  for r in rs:
   for a,b in zip(r,r[1:]+r[:1]):
    if a==b:continue
    e=tuple(sorted((a,b)));edges[e].append((i,1 if a==e[0] else -1))
 for v in edges.values():
  for i,_ in v[1:]:union(v[0][0],i)
 comps=defaultdict(list)
 for i in range(len(faces)):comps[root(i)].append(i)
 boundary=sum(len(v)==1 for v in edges.values());nonmanifold=sum(len(v)>2 for v in edges.values())
 conflicts=sum(len(v)==2 and v[0][1]==v[1][1] for v in edges.values())
 component=[]
 for ids in comps.values():
  vs=set.union(*(faces[i] for i in ids));h=[v[2] for v in vs];component.append({'faces':len(ids),'vertices':len(vs),'heightSpanM':max(h)-min(h)})
 bbox=list(g.GetEnvelope3D());span=bbox[5]-bbox[4]
 classification='flat_source_surface' if span<=.05 else 'open_or_nonmanifold_source' if boundary or nonmanifold or conflicts or zero else 'edge_closed_consistent_orientation'
 report={'sourceGeometryType':g.GetGeometryName(),'sourceFaces':len(faces),'vertices':len(vertices),'uniqueEdges':len(edges),'openEdges':boundary,'nonmanifoldEdges':nonmanifold,'sameDirectionEdges':conflicts,'zeroAreaFaces':zero,'edgeComponents':len(comps),'components':component,'heightSpanM':span,'nearHorizontalFaces':flat,'nearVerticalFaces':vertical,'upwardProjectedAreaM2':up,'downwardProjectedAreaM2':down,'topologyClass':classification}
 return report,vertices,set(edges)
def triangles_signature(p,i):
 # Orientation-preserving cyclic canonicalization; duplicates retained.
 a=p[i.reshape(-1,3)]
 return Counter(min(tuple(map(tuple,t)),tuple(map(tuple,np.roll(t,1,axis=0))),tuple(map(tuple,np.roll(t,2,axis=0)))) for t in a)
def main(stage,render,contact,out):
 m=read(stage/'manifest.json');r=read(render/'manifest.json');q=read(contact)
 require(m['version']=='V9.25-A' and r['version']=='V9.25-C' and r['sourceStageSha256']==digest(stage/'manifest.json'),'source/render stage provenance')
 require(q['version']=='V9.25-I-B-contact' and q['priorities']==18 and not q['sourceModified'],'contact provenance')
 candidate={key(x):x for x in q['rows'] if x['classification']=='allRenderedMeasuredSurfacesAbove25cm'};require(len(candidate)==17,'candidate count')
 ip=stage/'building-index.jsonl.gz';require(digest(ip)==m['buildingIndexSha256'],'index checksum')
 with gzip.open(ip,'rt') as f:idx={key(x):x for x in map(json.loads,f)}
 require(len(idx)==24708 and candidate.keys()<=idx.keys(),'index inventory')
 for k,v in candidate.items():require(idx[k]['wkbSha256']==v['wkbSha256'] and v['complete'],'candidate identity')
 close={k:[n for n,v in idx.items() if n!=k and near(idx[k]['boundsENH'],v['boundsENH'])] for k in candidate}
 wanted=set(candidate)|{n for ns in close.values() for n in ns}
 chunks=defaultdict(set)
 for k in wanted:chunks[idx[k]['chunk']].add(k)
 records={};manifest={c['name']:c for c in m['chunks']}
 for name,ids in chunks.items():
  p=stage/'chunks'/name;require(digest(p)==manifest[name]['sha256'],'staged chunk checksum')
  with gzip.open(p,'rt') as f:
   for row in map(json.loads,f):
    k=key(row)
    if k not in ids:continue
    b=bytes.fromhex(row['wkb_hex']);require(k not in records and sha(b)==idx[k]['wkbSha256']==row['wkbSha256'] and row['sourceArchiveSha256']==idx[k]['sourceSha256'],'WKB identity')
    g=ogr.CreateGeometryFromWkb(b);require(g is not None and list(g.GetEnvelope3D())==idx[k]['boundsENH'],'WKB bounds')
    records[k]=(g,topology(g))
 require(records.keys()==wanted,'neighbour completeness')
 lookup={key(o):(c,o) for c in r['chunkRecords'] for o in c['objects']}
 raw_cache={};rows=[];cdt=derive.CDT()
 try:
  for k,v in candidate.items():
   c,o=lookup[k];require(o['wkbSha256']==v['wkbSha256'] and o['triangles']==v['triangles'],'render provenance')
   if c['name'] not in raw_cache:
    raw=(render/'chunks'/c['name']).read_bytes();require(sha(raw)==c['sha256'] and len(raw)==c['bytes'],'render chunk checksum');raw_cache[c['name']]=raw
   raw=raw_cache[c['name']];p=np.frombuffer(raw,dtype='<f4',count=o['vertices']*3,offset=o['vertexOffset']*12).reshape(-1,3)
   ix=np.frombuffer(raw,dtype='<u4',count=o['triangles']*3,offset=c['indexByteOffset']+o['indexOffset']*4)
   require(int(ix.min())>=o['vertexOffset'] and int(ix.max())<o['vertexOffset']+o['vertices'],'object index span')
   pg,ig,metrics=derive.render(records[k][0],c['originENH'],cdt)
   require(triangles_signature(p,ix-o['vertexOffset'])==triangles_signature(pg,ig),'source/render oriented triangle mismatch')
   topo,vs,es=records[k][1];links=[]
   for n in close[k]:
    _,nv,ne=records[n][1];shared_v=len(vs&nv);shared_e=len(es&ne)
    if shared_v or shared_e:links.append({'tile':n[0],'fid':n[1],'wkbSha256':idx[n]['wkbSha256'],'exactSharedVertices':shared_v,'exactSharedEdges':shared_e})
   rows.append({'tile':k[0],'fid':k[1],'wkbSha256':v['wkbSha256'],'sourceRenderExactOrientedFloat32Triangles':True,'renderMaxRoundtripErrorM':metrics['maxRoundtripErrorM'],'minimumGapM':v['minimumVerticalGapM'],'maximumGapM':v['maximumVerticalGapM'],**topo,'bboxNeighbourCandidates':len(close[k]),'exactNeighbourLinks':links,'review':'manual_source_semantics_review','geometryChanged':False})
 finally:cdt.close()
 report={'version':'V9.25-I-C','sourceCandidates':17,'sourceStageRunId':51105397461,'renderRunId':51110861828,'contactRunId':51125239072,'contactReportSha256':digest(contact),'checkedUniqueSourceObjectsIncludingNeighbours':len(wanted),'counts':dict(Counter(x['topologyClass'] for x in rows)),'withExactNeighbourEdges':sum(any(l['exactSharedEdges'] for l in x['exactNeighbourLinks']) for x in rows),'withExactNeighbourVertices':sum(bool(x['exactNeighbourLinks']) for x in rows),'sourceModified':False,'releaseAllowed':False,'limitations':'Exact source ring topology only; no tolerance weld, semantic classification, T junction detection, self-intersection test or proof of physical support. Bounding search pads 0.5m in ENH. No source edits.','rows':rows}
 out.mkdir(parents=True,exist_ok=True);(out/'source-audit.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('stage',type=Path);p.add_argument('render',type=Path);p.add_argument('contact',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(a.stage,a.render,a.contact,a.out)
