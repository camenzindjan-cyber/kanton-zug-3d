import {createBuildingCollision} from './building-collision.mjs';
// V9 diagnostic Three.js adapter. Original buffers remain immutable by convention.
export async function loadBuildingOverlay(T,base='./render/'){
  const get=async url=>{const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return r;};
  const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
  const index=await (await get(base+'render-index.json')).json();
  const bytes=await (await get(base+'positions.bin')).arrayBuffer();
  if(await hash(bytes)!==index.positionsSha256||bytes.byteLength!==271570*36)throw Error('Original buffer mismatch');
  const raw=await (await get(base+'../candidate-meshes.json')).arrayBuffer();
  if(await hash(raw)!=='0deb565cec2524b5849d43399f8f7fb5ab622ca148c303bdbd52dd47c6e4ba52')throw Error('Candidate hash mismatch');
  const rows=JSON.parse(new TextDecoder().decode(raw)).candidates;
  if(rows.length!==5||new Set(rows.map(r=>String(r.fid))).size!==5)throw Error('Candidate count');
  const group=new T.Group(), material=new T.MeshStandardMaterial({color:0xd4c7b5,side:T.DoubleSide});
  const candidates=new Map(), originals=new Map(), meshes=new Map();
  const geometry=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.computeVertexNormals();g.computeBoundingSphere();return g;};
  const [e,n,h]=index.origin;
  if(e!==2683500||n!==1225500||h!==553.9292602539062)throw Error('Origin mismatch');
  for(const r of rows){
    const id=String(r.fid);if(!Object.hasOwn(index.buildings,id))throw Error('Unknown FID');
    candidates.set(id,geometry(Float32Array.from(r.triangles.flatMap(t=>t.flatMap(([x,y,z])=>[x-e,z-h,-(y-n)])))));
  }
  // V9.9 isolated profile: only exact-support candidates are instantiated.
  // Surface-altering hypotheses are intentionally unavailable, including through the API.
  const exactIds=['1135','1179','1519','1830','3135'];
  if(candidates.size!==exactIds.length||exactIds.some(id=>!candidates.has(id)))throw Error('Unexpected exact-support profile');
  const active=new Set();
  // Group complete buildings by bounding-box center, never clip or change a vertex.
  // One bounded mesh per occupied 750m cell; Three.js conservative sphere-frustum culling.
  const chunks=new Map(),chunkSize=750,collisionEntries=[];
  let cursor=0,restScalars=0;
  for(const [id,r] of Object.entries(index.buildings).sort((a,b)=>a[1].byteOffset-b[1].byteOffset)){
    if(r.byteOffset!==cursor||r.byteLength!==r.triangleCount*36)throw Error('Invalid FID range');
    cursor+=r.byteLength;
    const p=new Float32Array(bytes,r.byteOffset,r.byteLength/4);
    collisionEntries.push({id,original:p,current:candidates.has(id)?()=>meshes.get(id).geometry.attributes.position.array:null});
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
  return {group,collision:createBuildingCollision(collisionEntries),chunkCount:chunks.size,ids:[...candidates.keys()],hypothesisIds:[],hypothesisError:null,
    getActiveIds(){return [...active].sort((a,b)=>Number(a)-Number(b));},
    setEnabled(id,on){id=String(id);if(!meshes.has(id))throw Error('Unavailable candidate');meshes.get(id).geometry=on?candidates.get(id):originals.get(id);if(on)active.add(id);else active.delete(id);},
    setExactProfile(enabled){if(typeof enabled!=='boolean')throw Error('Invalid profile state');for(const id of exactIds){meshes.get(id).geometry=enabled?candidates.get(id):originals.get(id);}active.clear();if(enabled)for(const id of exactIds)active.add(id);},
    reset(){for(const [id,m] of meshes)m.geometry=originals.get(id);active.clear();}};
}
