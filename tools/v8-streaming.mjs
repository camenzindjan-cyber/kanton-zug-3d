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
export class TerrainStore {
  constructor(coarse,load,cacheLimit=16) {
    if(coarse.length!==C*C)throw Error('Unexpected coarse grid length');
    this.coarse=coarse;this.load=load;this.cacheLimit=cacheLimit;this.cache=new Map();this.requests=0;
  }
  async build(origin,cx,cy,distance) {
    const xs=axis(cx,distance),ys=axis(cy,distance),nx=xs.length,ny=ys.length;
    const needed=new Set(), key=(x,y)=>Math.floor(y/B)*10+Math.floor(x/B);
    for(const y of ys)for(const x of xs)if(coarseIndex(x)<0||coarseIndex(y)<0)needed.add(key(x,y));
    const tiles=new Map();
    // Limit simultaneous decompression; only keep a small LRU between requests.
    const ids=[...needed];
    for(let i=0;i<ids.length;i+=4)await Promise.all(ids.slice(i,i+4).map(async id=>{
      let block=this.cache.get(id);
      if(!block){this.requests++;block=await this.load(id);if(block.length!==B*B)throw Error('Unexpected tile length '+id);}
      this.cache.delete(id);this.cache.set(id,block);
      while(this.cache.size>this.cacheLimit)this.cache.delete(this.cache.keys().next().value);
      tiles.set(id,block);
    }));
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
