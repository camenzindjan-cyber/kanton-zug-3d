"""Read-only exact-source diagnostic for six blocked V8 repair candidates."""
import argparse, collections, gzip, hashlib, importlib.util, json, zipfile
from pathlib import Path

def load_module(name, filename):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(filename))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

r = load_module('repair', 'v8-mesh-repair-candidates.py')
m = r.m
IDS = (129, 1727, 1871, 2741, 3124, 3313)

def surface_type(t):
    # Orientation only, not a semantic facade/roof/ground classification.
    n = m.normal(t)
    if not any(n): return 'degenerate'
    if n[2] == 0: return 'vertical'
    if n[0] == n[1] == 0: return 'horizontal'
    return 'inclined'

def incidence(points, indexed_faces, originals):
    inc = collections.defaultdict(list)
    for fi, f in indexed_faces:
        for a,b in m.edges(f):
            if a != b: inc[tuple(sorted((a,b)))].append((fi, a<b))
    rows = []
    for (a,b), entries in sorted(inc.items()):
        kind = ('open' if len(entries)==1 else 'overfull' if len(entries)>2
                else 'orientation_conflict' if entries[0][1]==entries[1][1] else None)
        if kind:
            rows.append({'type':kind, 'vertices_lv95':[originals[a],originals[b]],
                         'incident_source_faces':[fi for fi,_ in entries]})
    return rows

def inspect(fid, typ, faces):
    points,fs=m.integer_vertices(faces)
    orig=list(dict.fromkeys(p for f in faces for p in f))
    base=m.audit(fid,typ,faces)
    result, candidate=r.evaluate(fid,typ,faces,base)
    assert candidate is None and result['selected_trial'] is None
    trial_rows=[]
    involved=set()
    for trial in result['trials']:
        removed=set(trial['removed_degenerate_face_ids']+trial['removed_duplicate_face_ids'])
        # No accepted exact edge-partition trials for these six cases.
        assert not trial['splits']
        edges=incidence(points,[(i,f) for i,f in enumerate(fs) if i not in removed],orig)
        counts=collections.Counter(x['type'] for x in edges)
        assert [counts[k] for k in ('open','overfull','orientation_conflict')]==[trial['after']['edges'][k] for k in ('open','overfull','orientation_conflicts')]
        involved.update(i for edge in edges for i in edge['incident_source_faces'])
        involved.update(removed)
        trial_rows.append({'removed_source_faces':sorted(removed),'metrics':trial['after'],'problem_edges':edges})
    pair_rows=[]
    for a,b,kind in base['intersection_pairs']:
        involved.update([a,b])
        pair_rows.append({'source_faces':[a,b],'type':kind,
                          'surface_orientation':[surface_type([points[v] for v in fs[i]]) for i in (a,b)]})
    chosen=trial_rows[0]['metrics']
    classification=('intersecting_surface_support' if chosen['pairs'] else 'nonmanifold_surface_after_deduplication')
    return {'fid':fid,'source_geometry_type':base['type'],'source_wkb_sha256':None,
            'baseline':r.metrics(base),'classification':classification,
            'original_intersections':pair_rows,'duplicate_groups':result['duplicate_groups'],
            'exact_trials':trial_rows,
            'affected_faces':[{'source_face':i,'orientation':surface_type([points[v] for v in fs[i]]),
                              'vertices_lv95':faces[i]} for i in sorted(involved)],
            'decision':'blocked; no source edits or replacement geometry',
            'limitation':'orientation is not a semantic roof/facade classification; visual verification and source review required'}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    assert hashlib.sha256(args.source.read_bytes()).hexdigest()==m.EXPECTED_ZIP
    selftests=m.selftest()+r.selftest()
    assert surface_type(((0,0,0),(1,0,0),(0,1,0)))=='horizontal'
    assert surface_type(((0,0,0),(1,0,0),(1,0,1)))=='vertical'
    assert surface_type(((0,0,0),(1,0,0),(0,1,1)))=='inclined'
    rows=[]
    with zipfile.ZipFile(args.source) as z:
        assert z.testzip() is None
        meta=json.loads(z.read('report.json'))
        assert meta['source_sha256']==m.EXPECTED_SOURCE and meta['layer']=='Building_solid' and meta['crs']=='EPSG:2056'
        for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
            if rec['fid'] not in IDS:continue
            blob=bytes.fromhex(rec['wkb_hex']);typ,faces=m.parse(blob)
            row=inspect(rec['fid'],typ,faces)
            row['source_wkb_sha256']=hashlib.sha256(blob).hexdigest()
            rows.append(row)
    rows.sort(key=lambda row:row['fid'])
    assert tuple(row['fid'] for row in rows)==IDS
    assert hashlib.sha256(args.source.read_bytes()).hexdigest()==m.EXPECTED_ZIP
    output={'scope':'six blocked pilot buildings; exact dyadic coordinates; read-only','source_zip_sha256':m.EXPECTED_ZIP,
            'source_sha256':m.EXPECTED_SOURCE,'layer':'Building_solid','crs':'EPSG:2056',
            'selftests':selftests+3,'source_faces':sum(row['baseline']['faces'] for row in rows),
            'trials':sum(len(row['exact_trials']) for row in rows),'approved':0,'features':rows}
    args.output.write_text(json.dumps(output,indent=2)+'\n')
    print('Buildings:',len(rows),'source faces:',output['source_faces'],'trials:',output['trials'],'selftests:',output['selftests'])
    for row in rows:
        after=row['exact_trials'][0]['metrics']
        print(row['fid'],row['classification'],after['edges'],after['pairs'],[x['surface_orientation'] for x in row['original_intersections']])
if __name__=='__main__':main()
