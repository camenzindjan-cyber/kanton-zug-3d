"""Test-only default exact variants, originals remain reversible."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);d=Path(__file__).resolve().parent
def inv():return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
before=json.loads((d/'v919c-manifest.json').read_text());after=json.loads((d/'v920c-manifest.json').read_text());assert inv()==before
p=root/'index.html';s=p.read_text();assert s.count('V9.19-C')==4;s=s.replace('V9.19-C','V9.20-C')
needle="await updateGround();const panel=document.createElement('details');";assert s.count(needle)==1
s=s.replace(needle,"await updateGround();overlay.setExactProfile(true);if(!nearCamera.validPose())overlay.reset();invalidate();const panel=document.createElement('details');").replace("5 geprüfte Reparaturen aktivieren","5 flächengleiche Testvarianten aktivieren")
p.write_text(s);assert inv()==after and {k for k in before if before[k]!=after[k]}=={'index.html'}
print('PASS: 120 files unchanged; default exact test profile with validPose guard and reset')
