"""V9.10.2: sharp iOS canvas at all times, preserve deferred terrain work."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'index.html':'68ed6758ecce493df3ab483fd396cece69168b9293219addd94fd07ea7558ecb','map-touch.mjs':'0250ad10fda15ecbff04b4ac74823100b180ef08ce7616ce61f60e60f3228b67','v9-building-overlay.mjs':'50e67469f483a5b1fa3a77e1bc7c7922b494f03893be02d0942fcfe260d21b38','v8-streaming.mjs':'eb4d556b73b501ea0600c5ed92c231ea245d5c48683e82e5a600716b4ab1336a','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415'})
assert inventory()==base
p=root/'index.html';s=p.read_text()
def replace(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
assert s.count('V9.10.1')==3;s=s.replace('V9.10.1','V9.10.2')
replace("const mobile=android||/iPhone|iPad|iPod/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;","const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);const mobile=android||ios||matchMedia('(pointer:coarse)').matches;")
replace("android?(lowMemory?1:1.25):1.5","android?(lowMemory?1:1.25):ios?2:1.5")
replace("function qualityRatio(){return moving&&mobile?Math.min(pixelRatio(),0.9):pixelRatio();}","// iOS retains the sharp canvas during motion; Android keeps the previously tested adaptive profile.\nfunction qualityRatio(){return moving&&mobile&&!ios?Math.min(pixelRatio(),0.9):pixelRatio();}")
replace('<span id="overview-info"></span><br>','<span id="overview-info"></span><br><span id="resolution-info"></span><br>')
replace("status.dataset.renderPixelRatio=String(renderer.getPixelRatio());}\n","status.dataset.renderPixelRatio=String(renderer.getPixelRatio());const info=document.getElementById('resolution-info');const resolution='Renderauflösung: '+renderer.getPixelRatio().toFixed(2)+'×';if(info.textContent!==resolution)info.textContent=resolution;}\n")
p.write_text(s)
after=inventory();assert set(after)==set(base) and [k for k in base if base[k]!=after[k]]==['index.html']
print('V9.10.2: 118 files unchanged, only index.html changed',after['index.html'])
