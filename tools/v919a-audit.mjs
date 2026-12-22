// V9.19-A read-only topology and collision-confidence audit.
// Exact float32 vertex identity; sampled sections and numerical intersection
// screening are diagnostic candidates, not certified solids.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const ixBytes=fs.readFileSync(root+'/render/render-index.json'),idx=JSON.parse(ixBytes),raw=fs.readFileSync(root+'/render/positions.bin'),hash=sha(raw);
assert.equal(hash,idx.positionsSha256);assert.equal(hash,'28f00b75f52dd5d1483b0154273a245963f71f8f39c25b112db88419a5312d9b');
assert.equal(Object.keys(idx.buildings).length,3459);assert.equal(raw.length,271570*36);
const positions=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((r,x,i)=>r+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a);
const eps=1e-8; // metre-scale screen; never weld vertices or modify coordinates.
function segmentTriangle(a,b,t){
 const d=sub(b,a),e1=sub(t[1],t[0]),e2=sub(t[2],t[0]),p=cross(d,e2),det=dot(e1,p),limit=1e-12*norm(d)*norm(e1)*norm(e2);
 if(Math.abs(det)<=limit)return false;const inv=1/det,s=sub(a,t[0]),u=inv*dot(s,p),q=cross(s,e1),v=inv*dot(d,q),w=inv*dot(e2,q);
 return u>=-eps&&v>=-eps&&u+v<=1+eps&&w>=-eps&&w<=1+eps;
}
function orient(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function intersects2(a,b,c,d){
 const o1=orient(a,b,c),o2=orient(a,b,d),o3=orient(c,d,a),o4=orient(c,d,b);
 if(o1*o2< -eps*eps&&o3*o4< -eps*eps)return true;
 const on=(a,b,p,o)=>Math.abs(o)<=eps&&p[0]>=Math.min(a[0],b[0])-eps&&p[0]<=Math.max(a[0],b[0])+eps&&p[1]>=Math.min(a[1],b[1])-eps&&p[1]<=Math.max(a[1],b[1])+eps;
 return on(a,b,c,o1)||on(a,b,d,o2)||on(c,d,a,o3)||on(c,d,b,o4);
}
function coplanar(a,b,n){
 const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))),p=t=>t.map(v=>v.filter((_,i)=>i!==axis)),u=p(a),v=p(b);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(intersects2(u[i],u[(i+1)%3],v[j],v[(j+1)%3]))return true;
 const inside=(p,t)=>{const x=t.map((a,i)=>orient(a,t[(i+1)%3],p));return x.every(v=>v>=-eps)||x.every(v=>v<=eps);};
 return inside(u[0],v)||inside(v[0],u);
}
function hit(a,b,n1,n2){
 const n=cross(n1,n2),parallel=norm(n)<=1e-10*norm(n1)*norm(n2);
 if(parallel){if(Math.abs(dot(n1,sub(b[0],a[0])))/norm(n1)<=eps)return coplanar(a,b,n1);return false;}
 for(let i=0;i<3;i++){if(segmentTriangle(a[i],a[(i+1)%3],b)||segmentTriangle(b[i],b[(i+1)%3],a))return true;}return false;
}
function analyze(id,coords,triCount){
 const vertices=[],vmap=new Map(),faces=[],edgeMap=new Map(),faceKeys=new Set(),adj=Array.from({length:triCount},()=>[]),vertexFaces=new Map();
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let degenerate=0,duplicate=0,nonfinite=0;
 const vid=p=>{const k=p.join(',');if(!vmap.has(k)){vmap.set(k,vertices.length);vertices.push(p);}return vmap.get(k);};
 for(let i=0;i<coords.length;i+=9){
  const ps=[Array.from(coords.subarray(i,i+3)),Array.from(coords.subarray(i+3,i+6)),Array.from(coords.subarray(i+6,i+9))];
  if(!ps.flat().every(Number.isFinite)){nonfinite++;continue;}
  for(const p of ps)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}
  const vs=ps.map(vid),n=cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])),key=[...vs].sort((a,b)=>a-b).join(':');
  if(faceKeys.has(key))duplicate++;faceKeys.add(key);
  if(new Set(vs).size!==3||norm(n)===0){degenerate++;continue;}
  const fi=faces.length;faces.push({vs,ps,n,lo:[0,1,2].map(j=>Math.min(...ps.map(p=>p[j]))),hi:[0,1,2].map(j=>Math.max(...ps.map(p=>p[j])))});
  for(let j=0;j<3;j++){
   const u=vs[j],v=vs[(j+1)%3],k=u<v?u+':'+v:v+':'+u;
   if(!edgeMap.has(k))edgeMap.set(k,[]);edgeMap.get(k).push({fi,dir:u<v?1:-1});
   if(!vertexFaces.has(u))vertexFaces.set(u,[]);vertexFaces.get(u).push(fi);
  }
 }
 let boundary=0,nonmanifold=0,winding=0;
 for(const list of edgeMap.values()){
  if(list.length===1)boundary++;else if(list.length>2)nonmanifold++;else if(list[0].dir===list[1].dir)winding++;
  for(let i=1;i<list.length;i++){adj[list[0].fi].push(list[i].fi);adj[list[i].fi].push(list[0].fi);}
 }
 let components=0,zeroVolumeComponents=0,seen=new Set(),volume=0;
 for(let i=0;i<faces.length;i++)if(!seen.has(i)){components++;const stack=[i];seen.add(i);let v=0;
  while(stack.length){const j=stack.pop(),ps=faces[j].ps;v+=dot(sub(ps[0],lo),cross(sub(ps[1],lo),sub(ps[2],lo)))/6;for(const k of adj[j])if(!seen.has(k)){seen.add(k);stack.push(k);}}
  volume+=v;if(Math.abs(v)<eps)zeroVolumeComponents++;
 }
 // Vertex link must be a single cycle for a closed manifold candidate.
 let vertexLinkFailures=0;
 for(const [v,fs] of vertexFaces){
  const link=new Map();
  for(const fi of fs){const u=faces[fi].vs.filter(x=>x!==v);for(const [a,b] of [[u[0],u[1]],[u[1],u[0]]]){if(!link.has(a))link.set(a,[]);link.get(a).push(b);}}
  if([...link.values()].some(a=>a.length!==2)){vertexLinkFailures++;continue;}
  const visit=new Set(),stack=[link.keys().next().value];while(stack.length){const a=stack.pop();if(visit.has(a))continue;visit.add(a);for(const b of link.get(a))if(!visit.has(b))stack.push(b);}
  if(visit.size!==link.size)vertexLinkFailures++;
 }
 // Numerical nonadjacent intersection screen; shared-vertex pairs excluded.
 let intersectionPairs=0,screenedPairs=0,sharedPairsSkipped=0;
 const sorted=faces.map((f,i)=>({f,i})).sort((a,b)=>a.f.lo[0]-b.f.lo[0]);
 for(let i=0;i<sorted.length;i++){
  const a=sorted[i].f;for(let j=i+1;j<sorted.length;j++){const b=sorted[j].f;if(b.lo[0]>a.hi[0]+eps)break;
   if(b.lo[1]>a.hi[1]+eps||a.lo[1]>b.hi[1]+eps||b.lo[2]>a.hi[2]+eps||a.lo[2]>b.hi[2]+eps)continue;
   if(a.vs.some(v=>b.vs.includes(v))){sharedPairsSkipped++;continue;}screenedPairs++;if(hit(a.ps,b.ps,a.n,b.n))intersectionPairs++;
  }
 }
 const sections=[];
 for(const ratio of [.173,.431,.719]){
  const y=lo[1]+(hi[1]-lo[1])*ratio;
  if(!Number.isFinite(y)||hi[1]===lo[1]||vertices.some(p=>p[1]===y)){sections.push({ratio,state:'AMBIGUOUS'});continue;}
  const nodes=new Map(),edges=[],segSet=new Set();let duplicateSegments=0;
  for(const f of faces){const seg=[];for(let j=0;j<3;j++){let u=f.vs[j],v=f.vs[(j+1)%3];if(u>v)[u,v]=[v,u];const a=vertices[u],b=vertices[v];if((a[1]>y)===(b[1]>y))continue;
   const k=u+':'+v,t=(y-a[1])/(b[1]-a[1]);if(!nodes.has(k))nodes.set(k,{p:[a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t],adj:[]});seg.push(k);}
   if(seg.length!==2)continue;
   const k=[...seg].sort().join('|');if(segSet.has(k))duplicateSegments++;segSet.add(k);
   nodes.get(seg[0]).adj.push(seg[1]);nodes.get(seg[1]).adj.push(seg[0]);edges.push(seg);
  }
  const irregular=[...nodes.values()].filter(n=>n.adj.length!==2).length;let crossing=0,loops=0;const visited=new Set();
  for(const k of nodes.keys())if(!visited.has(k)){loops++;const stack=[k];while(stack.length){const u=stack.pop();if(visited.has(u))continue;visited.add(u);stack.push(...nodes.get(u).adj);}}
  for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){const a=edges[i],b=edges[j];if(a.some(k=>b.includes(k)))continue;const [u,v,w,q]=[...a,...b].map(k=>nodes.get(k).p);if(intersects2(u,v,w,q))crossing++;}
  sections.push({ratio,state:edges.length&&!irregular&&!duplicateSegments&&!crossing?'LOOPS_CANDIDATE':edges.length?'OPEN_OR_AMBIGUOUS':'EMPTY',segments:edges.length,irregular,duplicateSegments,crossing,loops});
 }
 const closed=!nonfinite&&!degenerate&&!duplicate&&!boundary&&!nonmanifold&&!winding&&!vertexLinkFailures&&!intersectionPairs&&!zeroVolumeComponents;
 const sectionCandidate=sections.every(s=>s.state==='LOOPS_CANDIDATE');
 const classification=nonfinite||!faces.length?'UNKNOWN':closed&&sectionCandidate?'CLOSED_TOPOLOGY_CANDIDATE':sectionCandidate?'SAMPLED_SECTION_CANDIDATE':'SURFACE_ONLY';
 return{id,triangles:triCount,vertices:vertices.length,boundary,nonmanifold,winding,degenerate,duplicate,nonfinite,components,vertexLinkFailures,zeroVolumeComponents,intersectionPairs,screenedPairs,sharedPairsSkipped,closedSections:sections.filter(s=>s.state==='LOOPS_CANDIDATE').length,classification,sections,volume:Number(volume.toFixed(6))};
}
// Known analytical fixtures: closed cube, open cube, duplicate and intersecting faces.
const cubeV=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const cubeF=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]];
const fixture=f=>analyze('fixture',Float32Array.from(f.flatMap(t=>t.flatMap(i=>cubeV[i]))),f.length);
assert.equal(fixture(cubeF).classification,'CLOSED_TOPOLOGY_CANDIDATE');
assert.equal(Math.abs(fixture(cubeF).volume),1);
assert.equal(fixture(cubeF.slice(1)).boundary,3);
assert.equal(fixture([...cubeF,cubeF[0]]).duplicate,1);
assert.equal(analyze('cross',Float32Array.from([0,0,0,2,0,0,0,2,0, .5,.5,-1,.5,.5,1,1.5,.5,0]),2).intersectionPairs,1);
const rows=[];let offset=0;
for(const [id,r] of Object.entries(idx.buildings).sort((a,b)=>a[1].byteOffset-b[1].byteOffset)){
 assert.equal(r.byteOffset,offset);assert.equal(r.byteLength,r.triangleCount*36);offset+=r.byteLength;
 rows.push(analyze(id,positions.subarray(r.byteOffset/4,(r.byteOffset+r.byteLength)/4),r.triangleCount));
}
assert.equal(offset,raw.length);assert.equal(rows.reduce((s,r)=>s+r.triangles,0),271570);
const totals={},affected={},classes={};for(const r of rows){classes[r.classification]=(classes[r.classification]||0)+1;for(const k of ['boundary','nonmanifold','winding','degenerate','duplicate','nonfinite','components','vertexLinkFailures','zeroVolumeComponents','intersectionPairs','screenedPairs','sharedPairsSkipped','closedSections']){totals[k]=(totals[k]||0)+r[k];if(['boundary','nonmanifold','winding','degenerate','duplicate','nonfinite','vertexLinkFailures','zeroVolumeComponents','intersectionPairs'].includes(k))affected[k]=(affected[k]||0)+(r[k]>0?1:0);}}
const summary={version:'V9.19-A',scope:'Original rendered data; no geometry changes; numerical candidate classification only, no certified volumes',buildings:rows.length,triangles:271570,sourceSha256:idx.sourceSha256,positionsSha256:hash,indexSha256:sha(ixBytes),classes,totals,affected,limitations:['exact Float32 vertex identity; no welding','nonadjacent triangle intersection numerical screen; shared-vertex pairs excluded; near-coplanar uncertainty','three relative-height section samples, not continuous or at verified terrain body heights','no cross-FID intersection audit','candidate classes do not authorize volume collision or interior access']};
const candRaw=fs.readFileSync(root+'/candidate-meshes.json'),cand=JSON.parse(candRaw);
assert.equal(cand.source_zip_sha256,idx.sourceSha256);
const overlay=fs.readFileSync(root+'/v9-building-overlay.mjs','utf8');
const exact=JSON.parse(overlay.match(/const exactIds\s*=\s*(\[[^\]]+\])/)[1].replaceAll("'",'"')).map(String);
const variants=cand.candidates.filter(c=>exact.includes(String(c.fid))).map(c=>{
 const [e,n,h]=idx.origin,coords=Float32Array.from(c.triangles.flatMap(t=>t.flatMap(([x,y,z])=>[x-e,z-h,-(y-n)])));
 const after=analyze(String(c.fid),coords,coords.length/9),before=rows.find(r=>r.id===String(c.fid));assert(before);
 return {fid:c.fid,before,after};
});
assert.equal(variants.length,5);assert.equal(exact.length,5);
fs.writeFileSync(out+'/v919a-variants.json',JSON.stringify({candidateSHA256:sha(candRaw),variants},null,2)+'\n');
summary.variantCount=variants.length;summary.auditFixtureChecks=5;
const csvKeys=Object.keys(rows[0]).filter(k=>k!=='sections');fs.writeFileSync(out+'/v919a-fid-audit.csv',[csvKeys.join(','),...rows.map(r=>csvKeys.map(k=>r[k]).join(','))].join('\n')+'\n');
fs.writeFileSync(out+'/v919a-fid-sections.json',JSON.stringify(rows.map(r=>({id:r.id,sections:r.sections})))+'\n');
fs.writeFileSync(out+'/v919a-summary.json',JSON.stringify(summary,null,2)+'\n');
assert.equal(sha(fs.readFileSync(root+'/render/positions.bin')),hash);
console.log(JSON.stringify(summary,null,2));
