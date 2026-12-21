"""V9.12: update only the touch adapter and version labels on the verified V9.11 runtime."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'index.html':'5e76241afb1e480bae5073a092dcb9af9e51343636865b1c3ca495ef11550580','map-touch.mjs':'0250ad10fda15ecbff04b4ac74823100b180ef08ce7616ce61f60e60f3228b67','v8-streaming.mjs':'eb4d556b73b501ea0600c5ed92c231ea245d5c48683e82e5a600716b4ab1336a','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'321eafda59e23750b5d3a717aad76d2237714e97fa44c8ddabde86154f0f48cd'})
assert inventory()==base
touch=Path(__file__).with_name('v912-map-touch.mjs').read_bytes()
assert sha(touch)=='ce43b29a689f43f7529ed26787e379ab1419addef29ce764a297d0e107ec6283'
(root/'map-touch.mjs').write_bytes(touch)
p=root/'index.html';s=p.read_text();assert s.count('V9.11')==3;p.write_text(s.replace('V9.11','V9.12'))
actual=inventory();assert set(actual)==set(base) and {k for k in base if base[k]!=actual[k]}=={'index.html','map-touch.mjs'}
assert actual['index.html']=='7586898d2fd1c4f95b572c6be261e2f7c923ee7dd6b977a5f7a1d58ba1246620'
print('PASS: V9.12, 117 runtime files unchanged; UI version labels and touch adapter only')
