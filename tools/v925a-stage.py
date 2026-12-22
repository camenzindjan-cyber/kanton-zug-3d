"""Lossless staging chunks; NOT a browser renderer or release. Keep original WKB and provenance."""
import argparse,csv,gzip,hashlib,json,math,tempfile
from collections import defaultdict
from pathlib import Path
from osgeo import ogr,gdal
CELL=1000
LIMIT=2*1024*1024
def req(c,m):
 if not c:raise ValueError(m)
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):return json.loads(p.read_text())
def bbox_cells(b):
 e0,e1,n0,n1,h0,h1=b
 req(all(math.isfinite(x) for x in b) and e0<=e1 and n0<=n1 and h0<=h1,'bad bbox')
 # Include touching cells, even on exact kilometre lines.
 lo=lambda x:math.floor(math.nextafter(x,-math.inf)/CELL)
 hi=lambda x:math.floor(x/CELL)
 r=[f'{e}-{n}' for e in range(lo(e0),hi(e1)+1) for n in range(lo(n0),hi(n1)+1)]
 req(len(r)<=100,'unexpected object span');return r
def home(b):return f'{math.floor((b[0]+b[1])/(2*CELL))}-{math.floor((b[2]+b[3])/(2*CELL))}'
def status(r):
 b=r['bboxClassification'];p=r['borderStatus']
 if b=='inside_bbox':req(not p,'unexpected border status');return 'inside'
 if b=='outside_bbox':req(not p,'unexpected border status');return 'outside'
 req(b=='boundary_review' and p in ('all_projected_faces_inside','all_projected_faces_outside','boundary_contact_or_crossing_review','projection_uncertain_review'),'unknown scope')
 return {'all_projected_faces_inside':'inside','all_projected_faces_outside':'outside','boundary_contact_or_crossing_review':'crossing_included'}.get(p,'review')
def source_rows(root):
 rep=read(root/'report.json')
 for t in rep['tiles']:
  tile=t['tile'];p=root/'wkb'/(tile+'.jsonl.gz');req(t['status']=='verified_original_extraction' and digest(p)==t['wkbSha256'],'source stream integrity')
  n=0
  with gzip.open(p,'rb') as f:
   for line in f:
    r=json.loads(line);w=bytes.fromhex(r['wkb_hex']);h=hashlib.sha256(w).hexdigest()
    req(r['tile']==tile and r['sourceArchiveSha256']==t['rawSha256'] and r['wkbSha256']==h,'source row integrity')
    n+=1;yield r,w,line
  req(n==t['extracted'],'source feature count')
def gzwrite(path,lines):
 with path.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0) as f:
  for row in lines:f.write(row)
def terrain_index(scope,repo,boundary_sha):
 req(repo['boundarySha256']==boundary_sha and not repo['failed'] and not repo['missing2026'] and repo['verified2026']==289,'terrain gate')
 expected={r['key'] for r in scope};rows={}
 for t in repo['tiles']:
  k=t['key'];req(k not in rows and t['status']=='verified' and t['samples']==250000 and t['scope'],'terrain row')
  e,n=map(int,k.split('-'));req(t['transform']==[e*1000,2,0,(n+1)*1000,0,-2],'terrain transform')
  rows[k]={a:t[a] for a in ('key','href','sha256','sampleSha256','bytes','samples','transform','min','max')}
 req(set(rows)==expected and len(rows)==289,'terrain scope mismatch');return rows
def main():
 ap=argparse.ArgumentParser()
 for k in ['a','c','scope','border','terrain','out']:ap.add_argument(k,type=Path)
 x=ap.parse_args();x.out.mkdir(parents=True,exist_ok=True);(x.out/'chunks').mkdir(exist_ok=True)
 sc=read(x.scope/'summary.json');bd=read(x.border/'report.json');tr=read(x.terrain/'report.json')
 req(sc['boundaryApprovedForScopeOnly'] and not sc['geometryChanged'] and not sc['releaseAllowed'],'scope gate')
 req(bd['version']=='V9.24-E' and bd['features']==38676 and bd['sourceTiles']==30 and not bd['exactRepeatedWkbHashes'] and not bd['geometryChanged'] and not bd['releaseAllowed'],'identity gate')
 terrain=terrain_index(read(x.scope/'terrain-scope.json'),tr,sc['boundarySha256'])
 scope={}
 with (x.border/'combined-object-scope.csv').open() as f:
  for r in csv.DictReader(f):
   k=(r['tile'],int(r['fid']));req(k not in scope,'duplicate row');scope[k]=r
 seen=set();counts=defaultdict(int);cellchunks=defaultdict(set);manifest=[];raw_total=0;hashes={};index=[]
 with tempfile.TemporaryDirectory() as tmp:
  spool=Path(tmp)
  for root in (x.a,x.c):
   for r,w,line in source_rows(root):
    k=(r['tile'],r['fid']);req(k in scope and k not in seen and scope[k]['wkbSha256']==r['wkbSha256'],'scope mismatch');seen.add(k)
    st=status(scope[k]);counts[st]+=1
    if st=='outside':continue
    g=ogr.CreateGeometryFromWkb(w);req(g is not None and not g.IsEmpty(),'missing geometry')
    b=list(g.GetEnvelope3D());cells=bbox_cells(b);anchor=home(b);req(anchor in cells,'home not indexed')
    file=spool/(st+'_'+anchor+'.jsonl')
    with file.open('ab') as f:f.write(line)
    hashes[k]=(r['wkbSha256'],r['sourceArchiveSha256'],tuple(b),st,cells)
  req(seen==set(scope) and len(seen)==38676,'combined scope count')
  for f in sorted(spool.glob('*.jsonl')):
   group=f.stem;buf=[];nbytes=0;seq=0
   def flush(buf,nbytes,seq):
    nonlocal raw_total
    name=f'{group}_{seq:03d}.jsonl.gz';p=x.out/'chunks'/name;gzwrite(p,buf);cellset=set();ids=[]
    with gzip.open(p,'rb') as stream:
     for line in stream:
      r=json.loads(line);k=(r['tile'],r['fid']);req(k in hashes,'unexpected staged ID')
      h,source,b,st,cells=hashes.pop(k);req(hashlib.sha256(bytes.fromhex(r['wkb_hex'])).hexdigest()==h==r['wkbSha256'] and source==r['sourceArchiveSha256'],'stage verification')
      ids.append(k);cellset.update(cells);index.append({'tile':k[0],'fid':k[1],'sourceSha256':source,'wkbSha256':h,'boundsENH':b,'status':st,'chunk':name})
    req(len(ids)==len(buf),'stage row count')
    for cell in cellset:cellchunks[cell].add(name)
    raw_total+=nbytes;manifest.append({'name':name,'objectCount':len(ids),'bytes':p.stat().st_size,'uncompressedBytes':nbytes,'sha256':digest(p),'scope':group.rsplit('_',1)[0],'cells':sorted(cellset),'oversizeSingleObject':nbytes>LIMIT})
   with f.open('rb') as src:
    for line in src:
     if buf and nbytes+len(line)>LIMIT:flush(buf,nbytes,seq);seq+=1;buf=[];nbytes=0
     buf.append(line);nbytes+=len(line)
    if buf:flush(buf,nbytes,seq)
 req(dict(counts)=={'inside':24704,'outside':13968,'crossing_included':4},'unexpected approved scope totals')
 req(not hashes and sum(r['objectCount'] for r in manifest)==counts['inside']+counts['review']+counts['crossing_included'],'staged completeness')
 req(len(index)==len({(r['tile'],r['fid']) for r in index}),'duplicate stage ID')
 gzwrite(x.out/'building-index.jsonl.gz',(json.dumps(r,separators=(',',':')).encode()+b'\n' for r in index))
 payload={'version':'V9.25-A','boundarySha256':sc['boundarySha256'],'cellSizeM':CELL,'chunkUncompressedLimitBytes':LIMIT,'sourceFeatures':len(seen),'scopeCounts':dict(counts),'boundaryDisplayPolicy':'2026-12-22 user approved full display of four confirmed crossing objects; no clipping; uncertain objects separate','chunks':manifest,'cells':{k:sorted(v) for k,v in sorted(cellchunks.items())},'terrain':terrain,'buildingIndexSha256':digest(x.out/'building-index.jsonl.gz'),'geometryChanged':False,'releaseAllowed':False,'coverageCertified':False,'format':'lossless original WKB JSONL.gz staging, not browser mesh'}
 (x.out/'manifest.json').write_text(json.dumps(payload,indent=2)+'\n')
 summary={k:v for k,v in payload.items() if k not in ('chunks','cells','terrain')}
 summary.update(chunkCount=len(manifest),buildingCells=len(cellchunks),terrainTiles=len(terrain),stagedWkbBytes=sum(r['bytes'] for r in manifest),uncompressedStageBytes=raw_total,maxChunkBytes=max(r['uncompressedBytes'] for r in manifest),oversizeSingleObjects=sum(r['oversizeSingleObject'] for r in manifest),maxChunksPerCell=max(map(len,cellchunks.values())))
 (x.out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
if __name__=='__main__':gdal.UseExceptions();ogr.UseExceptions();main()
