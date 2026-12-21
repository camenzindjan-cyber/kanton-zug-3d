"""Independent source-to-runtime candidate audit; read-only; no adoption."""
import argparse,gzip,hashlib,importlib.util,json,struct,zipfile
from pathlib import Path
import numpy as np
here=Path(__file__).resolve().parent
def load(name):
    spec=importlib.util.spec_from_file_location(name,here/(name+'.py'))
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod
m=load('v8-mesh-audit');r=load('v8-mesh-repair-candidates')
def sha(b):return hashlib.sha256(b).hexdigest()
def faces(a):return [tuple(tuple(map(float,p)) for p in t) for t in a.reshape(-1,3,3)]
def strict(a):return r.strict(a)
def render_native(f,origin):
    a=np.array(f,dtype=np.float64)-origin
    return np.ascontiguousarray(np.stack((a[:,:,0],a[:,:,2],-a[:,:,1]),axis=-1),dtype='<f4')
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('package',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
    assert sha(a.source.read_bytes())==m.EXPECTED_ZIP
    pkg=a.package
    raw=(pkg/'render/positions.bin').read_bytes();ix=json.loads((pkg/'render/render-index.json').read_text());assert sha(raw)==ix['positionsSha256']
    assert len(raw)==271570*36 and len(ix['buildings'])==3459
    origin=np.array(ix['origin']);assert list(origin)==[2683500,1225500,553.9292602539062]
    old=(pkg/'candidate-meshes.json').read_bytes();hyp=(pkg/'repair-hypotheses.json').read_bytes()
    assert sha(old)=='0deb565cec2524b5849d43399f8f7fb5ab622ca148c303bdbd52dd47c6e4ba52'
    assert sha(hyp)=='2356266f94f38a51c86de801676d438bf840ce58977b8b9511fa47d5f6020aa2'
    exact={x['fid']:x for x in json.loads(old)['candidates']};review={x['fid']:x for x in json.loads(hyp)['hypotheses']}
    blocked={1727,3313};ids=set(exact)|set(review)|blocked;assert len(ids)==11
    report={'scope':'V9.8.1 source binary64 and actual Float32 display mesh; no repair applied; no semantic or exterior-winding approval','source_sha256':m.EXPECTED_ZIP,'runtime_positions_sha256':sha(raw),'candidate_sha256':sha(old),'hypothesis_sha256':sha(hyp),'selftests':m.selftest()+r.selftest(),'rows':[]}
    with zipfile.ZipFile(a.source) as z:
      assert z.testzip() is None
      meta=json.loads(z.read('report.json'));assert meta['source_sha256']==m.EXPECTED_SOURCE and meta['layer']=='Building_solid' and meta['crs']=='EPSG:2056'
      for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        fid=rec['fid']
        if fid not in ids:continue
        blob=bytes.fromhex(rec['wkb_hex']);typ,src=m.parse(blob)
        native=render_native(src,origin);loc=ix['buildings'][str(fid)];part=raw[loc['byteOffset']:loc['byteOffset']+loc['byteLength']]
        assert native.tobytes()==part,(fid,'source-runtime byte mismatch')
        base=m.audit(fid,typ,src);base32=m.audit(fid,typ,faces(native))
        row={'fid':fid,'source_wkb_sha256':sha(blob),'source_render_sha256':sha(part),'original_binary64':r.metrics(base),'original_float32':r.metrics(base32)}
        if fid in blocked:
          row['decision']='blocked_no_candidate';report['rows'].append(row);continue
        c=exact.get(fid) or review[fid];cand=faces(np.array(c['triangles'],dtype=np.float64))
        assert r.mesh_hash(cand)==c.get('sha256_float64_le',c.get('mesh_sha256_float64_le'))
        sverts={v for t in src for v in t};cverts={v for t in cand for v in t};assert cverts<=sverts
        row['new_vertices']=len(cverts-sverts)
        if fid in exact:
          trial,reconstructed=r.evaluate(fid,typ,src,base)
          assert reconstructed==cand and trial['selected_trial']['passes']
          row['surface_preserving_operations']=trial['selected_trial']['method'];row['source_support_preserved']=True
        else:
          assert c['source_wkb_sha256']==sha(blob) and c['adopted']==False
          row['source_support_preserved']=False
        after=m.audit(fid,typ,cand);after32=m.audit(fid,typ,faces(render_native(cand,origin)))
        row['candidate_binary64']=r.metrics(after);row['candidate_float32']=r.metrics(after32)
        row['source_strict_pass']=strict(after);row['display_strict_pass']=strict(after32)
        row['decision']='eligible_for_review_only' if row['source_support_preserved'] and strict(after) and strict(after32) else 'blocked_surface_change' if not row['source_support_preserved'] else 'blocked_display_or_source_topology'
        report['rows'].append(row)
    assert {x['fid'] for x in report['rows']}==ids
    report['rows'].sort(key=lambda x:x['fid'])
    report['adopted']=0
    a.out.write_text(json.dumps(report,indent=2)+'\n')
    for row in report['rows']:
      print(row['fid'],row['decision'],row.get('source_strict_pass'),row.get('display_strict_pass'),row.get('candidate_float32'))
if __name__=='__main__':main()
