"""Prepare isolated diagnostic runtime from pinned, hash-checked earlier vendor assets."""
import hashlib,io,json,shutil,sys,zipfile
from pathlib import Path
base,terrain,buildings,out=map(Path,sys.argv[1:5])
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(base.read_bytes())=='8731f3cc718712f2332c1fbb1e27d82893cda46235a2f2a557229f4bd9f17d5e'
out.mkdir(parents=True,exist_ok=False)
expected={'vendor/three/LICENSE':'852e0e8699169bf9f6fdc6bda3e682d078dcbc738b5d33e74df594721bff271d','vendor/three/build/three.module.js':'76dea8151bc9352aef3528b4262e249b2604f62543828328db978d060d61a495','vendor/three/examples/jsm/controls/OrbitControls.js':'7aa4372a5ec60b49988edde81014c7361740a57962d032003ca33301c1f4edd5'}
with zipfile.ZipFile(base) as z,zipfile.ZipFile(io.BytesIO(z.read('zug3d-v9-itch-test.zip'))) as inner:
 for name,h in expected.items():
  b=inner.read(name);assert sha(b)==h,name;p=out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
rt=out/'runtime';rt.mkdir()
for name in ['v925e-data.mjs','v925f-terrain.mjs','v925g-stream.mjs','v925ig-app.mjs','v925ig-visual.mjs','v925i-buildings.mjs','v925i-building-collision.mjs','v925h-renderer.mjs','v925h-near-camera.mjs','v925h-map-touch.mjs']:
 shutil.copyfile(Path('runtime')/name,rt/name)
assert sha((rt/'v925h-near-camera.mjs').read_bytes())=='09c007ed51a0cccc12d6def9be3339a951714fa37249a76d328b095dfb9c5e7e'
assert sha((rt/'v925h-map-touch.mjs').read_bytes())=='43a5af582df5c6572628a8075d3ad73cd1ab8b97113c4c42aa1d22d0c00ce32b'
assert sha((rt/'v925i-building-collision.mjs').read_bytes())=='944aca4e37f0b8a84b798173ad6ef438e7cd729677931ebf495199b90993e2dc'
shutil.copyfile('runtime/v925ig-index.html',out/'index.html')
shutil.copytree(terrain,out/'data/terrain')
shutil.copytree(buildings,out/'data/buildings')
print('PASS: root index.html and exact V9.21-C vendor/camera/touch hashes. Diagnostic terrain and bounded building stream.')
