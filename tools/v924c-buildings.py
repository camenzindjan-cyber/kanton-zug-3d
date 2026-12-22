"""Acquire only additional 2025 catalogue candidates after approved scope; verify source bytes."""
import argparse,concurrent.futures,hashlib,importlib.util,json,tempfile
from pathlib import Path
from osgeo import gdal,ogr
def mod(name,file):
 s=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file));m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
a=mod('acq','v923b-acquire.py');v=mod('val','v923c-validate.py');sc=mod('scope','v924a-scope.py')
EXPECTED={'1111-31','1111-34','1132-14','1132-32'}
BOUNDARY_SHA='e51cb809ba27844de9984e324490adfee26f986da34fa994156b5d3b44c6cf40'
def req(c,m):
 if not c:raise ValueError(m)
def plan(s,c):
 req(s['boundarySha256']==BOUNDARY_SHA and s['boundaryApprovedForScopeOnly'] and not s['geometryChanged'] and not s['releaseAllowed'],'wrong scope')
 req(set(s['newBuildingCandidates'])==EXPECTED,'scope candidates changed')
 ids=set();out={}
 for r in c:
  k=r['tile'];req(k not in ids,'duplicate candidate');ids.add(k)
  if k not in EXPECTED:continue
  req(not r['alreadyAcquired'] and r['state']!='outside_50m_scope','candidate mismatch')
  x=r['asset'];v.asset(x,a.BUILD,'swissbuildings3d_3_0_2025_'+k,'_2056_5728.gdb.zip');out[k]=x
 req(set(out)==EXPECTED,'missing candidate');return out
def main():
 p=argparse.ArgumentParser();p.add_argument('scope',type=Path);p.add_argument('out',type=Path);x=p.parse_args();x.out.mkdir(parents=True,exist_ok=True)
 for d in ['raw','wkb']:(x.out/d).mkdir(exist_ok=True)
 rd=lambda f:json.loads(f.read_text())
 s=rd(x.scope/'summary.json');req(v.digest(x.scope/'boundary-original.zip')==BOUNDARY_SHA,'boundary archive changed');assets=plan(s,rd(x.scope/'building-candidates.json'))
 # Derive the same 2D administrative geometry from the original archive independently.
 with tempfile.TemporaryDirectory() as tmp:poly,_,_=sc.boundary(sc.unpack_boundary(x.scope/'boundary-original.zip',Path(tmp)))
 req(bytes(poly.ExportToIsoWkb())==(x.scope/'boundary-planar.wkb').read_bytes(),'boundary derivation mismatch')
 rows=[]
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
  for r in pool.map(lambda kv:a.acquire(kv[0],kv[1],x.out),assets.items()):
   rows.append(r)
   (x.out/'partial-report.json').write_text(json.dumps({'tiles':rows,'releaseAllowed':False},indent=2)+'\n')
 ok=[r for r in rows if r['status']=='verified_original_extraction'];total=sum(r['extracted'] for r in ok)
 for r in ok:
  tile=r['tile'];raw=x.out/'raw'/(tile+'.zip');wkb=x.out/'wkb'/(tile+'.jsonl.gz');req(v.digest(raw)==r['rawSha256'] and v.digest(wkb)==r['wkbSha256'],'new asset hash')
  with tempfile.TemporaryDirectory() as tmp:result,_=v.compare_layer(v.unpack(raw,Path(tmp)),wkb,tile,r['rawSha256'],r)
  req(result['count']==r['extracted'],'independent count')
 counts,bytile=sc.classify_all(x.out,poly,{'tiles':ok,'featuresAcrossUnclippedTiles':total},x.out)
 summary={'version':'V9.24-C','boundarySha256':BOUNDARY_SHA,'candidateTiles':len(assets),'verifiedTiles':len(ok),'sourceFeatures':total,'buildingScope':counts,'buildingScopeByTile':bytile,'geometryChanged':False,'coverageCertified':False,'releaseAllowed':False}
 (x.out/'report.json').write_text(json.dumps(dict(summary,tiles=rows),indent=2)+'\n');print(json.dumps(summary,indent=2));return int(len(ok)!=len(assets))
if __name__=='__main__':gdal.UseExceptions();ogr.UseExceptions();raise SystemExit(main())
