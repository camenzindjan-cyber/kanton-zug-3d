"""V9.19-C performance-only patch from reviewed B.1."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);d=Path(__file__).resolve().parent
def inventory():return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
before=json.loads((d/'v919fix1-manifest.json').read_text())
after=json.loads((d/'v919c-manifest.json').read_text())
assert inventory()==before
(root/'building-collision.mjs').write_bytes((d/'v919c-building-collision.mjs').read_bytes())
p=root/'index.html';s=p.read_text();assert s.count('V9.19-B.1')==4;p.write_text(s.replace('V9.19-B.1','V9.19-C'))
assert inventory()==after
assert {k for k in before if before[k]!=after[k]}=={'building-collision.mjs','index.html'}
print('PASS: 119 files unchanged; collision computation and version label only')
