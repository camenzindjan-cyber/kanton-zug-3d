"""Read-only matched-camera visual comparison of V9 repair hypotheses."""
import argparse,gzip,hashlib,importlib.util,json,math,struct,zipfile
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
here=Path(__file__).parent
vp=here/'visualize-v9-blocked.py'
if not vp.exists():vp=here/'v9-visual-blocked.py'
s=importlib.util.spec_from_file_location('visual',vp);v=importlib.util.module_from_spec(s);s.loader.exec_module(v);m=v.m
IDS=(129,1871,2741,3124)
HYP='17932be0419812be47532c22f3b19432e44637a704c3efc6b5312d7537c0a9a6'
MESH='2356266f94f38a51c86de801676d438bf840ce58977b8b9511fa47d5f6020aa2'
def sha(b):return hashlib.sha256(b).hexdigest()
def meshhash(faces):return sha(b''.join(struct.pack('<9d',*(x for p in t for x in p)) for t in faces))
def frame(bounds,az,el):
    p=np.array(bounds);center=(p.max((0,1))+p.min((0,1)))/2
    mat=np.stack(v.basis(az,el),axis=1)
    scale=min(v.W,v.H)*.425/max(np.linalg.norm(p-center,axis=2).max(),1e-8)
    def projection(x):
        q=(np.asarray(x)-center)@mat;q[...,0]=q[...,0]*scale+v.W/2;q[...,1]=-q[...,1]*scale+v.H/2;return q
    return projection,scale
def render(faces,project,red=(),xray=False):
    p=np.array(faces);q=project(p);n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
    light=np.array([.4,-.35,.85]);light/=np.linalg.norm(light)
    shade=.73+.27*np.abs(n@light/np.maximum(np.linalg.norm(n,axis=1),1e-15))
    c=(v.COLORS['normal']*shade[:,None]).astype(np.uint8)
    im,ids=v.raster(q,c,v.W,v.H)
    if xray and red:
        im=(im.astype(float)*.25+v.BG*.75).astype(np.uint8)
        mark=sorted(red);r,ri=v.raster(q[mark],np.tile([220,54,63],(len(mark),1)),v.W,v.H)
        im[ri>=0]=r[ri>=0]
        pic=Image.fromarray(im);d=ImageDraw.Draw(pic)
        for i in mark:d.line([tuple(x[:2]) for x in np.vstack([q[i],q[i,0]])],fill=(185,30,45),width=2)
        return pic,ids
    return Image.fromarray(im),ids
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('hypotheses',type=Path);p.add_argument('meshes',type=Path);p.add_argument('loci',type=Path);p.add_argument('html',type=Path);p.add_argument('metrics',type=Path);p.add_argument('--preview',type=Path);a=p.parse_args()
    assert sha(a.source.read_bytes())==m.EXPECTED_ZIP and sha(a.hypotheses.read_bytes())==HYP and sha(a.meshes.read_bytes())==MESH
    hyps={x['fid']:x for x in json.loads(a.hypotheses.read_text())['features'] if x['strict_hypotheses']}
    meshes={x['fid']:x for x in json.loads(a.meshes.read_text())['hypotheses']}
    lc=json.loads(a.loci.read_text());assert lc['source_zip_sha256']==m.EXPECTED_ZIP and lc['diagnosis_sha256']==v.DIAG_SHA
    locus={x['fid']:x for x in lc['features']}
    assert tuple(sorted(hyps))==tuple(sorted(meshes))==IDS
    tests=v.checks();sections=[];stats=[];source={}
    if a.preview:a.preview.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(a.source) as z:
        assert z.testzip() is None
        for r in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
            if r['fid'] in set(IDS)|set(locus):
                raw=bytes.fromhex(r['wkb_hex']);source[r['fid']]=(sha(raw),*m.parse(raw))
    for fid in IDS:
        digest,typ,orig=source[fid];hyp=hyps[fid]['strict_hypotheses'][0];candidate=[tuple(map(tuple,t)) for t in meshes[fid]['triangles']]
        assert digest==hyps[fid]['source_wkb_sha256']==meshes[fid]['source_wkb_sha256']
        assert meshhash(candidate)==hyp['mesh_sha256_float64_le']==meshes[fid]['mesh_sha256_float64_le']
        skip=set(hyp['source_duplicate_face_omissions']+hyp['additional_source_face_omissions']);flips=set(hyp['source_face_winding_flips'])
        assert candidate==[(t[0],t[2],t[1]) if i in flips else t for i,t in enumerate(orig) if i not in skip]
        red=hyp['unique_source_face_omissions'];lost=[orig[i] for i in red]
        rows=[];figs=[];snapshots=[];best=[]
        for label,az,el in v.VIEWS:
            proj,scale=frame(orig,az,el);before,bi=render(orig,proj);after,ai=render(candidate,proj)
            silhouette=int(np.count_nonzero((bi>=0)!=(ai>=0)))
            changed=int(np.count_nonzero(np.any(np.asarray(before)!=np.asarray(after),axis=2)))
            rows.append({'angle':label,'silhouette_changed_pixels':silhouette,'rgb_changed_pixels':changed,'pixels_per_meter':scale})
            snapshots.append((label,before,after))
            q=proj(lost[0]);best.append((abs(np.linalg.det(np.array([q[1,:2]-q[0,:2],q[2,:2]-q[0,:2]]))),az,el,label))
        best.sort(reverse=True)
        _,az,el,label=best[0]
        # Normal-incidence and opposite detail camera, same source-based scale.
        for az,el,label in [(az,el,label),((az+180)%360,-el,'Gegenansicht')]:
            proj,scale=frame(lost,az,el);before,_=render(orig,proj,red,True);after,_=render(candidate,proj,(),True)
            # Fade candidate too, consistent context; no red = removed patch, not evidence of a real missing facade.
            after=Image.fromarray((np.asarray(after).astype(float)*.25+v.BG*.75).astype(np.uint8))
            snapshots.append(('Detail '+label,before,after))
        for label,before,after in snapshots:
            figs.append(f'<article><h3>{label}</h3><div class="pair"><figure><img alt="Vorher {fid} {label}" src="{v.data_uri(before)}"><figcaption>Original</figcaption></figure><figure><img alt="Nachher {fid} {label}" src="{v.data_uri(after)}"><figcaption>Hypothese</figcaption></figure></div></article>')
        if a.preview:
            sample=[snapshots[0],snapshots[3],*snapshots[-2:]]
            sheet=Image.new('RGB',(v.W*2,(v.H+24)*len(sample)),(255,255,255));d=ImageDraw.Draw(sheet)
            for j,(label,b,c) in enumerate(sample):
                y=j*(v.H+24);sheet.paste(b,(0,y));sheet.paste(c,(v.W,y));d.text((8,y+v.H+4),label+' Original',fill='black');d.text((v.W+8,y+v.H+4),label+' Hypothese',fill='black')
            sheet.save(a.preview/f'compare-{fid}.png')
        stats.append({'fid':fid,'views':rows,'detail_pairs':2,'source_faces':len(orig),'hypothesis_faces':len(candidate),'removed_unique_source_faces':red,'hypothesis_sha256':meshhash(candidate)})
        sections.append(f'<section><h2>FID {fid} · nicht freigegeben</h2><p>{len(orig)} → {len(candidate)} Dreiecke. Entfernte eindeutige Fläche: {hyp["unique_source_triangle_area_removed_m2"]*10000:.2f} cm². Berechnete Abstands-Obergrenze: {hyp["support_distance_bound"]["maximum_upper_bound_m_approx"]*1000:.3f} mm (unge­rundet im Prüfbericht). Rot in Detailbildern: entfernte Originalfläche als Röntgenmarkierung.</p><div class="grid">{"".join(figs)}</div></section>')
    for fid,x in locus.items():
        digest,typ,faces=source[fid];assert digest==x['source_wkb_sha256']
        rows=[]
        for r in x['pairs']:
            if r['dimension']==1: measure=f'{r["length_m_approx"]*1000:.4f} mm Länge'
            else:measure=f'{r["area_m2_approx"]*10000:.4f} cm² Überdeckung'
            rows.append(f'<li>Flächen {r["source_faces"][0]} / {r["source_faces"][1]}: {measure}</li>')
        sections.append(f'<section><h2>FID {fid} · weiterhin blockiert</h2><p>Exakte Schnittlinien und Überdeckungsflächen aus den Originaldreiecken. Keine Reparaturhypothese angewendet. Flächen-IDs sind nullbasiert.</p><ul>{"".join(rows)}</ul></section>')
    out={'source_zip_sha256':m.EXPECTED_ZIP,'hypotheses_sha256':HYP,'mesh_sha256':MESH,'loci_sha256':sha(a.loci.read_bytes()),'selftests':tests,'comparison_pairs':48,'images':96,'features':stats,'adopted':0,'limitation':'CPU raster comparison, not physical measurement; detail scale differs from overview; no exterior normal or semantic approval'}
    a.metrics.write_text(json.dumps(out,indent=2)+'\n')
    page='''<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZUG3D V9 – Reparaturvergleich</title><style>*{box-sizing:border-box}body{font:16px system-ui;background:#f4f6f8;color:#192635;margin:0;padding:16px}main{max-width:1500px;margin:auto}section{background:white;border-radius:12px;padding:14px;margin:16px 0;border:1px solid #dce1e6}h1{font-size:clamp(24px,4vw,34px)}h2{font-size:22px}h3{font-size:15px;margin:0 0 5px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:12px}article{background:#f2f5f8;padding:8px;border-radius:8px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:4px}figure{margin:0;min-width:0}img{width:100%;height:auto;display:block}figcaption{font-size:13px;padding:5px}p,li{line-height:1.5}</style><main><h1>Reparaturvergleich V9.7.1</h1><p>Je Gebäude zehn identisch skalierte Aussenansichten und zwei Detailpaare. Detailmarkierungen sind grafische Hilfslinien, keine Messänderung. Kein Release und keine Freigabe.</p>'''+''.join(sections)+'</main></html>'
    a.html.write_text(page)
    assert sha(a.source.read_bytes())==m.EXPECTED_ZIP
    print('Comparison pairs 48; images 96; renderer tests',tests)
    for x in stats:print(x['fid'],'silhouette diff total',sum(i['silhouette_changed_pixels'] for i in x['views']),'RGB diff total',sum(i['rgb_changed_pixels'] for i in x['views']))
if __name__=='__main__':main()
