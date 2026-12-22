import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const before=path.resolve(process.argv[2]),after=path.resolve(process.argv[3]),out=process.argv[4],load=async r=>(await import(pathToFileURL(r+'/building-collision.mjs'))).createBuildingCollision;
const A=await load(before),B=await load(after),ix=JSON.parse(fs.readFileSync(before+'/render/render-index.json')),raw=fs.readFileSync(before+'/render/positions.bin'),entries=Object.entries(ix.buildings).map(([id,r])=>({id,original:new Float32Array(raw.buffer,raw.byteOffset+r.byteOffset,r.byteLength/4)}));
const read=n=>{const b=fs.readFileSync(before+'/terrain/'+n);return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)},tiles=Array.from({length:100},(_,i)=>read(i+'.bin')),coarse=read('coarse.bin'),ci=i=>i===2499?250:i%10===0?i/10:-1;
const at=(x,y)=>{const a=ci(x),b=ci(y);return Math.fround((a>=0&&b>=0?coarse[b*251+a]:tiles[Math.floor(y/250)*10+Math.floor(x/250)][y%250*250+x%250])-ix.origin[2]);};
const h=(x,z)=>{const rx=(x+ix.origin[0]-2681001)/2,ry=(z-ix.origin[1]+1227999)/2;if(rx<0||ry<0||rx>=2499||ry>=2499)return null;const i=Math.floor(rx),j=Math.floor(ry),u=rx-i,v=ry-j,a=at(i,j),b=at(i,j+1),c=at(i+1,j),d=at(i+1,j+1);return u+v<=1?a*(1-u-v)+b*v+c*u:b*(1-u)+c*(1-v)+d*(u+v-1);};
const a=A(entries),b=B(entries),baseFields=['indexed','cells','queries','blocks','terrainBlocks','sweeps','sweepBlocks','lastSweepFID','volumeBlocks'];
const compareStats=()=>{const s=a.stats(),t=b.stats();for(const k of baseFields)assert.equal(s[k],t[k],k);assert(t.topologyChecks<=t.sectionScans&&t.stationarySweeps<=t.sweeps);};
const tests={walk:[],wall:[],near:[],stationary:[],classification:[]};
for(const [x,z] of [[52,-60],[32,-76],[-.30692834349841425,31.50862642443404],[-1505.866,1029.057],[1050.5248,1447.0159],[971.4333,878.3436]])for(const len of [1,3,10])for(const angle of [0,.5,1,2,3,4,5,6])tests.walk.push(c=>c.move(x,z,len*Math.cos(angle),len*Math.sin(angle),h));
for(let i=0;i<64;i++)tests.wall.push(c=>c.move(-.30692834349841425,31.50862642443404,1.133429772273129,2.7776495371671506,h));
let seed=91903;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sorted=[...entries].sort((a,b)=>b.original.length-a.original.length);
for(const {original:p} of [...sorted.slice(0,80),...entries.filter((_,i)=>i%31===0)]){
 const i=9*Math.floor(rand()*p.length/9),x=(p[i]+p[i+3]+p[i+6])/3,y=(p[i+1]+p[i+4]+p[i+7])/3,z=(p[i+2]+p[i+5]+p[i+8])/3;
 for(const r of [.295,.5,1.2]){const start=[x+1,y+.5,z+1],end=[x-1,y-.5,z-1];tests.near.push(c=>c.sweep(start,end,r));const pos=[x+rand()-.5,y+rand()-.5,z+rand()-.5];tests.stationary.push(c=>c.sweep(pos,pos,r));}
 tests.classification.push(c=>c.safe(x+1,z+1,()=>y-1.03,true),c=>c.safe(x-.7,z-.7,()=>y-1.03,true));
}
const timings={};let equal=0;for(const [name,cases] of Object.entries(tests)){
 // Warm both implementations and check exact result before timing.
 for(const f of cases){assert.deepEqual(f(a),f(b));equal++;}compareStats();
 const ta=[],tb=[];for(let round=0;round<5;round++)for(const f of cases){let x,y,t;if(round%2){t=performance.now();y=f(b);tb.push(performance.now()-t);t=performance.now();x=f(a);ta.push(performance.now()-t);}else{t=performance.now();x=f(a);ta.push(performance.now()-t);t=performance.now();y=f(b);tb.push(performance.now()-t);}assert.deepEqual(x,y);equal++;}
 compareStats();const summary=t=>{t.sort((a,b)=>a-b);return {count:t.length,p50:t[Math.floor(t.length*.5)],p95:t[Math.floor(t.length*.95)],total:t.reduce((a,b)=>a+b,0)};};timings[name]={baseline:summary(ta),candidate:summary(tb)};
}
// Profile swaps and in-place geometry is not the overlay contract; new buffer identity must invalidate.
let active=Float32Array.from([0,0,-2,0,4,-2,0,4,2]);const entries2=[{id:'profile',original:active,current:()=>active}],pa=A(entries2),pb=B(entries2);
for(let i=0;i<20;i++){assert.equal(pa.sweep([-1,1,0],[1,1,0]),pb.sweep([-1,1,0],[1,1,0]));active=i%2?entries2[0].original:new Float32Array();equal++;}
const report={environment:process.version,scope:'Paired Node timing; warm caches; native 2m terrain and real FIDs; not iPhone FPS',exactComparisons:equal,timings,baselineStats:a.stats(),candidateStats:b.stats()};fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
