const {chromium,webkit,devices}=require('playwright');const assert=require('node:assert/strict'),fs=require('node:fs');
const before='http://127.0.0.1:8775',after='http://127.0.0.1:8770',report=[];
const ready=p=>p.waitForFunction(()=>{const d=document.querySelector('#status')?.dataset;return d?.interaction==='idle'&&d.streamState==='ready'&&d.loading==='false'&&d.meshKey===d.targetKey&&!!d.lod;},{},{timeout:90000});
async function measure(browser,profile,url){
 const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await page.goto(url+'/index.html');await ready(page);
 const collision=await page.evaluate(async()=>{
  const {createBuildingCollision}=await import('/building-collision.mjs'),{TerrainStore,loadOverviewCenters}=await import('/v8-streaming.mjs'),{terrainHeightSampler}=await import('/near-camera.mjs');
  const ix=await (await fetch('/render/render-index.json')).json(),raw=await (await fetch('/render/positions.bin')).arrayBuffer(),entries=Object.entries(ix.buildings).map(([id,r])=>({id,original:new Float32Array(raw,r.byteOffset,r.byteLength/4)})),c=createBuildingCollision(entries);
  const read=async n=>new Float32Array(await (await fetch('/terrain/'+n)).arrayBuffer()),ov=await loadOverviewCenters('/terrain/overview-centers.bin'),store=new TerrainStore(await read('coarse.bin'),id=>read(id+'.bin'),36,ov.centers),h=terrainHeightSampler(await store.build(ix.origin,1240,1240,80),ix.origin,ov.centers);
  const x=-.30692834349841425,z=31.50862642443404,dx=1.133429772273129,dz=2.7776495371671506;
  const fixtures=[c=>c.move(x,z,dx,dz,h),c=>c.move(52,-60,3,0,h),c=>c.move(32,-76,0,1,h)];for(let i=0;i<20;i++)for(const f of fixtures)f(c);
  const batches=[],outputs=fixtures.map(f=>f(c));for(let i=0;i<10;i++){const t=performance.now();for(let j=0;j<20;j++)for(const f of fixtures)f(c);batches.push(performance.now()-t);}
  const d=c.stats();return {outputs,batches,stats:d,heapBytes:performance.memory?.usedJSHeapSize??null};
 });
 // Real application, actual pointer events. Observe render camera without changing it.
 await page.evaluate(async()=>{const T=await import('/vendor/three/build/three.module.js'),original=T.Scene.prototype.onAfterRender;T.Scene.prototype.onAfterRender=function(renderer,scene,camera,...rest){window.__perfQA={camera,renderer};return original.call(this,renderer,scene,camera,...rest);};window.dispatchEvent(new Event('resize'));});await page.waitForFunction(()=>!!window.__perfQA);
 for(let i=0;i<15;i++){const mode=await page.locator('#status').getAttribute('data-camera-mode');if(mode==='ground')break;const frameBefore=await page.evaluate(()=>{const c=document.querySelector('canvas'),x=Math.round(c.clientWidth/2),y=Math.round(c.clientHeight/2),cap=c.setPointerCapture;c.setPointerCapture=()=>{};const e=(type,id,dx)=>c.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:id,isPrimary:id===21,clientX:x+dx,clientY:y,bubbles:true,cancelable:true,buttons:type==='pointerup'?0:1}));try{e('pointerdown',21,-40);e('pointerdown',22,40);e('pointermove',21,-105);e('pointermove',22,105);e('pointerup',21,-105);e('pointerup',22,105);}finally{c.setPointerCapture=cap;}return Number(document.querySelector('#status').dataset.renderCount);});await page.waitForFunction(n=>Number(document.querySelector('#status').dataset.renderCount)>n,frameBefore,{timeout:30000});await ready(page);}
 assert.equal(await page.locator('#status').getAttribute('data-camera-mode'),'ground');
 const actual=await page.evaluate(async()=>{
  const c=document.querySelector('canvas'),d=document.querySelector('#status').dataset,x=c.clientWidth/2,y=c.clientHeight/2,cap=c.setPointerCapture;c.setPointerCapture=()=>{};
  const e=(type,dy)=>c.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:21,clientX:x,clientY:y+dy,bubbles:true,cancelable:true,buttons:type==='pointerup'?0:1}));
  const initial=window.__perfQA.camera.position.toArray(),renderStart=Number(d.renderCount),frameIntervals=[],handlerTimes=[],ratios=[];let last=performance.now(),dy=0;
  try{e('pointerdown',0);for(let i=0;i<32;i++){await new Promise(requestAnimationFrame);const now=performance.now();frameIntervals.push(now-last);last=now;dy+=i<16?2:-2;const t=performance.now();e('pointermove',dy);handlerTimes.push(performance.now()-t);ratios.push(Number(d.renderPixelRatio));}e('pointerup',dy);await new Promise(requestAnimationFrame);}finally{c.setPointerCapture=cap;}
  return {initial,final:window.__perfQA.camera.position.toArray(),frames:Number(d.renderCount)-renderStart,frameIntervals,handlerTimes,ratios,canvas:[c.width,c.height],heapBytes:performance.memory?.usedJSHeapSize??null};
 });await ready(page);assert(actual.frames>0);assert.deepEqual(errors,[]);return {collision,actual};
 }finally{await page.close();}
}
(async()=>{for(const [engine,profile] of [[chromium,'Desktop Chrome'],[chromium,'Pixel 7'],[webkit,'iPhone XR']]){
 const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{});const result={profile};report.push(result);
 try{result.baseline=await measure(browser,profile,before);result.candidate=await measure(browser,profile,after);
 assert.deepEqual(result.baseline.collision.outputs,result.candidate.collision.outputs);for(const k of ['queries','blocks','terrainBlocks','sweeps','sweepBlocks','volumeBlocks'])assert.equal(result.baseline.collision.stats[k],result.candidate.collision.stats[k],k);
 for(const k of ['initial','final'])assert(Math.hypot(...result.baseline.actual[k].map((v,i)=>v-result.candidate.actual[k][i]))<.01,JSON.stringify({field:k,baseline:result.baseline.actual[k],candidate:result.candidate.actual[k]}));
 assert.deepEqual(result.baseline.actual.canvas,result.candidate.actual.canvas);assert.deepEqual([...new Set(result.baseline.actual.ratios)].sort(),[...new Set(result.candidate.actual.ratios)].sort());
 result.status='PASS';console.log(profile,'matched physics and canvas; software-runner timing',JSON.stringify({baseline:result.baseline.collision.batches,candidate:result.candidate.collision.batches,frames:[result.baseline.actual.frames,result.candidate.actual.frames]}));
 }catch(e){result.status='FAIL';result.error=String(e);console.error(profile,e);}finally{await browser.close();}
 }fs.writeFileSync('v919c-browser-performance.json',JSON.stringify({scope:'Software browser runner timings, not physical phone FPS or RAM. Optional Chromium JS heap only.',profiles:report},null,2));if(report.some(r=>r.status!=='PASS'))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
