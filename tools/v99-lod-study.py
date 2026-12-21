"""Prototype only: quantify native-sample overview axis refinements, no renderer edits."""
import argparse,gzip,hashlib,importlib.util,json,zipfile
from pathlib import Path
import numpy as np
p=Path(__file__).resolve().with_name('v99-ground-contact.py')
s=importlib.util.spec_from_file_location('contact',p);g=importlib.util.module_from_spec(s);s.loader.exec_module(g);m=g.m
def interp(x,y,grid,ax,ay):
    ix=np.clip(np.searchsorted(ax,x,side='right')-1,0,len(ax)-2)
    iy=np.clip(np.searchsorted(ay,y,side='right')-1,0,len(ay)-2)
    u=(x-ax[ix])/(ax[ix+1]-ax[ix]);v=(y-ay[iy])/(ay[iy+1]-ay[iy])
    a,b,c,d=grid[iy,ix],grid[iy,ix+1],grid[iy+1,ix],grid[iy+1,ix+1]
    return np.where(u+v<=1,a*(1-u-v)+b*u+c*v,d*(u+v-1)+b*(1-v)+c*(1-u))
def score(x,y,native,ax,ay,ref,starts,ids,baseline=None):
    h=interp(x,y,native[np.ix_(ay,ax)],ax,ay)
    e=np.abs(h-ref);per=np.maximum.reduceat(e,starts)
    row={'axis_x':len(ax),'axis_y':len(ay),'triangles':2*(len(ax)-1)*(len(ay)-1),'sample_grid_bytes':len(ax)*len(ay)*4,'mesh_position_normal_index_bytes':len(ax)*len(ay)*24+2*(len(ax)-1)*(len(ay)-1)*12,'rmse_m':float(np.sqrt(np.mean(e**2))),'mean_abs_m':float(e.mean()),'p95_m':float(np.quantile(e,.95)),'max_m':float(e.max()),'flags_above_1m':int((per>1).sum()),'top':[{ 'fid':int(ids[i]),'max_m':float(per[i])} for i in np.argsort(-per)[:10]]}
    if baseline is not None:
        row.update(buildings_improved=int((per<baseline-1e-7).sum()),buildings_worsened=int((per>baseline+1e-7).sum()),new_above_1m=int(((per>1)&(baseline<=1)).sum()))
    return row,e,per
def native_grid_check(native,ax,ay):
    # Full 6.25M grid-node check (not continuous terrain surface). Chunked to bound memory.
    n=0;sum2=0.;mx=0.;over=0;grid=native[np.ix_(ay,ax)]
    for i in range(0,2500,100):
        yy,xx=np.mgrid[i:min(i+100,2500),0:2500]
        d=np.abs(interp(xx.ravel(),yy.ravel(),grid,ax,ay)-native[i:i+100].ravel())
        n+=len(d);sum2+=float(np.sum(d*d));mx=max(mx,float(d.max()));over+=int((d>1).sum())
    assert n==6250000
    return {'samples':n,'rmse_m':float(np.sqrt(sum2/n)),'max_m':mx,'above_1m':over}
def add_axes(base,scores,k):
    # Deterministic per-axis ordering; no new elevations. Final short 18m cell midpoint rounded down to a native sample.
    idx=np.argsort(-scores,kind='stable')[:k]
    mid=(base[idx]+base[idx+1])//2
    return np.unique(np.r_[base,mid])
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('package',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
    assert g.sha(a.source.read_bytes())==m.EXPECTED_ZIP
    assert g.tests()==6
    native,base,coarse=g.read_terrain(a.package);native_axis=np.arange(2500)
    points=[];ids=[];lengths=[]
    with zipfile.ZipFile(a.source) as z:
      for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        _,faces=m.parse(bytes.fromhex(rec['wkb_hex']));xy,_,_,_=g.lower_envelope(faces);points.append(xy);ids.append(rec['fid']);lengths.append(len(xy))
    ids=np.array(ids);starts=np.r_[0,np.cumsum(lengths)[:-1]];xy=np.vstack(points)
    assert len(ids)==3459 and len(xy)==213103
    x=(xy[:,0]-2681001)/2;y=(1227999-xy[:,1])/2
    assert np.all((x>=0)&(x<=2499)&(y>=0)&(y<=2499))
    ref=interp(x,y,native,native_axis,native_axis)
    b,e,per=score(x,y,native,base,base,ref,starts,ids)
    assert b['flags_above_1m']==1567
    results={'baseline_20m':b}
    # Prioritize intervals with largest accumulated absolute-error excess above the diagnostic 1m threshold.
    ix=np.clip(np.searchsorted(base,x,side='right')-1,0,249);iy=np.clip(np.searchsorted(base,y,side='right')-1,0,249)
    weight=np.maximum(e-1,0)**2
    sx=np.bincount(ix,weights=weight,minlength=250);sy=np.bincount(iy,weights=weight,minlength=250)
    axes={'baseline_20m':(base,base)}
    for k in [25,50,75,100]:
        ax,ay=add_axes(base,sx,k),add_axes(base,sy,k)
        name=f'priority_{k}_per_axis';axes[name]=(ax,ay)
        results[name]=score(x,y,native,ax,ay,ref,starts,ids,per)[0]
    step5=np.r_[np.arange(0,2500,5),2499];axes['uniform_10m']=(step5,step5)
    results['uniform_10m']=score(x,y,native,step5,step5,ref,starts,ids,per)[0]
    # Evaluate all prototypes on entire native grid as well, not only sampled building XY.
    for name,(ax,ay) in axes.items():
        results[name]['native_grid_check']=native_grid_check(native,ax,ay)
        results[name]['refined_x_indices']=ax.tolist()
        results[name]['refined_y_indices']=ay.tolist()
    out={'scope':'Read-only overview triangulation prototypes, exact existing 2m native sample vertices, no source change; building sample scoring is in-sample prioritization; full native grid node check independently quantifies terrain-wide error. Byte estimates for position/normal/index and grid only, not total RAM/GPU allocation or device FPS. Actual runtime/streaming not changed.','source_zip_sha256':m.EXPECTED_ZIP,'building_points':len(xy),'buildings':len(ids),'results':results}
    a.out.write_text(json.dumps(out,indent=2)+'\n')
    for name,r in results.items():
        print(name,r['triangles'],r['flags_above_1m'],round(r['rmse_m'],3),round(r['max_m'],3),r.get('new_above_1m',0),round(r['native_grid_check']['rmse_m'],3),round(r['native_grid_check']['max_m'],3))
if __name__=='__main__':main()
