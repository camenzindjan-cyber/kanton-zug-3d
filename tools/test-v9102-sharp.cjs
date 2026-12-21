const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');const fs=require('node:fs');
const url='http://127.0.0.1:8770';
const report={scope:'V9.10.2 iOS constant sharp canvas and deferred builds; emulated profiles, not physical FPS',profiles:[]};
const get=page=>page.evaluate(()=>{const d=document.querySelector('#status').dataset,c=document.querySelector('canvas');return {...d,width:c.width,height:c.height,pixels:c.width*c.height,cssWidth:c.clientWidth,cssHeight:c.clientHeight,deviceDpr:devicePixelRatio};});
const ready=page=>page.waitForFunction(()=>{const d=document.querySelector('#status')?.dataset;return d?.interaction==='idle'&&d.streamState==='ready'&&d.loading==='false'&&d.meshKey===d.targetKey&&!!d.lod;},{},{timeout:90000});
(async()=>{
 for(const [engine,profile] of [[chromium,'Pixel 7'],[webkit,'iPhone XR'],[webkit,'iPhone 13']]){
  const isIOS=profile.startsWith('iPhone');assert(devices[profile],'Missing device profile');const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{});const result={profile,errors:[],external:[]};report.profiles.push(result);
  try{
   const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});page.on('pageerror',e=>result.errors.push(e.message));
   await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==url){result.external.push(u.href);return r.abort();}return r.continue();});
   await page.goto(url+'/index.html');await ready(page);await page.locator('#repair-diagnosis').waitFor({state:'attached'});const before=await get(page);assert.equal(before.lod,'20');if(isIOS){assert.equal(Number(before.renderPixelRatio),Math.min(before.deviceDpr,2));assert.equal(before.width,Math.floor(before.cssWidth*Number(before.renderPixelRatio)));assert.equal(before.height,Math.floor(before.cssHeight*Number(before.renderPixelRatio)));}
   await page.evaluate(()=>{
    const c=document.querySelector('canvas'),x=Math.round(c.clientWidth/2),y=Math.round(c.clientHeight/2);const original=c.setPointerCapture;c.setPointerCapture=()=>{};
    const send=(type,id,dx)=>c.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===21,clientX:x+dx,clientY:y,buttons:type==='pointerup'||type==='pointercancel'?0:1,bubbles:true,cancelable:true}));
    window.__motionQA={send,restore:()=>{c.setPointerCapture=original;}};
    send('pointerdown',21,-40);send('pointerdown',22,40);send('pointermove',21,-105);send('pointermove',22,105);
   });
   await page.waitForFunction(expected=>{const d=document.querySelector('#status').dataset;return d.interaction==='moving'&&Number(d.renderPixelRatio)===expected&&d.streamState==='deferred';},isIOS?Number(before.renderPixelRatio):Math.min(Number(before.renderPixelRatio),.9),{timeout:30000});
   const during=await get(page);if(isIOS){assert.equal(during.pixels,before.pixels);assert.equal(during.width,before.width);assert.equal(during.height,before.height);}else assert(during.pixels<before.pixels);assert.equal(during.meshBuilds,before.meshBuilds);assert.equal(during.meshKey,before.meshKey);assert.notEqual(during.targetKey,before.targetKey);assert.equal(during.cssWidth,before.cssWidth);assert.equal(during.cssHeight,before.cssHeight);
   // Prove a held gesture cannot trigger the expensive terrain rebuild after the idle delay.
   await page.waitForTimeout(400);const held=await get(page);assert.equal(held.interaction,'moving');assert.equal(held.meshBuilds,before.meshBuilds);assert.equal(held.renderPixelRatio,during.renderPixelRatio);
   await page.evaluate(()=>{const q=window.__motionQA;q.send('pointerup',21,-105);q.send('pointerup',22,105);q.restore();delete window.__motionQA;});
   await page.waitForFunction(()=>{const d=document.querySelector('#status').dataset;return d.interaction==='idle'&&d.streamState==='ready'&&d.loading==='false'&&d.meshKey===d.targetKey&&d.lod==='10';},{},{timeout:30000});
   await page.waitForFunction(n=>Number(document.querySelector('#status').dataset.renderPixelRatio)===n,Number(before.renderPixelRatio));
   const after=await get(page);assert.equal(after.pixels,before.pixels);assert.equal(Number(after.meshBuilds),Number(before.meshBuilds)+1);assert(Number(after.cacheTiles)<=36);
   // A cancelled touch must also restore full quality without a stuck motion state.
   await page.evaluate(()=>{const c=document.querySelector('canvas'),cap=c.setPointerCapture;c.setPointerCapture=()=>{};for(const type of ['pointerdown','pointercancel'])c.dispatchEvent(new PointerEvent(type,{pointerId:31,pointerType:'touch',clientX:150,clientY:180,bubbles:true,cancelable:true}));c.setPointerCapture=cap;});
   await ready(page);await page.waitForFunction(n=>Number(document.querySelector('#status').dataset.renderPixelRatio)===n,Number(before.renderPixelRatio));
   assert.deepEqual(result.errors,[]);assert.deepEqual(result.external,[]);
   result.status='passed';result.before=before;result.during=during;result.held=held;result.after=after;result.pixelReductionPercent=(1-during.pixels/before.pixels)*100;
   console.log(profile,'PASS',JSON.stringify({idlePixels:before.pixels,movingPixels:during.pixels,pixelReductionPercent:result.pixelReductionPercent,buildsWhileHeld:Number(held.meshBuilds)-Number(before.meshBuilds),buildsAfterRelease:Number(after.meshBuilds)-Number(before.meshBuilds),deferredFrames:held.deferredFrames}));
  }catch(e){result.status='failed';result.failure=String(e);console.error(profile,e);}finally{await browser.close();}
 }
 fs.writeFileSync('v9102-sharp-report.json',JSON.stringify(report,null,2));if(report.profiles.some(p=>p.status!=='passed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
