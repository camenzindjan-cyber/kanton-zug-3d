const {chromium,webkit,devices}=require('playwright');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:8770';
const expected=['129','1135','1179','1519','1830','1871','2741','3124','3135'];
(async()=>{
 for(const [engine,profile] of [[chromium,'Pixel 7'],[webkit,'iPhone 13']]){
  const browser=await engine.launch(engine===chromium?{args:['--enable-unsafe-swiftshader']}: {});
  try{
   const page=await browser.newPage({...devices[profile],defaultBrowserType:undefined});
   const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
   let missing=false;
   await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==url){external.push(u.href);return r.abort();}if(missing&&u.pathname.endsWith('/repair-hypotheses.json'))return r.fulfill({status:404,body:''});return r.continue();});
   async function start(n){
    await page.goto(url+'/index.html');await page.waitForSelector('#status[data-stream-state=ready][data-lod]',{timeout:90000});
    const panel=page.locator('#repair-diagnosis');await panel.waitFor({state:'attached'});
    assert.equal(await panel.getAttribute('data-active'),'');
    assert.equal(await panel.getAttribute('data-hypotheses'),String(n));
    assert.equal(await page.locator('canvas').count(),1);
    assert.equal(await panel.locator('input:checked').count(),0);
    assert.equal(await panel.locator('input[data-kind=hypothesis]').count(),n);
    assert.equal(await panel.locator('input[data-kind=candidate]').count(),5);
    return panel;
   }
   let panel=await start(4);
   assert.equal(await panel.getAttribute('open'),null);
   await panel.locator('summary').click();
   for(const id of expected){
    const box=panel.locator('input[data-fid="'+id+'"]');
    await box.check();assert.equal(await panel.getAttribute('data-active'),id);
    await box.uncheck();assert.equal(await panel.getAttribute('data-active'),'');
   }
   for(const id of expected)await panel.locator('input[data-fid="'+id+'"]').check();
   assert.equal(await panel.getAttribute('data-active'),expected.join(','));
   await panel.getByRole('button',{name:'Originale wiederherstellen'}).click();
   assert.equal(await panel.getAttribute('data-active'),'');
   assert.equal(await panel.locator('input:checked').count(),0);
   assert.equal(await panel.locator('input[data-fid="1727"],input[data-fid="3313"]').count(),0);
   await panel.locator('input[data-fid="129"]').check();
   await start(4); // reload resets every variant
   missing=true;panel=await start(0);
   assert.equal(await panel.locator('#repair-review-error').count(),1);
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log(profile,'PASS nine independent switches, reset, reload and missing-review fallback');
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
