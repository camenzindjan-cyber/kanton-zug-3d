"""V9.23-B: exact 2025 building assets from approved swisstopo STAC, raw GDB + lossless ISO WKB.
No cropping, no geometry repair, no runtime import. Terrain catalogue candidates only.
"""
import argparse, concurrent.futures, datetime, gzip, hashlib, json, math, os, re, shutil, stat, sys, tempfile, zipfile
from pathlib import Path, PurePosixPath
from urllib.parse import urlencode, urljoin, urlparse
from urllib.request import urlopen, Request
from osgeo import gdal, ogr
BASE='https://data.geo.admin.ch/api/stac/v0.9/'
HOST='data.geo.admin.ch'
BUILD='ch.swisstopo.swissbuildings3d_3_0'
TERRAIN='ch.swisstopo.swissalti3d'
PILOT='1131-23'
PILOT_SHA='5a4b3bf464d42bfb05da633315be3159b22c5b6c2f57a74a332b7d2851310b3c'
MAX_FILE=100*1024**2
MAX_EXPAND=1024**3
BBOX='8.35,47.05,8.75,47.30' # conservative discovery envelope, not official canton boundary
def require(c,m):
 if not c:raise ValueError(m)
def urlcheck(url):
 x=urlparse(url);require(x.scheme=='https' and x.hostname==HOST and x.username is None and x.password is None and x.port in (None,443),'unexpected URL '+url)
def fetch(url):
 urlcheck(url)
 with urlopen(Request(url,headers={'User-Agent':'ZUG3D-QA/9.23-B'}),timeout=45) as r:
  urlcheck(r.geturl());raw=r.read(32*1024**2+1);require(len(raw)<=32*1024**2,'catalogue oversize');return json.loads(raw)
def pages(collection):
 url=BASE+'collections/'+collection+'/items?'+urlencode({'bbox':BBOX,'limit':100});seen=set()
 while url:
  require(url not in seen and len(seen)<100,'STAC pagination loop/limit');seen.add(url)
  page=fetch(url)
  for item in page['features']:yield item
  links=[l for l in page.get('links',[]) if l.get('rel')=='next'];require(len(links)<=1,'multiple next links')
  if links:require(links[0].get('method','GET')=='GET','unsupported STAC pagination')
  url=urljoin(url,links[0]['href']) if links else None
def metadata(item,href,collection):
 props=item.get('properties',{});return {'collection':collection,'item':item['id'],'datetime':props.get('datetime'),'start_datetime':props.get('start_datetime'),'end_datetime':props.get('end_datetime'),'href':href,'catalogueProperties':props,'attribution':'©swisstopo'}
def building_asset(item,tile):
 expected=f'swissbuildings3d_3_0_2025_{tile}';require(item['id']==expected,'wrong edition/tile')
 suffix=expected+'_2056_5728.gdb.zip';matches=[]
 for v in item.get('assets',{}).values():
  href=v.get('href','')
  if href.endswith('/'+suffix):urlcheck(href);require(urlparse(href).path=='/'+BUILD+'/'+expected+'/'+suffix,'unexpected asset path');matches.append(href)
 require(len(set(matches))==1,'exact 2025 GDB asset unavailable or ambiguous')
 return metadata(item,matches[0],BUILD)
def terrain_candidates(items,bounds):
 (e0,n0),(e1,n1)=bounds;expected={(e,n) for e in range(math.floor(e0/1000),math.ceil(e1/1000)) for n in range(math.floor(n0/1000),math.ceil(n1/1000))}
 by={k:[] for k in expected}
 for item in items:
  m=re.fullmatch(r'swissalti3d_(\d{4})_(\d+)-(\d+)',item.get('id',''))
  if not m:continue
  yr,e,n=map(int,m.groups())
  if (e,n) not in by:continue
  suffix=item['id']+'_2_2056_5728.tif'
  for a in item.get('assets',{}).values():
   href=a.get('href','')
   if href.endswith('/'+suffix):
    urlcheck(href);require(urlparse(href).path=='/'+TERRAIN+'/'+item['id']+'/'+suffix,'unexpected terrain URL')
    by[e,n].append(dict(metadata(item,href,TERRAIN),year=yr))
 rows=[]
 for (e,n),candidates in sorted(by.items()):
  candidates=list({x['href']:x for x in candidates}.values());candidates.sort(key=lambda r:(r['year'],r['href']),reverse=True)
  rows.append({'key':f'{e}-{n}','boundsEN':[1000*e,1000*n,1000*(e+1),1000*(n+1)],'candidates':candidates,'has2026':any(r['year']==2026 for r in candidates),'pilot2026':2681<=e<2686 and 1223<=n<1228,'selected':None})
 return {'scope':'rectangle from reference boundary bounds; not official extent; no terrain asset selected or downloaded','tiles':rows,'tileCount':len(rows),'withAnyCandidate':sum(bool(r['candidates']) for r in rows),'with2026':sum(r['has2026'] for r in rows),'withoutCandidate':sum(not r['candidates'] for r in rows)}
def download(url,p):
 urlcheck(url);h=hashlib.sha256();n=0
 with urlopen(Request(url,headers={'User-Agent':'ZUG3D-QA/9.23-B'}),timeout=90) as r,p.open('wb') as f:
  urlcheck(r.geturl())
  while True:
   b=r.read(1024*1024)
   if not b:break
   n+=len(b);require(n<=MAX_FILE,'archive exceeds size cap');f.write(b);h.update(b)
 require(n>0,'empty file');return h.hexdigest(),n
def unpack(p,dest):
 with zipfile.ZipFile(p) as z:
  names=set();size=0
  for i in z.infolist():
   q=PurePosixPath(i.filename)
   require(not q.is_absolute() and '..' not in q.parts and '\\' not in i.filename and i.filename not in names,'unsafe or duplicate member')
   require(not stat.S_ISLNK(i.external_attr>>16),'symlink')
   names.add(i.filename);size+=i.file_size;require(size<=MAX_EXPAND,'archive expands beyond cap')
  require(z.testzip() is None,'archive CRC error');z.extractall(dest)
 dbs=list(dest.rglob('*.gdb'));require(len(dbs)==1 and dbs[0].is_dir(),'expected one GDB')
 return dbs[0]
def inspect(g):
 name=g.GetGeometryName()
 if name in ('TRIANGLE','POLYGON'):
  require(g.GetGeometryCount()>0,'empty polygon')
  if name=='TRIANGLE':require(g.GetGeometryCount()==1,'triangle rings')
  for i in range(g.GetGeometryCount()):
   ring=g.GetGeometryRef(i);pts=[ring.GetPoint(j) for j in range(ring.GetPointCount())]
   require(len(pts)>=4 and pts[0]==pts[-1] and all(math.isfinite(v) for p in pts for v in p),'invalid ring')
   if name=='TRIANGLE':require(len(pts)==4,'invalid triangle')
  return int(name=='TRIANGLE')
 require(name in ('TIN','MULTIPOLYGON') and g.GetGeometryCount()>0,'unsupported geometry '+name)
 return sum(inspect(g.GetGeometryRef(i)) for i in range(g.GetGeometryCount()))
def extract(db,path,tile,source_sha):
 ds=gdal.OpenEx(str(db),gdal.OF_VECTOR|gdal.OF_READONLY);require(ds is not None,'cannot open GDB')
 layer=ds.GetLayerByName('Building_solid');require(layer is not None,'missing Building_solid')
 srs=layer.GetSpatialRef();require(srs is not None and srs.GetAuthorityCode(None)=='2056','unexpected CRS')
 expected=layer.GetFeatureCount();require(expected>=0,'unknown feature count')
 ids=set();types={};triangles=0;stream_hash=hashlib.sha256()
 # WKB is unmodified OGR ISO WKB in native coordinates; source archive retained.
 with path.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as f:
  for feat in layer:
   fid=feat.GetFID();require(fid>=0 and fid not in ids,'negative/duplicate FID');ids.add(fid)
   g=feat.GetGeometryRef();require(g is not None and g.Is3D() and not g.IsEmpty(),'missing/non-3D/empty geometry')
   count=inspect(g);w=bytes(g.ExportToIsoWkb());clone=ogr.CreateGeometryFromWkb(w);require(clone is not None and bytes(clone.ExportToIsoWkb())==w,'WKB roundtrip mismatch')
   name=g.GetGeometryName();types[name]=types.get(name,0)+1;triangles+=count
   row={'tile':tile,'sourceArchiveSha256':source_sha,'fid':fid,'wkbSha256':hashlib.sha256(w).hexdigest(),'wkb_hex':w.hex(),'triangles':count,'geometryType':name}
   b=(json.dumps(row,separators=(',',':'))+'\n').encode();f.write(b);stream_hash.update(b)
 require(len(ids)==expected,'feature count mismatch')
 return {'expected':expected,'extracted':len(ids),'triangleFaces':triangles,'geometryTypes':types,'uncompressedJsonlSha256':stream_hash.hexdigest(),'crsWkt':srs.ExportToWkt(),'layer':'Building_solid','gdal':gdal.VersionInfo(),'emptyVerified':expected==0}
def acquire(tile,asset,out):
 raw=out/'raw'/(tile+'.zip');wkb=out/'wkb'/(tile+'.jsonl.gz')
 record={'tile':tile,'asset':asset,'status':'failed'}
 try:
  h,n=download(asset['href'],raw)
  if tile==PILOT:require(h==PILOT_SHA,'pilot asset changed, refuse')
  with tempfile.TemporaryDirectory() as tmp:
   db=unpack(raw,Path(tmp));r=extract(db,wkb,tile,h)
  record.update(r,rawSha256=h,rawBytes=n,wkbSha256=hashlib.sha256(wkb.read_bytes()).hexdigest(),wkbBytes=wkb.stat().st_size,status='verified_original_extraction')
 except Exception as e:
  record['error']=str(e);raw.unlink(missing_ok=True);wkb.unlink(missing_ok=True)
 print(tile,record['status'],record.get('extracted',record.get('error')),flush=True)
 return record
def main():
 ap=argparse.ArgumentParser();ap.add_argument('inventory',type=Path);ap.add_argument('expected_digest');ap.add_argument('out',type=Path);ap.add_argument('--catalogue-only',action='store_true');a=ap.parse_args()
 b=a.inventory.read_bytes();require(hashlib.sha256(b).hexdigest()==a.expected_digest,'inventory changed');inv=json.loads(b)
 tiles=[v['block'] for v in inv['reference']['referenceDecodedBlocks']];require(len(tiles)==26 and len(set(tiles))==26,'unexpected plan')
 a.out.mkdir(parents=True,exist_ok=True)
 for n in ('raw','wkb'): (a.out/n).mkdir(exist_ok=True)
 report={'version':'V9.23-B','commit':os.getenv('GITHUB_SHA'),'datetimeUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'approvedProducts':[BUILD,TERRAIN],'buildingEdition':2025,'scope':'26 reference block identifiers, NOT complete canton coverage; entire GDB tile retained, no clipping','tiles':[],'errors':{},'licenceDocumentation':'https://www.swisstopo.admin.ch/de/nutzungsbedingungen-kostenlose-geodaten-und-geodienste','attribution':'©swisstopo','releaseAllowed':False}
 try:
  items=list(pages(BUILD));report['buildingCatalogue2025Items']=[x['id'] for x in items if re.fullmatch(r'swissbuildings3d_3_0_2025_\d{4}-\d{2}',x['id'])];found={x['id']:x for x in items}
 except Exception as e:
  found={};report['errors']['buildingCatalogue']=str(e)
 assets={}
 for tile in tiles:
  key='swissbuildings3d_3_0_2025_'+tile
  try:
   item=found.get(key) or fetch(BASE+'collections/'+BUILD+'/items/'+key)
   assets[tile]=building_asset(item,tile)
  except Exception as e:report['tiles'].append({'tile':tile,'status':'unavailable_exact_2025_asset','error':str(e)})
 report['buildingCatalogueAdditional2025Items']=[x for x in report.get('buildingCatalogue2025Items',[]) if x.rsplit('_',1)[-1] not in tiles]
 (a.out/'building-assets.json').write_text(json.dumps(assets,indent=2)+'\n')
 if a.catalogue_only:
  report['tiles'] += [{'tile':k,'status':'catalogue_candidate','asset':v} for k,v in assets.items()]
 else:
  with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
   futures=[pool.submit(acquire,k,v,a.out) for k,v in assets.items()]
   for f in concurrent.futures.as_completed(futures):
    report['tiles'].append(f.result());(a.out/'partial-report.json').write_text(json.dumps(report,indent=2)+'\n')
 # Catalogue and acquisition are separate. No terrain choice until complete provenance review.
 try:
  t=terrain_candidates(pages(TERRAIN),inv['reference']['boundaryBoundsEN']);(a.out/'terrain-candidates.json').write_text(json.dumps(t,indent=2)+'\n');report['terrainSummary']={k:v for k,v in t.items() if k!='tiles'}
 except Exception as e:report['errors']['terrainCatalogue']=str(e)
 report['tiles'].sort(key=lambda r:r['tile']);ok=[r for r in report['tiles'] if r['status']=='verified_original_extraction']
 report['requestedTiles']=len(tiles);report['catalogueResolvedTiles']=len(assets);report['verifiedExtractedTiles']=len(ok);report['featuresAcrossUnclippedTiles']=sum(x['extracted'] for x in ok)
 report['rawBytes']=sum(x['rawBytes'] for x in ok);report['wkbBytes']=sum(x['wkbBytes'] for x in ok)
 (a.out/'report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items() if k not in ('tiles','buildingCatalogue2025Items')},indent=2))
 # Partial acquisitions retained, gate fails rather than claiming whole reference set available.
 return int(bool(report['errors']) or (len(ok)!=26 and not a.catalogue_only) or len(assets)!=26)
if __name__=='__main__':gdal.UseExceptions();ogr.UseExceptions();sys.exit(main())
