"""V9.13 near terrain culling; V9.12 camera control and all measurement data unchanged."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'index.html':'7586898d2fd1c4f95b572c6be261e2f7c923ee7dd6b977a5f7a1d58ba1246620','map-touch.mjs':'ce43b29a689f43f7529ed26787e379ab1419addef29ce764a297d0e107ec6283','v8-streaming.mjs':'eb4d556b73b501ea0600c5ed92c231ea245d5c48683e82e5a600716b4ab1336a','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'321eafda59e23750b5d3a717aad76d2237714e97fa44c8ddabde86154f0f48cd'})
assert inventory()==base
p=root/'v8-streaming.mjs';p.write_bytes(p.read_bytes()+Path(__file__).with_name('v913-terrain-chunks.mjs').read_bytes())
p=root/'index.html';s=p.read_text();assert s.count('V9.12')==3;s=s.replace('V9.12','V9.13')
def replace(a,b):
 global s
 assert s.count(a)==1;s=s.replace(a,b)
replace('axis, loadOverviewCenters}', 'axis, loadOverviewCenters, terrainRenderMeshes}')
replace('const ground=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0x82966f,side:T.DoubleSide}));scene.add(ground);','const ground=new T.Group(),groundMaterial=new T.MeshStandardMaterial({color:0x82966f,side:T.DoubleSide});scene.add(ground);')
replace('const old=ground.geometry;ground.geometry=g;old.dispose();',"const meshes=t.band===1?terrainRenderMeshes(T,g,groundMaterial):[new T.Mesh(g,groundMaterial)];for(const old of [...ground.children]){ground.remove(old);old.geometry.dispose();}for(const mesh of meshes)ground.add(mesh);if(t.band===1)g.dispose();status.dataset.terrainChunks=String(meshes.length);")
p.write_text(s)
actual=inventory();assert set(actual)==set(base) and {k for k in base if base[k]!=actual[k]}=={'index.html','v8-streaming.mjs'}
assert actual['index.html']=='470f74dbd898d51a861f3bc73b4bb590156a44fcb52e524d458a0712888af717'
assert actual['v8-streaming.mjs']=='88b05ce54a0becdcf5af75fe6413c1b36ca8777bc2f47fdb3b956cfb0364d643'
print('PASS: 117 runtime files unchanged; near terrain batching only')
