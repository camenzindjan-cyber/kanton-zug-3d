"""Native center fans: independent overview cells, unchanged border edges, no runtime change."""
import argparse,gzip,importlib.util,json,zipfile
from pathlib import Path
import numpy as np
p=Path(__file__).resolve().with_name('v99-lod-study.py');s=importlib.util.spec_from_file_location('study',p);q=importlib.util.module_from_spec(s);s.loader.exec_module(q);g=q.g;m=q.m
def coords(x,y,axis):
    ix=np.clip(np.searchsorted(axis,x,side='right')-1,0,len(axis)-2);iy=np.clip(np.searchsorted(axis,y,side='right')-1,0,len(axis)-2)
    dx=axis[ix+1]-axis[ix];dy=axis[iy+1]-axis[iy]
    u=(x-axis[ix])/dx;v=(y-axis[iy])/dy
    mx=(axis[ix]+axis[ix+1])//2;my=(axis[iy]+axis[iy+1])//2
    return ix,iy,u,v,mx,my,(mx-axis[ix])/dx,(my-axis[iy])/dy
def fan(x,y,axis,native,coarse):
    ix,iy,u,v,mx,my,cx,cy=coords(x,y,axis)
    a,b,c,d=coarse[iy,ix],coarse[iy,ix+1],coarse[iy+1,ix],coarse[iy+1,ix+1];e=native[my,mx]
    base=np.where(u+v<=1,a*(1-u-v)+b*u+c*v,d*(u+v-1)+b*(1-v)+c*(1-u))
    out=np.full(len(x),np.nan)
    # Four triangles sharing one native center; outer edge remains exactly the original linear edge.
    for w,f,h,i,j in [(v/cy,u-v/cy*cx,a,b,0),((1-u)/(1-cx),v-(1-u)/(1-cx)*cy,b,d,1),((1-v)/(1-cy),u-(1-v)/(1-cy)*cx,c,d,2),(u/cx,v-u/cx*cy,a,c,3)]:
        other=1-w-f;valid=(w>=-1e-12)&(f>=-1e-12)&(other>=-1e-12)
        value=w*e+f*i+other*h
        overlap=valid&np.isfinite(out);assert np.allclose(out[overlap],value[overlap],atol=1e-8,rtol=0)
        out[valid]=value[valid]
    assert np.isfinite(out).all()
    return base,out,iy*250+ix
def sample_points(source):
    points=[];ids=[];lengths=[]
    with zipfile.ZipFile(source) as z:
      for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        _,faces=m.parse(bytes.fromhex(rec['wkb_hex']));xy,_,_,_=g.lower_envelope(faces);points.append(xy);ids.append(rec['fid']);lengths.append(len(xy))
    xy=np.vstack(points);assert len(xy)==213103 and len(ids)==3459
    return (xy[:,0]-2681001)/2,(1227999-xy[:,1])/2,np.array(ids),np.r_[0,np.cumsum(lengths)[:-1]]
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('package',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
    assert g.sha(a.source.read_bytes())==m.EXPECTED_ZIP
    native,axis,coarse=g.read_terrain(a.package);na=np.arange(2500)
    x,y,ids,starts=sample_points(a.source)
    ref=q.interp(x,y,native,na,na)
    b,f,cells=fan(x,y,axis,native,coarse);eb,ef=abs(b-ref),abs(f-ref)
    assert np.allclose(b,q.interp(x,y,coarse,axis,axis),atol=1e-10,rtol=0)
    nb=62500;building_reg=np.zeros(nb);building_gain=np.zeros(nb)
    np.maximum.at(building_reg,cells,ef-eb)
    np.add.at(building_gain,cells,np.maximum(eb-1,0)**2-np.maximum(ef-1,0)**2)
    native_maxb=np.zeros(nb);native_maxf=np.zeros(nb);sse_gain=np.zeros(nb)
    # Each native sample is assigned one coarse cell; outer edges are unchanged under either triangulation.
    for i in range(0,2500,100):
        yy,xx=np.mgrid[i:min(i+100,2500),0:2500];b0,f0,c0=fan(xx.ravel(),yy.ravel(),axis,native,coarse)
        ref0=native[i:i+100].ravel();d0=abs(b0-ref0);d1=abs(f0-ref0)
        np.maximum.at(native_maxb,c0,d0);np.maximum.at(native_maxf,c0,d1);np.add.at(sse_gain,c0,d0*d0-d1*d1)
        edge=np.isin(xx.ravel(),axis)|np.isin(yy.ravel(),axis)
        assert np.allclose(b0[edge],f0[edge],atol=1e-10,rtol=0)
    # No worsened building sample, no worsened per-cell native max, positive native SSE gain.
    eligible=np.flatnonzero((building_reg<=1e-7)&(native_maxf<=native_maxb+1e-7)&(sse_gain>1e-8))
    order=eligible[np.lexsort((eligible,-sse_gain[eligible],-building_gain[eligible]))]
    base_per=np.maximum.reduceat(eb,starts);assert (base_per>1).sum()==1567
    results=[]
    for cap in [2500,5000,10000,15000]:
        selected=np.zeros(nb,dtype=bool);selected[order[:cap]]=True
        err=np.where(selected[cells],ef,eb);per=np.maximum.reduceat(err,starts)
        assert np.all(err<=eb+1e-7)
        result={'selected_cells':int(selected.sum()),'triangles':125000+2*int(selected.sum()),'center_vertex_count':int(selected.sum()),'extra_mesh_buffer_bytes_estimate':48*int(selected.sum()),'building_flags_above_1m':int((per>1).sum()),'new_flags_above_1m':int(((per>1)&(base_per<=1)).sum()),'building_rmse_m':float(np.sqrt(np.mean(err**2))),'building_max_m':float(err.max()),'native_grid_rmse_m':0.,'native_grid_max_m':float(np.max(np.where(selected,native_maxf,native_maxb))),'cell_ids':np.flatnonzero(selected).tolist()}
        # Derive exact full native-grid SSE from measured baseline and per-cell improvement.
        total=0.
        for i in range(0,2500,100):
            yy,xx=np.mgrid[i:min(i+100,2500),0:2500];diff=q.interp(xx.ravel(),yy.ravel(),coarse,axis,axis)-native[i:i+100].ravel();total+=float(np.sum(diff**2))
        result['native_grid_rmse_m']=float(np.sqrt((total-sse_gain[selected].sum())/6250000))
        results.append(result)
    out={'scope':'Read-only native-center fan prototype. Cell boundary unchanged, exact native vertices, no building sample error increase beyond numerical tolerance and no per-cell native maximum error increase; selection optimized on tested points; no continuous guarantee or runtime/device performance claim.', 'source_zip_sha256':m.EXPECTED_ZIP,'building_samples':len(x),'native_grid_samples':6250000,'eligible_cells':len(eligible),'baseline':{'triangles':125000,'building_flags_above_1m':1567,'building_rmse_m':float(np.sqrt(np.mean(eb**2))),'building_max_m':float(eb.max()),'native_grid_max_m':float(native_maxb.max())},'results':results}
    a.out.write_text(json.dumps(out,indent=2)+'\n')
    for r in results:print({k:v for k,v in r.items() if k!='cell_ids'})
if __name__=='__main__':main()
