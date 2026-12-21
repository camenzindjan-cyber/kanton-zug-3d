"""Matched CPU raster visual differences for five exact-support candidates."""
import argparse,gzip,hashlib,importlib.util,json,zipfile
from pathlib import Path
import numpy as np
here=Path(__file__).resolve().parent
paths=[here/'v9-compare-hypotheses.py',here/'compare-v9-hypotheses.py']
p=next(p for p in paths if p.exists())
s=importlib.util.spec_from_file_location('compare',p);c=importlib.util.module_from_spec(s);s.loader.exec_module(c)
def main():
 a=argparse.ArgumentParser();a.add_argument('source',type=Path);a.add_argument('package',type=Path);a.add_argument('out',type=Path);a=a.parse_args()
 assert hashlib.sha256(a.source.read_bytes()).hexdigest()==c.m.EXPECTED_ZIP
 raw=(a.package/'candidate-meshes.json').read_bytes();assert hashlib.sha256(raw).hexdigest()=='0deb565cec2524b5849d43399f8f7fb5ab622ca148c303bdbd52dd47c6e4ba52'
 rows={r['fid']:r for r in json.loads(raw)['candidates']};assert set(rows)=={1135,1179,1519,1830,3135}
 c.v.W,c.v.H=760,640
 tests=c.v.checks();result=[]
 with zipfile.ZipFile(a.source) as z:
  for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
   fid=rec['fid']
   if fid not in rows:continue
   _,src=c.m.parse(bytes.fromhex(rec['wkb_hex']));cand=rows[fid]['triangles']
   assert c.meshhash(cand)==rows[fid]['sha256_float64_le']
   v=[]
   for name,az,el in c.v.VIEWS:
    project,scale=c.frame(src,az,el)
    before,bi=c.render(src,project);after,ai=c.render(cand,project)
    v.append({'view':name,'silhouette_pixels':int(np.count_nonzero((bi>=0)!=(ai>=0))),'rgb_pixels':int(np.count_nonzero(np.any(np.asarray(before)!=np.asarray(after),axis=2))),'pixels_per_metre':scale})
   result.append({'fid':fid,'views':v})
 assert len(result)==5
 out={'scope':'matched 760x640 CPU raster; eight exterior views plus top and bottom per building; no physical visual measurement or WebGL lighting check','renderer_selftests':tests,'view_pairs':50,'features':result}
 a.out.write_text(json.dumps(out,indent=2)+'\n')
 for r in result:print(r['fid'],sum(v['silhouette_pixels'] for v in r['views']),sum(v['rgb_pixels'] for v in r['views']))
if __name__=='__main__':main()
