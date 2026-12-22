"""Create and verify an itch.io ZIP from the exact reviewed V9.16.2 runtime."""
import hashlib,json,sys,zipfile
from pathlib import Path
root,out=map(Path,sys.argv[1:3])
manifest=Path(sys.argv[3]) if len(sys.argv)>3 else Path(__file__).resolve().parents[1]/'docs/v9.8-diagnosis-files.json'
expected=json.loads(manifest.read_text())
expected.update({'near-camera.mjs':'d1f4cec28691143b0798570332891591e101b5ae222a7dd33edebd8c817402e8','index.html':'2989e7e51ee3de47b2e929bbdb221e886963898d4d8456be68a7d442c1446f66','map-touch.mjs':'43a5af582df5c6572628a8075d3ad73cd1ab8b97113c4c42aa1d22d0c00ce32b','v8-streaming.mjs':'88b05ce54a0becdcf5af75fe6413c1b36ca8777bc2f47fdb3b956cfb0364d643','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'321eafda59e23750b5d3a717aad76d2237714e97fa44c8ddabde86154f0f48cd'})
def sha(b):return hashlib.sha256(b).hexdigest()
actual={p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert actual==expected
changelog=b"""ZUG3D V9.16.2-PROFIL | 2026-12-22
Corrected startup status initialization; fatal startup diagnostics. Test build, not a production release. Original geometry remains active on every start.
Five exact-support repair variants (FID 1135, 1179, 1519, 1830, 3135) can be activated together or separately and reset.
Six FIDs (129, 1727, 1871, 2741, 3124, 3313) cannot be activated in this profile.
Original measurement files unchanged. 2500 native center points refine unsplit overview cells; fine-grid cells unchanged. Missing or corrupt center data falls back to old terrain. Physical Android test deferred.
iOS uses up to 2x device-pixel rendering without resolution reduction while moving. Android retains its adaptive rendering. Deferred terrain builds remain enabled.
24 spatial building batches with conservative frustum culling; all original coordinates and building normals retained.
Two-contact gesture classification and mode lock: parallel vertical movement changes tilt without translating the target or changing orbit radius. Single-finger pan, pinch, horizontal pan and rotation retained.
Near terrain render-only 250m chunks, shared original vertices and globally calculated normals. All triangles remain intact.
Terrain-aware near orbit and ground camera at 1.70m above rendered terrain, bounded ground navigation, outward pinch restores diorama. Building collision not yet supported.
Unified drag direction across orbit, near and ground: down advances, up retreats; near drag blends bounded perspective projection to the existing 0.09m/CSS px ground gain. Ground two-contact horizontal pan is enabled; staggered pinch/twist events are combined to avoid unintended walking. Tilt and rotation unchanged.
Ground POV touch: 0.035m/CSS px translation (51% less than V9.16.1); pitch gain 0.0025 rad/px and twist gain 0.65. Separate locked pan, tilt, twist and pinch, staggered contacts coalesced, residual finger release dead zone 8px. Near gain returns to unchanged above 12m. Mouse unchanged. No geometry edits.
Rollback: ZUG3D-V9.16.1-MOBILE-ITCH.zip.
"""
def put(z,name,data):
    i=zipfile.ZipInfo(name,(2026,12,22,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16
    z.writestr(i,data,compresslevel=6)
with zipfile.ZipFile(out,'x') as z:
    for n in sorted(actual):put(z,n,(root/n).read_bytes())
    put(z,'CHANGELOG-V9.16.2-PROFIL.txt',changelog)
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None
    assert len(z.namelist())==121==len(set(z.namelist()))
    assert set(z.namelist())==set(actual)|{'CHANGELOG-V9.16.2-PROFIL.txt'} and 'index.html' in z.namelist()
    for n,h in actual.items():assert sha(z.read(n))==h,n
print('PASS: 121 root-relative files, index.html, CRC and all reviewed runtime hashes')
print(out,sha(out.read_bytes()))
