'use strict';
const {Pool}=require('pg'),{createDatabaseAdapter}=require('../database/adapter'),{createServer}=require('./server');
const {createCoordinator}=require('../agents/coordinator'),{createProvider}=require('../agents/provider'),{createAgentExecutor}=require('../agents/executor');
if(!process.env.DATABASE_URL){process.stderr.write('DATABASE_URL is required; no server started.\n');process.exitCode=1;}
else{const pool=new Pool({connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:30000,connectionTimeoutMillis:5000}),db=createDatabaseAdapter(pool);let coordinator=null,providerStatus=false;
 if(process.env.ZUG_AI_API_KEY&&process.env.ZUG_AI_MODEL){const provider=createProvider({provider:process.env.ZUG_AI_PROVIDER||'openai',apiKey:process.env.ZUG_AI_API_KEY,model:process.env.ZUG_AI_MODEL});coordinator=createCoordinator({store:db,executor:createAgentExecutor(provider)});providerStatus=true;}
 const server=createServer({db,coordinator,providerStatus,controlToken:process.env.ZUG_CONTROL_TOKEN}),port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1';server.listen(port,host,()=>process.stdout.write('ZUG 3D platform API listening on '+host+':'+port+'\n'));
 let stopping=false,workerTimer=null;async function pollAgent(){if(stopping||!coordinator)return;try{const result=await coordinator.runOne();workerTimer=setTimeout(pollAgent,result.processed?50:3000);}catch(_){process.stderr.write('Agent worker iteration failed; retrying.\\n');workerTimer=setTimeout(pollAgent,5000);}}if(coordinator)pollAgent();
 const shutdown=async()=>{stopping=true;if(workerTimer)clearTimeout(workerTimer);server.close();await pool.end();};process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);}
