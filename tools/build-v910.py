"""Hash-verified V9.9 -> V9.10 native center fans; only two runtime files and one derived data file."""
import hashlib,json,struct,sys
from pathlib import Path
root=Path(sys.argv[1])
repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
planpath=Path(sys.argv[3]) if len(sys.argv)>3 else repo/'docs/v99-lod-center-plan.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'index.html':'ac4d7769f7f6aebe4133a6f2a8348b6fe33bb728a07e2ac343350ceb84027bfc','v9-building-overlay.mjs':'50e67469f483a5b1fa3a77e1bc7c7922b494f03893be02d0942fcfe260d21b38'})
assert inventory()==base
plan=json.loads(planpath.read_text());ids=plan['cell_ids'];assert len(ids)==2500 and ids==sorted(set(ids)) and 0<=ids[0]<=ids[-1]<62500
axis=list(range(0,2500,10))+[2499];tiles={};buf=bytearray()
for cid in ids:
    row,col=divmod(cid,250);x=(axis[col]+axis[col+1])//2;y=(axis[row]+axis[row+1])//2
    tile=y//250*10+x//250
    if tile not in tiles:tiles[tile]=(root/f'terrain/{tile}.bin').read_bytes()
    height=struct.unpack_from('<f',tiles[tile],4*((y%250)*250+x%250))[0]
    buf+=struct.pack('<If',cid,height)
assert len(buf)==20000 and sha(buf)==plan['binary_sha256']=='cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415'
(root/'terrain/overview-centers.bin').write_bytes(buf)
p=root/'v8-streaming.mjs';s=p.read_text()
def replace(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
replace('export class TerrainStore {','''// Derived native samples, not an additional measurement source. Fail closed to the old mesh on bad data.
export async function loadOverviewCenters(url,{fetchImpl=fetch,timeoutMs=2500}={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const r=await fetchImpl(url,{signal:controller.signal});if(!r.ok)throw Error('Overview HTTP '+r.status);
    const bytes=await r.arrayBuffer();if(bytes.byteLength!==20000)throw Error('Overview length');
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    if(digest!=='cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415')throw Error('Overview checksum');
    const d=new DataView(bytes),centers=new Map();let prior=-1;
    for(let i=0;i<20000;i+=8){const id=d.getUint32(i,true),height=d.getFloat32(i+4,true);if(id<=prior||id>=62500||!Number.isFinite(height))throw Error('Overview record');centers.set(id,height);prior=id;}
    return {centers,error:null};
  }catch(e){return {centers:new Map(),error:String(e)};}finally{clearTimeout(timer);}
}
export class TerrainStore {''')
replace('constructor(coarse,load,cacheLimit=36) {','constructor(coarse,load,cacheLimit=36,overviewCenters=new Map()) {')
replace('this.coarse=coarse;this.load=load;','this.coarse=coarse;this.overviewCenters=overviewCenters;this.load=load;')
replace('    const positions=new Float32Array(nx*ny*3),indices=new Uint32Array((nx-1)*(ny-1)*6);','''    // Only original unsplit 20m cells can receive a center; no new boundary vertices.
    const fans=new Map();
    if(this.overviewCenters.size)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
      const cx0=coarseIndex(xs[x]),cy0=coarseIndex(ys[y]);
      if(cx0<0||cy0<0||coarseIndex(xs[x+1])!==cx0+1||coarseIndex(ys[y+1])!==cy0+1)continue;
      const id=cy0*250+cx0;if(this.overviewCenters.has(id))fans.set(y*(nx-1)+x,this.overviewCenters.get(id));
    }
    const positions=new Float32Array((nx*ny+fans.size)*3),indices=new Uint32Array((nx-1)*(ny-1)*6+fans.size*6);''')
replace('    for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const a=y*nx+x;indices[k++]=a;indices[k++]=a+nx;indices[k++]=a+1;indices[k++]=a+1;indices[k++]=a+nx;indices[k++]=a+nx+1;}\n    return {positions,indices,xs,ys,tiles:needed.size};','''    for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
      const a=y*nx+x,bl=a+nx,tr=a+1,br=a+nx+1,id=y*(nx-1)+x;
      if(fans.has(id)){
        const mid=p/3,mx=Math.floor((xs[x]+xs[x+1])/2),my=Math.floor((ys[y]+ys[y+1])/2);
        positions[p++]=2681001+2*mx-origin[0];positions[p++]=fans.get(id)-origin[2];positions[p++]=-(1227999-2*my-origin[1]);
        for(const v of [a,bl,mid,bl,br,mid,br,tr,mid,tr,a,mid])indices[k++]=v;
      }else for(const v of [a,bl,tr,tr,bl,br])indices[k++]=v;
    }
    if(p!==positions.length||k!==indices.length)throw Error('Terrain mesh size mismatch');
    return {positions,indices,xs,ys,tiles:needed.size,fans:fans.size};''')
p.write_text(s)
p=root/'index.html';s=p.read_text()
assert s.count('V9.9')==3;s=s.replace('V9.9','V9.10')
replace('loadTerrainBlock, axis}', 'loadTerrainBlock, axis, loadOverviewCenters}')
replace("const store=new TerrainStore(await fetchGrid('coarse.bin'),id=>fetchGrid(id+'.bin'));",'''const [coarseGrid,overview]=await Promise.all([fetchGrid('coarse.bin'),loadOverviewCenters('./terrain/overview-centers.bin')]);status.dataset.overviewProfile=overview.error?'fallback':'native-centers';document.getElementById('overview-info').textContent=overview.error?'Geländeprofil: Standard (Optimierung nicht verfügbar)':'Geländeprofil: native Zusatzpunkte';const store=new TerrainStore(coarseGrid,id=>fetchGrid(id+'.bin'),36,overview.centers);''')
replace('Originalraster 2 m<br>', 'Originalraster 2 m<br><span id="overview-info"></span><br>')
replace('status.dataset.triangles=String(m.indices.length/3);','status.dataset.triangles=String(m.indices.length/3);status.dataset.overviewFans=String(m.fans);')
p.write_text(s)
after=inventory();assert set(after)-set(base)=={'terrain/overview-centers.bin'} and set(base)<=set(after)
assert {k for k in base if base[k]!=after[k]}=={'index.html','v8-streaming.mjs'}
print('V9.10: 116 unchanged files, 2 runtime edits, 1 exact native derived data file')
for k in ('index.html','v8-streaming.mjs','terrain/overview-centers.bin'):print(k,after[k])
