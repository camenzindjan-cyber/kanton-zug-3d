import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const report={status:'failed',cases:[],unexpectedErrors:[],expectedNetworkErrors:[]};
const url='http://127.0.0.1:8766/streaming/index.html';
const fine=request=>!new URL(request.url()).pathname.endsWith('/coarse.bin.gz');
const state=p=>p.locator('#status').evaluate(e=>({...e.dataset,text:e.textContent}));
const wait=(p,fn)=>p.waitForFunction(fn,{},{timeout:60000});
const ready=p=>wait(p,()=>{const d=document.querySelector('#status')?.dataset;return d?.streamState==='ready'&&d.loading==='false'&&d.meshKey===d.targetKey&&Number(d.renderCount)>0;});
function monitor(p){
  p.on('pageerror',e=>report.unexpectedErrors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error'){const t=m.text();if(t.includes('Failed to load resource')&&(t.includes('503')||t.includes('ERR_INTERNET_DISCONNECTED')||t.includes('ERR_FAILED')||t.includes('ERR_ABORTED')))report.expectedNetworkErrors.push(t);else report.unexpectedErrors.push(t);}});
}
async function start(ctx){const p=await ctx.newPage();monitor(p);await p.goto(url,{timeout:60000});await ready(p);return p;}
async function zoom(p){
  await p.mouse.move(640,400);
  for(let i=0;i<8;i++){
    await p.mouse.wheel(0,-600);await p.waitForTimeout(150);
    const s=await state(p);if(s.loading==='true'||s.lod!=='20'||s.streamState==='blocked')return;
  }
  throw Error('Could not initiate fine tile load');
}
const viewport={width:1280,height:800};
try{
  // Hold first requests, move target while mesh build is pending, release them.
  {
    const ctx=await browser.newContext({viewport});let release;
    const gate=new Promise(r=>{release=r;});let held=0;
    await ctx.route('**/terrain/*.bin.gz',async route=>{if(fine(route.request())){held++;await gate;}await route.continue();});
    const p=await start(ctx),initial=await state(p);
    try{
      await zoom(p);await wait(p,()=>document.querySelector('#status').dataset.loading==='true');
      await p.mouse.move(640,400);await p.mouse.down({button:'right'});await p.mouse.move(860,540,{steps:8});await p.mouse.up({button:'right'});
      await wait(p,()=>{const d=document.querySelector('#status').dataset;return d.loading==='true'&&d.targetKey.split(':').slice(0,2).join(':')!==d.meshKey.split(':').slice(0,2).join(':');});
      const pending=await state(p);assert.equal(pending.meshKey,initial.meshKey);assert(held>0);
      release();await ready(p);const final=await state(p);
      assert(Number(final.staleBuilds)>=1);assert.equal(final.meshKey,final.targetKey);assert.notEqual(final.meshKey,initial.meshKey);
      report.cases.push({name:'delayed stale build discarded',held,initial:initial.meshKey,pending:pending.targetKey,final:final.meshKey,stale:Number(final.staleBuilds)});
    }finally{release();await ctx.close();}
  }
  // Return one HTTP 503 for the coarse raster and one for a fine raster.
  {
    const ctx=await browser.newContext({viewport});let coarseFailures=0,fineFailures=0;
    await ctx.route('**/terrain/*.bin.gz',route=>{
      if(!fine(route.request())&&coarseFailures===0){coarseFailures++;return route.fulfill({status:503,body:'Injected transient error'});}
      if(fine(route.request())&&fineFailures===0){fineFailures++;return route.fulfill({status:503,body:'Injected transient error'});}
      return route.continue();
    });
    const p=await start(ctx);assert.equal((await state(p)).loadFailures,'1');
    await zoom(p);await ready(p);const s=await state(p);
    assert.equal(s.loadFailures,'2');assert.notEqual(s.lod,'20');assert.equal(s.meshKey,s.targetKey);
    report.cases.push({name:'automatic retry coarse and fine HTTP 503',coarseFailures,fineFailures,lod:s.lod,failures:s.loadFailures});await ctx.close();
  }
  // Persistent fine failure: retain old mesh, stop retrying after three attempts per block.
  {
    const ctx=await browser.newContext({viewport});let blocked=true,failedRequests=0;
    await ctx.route('**/terrain/*.bin.gz',route=>{if(blocked&&fine(route.request())){failedRequests++;return route.abort('internetdisconnected');}return route.continue();});
    const p=await start(ctx),initial=await state(p);await zoom(p);
    await wait(p,()=>document.querySelector('#status').dataset.streamState==='blocked');
    const failed=await state(p);assert.equal(failed.meshKey,initial.meshKey);assert.equal(failed.lod,initial.lod);assert.equal(failedRequests,12);
    assert(await p.locator('#retry').isVisible());await p.waitForTimeout(1500);
    assert.equal(failedRequests,12,'Retry loop did not stop');
    blocked=false;await p.locator('#retry').click();await ready(p);const recovered=await state(p);
    assert.notEqual(recovered.meshKey,initial.meshKey);assert.equal(recovered.meshKey,recovered.targetKey);assert(!(await p.locator('#retry').isVisible()));
    report.cases.push({name:'persistent failure then manual retry',failedRequests,retained:failed.meshKey,recovered:recovered.meshKey});await ctx.close();
  }
  // Actual browser offline/online toggle after startup.
  {
    const ctx=await browser.newContext({viewport});const p=await start(ctx),initial=await state(p);
    await ctx.setOffline(true);await zoom(p);await wait(p,()=>document.querySelector('#status').dataset.streamState==='blocked');
    const failed=await state(p);assert.equal(failed.meshKey,initial.meshKey);
    await ctx.setOffline(false);await ready(p);const recovered=await state(p);
    assert.notEqual(recovered.meshKey,initial.meshKey);assert.equal(recovered.meshKey,recovered.targetKey);
    report.cases.push({name:'browser offline/online recovery',retained:failed.meshKey,recovered:recovered.meshKey,failures:recovered.loadFailures});await ctx.close();
  }
  // No validated coarse mesh exists during a persistent startup error.
  {
    const ctx=await browser.newContext({viewport});let unavailable=true,attempts=0;
    await ctx.route('**/terrain/coarse.bin.gz',route=>{if(unavailable){attempts++;return route.fulfill({status:503,body:'Startup unavailable'});}return route.continue();});
    const p=await ctx.newPage();monitor(p);await p.goto(url,{timeout:60000});
    await wait(p,()=>document.querySelector('#status').dataset.streamState==='startup-blocked');
    assert.equal(attempts,3);assert.equal((await state(p)).meshKey,undefined);
    unavailable=false;await p.locator('#retry').click();await ready(p);const recovered=await state(p);assert.equal(recovered.lod,'20');
    report.cases.push({name:'persistent startup failure then reload',attempts,recovered:recovered.meshKey});await ctx.close();
  }
  assert.equal(report.unexpectedErrors.length,0,report.unexpectedErrors.join('\n'));
  report.status='passed';
}finally{writeFileSync('browser-report/faults.json',JSON.stringify(report,null,2));await browser.close();}
