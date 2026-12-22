"""V9.14 terrain-aware camera; V9.13 measured data and culling unchanged."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'index.html':'470f74dbd898d51a861f3bc73b4bb590156a44fcb52e524d458a0712888af717','map-touch.mjs':'ce43b29a689f43f7529ed26787e379ab1419addef29ce764a297d0e107ec6283','v8-streaming.mjs':'88b05ce54a0becdcf5af75fe6413c1b36ca8777bc2f47fdb3b956cfb0364d643','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415','v9-building-overlay.mjs':'321eafda59e23750b5d3a717aad76d2237714e97fa44c8ddabde86154f0f48cd'})
assert inventory()==base
for name,source,expected in [('map-touch.mjs','v914-map-touch.mjs','d0a271462677cd592d352a1bff182a394b7e2ebace8d9d52d59837cde6831026'),('near-camera.mjs','v914-near-camera.mjs','1305e4d550adf107cf46a02d7c75719e5f29b7e6fcff5a080d3f7b192491b174')]:
 b=Path(__file__).with_name(source).read_bytes();assert sha(b)==expected;(root/name).write_bytes(b)
p=root/'index.html';s=p.read_text();assert s.count('V9.13')==3;s=s.replace('V9.13','V9.14')
def replace(a,b):
 global s
 assert s.count(a)==1;s=s.replace(a,b)
replace("import {installMapTouch} from './map-touch.mjs';","import {installMapTouch} from './map-touch.mjs';\nimport {terrainHeightSampler,createNearCamera} from './near-camera.mjs';")
a='controls.enableDamping=false;controls.minDistance=10;controls.autoRotate=false;'
replace(a,a+"""let surfaceHeight=()=>null;const nearCamera=createNearCamera(T,camera,controls,renderer.domElement,{height:(x,z)=>surfaceHeight(x,z),onState:(mode,clearance)=>{if(status.dataset.cameraMode!==mode)status.dataset.cameraMode=mode;if(Number.isFinite(clearance)){const value=clearance.toFixed(3);if(status.dataset.eyeHeight!==value)status.dataset.eyeHeight=value;}else delete status.dataset.eyeHeight;const label=document.getElementById('camera-mode'),description=mode==='ground'?'Bodenansicht · 1,70 m':mode==='near'?'Nahansicht':'Diorama';if(label&&label.textContent!==description)label.textContent=description;}});status.dataset.cameraMode='orbit';""")
replace('<span id="resolution-info"></span>','<span id="resolution-info"></span><br><span id="camera-mode">Diorama</span>')
replace('status.dataset.terrainChunks=String(meshes.length);','status.dataset.terrainChunks=String(meshes.length);surfaceHeight=terrainHeightSampler(m,origin,overview.centers);nearCamera.refresh();')
replace('motion,{onStart:motionStart,onEnd:motionEnd});','motion,{onStart:motionStart,onEnd:motionEnd,near:nearCamera});')
p.write_text(s)
actual=inventory();assert set(actual)==set(base)|{'near-camera.mjs'} and {k for k in base if base[k]!=actual[k]}=={'index.html','map-touch.mjs'}
assert actual['index.html']=='b42f645281ec7dade0b60d1754913a596ed7f2a942bb61af52a64ffd05b1e5b2'
print('PASS: 117 existing runtime files unchanged; two modified, one camera module added')
