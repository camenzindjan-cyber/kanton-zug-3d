"""Official administrative scope only. No measurement geometry clipping, transforms or repairs."""
import argparse,csv,gzip,hashlib,importlib.util,json,math,re,tempfile,zipfile,stat,shutil
from pathlib import Path,PurePosixPath
from urllib.parse import urlparse,urlencode
from osgeo import gdal,ogr,osr
spec=importlib.util.spec_from_file_location('acq',Path(__file__).with_name('v923b-acquire.py'));acq=importlib.util.module_from_spec(spec);spec.loader.exec_module(acq)
B='ch.swisstopo.swissboundaries3d';ITEM='swissboundaries3d_2026-01'
APPROVAL='2026-12-22: approved exclusively for administrative canton scope and tile planning'
def req(c,m):
 if not c:raise ValueError(m)
def srs(code):
 s=osr.SpatialReference();s.ImportFromEPSG(code);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
def rect(e0,n0,e1,n1):
 r=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in [(e0,n0),(e1,n0),(e1,n1),(e0,n1),(e0,n0)]:r.AddPoint_2D(x,y)
 p=ogr.Geometry(ogr.wkbPolygon);p.AddGeometry(r);return p
def boundary_asset(item):
 req(item['id']==ITEM,'wrong boundary edition')
 href=f'https://data.geo.admin.ch/{B}/{ITEM}/{ITEM}_2056_5728.gdb.zip'
 req(any(v.get('href')==href for v in item['assets'].values()),'exact approved GDB missing')
 return href
def unpack_boundary(src,dest):
 # Some publisher ZIPs use Windows path separators. Normalize before checking and write explicitly.
 with zipfile.ZipFile(src) as z:
  seen={};size=0
  for i in z.infolist():
   name=i.filename.replace(chr(92),'/');q=PurePosixPath(name);directory=name.endswith("/") or i.is_dir()
   req(not q.is_absolute() and '..' not in q.parts and q.parts and not re.match(r'^[A-Za-z]:',name) and not stat.S_ISLNK(i.external_attr>>16),'unsafe boundary member '+repr(i.filename))
   key=str(q).casefold();size+=i.file_size;req(size<=1024**3,'boundary expanded cap')
   if key in seen:
    req(directory and seen[key], 'duplicate boundary file '+repr(i.filename))
    continue
   seen[key]=directory
   target=dest.joinpath(*q.parts)
   if directory:target.mkdir(parents=True,exist_ok=True)
   else:
    target.parent.mkdir(parents=True,exist_ok=True)
    with z.open(i) as inp,target.open('xb') as out:shutil.copyfileobj(inp,out)
  print('boundary ZIP members',len(z.infolist()),'normalized paths',len(seen),flush=True)
  req(z.testzip() is None,'boundary archive CRC')
 db=list(dest.rglob('*.gdb'));req(len(db)==1 and db[0].is_dir(),'boundary GDB count')
 return db[0]
def horizontal_lv95(sr):
 req(sr is not None,'missing boundary CRS')
 h=sr.Clone()
 # Vertical reference is explicitly unused for administrative planning.
 if h.IsCompound():h.StripVertical()
 h.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 req(bool(h.IsSame(srs(2056))),'boundary horizontal CRS mismatch: '+sr.ExportToWkt())
 return h
def boundary(db):
 ds=gdal.OpenEx(str(db),gdal.OF_VECTOR|gdal.OF_READONLY);req(ds is not None,'boundary database')
 layers=[ds.GetLayerByIndex(i) for i in range(ds.GetLayerCount())];ls=[l for l in layers if l.GetName().lower()=='tlm_kantonsgebiet'];req(len(ls)==1,'canton layer')
 l=ls[0];sr=l.GetSpatialRef();horizontal_lv95(sr);print('boundary CRS',sr.ExportToWkt(),flush=True)
 fields={f.GetName().lower():f.GetName() for f in l.schema};req('name' in fields and 'kantonsnummer' in fields,'canton fields')
 parts=[];raw=[]
 for f in l:
  name=f.GetField(fields['name']);num=f.GetField(fields['kantonsnummer'])
  if name!='Zug' and str(num)!='9':continue
  req(name=='Zug' and str(num)=='9','Zug identity mismatch')
  g=f.GetGeometryRef();req(g is not None and g.GetGeometryName() in ('POLYGON','MULTIPOLYGON') and not g.IsEmpty(),'boundary geometry')
  w=bytes(g.ExportToIsoWkb());raw.append({'fid':f.GetFID(),'name':name,'kantonsnummer':num,'wkbSha256':hashlib.sha256(w).hexdigest(),'wkbHex':w.hex()})
  h=g.Clone();h.FlattenTo2D();req(h.IsValid(),'invalid official boundary (do not auto-repair)');parts.append(h)
 req(parts,'Zug absent');p=parts[0]
 for h in parts[1:]:p=p.Union(h)
 req(p.IsValid() and p.GetArea()>0 and p.GetGeometryName() in ('POLYGON','MULTIPOLYGON'),'invalid planar canton union')
 return p,raw,l.GetName()
def tile_plan(poly,candidates):
 e0,e1,n0,n1=poly.GetEnvelope(); expanded=poly.Buffer(2);req(expanded.IsValid(),'buffer invalid')
 d={r['key']:r for r in candidates['tiles']};req(len(d)==len(candidates['tiles']),'duplicate terrain candidates')
 rows=[]
 a,b,c,f=expanded.GetEnvelope()
 for e in range(math.floor(a/1000),math.ceil(b/1000)):
  for n in range(math.floor(c/1000),math.ceil(f/1000)):
   p=rect(e*1000,n*1000,(e+1)*1000,(n+1)*1000)
   if not expanded.Intersects(p):continue
   k=f'{e}-{n}';r=d.get(k);inter=poly.Intersection(p) if poly.Intersects(p) else None;area=inter.GetArea() if inter is not None and inter.GetDimension()==2 else 0
   years=sorted({v['year'] for v in r['candidates']}) if r else []
   rows.append({'key':k,'cantonIntersectionM2':area,'scope':'canton' if area>0 else '2m_support','availableYears':years,'has2026':2026 in years,'selected':None})
 return rows
def classify(poly,b):
 e0,e1,n0,n1=b[:4]
 req(all(math.isfinite(x) for x in b),'nonfinite bounds')
 if e1<=e0 or n1<=n0:return 'boundary_review'
 q=rect(e0,n0,e1,n1)
 if not poly.Intersects(q):return 'outside_bbox'
 if poly.Contains(q) and not poly.Boundary().Intersects(q):return 'inside_bbox'
 return 'boundary_review'
def classify_all(root,poly,report,out):
 counts={};total=0;rows=[]
 for t in sorted(report['tiles'],key=lambda r:r['tile']):
  tile=t['tile'];p=root/'wkb'/(tile+'.jsonl.gz')
  req(hashlib.sha256(p.read_bytes()).hexdigest()==t['wkbSha256'],'WKB archive hash')
  local={'inside_bbox':0,'outside_bbox':0,'boundary_review':0};ids=set()
  with gzip.open(p,'rt') as f:
   for line in f:
    r=json.loads(line);w=bytes.fromhex(r['wkb_hex'])
    req(r['tile']==tile and r['sourceArchiveSha256']==t['rawSha256'] and hashlib.sha256(w).hexdigest()==r['wkbSha256'] and r['fid'] not in ids,'feature provenance')
    ids.add(r['fid']);g=ogr.CreateGeometryFromWkb(w);req(g is not None,'missing WKB')
    key=classify(poly,g.GetEnvelope3D());local[key]+=1;rows.append((tile,r['fid'],key,r['wkbSha256']))
  req(sum(local.values())==t['extracted'],'feature count mismatch');counts[tile]=local;total+=sum(local.values())
  print(tile,local,flush=True)
 req(total==report['featuresAcrossUnclippedTiles'],'scope total mismatch')
 with (out/'building-scope.csv').open('w',newline='') as f:
  wr=csv.writer(f);wr.writerow(['tile','fid','bboxClassification','wkbSha256']);wr.writerows(rows)
 return {k:sum(x[k] for x in counts.values()) for k in ('inside_bbox','outside_bbox','boundary_review')},counts
def catalog_plan(poly,items,acquired):
 # STAC footprints are metadata, not proof of exhaustive source coverage.
 projected=poly.Clone();projected.AssignSpatialReference(srs(2056));projected=projected.Buffer(50)
 projected.AssignSpatialReference(srs(2056));req(projected.TransformTo(srs(4326))==0,'catalogue reference transform')
 rows=[];seen=set()
 for x in items:
  m=re.fullmatch(r'swissbuildings3d_3_0_2025_(\d{4}-\d{2})',x['id'])
  if not m:continue
  tile=m[1];req(tile not in seen,'duplicate catalogue item');seen.add(tile)
  a=acq.building_asset(x,tile);g=ogr.CreateGeometryFromJson(json.dumps(x.get('geometry'))) if x.get('geometry') else None
  state='metadata_unresolved' if g is None or not g.IsValid() or g.IsEmpty() else ('intersects_50m_scope' if projected.Intersects(g) else 'outside_50m_scope')
  rows.append({'tile':tile,'state':state,'alreadyAcquired':tile in acquired,'asset':a})
 req(set(acquired)<=seen,'acquired tile absent from discovery catalogue')
 return sorted(rows,key=lambda r:r['tile'])
def main():
 p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('out',type=Path);p.add_argument('--boundary-cache',type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
 report=json.loads((a.root/'report.json').read_text());req(report['commit']=='6545485ecd83da29cba5834a00b1d0c922d25425' and report['verifiedExtractedTiles']==26 and not report['errors'],'unexpected source report')
 item=acq.fetch(acq.BASE+'collections/'+B+'/items/'+ITEM);href=boundary_asset(item)
 raw=a.out/'boundary-original.zip'
 if a.boundary_cache:
  shutil.copyfile(a.boundary_cache,raw);h=hashlib.sha256(raw.read_bytes()).hexdigest();n=raw.stat().st_size
 else:h,n=acq.download(href,raw)
 with tempfile.TemporaryDirectory() as tmp:p,records,layer=boundary(unpack_boundary(raw,Path(tmp)))
 (a.out/'boundary-source.json').write_text(json.dumps({'collection':B,'item':ITEM,'layer':layer,'href':href,'rawSha256':h,'bytes':n,'approval':APPROVAL,'features':records,'attribution':'©swisstopo'},indent=2)+'\n')
 (a.out/'boundary-planar.wkb').write_bytes(bytes(p.ExportToIsoWkb()))
 # Discover catalogue across the actual scope, not the old reference bbox.
 ext=p.Buffer(50);ext.AssignSpatialReference(srs(2056));req(ext.TransformTo(srs(4326))==0,'scope transform')
 x0,x1,y0,y1=ext.GetEnvelope();acq.BBOX=','.join(map(str,[x0,y0,x1,y1]))
 # Existing acquisitions outside the new bbox are also retained, by exact item ID.
 items=list(acq.pages(acq.BUILD));found={x['id'] for x in items};acquired={r['tile'] for r in report['tiles']}
 for tile in sorted(acquired):
  k='swissbuildings3d_3_0_2025_'+tile
  if k not in found:items.append(acq.fetch(acq.BASE+'collections/'+acq.BUILD+'/items/'+k))
 buildings=catalog_plan(p,items,acquired)
 (a.out/'building-candidates.json').write_text(json.dumps(buildings,indent=2)+'\n')
 e0,e1,n0,n1=p.Buffer(2).GetEnvelope();tc=acq.terrain_candidates(acq.pages(acq.TERRAIN),[[e0,n0],[e1,n1]])
 terrain=tile_plan(p,tc)
 # Save exact candidate URLs, but choose/download none.
 (a.out/'terrain-candidates.json').write_text(json.dumps(tc,indent=2)+'\n')
 (a.out/'terrain-scope.json').write_text(json.dumps(terrain,indent=2)+'\n')
 counts,bytile=classify_all(a.root,p,report,a.out)
 summary={'version':'V9.24-A','boundaryAsset':href,'boundarySha256':h,'boundaryAreaKm2':p.GetArea()/1e6,'boundaryBoundsEN':p.GetEnvelope(),'sourceBoundaryFeatures':len(records),'buildingScope':counts,'buildingScopeByTile':bytile,'catalogue2025Items':len(buildings),'newBuildingCandidates':[r['tile'] for r in buildings if not r['alreadyAcquired'] and r['state']!='outside_50m_scope'],'terrainScopeTiles':len(terrain),'terrainCantonTiles':sum(r['scope']=='canton' for r in terrain),'terrainSupportOnlyTiles':sum(r['scope']=='2m_support' for r in terrain),'terrainMissing2026':[r for r in terrain if not r['has2026']],'catalogueFootprintsOnly':True,'geometryChanged':False,'boundaryApprovedForScopeOnly':True,'coverageCertified':False,'releaseAllowed':False}
 (a.out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({k:v for k,v in summary.items() if k!='buildingScopeByTile'},indent=2))
if __name__=='__main__':gdal.UseExceptions();ogr.UseExceptions();main()
