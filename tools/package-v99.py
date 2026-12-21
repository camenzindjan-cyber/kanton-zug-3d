"""Create and verify an itch.io ZIP from the exact reviewed V9.9 runtime."""
import hashlib,json,sys,zipfile
from pathlib import Path
root,out=map(Path,sys.argv[1:3])
manifest=Path(sys.argv[3]) if len(sys.argv)>3 else Path(__file__).resolve().parents[1]/'docs/v9.8-diagnosis-files.json'
expected=json.loads(manifest.read_text())
expected.update({'index.html':'ac4d7769f7f6aebe4133a6f2a8348b6fe33bb728a07e2ac343350ceb84027bfc','v9-building-overlay.mjs':'50e67469f483a5b1fa3a77e1bc7c7922b494f03893be02d0942fcfe260d21b38'})
def sha(b):return hashlib.sha256(b).hexdigest()
actual={p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert actual==expected
changelog=b"""ZUG3D V9.9-PROFIL | 2026-12-21
Test build, not a production release. Original geometry remains active on every start.
Five exact-support repair variants (FID 1135, 1179, 1519, 1830, 3135) can be activated together or separately and reset.
Six FIDs (129, 1727, 1871, 2741, 3124, 3313) cannot be activated in this profile.
Original measured data and terrain are unchanged. Physical Android test deferred.
Rollback: ZUG3D-V9.8.1-DIAG-MOBILE-ITCH.zip.
"""
def put(z,name,data):
    i=zipfile.ZipInfo(name,(2026,12,21,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16
    z.writestr(i,data,compresslevel=6)
with zipfile.ZipFile(out,'x') as z:
    for n in sorted(actual):put(z,n,(root/n).read_bytes())
    put(z,'CHANGELOG-V9.9-PROFIL.txt',changelog)
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None
    assert len(z.namelist())==119==len(set(z.namelist()))
    assert set(z.namelist())==set(actual)|{'CHANGELOG-V9.9-PROFIL.txt'} and 'index.html' in z.namelist()
    for n,h in actual.items():assert sha(z.read(n))==h,n
print('PASS: 119 root-relative files, index.html, CRC and all reviewed runtime hashes')
print(out,sha(out.read_bytes()))
