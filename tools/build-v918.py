"""V9.18 terrain movement on verified V9.17."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text())
base.update({'near-camera.mjs':'3593fdface9b99c75287e54efc2f21e15d8e08a5c84c1f286e1b5cbf525a7abc','index.html':'c377db3187abb2636ebf3c4acdd0dbb39ccc8839d28f496e9776ffd250dc0c23','map-touch.mjs':'43a5af582df5c6572628a8075d3ad73cd1ab8b97113c4c42aa1d22d0c00ce32b','v8-streaming.mjs':'88b05ce54a0becdcf5af75fe6413c1b36ca8777bc2f47fdb3b956cfb0364d643','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'d669db0ed518b0e6d8a06214796988293327dd2907c90f9cbbe88ee302c77ab2'})
base['building-collision.mjs']='f6758760f14f6c132cc7bff2a1984613004095d01a1ebce72c1c7015ff651db6'
assert inventory()==base
b=Path(__file__).with_name('v918-building-collision.mjs').read_bytes();assert sha(b)=='171d6fede604425f137f130f49762abe671b2dfbfa7fc81b8972ee3e11abad6d';(root/'building-collision.mjs').write_bytes(b)
p=root/'index.html';s=p.read_text();assert s.count('V9.17')==3;p.write_text(s.replace('V9.17','V9.18').replace('status.dataset.collisionBlocks=String(c.blocks);','status.dataset.collisionBlocks=String(c.blocks);status.dataset.terrainBlocks=String(c.terrainBlocks);'))
actual=inventory();assert set(actual)==set(base) and {k for k in base if base[k]!=actual[k]}=={'index.html','building-collision.mjs'}
assert actual['index.html']=='01553a9ea04f6fc5b44fc91bfcc9d233f188585204a773457b028d465984e659'
print('PASS: 119 runtime files unchanged; terrain movement and diagnostic label only')
