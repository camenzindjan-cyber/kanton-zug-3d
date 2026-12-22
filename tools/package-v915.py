"""Create and verify an itch.io ZIP from the exact reviewed V9.15 runtime."""
import hashlib,json,sys,zipfile
from pathlib import Path
root,out=map(Path,sys.argv[1:3])
manifest=Path(sys.argv[3]) if len(sys.argv)>3 else Path(__file__).resolve().parents[1]/'docs/v9.8-diagnosis-files.json'
expected=json.loads(manifest.read_text())
expected.update({'near-camera.mjs':'d4dcc90a7c0b84c4283c1d0647699a345200fe0c77ea2c3e0049e0dc71e1540c','index.html':'8cdf81ab6a12f72d408ab6dd20d8880e3e00c063fe8ca9e09b8f18bcb039425b','map-touch.mjs':'d0a271462677cd592d352a1bff182a394b7e2ebace8d9d52d59837cde6831026','v8-streaming.mjs':'88b05ce54a0becdcf5af75fe6413c1b36ca8777bc2f47fdb3b956cfb0364d643','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'321eafda59e23750b5d3a717aad76d2237714e97fa44c8ddabde86154f0f48cd'})
def sha(b):return hashlib.sha256(b).hexdigest()
actual={p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert actual==expected
changelog=b"""ZUG3D V9.15-PROFIL | 2026-12-22
Corrected startup status initialization; fatal startup diagnostics. Test build, not a production release. Original geometry remains active on every start.
Five exact-support repair variants (FID 1135, 1179, 1519, 1830, 3135) can be activated together or separately and reset.
Six FIDs (129, 1727, 1871, 2741, 3124, 3313) cannot be activated in this profile.
Original measurement files unchanged. 2500 native center points refine unsplit overview cells; fine-grid cells unchanged. Missing or corrupt center data falls back to old terrain. Physical Android test deferred.
iOS uses up to 2x device-pixel rendering without resolution reduction while moving. Android retains its adaptive rendering. Deferred terrain builds remain enabled.
24 spatial building batches with conservative frustum culling; all original coordinates and building normals retained.
Two-contact gesture classification and mode lock: parallel vertical movement changes tilt without translating the target or changing orbit radius. Single-finger pan, pinch, horizontal pan and rotation retained.
Near terrain render-only 250m chunks, shared original vertices and globally calculated normals. All triangles remain intact.
Terrain-aware near orbit and ground camera at 1.70m above rendered terrain, bounded ground navigation, outward pinch restores diorama. Building collision not yet supported.
Ground drag down advances, up reverses, double horizontal/vertical movement gain (0.09m/CSS px); near orbit and tilt/turn unchanged.
Rollback: ZUG3D-V9.14-MOBILE-ITCH.zip.
"""
def put(z,name,data):
    i=zipfile.ZipInfo(name,(2026,12,22,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16
    z.writestr(i,data,compresslevel=6)
with zipfile.ZipFile(out,'x') as z:
    for n in sorted(actual):put(z,n,(root/n).read_bytes())
    put(z,'CHANGELOG-V9.15-PROFIL.txt',changelog)
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None
    assert len(z.namelist())==121==len(set(z.namelist()))
    assert set(z.namelist())==set(actual)|{'CHANGELOG-V9.15-PROFIL.txt'} and 'index.html' in z.namelist()
    for n,h in actual.items():assert sha(z.read(n))==h,n
print('PASS: 121 root-relative files, index.html, CRC and all reviewed runtime hashes')
print(out,sha(out.read_bytes()))
