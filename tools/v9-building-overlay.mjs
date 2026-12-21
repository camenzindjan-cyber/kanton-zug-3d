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
  const geometry=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.computeVertexNormals();return g;};
  const [e,n,h]=index.origin;
  if(e!==2683500||n!==1225500||h!==553.9292602539062)throw Error('Origin mismatch');
  for(const r of rows){
    const id=String(r.fid);if(!Object.hasOwn(index.buildings,id))throw Error('Unknown FID');
    candidates.set(id,geometry(Float32Array.from(r.triangles.flatMap(t=>t.flatMap(([x,y,z])=>[x-e,z-h,-(y-n)])))));
  }
  // Batch unaffected buildings into one mesh; keep only five independently switchable.
  const rest=new Float32Array(bytes.byteLength/4-[...candidates.keys()].reduce((s,id)=>s+index.buildings[id].byteLength/4,0));
  let offset=0,cursor=0;
  for(const [id,r] of Object.entries(index.buildings).sort((a,b)=>a[1].byteOffset-b[1].byteOffset)){
    if(r.byteOffset!==cursor||r.byteLength!==r.triangleCount*36)throw Error('Invalid FID range');
    cursor+=r.byteLength;
    const p=new Float32Array(bytes,r.byteOffset,r.byteLength/4);
    if(candidates.has(id)){const g=geometry(p.slice());originals.set(id,g);const m=new T.Mesh(g,material);meshes.set(id,m);group.add(m);}
    else{rest.set(p,offset);offset+=p.length;}
  }
  if(cursor!==bytes.byteLength||offset!==rest.length||Object.keys(index.buildings).length!==3459)throw Error('Incomplete index');
  group.add(new T.Mesh(geometry(rest),material));
  return {group,ids:[...candidates.keys()],setEnabled(id,on){id=String(id);if(!meshes.has(id))throw Error('Unavailable candidate');meshes.get(id).geometry=on?candidates.get(id):originals.get(id);},reset(){for(const [id,m] of meshes)m.geometry=originals.get(id);}};
}
