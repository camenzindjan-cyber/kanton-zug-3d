"""Read-only audit of the user-supplied, quantized whole-canton reference and exact pilot.
Requires Python 3, NumPy, SciPy, Matplotlib. Does not import or modify any mesh.
"""
import argparse, base64, csv, gzip, hashlib, json, re, zipfile, zlib, struct
from pathlib import Path
from collections import Counter
import numpy as np
from scipy.spatial import cKDTree
from matplotlib.path import Path as MplPath
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
def req(v,msg):
 if not v:raise ValueError(msg)
def filehash(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(Path(p).read_text())
def decode(b,key,dtype,n):
 raw=base64.b64decode(b[key],validate=True)
 size=n*np.dtype(dtype).itemsize
 decomp=zlib.decompressobj();data=decomp.decompress(raw,size+1)
 req(len(data)==size and decomp.eof and not decomp.unused_data and not decomp.unconsumed_tail,key+' payload size or stream')
 return np.frombuffer(data,dtype=dtype),len(raw),sha(data)
def mesh(b,building=False):
 nv=b['ecken'];nt=b['dreiecke']
 req(isinstance(nv,int) and isinstance(nt,int) and 0<nv<=10**7 and 0<nt<=10**7,'mesh size')
 pos,z1,h1=decode(b,'pos','<i2',nv*3);idx,z2,h2=decode(b,'idx','<u4',nt*3)
 req(int(idx.max())<nv,'index out of range')
 q=pos.reshape(-1,3);idx=idx.reshape(-1,3);other={};compressed=z1+z2
 if building:
  art,z3,h3=decode(b,'art','u1',nt);req(int(art.max())<=2,'invalid surface type')
  ends,z4,h4=decode(b,'geb_ende','<u4',b['gebaeude'])
  req(int(ends[-1])==nt and np.all(np.diff(ends.astype(np.int64),prepend=0)>0),'invalid building ranges')
  other={'art':art,'ends':ends,'artSha256':h3,'endsSha256':h4};compressed+=z3+z4
 return q,idx,other,{'vertices':nv,'triangles':nt,'compressedPayloadBytes':compressed,'positionSha256':h1,'indexSha256':h2}
def bounds(x):return [x.min(0).tolist(),x.max(0).tolist()]
def triangle_hits(tris,xs,zs):
 # Exact point-in-triangle test on the chosen regular sample grid, not rasterized area.
 dx=xs[1]-xs[0];dz=zs[1]-zs[0]
 l=np.ceil((tris.min(1)-[xs[0],zs[0]])/[dx,dz]-1e-10).astype(int)
 h=np.floor((tris.max(1)-[xs[0],zs[0]])/[dx,dz]+1e-10).astype(int)
 l=np.maximum(l,0);h=np.minimum(h,[len(xs)-1,len(zs)-1])
 valid=np.all(l<=h,axis=1);ids=np.flatnonzero(valid)
 count=np.zeros((len(zs),len(xs)),dtype=np.uint32)
 for i in ids:
  a,b,c=tris[i];u=b-a;v=c-a;det=u[0]*v[1]-u[1]*v[0]
  if abs(det)<1e-12:continue
  X,Z=np.meshgrid(xs[l[i,0]:h[i,0]+1],zs[l[i,1]:h[i,1]+1]);X=X-a[0];Z=Z-a[1]
  s=(X*v[1]-Z*v[0])/det;t=(u[0]*Z-u[1]*X)/det
  count[l[i,1]:h[i,1]+1,l[i,0]:h[i,0]+1]+=(s>=-1e-9)&(t>=-1e-9)&(s+t<=1+1e-9)
 return count
def original_bounds(w):
 e,t,n=struct.unpack_from('<BII',w);req(e==1 and t in (1006,1016),'unsupported WKB type');off=9
 mins=np.full(3,np.inf);maxs=np.full(3,-np.inf)
 for _ in range(n):
  e,child,nr=struct.unpack_from('<BII',w,off);off+=9
  req(e==1 and child==(1003 if t==1006 else 1017) and nr>0,'unsupported WKB child')
  for j in range(nr):
   npnt,=struct.unpack_from('<I',w,off);off+=4
   q=np.frombuffer(w,dtype='<f8',count=npnt*3,offset=off).reshape(-1,3);off+=npnt*24
   req(npnt>=4 and np.isfinite(q).all() and np.array_equal(q[0],q[-1]),'invalid source ring')
   mins=np.minimum(mins,q.min(0));maxs=np.maximum(maxs,q.max(0))
 req(off==len(w),'trailing WKB data')
 return mins,maxs
def pilot_source_check(p,idx):
 req(filehash(p)==idx['sourceSha256'],'pilot archive hash mismatch')
 ids=set();wbounds={}
 with zipfile.ZipFile(p) as z,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz')) as f:
  meta=json.loads(z.read('report.json'));req(meta['crs']==idx['crs'] and meta['layer']=='Building_solid','pilot metadata mismatch')
  for line in f:
   r=json.loads(line);fid=str(r['fid']);req(fid not in ids and fid in idx['buildings'],'unexpected FID')
   w=bytes.fromhex(r['wkb_hex']);req(sha(w)==idx['buildings'][fid]['sourceWkbSha256'],'WKB mismatch '+fid);ids.add(fid);wbounds[fid]=original_bounds(w)
 req(ids==set(idx['buildings']),'missing pilot FID')
 return meta,len(ids),wbounds
def compare_pilot(q,ix,ends,b,ind,root,wbounds):
 raw=np.fromfile(root/'render/positions.bin',dtype='<f4').reshape(-1,3,3)
 origin=ind['origin'];source=np.empty(raw.shape,dtype=np.float64)
 source[:,:,0]=raw[:,:,0].astype(float)+origin[0];source[:,:,1]=origin[1]-raw[:,:,2].astype(float);source[:,:,2]=raw[:,:,1].astype(float)+origin[2]
 ref=q.astype(float)*.1+np.array(b['ursprung'])
 req(len(ends)==len(ind['buildings']),'pilot comparison count mismatch')
 out=[]
 for i,(fid,r) in enumerate(ind['buildings'].items()):
  st=int(ends[i-1]) if i else 0;en=int(ends[i]);a=source[r['byteOffset']//36:(r['byteOffset']+r['byteLength'])//36]
  x=np.unique(a.reshape(-1,3),axis=0);y=np.unique(ref[ix[st:en]].reshape(-1,3),axis=0)
  d1=cKDTree(y).query(x)[0];d2=cKDTree(x).query(y)[0];distance=max(float(d1.max()),float(d2.max()))
  # No FID mapping in reference, ordered correspondence is only a hypothesis.
  original_min,original_max=wbounds[fid]
  render_bound_error=float(np.max(np.abs(np.r_[x.min(0)-original_min,x.max(0)-original_max])))
  box_delta=np.r_[y.min(0)[:2]-original_min[:2],y.max(0)[:2]-original_max[:2]]
  xy_delta=float(np.max(np.abs(box_delta))); bottom=float(y.min(0)[2]-original_min[2]); top=float(y.max(0)[2]-original_max[2])
  out.append({'pilotFid':fid,'referenceOrdinal':i+1,'pilotTriangles':len(a),'referenceTriangles':en-st,'maxBidirectionalVertexDistanceM':round(distance,6),'within0_1m':distance<=.1,'horizontalBboxMaxDifferenceM':round(xy_delta,6),'bottomHeightDifferenceM':round(bottom,6),'topHeightDifferenceM':round(top,6),'bboxAlignedWithin0_1m':xy_delta<=.1,'originalBottomH':round(float(original_min[2]),6),'referenceBottomH':round(float(y.min(0)[2]),6),'renderVsOriginalBoundsMaxDifferenceM':round(render_bound_error,6)})
 return out
def main():
 p=argparse.ArgumentParser()
 for n in ['reference','runtime','pilot','manifest','out']:p.add_argument(n,type=Path)
 a=p.parse_args();a.out.mkdir(exist_ok=True,parents=True)
 html=a.reference.read_text();m=re.search(r'<script id="daten" type="application/json">(.*?)</script>',html,re.S);req(m is not None,'missing reference data')
 d=json.loads(m.group(1));req(d['crs']=='EPSG:2056' and d['raster_cm']==10.0,'unexpected reference CRS/quantization')
 known=load(a.manifest);req(len(known)==122,'invalid manifest')
 for n,h in known.items():req(filehash(a.runtime/n)==h,'runtime changed '+n)
 ind=load(a.runtime/'render/render-index.json');meta,pilot_count,wbounds=pilot_source_check(a.pilot,ind)
 terrain_manifest=load(a.runtime/'terrain/manifest.json');req(len(terrain_manifest['tiles'])==100,'pilot terrain tile count')
 for k,t in terrain_manifest['tiles'].items():
  f=a.runtime/'terrain'/k;req(filehash(f)==t['sha256'] and f.stat().st_size==250000 and np.isfinite(np.fromfile(f,dtype='<f4')).all(),'pilot terrain tile '+k)
 ME,MN=d['mitte_lv95'];blocks=[];pilot_match=None
 req(len({b['blatt'] for b in d['bloecke']})==len(d['bloecke']),'duplicate block')
 for b in d['bloecke']:
  q,ix,o,stat=mesh(b,True);v=q.astype(float)*.1+np.array(b['ursprung'])
  # Reference contains no stable source FIDs; build only transient ordinal ranges.
  stat.update({'block':b['blatt'],'buildings':b['gebaeude'],'boundsENH':bounds(v),'artSha256':o['artSha256'],'endsSha256':o['endsSha256'],'float32PositionsUint32IndicesBytes':b['ecken']*12+b['dreiecke']*12,'state':'REFERENCE_ONLY_ORIGINAL_SOURCE_UNVERIFIED'})
  if b['blatt']=='1131-23':
   pilot_match=compare_pilot(q,ix,o['ends'],b,ind,a.runtime,wbounds)
   stat['state']='REFERENCE_WITH_SEPARATE_VERIFIED_PILOT'
  blocks.append(stat)
 req(sum(b['buildings'] for b in blocks)==d['gebaeude'] and sum(b['triangles'] for b in blocks)==d['dreiecke'],'reference aggregate mismatch')
 req(pilot_match is not None,'expected reference pilot block missing')
 aux=[];terrain=None
 for name,b in d.items():
  if isinstance(b,dict) and 'pos' in b and 'idx' in b:
   q,ix,o,st=mesh(b);v=q.astype(float)*(b['raster_cm']/100)+np.array(b['ursprung'])
   st.update({'layer':name,'quantizationCm':b['raster_cm'],'boundsSceneXYZ':bounds(v),'state':'REFERENCE_ONLY_PROVENANCE_UNVERIFIED'})
   aux.append(st)
   if name=='gelaende':terrain=v[:,[0,2]][ix]
 req(terrain is not None,'reference terrain missing')
 polygon=np.array(d['umriss'],dtype=float);req(polygon.ndim==2 and polygon.shape[1]==2 and np.isfinite(polygon).all(),'invalid boundary')
 step=100.;lo=polygon.min(0);hi=polygon.max(0)
 xs=np.arange(np.floor(lo[0]/step)*step+step/2,np.ceil(hi[0]/step)*step,step);zs=np.arange(np.floor(lo[1]/step)*step+step/2,np.ceil(hi[1]/step)*step,step)
 X,Z=np.meshgrid(xs,zs);inside=MplPath(np.vstack((polygon,polygon[0])),closed=True).contains_points(np.c_[X.ravel(),Z.ravel()]).reshape(X.shape)
 hits=triangle_hits(terrain,xs,zs);covered=inside&(hits>0)
 # Native raster has 2500 nodes per axis, 2 m spacing, extent between outer sample centers.
 pilot_rect=[2681001,1227999-4998,2681001+4998,1227999]
 pilot_inside=inside&(X+ME>=pilot_rect[0])&(X+ME<=pilot_rect[2])&(MN-Z>=pilot_rect[1])&(MN-Z<=pilot_rect[3])
 area=abs(np.dot(polygon[:,0],np.roll(polygon[:,1],-1))-np.dot(polygon[:,1],np.roll(polygon[:,0],-1)))/2
 stats={'version':'V9.23-A','reference':{'sha256':filehash(a.reference),'declaredSource':d['quelle'],'crs':d['crs'],'layerDeclaredInHTML':'Building_solid','sourceDate':None,'originalFileHashesAvailable':False,'buildingQuantizationCm':d['raster_cm'],'buildings':d['gebaeude'],'triangles':d['dreiecke'],'blocks':len(blocks),'uiTileCountClaim':36,'originalCoverageCertified':False,'boundaryAreaKm2Diagnostic':round(area/1e6,3),'boundaryBoundsEN':[ [float(lo[0]+ME),float(MN-hi[1])],[float(hi[0]+ME),float(MN-lo[1])] ],'referenceDecodedBlocks':blocks,'referenceAuxLayers':aux,'waterPolygonCount':len(d['wasser']),'buildingGeometryBuffersBytesEstimate':sum(b['float32PositionsUint32IndicesBytes'] for b in blocks)},
 'pilot':{'buildingCount':pilot_count,'originalArchiveSha256':ind['sourceSha256'],'datasetSha256':meta['source_sha256'],'terrainSourceSha256':terrain_manifest['sourceSha256'],'originalWkbVerified':pilot_count,'runtimeFilesVerified':len(known),'terrainTiles':100,'terrainGridNodes':2500**2,'terrainCellSpacingM':2,'terrainBoundsEN':pilot_rect,'terrainFootprintKm2':round(4998**2/1e6,6),'triangles':sum(r['triangleCount'] for r in ind['buildings'].values())},
 'referenceVsPilot':{'orderedHypothesisOnly':True,'referenceFidsAvailable':False,'sameOrdinalCount':len(pilot_match),'equalTriangleCount':sum(p['pilotTriangles']==p['referenceTriangles'] for p in pilot_match),'within0_1mBidirectionalVertexDistance':sum(p['within0_1m'] for p in pilot_match),'maxBidirectionalVertexDistanceM':max(p['maxBidirectionalVertexDistanceM'] for p in pilot_match),'bboxAlignedWithin0_1m':sum(p['bboxAlignedWithin0_1m'] for p in pilot_match),'alignedBottomRaisedOver0_1m':sum(p['bboxAlignedWithin0_1m'] and p['bottomHeightDifferenceM']>.1 for p in pilot_match),'alignedBottomLoweredOver0_1m':sum(p['bboxAlignedWithin0_1m'] and p['bottomHeightDifferenceM']<-.1 for p in pilot_match),'alignedTopWithin0_1m':sum(p['bboxAlignedWithin0_1m'] and abs(p['topHeightDifferenceM'])<=.1 for p in pilot_match),'maxAlignedBottomRaiseM':max(p['bottomHeightDifferenceM'] for p in pilot_match if p['bboxAlignedWithin0_1m']),'largestBottomRaiseExample':max((p for p in pilot_match if p['bboxAlignedWithin0_1m']),key=lambda p:p['bottomHeightDifferenceM']),'maxRenderVsOriginalBoundsDifferenceM':max(p['renderVsOriginalBoundsMaxDifferenceM'] for p in pilot_match),'noIdMappingApproved':True},
 'coverageSampling':{'spacingM':step,'boundarySampleCount':int(inside.sum()),'referenceTerrainCoveredSamples':int(covered.sum()),'referenceTerrainMissingSamples':int((inside&~covered).sum()),'pilotTerrainCoveredSamples':int(pilot_inside.sum()),'referenceTerrainSampleCoveragePercent':round(float(100*covered.sum()/inside.sum()),4),'pilotTerrainSampleCoveragePercent':round(float(100*pilot_inside.sum()/inside.sum()),4),'notExactAreaOrOfficialBoundaryVerification':True},
 'releaseGate':{'wholeCantonApproved':False,'referenceAsOriginalApproved':False,'geometryChanges':0,'blockers':['No full-canton original WKB archive with per-tile provenance and complete official coverage manifest','Reference quantized; no stable source FID or exact equivalence','Original full-canton native terrain tiles not verified','Reference source date not stated; original full-canton source hashes and licence/provenance documentation not verified','Metadata says 36 tiles while 26 non-empty encoded blocks are present; empty/missing tile list unverified']}}
 (a.out/'inventory.json').write_text(json.dumps(stats,indent=2)+'\n')
 with (a.out/'blocks.csv').open('w') as f:
  w=csv.DictWriter(f,fieldnames=list(blocks[0]));w.writeheader();w.writerows(blocks)
 with (a.out/'pilot-comparison.csv').open('w') as f:
  w=csv.DictWriter(f,fieldnames=list(pilot_match[0]));w.writeheader();w.writerows(pilot_match)
 # Geospatial evidence figure in LV95, no asserted official boundary.
 fig,ax=plt.subplots(figsize=(10,8),dpi=135,layout='constrained')
 ax.scatter(X[covered]+ME,MN-Z[covered],s=1.35,c='#a0b696',label='Referenzgelände: 100-m-Prüfpunkte',rasterized=True)
 missing=inside&~covered
 if missing.any():ax.scatter(X[missing]+ME,MN-Z[missing],s=6,c='#c75340',label='Ohne Referenz-Terrain-Treffer')
 ax.plot(np.r_[polygon[:,0],polygon[0,0]]+ME,MN-np.r_[polygon[:,1],polygon[0,1]],lw=1,color='#394b40',label='Umriss aus Referenz')
 for b in blocks:
  mn,mx=b['boundsENH'];ax.add_patch(Rectangle((mn[0],mn[1]),mx[0]-mn[0],mx[1]-mn[1],fill=False,edgecolor='#b3a269',lw=.65,alpha=.85))
 ax.add_patch(Rectangle((pilot_rect[0],pilot_rect[1]),4998,4998,fill=False,edgecolor='#23648a',lw=2,label='Verifiziertes Pilot-Gelände'))
 ax.set_aspect('equal');ax.ticklabel_format(style='plain',useOffset=False);ax.set_xlabel('LV95 Ost (m)');ax.set_ylabel('LV95 Nord (m)');ax.set_title('V9.23-A · Datenabdeckung\nReferenzblöcke (gelbe Bounding Boxes) und verifiziertes Pilotgelände');ax.legend(loc='best',fontsize=8)
 fig.savefig(a.out/'coverage.png');plt.close(fig)
 print(json.dumps({k:stats[k] for k in ('referenceVsPilot','coverageSampling','releaseGate')},indent=2))
if __name__=='__main__':main()
