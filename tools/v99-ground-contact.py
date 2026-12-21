"""Read-only sampled building lower envelope versus existing native and overview terrain.
No inferred base height, no source modifications; threshold flags are review candidates only.
"""
import argparse,gzip,hashlib,importlib.util,json,zipfile
from pathlib import Path
import numpy as np
p=Path(__file__).resolve().with_name('v8-mesh-audit.py')
s=importlib.util.spec_from_file_location('audit',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def read_terrain(root):
    manifest=json.loads((root/'terrain/manifest.json').read_text())
    assert manifest['sourceSha256']=='78580ab782a1bbcfe27eadf04633b0d5e5854e311e3468c5859cc0a1bed4b294'
    def block(name,meta):
        b=(root/'terrain'/name).read_bytes();assert len(b)==meta['bytes'] and sha(b)==meta['sha256']
        a=np.frombuffer(b,dtype='<f4');assert np.isfinite(a).all();return a
    native=np.empty((2500,2500),dtype=np.float32)
    assert set(manifest['tiles'])=={f'{i}.bin' for i in range(100)}
    for i in range(100):
        y,x=divmod(i,10);native[y*250:(y+1)*250,x*250:(x+1)*250]=block(f'{i}.bin',manifest['tiles'][f'{i}.bin']).reshape(250,250)
    axis=np.r_[np.arange(0,2500,10),2499]
    coarse=block('coarse.bin',manifest['coarse']).reshape(251,251)
    assert np.array_equal(coarse,native[np.ix_(axis,axis)])
    return native,axis,coarse
def terrain(points,grid,axis):
    x=(points[:,0]-2681001)/2;y=(1227999-points[:,1])/2
    valid=(x>=axis[0])&(x<=axis[-1])&(y>=axis[0])&(y<=axis[-1])
    out=np.full(len(points),np.nan)
    x=x[valid];y=y[valid]
    ix=np.clip(np.searchsorted(axis,x,side='right')-1,0,len(axis)-2);iy=np.clip(np.searchsorted(axis,y,side='right')-1,0,len(axis)-2)
    u=(x-axis[ix])/(axis[ix+1]-axis[ix]);v=(y-axis[iy])/(axis[iy+1]-axis[iy])
    a,b,c,d=grid[iy,ix],grid[iy,ix+1],grid[iy+1,ix],grid[iy+1,ix+1]
    out[valid]=np.where(u+v<=1,a*(1-u-v)+b*u+c*v,d*(u+v-1)+b*(1-v)+c*(1-u))
    return out
def lower_envelope(faces):
    # Candidate XY points: all source vertex projections and centroid of each nonvertical face.
    # Lowest nonvertical face hit at each point; exact source vertex elevations also considered.
    f=np.asarray(faces,dtype=np.float64)
    xy=f[:,:,:2];z=f[:,:,2]
    origin=xy[0,0];q=xy-origin
    a=q[:,0];b=q[:,1]-a;c=q[:,2]-a
    det=b[:,0]*c[:,1]-b[:,1]*c[:,0]
    mask=det!=0
    points=np.unique(np.vstack((q.reshape(-1,2),q[mask].mean(1))),axis=0)
    # Include original vertex coordinates, then lower projected triangle surface if present.
    base=np.full(len(points),np.inf);top=np.full(len(points),-np.inf)
    lookup={tuple(x):i for i,x in enumerate(points)}
    for x,h in zip(q.reshape(-1,2),z.ravel()):
        i=lookup[tuple(x)];base[i]=min(base[i],h);top[i]=max(top[i],h)
    a,b,c,det,z=a[mask],b[mask],c[mask],det[mask],z[mask]
    if len(a):
      for start in range(0,len(points),128):
        d=points[start:start+128,None,:]-a[None,:,:]
        u=(d[:,:,0]*c[None,:,1]-d[:,:,1]*c[None,:,0])/det
        v=(b[None,:,0]*d[:,:,1]-b[None,:,1]*d[:,:,0])/det
        inside=(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)
        h=z[None,:,0]+u*(z[None,:,1]-z[None,:,0])+v*(z[None,:,2]-z[None,:,0])
        low=np.min(np.where(inside,h,np.inf),axis=1)
        base[start:start+len(low)]=np.minimum(base[start:start+len(low)],low)
        high=np.max(np.where(inside,h,-np.inf),axis=1)
        top[start:start+len(high)]=np.maximum(top[start:start+len(high)],high)
    assert np.isfinite(base).all() and np.isfinite(top).all() and np.all(base<=top)
    return points+origin,base,top,int(mask.sum())
def summarize(d):
    return {'min_m':float(np.min(d)),'max_m':float(np.max(d)),'median_m':float(np.median(d)),'p05_m':float(np.quantile(d,.05)),'p95_m':float(np.quantile(d,.95)),'fraction_above_1m':float(np.mean(d>1)),'fraction_below_minus_1m':float(np.mean(d< -1))}
def tests():
    grid=np.array([[0,2],[4,10]],dtype=float);axis=np.array([0,1])
    xy=np.array([[2681001,1227999],[2681002,1227998],[2681002.5,1227997.5],[2681003,1227997],[2681004,1227997]])
    a=terrain(xy,grid,axis);assert np.allclose(a[:4],[0,3,6.5,10]) and np.isnan(a[4]),a
    t=[((0.,0.,3.),(4.,0.,3.),(0.,4.,3.)),((0.,0.,9.),(4.,0.,9.),(0.,4.,9.))]
    _,z,top,n=lower_envelope(t);assert n==2 and np.all(z==3) and np.all(top==9)
    return 6
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('package',type=Path);p.add_argument('out',type=Path);a=p.parse_args()
    assert sha(a.source.read_bytes())==m.EXPECTED_ZIP
    t=tests();native,ax,coarse=read_terrain(a.package);nax=np.arange(2500)
    rows=[];triangles=0
    with zipfile.ZipFile(a.source) as z:
      meta=json.loads(z.read('report.json'));assert meta['source_sha256']==m.EXPECTED_SOURCE and meta['layer']=='Building_solid' and meta['crs']=='EPSG:2056'
      for rec in map(json.loads,gzip.GzipFile(fileobj=z.open('buildings.jsonl.gz'))):
        fid=rec['fid'];_,faces=m.parse(bytes.fromhex(rec['wkb_hex']));triangles+=len(faces)
        xy,lower,upper,nonvertical=lower_envelope(faces)
        h=terrain(xy,native,nax);h20=terrain(xy,coarse,ax)
        valid=np.isfinite(h)&np.isfinite(h20);r={'fid':fid,'samples':len(xy),'valid_samples':int(valid.sum()),'projected_faces':nonvertical}
        if valid.any():
            d=lower[valid]-h[valid];d20=lower[valid]-h20[valid]
            r.update(native=summarize(d),overview=summarize(d20),lod_abs_max_m=float(np.max(np.abs(h[valid]-h20[valid]))))
            # Not a construction tolerance: transparent screening thresholds selected for triage only.
            upper_gap=upper[valid]-h[valid];r['upper_native']=summarize(upper_gap)
            r['fraction_terrain_between_sampled_extrema']=float(np.mean((d<=0)&(upper_gap>=0)))
            r['fraction_terrain_above_sampled_top_1m']=float(np.mean(upper_gap< -1))
            r['flags']=[]
            if np.max(upper_gap)< -1:r['flags'].append('all_sampled_upper_envelope_below_minus_1m')
            if nonvertical==0:r['flags'].append('no_nonvertical_face')
            if np.min(d)>1:r['flags'].append('all_sampled_lower_envelope_above_1m')
            if np.max(d)< -1:r['flags'].append('all_sampled_lower_envelope_below_minus_1m')
            if np.max(d)>1 and np.min(d)< -1:r['flags'].append('mixed_above_below_1m')
            if r['lod_abs_max_m']>1:r['flags'].append('overview_terrain_delta_above_1m')
            if not valid.all():r['flags'].append('partial_terrain_coverage')
        else:r['flags']=['outside_terrain']
        rows.append(r)
    assert len(rows)==3459 and triangles==271570
    from collections import Counter
    counts=dict(Counter(flag for r in rows for flag in r['flags']))
    out={'scope':'Read-only sampling of existing WKB lower and upper envelopes at vertex projections and nonvertical face centroids vs 2m native triangular terrain and 20m overview; not a continuous intersection or semantic foundation test. Positive indicates sampled surface above terrain; negative below. 1m threshold is diagnostic only. Overhangs, basements, raster approximation and existing source alignment may affect results. No adjustments applied.','source_zip_sha256':m.EXPECTED_ZIP,'terrain_source_sha256':'78580ab782a1bbcfe27eadf04633b0d5e5854e311e3468c5859cc0a1bed4b294','selftests':t,'buildings':len(rows),'faces':triangles,'samples':sum(r['samples'] for r in rows),'valid_samples':sum(r['valid_samples'] for r in rows),'flags':counts,'features':rows}
    a.out.write_text(json.dumps(out,indent=2)+'\n')
    print(json.dumps({k:v for k,v in out.items() if k not in ('features','scope')},indent=2))
if __name__=='__main__':main()
