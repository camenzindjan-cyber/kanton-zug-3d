const {chromium,webkit,devices}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.ZUG3D_TEST_URL||'http://127.0.0.1:8770/embed/',out=process.argv[2]||'artifacts/v925h';fs.mkdirSync(out,{recursive:true});
const report={version:'V9.25-H',scope:'Actual canton terrain, Chromium desktop and WebKit iPhone emulation; software/headless WebGL, no physical device performance or building collision claim',profiles:[],releaseAllowed:false};
(async()=>{try{for(const [engine,name,profile] of [[chromium,'Chromium desktop','Desktop Chrome'],[webkit,'WebKit iPhone emulation','iPhone XR']]){
 const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{});const r={name,errors:[],requestFailures:[]};report.profiles.push(r);
 try{
  const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});page.on('pageerror',e=>r.errors.push(e.message));page.on('requestfailed',q=>r.requestFailures.push(q.url()+' '+q.failure()?.errorText));
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  await page.goto(base+'index.html',{timeout:120000});await page.waitForFunction(()=>document.querySelector('#status').dataset.ready==='true'||document.querySelector('#status').dataset.error,null,{timeout:120000});
  assert.equal(await page.locator('#status').getAttribute('data-error'),null);
  r.start=await page.evaluate(()=>{const h=window.zug3dH;h.render();return h.stats});assert.equal(r.start.meshes,26);assert.ok(r.start.calls>0&&r.start.calls<=26);assert.ok(r.start.triangles>0);
  // Test visible pixel colour via actual render target: front-facing terrain with lighting.
  r.pixels=await page.evaluate(async()=>{const T=await import('./vendor/three/build/three.module.js'),h=window.zug3dH,rt=new T.WebGLRenderTarget(96,96),buf=new Uint8Array(96*96*4);h.renderer.setRenderTarget(rt);h.renderer.render(h.scene,h.camera);h.renderer.readRenderTargetPixels(rt,0,0,96,96,buf);h.renderer.setRenderTarget(null);rt.dispose();let terrain=0;for(let i=0;i<buf.length;i+=4)if(buf[i+1]>buf[i]&&buf[i+1]>buf[i+2])terrain++;return {terrain,total:96*96}});
  assert.ok(r.pixels.terrain>5,'No rendered terrain pixels');await page.screenshot({path:out+'/'+name.replace(/ /g,'-')+'-overview.png'});
  r.transitions=await page.evaluate(async()=>{
   const h=window.zug3dH,keys=[...h.adapter.tiles.keys()].sort(),k=keys[Math.floor(keys.length/2)],adj=h.adapter.tiles.get(k).neighbors.east??h.adapter.tiles.get(k).neighbors.south;
   const focus=(key,distance=40)=>{const r=h.adapter.tiles.get(key);return {x:r.sampleOriginEN[0]-2683500+500,z:1225500-r.sampleOriginEN[1]+500,distance}};
   const a=focus(k);h.setView(a.x,a.z,100);const first=await h.focus(a);h.render();const afterFirst=h.stats;
   const previous=h.stream.current,live=[...h.bridge.meshes.values()];const orig=h.bridge.preflight.bind(h.bridge);h.bridge.preflight=staged=>{orig(staged);throw Error('injected staging rejection after offscreen upload')};
   const b=focus(adj);const failed=await h.focus(b);h.bridge.preflight=orig;const preserved=previous===h.stream.current&&live.every(m=>[...h.bridge.meshes.values()].includes(m));
   const next=await h.focus(b);h.setView(b.x,b.z,120);h.render();const afterSecond=h.stats;
   const reset=await h.focus({...b,distance:5000});h.render();const afterReset=h.stats;return {first,afterFirst,failed,preserved,next,afterSecond,reset,afterReset,focus:b};
  });
  assert.equal(r.transitions.first.status,'committed',JSON.stringify(r.transitions.first));assert.equal(r.transitions.failed.status,'error');assert.ok(r.transitions.preserved);assert.equal(r.transitions.next.status,'committed');assert.equal(r.transitions.reset.status,'committed');assert.equal(r.transitions.afterReset.meshes,26);assert.ok(r.transitions.afterSecond.disposed>0);assert.ok(r.transitions.afterSecond.calls<r.transitions.afterSecond.meshes,'No spatial frustum culling');
  // Actual existing near-camera module on the newly streamed terrain. No collision module yet.
  r.camera=await page.evaluate(async f=>{const h=window.zug3dH;h.setView(f.x,f.z,120);await h.focus(f);const zoom=h.near.zoom(.1);const nearMode=h.near.mode;for(let i=0;i<8&&h.near.mode!=='ground';i++)h.near.zoom(.55);const groundMode=h.near.mode,clearance=h.camera.position.y-h.sample(),pos=h.camera.position.clone();h.near.pan(0,40,null,true);h.near.rotate(.2,true);h.near.tilt(5,true);h.render();return {zoom,nearMode,groundMode,clearance,movement:pos.distanceTo(h.camera.position),afterClearance:h.camera.position.y-h.sample(),valid:h.near.validPose(),calls:h.stats.calls}},r.transitions.focus);
  assert.ok(r.camera.zoom);assert.equal(r.camera.nearMode,'near');assert.equal(r.camera.groundMode,'ground');assert.ok(Math.abs(r.camera.clearance-1.7)<1e-6);assert.ok(Math.abs(r.camera.afterClearance-1.7)<1e-6);assert.ok(r.camera.movement>0&&r.camera.valid);
  await page.screenshot({path:out+'/'+name.replace(/ /g,'-')+'-ground.png'});
  r.end=await page.evaluate(()=>{const h=window.zug3dH,gl=h.renderer.getContext(),error=gl.getError();h.dispose();return {error,stats:h.bridge.stats(),closed:document.querySelector('#status').dataset.closed}});
  assert.equal(r.end.error,0);assert.equal(r.end.stats.meshes,0);assert.equal(r.end.stats.created,r.end.stats.disposed);assert.equal(r.end.stats.rendererGeometries,0);assert.equal(r.end.closed,'true');assert.deepEqual(r.errors,[]);assert.deepEqual(r.requestFailures,[]);r.passed=true;console.log(name,'PASS',JSON.stringify({start:r.start,camera:r.camera,end:r.end}));
 }finally{await browser.close()}
}report.browserTested=true;}finally{fs.writeFileSync(out+'/summary.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2))}})().catch(e=>{console.error(e);process.exitCode=1});
