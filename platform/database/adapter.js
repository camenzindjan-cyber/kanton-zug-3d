'use strict';
const ALLOWED_GEOMETRY_KINDS=new Set(['footprint','facade','roof','terrain_reference']);
function createDatabaseAdapter(pool){
 if(!pool||typeof pool.query!=='function')throw new TypeError('A PostgreSQL-compatible pool is required');
 return Object.freeze({
  async health(){const r=await pool.query('SELECT PostGIS_Version() AS postgis_version');return {ok:true,postgisVersion:r.rows[0].postgis_version};},
  async upsertBuildings(records){
   if(!Array.isArray(records)||!records.length)return 0;
   const rows=records.map(x=>({building_id:String(x.buildingId),source_version:x.sourceVersion||141,municipality:x.municipality||'Zug'}));
   const r=await pool.query(`INSERT INTO buildings(building_id,source_version,municipality)
    SELECT x.building_id,x.source_version,x.municipality FROM jsonb_to_recordset($1::jsonb) AS x(building_id text,source_version integer,municipality text)
    ON CONFLICT(building_id) DO UPDATE SET municipality=EXCLUDED.municipality,updated_at=now()
    WHERE buildings.source_version=EXCLUDED.source_version RETURNING building_id`,[JSON.stringify(rows)]);
   if(r.rowCount!==rows.length)throw new Error('Source-version conflict in batch; refusing overwrite');return r.rowCount;
  },
  async recordFindingsBatch(items){
   if(!Array.isArray(items)||!items.length)return 0;
   const r=await pool.query(`INSERT INTO geometry_findings(run_id,building_id,severity,finding_code,message,details)
    SELECT x.run_id,x.building_id,x.severity,x.code,x.message,x.details
    FROM jsonb_to_recordset($1::jsonb) AS x(run_id uuid,building_id text,severity text,code text,message text,details jsonb)`,[JSON.stringify(items)]);
   return r.rowCount;
  },
  async upsertBuilding(x){if(!x||typeof x.buildingId!=='string'||!x.buildingId.trim())throw new TypeError('buildingId must be a non-empty string');
   const r=await pool.query(`INSERT INTO buildings(building_id,source_version,municipality,source_fingerprint,source_attributes,source_flags) VALUES($1,$2,$3,$4,$5::jsonb,$6::jsonb)
    ON CONFLICT(building_id) DO UPDATE SET municipality=EXCLUDED.municipality,source_fingerprint=COALESCE(EXCLUDED.source_fingerprint,buildings.source_fingerprint),
    source_attributes=CASE WHEN EXCLUDED.source_attributes='{}'::jsonb THEN buildings.source_attributes ELSE EXCLUDED.source_attributes END,
    source_flags=CASE WHEN EXCLUDED.source_flags='{}'::jsonb THEN buildings.source_flags ELSE EXCLUDED.source_flags END,updated_at=now()
    WHERE buildings.source_version=EXCLUDED.source_version RETURNING building_id`,
   [x.buildingId,x.sourceVersion||141,x.municipality||'Zug',x.sourceFingerprint||null,JSON.stringify(x.sourceAttributes||{}),JSON.stringify(x.sourceFlags||{})]);
   if(!r.rowCount)throw new Error('Source-version conflict; refusing overwrite');return r.rows[0];},
  async createAuditRun(x){const r=await pool.query(`INSERT INTO audit_runs(engine,engine_version,source_version,commit_sha,status,started_at,summary) VALUES($1,$2,$3,$4,'running',$5,$6::jsonb) RETURNING run_id`,
   [x.engine,x.engineVersion,x.sourceVersion,x.commitSha||null,x.startedAt||new Date().toISOString(),JSON.stringify(x.summary||{})]);return r.rows[0];},
  async completeAuditRun(id,status,summary){if(!['passed','failed','cancelled'].includes(status))throw new TypeError('Invalid audit status');await pool.query('UPDATE audit_runs SET status=$2,completed_at=now(),summary=$3::jsonb WHERE run_id=$1',[id,status,JSON.stringify(summary||{})]);},
  async recordFingerprint(id,v,f){await pool.query('INSERT INTO source_fingerprints(building_id,source_version,fingerprint) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[id,v,f]);},
  async recordMetric(m){await pool.query('INSERT INTO performance_metrics(build_version,commit_sha,browser,device_profile,metric_name,metric_value,unit,dimensions) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb)',[m.buildVersion,m.commitSha||null,m.browser||null,m.deviceProfile||null,m.name,m.value,m.unit,JSON.stringify(m.dimensions||{})]);},
  async recordFinding(f){const r=await pool.query('INSERT INTO geometry_findings(run_id,building_id,severity,finding_code,message,details) VALUES($1,$2,$3,$4,$5,$6::jsonb) RETURNING finding_id',[f.runId,f.buildingId||null,f.severity,f.code,f.message,JSON.stringify(f.details||{})]);return r.rows[0];},
  async recordGeometry(id,kind,wkt,srid,fingerprint,properties={}){if(!ALLOWED_GEOMETRY_KINDS.has(kind))throw new TypeError('Unsupported geometry kind');if(typeof wkt!=='string'||!wkt.trim())throw new TypeError('WKT geometry is required');
   const r=await pool.query('INSERT INTO building_geometries(building_id,geometry_kind,geometry,source_srid,geometry_fingerprint,properties) VALUES($1,$2,ST_GeomFromText($3,$4),$5,$6::jsonb) ON CONFLICT(building_id,geometry_kind) DO UPDATE SET geometry=EXCLUDED.geometry,source_srid=EXCLUDED.source_srid,geometry_fingerprint=EXCLUDED.geometry_fingerprint,properties=EXCLUDED.properties,captured_at=now() RETURNING building_id,geometry_kind',[id,kind,wkt,Number.isInteger(srid)?srid:0,fingerprint||null,JSON.stringify(properties)]);return r.rows[0];},
  async createTask(t){const r=await pool.query('INSERT INTO agent_tasks(role,task_type,priority,input,requested_capabilities,max_attempts) VALUES($1,$2,$3,$4::jsonb,$5,$6) RETURNING task_id,status,created_at',[t.role,t.type,t.priority??100,JSON.stringify(t.input||{}),t.capabilities||[],t.maxAttempts??2]);return r.rows[0];},
  async claimTask(workerId){const c=await pool.connect();try{await c.query('BEGIN');const r=await c.query("SELECT task_id,role,task_type,input,requested_capabilities,attempt,max_attempts FROM agent_tasks WHERE status='queued' AND attempt<max_attempts ORDER BY priority,created_at FOR UPDATE SKIP LOCKED LIMIT 1");if(!r.rowCount){await c.query('COMMIT');return null;}const t=r.rows[0];await c.query("UPDATE agent_tasks SET status='claimed',claimed_by=$2,attempt=attempt+1,started_at=now() WHERE task_id=$1",[t.task_id,workerId]);await c.query('COMMIT');return t;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}},
  async finishTask(id,status,result,error){if(!['succeeded','failed','cancelled'].includes(status))throw new TypeError('Invalid terminal status');await pool.query("UPDATE agent_tasks SET status=$2,result=$3::jsonb,error=$4,completed_at=now() WHERE task_id=$1 AND status IN ('claimed','running')",[id,status,result==null?null:JSON.stringify(result),error||null]);},
  async listTasks(n=12){return (await pool.query('SELECT task_id,role,task_type,status,priority,attempt,max_attempts,created_at,started_at,completed_at FROM agent_tasks ORDER BY created_at DESC LIMIT $1',[Math.max(1,Math.min(100,Number(n)||12))])).rows;},
  async listAuditRuns(n=8){return (await pool.query('SELECT run_id,engine,engine_version,source_version,status,started_at,completed_at,summary FROM audit_runs ORDER BY created_at DESC LIMIT $1',[Math.max(1,Math.min(50,Number(n)||8))])).rows;},
  async listMetrics(n=20){return (await pool.query('SELECT metric_id,build_version,browser,device_profile,metric_name,metric_value,unit,recorded_at FROM performance_metrics ORDER BY recorded_at DESC LIMIT $1',[Math.max(1,Math.min(200,Number(n)||20))])).rows;}
 });
}
module.exports={createDatabaseAdapter};
