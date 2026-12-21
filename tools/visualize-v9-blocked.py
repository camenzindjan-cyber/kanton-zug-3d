"""Deterministic orthographic QA views of the six blocked original WKB buildings.
No edit of source coordinates; translation and projection are display-only.
"""
import argparse, base64, gzip, hashlib, html, importlib.util, io, json, math, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

spec=importlib.util.spec_from_file_location('audit',Path(__file__).with_name('v8-mesh-audit.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
IDS=(129,1727,1871,2741,3124,3313)
DIAG_SHA='c09bc5cb108045a8dd319382b24b152a53a60318569dd309143680bbee51bc5d'
BG=np.array([242,245,248],dtype=np.uint8)
COLORS={'normal':np.array([167,181,192]),'duplicate':np.array([230,154,43]),'edge':np.array([151,77,193]),'crossing':np.array([220,54,63])}
VIEWS=[('N',0,24),('NE',45,24),('E',90,24),('SE',135,24),('S',180,24),('SW',225,24),('W',270,24),('NW',315,24),('Oben',0,90),('Unten',0,-90)]
W,H=380,320

def sha(b):return hashlib.sha256(b).hexdigest()
def basis(az,el):
    a,e=map(math.radians,(az,el))
    radial=np.array([math.sin(a),math.cos(a),0.])
    view=radial*math.cos(e)+np.array([0.,0.,math.sin(e)])
    right=np.array([-math.cos(a),math.sin(a),0.])
    up=np.cross(view,right)
    return right,up,view

def raster(tris, colors, w, h):
    image=np.tile(BG,(h,w,1))
    depth=np.full((h,w),-np.inf)
    ids=np.full((h,w),-1)
    for i,(t,c) in enumerate(zip(tris,colors)):
        x0=max(0,int(np.floor(t[:,0].min())));x1=min(w-1,int(np.ceil(t[:,0].max())))
        y0=max(0,int(np.floor(t[:,1].min())));y1=min(h-1,int(np.ceil(t[:,1].max())))
        if x0>x1 or y0>y1:continue
        x,y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        a,b,d=t
        den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1])
        if abs(den)<1e-10:continue
        u=((b[1]-d[1])*(x-d[0])+(d[0]-b[0])*(y-d[1]))/den
        v=((d[1]-a[1])*(x-d[0])+(a[0]-d[0])*(y-d[1]))/den
        q=1-u-v
        z=u*a[2]+v*b[2]+q*d[2]
        region=np.s_[y0:y1+1,x0:x1+1]
        mask=(u>=-1e-9)&(v>=-1e-9)&(q>=-1e-9)&(z>depth[region]+1e-9)
        depth[region][mask]=z[mask];image[region][mask]=c;ids[region][mask]=i
    return image,ids

def checks():
    t=np.array([[[2,2,1],[20,2,1],[2,20,1]],[[2,2,3],[20,2,3],[2,20,3]]])
    img,ids=raster(t,[[10,10,10],[20,20,20]],24,24)
    assert ids[5,5]==1 and list(img[5,5])==[20]*3
    img,ids=raster(t[::-1],[[20,20,20],[10,10,10]],24,24)
    assert ids[5,5]==0 and list(img[5,5])==[20]*3
    for _,a,e in VIEWS:
        mat=np.stack(basis(a,e))
        assert np.allclose(mat@mat.T,np.eye(3),atol=1e-12)
    return 12

def render(faces,flags,problem_edges,az,el,xray=False,focus=False):
    p=np.array(faces,dtype=float)
    bounds=p[sorted(flags)] if focus else p
    center=(bounds.max((0,1))+bounds.min((0,1)))/2
    right,up,view=basis(az,el)
    mat=np.stack((right,up,view),axis=1)
    q=(p-center)@mat
    # Same isotropic scale in every angle; no exaggeration.
    radius=max(np.linalg.norm(bounds-center,axis=2).max(),.00001)
    scale=min(W,H)*.425/radius
    def project(v):
        v=(np.array(v)-center)@mat
        v[...,0]=v[...,0]*scale+W/2;v[...,1]=-v[...,1]*scale+H/2
        return v
    q=project(p)
    normal=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
    norm=np.linalg.norm(normal,axis=1)
    light=np.array([.4,-.35,.85]);light/=np.linalg.norm(light)
    shade=.73+.27*np.abs(normal@light/np.maximum(norm,1e-15))
    cols=np.array([np.clip(COLORS[flags.get(i,'normal')]*shade[i],0,255) for i in range(len(faces))],dtype=np.uint8)
    # Draw implicated faces first to resolve coincident duplicate surfaces at equal depth.
    order=sorted(range(len(faces)),key=lambda i:(i not in flags,i))
    im,idx=raster(q[order],cols[order],W,H)
    vis=set(order[i] for i in np.unique(idx) if i>=0)
    if xray:
        fade=(im.astype(float)*.20+BG*.80).astype(np.uint8)
        chosen=sorted(flags)
        hi,hi_ids=raster(q[chosen],cols[chosen],W,H)
        mask=hi_ids>=0
        fade[mask]=hi[mask];im=fade
    image=Image.fromarray(im);draw=ImageDraw.Draw(image)
    if xray:
        for a,b in problem_edges:draw.line([tuple(x[:2]) for x in project([a,b])],fill=(85,28,130),width=3)
    return image, sorted(vis&set(flags))

def data_uri(image):
    f=io.BytesIO();image.save(f,format='PNG',optimize=True)
    return 'data:image/png;base64,'+base64.b64encode(f.getvalue()).decode()

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('source',type=Path);ap.add_argument('diagnosis',type=Path);ap.add_argument('html',type=Path);ap.add_argument('metrics',type=Path);ap.add_argument('--preview',type=Path)
    args=ap.parse_args()
    assert sha(args.source.read_bytes())==m.EXPECTED_ZIP
    assert sha(args.diagnosis.read_bytes())==DIAG_SHA
    diag={x['fid']:x for x in json.loads(args.diagnosis.read_text())['features']}
    assert tuple(sorted(diag))==IDS
    records={}
    with zipfile.ZipFile(args.source) as z:
        assert z.testzip() is None
        for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
            if rec['fid'] in diag:
                fid=rec['fid'];raw=bytes.fromhex(rec['wkb_hex'])
                assert sha(raw)==diag[fid]['source_wkb_sha256']
                records[fid]=m.parse(raw)[1]
    assert tuple(sorted(records))==IDS
    tests=checks();sections=[];summary=[]
    if args.preview:args.preview.mkdir(parents=True,exist_ok=True)
    for fid in IDS:
        d=diag[fid];faces=records[fid];flags={};edge_rows={}
        for t in d['exact_trials']:
            for edge in t['problem_edges']:
                key=tuple(sorted(map(tuple,edge['vertices_lv95'])));edge_rows[key]=True
                for i in edge['incident_source_faces']:flags[i]='edge'
        for g in d['duplicate_groups']:
            for i in g:flags[i]='duplicate'
        for pair in d['original_intersections']:
            if pair['type']!='duplicate':
                for i in pair['source_faces']:flags[i]='crossing'
        assert set(flags)=={x['source_face'] for x in d['affected_faces']}
        assert all(0<=i<len(faces) for i in flags)
        for x in d['affected_faces']:assert tuple(map(tuple,x['vertices_lv95']))==faces[x['source_face']]
        figures=[];results=[];imgs=[]
        for label,a,e in VIEWS:
            img,vis=render(faces,flags,list(edge_rows),a,e)
            assert np.any(np.asarray(img)!=BG)
            results.append({'view':label,'visible_flagged_source_faces':vis})
            imgs.append((label,img))
            figures.append(f'<figure><img alt="{label} FID {fid}" src="{data_uri(img)}"><figcaption>{label}</figcaption></figure>')
        visible=set(i for row in results for i in row['visible_flagged_source_faces'])
        # Pick directions that maximize visible error coverage; separate x-ray diagnostic.
        best=sorted(range(8), key=lambda i:(-len(results[i]['visible_flagged_source_faces']),i))
        first=best[0];second=(first+4)%8
        for index in (first,second):
            label,a,e=VIEWS[index];img,_=render(faces,flags,list(edge_rows),a,e,True)
            imgs.append(('Röntgen '+label,img));figures.append(f'<figure><img alt="Röntgen {label} FID {fid}" src="{data_uri(img)}"><figcaption>Röntgen · {label}</figcaption></figure>')
        for index in (first,second):
            label,a,e=VIEWS[index];img,_=render(faces,flags,list(edge_rows),a,e,True,True)
            imgs.append(('Detail '+label,img));figures.append(f'<figure><img alt="Detail {label} FID {fid}" src="{data_uri(img)}"><figcaption>Detail Röntgen · {label}</figcaption></figure>')
        if args.preview:
            sheet=Image.new('RGB',(4*W,4*(H+24)),(255,255,255));draw=ImageDraw.Draw(sheet)
            for j,(label,img) in enumerate(imgs):
                x=j%4*W;y=j//4*(H+24);sheet.paste(img,(x,y));draw.text((x+10,y+H+4),label,fill=(25,32,40))
            sheet.save(args.preview/f'fid-{fid}.png')
        after=d['exact_trials'][0]['metrics']
        summary.append({'fid':fid,'source_faces':len(faces),'flagged_faces':sorted(flags),'visible_in_opaque_views':sorted(visible),'not_visible_in_opaque_views':sorted(set(flags)-visible),'problem_edge_count_unique_all_trials':len(edge_rows),'views':results,'xray_views':[VIEWS[first][0],VIEWS[second][0]]})
        msg=('Überschneidungen / Flächenkontakte' if after['pairs'] else 'Nicht-mannigfaltige Kanten nach Deduplizierung')
        sections.append(f'<section id="fid-{fid}"><h2>FID {fid} <small>Blockiert</small></h2><p>{msg} · {len(faces)} Originaldreiecke · {len(flags)} markierte Flächen · {len(visible)}/{len(flags)} in undurchsichtigen Ansichten sichtbar</p><div class="views">{"".join(figures)}</div></section>')
    output={'source_zip_sha256':m.EXPECTED_ZIP,'diagnosis_sha256':DIAG_SHA,'method':'orthographic software depth buffer; original faces; projection only; x-ray overlays are intentionally not occlusion-correct','selftests':tests,'building_count':len(summary),'opaque_views':len(summary)*10,'xray_views':len(summary)*2,'detail_xray_views':len(summary)*2,'features':summary}
    args.metrics.write_text(json.dumps(output,indent=2)+'\n')
    nav=' '.join(f'<a href="#fid-{fid}">{fid}</a>' for fid in IDS)
    page=f"""<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZUG3D – Visuelle Kandidatenprüfung</title><style> *{{box-sizing:border-box}}body{{font:16px system-ui;color:#192635;background:#f4f6f8;margin:0;padding:18px}}main{{max-width:1500px;margin:auto}}h1{{font-size:clamp(23px,4vw,36px);margin:0 0 9px}}h2{{margin:0;font-size:25px}}small{{font-size:13px;color:#a13b32;margin-left:8px}}p{{margin:8px 0 14px;line-height:1.45}}nav{{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}}nav a{{background:white;border:1px solid #d6dce3;border-radius:7px;padding:9px 14px;color:#243d60;text-decoration:none}}section{{background:#fff;border-radius:12px;margin:18px 0;padding:18px;border:1px solid #dce1e6}}.views{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}}figure{{margin:0;background:#f2f5f8;border-radius:8px;overflow:hidden}}img{{display:block;width:100%;height:auto}}figcaption{{padding:7px 10px;font-size:14px;font-weight:600}}.legend{{display:flex;flex-wrap:wrap;gap:10px}}.legend span{{display:flex;align-items:center;gap:7px}}i{{display:inline-block;width:13px;height:13px;border-radius:3px}}footer{{color:#526070;overflow-wrap:anywhere;font-size:12px}}</style><main><h1>Visuelle Kandidatenprüfung</h1><p>V9.7.1 · Originalgeometrien, EPSG:2056 · 8 Rundumansichten, oben/unten und zwei Röntgen- und zwei vergrösserte Detailansichten je Gebäude. Markierungen zeigen die bereits numerisch ermittelten Fehler; Röntgenansichten legen markierte Flächen und Kanten absichtlich frei; Detailbilder nutzen einen anderen Massstab. Keine Innenkamera, keine Reparaturfreigabe.</p><div class="legend"><span><i style="background:#a7b5c0"></i>Original</span><span><i style="background:#e69a2b"></i>Duplikate</span><span><i style="background:#974dc1"></i>Kantenfehler</span><span><i style="background:#dc363f"></i>Überschneidung / Kontakt</span></div><nav>{nav}</nav>{"".join(sections)}<footer>Quelldaten SHA-256: {m.EXPECTED_ZIP}<br>Diagnose SHA-256: {DIAG_SHA} · Originale unverändert.</footer></main></html>"""
    args.html.write_text(page)
    assert sha(args.source.read_bytes())==m.EXPECTED_ZIP
    print('Rendered',output['opaque_views'],'opaque +',output['xray_views'],'x-ray +',output['detail_xray_views'],'detail; selftests',tests)
    for x in summary:print(x['fid'],len(x['flagged_faces']),len(x['visible_in_opaque_views']),x['not_visible_in_opaque_views'])

if __name__=='__main__':main()
