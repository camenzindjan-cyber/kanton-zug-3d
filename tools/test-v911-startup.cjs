const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=process.argv[2]||'mobile-extracted';
const html=fs.readFileSync(root+'/index.html','utf8');
const moduleCode=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
new vm.Script('(async()=>{'+moduleCode.replace(/^import .*$/gm,'').replace(/^import .*?;import .*?;$/gm,'')+'})()');
const prefix=moduleCode.slice(moduleCode.indexOf('try{const scene='),moduleCode.indexOf('const fetchGrid='));
assert(prefix.startsWith('try{')&&prefix.includes('const status=')&&prefix.includes('status.dataset.buildingChunks'));
const status={dataset:{}};
class Obj{constructor(){this.position={set(){}};this.domElement={};}add(){}setPixelRatio(){}setSize(){}}
const context={T:{Scene:Obj,Color:Obj,PerspectiveCamera:Obj,WebGLRenderer:Obj},OrbitControls:Obj,innerWidth:414,innerHeight:896,navigator:{userAgent:'iPhone'},devicePixelRatio:2,matchMedia:()=>({matches:true}),document:{body:{append(){}},getElementById:id=>id==='status'?status:{}},loadBuildingOverlay:async()=>({group:{},chunkCount:24})};
(async()=>{await vm.runInNewContext('(async()=>{'+prefix+'}catch(e){throw e;}})()',context);assert.equal(status.dataset.buildingChunks,'24');assert.equal(status.dataset.loadFailures,'0');console.log('PASS: executed actual inline startup prefix with mocked DOM/WebGL; status initialized before new diagnostics');})().catch(e=>{console.error(e);process.exitCode=1;});
if(process.argv.includes('--browser')) (async()=>{
 const {chromium}=require('playwright');const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.error('Browser:',m.text());});
 const url='http://127.0.0.1:8770';await page.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
 await page.goto(url+'/index.html');try{await page.waitForFunction(()=>{const d=document.querySelector('#status')?.dataset;return ['fatal','startup-blocked','context-lost'].includes(d?.streamState)||(d?.streamState==='ready'&&!!d.lod);},{},{timeout:30000});}finally{const state=await page.locator('#status').evaluate(e=>({text:e.textContent,...e.dataset}));console.log('Startup state:',JSON.stringify(state),'page errors:',JSON.stringify(errors));assert.deepEqual(errors,[]);assert.equal(state.streamState,'ready');assert.equal(state.buildingChunks,'24');assert.equal(state.lod,'20');}
 await page.locator('#repair-diagnosis').waitFor({state:'attached',timeout:10000});console.log('PASS: actual Chromium startup and profile initialized');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
