'use strict';
const ALLOWED_GEOMETRY_KINDS = new Set(['footprint','facade','roof','terrain_reference']);
function createDatabaseAdapter(pool) {
 if (!pool || typeof pool.query !== 'function') throw new TypeError('A PostgreSQL-compatible pool is required');
 return Object.freeze({
  async health() {
   const r = await pool.query('SELECT PostGIS_Version() AS postgis_version');
   return {ok:true, postgisVersion:r.rows[0].postgis_version};
  },
  async upsertBuilding(record) {
   if (!record || typeof record.buildingId !== 'string' || !record.buildingId.trim()) throw new TypeError('buildingId must be a non-empty string');
   const r = await pool.query(`INSERT INTO buildings (building_id,source_version,municipality,source_fingerprint,source_attributes,source_flags)
    VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb)
    ON CONFLICT (building_id) DO UPDATE SET source_version=EXCLUDED.source_version, municipality=EXCLUDED.municipality,
    source_fingerprint=EXCLUDED.source_fingerprint, source_attributes=EXCLUDED.source_attributes,
    source_flags=EXCLUDED.source_flags, updated_at=now()
    WHERE buildings.source_version=EXCLUDED.source_version RETURNING building_id`,
   [record.buildingId,record.sourceVersion||141,record.municipality||'Zug',record.sourceFingerprint||null,
    JSON.stringify(record.sourceAttributes||{}),JSON.stringify(record.sourceFlags||{})]);
   if (!r.rowCount) throw new Error('Source-version conflict; refusing overwrite');
   return r.rows[0];
  },
  async createAuditRun(run) {
   const r=await pool.query(`INSERT INTO audit_runs (engine,engine_version,source_version,commit_sha,status,started_at,summary)
    VALUES ($1,$2,$3,$4,'running',$5,$6::jsonb) RETURNING run_id`,
    [run.engine,run.engineVersion,run.sourceVersion,run.commitSha||null,run.startedAt||new Date().toISOString(),JSON.stringify(run.summary||{})]);
   return r.rows[0];
  },
  async completeAuditRun(runId,status,summary) {
   if (!['passed','failed','cancelled'].includes(status)) throw new TypeError('Invalid audit status');
   await pool.query('UPDATE audit_runs SET status=$2,completed_at=now(),summary=$3::jsonb WHERE run_id=$1',
    [runId,status,JSON.stringify(summary||{})]);
  },
  async recordFingerprint(buildingId,sourceVersion,fingerprint) {
   await pool.query('INSERT INTO source_fingerprints (building_id,source_version,fingerprint) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
    [buildingId,sourceVersion,fingerprint]);
  },
  async recordMetric(metric) {
   await pool.query(`INSERT INTO performance_metrics (build_version,commit_sha,browser,device_profile,metric_name,metric_value,unit,dimensions)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)`,
    [metric.buildVersion,metric.commitSha||null,metric.browser||null,metric.deviceProfile||null,
     metric.name,metric.value,metric.unit,JSON.stringify(metric.dimensions||{})]);
  },
  async recordFinding(f) {
   const r=await pool.query(`INSERT INTO geometry_findings (run_id,building_id,severity,finding_code,message,details)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb) RETURNING finding_id`,
    [f.runId,f.buildingId||null,f.severity,f.code,f.message,JSON.stringify(f.details||{})]);
   return r.rows[0];
  },
  async recordGeometry(buildingId,kind,wkt,srid,fingerprint,properties={}) {
   if (!ALLOWED_GEOMETRY_KINDS.has(kind)) throw new TypeError('Unsupported geometry kind');
   if (typeof wkt!=='string'||!wkt.trim()) throw new TypeError('WKT geometry is required');
   const r=await pool.query(`INSERT INTO building_geometries
    (building_id,geometry_kind,geometry,source_srid,geometry_fingerprint,properties)
    VALUES ($1,$2,ST_GeomFromText($3,$4),$5,$6::jsonb)
    ON CONFLICT (building_id,geometry_kind) DO UPDATE SET geometry=EXCLUDED.geometry,
    source_srid=EXCLUDED.source_srid,geometry_fingerprint=EXCLUDED.geometry_fingerprint,
    properties=EXCLUDED.properties,captured_at=now() RETURNING building_id,geometry_kind`,
    [buildingId,kind,wkt,Number.isInteger(srid)?srid:0,fingerprint||null,JSON.stringify(properties)]);
   return r.rows[0];
  },
  async createTask(t) {
   const r=await pool.query(`INSERT INTO agent_tasks (role,task_type,priority,input,requested_capabilities,max_attempts)
    VALUES ($1,$2,$3,$4::jsonb,$5,$6) RETURNING task_id,status,created_at`,
    [t.role,t.type,t.priority??100,JSON.stringify(t.input||{}),t.capabilities||[],t.maxAttempts??2]);
   return r.rows[0];
  },
  async claimTask(workerId) {
   const c=await pool.connect();
   try {
    await c.query('BEGIN');
    const r=await c.query(`SELECT task_id,role,task_type,input,requested_capabilities,attempt,max_attempts
     FROM agent_tasks WHERE status='queued' AND attempt<max_attempts
     ORDER BY priority ASC,created_at ASC FOR UPDATE SKIP LOCKED LIMIT 1`);
    if (!r.rowCount) { await c.query('COMMIT'); return null; }
    const task=r.rows[0];
    await c.query("UPDATE agent_tasks SET status='claimed',claimed_by=$2,attempt=attempt+1,started_at=now() WHERE task_id=$1",[task.task_id,workerId]);
    await c.query('COMMIT'); return task;
   } catch(e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  },
  async finishTask(id,status,result,error) {
   if (!['succeeded','failed','cancelled'].includes(status)) throw new TypeError('Invalid terminal status');
   await pool.query("UPDATE agent_tasks SET status=$2,result=$3::jsonb,error=$4,completed_at=now() WHERE task_id=$1 AND status IN ('claimed','running')",
    [id,status,result==null?null:JSON.stringify(result),error||null]);
  }
 });
}
module.exports={createDatabaseAdapter};
