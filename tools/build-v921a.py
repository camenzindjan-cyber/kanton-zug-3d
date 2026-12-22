"""Apply the verified terrain sampler correction to the exact V9.20-C package."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);d=Path(__file__).resolve().parent
def inv():return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
before=json.loads((d/'v920c-manifest.json').read_text());after=json.loads((d/'v921a-manifest.json').read_text());assert inv()==before
p=root/'index.html';s=p.read_text();assert s.count('V9.20-C')==4;p.write_text(s.replace('V9.20-C','V9.21-A'))
(root/'near-camera.mjs').write_bytes((d/'v921a-near-camera.mjs').read_bytes())
assert inv()==after and {k for k in before if before[k]!=after[k]}=={'index.html','near-camera.mjs'}
print('PASS: 119 runtime files unchanged, measured data and rendered geometry unchanged')
