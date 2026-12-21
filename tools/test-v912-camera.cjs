const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url='http://127.0.0.1:8770';
const report={scope:'V9.12 locked two-contact tilt and adaptive mobile interaction; emulated mobile browsers on GitHub runner, synthetic PointerEvents with capture shim and Chromium trusted CDP touch, not physical device benchmarks',profiles:[]};
const stable=page=>page.waitForFunction(()=>{const d=document.querySelector('#status')?.dataset;return d?.interaction==='idle'&&d?.streamState==='ready'&&d.loading==='false'&&d.meshKey===d.targetKey&&!!d.lod;},{},{timeout:90000});
const data=page=>page.locator('#status').evaluate(e=>({...e.dataset}));
const snap=page=>page.evaluate(()=>window.__qaCamera);
const delta=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const near=(a,b,t=1e-5)=>delta(a,b)<t;
function budget(d){assert(Number(d.cacheTiles)<=36&&Number(d.cacheBytes)<=9000000);assert.equal(d.meshKey,d.targetKey);assert([2,4,10,20].includes(Number(d.lod)));}
async function observer(page){
 await page.evaluate(async()=>{
  // Diagnostic-only observation, no camera or rendering values altered.
  const T=await import('/vendor/three/build/three.module.js');
  const orig=T.PerspectiveCamera.prototype.updateMatrixWorld;
  T.PerspectiveCamera.prototype.updateMatrixWorld=function(...args){
   const value=orig.apply(this,args);
   window.__qaCamera={position:this.position.toArray(),quaternion:this.quaternion.toArray(),direction:new T.Vector3(0,0,-1).applyQuaternion(this.quaternion).toArray()};
   return value;
  };
  window.dispatchEvent(new Event('resize'));
 });
 await page.waitForFunction(()=>!!window.__qaCamera);
}
async function synthetic(page,kind){
 return page.evaluate(kind=>{
  const c=document.querySelector('canvas'),x=Math.round(c.clientWidth/2),y=Math.round(c.clientHeight/2);
  const capture=c.setPointerCapture;
  // DispatchEvent cannot establish native capture; preserve normal trusted capture outside this call.
  c.setPointerCapture=id=>{};
  const send=(type,id,dx,dy)=>c.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===21,clientX:x+dx,clientY:y+dy,buttons:type==='pointerup'||type==='pointercancel'?0:1,bubbles:true,cancelable:true}));
  const down=(id,dx,dy)=>send('pointerdown',id,dx,dy),move=(id,dx,dy)=>send('pointermove',id,dx,dy),up=(id,dx,dy)=>send('pointerup',id,dx,dy);
  try{
   if(kind==='pan'){down(21,0,0);move(21,35,12);up(21,35,12);}
   else if(kind==='pinch'){down(21,-40,0);down(22,40,0);move(21,-105,0);move(22,105,0);up(21,-105,0);up(22,105,0);}
   else if(kind==='out'){down(21,-105,0);down(22,105,0);move(21,-40,0);move(22,40,0);up(21,-40,0);up(22,40,0);}
   else if(kind==='rotate'){down(21,-65,0);down(22,65,0);move(21,-50,-42);move(22,50,42);up(21,-50,-42);up(22,50,42);}
   else if(kind.startsWith('tilt-')){const [,stepText,dirText]=kind.split('-'),step=Number(stepText),dir=dirText==='up'?-1:1;down(21,-65,0);down(22,65,0);for(let i=step;i<=60;i+=step){move(21,-65,dir*i);move(22,65,dir*i);}up(21,-65,dir*60);up(22,65,dir*60);}
   else if(kind==='tilt'){down(21,-65,0);down(22,65,0);for(let i=1;i<=25;i++){move(21,-65,i);move(22,65,i);}up(21,-65,25);up(22,65,25);}
   else if(kind==='cancel'){down(21,0,0);send('pointercancel',21,0,0);move(21,70,0);up(21,70,0);}
   else if(kind==='doubletap'){down(21,0,0);up(21,0,0);down(21,0,0);up(21,0,0);}
  }finally{c.setPointerCapture=capture;}
  // Counter sampled in the same event-loop task as the last input.
  return Number(document.querySelector('#status').dataset.renderCount);
 },kind);
}
async function gesture(page,kind){
 const before=await data(page),camera=await snap(page),t=Date.now();const postDispatchFrame=await synthetic(page,kind);
 try{
  // A queued frame may finish between the pre-gesture read and actual input.
  if(kind!=='cancel')await page.waitForFunction(n=>Number(document.querySelector('#status').dataset.renderCount)>n,postDispatchFrame,{timeout:30000});
  // Require the exact expected LOD, not a ready mesh from the previous target.
  const expected=kind==='pinch'?({20:10,10:4,4:2}[before.lod]):kind==='out'?({2:4,4:10,10:20}[before.lod]):kind==='doubletap'?10:undefined;
  if(expected!==undefined)await page.waitForFunction(n=>{const d=document.querySelector('#status').dataset;return Number(d.lod)===n&&d.meshKey===d.targetKey&&d.loading==='false'&&d.streamState==='ready';},expected,{timeout:30000});
  await stable(page);const after=await data(page);budget(after);
  return {kind,elapsedMs:Date.now()-t,before,after,postDispatchFrame,cameraBefore:camera,cameraAfter:await snap(page)};
 }catch(e){console.error('Gesture readiness failure',JSON.stringify({kind,before,postDispatchFrame,after:await data(page),cameraBefore:camera,cameraAfter:await snap(page)}));throw e;}
}
async function cdpPinch(page){
 const session=await page.context().newCDPSession(page);const size=await page.locator('canvas').boundingBox(),x=size.width/2,y=size.height/2;
 const send=(type,span)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x-span,y,id:1},{x:x+span,y,id:2}]});
 await send('touchStart',40);for(const span of [55,70,85,105]){await send('touchMove',span);await page.waitForTimeout(25);}await send('touchEnd',0);await session.detach();
}
async function run(engine,profile){
 const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']}: {});
 const result={profile,browserVersion:browser.version(),gestures:[],errors:[],external:[]};report.profiles.push(result);
 try{
  const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});
  page.on('pageerror',e=>result.errors.push(e.message));
  let failTiles=false;
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==url){result.external.push(u.href);return r.abort();}if(failTiles&&/^\/terrain\/\d+\.bin$/.test(u.pathname))return r.fulfill({status:503,body:''});return r.continue();});
  async function start(){const t=Date.now();await page.goto(url+'/index.html');await stable(page);await page.locator('#repair-diagnosis').waitFor({state:'attached'});return Date.now()-t;}
  result.readyMs=await start();result.initial=await data(page);budget(result.initial);assert.equal(result.initial.lod,'20');
  await observer(page);
  let g=await gesture(page,'pan');result.gestures.push(g);assert(delta(g.cameraBefore.position,g.cameraAfter.position)>1);assert(near(g.cameraBefore.direction,g.cameraAfter.direction,1e-5));assert.notEqual(g.before.targetKey,g.after.targetKey);assert.equal(g.after.meshBuilds,g.before.meshBuilds,'far pan must avoid geometry rebuild');assert(Number(g.after.meshReuses)>Number(g.before.meshReuses),'far pan must reuse exact axes');
  g=await gesture(page,'rotate');result.gestures.push(g);assert(delta(g.cameraBefore.direction,g.cameraAfter.direction)>.03);
  g=await gesture(page,'tilt');result.gestures.push(g);assert(Math.abs(g.cameraBefore.direction[1]-g.cameraAfter.direction[1])>.02);
  // Larger asynchronous pointer jumps used to pan instead of tilt on a physical iPhone.
  for(const kind of ['tilt-12-up','tilt-30-down','tilt-60-up']){
   await start();await observer(page);g=await gesture(page,kind);result.gestures.push(g);
   const radius=Math.hypot(...g.cameraBefore.position);
   const pivot=c=>c.position.map((v,i)=>v+c.direction[i]*radius);
   assert(delta(pivot(g.cameraBefore),pivot(g.cameraAfter))<1e-4,'tilt must hold camera pivot');
   assert(Math.abs(Math.hypot(...g.cameraAfter.position)-radius)<1e-4,'tilt must hold orbit radius');
   assert(Math.abs(g.cameraBefore.direction[1]-g.cameraAfter.direction[1])>.05,'tilt must change pitch');
   assert.equal(g.before.targetKey,g.after.targetKey);assert.equal(g.before.lod,g.after.lod);assert.equal(g.before.meshBuilds,g.after.meshBuilds);
  }
  // Reload to reset camera for a predictable full LOD ladder.
  await start();await observer(page);
  for(let i=0;i<3;i++){g=await gesture(page,'pinch');result.gestures.push(g);assert(Number(g.after.lod)<Number(g.before.lod));assert(Number(g.after.meshBuilds)>Number(g.before.meshBuilds),'zoom across LOD must rebuild');}
  assert.equal(g.after.lod,'2');
  for(let i=0;i<3;i++){g=await gesture(page,'out');result.gestures.push(g);assert(Number(g.after.lod)>Number(g.before.lod));}
  assert.equal(g.after.lod,'20');
  g=await gesture(page,'doubletap');result.gestures.push(g);assert(Number(g.after.lod)<20);
  g=await gesture(page,'cancel');result.gestures.push(g);assert(near(g.cameraBefore.position,g.cameraAfter.position));
  assert.deepEqual(await page.evaluate(()=>[scrollX,scrollY]),[0,0]);
  if(engine===chromium){await start();const prior=await data(page);await cdpPinch(page);await page.waitForFunction(n=>Number(document.querySelector('#status').dataset.lod)<n,Number(prior.lod));await stable(page);result.trustedPinch=await data(page);budget(result.trustedPinch);}
  // Exercise real streaming failure and retry with no changes to package or cache implementation.
  await start();const prior=await data(page);failTiles=true;await synthetic(page,'pinch');
  await page.waitForSelector('#status[data-stream-state=blocked]',{timeout:30000});
  const blocked=await data(page);assert.equal(blocked.meshKey,prior.meshKey);assert(Number(blocked.loadFailures)>0);assert.equal(await page.locator('#retry').isVisible(),true);
  failTiles=false;await page.locator('#retry').click();await stable(page);result.recovery={before:prior,blocked,after:await data(page)};budget(result.recovery.after);assert.notEqual(result.recovery.after.meshKey,prior.meshKey);
  // Measure actual renderer invocation cadence during a fixed scripted interaction.
  const perfBefore=await data(page),t=Date.now();
  for(let i=0;i<20;i++){await synthetic(page,'pan');await page.waitForTimeout(50);}
  await stable(page);const perfAfter=await data(page),seconds=(Date.now()-t)/1000;
  result.performance={interactionSeconds:seconds,renderInvocations:Number(perfAfter.renderCount)-Number(perfBefore.renderCount),renderInvocationsPerSecond:(Number(perfAfter.renderCount)-Number(perfBefore.renderCount))/seconds,jsHeapUsedBytes:await page.evaluate(()=>performance.memory?.usedJSHeapSize??null),final:perfAfter};
  budget(perfAfter);assert(result.performance.renderInvocations>0);
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.external,[]);
  result.status='passed';console.log(profile,'PASS gesture, LOD, retry, cache tests',JSON.stringify({readyMs:result.readyMs,performance:result.performance,initial:result.initial}));
 }catch(e){result.status='failed';result.failure=String(e);console.error(profile,e);}
 finally{await browser.close();}
}
(async()=>{await run(chromium,'Pixel 7');await run(webkit,'iPhone 13');fs.writeFileSync('v912-camera-stream-report.json',JSON.stringify(report,null,2));if(report.profiles.some(x=>x.status!=='passed'))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});

