const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
for(const [engine,profile] of [[chromium,'Pixel 7'],[webkit,'iPhone 13']]){
 const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}:{});
 try{
 const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{if(new URL(r.request().url()).origin==='http://127.0.0.1:8770')return r.continue();external.push(r.request().url());return r.abort();});
 await page.goto('http://127.0.0.1:8770/index.html');
 await page.waitForSelector('#status[data-stream-state=ready][data-lod]',{timeout:90000});
 assert.equal(await page.locator('canvas').count(),1);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log(profile,'startup passed');
 }finally{await browser.close();}
}
})().catch(e=>{console.error(e);process.exitCode=1});
