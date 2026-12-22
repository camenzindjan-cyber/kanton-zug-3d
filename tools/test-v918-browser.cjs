const {chromium,webkit,devices}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');
const url='http://127.0.0.1:8770',report={scope:'V9.18 terrain-following and building collision actual Chromium/WebKit, synthetic touch; no physical FPS claim',profiles:[]};
const ready=page=>page.waitForFunction(()=>{const d=document.querySelector('#status')?.dataset;return d?.interaction==='idle'&&d.streamState==='ready'&&d.loading==='false'&&d.meshKey===d.targetKey&&!!d.lod;},{},{timeout:90000});
async function observe(page){await page.evaluate(async()=>{const T=await import('/vendor/three/build/three.module.js'),orig=T.Scene.prototype.onAfterRender;T.Scene.prototype.onAfterRender=function(renderer,scene,camera,...rest){window.__groundQA={T,scene,camera,renderer};return orig.call(this,renderer,scene,camera,...rest);};window.dispatchEvent(new Event('resize'));});await page.waitForFunction(()=>!!window.__groundQA);}
async function state(page){return page.evaluate(()=>{
 const {T,scene,camera,renderer}=window.__groundQA,d=document.querySelector('#status').dataset,meshes=[];
 scene.traverse(o=>{if(o.isMesh&&o.material.color?.getHex()===0x82966f)meshes.push(o);});
 const ray=new T.Raycaster(new T.Vector3(camera.position.x,10000,camera.position.z),new T.Vector3(0,-1,0)),hit=ray.intersectObjects(meshes,false)[0];
 return{...d,position:camera.position.toArray(),direction:camera.getWorldDirection(new T.Vector3()).toArray(),clearance:hit?camera.position.y-hit.point.y:null,near:camera.near,far:camera.far,pixels:renderer.domElement.width*renderer.domElement.height};
 });}
async function gesture(page,kind){const n=await page.evaluate(async kind=>{
 const c=document.querySelector('canvas'),x=Math.round(c.clientWidth/2),y=Math.round(c.clientHeight/2),cap=c.setPointerCapture;c.setPointerCapture=()=>{};
 const send=(type,id,dx,dy)=>c.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===21,clientX:x+dx,clientY:y+dy,buttons:type==='pointerup'?0:1,bubbles:true,cancelable:true}));
 try{if(kind==='walk'||kind==='back'||kind==='lateral'){const dx=kind==='lateral'?100:0,dy=kind==='walk'?100:kind==='back'?-100:0;send('pointerdown',21,0,0);send('pointermove',21,dx,dy);send('pointerup',21,dx,dy);}
 else if(['wall-fixture','slope-fixture','steep-fixture'].includes(kind)){
  // Test-only placement near measured FID 1164. No application code or collision state is overridden.
  const {T,scene,camera}=window.__groundQA,terrain=[];
  scene.traverse(o=>{if(o.isMesh&&o.material.color?.getHex()===0x82966f)terrain.push(o);});
  const [px,pz]=kind==='wall-fixture'?[-0.30692834349841425,31.50862642443404]:kind==='slope-fixture'?[52,-60]:[32,-76],hit=new T.Raycaster(new T.Vector3(px,10000,pz),new T.Vector3(0,-1,0)).intersectObjects(terrain,false)[0];
  if(!hit)throw Error('FID 1164 fixture terrain missing');
  camera.position.set(px,hit.point.y+1.7,pz);
  send('pointerdown',21,0,0);send('pointermove',21,0,0);send('pointerup',21,0,0);
 }
 else if(['wall-directed','slope-directed','steep-directed'].includes(kind)){
  const {T,camera}=window.__groundQA,f=camera.getWorldDirection(new T.Vector3());f.y=0;f.normalize();
  const r=new T.Vector3(-f.z,0,f.x),v=kind==='wall-directed'?new T.Vector3(1.133429772273129,0,2.7776495371671506):kind==='slope-directed'?new T.Vector3(3,0,0):new T.Vector3(0,0,1),dx=-v.dot(r)/.035,dy=v.dot(f)/.035;
  send('pointerdown',21,0,0);send('pointermove',21,dx,dy);send('pointerup',21,dx,dy);
 }
 else if(kind==='pairpan'){send('pointerdown',21,-65,0);send('pointerdown',22,65,0);for(let i=10;i<=40;i+=10){send('pointermove',21,-65+i,0);send('pointermove',22,65+i,0);}send('pointerup',21,-25,0);send('pointerup',22,105,0);}
 else if(kind==='noisy'){send('pointerdown',21,-65,0);send('pointerdown',22,65,0);send('pointermove',21,-35,0);await new Promise(r=>setTimeout(r,55));send('pointermove',22,95,0);send('pointermove',21,5,-13);await new Promise(r=>setTimeout(r,55));send('pointermove',22,100,22);send('pointerup',21,5,-13);send('pointermove',22,104,22);send('pointerup',22,104,22);}
 else if(kind==='look'){send('pointerdown',21,-65,0);send('pointerdown',22,65,0);for(let i=15;i<=60;i+=15){send('pointermove',21,-65,-i);send('pointermove',22,65,-i);}send('pointerup',21,-65,-60);send('pointerup',22,65,-60);}
 else if(kind==='turn'){send('pointerdown',21,-65,0);send('pointerdown',22,65,0);send('pointermove',21,-50,-42);send('pointermove',22,50,42);send('pointerup',21,-50,-42);send('pointerup',22,50,42);}
 else{const a=kind==='in'?40:105,b=kind==='in'?105:40;send('pointerdown',21,-a,0);send('pointerdown',22,a,0);send('pointermove',21,-b,0);send('pointermove',22,b,0);send('pointerup',21,-b,0);send('pointerup',22,b,0);}}
 finally{c.setPointerCapture=cap;}return Number(document.querySelector('#status').dataset.renderCount);
 },kind);
 await page.waitForFunction(n=>Number(document.querySelector('#status').dataset.renderCount)>n,n,{timeout:30000});await ready(page);return state(page);}
const eye=s=>{assert.equal(s.cameraMode,'ground');assert(Number.isFinite(s.clearance));assert(Math.abs(s.clearance-1.7)<.01,JSON.stringify(s));assert.equal(s.lod,'2');assert.equal(s.near,.2);};
(async()=>{for(const [engine,profile] of [[chromium,'Pixel 7'],[webkit,'iPhone XR'],[chromium,'Desktop Chrome']]){
 const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{}),result={profile,steps:[],errors:[]};report.profiles.push(result);
 try{const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});page.on('pageerror',e=>result.errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());await page.goto(url+'/index.html');await ready(page);await observe(page);
 let s=await state(page);assert.equal(s.cameraMode,'orbit');const initialPixels=s.pixels;
 let testedNear=false;for(let i=0;i<14&&s.cameraMode!=='ground';i++){s=await gesture(page,'in');result.steps.push(s);if(s.cameraMode!=='orbit'&&s.clearance!==null)assert(s.clearance>=1.69);
 if(s.cameraMode==='near'&&!testedNear){const a=s,b=await gesture(page,'walk');const advance=(from,to)=>(to.position[0]-from.position[0])*from.direction[0]+(to.position[2]-from.position[2])*from.direction[2];assert(advance(a,b)>0,'near down drag must advance, same as ground');s=await gesture(page,'back');assert(advance(b,s)<0,'near up drag must retreat');testedNear=true;result.steps.push(b,s);}}
 assert(testedNear,'must exercise intermediate zoom');
 eye(s);assert.equal(s.collisionBuildings,'3459','all measured buildings indexed');
 async function outside(){return page.evaluate(async()=>{const {scene,camera}=window.__groundQA,{createBuildingCollision}=await import('/building-collision.mjs');const entries=[];scene.traverse(o=>{if(o.isMesh&&o.material.color?.getHex()===0xd4c7b5)entries.push({original:o.geometry.attributes.position.array});});const c=createBuildingCollision(entries);return c.safe(camera.position.x,camera.position.z,()=>camera.position.y-1.7);});}
 assert(await outside(),'ground spawn has body clearance from rendered walls');
 // The initial spawn may be far from buildings: deterministic wall approach is mandatory.
 s=await gesture(page,'wall-fixture');eye(s);assert(await outside(),'fixture starts outside wall');
 assert(Math.hypot(s.position[0]+.30692834349841425,s.position[2]-31.50862642443404)<.01,'fixture position applied');
 const firstBlocks=Number(s.collisionBlocks),before=s;
 s=await gesture(page,'wall-directed');eye(s);assert(await outside(),'ground move must end clear of measured surfaces');result.steps.push(s);
 const normalX=1.133429772273129/3,normalZ=2.7776495371671506/3;
 const progress=(s.position[0]-before.position[0])*normalX+(s.position[2]-before.position[2])*normalZ;
 console.log(profile,'FID 1164 measured-wall fixture',JSON.stringify({before:before.position,after:s.position,progress,firstBlocks,blocks:s.collisionBlocks}));
 assert(Number(s.collisionBlocks)>firstBlocks,'directed FID 1164 wall must block');
 assert(progress>=0&&progress<1.5,'must stop on starting side of measured wall');
 // Actual measured downhill and steep-grade fixtures near the city center.
 s=await gesture(page,'slope-fixture');eye(s);assert(await outside());
 const slope=s;assert(Math.hypot(s.position[0]-52,s.position[2]+60)<.01);
 s=await gesture(page,'slope-directed');eye(s);assert(await outside());
 const progressSlope=s.position[0]-slope.position[0];
 assert(progressSlope>2.5&&progressSlope<2.95&&Math.abs(s.position[2]+60)<.01&&s.position[1]<slope.position[1]-.8,'downhill travel normalized to 3D distance');
 assert(s.collisionBlocks===slope.collisionBlocks&&s.terrainBlocks===slope.terrainBlocks,'ordinary slope must remain walkable');result.steps.push(s);
 s=await gesture(page,'steep-fixture');eye(s);assert(await outside());const steep=s;
 assert(Math.hypot(s.position[0]-32,s.position[2]+76)<.01);
 s=await gesture(page,'steep-directed');eye(s);assert(await outside());assert(Number(s.terrainBlocks)>Number(steep.terrainBlocks),'steep native terrain must register a terrain block');assert(Math.hypot(s.position[0]-steep.position[0],s.position[2]-steep.position[2])<.9);result.steps.push(s);
 console.log(profile,'PASS native downhill and steep terrain',JSON.stringify({progressSlope,steepBefore:steep.position,steepAfter:s.position,terrainBlocks:s.terrainBlocks}));
 const look=s;s=await gesture(page,'look');eye(s);assert(Math.hypot(...s.position.map((v,i)=>v-look.position[i]))<.01);assert(Math.abs(s.direction[1]-look.direction[1])>.1);
 const turn=s;s=await gesture(page,'turn');eye(s);assert(Math.hypot(...s.direction.map((v,i)=>v-turn.direction[i]))>.1);assert(Math.hypot(...s.position.map((v,i)=>v-turn.position[i]))<.01);
 assert.equal(s.pixels,initialPixels);
 for(let i=0;i<14&&s.cameraMode!=='orbit';i++){s=await gesture(page,'out');result.steps.push(s);}
 assert.equal(s.cameraMode,'orbit');assert.equal(s.near,1);assert.equal(s.far,30000);assert.deepEqual(result.errors,[]);result.status='passed';console.log(profile,'PASS all 3459 indexed, actual wall blocked, body clearance, ground eye height, tilt/turn, return, stable canvas',JSON.stringify(result.steps.map(s=>({mode:s.cameraMode,clearance:s.clearance,lod:s.lod,triangles:s.submittedTriangles}))));
 }catch(e){result.status='failed';result.failure=String(e);console.error(profile,e,JSON.stringify(result.steps.map(s=>({mode:s.cameraMode,position:s.position,blocks:s.collisionBlocks,clearance:s.clearance}))));}finally{await browser.close();}
 }fs.writeFileSync('v918-terrain-report.json',JSON.stringify(report,null,2));if(report.profiles.some(p=>p.status!=='passed'))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
