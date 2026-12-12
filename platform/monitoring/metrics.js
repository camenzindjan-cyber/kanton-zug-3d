'use strict';
const ALLOWED_METRICS=new Set(['startup_ms','first_render_ms','fps','memory_mb','tile_load_ms','visible_tiles','resident_tiles','geometry_scan_ms']);
async function recordMetric(db,metric){
 if(!db||typeof db.recordMetric!=='function')throw new TypeError('Metric-capable database adapter required');
 if(!metric||!ALLOWED_METRICS.has(metric.name))throw new Error('Metric name is not allowlisted');
 if(typeof metric.value!=='number'||!Number.isFinite(metric.value))throw new TypeError('Metric value must be finite');
 if(typeof metric.unit!=='string'||!metric.unit.trim())throw new TypeError('Metric unit is required');
 if(metric.value<0)throw new RangeError('Metric value cannot be negative');
 return db.recordMetric(metric);
}
module.exports={recordMetric,ALLOWED_METRICS};
