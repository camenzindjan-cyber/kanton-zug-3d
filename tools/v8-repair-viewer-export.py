"""Export original and candidate meshes for isolated visual inspection."""
import argparse, gzip, hashlib, importlib.util, json, zipfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('repair',Path(__file__).with_name('v8-mesh-repair-candidates.py'))
r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
def export(source,audit,report,out):
    assert r.digest(source.read_bytes())==r.m.EXPECTED_ZIP
    assert r.digest(audit.read_bytes())==r.AUDIT_SHA
    result=report/'result.json'; candidates=report/'candidate-meshes.json'
    assert r.digest(result.read_bytes())=='9aefb717e388f9ce5c5496b8b2b9fb219caaed355f8149fd265a7e4ecd992b80'
    assert r.digest(candidates.read_bytes())=='0deb565cec2524b5849d43399f8f7fb5ab622ca148c303bdbd52dd47c6e4ba52'
    rows={x['fid']:x for x in json.loads(result.read_text())['features']}
    meshes={x['fid']:x for x in json.loads(candidates.read_text())['candidates']}
    baseline={x['fid']:x for x in json.loads(audit.read_text())['features']}
    output=[]
    with zipfile.ZipFile(source) as z:
        for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
            fid=rec['fid']
            if fid not in rows:continue
            row=rows[fid]; blob=bytes.fromhex(rec['wkb_hex'])
            assert r.digest(blob)==row['source_wkb_sha256']
            typ,faces=r.m.parse(blob)
            assert r.mesh_hash(faces)==row['original_mesh_sha256']
            a=baseline[fid]; assert r.m.audit(fid,typ,faces)==a
            candidate=meshes.get(fid)
            if candidate:
                assert r.mesh_hash(candidate['triangles'])==candidate['sha256_float64_le']==row['selected_trial']['candidate_mesh_sha256']
            assert bool(candidate)==bool(row['selected_trial'])
            output.append({'fid':fid,'original':faces,'candidate':candidate['triangles'] if candidate else None,'audit':a,'status':row['status']})
    assert len(output)==11 and len({x['fid'] for x in output})==11
    assert sum(x['candidate'] is not None for x in output)==5
    out.write_text(json.dumps({'crs':'EPSG:2056','status':'diagnostic-only','source_zip_sha256':r.m.EXPECTED_ZIP,'buildings':output},allow_nan=False,separators=(',',':')))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('audit',type=Path);p.add_argument('report',type=Path);p.add_argument('out',type=Path);a=p.parse_args();export(a.source,a.audit,a.report,a.out)
