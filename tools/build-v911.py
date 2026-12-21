"""V9.11: conservative spatial building batches. Exact original buffers and profiles retained."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1]);repo=Path(__file__).resolve().parents[1]
manifest=Path(sys.argv[2]) if len(sys.argv)>2 else repo/'docs/v9.8-diagnosis-files.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory():return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
base=json.loads(manifest.read_text());base.update({'index.html':'b17c1e791ecdbf170505aba862c2903cbd9dd64f7ed7434f677f9c285dc11600','map-touch.mjs':'0250ad10fda15ecbff04b4ac74823100b180ef08ce7616ce61f60e60f3228b67','v9-building-overlay.mjs':'50e67469f483a5b1fa3a77e1bc7c7922b494f03893be02d0942fcfe260d21b38','v8-streaming.mjs':'eb4d556b73b501ea0600c5ed92c231ea245d5c48683e82e5a600716b4ab1336a','terrain/overview-centers.bin':'cc1246616fb4d0f0ce2e14fbbdf0f902ec0b38d2c0918671feb71e9311d6d415'})
assert inventory()==base
p=root/'v9-building-overlay.mjs';s=p.read_text()
def replace(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
replace('g.computeVertexNormals();return g;', 'g.computeVertexNormals();g.computeBoundingSphere();return g;')
start=s.index('  // Batch unaffected buildings');end=s.index('  return {group,ids:',start)
s=s[:start]+'''  // Group complete buildings by bounding-box center, never clip or change a vertex.
  // One bounded mesh per occupied 750m cell; Three.js conservative sphere-frustum culling.
  const chunks=new Map(),chunkSize=750;
  let cursor=0,restScalars=0;
  for(const [id,r] of Object.entries(index.buildings).sort((a,b)=>a[1].byteOffset-b[1].byteOffset)){
    if(r.byteOffset!==cursor||r.byteLength!==r.triangleCount*36)throw Error('Invalid FID range');
    cursor+=r.byteLength;
    const p=new Float32Array(bytes,r.byteOffset,r.byteLength/4);
    if(candidates.has(id)){const g=geometry(p.slice());originals.set(id,g);const m=new T.Mesh(g,material);meshes.set(id,m);group.add(m);}
    else{
      let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
      for(let i=0;i<p.length;i+=3){minX=Math.min(minX,p[i]);maxX=Math.max(maxX,p[i]);minZ=Math.min(minZ,p[i+2]);maxZ=Math.max(maxZ,p[i+2]);}
      const k=Math.floor((minX+maxX)/2/chunkSize)+':'+Math.floor((minZ+maxZ)/2/chunkSize);
      if(!chunks.has(k))chunks.set(k,{parts:[],length:0});
      const c=chunks.get(k);c.parts.push(p);c.length+=p.length;restScalars+=p.length;
    }
  }
  if(cursor!==bytes.byteLength||restScalars+ [...originals.values()].reduce((s,g)=>s+g.attributes.position.array.length,0)!==bytes.byteLength/4||Object.keys(index.buildings).length!==3459)throw Error('Incomplete index');
  for(const [key,c] of chunks){
    const p=new Float32Array(c.length);let offset=0;for(const part of c.parts){p.set(part,offset);offset+=part.length;}
    if(offset!==p.length)throw Error('Chunk size mismatch');
    const mesh=new T.Mesh(geometry(p),material);mesh.name='building-chunk:'+key;group.add(mesh);
  }
'''+s[end:]
replace('return {group,ids:', 'return {group,chunkCount:chunks.size,ids:')
p.write_text(s)
p=root/'index.html';s=p.read_text()
assert s.count('V9.10.2')==3;s=s.replace('V9.10.2','V9.11')
replace("const status=document.getElementById('status');let failures=0;","const status=document.getElementById('status');status.dataset.buildingChunks=String(overlay.chunkCount);let failures=0;")
replace('renderer.render(scene,camera);if(lastFrame','renderer.render(scene,camera);status.dataset.submittedTriangles=String(renderer.info.render.triangles);status.dataset.drawCalls=String(renderer.info.render.calls);if(lastFrame')
replace("}else throw e;}","}else{status.dataset.streamState='fatal';throw e;}}")
p.write_text(s)
after=inventory();assert set(after)==set(base) and {k for k in base if base[k]!=after[k]}=={'index.html','v9-building-overlay.mjs'}
print('V9.11: 117 files unchanged; index and building batching only')
for k in ('index.html','v9-building-overlay.mjs'):print(k,after[k])
