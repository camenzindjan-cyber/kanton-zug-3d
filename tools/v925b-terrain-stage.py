"""Native sample chunks and seam coordinates, no interpolation or mesh edits."""
import argparse,hashlib,json,math,concurrent.futures
from pathlib import Path
import numpy as np
from osgeo import gdal
def req(c,m):
 if not c:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def split(a):
 req(a.shape==(500,500) and a.dtype==np.dtype('<f4') and np.isfinite(a).all(),'invalid native array')
 blocks=[a[y:y+250,x:x+250].tobytes() for y in (0,250) for x in (0,250)]
 r=np.empty((500,500),dtype='<f4')
 for i,b in enumerate(blocks):
  y=(i//2)*250;x=(i%2)*250;r[y:y+250,x:x+250]=np.frombuffer(b,dtype='<f4').reshape(250,250)
 req(r.tobytes()==a.tobytes(),'native split mismatch')
 axis=list(range(0,500,10))+[499]
 return blocks,a[np.ix_(axis,axis)].tobytes(),axis
def neighbors(k,keys):
 e,n=map(int,k.split('-'));out={}
 for d,dx,dy in [('west',-1,0),('east',1,0),('north',0,1),('south',0,-1),('nw',-1,1),('ne',1,1),('sw',-1,-1),('se',1,-1)]:
  p=f'{e+dx}-{n+dy}';out[d]=p if p in keys else None
 return out
def stage(t,raw,out,keys):
 k=t['key'];e,n=map(int,k.split('-'));p=raw/('swissalti3d_2026_'+k+'_2_2056_5728.tif')
 req(digest(p)==t['sha256'] and p.stat().st_size==t['bytes'],'raw TIFF hash/size')
 ds=gdal.Open(str(p));req(ds is not None and ds.RasterXSize==500 and ds.RasterYSize==500 and ds.RasterCount==1,'raster dimensions')
 req(list(ds.GetGeoTransform())==t['transform']==[1000*e,2,0,1000*(n+1),0,-2],'grid transform')
 req(ds.GetSpatialRef().GetAuthorityCode(None)=='2056','CRS')
 band=ds.GetRasterBand(1);req(band.DataType==gdal.GDT_Float32 and band.GetScale() in (None,1.0) and band.GetOffset() in (None,0.0),'native sample type')
 a=band.ReadAsArray().astype('<f4',copy=False);req(sha(a.tobytes())==t['sampleSha256'],'native sample hash')
 blocks,coarse,axis=split(a);tile=out/'tiles'/k;tile.mkdir(parents=True,exist_ok=True)
 records=[]
 for i,b in enumerate(blocks):
  p=tile/f'{i}.bin';p.write_bytes(b);req(digest(p)==sha(b),'written block hash');records.append({'file':f'tiles/{k}/{i}.bin','sha256':sha(b),'bytes':len(b),'xOffset':(i%2)*250,'yOffset':(i//2)*250})
 p=tile/'coarse.bin';p.write_bytes(coarse);req(digest(p)==sha(coarse),'overview hash')
 return {'key':k,'sourceSha256':t['sha256'],'nativeSampleSha256':t['sampleSha256'],'sampleOriginEN':[1000*e+1,1000*(n+1)-1],'spacingEN':[2,-2],'blocks':records,'coarse':{'file':f'tiles/{k}/coarse.bin','sha256':sha(coarse),'bytes':len(coarse),'nativeIndices':axis},'neighbors':neighbors(k,keys)}
def main():
 p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('out',type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
 r=json.loads((a.input/'report.json').read_text());req(r['version']=='V9.24-B' and r['verified2026']==289 and not r['failed'] and not r['missing2026'],'terrain verification gate')
 rows=r['tiles'];keys={t['key'] for t in rows};req(len(keys)==len(rows)==289 and all(t['status']=='verified' and t['scope'] for t in rows),'tile identity')
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:records=list(ex.map(lambda t:stage(t,a.input/'raw',a.out,keys),rows))
 records.sort(key=lambda t:t['key'])
 # A seam is an adjacency in the global native 2m lattice, not equal height values.
 by={t['key']:t for t in records};edges=0;diagonal=0
 for t in records:
  x,y=t['sampleOriginEN']
  for d,dx,dy in [('east',1000,0),('north',0,1000),('ne',1000,1000),('nw',-1000,1000)]:
   k=t['neighbors'][d]
   if k:
    u=by[k];req(u['sampleOriginEN']==[x+dx,y+dy],'global lattice seam mismatch')
    if d in ('east','north'):edges+=1
    else:diagonal+=1
 summary={'version':'V9.25-B','boundarySha256':r['boundarySha256'],'tiles':len(records),'nativeSamples':len(records)*250000,'detailBlocks':len(records)*4,'bytesDetail':len(records)*1000000,'bytesOverview':sum(t['coarse']['bytes'] for t in records),'verifiedEdgeAdjacencies':edges,'verifiedDiagonalAdjacencies':diagonal,'heightResampled':False,'geometryChanged':False,'releaseAllowed':False,'format':'Float32 LE original absolute heights, north-to-south rows; seam vertices distinct 2m sample positions; no mesh generated'}
 (a.out/'manifest.json').write_text(json.dumps(dict(summary,tileRecords=records),indent=2)+'\n');(a.out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
if __name__=='__main__':gdal.UseExceptions();main()
