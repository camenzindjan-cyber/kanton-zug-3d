import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256,WORLD_ORIGIN} from './v925e-data.mjs';
import {tileData,edgeData,buildTile,buildSeam,buildCorner,buildRegion,finishNormals,patchHeight} from './v925f-terrain.mjs';
const [root,out]=process.argv.slice(2),manifest=JSON.parse(await readFile(join(root,'manifest.json')));
assert.equal(manifest.version,'V9.25-D');assert.equal(manifest.geometryChanged,false);assert.equal(manifest.heightResampled,false);
const rawOverview=await readFile(join(root,manifest.overview.file));assert.equal(await sha256(rawOverview),manifest.overview.sha256);
const overview=rawOverview.buffer.slice(rawOverview.byteOffset,rawOverview.byteOffset+rawOverview.byteLength);
const records=new Map(manifest.tileRecords.map(r=>[r.key,r]));assert.equal(records.size,289);
let detailVertices=0,coarseVertices=0,detailTriangles=0,coarseTriangles=0,normalVertices=0,samplerChecks=0,seamTriangles=0,seamVariants=0,cornerVariants=0;
let maxSamplerError=0,maxNormalLengthError=0;
const allEdges=new Map(),coarseTiles=[];
function normalAudit(p){const a=p.normals;for(let i=0;i<a.length;i+=3){const e=Math.abs(Math.hypot(a[i],a[i+1],a[i+2])-1);if(!(a[i+1]>0&&e<1e-6))throw Error('Invalid normal '+p.key);maxNormalLengthError=Math.max(e,maxNormalLengthError)}normalVertices+=a.length/3}
function samples(p,height=(x,z)=>patchHeight(p,x,z)){
 const n=p.indices.length/3;for(let j=0;j<Math.min(n,19);j++){const i=Math.floor(j*(n-1)/Math.max(1,Math.min(n,19)-1))*3;let x=0,z=0,h=0;
  for(let k=0;k<3;k++){const v=p.indices[i+k]*3;x+=p.positions[v]/3;z+=p.positions[v+2]/3;h+=p.positions[v+1]/3}
  const actual=height(x+p.origin[0],z+p.origin[1]);assert.notEqual(actual,null);const error=Math.abs(actual-(h-WORLD_ORIGIN[2]));assert.ok(error<1e-7,p.key+' sampler error '+error);maxSamplerError=Math.max(maxSamplerError,error);samplerChecks++;
 }
}
function auditTile(t,p){
 const n=t.size,P=p.positions,I=p.indices;
 assert.equal(P.length,n*n*3);assert.equal(I.length,(n-1)*(n-1)*6);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;if(P[3*i]!==t.axis[x]||P[3*i+2]!==t.axis[y]||!Object.is(P[3*i+1],t.heights[i]))throw Error('Vertex mismatch '+t.key)}
 let i=0,area=0;
 for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const a=y*n+x,b=a+n,c=a+1,d=b+1;if(I[i]!==a||I[i+1]!==b||I[i+2]!==c||I[i+3]!==c||I[i+4]!==b||I[i+5]!==d)throw Error('Tile topology '+t.key);i+=6;area+=(t.axis[x+1]-t.axis[x])*(t.axis[y+1]-t.axis[y])}
 assert.equal(area,998*998);finishNormals([p]);normalAudit(p);samples(p)
}
const ek=(a,b)=>a<b?a+','+b:b+','+a;
function auditPatch(p,expected,areaExpected){
 let area=0;const edges=new Map(),P=p.positions,I=p.indices;
 for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2];assert.ok(Math.max(a,b,c)<P.length/3);const cross=(P[3*b+2]-P[3*a+2])*(P[3*c]-P[3*a])-(P[3*b]-P[3*a])*(P[3*c+2]-P[3*a+2]);assert.ok(cross>0);area+=cross/2;
  for(const k of [ek(a,b),ek(b,c),ek(c,a)])edges.set(k,(edges.get(k)||0)+1)
 }
 assert.equal(area,areaExpected);for(const [k,count] of edges)assert.equal(count,expected.has(k)?1:2);for(const k of expected)assert.equal(edges.get(k),1);
 finishNormals([p]);normalAudit(p);samples(p)
}
async function detail(r){
 const file=await readFile(join(root,r.detail.file));assert.equal(await sha256(file),r.detail.sha256);
 for(const b of r.detail.blocks)assert.equal(await sha256(file.subarray(b.offset,b.offset+b.bytes)),b.sha256);
 const t=tileData(r,true,file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));
 assert.equal(await sha256(t.heights),r.nativeSampleSha256);return t
}
for(const r of records.values()){
 const a=await detail(r),p=buildTile(a);auditTile(a,p);detailVertices+=p.positions.length/3;detailTriangles+=p.indices.length/3;
 const v=new Float32Array(overview,r.coarse.offset,r.coarse.bytes/4);assert.equal(await sha256(v),r.coarse.sha256);
 const c=tileData(r,false,v),q=buildTile(c);auditTile(c,q);coarseVertices+=q.positions.length/3;coarseTriangles+=q.indices.length/3;
 for(let y=0;y<c.size;y++)for(let x=0;x<c.size;x++)assert.ok(Object.is(c.heights[y*c.size+x],a.heights[c.axis[y]/2*500+c.axis[x]/2]));
 allEdges.set(r.key,[edgeData(c),edgeData(a)]);coarseTiles.push(c);
 if(detailVertices%2500000===0)console.log('Detail tiles audited',detailVertices/250000)
}
let seams=0,corners=0,firstCorner=null;
for(const r of records.values()){
 for(const dir of ['east','south']){
  const k=r.neighbors[dir];if(!k)continue;seams++;
  for(const a of allEdges.get(r.key))for(const b of allEdges.get(k)){
   const p=buildSeam(a,b,dir),n=a.size,m=b.size,edgeSet=new Set([ek(0,n),ek(n-1,n+m-1)]);
   for(let i=1;i<n;i++)edgeSet.add(ek(i-1,i));for(let i=1;i<m;i++)edgeSet.add(ek(n+i-1,n+i));
   for(const [d,side,start] of [[a,dir,0],[b,dir==='east'?'west':'north',n]])for(let i=0;i<d.size;i++){const j=(start+i)*3;assert.ok(Object.is(p.positions[j+1],d.edges[side][i]));const actualX=p.origin[0]+p.positions[j],actualZ=p.origin[1]+p.positions[j+2];assert.equal(actualX,d.origin[0]+(dir==='east'?(start?0:998):d.axis[i]));assert.equal(actualZ,d.origin[1]+(dir==='south'?(start?0:998):d.axis[i]))}
   auditPatch(p,edgeSet,1996);seamTriangles+=p.indices.length/3;seamVariants++;
  }
 }
 const e=r.neighbors.east,s=r.neighbors.south,se=r.neighbors.se;
 if(e&&s&&se){corners++;firstCorner??=[r.key,e,s,se];
  for(let mask=0;mask<16;mask++){const inputs=[r.key,e,s,se].map((k,i)=>allEdges.get(k)[(mask>>i)&1]),p=buildCorner(...inputs);assert.deepEqual([p.positions[1],p.positions[4],p.positions[7],p.positions[10]],[inputs[0].edges.south.at(-1),inputs[1].edges.south[0],inputs[2].edges.north.at(-1),inputs[3].edges.north[0]]);auditPatch(p,new Set([ek(0,1),ek(1,3),ek(3,2),ek(2,0)]),4);cornerVariants++}
 }
}
function auditRegion(region){
 const seen=new Map();let shared=0;
 for(const p of region.patches){normalAudit(p);samples(p,region.height);for(const v of p.boundary){const i=v*3,k=(p.origin[0]+p.positions[i])+','+(p.origin[1]+p.positions[i+2]);const row=[p.positions[i+1],...p.normals.subarray(i,i+3)];if(seen.has(k)){assert.deepEqual(row,seen.get(k));shared++}else seen.set(k,row)}}
 assert.ok(shared>=region.sharedVertices);return {patches:region.patches.length,sharedVertices:region.sharedVertices}
}
const coarseRegion=auditRegion(buildRegion(coarseTiles));assert.ok(firstCorner);
const mixed=[];for(let i=0;i<4;i++)mixed.push(i%2===0?await detail(records.get(firstCorner[i])):coarseTiles.find(t=>t.key===firstCorner[i]));
const mixedRegion=auditRegion(buildRegion(mixed));
assert.equal(detailVertices,72250000);assert.equal(coarseVertices,751689);assert.equal(seams,532);assert.equal(seamVariants,2128);assert.equal(corners,244);assert.equal(cornerVariants,3904);
const summary={version:'V9.25-F',tiles:records.size,detailVertices,detailTriangles,coarseVertices,coarseTriangles,seams,seamVariants,seamTriangles,corners,cornerVariants,normalVertices,samplerChecks,maxSamplerErrorM:maxSamplerError,maxNormalLengthError,coarseRegion,mixedRegion,sourceHeightBitsPreserved:true,geometryChanged:false,browserTested:false,releaseAllowed:false};
await mkdir(out,{recursive:true});await writeFile(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
