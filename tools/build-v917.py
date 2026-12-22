"""V9.17 building collision on verified V9.16.2."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'near-camera.mjs':'d1f4cec28691143b0798570332891591e101b5ae222a7dd33edebd8c817402e8','index.html':'2989e7e51ee3de47b2e929bbdb221e886963898d4d8456be68a7d442c1446f66','map-touch.mjs':'43a5af582df5c6572628a8075d3ad73cd1ab8b97113c4c42aa1d22d0c00ce32b','v8-streaming.mjs':'88b05ce54a0becdcf5af75fe6413c1b36ca8777bc2f47fdb3b956cfb0364d643','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'321eafda59e23750b5d3a717aad76d2237714e97fa44c8ddabde86154f0f48cd'})
assert inventory()==base

for name,digest in {'near-camera.mjs': '3593fdface9b99c75287e54efc2f21e15d8e08a5c84c1f286e1b5cbf525a7abc', 'v9-building-overlay.mjs': 'd669db0ed518b0e6d8a06214796988293327dd2907c90f9cbbe88ee302c77ab2', 'building-collision.mjs': 'f6758760f14f6c132cc7bff2a1984613004095d01a1ebce72c1c7015ff651db6'}.items():
    b=Path(__file__).with_name('v917-'+name).read_bytes();assert sha(b)==digest;(root/name).write_bytes(b)
p=root/'index.html';s=p.read_text();assert s.count('V9.16.2')==3;p.write_text(s.replace('V9.16.2','V9.17').replace('height:(x,z)=>surfaceHeight(x,z),onState:', 'height:(x,z)=>surfaceHeight(x,z),collision:overlay.collision,onState:').replace('if(status.dataset.cameraMode!==mode)status.dataset.cameraMode=mode;', "if(status.dataset.cameraMode!==mode)status.dataset.cameraMode=mode;if(mode==='ground'&&overlay.collision){const c=overlay.collision.stats();status.dataset.collisionBuildings=String(c.indexed);status.dataset.collisionBlocks=String(c.blocks);}"))
actual=inventory();assert set(actual)==set(base)|{'building-collision.mjs'} and {k for k in base if base[k]!=actual[k]}=={'index.html','near-camera.mjs','v9-building-overlay.mjs'}
assert actual['index.html']=='c377db3187abb2636ebf3c4acdd0dbb39ccc8839d28f496e9776ffd250dc0c23'
print('PASS: 117 runtime files unchanged; collision module added, integration and version labels only')
