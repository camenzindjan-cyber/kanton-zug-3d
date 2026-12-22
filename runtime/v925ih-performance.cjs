const {chromium,webkit,devices}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.ZUG3D_TEST_URL||'http://127.0.0.1:8770/embed/',out=process.argv[2]||'artifacts/v925ih';fs.mkdirSync(out,{recursive:true});
const report={version:'V9.25-I-H',scope:'Actual canton terrain and full visual buildings and bounded collision, Chromium desktop / WebKit iPhone emulation; no physical device performance or release claim',profiles:[],releaseAllowed:false};
(async()=>{try{for(const [engine,name,profile] of [[chromium,'Chromium desktop','Desktop Chrome'],[webkit,'WebKit iPhone emulation','iPhone XR']]){
 const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{});const r={name,errors:[],requestFailures:[]};report.profiles.push(r);
 try{
  const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});page.on('pageerror',e=>r.errors.push(e.message));page.on('requestfailed',q=>r.requestFailures.push(q.url()+' '+q.failure()?.errorText));
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  const started=Date.now();await page.goto(base+'index.html',{timeout:120000});await page.waitForFunction(()=>document.querySelector('#status').dataset.ready==='true'||document.querySelector('#status').dataset.error,null,{timeout:120000});
  assert.equal(await page.locator('#status').getAttribute('data-error'),null);

  r.readyMs=Date.now()-started;
  r.start=await page.evaluate(()=>{const h=window.zug3dIG;h.render();return h.stats});
  assert.ok(r.start.terrain.meshes>=26&&r.start.buildings.meshes===371&&r.start.objects>0&&r.start.objects<24708&&r.start.calls>0);
  r.meshes=await page.evaluate(async()=>{const h=window.zug3dIG,T=await import('./vendor/three/build/three.module.js');
   let exact=true,objects=0,bytes=0;for(const [k,c] of h.adapter.chunks){const b=await h.adapter.building(k),m=h.buildingBridge.meshes.get(k);objects+=b.objects.length;bytes+=m.geometry.attributes.position.array.byteLength+m.geometry.attributes.normal.array.byteLength+m.geometry.index.array.byteLength;exact&&=m.geometry.attributes.position.array.every((v,i)=>v===b.positions[i])&&m.geometry.index.array.every((v,i)=>v===b.indices[i])&&m.position.toArray().every((v,i)=>v===b.translation[i])}
   const rt=new T.WebGLRenderTarget(128,128),a=new Uint8Array(128*128*4),b=new Uint8Array(a.length);
   h.renderer.setRenderTarget(rt);h.renderer.render(h.scene,h.camera);h.renderer.readRenderTargetPixels(rt,0,0,128,128,a);
   h.buildingBridge.group.visible=false;h.renderer.render(h.scene,h.camera);h.renderer.readRenderTargetPixels(rt,0,0,128,128,b);
   h.buildingBridge.group.visible=true;h.renderer.setRenderTarget(null);rt.dispose();h.render();
   let pixels=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])pixels++;
   return {exact,pixels,objects,bytes};
  });
  assert.ok(r.meshes.exact);assert.equal(r.meshes.objects,24708);assert.ok(r.meshes.pixels>0,'No visible building contribution');
  await page.screenshot({path:out+'/'+name.replace(/ /g,'-')+'-overview.png'});
  r.visibility=await page.evaluate(async()=>{const h=window.zug3dIG,T=await import('./vendor/three/build/three.module.js');const rt=new T.WebGLRenderTarget(256,256),a=new Uint8Array(256*256*4),b=new Uint8Array(a.length);h.render();const culled=h.stats.culled;h.renderer.setRenderTarget(rt);h.renderer.render(h.scene,h.camera);h.renderer.readRenderTargetPixels(rt,0,0,256,256,a);for(const m of h.buildingBridge.meshes.values())m.visible=true;h.renderer.render(h.scene,h.camera);h.renderer.readRenderTargetPixels(rt,0,0,256,256,b);h.renderer.setRenderTarget(null);rt.dispose();h.render();return {culled,identical:a.every((v,i)=>v===b[i])}});
  assert.ok(r.visibility.culled>0&&r.visibility.identical);
  r.sharedBuffers=await page.evaluate(()=>{const h=window.zug3dIG;let chunks=0,bytes=0;for(const [k,b] of h.buildings.current.batches){const g=h.buildingBridge.meshes.get(k).geometry;if(b.positions!==g.attributes.position.array||b.normals!==g.attributes.normal.array||b.indices!==g.index.array)throw Error('Unshared buffer '+k);chunks++;bytes+=b.positions.byteLength+b.normals.byteLength+b.indices.byteLength}return {chunks,bytes}});
  assert.ok(r.sharedBuffers.chunks>0&&r.sharedBuffers.bytes>0);
  r.collision=await page.evaluate(()=>{const h=window.zug3dIG,s=h.buildings;
   let wall=null;
   outer:for(const p of s.current.batches.values())for(const e of p.entries){const P=e.original;for(let i=0;i<P.length;i+=9){const a=P.subarray(i,i+3),b=P.subarray(i+3,i+6),c=P.subarray(i+6,i+9),u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j]),nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0],l=Math.hypot(nx,nz);if(l<1||Math.abs(ny)>l*.4)continue;
     const m=a.map((x,j)=>(x+b[j]+c[j])/3),d=[nx/l*.7,0,nz/l*.7],from=Array.from(m,(x,j)=>x-d[j]),to=Array.from(m,(x,j)=>x+d[j]);
     const before=s.collision.stats();const clear=s.collision.sweep(from,to);const after=s.collision.stats();if(!clear&&after.sweepBlocks>before.sweepBlocks){wall=e.id;break outer}
   }}
   const entry=[...s.coverage.chunks.values()].find(c=>!s.current.batches.has(c.name)),q=entry.objects[0].bounds,p=[(q[0]+q[1])/2,(q[2]+q[3])/2,(q[4]+q[5])/2],before=s.collision.stats().coverageBlocks,blocked=!s.collision.sweep(p,p),after=s.collision.stats().coverageBlocks;
   return {wall,blocked,coverageBlocks:after-before,validCamera:h.near.validPose()};
  });
  assert.ok(r.collision.wall&&r.collision.blocked&&r.collision.coverageBlocks>0&&r.collision.validCamera);
  r.transition=await page.evaluate(async()=>{const h=window.zug3dIG,s=h.buildings,bridge=h.buildingBridge,previous=s.current,meshes=[...bridge.meshes.values()],p=h.camera.position;
   const dest=[...s.coverage.chunks.values()].sort((a,b)=>Math.hypot(b.bounds[0]-p.x,b.bounds[4]-p.z)-Math.hypot(a.bounds[0]-p.x,a.bounds[4]-p.z))[0].bounds;
   const f={x:(dest[0]+dest[1])/2,z:(dest[4]+dest[5])/2,cameraX:p.x,cameraZ:p.z,distance:100};
   const orig=bridge.precommit;bridge.precommit=()=>{throw Error('injected collision rejection')};
   const failed=await s.request(f);bridge.precommit=orig;const preserved=previous===s.current&&meshes.every(m=>[...bridge.meshes.values()].includes(m));
   const next=await s.request(f);const restore=await h.focus({x:h.controls.target.x,z:h.controls.target.z,distance:h.camera.position.distanceTo(h.controls.target)});
   h.render();return {failed,preserved,next,restore,valid:h.near.validPose()};
  });
  assert.equal(r.transition.failed.status,'error');assert.ok(r.transition.preserved);assert.equal(r.transition.next.status,'committed',JSON.stringify(r.transition.next));assert.ok(['committed','unchanged'].includes(r.transition.restore.building.status)&&r.transition.valid);
  r.quality=await page.evaluate(async()=>{const h=window.zug3dIG;h.controls.dispatchEvent({type:'change'});const moving=h.quality;await new Promise(r=>setTimeout(r,400));return {moving,idle:h.quality}});
  assert.ok(r.quality.moving.interactive&&r.quality.moving.ratio<=1&&!r.quality.idle.interactive&&r.quality.idle.ratio===r.quality.idle.nativeRatio);
  r.performance=await page.evaluate(async()=>{const h=window.zug3dIG;
   const measure=async(interactive=false)=>{const times=[];let last=performance.now();for(let i=0;i<60;i++){await new Promise(requestAnimationFrame);if(interactive)h.controls.dispatchEvent({type:'change'});h.render();const now=performance.now();times.push(now-last);last=now}const sorted=[...times].sort((a,b)=>a-b);return {frames:times.length,meanMs:times.reduce((a,b)=>a+b,0)/times.length,p95Ms:sorted[Math.ceil(sorted.length*.95)-1],calls:h.stats.calls,triangles:h.stats.triangles}};
   const initial=await measure(),p=h.controls.target.clone(),originalDistance=h.camera.position.distanceTo(h.controls.target);h.setView(p.x,p.z,12000);const overviewDistance=h.camera.position.distanceTo(h.controls.target),overview=await measure(),movingOverview=await measure(true);await new Promise(r=>setTimeout(r,400));
   h.setView(p.x,p.z,originalDistance);await h.focus({x:p.x,z:p.z,distance:originalDistance});return {initial,overview,movingOverview,overviewDistance,heap:performance.memory?{used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize}:null,cache:h.adapter.cache.stats()};
  });
  r.multiView=await page.evaluate(async()=>{const h=window.zug3dIG,T=await import('./vendor/three/build/three.module.js'),rt=new T.WebGLRenderTarget(256,256),a=new Uint8Array(256*256*4),b=new Uint8Array(a.length),results=[];const p=h.controls.target.clone(),d=h.camera.position.distanceTo(p),testCamera=h.camera.clone();try{for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){testCamera.position.set(p.x+Math.cos(angle)*d,p.y+d*.7,p.z+Math.sin(angle)*d);testCamera.lookAt(p);testCamera.updateMatrixWorld(true);const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(testCamera.projectionMatrix,testCamera.matrixWorldInverse));let culled=0;for(const m of h.buildingBridge.meshes.values()){m.updateWorldMatrix(true,false);m.visible=frustum.intersectsBox(m.geometry.boundingBox.clone().expandByScalar(.001).applyMatrix4(m.matrixWorld));if(!m.visible)culled++}h.renderer.setRenderTarget(rt);h.renderer.render(h.scene,testCamera);h.renderer.readRenderTargetPixels(rt,0,0,256,256,a);for(const m of h.buildingBridge.meshes.values())m.visible=true;h.renderer.render(h.scene,testCamera);h.renderer.readRenderTargetPixels(rt,0,0,256,256,b);results.push({angle,culled,identical:a.every((v,i)=>v===b[i])})}}finally{h.renderer.setRenderTarget(null);rt.dispose();for(const m of h.buildingBridge.meshes.values()){m.updateWorldMatrix(true,false);m.visible=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(h.camera.projectionMatrix,h.camera.matrixWorldInverse)).intersectsBox(m.geometry.boundingBox.clone().expandByScalar(.001).applyMatrix4(m.matrixWorld))}h.render()}return results});
  assert.ok(r.multiView.length===4&&r.multiView.every(v=>v.identical),JSON.stringify(r.multiView));
  r.ground=await page.evaluate(async()=>{const h=window.zug3dIG,s=h.buildings,p=h.camera.position;const points=[];for(const c of s.current.batches.values())for(const o of c.entries){const a=o.original; if(a.length)points.push([a[0]+8,a[2]+8]);if(points.length>=80)break} 
   // Use a verified safe spawn in currently resident collision coverage. Never bypass camera guards.
   let entered=false,moved=false,eye=null;const attempts=[];
   for(const [x,z] of points.slice(0,80)){const q=s.collision.spawn(x,z,(a,b)=>h.stream.height(a,b));if(!q)continue;if(h.near.mode!=='orbit')break;h.setView(q.x,q.z,25);await h.focus({x:q.x,z:q.z,distance:25});const modes=[];for(let i=0;i<12&&h.near.mode!=='ground';i++){h.near.zoom(.65);modes.push({mode:h.near.mode,distance:h.camera.position.distanceTo(h.controls.target),valid:h.near.validPose()})}attempts.push({x:q.x,z:q.z,modes});if(h.near.mode==='ground'){entered=true;const before=h.camera.position.clone();for(const [dx,dy] of [[0,10],[10,0],[0,-10],[-10,0]]){h.near.pan(dx,dy,null,true);if(h.camera.position.distanceTo(before)>.01){moved=true;break}}eye=h.camera.position.y-h.sample();break}}
   return {entered,moved,eye,valid:h.near.validPose(),attempts};
  });
  assert.ok(r.ground.entered&&r.ground.moved&&r.ground.valid&&Math.abs(r.ground.eye-1.7)<.01,JSON.stringify(r.ground));
  r.end=await page.evaluate(()=>{const h=window.zug3dIG,gl=h.renderer.getContext(),error=gl.getError();h.dispose();return {error,terrain:h.bridge.stats(),buildings:h.buildingBridge.stats(),closed:document.querySelector('#status').dataset.closed}});
  assert.equal(r.end.error,0);for(const b of [r.end.terrain,r.end.buildings]){assert.equal(b.meshes,0);assert.equal(b.created,b.disposed);assert.equal(b.rendererGeometries,0)}assert.equal(r.end.closed,'true');assert.deepEqual(r.errors,[]);assert.deepEqual(r.requestFailures,[]);r.passed=true;console.log(name,'PASS',JSON.stringify({start:r.start,mesh:r.meshes,collision:r.collision,end:r.end}));
 }finally{await browser.close()}
}report.browserTested=true;}finally{fs.writeFileSync(out+'/summary.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2))}})().catch(e=>{console.error(e);process.exitCode=1});
