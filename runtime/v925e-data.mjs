// V9.25-E: source-traceable runtime data adapter; no rendering or source edits.
const ensure=(ok,msg)=>{if(!ok)throw new Error(msg)};
const int=n=>Number.isSafeInteger(n)&&n>=0;
const hashOk=h=>typeof h==='string'&&/^[0-9a-f]{64}$/.test(h);
export async function sha256(b){return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('')}
const keyPattern=/^\d{4}-\d{4}$/;
const axis=Object.freeze([...Array.from({length:50},(_,i)=>i*10),499]);
const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
ensure(little,'Unsupported byte order');
export const WORLD_ORIGIN=Object.freeze([2683500,1225500,553.9292602539062]);
export function worldPoint(e,n,h,origin=WORLD_ORIGIN){return [e-origin[0],h-origin[2],origin[1]-n]}
export function chunkTranslation(c,origin=WORLD_ORIGIN){return worldPoint(...c.originENH,origin)}
export function relativeURL(base,path){
 ensure(typeof path==='string'&&/^[a-zA-Z0-9_.\/-]+$/.test(path)&&path.split('/').every(p=>p&&p!=='.'&&p!=='..'),'Unsafe relative path');
 const b=new URL(base),u=new URL(path,b);ensure(b.pathname.endsWith('/')&&u.origin===b.origin&&u.pathname.startsWith(b.pathname),'Invalid data URL');return u.href
}
export class ByteCache{
 constructor({maxBytes=32*1024*1024,maxPending=3,fetcher=(...args)=>globalThis.fetch(...args)}={}){
  ensure(int(maxBytes)&&maxBytes>0&&int(maxPending)&&maxPending>0,'Cache budget');this.maxBytes=maxBytes;this.maxPending=maxPending;this.fetcher=fetcher;this.cache=new Map();this.pending=new Map();this.resident=0;this.reserved=0;this.peak=0;this.hits=0;this.fetches=0;this.evictions=0;
 }
 async get(url,size,hash){
  ensure(int(size)&&size<=this.maxBytes&&hashOk(hash),'Payload limit/hash');const k=JSON.stringify([url,size,hash]);
  if(this.cache.has(k)){const b=this.cache.get(k);this.cache.delete(k);this.cache.set(k,b);this.hits++;return b}
  if(this.pending.has(k)){this.hits++;return this.pending.get(k)}
  ensure(this.pending.size<this.maxPending,'Cache request limit; retry later');
  while(this.resident+this.reserved+size>this.maxBytes&&this.cache.size){
   const first=this.cache.keys().next().value;this.resident-=this.cache.get(first).byteLength;this.cache.delete(first);this.evictions++;
  }
  ensure(this.resident+this.reserved+size<=this.maxBytes,'Cache reservation limit; retry later');
  this.reserved+=size;this.peak=Math.max(this.peak,this.reserved+this.resident);this.fetches++;
  const task=Promise.resolve().then(async()=>{
   try{
    const r=await this.fetcher(url);ensure(r.ok,'HTTP '+r.status);
    // Bounded streaming read; reject short/oversize instead of unbounded arrayBuffer().
    ensure(r.body&&typeof r.body.getReader==='function','Streaming response required');
    const reader=r.body.getReader();const a=new Uint8Array(size);let off=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;ensure(off+value.byteLength<=size,'Payload oversized');a.set(value,off);off+=value.byteLength}}catch(e){await reader.cancel().catch(()=>{});throw e}finally{reader.releaseLock()}
    ensure(off===size,'Payload truncated');ensure(await sha256(a)===hash,'Payload SHA256 mismatch');
    this.cache.set(k,a.buffer);this.resident+=size;return a.buffer;
   }finally{this.reserved-=size;this.pending.delete(k)}
  });this.pending.set(k,task);return task;
 }
 stats(){return {residentBytes:this.resident,reservedBytes:this.reserved,peakAccountedBytes:this.peak,cacheHits:this.hits,fetches:this.fetches,evictions:this.evictions,pending:this.pending.size}}
}
const range=(r,n)=>Array.isArray(r)&&r.length===n&&r.every(Number.isFinite);
const dirs={west:[-1,0],east:[1,0],north:[0,1],south:[0,-1],nw:[-1,1],ne:[1,1],sw:[-1,-1],se:[1,-1]};
export function validateManifests(b,t){
 ensure(b.version==='V9.25-C'&&b.renderObjects===24708&&b.blockedObjects===0&&b.originalGeometryChanged===false&&b.releaseAllowed===false,'Building gate');
 ensure(t.version==='V9.25-D'&&t.tiles===289&&t.nativeSamples===72250000&&t.geometryChanged===false&&t.heightResampled===false&&t.releaseAllowed===false,'Terrain gate');
 ensure(hashOk(b.sourceStageSha256)&&hashOk(t.boundarySha256)&&hashOk(t.overview.sha256),'Manifest hashes');
 const chunks=new Map(),objects=new Set(),sourceChunks=new Map();let total=0,vertices=0,indices=0,bytes=0,cross=0;
 for(const c of b.chunkRecords){
  ensure(/^(inside|crossing_included)_\d{4}-\d{4}_\d{3}\.bin$/.test(c.name)&&!chunks.has(c.name)&&c.sourceChunk===c.name.replace('.bin','.jsonl.gz'),'Building chunk name');
  const cell=c.name.match(/\d{4}-\d{4}/)[0],[e,n]=cell.split('-').map(Number);
  ensure(range(c.originENH,3)&&c.originENH.join(',')===[e*1000+500,n*1000+500,500].join(','),'Building origin');
  ensure(int(c.vertexCount)&&int(c.indexCount)&&c.indexCount%3===0&&c.indexByteOffset===c.vertexCount*12&&c.bytes===c.indexByteOffset+c.indexCount*4&&hashOk(c.sha256),'Building buffer layout');
  let v=0,i=0;const cc=new Set();
  for(const o of c.objects){
   const k=JSON.stringify([o.tile,o.fid]);ensure(!objects.has(k)&&typeof o.tile==='string'&&int(o.fid)&&hashOk(o.wkbSha256)&&hashOk(o.sourceArchiveSha256),'Building identity');objects.add(k);
   ensure(o.vertexOffset===v&&o.indexOffset===i&&int(o.vertices)&&o.vertices>0&&int(o.triangles)&&o.triangles>0&&range(o.boundsENH,6),'Object span');
   const [a,z,d,q,h,j]=o.boundsENH;ensure(a<=z&&d<=q&&h<=j&&o.maxRoundtripErrorM>=0&&o.maxRoundtripErrorM<=0.0005,'Object bounds/precision');
   ensure(o.scope==='inside'||o.scope==='crossing_included','Building scope');if(o.scope==='crossing_included')cross++;
   // Reproduce staging's inclusive boundary cell coverage.
   for(let E=Math.floor(a/1000)-(a%1000===0?1:0);E<=Math.floor(z/1000);E++)for(let N=Math.floor(d/1000)-(d%1000===0?1:0);N<=Math.floor(q/1000);N++)cc.add(E+'-'+N);
   v+=o.vertices;i+=o.triangles*3;
  }
  ensure(v===c.vertexCount&&i===c.indexCount&&Array.isArray(c.cells)&&c.cells.length===cc.size&&c.cells.every(x=>cc.has(x))&&new Set(c.cells).size===cc.size,'Chunk coverage/span');
  total+=c.objects.length;vertices+=v;indices+=i;bytes+=c.bytes;chunks.set(c.name,c);sourceChunks.set(c.sourceChunk,c);
 }
 ensure(chunks.size===371&&total===24708&&cross===4&&vertices===b.indexedVertices&&indices===b.triangles*3&&bytes===b.renderBytes,'Building totals');
 const cells=new Map();
 for(const [k,list] of Object.entries(b.cells)){
  ensure(keyPattern.test(k)&&Array.isArray(list)&&new Set(list).size===list.length,'Cell list');
  cells.set(k,list.map(x=>{const c=sourceChunks.get(x);ensure(c&&c.cells.includes(k),'Cell reference');return c.name}));
 }
 for(const c of chunks.values())for(const k of c.cells)ensure(cells.get(k)?.includes(c.name),'Missing reverse cell reference');
 const tiles=new Map();let off=0;
 for(const r of t.tileRecords){
  const k=r.key;ensure(keyPattern.test(k)&&!tiles.has(k)&&hashOk(r.nativeSampleSha256)&&hashOk(r.sourceSha256),'Tile identity');const [e,n]=k.split('-').map(Number);
  ensure(r.sampleOriginEN.join(',')===[e*1000+1,(n+1)*1000-1].join(',')&&r.spacingEN.join(',')==='2,-2','Terrain origin');
  const d=r.detail;ensure(d.file==='tiles/'+k+'.bin'&&hashOk(d.sha256)&&d.bytes===1000000&&d.blocks.length===4,'Terrain detail layout');
  d.blocks.forEach((x,i)=>ensure(x.offset===i*250000&&x.bytes===250000&&x.xOffset===i%2*250&&x.yOffset===Math.floor(i/2)*250&&hashOk(x.sha256),'Terrain block layout'));
  const c=r.coarse;ensure(c.offset===off&&c.bytes===10404&&hashOk(c.sha256)&&c.nativeIndices.join(',')===axis.join(','),'Terrain overview layout');off+=c.bytes;tiles.set(k,r);
 }
 ensure(tiles.size===289&&off===t.overview.bytes&&t.overview.file==='overview.bin'&&off===t.overviewBytes,'Terrain totals');
 for(const r of tiles.values()){const [e,n]=r.key.split('-').map(Number);for(const [d,[x,y]] of Object.entries(dirs)){const k=(e+x)+'-'+(n+y);ensure(r.neighbors[d]===(tiles.has(k)?k:null),'Terrain neighbors')}}
 return {chunks,cells,tiles};
}
export function decodeBuilding(c,buf){
 ensure(buf.byteLength===c.bytes,'Building bytes');const positions=new Float32Array(buf,0,c.vertexCount*3),indices=new Uint32Array(buf,c.indexByteOffset,c.indexCount);
 for(const o of c.objects){const v=o.vertexOffset,end=v+o.vertices,b=o.boundsENH,[e,n,h]=c.originENH;let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=v;i<end;i++){const p=[positions[3*i]+e,n-positions[3*i+2],positions[3*i+1]+h];for(let j=0;j<3;j++){ensure(Number.isFinite(p[j]),'Nonfinite position');min[j]=Math.min(min[j],p[j]);max[j]=Math.max(max[j],p[j])}}
  for(let j=0;j<3;j++)ensure(Math.abs(min[j]-b[2*j])<=0.0005&&Math.abs(max[j]-b[2*j+1])<=0.0005,'Decoded bbox mismatch');
  for(let i=o.indexOffset;i<o.indexOffset+o.triangles*3;i++)ensure(indices[i]>=v&&indices[i]<end,'Object index outside span');
 }
 return {positions,indices,translation:chunkTranslation(c),objects:c.objects};
}
export function sampleDetail(buf,x,y){ensure(int(x)&&int(y)&&x<500&&y<500&&buf.byteLength===1000000,'Native sample range');const block=(y>=250?2:0)+(x>=250?1:0);return new DataView(buf).getFloat32(block*250000+((y%250)*250+x%250)*4,true)}
export function samplePoint(tile,x,y,h,origin=WORLD_ORIGIN){return worldPoint(tile.sampleOriginEN[0]+2*x,tile.sampleOriginEN[1]-2*y,h,origin)}
export class DataAdapter{
 constructor(b,t,{buildingBase,terrainBase,...cacheOptions}){Object.assign(this,validateManifests(b,t));this.b=b;this.t=t;this.buildingBase=buildingBase;this.terrainBase=terrainBase;this.cache=new ByteCache(cacheOptions)}
 buildingNamesForCells(keys){return [...new Set(keys.flatMap(k=>this.cells.get(k)??[]))]}
 async building(name){const c=this.chunks.get(name);ensure(c,'Unknown building chunk');return decodeBuilding(c,await this.cache.get(relativeURL(this.buildingBase,'chunks/'+name),c.bytes,c.sha256))}
 async detail(key){const t=this.tiles.get(key);ensure(t,'Unknown terrain tile');const r=t.detail;return this.cache.get(relativeURL(this.terrainBase,r.file),r.bytes,r.sha256)}
 async overview(key){const t=this.tiles.get(key);ensure(t,'Unknown terrain tile');const r=this.t.overview,b=await this.cache.get(relativeURL(this.terrainBase,r.file),r.bytes,r.sha256),c=t.coarse,v=new Float32Array(b,c.offset,c.bytes/4);ensure([...v].every(Number.isFinite),'Nonfinite overview');ensure(await sha256(v)===c.sha256,'Overview slice hash');return v}
}
export const lodAxis=detail=>detail?Array.from({length:500},(_,i)=>i):axis;
// Adjacent sample lines are 2 m apart (pixel centers); positive area zipper in (u,v).
// Each point has actual original heights. No extrapolation or artificial seam vertices.
export function seamStrip(a,b){
 ensure(a.length>=2&&b.length>=2&&a[0][0]===b[0][0]&&a.at(-1)[0]===b.at(-1)[0],'Seam endpoints');
 for(const [line,v] of [[a,0],[b,2]])ensure(line.every((p,i)=>range(p,3)&&p[1]===v&&(!i||p[0]>line[i-1][0])),'Seam sample line');
 const triangles=[];let i=0,j=0;
 while(i<a.length-1||j<b.length-1){
  if(j===b.length-1||(i<a.length-1&&a[i+1][0]<=b[j+1][0])){triangles.push([a[i],a[i+1],b[j]]);i++}
  else{triangles.push([a[i],b[j+1],b[j]]);j++}
 }
 return triangles
}
export function seamCorner(nw,ne,se,sw){ensure([nw,ne,se,sw].every(p=>range(p,3))&&nw[0]+2===ne[0]&&nw[1]===ne[1]&&ne[0]===se[0]&&ne[1]+2===se[1]&&sw[0]===nw[0]&&sw[1]===se[1],'Corner coordinates');return [[nw,ne,sw],[ne,se,sw]]}
