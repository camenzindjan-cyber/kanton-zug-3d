"""Isolated, exact-support repair trials; never edits a source or renderer."""
import argparse,collections,gzip,hashlib,importlib.util,itertools,json,struct,zipfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('v8-mesh-audit.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
AUDIT_SHA='8447e0282eb64e1dce7aaa3077c628e788d35136908ffb652e7308ef45f1dfc6'
def digest(b):return hashlib.sha256(b).hexdigest()
def mesh_hash(faces):return digest(b''.join(struct.pack('<9d',*(c for p in f for c in p)) for f in faces))
def edge_key(a,b):return tuple(sorted((a,b)))
def strict(a):
    return not(a['degenerate_faces'] or any(a['valid_edges'].values()) or a['nonmanifold_vertex_links'] or a['intersection_pairs'])
def metrics(a):
    return {'faces':a['faces'],'degenerate':len(a['degenerate_faces']),'edges':a['valid_edges'],'vertex_links':a['nonmanifold_vertex_links'],'pairs':len(a['intersection_pairs']),'pair_types':a['intersection_counts']}
def partition_open_edges(points,faces):
    """Find an open long edge exactly covered by a chain of other open edges."""
    inc=collections.defaultdict(list)
    for original,f in faces:
        for a,b in m.edges(f):inc[edge_key(a,b)].append(original)
    open_edges={k:v[0] for k,v in inc.items() if len(v)==1}
    boundary=sorted(set(itertools.chain.from_iterable(open_edges)))
    plans=[]
    for (a,b),fi in open_edges.items():
        pa,pb=points[a],points[b];direction=m.sub(pb,pa)
        mids=[v for v in boundary if v not in (a,b) and not any(m.cross(m.sub(points[v],pa),direction)) and m.dot(m.sub(points[v],pa),m.sub(points[v],pb))<0]
        if not mids:continue
        chain=[a]+sorted(mids,key=lambda v:m.dot(m.sub(points[v],pa),direction))+[b]
        if all(edge_key(x,y) in open_edges and open_edges[edge_key(x,y)]!=fi for x,y in zip(chain,chain[1:])):
            plans.append((fi,chain))
    return plans
def split_once(points,faces,plans):
    byface=collections.defaultdict(list)
    for fi,chain in plans:byface[fi].append(chain)
    # Fail closed on interacting plans; only simple one-edge subdivisions supported.
    if any(len(v)>1 for v in byface.values()):return faces,[],False
    out=[];operations=[]
    for fi,f in faces:
        if fi not in byface:out.append((fi,f));continue
        chain=byface[fi][0]
        if (chain[0],chain[-1]) not in m.edges(f):chain=chain[::-1]
        assert (chain[0],chain[-1]) in m.edges(f)
        third=next(v for v in f if v not in (chain[0],chain[-1]))
        children=[(x,y,third) for x,y in zip(chain,chain[1:])]
        n=m.normal([points[v] for v in f]);normals=[m.normal([points[v] for v in c]) for c in children]
        assert all(m.dot(n,k)>0 for k in normals)
        assert tuple(map(sum,zip(*normals)))==n
        out.extend((fi,c) for c in children)
        operations.append({'original_face':fi,'edge_chain_vertex_ids':chain,'children_vertex_ids':[list(c) for c in children]})
    return out,operations,True
def evaluate(fid,typ,faces,baseline):
    points,fs=m.integer_vertices(faces)
    original_vertices=list(dict.fromkeys(p for f in faces for p in f))
    bad=set(baseline['degenerate_faces'])
    assert bad=={i for i,f in enumerate(fs) if not any(m.normal([points[v] for v in f]))}
    groups=collections.defaultdict(list)
    for i,f in enumerate(fs):
        if i not in bad:groups[tuple(sorted(f))].append(i)
    dup=[v for v in groups.values() if len(v)>1]
    trials=[];accepted=[]
    for keep in itertools.product(*dup):
        removed=set(itertools.chain.from_iterable(dup))-set(keep)
        assert all(any(tuple(sorted(fs[i]))==tuple(sorted(fs[j])) for j in keep) for i in removed)
        filtered=[(i,f) for i,f in enumerate(fs) if i not in bad|removed]
        plans=partition_open_edges(points,filtered)
        variants=[('drop_zero_area_and_duplicates',filtered,[])]
        if plans:
            split,ops,ok=split_once(points,filtered,plans)
            if ok:variants.append(('exact_edge_partition',split,ops))
        for method,selected,splits in variants:
            verts=[tuple(original_vertices[v] for v in f) for _,f in selected]
            assert all(p in original_vertices for f in verts for p in f)
            a=m.audit(fid,typ,verts)
            changed=bool(bad or removed or splits)
            trial={'method':method,'kept_duplicate_face_ids':list(keep),'removed_degenerate_face_ids':sorted(bad),'removed_duplicate_face_ids':sorted(removed),'splits':splits,'after':metrics(a),'passes':strict(a),'candidate_mesh_sha256':mesh_hash(verts)}
            trials.append(trial)
            if changed and strict(a):accepted.append((trial,verts))
    # Multiple exact duplicate representatives may be equivalent. Deterministic first pass.
    selected=accepted[0] if accepted else None
    row={'fid':fid,'before':metrics(baseline),'duplicate_groups':dup,'trials':trials,'status':'candidate_passes_listed_checks' if selected else 'blocked_no_surface_preserving_candidate','selected_trial':selected[0] if selected else None}
    return row,selected[1] if selected else None
def selftest():
    pts=[(0,0,0),(4,0,0),(0,4,0),(2,0,0),(2,-2,0)]
    fs=[(0,(0,1,2)),(1,(0,4,3)),(2,(3,4,1))]
    plans=partition_open_edges(pts,fs);assert plans==[(0,[0,3,1])]
    split,ops,ok=split_once(pts,fs,plans);assert ok and ops[0]['children_vertex_ids']==[[0,3,2],[3,1,2]]
    assert not partition_open_edges(pts,fs[:-1])
    return 3
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('audit',type=Path);p.add_argument('out',type=Path);args=p.parse_args()
    tests=selftest();assert digest(args.source.read_bytes())==m.EXPECTED_ZIP;assert digest(args.audit.read_bytes())==AUDIT_SHA
    baseline=json.loads(args.audit.read_text())
    flagged={x['fid']:x for x in baseline['features'] if x['degenerate_faces'] or x['intersection_pairs'] or x['nonmanifold_vertex_links'] or any(x['valid_edges'].values())}
    assert len(flagged)==11;rows=[];meshes=[]
    with zipfile.ZipFile(args.source) as z:
      assert z.testzip() is None
      for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        fid=rec['fid']
        if fid not in flagged:continue
        blob=bytes.fromhex(rec['wkb_hex']);typ,faces=m.parse(blob);old=m.audit(fid,typ,faces)
        assert old==flagged[fid]
        row,mesh=evaluate(fid,typ,faces,old);row['source_wkb_sha256']=digest(blob);row['original_mesh_sha256']=mesh_hash(faces);rows.append(row)
        if mesh is not None:meshes.append({'fid':fid,'sha256_float64_le':mesh_hash(mesh),'triangles':mesh})
    assert len(rows)==11
    args.out.mkdir(parents=True,exist_ok=True)
    result={'source_zip_sha256':m.EXPECTED_ZIP,'audit_sha256':AUDIT_SHA,'selftests':tests,'scope':'isolated diagnosis only; no approval, no release; vertex IDs are first-appearance order of original WKB triangles','candidate_policy':'no new vertices, no coordinate shifts; exact duplicate and zero-area omission; only complete existing edge-chain subdivision; no orientation guesses','summary':{'investigated':len(rows),'trials':sum(len(x['trials']) for x in rows),'passing_candidates':[x['fid'] for x in rows if x['selected_trial']],'blocked':[x['fid'] for x in rows if not x['selected_trial']]},'features':rows}
    (args.out/'result.json').write_text(json.dumps(result,indent=2)+'\n')
    (args.out/'candidate-meshes.json').write_text(json.dumps({'status':'diagnostic-only; not integrated','source_zip_sha256':m.EXPECTED_ZIP,'candidates':meshes},separators=(',',':'))+'\n')
    print(json.dumps(result['summary'],indent=2))
    for row in rows:
        print(row['fid'],row['status'],row['selected_trial']['after'] if row['selected_trial'] else row['trials'][0]['after'])
if __name__=='__main__':main()
