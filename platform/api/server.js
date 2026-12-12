'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {persistNe003Report}=require('../integration/ne003-bridge');
const {recordMetric}=require('../monitoring/metrics');
function safeEqual(a,b){const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&x.length>0&&crypto.timingSafeEqual(x,y);}
function readJson(req,limit=1024*1024){return new Promise((resolve,reject)=>{let body='';req.on('data',c=>{body+=c;if(Buffer.byteLength(body)>limit)reject(Object.assign(new Error('Request too large'),{statusCode:413}));});req.on('end',()=>{try{resolve(body?JSON.parse(body):{});}catch(_){reject(Object.assign(new Error('Invalid JSON body'),{statusCode:400}));}});req.on('error',reject);});}
function createServer({db,coordinator,dashboardDir=path.join(__dirname,'..','dashboard'),controlToken=process.env.ZUG_CONTROL_TOKEN,providerStatus=false,buildVersion='146+'}={}){
 if(!db||typeof db.health!=='function')throw new TypeError('Database adapter required');
 const auth=req=>!!controlToken&&safeEqual((req.headers.authorization||'').replace(/^Bearer\s+/i,''),controlToken);
 return http.createServer(async(req,res)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  try{
   if(req.method==='GET'&&req.url==='/api/health'){const database=await db.health();res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({status:'ok',database,providerConfigured:!!providerStatus,buildVersion}));}
   if(req.method==='GET'&&req.url==='/api/overview'){if(!controlToken)throw Object.assign(new Error('ZUG_CONTROL_TOKEN is not configured'),{statusCode:503});if(!auth(req))throw Object.assign(new Error('Unauthorized'),{statusCode:401});const [database,tasks,audits,metrics]=await Promise.all([db.health(),db.listTasks?db.listTasks(12):[],db.listAuditRuns?db.listAuditRuns(8):[],db.listMetrics?db.listMetrics(20):[]]);res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({database,providerConfigured:!!providerStatus,tasks,audits,metrics,buildVersion}));}
   if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(dashboardDir,'index.html')));}
   if(req.method==='POST'&&['/api/tasks','/api/ne003/reports','/api/metrics'].includes(req.url)){
    if(!controlToken)throw Object.assign(new Error('ZUG_CONTROL_TOKEN is not configured'),{statusCode:503});if(!auth(req))throw Object.assign(new Error('Unauthorized'),{statusCode:401});
    const body=await readJson(req,req.url==='/api/tasks'?16384:(req.url==='/api/ne003/reports'?25*1024*1024:512*1024));
    if(req.url==='/api/tasks'){if(!coordinator)throw Object.assign(new Error('Agent provider is not configured'),{statusCode:503});const task=await coordinator.submit(body);res.writeHead(202,{'Content-Type':'application/json'});return res.end(JSON.stringify({accepted:true,task}));}
    if(req.url==='/api/ne003/reports'){const result=await persistNe003Report(db,body,req.headers['x-zug-commit-sha']||null);res.writeHead(201,{'Content-Type':'application/json'});return res.end(JSON.stringify({accepted:true,...result}));}
    const items=Array.isArray(body.metrics)?body.metrics:[body];if(items.length>500)throw Object.assign(new Error('Too many metrics'),{statusCode:413});for(const m of items)await recordMetric(db,{...m,buildVersion:m.buildVersion||buildVersion});res.writeHead(202,{'Content-Type':'application/json'});return res.end(JSON.stringify({accepted:true,count:items.length}));
   }
   res.writeHead(404,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'not_found'}));
  }catch(e){res.writeHead(e.statusCode||400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message||'request_failed'}));}
 });
}
module.exports={createServer,safeEqual};
