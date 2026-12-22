"""Acquire only approved 2026 native 2-m terrain, never fill missing years."""
import argparse,concurrent.futures,hashlib,importlib.util,json,math,os
from pathlib import Path
from urllib.parse import urlparse
import numpy as np
from osgeo import gdal
spec=importlib.util.spec_from_file_location('acq',Path(__file__).with_name('v923b-acquire.py'));acq=importlib.util.module_from_spec(spec);spec.loader.exec_module(acq)
def req(c,m):
 if not c:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def plan(scope,catalog):
 req(scope['version']=='V9.24-A' and scope['boundaryApprovedForScopeOnly'] and not scope['geometryChanged'] and not scope['releaseAllowed'],'invalid scope')
 req(scope['terrainScopeTiles']==len(catalog['scope']),'scope count mismatch')
 rows={r['key']:r for r in catalog['candidates']['tiles']};req(len(rows)==len(catalog['candidates']['tiles']),'duplicate candidate')
 scopekeys={r['key'] for r in catalog['scope']};req(len(scopekeys)==len(catalog['scope']),'duplicate scope')
 pilot={f'{e}-{n}' for e in range(2681,2686) for n in range(1223,1228)};needed=scopekeys|pilot
 out=[];missing=[]
 for key in sorted(needed):
  c=[a for a in rows.get(key,{}).get('candidates',[]) if a['year']==2026]
  if not c:missing.append(key);continue
  item='swissalti3d_2026_'+key;href=f'https://data.geo.admin.ch/{acq.TERRAIN}/{item}/{item}_2_2056_5728.tif'
  req(len(c)==1 and c[0]['collection']==acq.TERRAIN and c[0]['item']==item and c[0]['href']==href,'wrong or ambiguous terrain asset '+key)
  out.append({'key':key,'href':href,'scope':key in scopekeys,'pilot':key in pilot})
 req(set(missing)&scopekeys=={r['key'] for r in catalog['scope'] if not r['has2026']},'unexpected scope missing flags')
 return out,missing
def raster(p,key):
 e,n=map(int,key.split('-'));ds=gdal.Open(str(p));req(ds is not None,'open raster')
 s=ds.GetSpatialRef();req(s is not None and s.GetAuthorityCode(None)=='2056','wrong CRS')
 req(tuple(ds.GetGeoTransform())==(1000*e,2,0,1000*(n+1),0,-2),'incorrect pixel grid')
 req(ds.RasterXSize==500 and ds.RasterYSize==500 and ds.RasterCount==1,'incorrect raster dimensions')
 b=ds.GetRasterBand(1);req(b.DataType==gdal.GDT_Float32,'not native Float32')
 req(b.GetScale() in (None,1.0) and b.GetOffset() in (None,0.0),'scaled heights')
 a=b.ReadAsArray();nd=b.GetNoDataValue();req(np.isfinite(a).all() and (nd is None or not np.any(a==nd)) and np.all(b.GetMaskBand().ReadAsArray()!=0),'invalid sample')
 return a.astype('<f4',copy=False),{'crsWkt':s.ExportToWkt(),'transform':list(ds.GetGeoTransform()),'samples':int(a.size),'min':float(a.min()),'max':float(a.max()),'sampleSha256':sha(a.astype('<f4',copy=False).tobytes())}
def check_pilot(grid,manifest):
 req(grid.shape==(2500,2500) and grid.dtype==np.dtype('<f4'),'pilot shape/type')
 tiles=manifest['tiles'];req(set(tiles)=={str(i)+'.bin' for i in range(100)},'manifest tile set')
 bad=[]
 for y in range(10):
  for x in range(10):
   k=str(y*10+x)+'.bin';b=grid[y*250:(y+1)*250,x*250:(x+1)*250].tobytes()
   if sha(b)!=tiles[k]['sha256'] or len(b)!=tiles[k]['bytes']:bad.append(k)
 axis=list(range(0,2500,10))+[2499];coarse=grid[np.ix_(axis,axis)].tobytes()
 return {'nativeSamples':int(grid.size),'matchingRuntimeBlocks':100-len(bad),'differentRuntimeBlocks':bad,'coarseMatch':sha(coarse)==manifest['coarse']['sha256'] and len(coarse)==manifest['coarse']['bytes']}
def acquire(r,out):
 key=r['key'];p=out/'raw'/('swissalti3d_2026_'+key+'_2_2056_5728.tif')
 try:
  h,n=acq.download(r['href'],p);a,meta=raster(p,key);r=dict(r,**meta,sha256=h,bytes=n,status='verified');print(key,'verified',flush=True);return r,a if r['pilot'] else None
 except Exception as e:
  p.unlink(missing_ok=True);r=dict(r,status='failed',error=str(e));print(key,'failed',str(e),flush=True);return r,None
def main():
 p=argparse.ArgumentParser();p.add_argument('scope',type=Path);p.add_argument('pilot_manifest',type=Path);p.add_argument('out',type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True);(a.out/'raw').mkdir(exist_ok=True)
 rd=lambda f:json.loads(f.read_text())
 scope=rd(a.scope/'summary.json');pl,missing=plan(scope,{'scope':rd(a.scope/'terrain-scope.json'),'candidates':rd(a.scope/'terrain-candidates.json')})
 records=[];grid=np.full((2500,2500),np.nan,dtype='<f4')
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
  fs=[pool.submit(acquire,r,a.out) for r in pl]
  for f in concurrent.futures.as_completed(fs):
   r,ar=f.result();records.append(r)
   if ar is not None:
    e,n=map(int,r['key'].split('-'));x=(e-2681)*500;y=(1227-n)*500;grid[y:y+500,x:x+500]=ar
   (a.out/'partial-report.json').write_text(json.dumps({'tiles':records,'missing2026':missing,'releaseAllowed':False},indent=2)+'\n')
 pilot=check_pilot(grid,rd(a.pilot_manifest)) if np.isfinite(grid).all() else {'complete':False}
 failures=[r['key'] for r in records if r['status']!='verified']
 summary={'version':'V9.24-B','boundarySha256':scope['boundarySha256'],'requested2026':len(pl),'verified2026':len(records)-len(failures),'missing2026':missing,'failed':failures,'pilotCrossCheck':pilot,'scope2026Verified':sum(r['scope'] and r['status']=='verified' for r in records),'geometryChanged':False,'releaseAllowed':False,'terrainEdition':2026,'verticalReference':'LN02 per native asset identifier 5728','source':'swissALTI3D','attribution':'©swisstopo'}
 (a.out/'report.json').write_text(json.dumps(dict(summary,tiles=sorted(records,key=lambda x:x['key'])),indent=2)+'\n');print(json.dumps(summary,indent=2))
 return int(bool(failures) or pilot.get('matchingRuntimeBlocks')!=100 or not pilot.get('coarseMatch'))
if __name__=='__main__':gdal.UseExceptions();raise SystemExit(main())
