"""V9.16.2 dedicated POV gestures on verified V9.16.1."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'near-camera.mjs':'7f189d65460eed157d9a1036ac6ea17392f915979840795165803e9d84dc3c81','index.html':'848f2237c6dc89854e74f795f347a2a407bfdec0988d4214624bc7b9f6bccbef','map-touch.mjs':'c670da197df2d04317d6c08703e5d871e72e441ffb248d7ac0d77317d1bda0fc','v8-streaming.mjs':'88b05ce54a0becdcf5af75fe6413c1b36ca8777bc2f47fdb3b956cfb0364d643','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'321eafda59e23750b5d3a717aad76d2237714e97fa44c8ddabde86154f0f48cd'})
assert inventory()==base

for name,digest in {'near-camera.mjs':'d1f4cec28691143b0798570332891591e101b5ae222a7dd33edebd8c817402e8','map-touch.mjs':'43a5af582df5c6572628a8075d3ad73cd1ab8b97113c4c42aa1d22d0c00ce32b'}.items():
    b=Path(__file__).with_name('v9162-'+name).read_bytes();assert sha(b)==digest;(root/name).write_bytes(b)
p=root/'index.html';s=p.read_text();assert s.count('V9.16.1')==3;p.write_text(s.replace('V9.16.1','V9.16.2'))
actual=inventory();assert set(actual)==set(base) and {k for k in base if base[k]!=actual[k]}=={'index.html','near-camera.mjs','map-touch.mjs'}
assert actual['index.html']=='2989e7e51ee3de47b2e929bbdb221e886963898d4d8456be68a7d442c1446f66'
print('PASS: 117 runtime files unchanged; POV controller and version labels only')
