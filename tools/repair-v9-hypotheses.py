"""Bounded, read-only topology hypotheses for six blocked pilot buildings.
No new vertices, no snapping, no replacement faces. Any unique nonzero
surface deletion remains a hypothesis requiring separate approval.
"""
import argparse,collections,gzip,hashlib,importlib.util,itertools,json,math,struct,zipfile
from fractions import Fraction
from pathlib import Path
spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('v8-mesh-audit.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
IDS=(129,1727,1871,2741,3124,3313)
DIAG_SHA='c09bc5cb108045a8dd319382b24b152a53a60318569dd309143680bbee51bc5d'
def sha(b):return hashlib.sha256(b).hexdigest()
def edge_map(fs,ids):
    edges=collections.defaultdict(list)
    for i in ids:
        for a,b in m.edges(fs[i]):
            assert a!=b
            edges[tuple(sorted((a,b)))].append((i,a<b))
    return edges
def components(fs,ids):
    adj=collections.defaultdict(set)
    for es in edge_map(fs,ids).values():
        for i,_ in es:adj[i].update(j for j,_ in es if j!=i)
    rem=set(ids);out=[]
    while rem:
        root=min(rem);stack=[root];seen=set()
        while stack:
            i=stack.pop()
            if i in seen:continue
            seen.add(i);stack.extend(adj[i]-seen)
        rem-=seen;out.append(sorted(seen))
    return out
def closed_subsets(fs,keep,suspects):
    # Search all subsets of only the audited implicated faces, retaining all others.
    fixed=set(keep)-set(suspects)
    candidates=sorted(set(keep)&set(suspects));assert len(candidates)<=16
    f_edges=edge_map(fs,fixed); counts={e:len(v) for e,v in f_edges.items()}
    e_by_face={i:[tuple(sorted(e)) for e in m.edges(fs[i])] for i in candidates}
    all_edges=set(counts)|{e for es in e_by_face.values() for e in es}
    # This is a complete bounded enumeration, including unchanged candidate.
    solutions=[];tested=0
    for mask in range(1<<len(candidates)):
        tested+=1
        removed=[i for j,i in enumerate(candidates) if mask&(1<<j)]
        if len(removed)==len(keep):continue
        c=counts.copy()
        for i in candidates:
            if i not in removed:
                for e in e_by_face[i]:c[e]=c.get(e,0)+1
        if all(c.get(e,0) in (0,2) for e in all_edges):solutions.append(removed)
    return solutions,tested
def orient_closed(fs,ids):
    adj=collections.defaultdict(list)
    for es in edge_map(fs,ids).values():
        assert len(es)==2
        (i,a),(j,b)=es
        adj[i].append((j,a==b));adj[j].append((i,a==b))
    flips={};groups=[]
    for root in sorted(ids):
        if root in flips:continue
        flips[root]=False;stack=[root];group=[]
        while stack:
            i=stack.pop();group.append(i)
            for j,diff in adj[i]:
                val=flips[i]^diff
                if j in flips:
                    if flips[j]!=val:return None,None
                else:flips[j]=val;stack.append(j)
        # Minimize changed original winding; ties keep root.
        if sum(flips[i] for i in group)>len(group)/2:
            for i in group:flips[i]=not flips[i]
        groups.append(sorted(group))
    return sorted(i for i,v in flips.items() if v),groups
def area(t):
    return math.hypot(*m.normal(t))/2
def point_segment_sq(p,a,b):
    p,a,b=[tuple(map(Fraction,x)) for x in (p,a,b)]
    ab=m.sub(b,a);ap=m.sub(p,a);den=m.dot(ab,ab);assert den
    u=max(Fraction(0),min(Fraction(1),m.dot(ap,ab)/den))
    delta=tuple(x-u*y for x,y in zip(ap,ab))
    return m.dot(delta,delta)
def support_bound(removed,retained):
    # Convexity of distance to a fixed segment: max over a triangle is
    # bounded by maximum at its vertices. Candidate includes that segment.
    edges={tuple(sorted(e)) for f in retained for e in m.edges(f)}
    rows=[]
    for f in sorted(removed):
        shared=sorted({tuple(sorted(e)) for e in m.edges(f)}&edges)
        if not shared:return None
        sq,edge=min((max(point_segment_sq(p,*e) for p in f),e) for e in shared)
        rows.append({'shared_retained_edge_lv95':edge,'squared_upper_bound_m2_exact':str(sq),'upper_bound_m_approx':math.sqrt(float(sq))})
    return {'method':'maximum point-to-shared-retained-segment distance at triangle vertices; convex-distance upper bound on original-to-candidate Hausdorff distance; candidate-to-original is zero',
            'per_removed_face':rows,'maximum_upper_bound_m_approx':max((x['upper_bound_m_approx'] for x in rows),default=0)}
def signed_volume(faces):
    # exact rational arithmetic on original binary64 values; only valid for closed meshes.
    origin=tuple(map(Fraction,faces[0][0]));v=Fraction(0)
    for f in faces:
        p=[tuple(Fraction(x)-o for x,o in zip(t,origin)) for t in f]
        v+=m.dot(p[0],m.cross(p[1],p[2]))/6
    return v
def metrics(a):
    return {'faces':a['faces'],'degenerate':len(a['degenerate_faces']),'edges':a['valid_edges'],'vertex_links':a['nonmanifold_vertex_links'],'pairs':len(a['intersection_pairs']),'intersection_counts':a['intersection_counts']}
def strict(a):
    return not(a['degenerate_faces'] or any(a['valid_edges'].values()) or a['nonmanifold_vertex_links'] or a['intersection_pairs'])
def mesh_hash(faces):return sha(b''.join(struct.pack('<9d',*(v for p in f for v in p)) for f in faces))
def inspect(fid,typ,faces,d):
    pts,fs=m.integer_vertices(faces)
    base=m.audit(fid,typ,faces);assert not base['degenerate_faces']
    suspects={x['source_face'] for x in d['affected_faces']}
    original_signatures={tuple(sorted(t)) for t in faces}
    all_ids=set(range(len(faces)));total=0;solutions_by_support={}
    for trial in d['exact_trials']:
        dedup=set(trial['removed_source_faces']);keep=all_ids-dedup
        subs,n=closed_subsets(fs,keep,suspects);total+=n
        for drop in subs:
            ids=sorted(keep-set(drop))
            flips,groups=orient_closed(fs,ids)
            if flips is None:continue
            # Equivalent source duplicate representatives may differ in orientation.
            repaired=[(faces[i][0],faces[i][2],faces[i][1]) if i in flips else faces[i] for i in ids]
            a=m.audit(fid,typ,repaired)
            if not strict(a):continue
            h=mesh_hash(repaired)
            signature=tuple(sorted(tuple(sorted(f)) for f in repaired))
            original_vertices={p for t in faces for p in t}
            assert all(p in original_vertices for t in repaired for p in t)
            retained_signatures=set(signature)
            unique_lost=original_signatures-retained_signatures
            removed_unique=[i for i in drop if tuple(sorted(faces[i])) in unique_lost]
            source_vertices=set(p for f in faces for p in f);new_vertices=set(p for f in repaired for p in f)
            volumes=[]
            for group in groups:
                fgroup=[(faces[i][0],faces[i][2],faces[i][1]) if i in flips else faces[i] for i in group]
                v=signed_volume(fgroup)
                volumes.append({'faces':len(group),'signed_volume_m3':float(v),'signed_volume_exact':str(v)})
            # Absence of an equal triangle isn't proof no other original face covers it;
            # source audit reports no nonduplicate coplanar-area overlap for these four cases.
            unique_area=sum(area(t) for t in unique_lost)
            area_source=sum(area(t) for t in original_signatures)
            record={'source_duplicate_face_omissions':sorted(dedup),'additional_source_face_omissions':drop,
                'unique_source_face_omissions':removed_unique,'source_face_winding_flips':flips,
                'unique_source_triangle_area_removed_m2':unique_area,'unique_triangle_area_removed_percent':100*unique_area/area_source,
                'support_distance_bound':support_bound(unique_lost,repaired),'new_vertices':len(new_vertices-source_vertices),'unused_original_vertices':len(source_vertices-new_vertices),
                'remaining_components':volumes,'strict_metrics':metrics(a),'mesh_sha256_float64_le':h,
                'surface_preserving_proven':not unique_lost,'adopted':False}
            # Same geometric support, choose the representation with fewest flips.
            key=lambda x:(len(x['source_face_winding_flips']),x['source_duplicate_face_omissions'],x['source_face_winding_flips'])
            if signature not in solutions_by_support or key(record)<key(solutions_by_support[signature]):
                solutions_by_support[signature]=record
    solutions=list(solutions_by_support.values())
    solutions.sort(key=lambda x:(len(x['unique_source_face_omissions']),x['unique_source_triangle_area_removed_m2'],len(x['source_face_winding_flips'])))
    groups=components(fs,all_ids)
    pair_groups=[]
    for a,b,k in base['intersection_pairs']:
        pair_groups.append({'source_faces':[a,b],'type':k,'within_same_edge_component':any(a in g and b in g for g in groups)})
    return {'fid':fid,'source_faces':len(faces),'affected_search_faces':sorted(suspects),
            'original_edge_components':[len(g) for g in groups],'original_intersections':pair_groups,
            'bounded_subsets_tested':total,'strict_hypotheses':solutions,
            'approved':False,'decision':'surface_change_requires_explicit_review' if solutions else 'no_strict_hypothesis_in_bounded_search'}
def selftest():
    fs=[(0,2,1),(0,1,3),(0,3,2),(1,2,3),(0,1,4)]
    s,t=closed_subsets(fs,list(range(5)),[4]);assert s==[[4]] and t==2
    f,g=orient_closed(fs,range(4));assert f==[] and len(g)==1
    fs[1]=tuple(reversed(fs[1]));f,g=orient_closed(fs,range(4));assert f==[1]
    assert len(components(fs,range(4)))==1
    tetra=[((0.,0.,0.),(0.,1.,0.),(1.,0.,0.)),((0.,0.,0.),(1.,0.,0.),(0.,0.,1.)),((0.,0.,0.),(0.,0.,1.),(0.,1.,0.)),((1.,0.,0.),(0.,1.,0.),(0.,0.,1.))]
    assert signed_volume(tetra)==Fraction(1,6)
    assert point_segment_sq((1.,1.,0.),(0.,0.,0.),(2.,0.,0.))==1
    assert point_segment_sq((3.,1.,0.),(0.,0.,0.),(2.,0.,0.))==2
    assert support_bound([((0.,0.,0.),(2.,0.,0.),(1.,1.,0.))],[((0.,0.,0.),(2.,0.,0.),(1.,-1.,0.))])['maximum_upper_bound_m_approx']==1
    return 8+m.selftest()
def main():
    ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('diagnosis',type=Path);ap.add_argument('output',type=Path);ap.add_argument('--meshes',type=Path);a=ap.parse_args()
    assert sha(a.source.read_bytes())==m.EXPECTED_ZIP and sha(a.diagnosis.read_bytes())==DIAG_SHA
    d={i['fid']:i for i in json.loads(a.diagnosis.read_text())['features']};rows=[];meshes=[];tests=selftest()
    with zipfile.ZipFile(a.source) as z:
        assert z.testzip() is None
        meta=json.loads(z.read('report.json'));assert meta['source_sha256']==m.EXPECTED_SOURCE and meta['layer']=='Building_solid' and meta['crs']=='EPSG:2056'
        for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
            fid=rec['fid']
            if fid not in IDS:continue
            raw=bytes.fromhex(rec['wkb_hex']);assert sha(raw)==d[fid]['source_wkb_sha256']
            typ,faces=m.parse(raw);row=inspect(fid,typ,faces,d[fid]);row['source_wkb_sha256']=sha(raw);rows.append(row)
            for hyp in row['strict_hypotheses']:
                skip=set(hyp['source_duplicate_face_omissions']+hyp['additional_source_face_omissions']);flip=set(hyp['source_face_winding_flips'])
                mesh=[(f[0],f[2],f[1]) if i in flip else f for i,f in enumerate(faces) if i not in skip]
                assert mesh_hash(mesh)==hyp['mesh_sha256_float64_le'] and strict(m.audit(fid,typ,mesh))
                meshes.append({'fid':fid,'source_wkb_sha256':sha(raw),'mesh_sha256_float64_le':mesh_hash(mesh),'triangles':mesh,'adopted':False})
    rows.sort(key=lambda x:x['fid']);assert tuple(x['fid'] for x in rows)==IDS
    out={'scope':'bounded fault-face omission and winding repair hypotheses only; no source changes or adoption; not a global search','source_zip_sha256':m.EXPECTED_ZIP,'diagnosis_sha256':DIAG_SHA,'selftests':tests,'subsets_tested':sum(x['bounded_subsets_tested'] for x in rows),'strict_hypothesis_buildings':sum(bool(x['strict_hypotheses']) for x in rows),'adopted':0,'features':rows}
    a.output.write_text(json.dumps(out,indent=2)+'\n');assert sha(a.source.read_bytes())==m.EXPECTED_ZIP
    if a.meshes:a.meshes.write_text(json.dumps({'status':'review-only, not approved, not runtime-integrated','source_zip_sha256':m.EXPECTED_ZIP,'hypotheses':meshes},separators=(',',':'))+'\n')
    print('Subsets',out['subsets_tested'],'strict hypothesis buildings',out['strict_hypothesis_buildings'],'selftests',tests)
    for x in rows:
        print(x['fid'],'components',x['original_edge_components'],'tested',x['bounded_subsets_tested'],'strict',len(x['strict_hypotheses']))
        for c in x['strict_hypotheses']:print('  omit',c['unique_source_face_omissions'],'flip',c['source_face_winding_flips'],'area',c['unique_source_triangle_area_removed_m2'],'volume',c['remaining_components'])
if __name__=='__main__':main()
