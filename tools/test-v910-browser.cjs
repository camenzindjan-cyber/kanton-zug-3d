const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url='http://127.0.0.1:8770',ids=['1135','1179','1519','1830','3135'];
const report={scope:'V9.10 overview fans and V9.9 profile regression; desktop Chromium and emulated mobile Chromium/WebKit; no physical device claims',profiles:[]};
(async()=>{
 for(const [engine,profile] of [[chromium,'Desktop Chrome'],[chromium,'Pixel 7'],[webkit,'iPhone 13']]){
   const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}: {});
   const result={profile,browserVersion:browser.version(),errors:[],external:[],hypothesisRequests:0};report.profiles.push(result);
   try{
    const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});let mode='valid';
    page.on('pageerror',e=>result.errors.push(e.message));
    await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==url){result.external.push(u.href);return r.abort();}if(u.pathname.endsWith('/overview-centers.bin')){if(mode==='missing')return r.fulfill({status:404,body:''});if(mode==='corrupt')return r.fulfill({status:200,body:'corrupt'});}if(u.pathname.endsWith('/repair-hypotheses.json')){result.hypothesisRequests++;return r.abort();}return r.continue();});
    async function start(){await page.goto(url+'/index.html');await page.waitForSelector('#status[data-stream-state=ready][data-lod]',{timeout:90000});const p=page.locator('#repair-diagnosis');await p.waitFor({state:'attached'});assert.equal(await p.getAttribute('open'),null);assert.equal(await p.getAttribute('data-profile'),'original');assert.equal(await p.getAttribute('data-active'),'');assert.equal(await p.locator('input:checked').count(),0);assert.equal(await page.locator('canvas').count(),1);const d=await page.locator('#status').evaluate(e=>({...e.dataset}));assert.equal(d.overviewProfile,mode==='valid'?'native-centers':'fallback');assert.equal(d.overviewFans,mode==='valid'?'2500':'0');assert.equal(d.triangles,mode==='valid'?'130000':'125000');return p;}
    let p=await start();await p.locator('summary').click();
    assert.deepEqual(await p.locator('input').evaluateAll(xs=>xs.map(x=>x.dataset.fid)),ids);
    const all=p.locator('#repair-profile-enable'),reset=p.locator('#repair-profile-reset');
    assert.equal(await reset.isDisabled(),true);
    for(let i=0;i<3;i++){
     await all.click();assert.equal(await p.getAttribute('data-profile'),'all');assert.equal(await p.getAttribute('data-active'),ids.join(','));assert.equal(await p.locator('input:checked').count(),5);assert.equal(await all.isDisabled(),true);
     await p.locator('input[data-fid="1135"]').uncheck();assert.equal(await p.getAttribute('data-profile'),'partial');assert.equal(await all.isEnabled(),true);
     await all.click();assert.equal(await p.locator('input:checked').count(),5);
     await reset.click();assert.equal(await p.getAttribute('data-profile'),'original');assert.equal(await p.locator('input:checked').count(),0);
    }
    await all.click();p=await start(); // no persistence; original restored on reload
    mode='missing';await start();mode='corrupt';await start();mode='valid';await start();assert.equal(result.hypothesisRequests,0);assert.deepEqual(result.errors,[]);assert.deepEqual(result.external,[]);
    result.status='passed';console.log(profile,'PASS 130000-triangle overview, 125000 fallback twice, profile toggles/reset/reload');
   }catch(e){result.status='failed';result.failure=String(e);console.error(profile,e);}finally{await browser.close();}
 }
 fs.writeFileSync('v910-profile-report.json',JSON.stringify(report,null,2));if(report.profiles.some(p=>p.status!=='passed'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
