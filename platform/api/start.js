'use strict';
const {Pool}=require('pg'),{createDatabaseAdapter}=require('../database/adapter'),{createServer}=require('./server');
if(!process.env.DATABASE_URL){process.stderr.write('DATABASE_URL is required; no server started.\n');process.exitCode=1;}
else{
 const pool=new Pool({connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:30000});
 const server=createServer({db:createDatabaseAdapter(pool)}),port=Number(process.env.PORT||8787);
 server.listen(port,()=>process.stdout.write('ZUG 3D platform API listening on '+port+'\n'));
 const shutdown=async()=>{server.close();await pool.end();};process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
}
