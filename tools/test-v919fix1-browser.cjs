const {chromium,webkit,devices}=require('playwright');const assert=require('node:assert/strict'),fs=require('node:fs');
const url='http://127.0.0.1:8770',report=[];
(async()=>{for(const [engine,profile] of [[chromium,'Desktop Chrome'],[chromium,'Pixel 7'],[webkit,'iPhone XR']]){
 const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{});const result={profile};report.push(result);
 try{const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url+'/index.html');await page.waitForFunction(()=>document.querySelector('#status')?.dataset.streamState==='ready',{},{timeout:90000});
 result.cases=await page.evaluate(async()=>{
  const T=await import('/vendor/three/build/three.module.js'),{createBuildingCollision}=await import('/building-collision.mjs'),{createNearCamera}=await import('/near-camera.mjs');
  const quad=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d],wx=(x,z1,z2)=>quad([x,0,z1],[x,30,z1],[x,30,z2],[x,0,z2]),wz=z=>quad([-100,0,z],[-100,30,z],[100,30,z],[100,0,z]);
  const cases=[];for(const [name,coords,axis,plane,act,heading] of [
   ['pan',wz(12),'z',12,n=>n.pan(0,100,null,true),0],
   ['zoom',wz(12),'z',12,n=>n.zoom(.5),0],
   ['rotation',wx(0,-100,100),'x',0,n=>n.rotate(-1,true),.5],
   ['tilt',quad([-100,7,-100],[100,7,-100],[100,7,100],[-100,7,100]),'y',7,n=>n.tilt(-100,true),0],
   ['arc',wx(0,15,18),'x',0,n=>n.rotate(-1.8,true),.9]
  ]){
   const collision=createBuildingCollision([{id:'fixture',original:Float32Array.from(coords)}]),camera=new T.PerspectiveCamera(45,414/896,1,30000),controls={target:new T.Vector3(),minDistance:10,maxDistance:15000,maxPolarAngle:Math.PI/2,update(){camera.lookAt(this.target);camera.updateMatrixWorld();}};
   camera.position.setFromSpherical(new T.Spherical(300,1,heading));controls.update();const near=createNearCamera(T,camera,controls,{clientHeight:896},{height:()=>0,collision});near.zoom(20/300);
   const before=camera.position[axis]-plane,b=collision.stats().sweepBlocks,t=performance.now();act(near);const ms=performance.now()-t;
   cases.push({name,before,after:camera.position[axis]-plane,blocks:collision.stats().sweepBlocks-b,ms});
  }
  const c=createBuildingCollision([{id:'wall',original:Float32Array.from(wx(0,-100,100).map((v,i)=>i%3===1?v*10:v))}]),cam=new T.PerspectiveCamera(45,414/896,1,30000),ctrl={target:new T.Vector3(-5,0,0),minDistance:10,maxDistance:15000,maxPolarAngle:Math.PI/2,update(){cam.lookAt(this.target);cam.updateMatrixWorld();}};
  cam.position.set(-5,100,60);ctrl.update();const near=createNearCamera(T,cam,ctrl,{clientHeight:896},{height:()=>0,collision:c});cam.position.x+=10;ctrl.target.x+=10;near.zoom(.5);
  cases.push({name:'staged-orbit-to-near',before:5,after:-cam.position.x,blocks:c.stats().sweepBlocks,mode:near.mode});
  return cases;
 });
 assert.equal(result.cases.length,6);for(const c of result.cases){assert(c.before>0&&c.after>=.28&&c.blocks>0,JSON.stringify(c));}await page.locator('#repair-diagnosis summary').click();await page.getByRole('button',{name:'Kameraposition prüfen'}).click();assert((await page.locator('#repair-diagnosis').innerText()).includes('Nächste FID:'));assert.deepEqual(errors,[]);result.status='PASS';console.log(profile,JSON.stringify(result.cases));
 }catch(e){result.status='FAIL';result.error=String(e);console.error(profile,e);}finally{await browser.close();}
 }fs.writeFileSync('v919b1-path-browser-report.json',JSON.stringify(report,null,2));if(report.some(r=>r.status!=='PASS'))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
