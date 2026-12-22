"""V9.16 consistent map gestures on verified V9.15."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'near-camera.mjs':'d4dcc90a7c0b84c4283c1d0647699a345200fe0c77ea2c3e0049e0dc71e1540c','index.html':'8cdf81ab6a12f72d408ab6dd20d8880e3e00c063fe8ca9e09b8f18bcb039425b','map-touch.mjs':'d0a271462677cd592d352a1bff182a394b7e2ebace8d9d52d59837cde6831026','v8-streaming.mjs':'88b05ce54a0becdcf5af75fe6413c1b36ca8777bc2f47fdb3b956cfb0364d643','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'321eafda59e23750b5d3a717aad76d2237714e97fa44c8ddabde86154f0f48cd'})
assert inventory()==base

for name,digest in {'near-camera.mjs':'67e7ba172ffa4b6174557a69d3528cb1a8711590743ee609439aa4bd7abbea09','map-touch.mjs':'bda78e8138ee6a2466205c414e568e6a46873bd87094568971f2d1916675df02'}.items():
    b=Path(__file__).with_name('v916-'+name).read_bytes();assert sha(b)==digest;(root/name).write_bytes(b)
p=root/'index.html';s=p.read_text();assert s.count('V9.15')==3;p.write_text(s.replace('V9.15','V9.16'))
actual=inventory();assert set(actual)==set(base) and {k for k in base if base[k]!=actual[k]}=={'index.html','near-camera.mjs','map-touch.mjs'}
assert actual['index.html']=='9a12b9f3c56d7797ba48fe3c28c8ffb2538a323c433f9376b33bd87b8cac6675'
print('PASS: 117 runtime files unchanged; camera gesture modules and version labels only')
