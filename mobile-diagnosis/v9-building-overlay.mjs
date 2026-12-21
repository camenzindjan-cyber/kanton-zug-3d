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
  // Separate opt-in hypotheses. Invalid or missing review data must not block the original scene.
  const hypothesisIds=['129','1871','2741','3124'];
  const expectedHypothesisCount={'129':134,'1871':44,'2741':76,'3124':150};
  let hypothesisError=null;
  try {
    const reviewRaw=await (await get(base+'../repair-hypotheses.json')).arrayBuffer();
    if(await hash(reviewRaw)!=='2356266f94f38a51c86de801676d438bf840ce58977b8b9511fa47d5f6020aa2')throw Error('Review package hash mismatch');
    const review=JSON.parse(new TextDecoder().decode(reviewRaw));
    if(review.source_zip_sha256!=='8526e85f9cbf59442a72a0b09516422d469a2a677f26cd4d326832f031fbed29'||review.status!=='review-only, not approved, not runtime-integrated'||!Array.isArray(review.hypotheses)||review.hypotheses.length!==4)throw Error('Review metadata mismatch');
    const pending=new Map();
    for(const r of review.hypotheses){
      const id=String(r.fid);
      if(!hypothesisIds.includes(id)||pending.has(id)||candidates.has(id)||r.adopted!==false||!Object.hasOwn(index.buildings,id)||r.triangles.length!==expectedHypothesisCount[id])throw Error('Invalid hypothesis FID or count');
      const scalars=r.triangles.flat(2);
      if(scalars.length!==r.triangles.length*9||!scalars.every(Number.isFinite))throw Error('Invalid hypothesis coordinates');
      const source=new ArrayBuffer(scalars.length*8),dv=new DataView(source);
      scalars.forEach((n,i)=>dv.setFloat64(i*8,n,true));
      if(await hash(source)!==r.mesh_sha256_float64_le)throw Error('Hypothesis mesh hash mismatch');
      const local=Float32Array.from(r.triangles.flatMap(t=>t.flatMap(([x,y,z])=>[x-e,z-h,-(y-n)])));
      // Confirm every render vertex already exists in that original building, without snapping.
      const rec=index.buildings[id],old=new Float32Array(bytes,rec.byteOffset,rec.byteLength/4);
      const points=new Set();
      for(let i=0;i<old.length;i+=3)points.add([old[i],old[i+1],old[i+2]].join(','));
      for(let i=0;i<local.length;i+=3)if(!points.has([local[i],local[i+1],local[i+2]].join(',')))throw Error('New review vertex');
      pending.set(id,local);
    }
    for(const id of hypothesisIds)if(!pending.has(id))throw Error('Missing hypothesis');
    const ready=new Map();
    try{for(const [id,local] of pending)ready.set(id,geometry(local));}
    catch(e){for(const g of ready.values())g.dispose();throw e;}
    for(const [id,g] of ready)candidates.set(id,g);
  }catch(e){hypothesisError=e instanceof Error?e.message:String(e);}
  const active=new Set();
  // Batch unaffected buildings into one mesh; keep five existing and four review-only variants independently switchable.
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
  return {group,ids:[...candidates.keys()],hypothesisIds:hypothesisError?[]:hypothesisIds,hypothesisError,
    getActiveIds(){return [...active].sort((a,b)=>Number(a)-Number(b));},
    setEnabled(id,on){id=String(id);if(!meshes.has(id))throw Error('Unavailable candidate');meshes.get(id).geometry=on?candidates.get(id):originals.get(id);if(on)active.add(id);else active.delete(id);},
    reset(){for(const [id,m] of meshes)m.geometry=originals.get(id);active.clear();}};
}
