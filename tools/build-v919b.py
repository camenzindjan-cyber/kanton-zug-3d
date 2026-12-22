"""V9.19-B collision candidate, verified from V9.18 byte-for-byte."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);d=Path(__file__).resolve().parent
def inventory():return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
before=json.loads((d/'v919b-v918-manifest.json').read_text())
after=json.loads((d/'v919b-manifest.json').read_text())
assert inventory()==before
for name in ['near-camera.mjs','building-collision.mjs']:(root/name).write_bytes((d/('v919b-'+name)).read_bytes())
p=root/'index.html';s=p.read_text()
for a,b in json.loads((d/'v919b-index-changes.json').read_text()):
    assert s.count(a)==(3 if a=='V9.18' else 1)
    s=s.replace(a,b)
p.write_text(s)
assert inventory()==after
assert {k for k in before if before[k]!=after[k]}=={'near-camera.mjs','building-collision.mjs','index.html'}
print('PASS: collision-only 3 changed runtime files, 118 original files unchanged')
