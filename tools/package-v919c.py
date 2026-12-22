"""Deterministic itch test ZIP, no release claim."""
import hashlib,json,sys,zipfile
from pathlib import Path
root,out=map(Path,sys.argv[1:3]);d=Path(__file__).resolve().parent
expected=json.loads((d/'v919c-manifest.json').read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
actual={p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert actual==expected
changelog=b"""ZUG3D V9.19-C | 2026-12-22 | Diagnostic test, NOT release.
Collision optimization: defer exact section topology until parity warrants it; stationary sphere distance fast path. No permanent geometry cache; same collision results, measured geometry, camera settings, touch and render quality. Software browser timings are not physical phone FPS. Rollback V9.19-B.1.
"""
def put(z,n,b):
    i=zipfile.ZipInfo(n,(2026,12,22,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16;z.writestr(i,b,compresslevel=6)
with zipfile.ZipFile(out,'x') as z:
    for n in sorted(actual):put(z,n,(root/n).read_bytes())
    put(z,'CHANGELOG-V9.19-C.txt',changelog)
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None and len(z.namelist())==122==len(set(z.namelist()))
    assert set(z.namelist())==set(actual)|{'CHANGELOG-V9.19-C.txt'} and 'index.html' in z.namelist()
    assert all(sha(z.read(n))==h for n,h in actual.items())
print('PASS: root index.html, CRC, all runtime hashes:',sha(out.read_bytes()))
