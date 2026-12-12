'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createBrowserTelemetry}=require('../monitoring/browser-telemetry');
test('telemetry emits tile and geometry metrics through injected callback',()=>{const values=[],t=createBrowserTelemetry({onMetric:m=>values.push(m),buildVersion:'146-test'});t.recordTileLoad(12,8,30);t.recordGeometryScan(44,21573);assert.deepEqual(values.map(x=>x.name),['tile_load_ms','visible_tiles','resident_tiles','geometry_scan_ms']);assert.equal(values[3].dimensions.buildingCount,21573);});
