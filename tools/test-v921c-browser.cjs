const {chromium,webkit,devices}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const url='http://127.0.0.1:8770',ids=['1135','1179','1519','1830','3135'],report={scope:'Real browser software WebGL with actual overlay material, 10 fixed views each FID, 3 device profiles; no physical FPS claim',profiles:[]};
(async()=>{for(const [engine,profile] of [[chromium,'Desktop Chrome'],[chromium,'Pixel 7'],[webkit,'iPhone XR']]){
 const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{}),r={profile,errors:[],blockedRequests:0};report.profiles.push(r);
 try{const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});page.on('pageerror',e=>r.errors.push(e.message));
 await page.route('**/*',x=>{const u=new URL(x.request().url());if(u.origin!==url)return x.abort();if(u.pathname.endsWith('repair-hypotheses.json')){r.blockedRequests++;return x.abort();}return x.continue();});
 await page.goto(url+'/index.html');await page.waitForSelector('#status[data-stream-state=ready][data-lod]',{timeout:90000});const panel=page.locator('#repair-diagnosis');await panel.waitFor({state:'attached'});assert.equal(await panel.getAttribute('data-profile'),'all');assert.equal(await panel.getAttribute('data-active'),ids.join(','));
 await panel.locator('summary').click();await panel.locator('#repair-profile-reset').click();assert.equal(await panel.getAttribute('data-profile'),'original');await panel.locator('#repair-profile-enable').click();assert.equal(await panel.getAttribute('data-active'),ids.join(','));await panel.locator('#repair-profile-reset').click();assert.equal(await panel.getAttribute('data-profile'),'original');await panel.locator('summary').click();
 r.terrainCenter=await page.evaluate(async()=>{
 const {loadOverviewCenters,TerrainStore}=await import('/v8-streaming.mjs'),{terrainHeightSampler}=await import('/near-camera.mjs');
 const overview=await loadOverviewCenters('/terrain/overview-centers.bin'),origin=[2683500,1225500,553.9292602539062],read=async n=>new Float32Array(await(await fetch('/terrain/'+n)).arrayBuffer()),store=new TerrainStore(await read('coarse.bin'),i=>read(i+'.bin'),36,overview.centers),m=await store.build(origin,1240,1240,8000),sample=terrainHeightSampler(m,origin,overview.centers);
 // FID 1524 three documented LOD-only gap samples. New native centre supports these.
 const probes=[[-1722,-119.84766387939453,926],[-1723,-119.84766387939453,925],[-1722,-119.84766387939453,925]];
 return {centers:overview.centers.size,height:overview.centers.get(42788),gaps:probes.map(([x,y,z])=>y-sample(x,z))};
 });
 assert.equal(r.terrainCenter.centers,2501);assert.equal(r.terrainCenter.height,432.5627136230469);assert(r.terrainCenter.gaps.every(x=>Number.isFinite(x)&&x<=.25),JSON.stringify(r.terrainCenter));console.log(profile,'FID 1524 centre',JSON.stringify(r.terrainCenter));
 r.localRefinement=await page.evaluate(async()=>{
 const {loadOverviewCenters,TerrainStore}=await import('/v8-streaming.mjs'),{terrainHeightSampler}=await import('/near-camera.mjs'),origin=[2683500,1225500,553.9292602539062],read=async n=>new Float32Array(await(await fetch('/terrain/'+n)).arrayBuffer()),overview=await loadOverviewCenters('/terrain/overview-centers.bin'),store=new TerrainStore(await read('coarse.bin'),i=>read(i+'.bin'),36,overview.centers);
 const probes=[[1290,76.88423919677734,-210],[1179,-12.319562980975023,-509],[1179,-12.31956477441671,-508],[1180,-12.319560241824943,-507],[-1786,-133.069662761078,-1038],[-1785,-133.0696605301998,-1038],[-1785,-133.06966612757677,-1037]],rows=[];
 for(const [x,y,d] of [[1240,1240,8000],[1835,995,2000],[1895,1145,80],[1933,1095,2000]]){const m=await store.build(origin,x,y,d),sample=terrainHeightSampler(m,origin,overview.centers);rows.push({x,y,d,patches:m.localPatches.size,gaps:probes.map(([x,y,z])=>y-sample(x,z)),tiles:m.tiles});}
 return rows;
 });
 assert(r.localRefinement.every(p=>p.gaps.every(v=>Number.isFinite(v)&&v<=.25)),JSON.stringify(r.localRefinement));console.log(profile,'refinement fixtures',JSON.stringify(r.localRefinement));
 r.views=await page.evaluate(async()=>{
  const T=await import('/vendor/three/build/three.module.js'),{loadBuildingOverlay}=await import('/v9-building-overlay.mjs'),o=await loadBuildingOverlay(T),scene=new T.Scene(),renderer=new T.WebGLRenderer({alpha:true,antialias:false}),size=320,target=new T.WebGLRenderTarget(size,size,{depthBuffer:true}),camera=new T.OrthographicCamera(-1,1,1,-1,.01,10000),report=[];
  renderer.setClearColor(0x000000,0);renderer.setSize(size,size);renderer.setRenderTarget(target);
  scene.add(new T.HemisphereLight(0xffffff,0x777766,2));const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(1000,3000,2000);scene.add(sun);
  // Overlay switchable meshes are first, in numeric FID order.
  const index=await(await fetch('/render/render-index.json')).json(),order=Object.entries(index.buildings).sort((a,b)=>a[1].byteOffset-b[1].byteOffset).map(([id])=>id).filter(id=>o.ids.includes(id));
  const capture=()=>{const pixels=new Uint8Array(size*size*4);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,size,size,pixels);return pixels;};
  try{for(let j=0;j<order.length;j++){const id=order[j],src=o.group.children[j],mesh=new T.Mesh(src.geometry,src.material);scene.add(mesh);src.geometry.computeBoundingBox();const box=src.geometry.boundingBox,center=box.getCenter(new T.Vector3()),extent=box.getSize(new T.Vector3()).length(),half=extent*.58;camera.left=-half;camera.right=half;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
   const dirs=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),.32,Math.sin(i*Math.PI/4)]).concat([[0,1,0],[0,-1,0]]);
   for(let i=0;i<dirs.length;i++){const d=new T.Vector3(...dirs[i]).normalize();camera.up.set(0,i>=8?0:1,i>=8?1:0);camera.position.copy(center).addScaledVector(d,extent*2+10);camera.lookAt(center);camera.updateMatrixWorld();
    o.setEnabled(id,false);mesh.geometry=src.geometry;const a=capture();o.setEnabled(id,true);mesh.geometry=src.geometry;const b=capture();let union=0,mask=0,color=0,maxColorDelta=0;
    for(let k=0;k<a.length;k+=4){const aa=a[k+3]>0,bb=b[k+3]>0;if(aa||bb)union++;if(aa!==bb)mask++;if(aa&&bb){const diff=Math.max(...[0,1,2].map(c=>Math.abs(a[k+c]-b[k+c])));maxColorDelta=Math.max(maxColorDelta,diff);if(diff>5)color++;}}
    report.push({id,view:i,union,mask,color,maxColorDelta});
   }o.setEnabled(id,false);scene.remove(mesh);
  }}finally{target.dispose();renderer.dispose();renderer.forceContextLoss();}
  return report;
 });
 assert.equal(r.views.length,50);
 // Small raster edge rounding accepted only within 0.2% silhouette, 0.5% RGB (>5/255); no missing geometry permitted.
 for(const v of r.views){assert(v.union>1000,JSON.stringify(v));assert(v.mask/v.union<=.002&&v.color/v.union<=.005,JSON.stringify(v));}
 assert.deepEqual(r.errors,[]);assert.equal(r.blockedRequests,0);r.status='PASS';console.log(profile,'50 views',JSON.stringify({mask:r.views.reduce((s,v)=>s+v.mask,0),color:r.views.reduce((s,v)=>s+v.color,0),maxMask:Math.max(...r.views.map(v=>v.mask/v.union)),maxColor:Math.max(...r.views.map(v=>v.color/v.union))}));
 }catch(e){r.status='FAIL';r.error=String(e);console.error(profile,e);}finally{await browser.close();}
 }fs.writeFileSync('v920c-browser-report.json',JSON.stringify(report,null,2));if(report.profiles.some(x=>x.status!=='PASS'))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
