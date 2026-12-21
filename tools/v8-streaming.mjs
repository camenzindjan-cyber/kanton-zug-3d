// Exact native samples; coarse baseline plus selectively fetched 250x250 blocks.
const N=2500, B=250, C=251;
const coarseIndex=i=>i===2499?250:i%10===0?i/10:-1;
export function axis(center,distance) {
  const fine=distance<500?1:distance<1500?2:distance<3500?5:10;
  const lo=Math.max(0,Math.min(N-1,Math.floor(center-100)));
  const hi=Math.max(lo,Math.min(N-1,Math.ceil(center+100)));
  const a=new Set([0,N-1,lo,hi]);
  for(let i=0;i<N;i+=10)a.add(i);
  for(let i=lo;i<=hi;i+=fine)a.add(i);
  return [...a].sort((x,y)=>x-y);
}
export class TerrainLoadError extends Error {}
export async function loadTerrainBlock(url,expected,{fetchImpl=fetch,timeoutMs=10000,delays=[400,1000],onFailure=()=>{}}={}) {
  let last;
  for(let attempt=0;attempt<=delays.length;attempt++){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
    try{
      const r=await fetchImpl(url,{signal:controller.signal,cache:attempt?'reload':'default'});
      if(!r.ok)throw Error('HTTP '+r.status);
      const bytes=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      if(bytes.byteLength!==expected.bytes)throw Error('Unexpected raster length');
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
      if(digest!==expected.sha256)throw Error('Raster checksum mismatch');
      const grid=new Float32Array(bytes);
      if(!grid.every(Number.isFinite))throw Error('Nonfinite raster sample');
      return grid;
    }catch(e){last=e;onFailure(attempt+1,e);}
    finally{clearTimeout(timer);}
    if(attempt<delays.length)await new Promise(resolve=>setTimeout(resolve,delays[attempt]));
  }
  throw new TerrainLoadError('Geländeblock nicht verfügbar: '+url+' ('+last.message+')');
}
export class TerrainStore {
  constructor(coarse,load,cacheLimit=36) {
    if(coarse.length!==C*C)throw Error('Unexpected coarse grid length');
    this.coarse=coarse;this.load=load;this.cacheLimit=cacheLimit;this.cache=new Map();this.requests=0;this.hits=0;
    if(!Number.isInteger(cacheLimit)||cacheLimit<0||cacheLimit>36)throw Error('Invalid tile cache limit');
  }
  async build(origin,cx,cy,distance) {
    const xs=axis(cx,distance),ys=axis(cy,distance),nx=xs.length,ny=ys.length;
    const needed=new Set(), key=(x,y)=>Math.floor(y/B)*10+Math.floor(x/B);
    for(const y of ys)for(const x of xs)if(coarseIndex(x)<0||coarseIndex(y)<0)needed.add(key(x,y));
    const tiles=new Map();
    // Snapshot every hit before loading misses: no eviction of a later-needed tile.
    for(const id of needed)if(this.cache.has(id)){tiles.set(id,this.cache.get(id));this.hits++;}
    const misses=[...needed].filter(id=>!tiles.has(id));
    // Evict only unneeded old entries before allocating new blocks.
    for(const id of this.cache.keys()){
      if(this.cache.size+misses.length<=this.cacheLimit)break;
      if(!needed.has(id))this.cache.delete(id);
    }
    let loadError;
    for(let i=0;i<misses.length;i+=4){
      const batch=await Promise.allSettled(misses.slice(i,i+4).map(async id=>{
        this.requests++;
        const block=await this.load(id);
        if(!(block instanceof Float32Array)||block.length!==B*B||!block.every(Number.isFinite))throw new TerrainLoadError('Invalid tile '+id);
        tiles.set(id,block);
      }));
      const rejected=batch.find(result=>result.status==='rejected');
      if(rejected){loadError=rejected.reason;break;}
    }
    // Keep valid completed blocks, even if a sibling failed. Never commit partial geometry.
    for(const id of needed)if(tiles.has(id)){this.cache.delete(id);this.cache.set(id,tiles.get(id));}
    while(this.cache.size>this.cacheLimit)this.cache.delete(this.cache.keys().next().value);
    if(loadError)throw loadError;
    const positions=new Float32Array(nx*ny*3),indices=new Uint32Array((nx-1)*(ny-1)*6);
    let p=0,k=0;
    for(const y of ys)for(const x of xs){
      const ix=coarseIndex(x),iy=coarseIndex(y);
      const h=ix>=0&&iy>=0?this.coarse[iy*C+ix]:tiles.get(key(x,y))[(y%B)*B+x%B];
      if(!Number.isFinite(h))throw Error('Nonfinite terrain sample');
      positions[p++]=2681001+2*x-origin[0];positions[p++]=h-origin[2];positions[p++]=-(1227999-2*y-origin[1]);
    }
    for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const a=y*nx+x;indices.set([a,a+nx,a+1,a+1,a+nx,a+nx+1],k);k+=6;}
    return {positions,indices,xs,ys,tiles:needed.size};
  }
}
