"""Deterministic itch test ZIP, no release claim."""
import hashlib,json,sys,zipfile
from pathlib import Path
root,out=map(Path,sys.argv[1:3]);d=Path(__file__).resolve().parent
expected=json.loads((d/'v919fix1-manifest.json').read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
actual={p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert actual==expected
changelog=b"""ZUG3D V9.19-B.1 | 2026-12-22 | Diagnostic test, NOT release.
Continuous camera sphere against measured triangles; near/orbit arc tests; safe partial drag, pinch, tilt and rotation; ground contact and closed horizontal section evidence. Open/ambiguous sections remain surface-only; no invented closures. Ground eye 1.70m, touch gain unchanged, terrain grade limit preserved. Terrain and repair profile changes rejected if pose unsafe. Source geometry unchanged, five repaired meshes remain optional. No physical device approval yet. Orbit-to-near staged pan is validated before mode switch; ground eye margin and final camera guard; diagnostic FID button; identical-position early exit. Rollback V9.19-B.
"""
def put(z,n,b):
    i=zipfile.ZipInfo(n,(2026,12,22,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16;z.writestr(i,b,compresslevel=6)
with zipfile.ZipFile(out,'x') as z:
    for n in sorted(actual):put(z,n,(root/n).read_bytes())
    put(z,'CHANGELOG-V9.19-B.1.txt',changelog)
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None and len(z.namelist())==122==len(set(z.namelist()))
    assert set(z.namelist())==set(actual)|{'CHANGELOG-V9.19-B.1.txt'} and 'index.html' in z.namelist()
    assert all(sha(z.read(n))==h for n,h in actual.items())
print('PASS: root index.html, CRC, all runtime hashes:',sha(out.read_bytes()))
