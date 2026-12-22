// Derive a repair-candidate register from the verified screening report, no source edits.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const [root,out]=process.argv.slice(2),summary=JSON.parse(await readFile(join(root,'summary.json'))),rows=JSON.parse(await readFile(join(root,'lower-envelope.json'))),limit=.25;
assert.equal(summary.version,'V9.25-I-A');assert.equal(summary.screeningOnly,true);assert.equal(summary.sourceModified,false);assert.equal(summary.objects,24708);assert.equal(rows.length,summary.objects);
const ids=new Set(),candidates=[],counts={allSampledLowerVerticesAbove:0,partialAbove:0,aboveAndBelow:0,allSampledLowerVerticesBelow:0,partialBelow:0,withinBand:0,incomplete:0,overviewOnlyAbove:0,nativeOnlyAbove:0};
let total=0,nativeAbove=0,nativeBelow=0,overviewAbove=0;
for(const r of rows){
 const id=JSON.stringify([r.tile,r.fid]);assert.ok(!ids.has(id));ids.add(id);total+=r.probes;
 assert.ok(r.probes>0&&r.nativeValid<=r.probes&&r.overviewValid<=r.probes);
 if(r.nativeValid!==r.probes||r.overviewValid!==r.probes){counts.incomplete++;continue}
 for(const v of [r.minNative,r.maxNative,r.minOverview,r.maxOverview])assert.ok(Number.isFinite(v));assert.ok(r.minNative<=r.maxNative&&r.minOverview<=r.maxOverview);
 const above=r.maxNative>limit,below=r.minNative< -limit,ov=r.maxOverview>limit;
 assert.equal(r.above,above);assert.equal(r.below,below);nativeAbove+=+above;nativeBelow+=+below;overviewAbove+=+ov;
 let type;
 if(r.minNative>limit)type='allSampledLowerVerticesAbove';
 else if(above&&below)type='aboveAndBelow';
 else if(above)type='partialAbove';
 else if(r.maxNative< -limit)type='allSampledLowerVerticesBelow';
 else if(below)type='partialBelow';
 else type='withinBand';
 counts[type]++;
 if(ov&&!above)counts.overviewOnlyAbove++;if(above&&!ov)counts.nativeOnlyAbove++;
 if(above||ov)candidates.push({tile:r.tile,fid:r.fid,wkbSha256:r.wkbSha256,scope:r.scope,probes:r.probes,minNative:r.minNative,maxNative:r.maxNative,minOverview:r.minOverview,maxOverview:r.maxOverview,type,overviewOnlyAbove:ov&&!above})
}
assert.equal(total,summary.probeCount);assert.equal(nativeAbove,summary.nativeAbove);assert.equal(nativeBelow,summary.nativeBelow);assert.equal(overviewAbove,summary.overviewAbove);
assert.equal(Object.entries(counts).filter(([k])=>!['overviewOnlyAbove','nativeOnlyAbove'].includes(k)).reduce((n,[,v])=>n+v,0),summary.objects);
candidates.sort((a,b)=>Number(b.type==='allSampledLowerVerticesAbove')-Number(a.type==='allSampledLowerVerticesAbove')||b.maxNative-a.maxNative);
const report={version:'V9.25-I-A.1',sourceRunId:51122934101,objects:rows.length,probeCount:total,thresholdM:limit,counts,candidates:candidates.length,sourceModified:false,releaseAllowed:false,screeningOnly:true,interpretation:'All means all sampled lower-envelope vertices, not footprint or entire building. Negative heights can represent subsurface base. No automatic repair.'};
await mkdir(out,{recursive:true});await writeFile(join(out,'summary.json'),JSON.stringify(report,null,2)+'\n');await writeFile(join(out,'candidates.json'),JSON.stringify(candidates,null,2)+'\n');console.log(JSON.stringify(report,null,2))
