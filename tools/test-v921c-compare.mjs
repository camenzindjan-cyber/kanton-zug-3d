import fs from 'node:fs';import assert from 'node:assert/strict';
const [before,after,out]=process.argv.slice(2).map(String);
const a=JSON.parse(fs.readFileSync(before)),b=JSON.parse(fs.readFileSync(after));
assert.equal(a.rows.length,3459);assert.equal(b.rows.length,3459);
const newGaps=[],removedGaps=[],changed=[];
const id=w=>[w.x,w.z].join(',');
for(let i=0;i<a.rows.length;i++){
 const x=a.rows[i],y=b.rows[i];assert.equal(x.fid,y.fid);assert.deepEqual(x.native,y.native);assert.equal(x.local.samples,y.local.samples);assert.equal(x.local.nativeAbove,y.local.nativeAbove);
 assert.equal(x.overview.classification,y.overview.classification);
 const old=new Set(x.local.overviewOnlyWitnesses.map(id)),now=new Set(y.local.overviewOnlyWitnesses.map(id));
 for(const w of y.local.overviewOnlyWitnesses)if(!old.has(id(w)))newGaps.push({fid:y.fid,...w});
 for(const w of x.local.overviewOnlyWitnesses)if(!now.has(id(w)))removedGaps.push({fid:x.fid,...w});
 if(JSON.stringify(x.overview)!==JSON.stringify(y.overview)||JSON.stringify(x.local)!==JSON.stringify(y.local))changed.push(x.fid);
}
assert.equal(a.summary.centersVerified,2501);assert.equal(b.summary.centersVerified,2501);assert.equal(newGaps.length,0);assert.equal(removedGaps.length,7);assert(removedGaps.every(w=>['1324','2794','3069'].includes(w.fid)));assert.equal(b.summary.lowerEnvelope.overviewOnlyAboveSamples,0);
const result={buildingsNativeUnchanged:3459,newOverviewOnlyGaps:newGaps,removedOverviewOnlyGaps:removedGaps,changedFids:changed,remainingOverviewOnlyAboveSamples:0};
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
