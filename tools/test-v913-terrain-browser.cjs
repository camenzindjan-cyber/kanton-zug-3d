const {chromium,webkit,devices}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');
const report={scope:'Actual WebGL draw submissions at matching camera poses on baseline V9.12 and terrain V9.13, emulated browser profiles; not physical FPS',profiles:[]};
const stable=page=>page.waitForFunction(()=>{const d=document.querySelector('#status')?.dataset;return d?.interaction==='idle'&&d.streamState==='ready'&&d.loading==='false'&&d.meshKey===d.targetKey&&!!d.lod;},{},{timeout:90000});
async function observe(page){await page.evaluate(async()=>{
 const T=await import('/vendor/three/build/three.module.js');
 let count=0,triangles=0,draws=0;
 const before=T.Scene.prototype.onBeforeRender,after=T.Scene.prototype.onAfterRender,meshBefore=T.Mesh.prototype.onBeforeRender;
 T.Scene.prototype.onBeforeRender=function(...a){triangles=draws=0;return before.apply(this,a);};
 T.Mesh.prototype.onBeforeRender=function(...a){const [renderer,scene,camera,geometry,material]=a;if(material.color?.getHex()===0x82966f){triangles+=(geometry.index?.count??geometry.attributes.position.count)/3;draws++;}return meshBefore.apply(this,a);};
 T.Scene.prototype.onAfterRender=function(renderer,scene,camera,...rest){const v=after.call(this,renderer,scene,camera,...rest);window.__cullQA={frame:++count,terrainTriangles:triangles,terrainDrawCalls:draws,totalTriangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),canvasPixels:renderer.domElement.width*renderer.domElement.height};return v;};
 });}
async function frame(page){const n=await page.evaluate(()=>window.__cullQA?.frame??0);await page.evaluate(()=>window.dispatchEvent(new Event('resize')));await page.waitForFunction(n=>window.__cullQA?.frame>n,n,{timeout:30000});return page.evaluate(()=>({...window.__cullQA,lod:document.querySelector('#status').dataset.lod}));}
async function pinch(page){await page.evaluate(()=>{
 const c=document.querySelector('canvas'),x=Math.round(c.clientWidth/2),y=Math.round(c.clientHeight/2),cap=c.setPointerCapture;c.setPointerCapture=()=>{};
 const send=(type,id,dx)=>c.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===21,clientX:x+dx,clientY:y,buttons:type==='pointerup'?0:1,bubbles:true,cancelable:true}));
 try{send('pointerdown',21,-40);send('pointerdown',22,40);send('pointermove',21,-105);send('pointermove',22,105);send('pointerup',21,-105);send('pointerup',22,105);}finally{c.setPointerCapture=cap;}
 });}
async function run(browser,profile,url){
 const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
 try{
  await page.goto(url+'/index.html');await stable(page);await page.locator('#repair-diagnosis').waitFor({state:'attached'});await observe(page);
  const poses=[await frame(page)];
  for(const lod of ['10','4','2','2','2','2','2']){await pinch(page);await page.waitForFunction(n=>{const d=document.querySelector('#status').dataset;return d.interaction==='idle'&&d.streamState==='ready'&&d.loading==='false'&&d.meshKey===d.targetKey&&d.lod===n;},lod,{timeout:30000});poses.push(await frame(page));}
  await page.evaluate(()=>{const c=document.querySelector('canvas'),x=Math.round(c.clientWidth/2),y=Math.round(c.clientHeight/2),cap=c.setPointerCapture;c.setPointerCapture=()=>{};try{for(const [type,dx] of [['pointerdown',0],['pointermove',35],['pointerup',35]])c.dispatchEvent(new PointerEvent(type,{pointerId:31,pointerType:'touch',isPrimary:true,clientX:x+dx,clientY:y,buttons:type==='pointerup'?0:1,bubbles:true,cancelable:true}));}finally{c.setPointerCapture=cap;}});
  await stable(page);poses.push(await frame(page));
  assert(Math.hypot(...poses.at(-1).camera.map((v,i)=>v-poses.at(-2).camera[i]))>0.01,'near tilt/pan camera must respond');
  assert.deepEqual(errors,[]);return poses;
 }finally{await page.close();}
}
(async()=>{
 for(const [engine,profile] of [[chromium,'Desktop Chrome'],[webkit,'iPhone XR']]){
  const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{});const result={profile};report.profiles.push(result);
  try{
   const base=await run(browser,profile,'http://127.0.0.1:8772'),candidate=await run(browser,profile,'http://127.0.0.1:8770');
   result.comparison=base.map((b,i)=>{const a=candidate[i];assert.equal(a.lod,b.lod);assert.equal(a.canvasPixels,b.canvasPixels);
    for(const [x,y] of [[a.camera,b.camera],[a.quaternion,b.quaternion]])assert(Math.hypot(...x.map((v,j)=>v-y[j]))<1e-5);
    assert(a.terrainTriangles<=b.terrainTriangles);
    if(i>=4)assert(a.terrainTriangles<b.terrainTriangles,'near view must cull terrain work');
    return{lod:a.lod,baseline:b,spatial:a,triangleReductionPercent:(1-a.terrainTriangles/b.terrainTriangles)*100};});
   result.status='passed';console.log(profile,'PASS',JSON.stringify(result.comparison.map(x=>({lod:x.lod,base:x.baseline.terrainTriangles,spatial:x.spatial.terrainTriangles,reduction:x.triangleReductionPercent,draws:x.spatial.terrainDrawCalls}))));
  }catch(e){result.status='failed';result.failure=String(e);console.error(profile,e);}finally{await browser.close();}
 }
 fs.writeFileSync('v913-terrain-culling-report.json',JSON.stringify(report,null,2));if(report.profiles.some(p=>p.status!=='passed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
