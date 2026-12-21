"""Regression test all source buildings against the opt-in overlay."""
import gzip,hashlib,importlib.util,json,sys,zipfile
from pathlib import Path
def module(name,file):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(file))
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
o=module('overlay','v9-repair-overlay.py')
a=module('audit','v8-mesh-audit.py')
source=Path(sys.argv[1]); package=Path(sys.argv[2])
assert hashlib.sha256(source.read_bytes()).hexdigest()==a.EXPECTED_ZIP
overlay=o.Overlay(package)
ids=set(overlay._meshes)
assert len(ids)==5
count=0; tested=set()
with zipfile.ZipFile(source) as z:
    for row in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        fid=row['fid'];typ,faces=a.parse(bytes.fromhex(row['wkb_hex']))
        original=o.mesh_hash(faces)
        assert overlay.resolve(fid,faces) is faces
        if fid in ids:
            overlay.enable(fid)
            candidate=overlay.resolve(fid,faces)
            audit=a.audit(fid,typ,candidate)
            assert not audit['degenerate_faces'] and not audit['intersection_pairs'] and not audit['nonmanifold_vertex_links'] and not any(audit['valid_edges'].values())
            overlay.disable(fid)
            assert overlay.resolve(fid,faces) is faces
            overlay.enable(fid);overlay.reset()
            assert overlay.resolve(fid,faces) is faces
            tested.add(fid)
        else:
            try:overlay.enable(fid)
            except ValueError:pass
            else:raise AssertionError('Unexpected candidate')
        assert o.mesh_hash(faces)==original
        count+=1
assert count==3459 and tested==ids
assert hashlib.sha256(source.read_bytes()).hexdigest()==a.EXPECTED_ZIP
print(json.dumps({'source_buildings':count,'candidate_tests':len(tested),'default_original':count,'rollback_passed':len(tested),'production_adopted':0}))
