// Real artifacts over local HTTP with relative iframe-style URLs.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {DataAdapter,sha256,sampleDetail,lodAxis,seamCorner,samplePoint} from './v925e-data.mjs';
import {auditStrip} from './v925e-seam-audit.mjs';
const [broot,troot,aroot,out]=process.argv.slice(2);const raw=await readFile(join(aroot,'manifest.json'));const a=JSON.parse(raw);
const b=JSON.parse(await readFile(join(broot,'manifest.json'))),t=JSON.parse(await readFile(join(troot,'manifest.json')));
assert.equal(await sha256(raw),b.sourceStageSha256);assert.equal(a.boundarySha256,t.boundarySha256);
assert.equal(a.scopeCounts.inside+a.scopeCounts.crossing_included,b.renderObjects);
const roots={buildings:resolve(broot),terrain:resolve(troot)};
const server=createServer(async(req,res)=>{try{const m=req.url.match(/^\/embed\/data\/(buildings|terrain)\/([\w.\/-]+)$/);assert.ok(m&&m[2].split('/').every(p=>p&&p!=='.'&&p!=='..'));const file=join(roots[m[1]],m[2]);const s=await stat(file);assert.ok(s.isFile());res.writeHead(200,{'Content-Length':s.size});createReadStream(file).pipe(res)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/embed/data/';
try{
 const d=new DataAdapter(b,t,{buildingBase:base+'buildings/',terrainBase:base+'terrain/',maxBytes:32*1024*1024});let objects=0,triangles=0;
 for(const c of d.chunks.values()){const decoded=await d.building(c.name);objects+=decoded.objects.length;triangles+=decoded.indices.length/3}
 const edges=new Map();let nativeSamples=0,overviewSamples=0;
 for(const [k,r] of d.tiles){
  const buf=await d.detail(k),coarse=await d.overview(k),nv=new Float32Array(250000),blocks=new Uint8Array(buf);
  for(const p of r.detail.blocks)assert.equal(await sha256(blocks.subarray(p.offset,p.offset+p.bytes)),p.sha256);
  // Assemble from native block rows, preserve raw bits (not Number roundtrip).
  const bytes=new Uint8Array(nv.buffer);
  for(let y=0;y<500;y++)for(let block=0;block<2;block++){const start=((y>=250?2:0)+block)*250000+(y%250)*1000;bytes.set(blocks.subarray(start,start+1000),y*2000+block*1000)}
  assert.equal(await sha256(bytes),r.nativeSampleSha256);for(const n of nv)assert.ok(Number.isFinite(n));nativeSamples+=nv.length;
  const ax=lodAxis(false);let i=0;for(const y of ax)for(const x of ax){assert.ok(Object.is(coarse[i++],nv[y*500+x]));overviewSamples++}
  edges.set(k,{west:Array.from({length:500},(_,y)=>nv[y*500]),east:Array.from({length:500},(_,y)=>nv[y*500+499]),north:Array.from(nv.subarray(0,500)),south:Array.from(nv.subarray(499*500))});
 }
 let seams=0,variants=0,seamTriangles=0,corners=0,diag=0;
 for(const [k,r] of d.tiles){const E=edges.get(k);
  for(const [dir,opp] of [['east','west'],['south','north']]){
   const next=r.neighbors[dir];if(!next)continue;const s=d.tiles.get(next),F=edges.get(next);seams++;
   for(const x of [0,499]){const p=dir==='east'?samplePoint(r,499,x,E[dir][x]):samplePoint(r,x,499,E[dir][x]);const q=dir==='east'?samplePoint(s,0,x,F[opp][x]):samplePoint(s,x,0,F[opp][x]);assert.equal(dir==='east'?q[0]-p[0]:q[2]-p[2],2);assert.equal(dir==='east'?q[2]-p[2]:q[0]-p[0],0)}
   for(const A of [true,false])for(const B of [true,false]){seamTriangles+=auditStrip(lodAxis(A).map(i=>[2*i,0,E[dir][i]]),lodAxis(B).map(i=>[2*i,2,F[opp][i]]));variants++}
  }
  for(const dir of ['se','sw'])if(r.neighbors[dir])diag++;
  const east=r.neighbors.east,south=r.neighbors.south,se=r.neighbors.se;
  if(east&&south&&se){const p=samplePoint(r,499,499,E.south[499]),q=samplePoint(d.tiles.get(east),0,499,edges.get(east).south[0]),z=samplePoint(d.tiles.get(se),0,0,edges.get(se).north[0]),w=samplePoint(d.tiles.get(south),499,0,edges.get(south).north[499]);seamCorner(...[p,q,z,w].map(([x,h,z])=>[x,z,h]));corners++}
 }
 assert.equal(objects,24708);assert.equal(triangles,b.triangles);assert.equal(nativeSamples,72250000);assert.equal(seams,532);assert.equal(diag,512);
 const report={version:'V9.25-E',objects,triangles,buildingChunks:d.chunks.size,terrainTiles:d.tiles.size,nativeSamples,overviewSamples,seams,mixedLODVariants:variants,seamTriangles,diagonalAdjacencies:diag,completeCornerPatches:corners,cache:d.cache.stats(),httpAdapterTested:true,browserTested:false,geometryChanged:false,releaseAllowed:false};
 assert.ok(report.cache.peakAccountedBytes<=32*1024*1024);await mkdir(out,{recursive:true});await writeFile(join(out,'summary.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2))
}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
