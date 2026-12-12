'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
function createServer({db,coordinator,dashboardDir=path.join(__dirname,'..','dashboard')}){
 if(!db||typeof db.health!=='function')throw new TypeError('Database adapter required');
 return http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');
  try{
   if(req.method==='GET'&&req.url==='/api/health'){
    const health=await db.health();res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({status:'ok',database:health}));
   }
   if(req.method==='POST'&&req.url==='/api/tasks'){
    if(!coordinator)throw Object.assign(new Error('Agent coordinator is not configured'),{statusCode:503});
    let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>16384)throw Object.assign(new Error('Request too large'),{statusCode:413});}
    const created=await coordinator.submit(JSON.parse(body));res.writeHead(202,{'Content-Type':'application/json'});return res.end(JSON.stringify({accepted:true,task:created}));
   }
   if(req.method==='GET'&&(req.url==='/'||req.url==='/index.html')){
    const html=fs.readFileSync(path.join(dashboardDir,'index.html'));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html);
   }
   res.writeHead(404,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'not_found'}));
  }catch(error){const status=error.statusCode||400;res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({error:error.message||'request_failed'}));}
 });
}
module.exports={createServer};
