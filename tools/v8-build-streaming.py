"""Build diagnostic streaming candidate without changing native sample bits."""
import base64,gzip,hashlib,json,re,sys
from pathlib import Path
source=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
s=source.read_text()
assert hashlib.sha256(source.read_bytes()).hexdigest()=='9783f7ea76d5347035ce2b418bf0f3a78779bb0d729124ae1a6699ee4215453f'
m=re.search(r"const grid=new Float32Array\(await unpack\('([A-Za-z0-9+/=]+)'\)\);",s)
assert m
raw=gzip.decompress(base64.b64decode(m[1],validate=True))
assert len(raw)==2500*2500*4
data=out/'terrain';data.mkdir(exist_ok=True)
def emit(name,b):
    packed=gzip.compress(b,mtime=0); (data/name).write_bytes(packed)
    assert gzip.decompress(packed)==b
    return {'bytes':len(b),'gzipBytes':len(packed),'sha256':hashlib.sha256(b).hexdigest()}
axis=list(range(0,2500,10))+[2499]
coarse=b''.join(raw[(y*2500+x)*4:(y*2500+x)*4+4] for y in axis for x in axis)
manifest={'sourceSha256':hashlib.sha256(raw).hexdigest(),'coarse':emit('coarse.bin.gz',coarse),'tiles':{}}
roundtrip=bytearray(len(raw))
for ty in range(10):
    for tx in range(10):
        spans=[((y*2500+tx*250)*4,(y*2500+tx*250+250)*4) for y in range(ty*250,ty*250+250)]
        b=b''.join(raw[a:z] for a,z in spans); name=f'{ty*10+tx}.bin.gz'
        manifest['tiles'][name]=emit(name,b)
        restored=gzip.decompress((data/name).read_bytes())
        for i,(a,z) in enumerate(spans):roundtrip[a:z]=restored[i*1000:(i+1)*1000]
assert roundtrip==raw
(data/'manifest.json').write_text(json.dumps(manifest,indent=2))
# Keep the original source mesh generator available for independent exact comparison.
a=s.index('function axis('); z=s.index('const unpack=',a)
(out/'reference.mjs').write_text(s[a:z]+'\nexport {terrain};\n')
(out/'native.bin').write_bytes(raw)
s=s[:m.start()]+'''const fetchGrid=async name=>{const r=await fetch('./terrain/'+name);if(!r.ok)throw Error('Terrain fetch '+r.status);return new Float32Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());};const store=new TerrainStore(await fetchGrid('coarse.bin.gz'),id=>fetchGrid(id+'.bin.gz'));'''+s[m.end():]
s=s[:a]+"import {TerrainStore} from './v8-streaming.mjs';\n"+s[z:]
old=s[s.index("let lastKey=''"):s.index("scene.add(new T.HemisphereLight")]
new="""const status=document.getElementById('status');performance.setResourceTimingBufferSize(1000);status.dataset.renderCount='0';let lastKey='',busy=false,pending=0,failed=false,stale=0;status.dataset.staleBuilds='0';
controls.enableDamping=false;controls.autoRotate=false;
function target(){const d=camera.position.distanceTo(controls.target);const x=Math.max(0,Math.min(2499,Math.round((controls.target.x+origin[0]-2681001)/2/20)*20));const y=Math.max(0,Math.min(2499,Math.round((controls.target.z-origin[1]+1227999)/2/20)*20));const band=d<500?1:d<1500?2:d<3500?5:10;return {d,x,y,band,key:[x,y,band].join(':')};}
function invalidate(){if(!pending&&!failed)pending=requestAnimationFrame(frame);}
function frame(){pending=0;renderer.render(scene,camera);status.dataset.renderCount=String(Number(status.dataset.renderCount)+1);void updateGround();}
async function updateGround(){
  const t=target();status.dataset.targetKey=t.key;if(busy||failed||t.key===lastKey)return;
  busy=true;status.dataset.loading='true';
  try{const m=await store.build(origin,t.x,t.y,t.d);
    if(target().key!==t.key){status.dataset.staleBuilds=String(++stale);return;}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(m.positions,3));g.setIndex(new T.BufferAttribute(m.indices,1));g.computeVertexNormals();const old=ground.geometry;ground.geometry=g;old.dispose();
    lastKey=t.key;status.dataset.meshKey=t.key;status.dataset.lod=String(t.band*2);status.dataset.triangles=String(m.indices.length/3);status.dataset.terrainRequests=String(store.requests);status.dataset.terrainTiles=String(m.tiles);status.dataset.cacheTiles=String(store.cache.size);status.dataset.cacheHits=String(store.hits);status.dataset.cacheBytes=String(store.cache.size*250*250*4);
    status.textContent='Diagnoseansicht – kein Release';
  }catch(e){failed=true;status.textContent=String(e);console.error(e);}
  finally{busy=false;status.dataset.loading='false';invalidate();}
}
"""
s=s.replace(old,new,1)
old=s[s.index("addEventListener('resize'"):s.index("}catch(e){document.getElementById")]
s=s.replace(old,"""controls.addEventListener('change',invalidate);controls.addEventListener('end',invalidate);addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);invalidate();});await updateGround();""",1)
old_decode="const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;"
new_decode="const decode=s=>{const n=s.length*3/4-(s.endsWith('==')?2:s.endsWith('=')?1:0);const out=new Uint8Array(n);let offset=0;for(let i=0;i<s.length;i+=65536){const chunk=atob(s.slice(i,i+65536));for(let j=0;j<chunk.length;j++)out[offset++]=chunk.charCodeAt(j);}if(offset!==n)throw Error('Base64 length mismatch');return out.buffer;};"
assert s.count(old_decode)==1
s=s.replace(old_decode,new_decode)
# Building blob and fixed render origin must be byte-identical.
assert re.findall(r"meshBuffer\(await unpack\('([^']+)'\)",s)==re.findall(r"meshBuffer\(await unpack\('([^']+)'\)",source.read_text())
assert 'const origin=[2683500.0, 1225500.0, 553.9292602539062]' in s
(out/'index.html').write_text(s)
(out/'v8-streaming.mjs').write_bytes(Path(__file__).with_name('v8-streaming.mjs').read_bytes())
print('Native roundtrip:',manifest['sourceSha256'],'coarse bytes:',manifest['coarse']['bytes'],'tiles:',len(manifest['tiles']))
