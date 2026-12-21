"""Hash-verified V9.10 -> V9.10.1 mobile interaction quality and streaming scheduling."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'index.html':'db7fc8b8b8e94d5ac0de75bd7c3e07a05f25fb29dda53ba582dbbf13c3e66705','v9-building-overlay.mjs':'50e67469f483a5b1fa3a77e1bc7c7922b494f03893be02d0942fcfe260d21b38','v8-streaming.mjs':'eb4d556b73b501ea0600c5ed92c231ea245d5c48683e82e5a600716b4ab1336a','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415'})
assert inventory()==base
p=root/'map-touch.mjs';s=p.read_text()
def replace(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
replace('canvas,invalidate){','canvas,invalidate,{onStart=()=>{},onEnd=()=>{}}={}){')
replace('points.set(e.pointerId,{x:e.clientX,y:e.clientY});prev=snapshot();start=points.size===1?','const first=points.size===0;points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(first)onStart();prev=snapshot();start=points.size===1?')
replace('points.delete(e.pointerId);prev=snapshot();start=null;','points.delete(e.pointerId);if(points.size===0)onEnd();prev=snapshot();start=null;')
p.write_text(s)
p=root/'index.html';s=p.read_text()
assert s.count('V9.10')==3;s=s.replace('V9.10','V9.10.1')
replace("const android=/Android/i.test(navigator.userAgent);","const android=/Android/i.test(navigator.userAgent);const mobile=android||/iPhone|iPad|iPod/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;")
replace("function invalidate(){if(!pending&&!failed&&!document.hidden)pending=requestAnimationFrame(frame);}","""function invalidate(){if(!pending&&!failed&&!document.hidden)pending=requestAnimationFrame(frame);}
let moving=false,held=false,settleTimer=0;
status.dataset.interaction='idle';status.dataset.renderPixelRatio=String(renderer.getPixelRatio());status.dataset.deferredFrames='0';
function setMotionState(on){moving=on;status.dataset.interaction=on?'moving':'idle';}
function settleLater(){clearTimeout(settleTimer);if(!held)settleTimer=setTimeout(()=>{setMotionState(false);invalidate();},180);}
function motion(){if(mobile){setMotionState(true);settleLater();}invalidate();}
function motionStart(){if(mobile){held=true;motion();}}
function motionEnd(){if(mobile){held=false;settleLater();}invalidate();}
function motionReset(){clearTimeout(settleTimer);held=false;setMotionState(false);}
function qualityRatio(){return moving&&mobile?Math.min(pixelRatio(),0.9):pixelRatio();}
function applyQuality(){const ratio=qualityRatio();if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);status.dataset.renderPixelRatio=String(renderer.getPixelRatio());}
""")
replace("renderer.render(scene,camera);if(lastFrame","applyQuality();renderer.render(scene,camera);if(lastFrame")
replace("const t=target();status.dataset.targetKey=t.key;if(busy||failed||t.key===blockedKey)return;","""const t=target();status.dataset.targetKey=t.key;
  if(mobile&&moving&&lastKey&&t.key!==lastKey){status.dataset.streamState='deferred';status.dataset.deferredFrames=String(Number(status.dataset.deferredFrames)+1);return;}
  if(busy||failed||t.key===blockedKey)return;""")
# Never compute normals or commit an obsolete build while gesture is active.
replace("if(failed||target().key!==t.key){status.dataset.staleBuilds=String(++stale);return;}\n    const g=", "if(failed||target().key!==t.key||(mobile&&moving&&lastKey)){status.dataset.staleBuilds=String(++stale);return;}\n    const g=")
# Avoid stale deferred state if the requested blocked tile is revisited after a gesture.
replace("if(busy||failed||t.key===blockedKey)return;","if(busy||failed)return;if(t.key===blockedKey){status.dataset.streamState='blocked';return;}")
replace("if(document.hidden){if(pending)","if(document.hidden){motionReset();if(pending)")
replace("failed=true;status.dataset.streamState='context-lost';","failed=true;motionReset();status.dataset.streamState='context-lost';")
replace("controls.addEventListener('change',invalidate);controls.addEventListener('end',invalidate);","controls.addEventListener('change',motion);controls.addEventListener('start',motionStart);controls.addEventListener('end',motionEnd);")
replace("renderer.setPixelRatio(pixelRatio());renderer.setSize(innerWidth,innerHeight);invalidate();});installMapTouch(T,camera,controls,renderer.domElement,invalidate);","renderer.setPixelRatio(qualityRatio());renderer.setSize(innerWidth,innerHeight);invalidate();});installMapTouch(T,camera,controls,renderer.domElement,motion,{onStart:motionStart,onEnd:motionEnd});")
p.write_text(s)
after=inventory();assert set(after)==set(base) and {k for k in base if base[k]!=after[k]}=={'index.html','map-touch.mjs'}
print('V9.10.1: 117 unchanged files; index and touch lifecycle only')
for k in ('index.html','map-touch.mjs'):print(k,after[k])
