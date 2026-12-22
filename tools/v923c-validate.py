"""Independent V9.23-C validation; no coordinate changes, no clipping, no release."""
import argparse,csv,gzip,hashlib,json,math,re,stat,tempfile,zipfile
from collections import Counter
from pathlib import Path,PurePosixPath
from osgeo import gdal,ogr
from urllib.parse import urlparse
RUN_COMMIT='6545485ecd83da29cba5834a00b1d0c922d25425'
BUILD='ch.swisstopo.swissbuildings3d_3_0'
TERRAIN='ch.swisstopo.swissalti3d'
PILOT='1131-23'
def require(ok,msg):
 if not ok: raise ValueError(msg)
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def load(p):return json.loads(p.read_text())
def unique(rows,key):
 d={}
 for r in rows:
  k=r[key];require(k not in d,'duplicate '+str(k));d[k]=r
 return d
def asset(a,product,item,suffix):
 require(a['collection']==product and a['item']==item,'asset identity')
 u=urlparse(a['href'])
 require(u.scheme=='https' and u.netloc=='data.geo.admin.ch' and u.path==f'/{product}/{item}/{item}{suffix}' and not u.query and not u.fragment,'asset path')
def unpack(src,dst):
 with zipfile.ZipFile(src) as z:
  seen=set();size=0
  for i in z.infolist():
   p=PurePosixPath(i.filename);size+=i.file_size
   require(not p.is_absolute() and '..' not in p.parts and '\\' not in i.filename and i.filename not in seen and not stat.S_ISLNK(i.external_attr>>16) and size<=1024**3,'unsafe archive')
   seen.add(i.filename)
  require(z.testzip() is None,'invalid ZIP CRC');z.extractall(dst)
 db=list(dst.rglob('*.gdb'));require(len(db)==1 and db[0].is_dir(),'GDB count')
 return db[0]
def compare_layer(db,stream,tile,source_sha,record):
 ds=gdal.OpenEx(str(db),gdal.OF_VECTOR|gdal.OF_READONLY);require(ds is not None,'cannot open vector')
 layer=ds.GetLayerByName('Building_solid');require(layer is not None,'missing layer')
 crs=layer.GetSpatialRef();require(crs is not None and crs.GetAuthorityCode(None)=='2056','unexpected CRS')
 # Re-read source independently; compare native WKB bytes and IDs, not just export roundtrip.
 rows={};h=hashlib.sha256();types=Counter();bounds=[math.inf]*3+[-math.inf]*3;wkb_hashes=set()
 with gzip.open(stream,'rb') as f:
  for line in f:
   h.update(line);r=json.loads(line);fid=r['fid'];w=bytes.fromhex(r['wkb_hex']);sha=hashlib.sha256(w).hexdigest()
   require(r['tile']==tile and r['sourceArchiveSha256']==source_sha and type(fid) is int and fid>=0 and fid not in rows and sha==r['wkbSha256'],'export identity/hash/FID')
   rows[fid]=(w,r['geometryType']);wkb_hashes.add(sha)
 require(h.hexdigest()==record['uncompressedJsonlSha256'],'stream hash')
 count=0
 for feat in layer:
  fid=feat.GetFID();g=feat.GetGeometryRef();require(g is not None and g.Is3D() and not g.IsEmpty(),'source geometry missing')
  require(fid in rows,'missing source FID')
  w,typ=rows.pop(fid);require(w==bytes(g.ExportToIsoWkb()) and typ==g.GetGeometryName(),'raw source vs WKB mismatch')
  e=g.GetEnvelope3D();require(all(math.isfinite(v) for v in e),'nonfinite bounds')
  require(2500000<=e[0]<=e[1]<=2900000 and 1000000<=e[2]<=e[3]<=1400000,'outside plausible LV95')
  for j in range(3):bounds[j]=min(bounds[j],e[2*j]);bounds[3+j]=max(bounds[3+j],e[2*j+1])
  count+=1;types[typ]+=1
 require(not rows and count==layer.GetFeatureCount()==record['expected']==record['extracted'],'feature count mismatch')
 require(dict(types)==record['geometryTypes'],'geometry type totals mismatch')
 return {'tile':tile,'count':count,'boundsENH':bounds if count else None,'geometryTypes':dict(types),'uniqueGeometryHashes':len(wkb_hashes)},wkb_hashes
def terrain_validate(t,inv):
 (e0,n0),(e1,n1)=inv['reference']['boundaryBoundsEN'];keys={f'{e}-{n}' for e in range(math.floor(e0/1000),math.ceil(e1/1000)) for n in range(math.floor(n0/1000),math.ceil(n1/1000))}
 rows=unique(t['tiles'],'key');require(set(rows)==keys and len(keys)==t['tileCount'],'terrain coverage grid mismatch')
 missing=[];none=[];pilot=[];years=Counter()
 for key,r in sorted(rows.items()):
  e,n=map(int,key.split('-'));require(r['boundsEN']==[e*1000,n*1000,(e+1)*1000,(n+1)*1000] and r['selected'] is None,'terrain bounds or unexpected selection')
  c=r['candidates'];seen=set()
  for a in c:
   y=a['year'];require(type(y) is int and 1900<=y<=2100,'terrain year')
   asset(a,TERRAIN,f'swissalti3d_{y}_{key}','_2_2056_5728.tif');require(a['href'] not in seen,'duplicate terrain asset');seen.add(a['href']);years[y]+=1
  has=any(a['year']==2026 for a in c);require(has==r['has2026'],'2026 flag mismatch')
  if not has: missing.append({'key':key,'availableYears':sorted({a['year'] for a in c})})
  if not c:none.append(key)
  ispilot=2681<=e<2686 and 1223<=n<1228;require(r['pilot2026']==ispilot,'pilot flag mismatch')
  if ispilot:pilot.append({'key':key,'has2026':has})
 require(len(keys)-len(none)==t['withAnyCandidate'] and len(keys)-len(missing)==t['with2026'] and len(none)==t['withoutCandidate'],'terrain summary mismatch')
 return {'rectangleTiles':len(keys),'withAnyCandidate':len(keys)-len(none),'with2026':len(keys)-len(missing),'missing2026':missing,'withoutCandidate':none,'pilotTiles':pilot,'candidateCountsByYear':dict(years),'terrainRastersVerified':0,'selectionMade':False}
def validate(root,inv,report):
 require(report['commit']==RUN_COMMIT and report['buildingEdition']==2025 and report['releaseAllowed'] is False and not report['errors'],'unexpected acquisition status')
 ref=unique(inv['reference']['referenceDecodedBlocks'],'block');tiles=unique(report['tiles'],'tile');assets=load(root/'building-assets.json')
 require(len(ref)==26 and set(ref)==set(tiles)==set(assets),'tile set mismatch')
 require({p.name for p in (root/'raw').iterdir()}=={k+'.zip' for k in ref} and {p.name for p in (root/'wkb').iterdir()}=={k+'.jsonl.gz' for k in ref},'unexpected file set')
 results=[];global_hashes=set();cross_hits=0
 for tile,r in sorted(tiles.items()):
  a=assets[tile];require(r['asset']==a and r['status']=='verified_original_extraction','unverified acquisition');asset(a,BUILD,'swissbuildings3d_3_0_2025_'+tile,'_2056_5728.gdb.zip')
  raw=root/'raw'/(tile+'.zip');wkb=root/'wkb'/(tile+'.jsonl.gz')
  require(raw.stat().st_size==r['rawBytes'] and wkb.stat().st_size==r['wkbBytes'] and digest(raw)==r['rawSha256'] and digest(wkb)==r['wkbSha256'],'file size/hash mismatch')
  if tile==PILOT:require(r['rawSha256']==inv['pilot']['datasetSha256'],'pilot source changed')
  with tempfile.TemporaryDirectory() as tmp:
   row,hs=compare_layer(unpack(raw,Path(tmp)),wkb,tile,r['rawSha256'],r)
  cross_hits+=len(global_hashes&hs);global_hashes.update(hs);row['referenceCount']=ref[tile]['buildings'];row['rawSha256']=r['rawSha256'];row['wkbSha256']=r['wkbSha256'];results.append(row)
  print(tile,'independent_source_match',row['count'],flush=True)
 total=sum(x['count'] for x in results)
 require(total==report['featuresAcrossUnclippedTiles'] and report['verifiedExtractedTiles']==report['catalogueResolvedTiles']==report['requestedTiles']==len(results),'building summary mismatch')
 require(sum(x['rawBytes'] for x in tiles.values())==report['rawBytes'] and sum(x['wkbBytes'] for x in tiles.values())==report['wkbBytes'],'byte totals mismatch')
 t=terrain_validate(load(root/'terrain-candidates.json'),inv)
 require(t['with2026']==report['terrainSummary']['with2026'] and t['rectangleTiles']==report['terrainSummary']['tileCount'],'cross-report terrain mismatch')
 return {'version':'V9.23-C','acquisitionCommit':RUN_COMMIT,'gdal':gdal.VersionInfo(),'sourceTileCount':len(results),'sourceFeatures':total,'referenceFeatures':sum(x['referenceCount'] for x in results),'crossTileRepeatedExactGeometryHashes':cross_hits,'tiles':results,'terrain':t,'additionalBuildingCatalogueCandidates':report['buildingCatalogueAdditional2025Items'],'scope':'unclipped source tiles, not canton extent','geometryChanged':False,'boundaryCertified':False,'releaseAllowed':False}
def main():
 p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('inventory',type=Path);p.add_argument('inventory_sha');p.add_argument('out',type=Path);a=p.parse_args()
 require(digest(a.inventory)==a.inventory_sha,'inventory hash changed')
 a.out.mkdir(parents=True,exist_ok=True)
 try:
  r=validate(a.root,load(a.inventory),load(a.root/'report.json'))
  (a.out/'validation.json').write_text(json.dumps(r,indent=2)+'\n')
  with (a.out/'tiles.csv').open('w',newline='') as f:
   w=csv.DictWriter(f,fieldnames=list(r['tiles'][0]));w.writeheader();w.writerows(r['tiles'])
  print(json.dumps({k:v for k,v in r.items() if k!='tiles'},indent=2))
 except Exception as e:
  (a.out/'failure.json').write_text(json.dumps({'error':str(e),'releaseAllowed':False})+'\n');raise
if __name__=='__main__':gdal.UseExceptions();ogr.UseExceptions();main()
