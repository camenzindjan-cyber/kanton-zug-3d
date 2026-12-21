import argparse,base64,collections,gzip,hashlib,json,re,struct,zipfile,zlib
import numpy as np
parser=argparse.ArgumentParser(description='Read-only Workflow E comparison of V7.4.0 pilot tile and Workflow D ZIP (NumPy required).')
parser.add_argument('html'); parser.add_argument('artifact'); args=parser.parse_args(); p=args.html
raw=open(p,'rb').read()
d=json.loads(re.search(rb'<script id="daten" type="application/json">(.*?)</script>',raw,re.S)[1]); b=next(b for b in d['bloecke'] if b['blatt']=='1131-23')
dec=lambda k,t: np.frombuffer(zlib.decompress(base64.b64decode(b[k])),dtype=t)
v=dec('pos','<i2').reshape(-1,3); idx=dec('idx','<u4').reshape(-1,3); ends=dec('geb_ende','<u4')
html=v[idx]; origin=np.array(b['ursprung']); scale=100/d['raster_cm']
def keys(tris):
 return collections.Counter(tuple(sorted(map(tuple,t))) for t in tris)
H=keys(html)
def read(w):
 def geom(off=0):
  endian,typ,n=struct.unpack_from('<BII',w,off); assert endian==1
  off+=9
  if typ in (1016,1006):
   g=[]
   for i in range(n):
    a,off=geom(off);g.append(a)
   return (typ,g),off
  assert typ in (1017,1003),typ
  rings=[]
  for _ in range(n):
   m,=struct.unpack_from('<I',w,off);off+=4
   a=np.frombuffer(w,dtype='<f8',count=m*3,offset=off).reshape(-1,3); off+=m*24; rings.append(a)
  return (typ,rings),off
 g,end=geom();assert end==len(w);return g
with zipfile.ZipFile(args.artifact) as z:
 assert z.testzip() is None
 report=json.loads(z.read('report.json')); assert report['layer']=='Building_solid' and report['crs']==d['crs'] and not report['issues']
 rows=[json.loads(l) for l in gzip.decompress(z.read('buildings.jsonl.gz')).splitlines()]
assert len(rows)==len(ends)==b['gebaeude'] and len({r['fid'] for r in rows})==len(rows)
assert ends[-1]==len(idx) and np.all(ends[1:]>ends[:-1]) and idx.max()<len(v)
tin=[]; polys=[]; boxes=[]; counts=[]
for r in rows:
 typ,parts=read(bytes.fromhex(r['wkb_hex']))
 pts=np.concatenate([ring for _,rings in parts for ring in rings])
 q=(pts-origin)*scale;boxes.append(np.array([q.min(0),q.max(0)]))
 if typ==1016:
  ts=np.array([rings[0][:3] for _,rings in parts]);tin.append(ts);counts.append(len(ts))
 else: polys.append((r['fid'],parts));counts.append(-1)
T=np.concatenate(tin); q=(T-origin)*scale
print('hash',hashlib.sha256(raw).hexdigest(),'TIN',len(T),'polys',len(polys), 'HTML',len(html))
for name,fn in [('rint',np.rint),('floor',np.floor),('ceil',np.ceil),('trunc',np.trunc),('half_up',lambda x:np.floor(x+.5)),('absolute_rint',lambda x:np.rint(T*scale)-origin*scale)]:
 K=keys(fn(q).astype('int64')); print(name,sum((K&H).values()),flush=True)
# match buildings by bounding box tolerance (all axes within 1 raster cell)
hs=np.split(html,ends[:-1]); hb=np.array([[a.min((0,1)),a.max((0,1))] for a in hs]); sb=np.array(boxes)
print('same sequence bbox <=1',np.sum(np.max(abs(hb-sb),axis=(1,2))<=1),'triangle count same',sum(len(a)==c for a,c in zip(hs,counts)))
for tol in [.50001,1.00001,2.00001]:
 matches=[np.flatnonzero(np.max(abs(hb-x),axis=(1,2))<=tol) for x in sb]
 unique=[(i,int(m[0])) for i,m in enumerate(matches) if len(m)==1]
 print('bbox',tol,'unique',len(unique),'none',sum(not len(m) for m in matches),'ambiguous',sum(len(m)>1 for m in matches),'same index',sum(i==j for i,j in unique),'distinct target',len(set(j for _,j in unique)))
# ring integrity and edge incidence for polygon surfaces including holes
for fid,parts in polys:
 ed=collections.Counter(); unclosed=0; short=0; rings_n=0
 for typ,rings in parts:
  for ring in rings:
   rings_n+=1; unclosed+=int(not np.array_equal(ring[0],ring[-1]));short+=int(len(ring)<4)
   for a,c in zip(ring,ring[1:]):ed[tuple(sorted([tuple(a),tuple(c)]))]+=1
 print('poly',fid,'faces',len(parts),'rings',rings_n,'unclosed',unclosed,'short',short,'open',sum(n==1 for n in ed.values()),'nonmanifold',sum(n>2 for n in ed.values()))
delta=hb-sb
print('bbox deltas quantiles (raster units)', np.quantile(delta,[0,.01,.25,.5,.75,.99,1],axis=0))
print('first 12 deltas',delta[:12])
print('counts diff indices',[i for i,(a,c) in enumerate(zip(hs,counts)) if c>=0 and len(a)!=c])
# per building exact vertex sets, compare coordinate difference of extrema and per-axis spatial agreement
print('XY bbox and max Z within 5cm',sum(np.max(abs(delta[:,:,0:2]),axis=(1,2))<=.500001),sum(abs(delta[:,1,2])<=.500001))
raised=delta[:,0,2]>.500001
print('raised >5cm',sum(raised),'median raised m',np.median(delta[raised,0,2])/scale,'max m',max(delta[:,0,2])/scale)
print('raised >10cm',sum(delta[:,0,2]>1.000001),'raised >1m',sum(delta[:,0,2]>10.000001))
print('XY triangle multiset',sum((keys(np.rint(q[:,:,:2]).astype('int64'))&keys(html[:,:,:2])).values()))

# Diagnostic hypothesis only: compare triangles after a *virtual* lower-height clamp.
# Never write or modify source geometry. Same-index association is only a candidate;
# horizontal triangle multiset and extents independently support it.
clamp_common=0; same_xy=0; j=0
for i,c in enumerate(counts):
 if c<0: continue
 a=np.rint((tin[j]-origin)*scale).astype('int64'); j+=1
 same_xy+=int(keys(a[:,:,:2])==keys(hs[i][:,:,:2]))
 a[:,:,2]=np.maximum(a[:,:,2],hb[i,0,2])
 clamp_common+=sum((keys(a)&keys(hs[i])).values())
print('TIN features with identical per-feature XY triangle multiset',same_xy)
print('virtual clamp triangle matches (diagnostic only)',clamp_common)
