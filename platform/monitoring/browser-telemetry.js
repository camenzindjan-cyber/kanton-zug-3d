(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.ZUG_PLATFORM_TELEMETRY=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 function createBrowserTelemetry(options){options=options||{};var onMetric=options.onMetric||function(){},buildVersion=options.buildVersion||'146+',browser=options.browser||(typeof navigator!=='undefined'?navigator.userAgent:'unknown'),deviceProfile=options.deviceProfile||(typeof navigator!=='undefined'&&/iPhone|Android|Mobile/i.test(navigator.userAgent)?'mobile':'desktop'),marks=new Map(),frames=0,windowStart=0,raf=null,stopped=false;
  if(typeof onMetric!=='function')throw new TypeError('onMetric callback required');
  function emit(name,value,unit,dimensions){if(Number.isFinite(value)&&value>=0)onMetric({name:name,value:value,unit:unit,buildVersion:buildVersion,browser:browser,deviceProfile:deviceProfile,dimensions:dimensions||{},recordedAt:new Date().toISOString()});}
  function mark(name){if(typeof performance!=='undefined')marks.set(name,performance.now());}
  function measure(name,start,end,unit){if(marks.has(start)&&marks.has(end))emit(name,marks.get(end)-marks.get(start),unit||'ms');}
  function frame(now){if(stopped)return;frames++;if(!windowStart)windowStart=now;if(now-windowStart>=5000){emit('fps',frames/((now-windowStart)/1000),'frames_per_second');frames=0;windowStart=now;}raf=requestAnimationFrame(frame);}
  function start(){if(typeof performance!=='undefined'){var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];if(nav)emit('startup_ms',nav.domContentLoadedEventEnd,'ms',{source:'navigation'});if(performance.memory&&Number.isFinite(performance.memory.usedJSHeapSize))emit('memory_mb',performance.memory.usedJSHeapSize/1048576,'MB',{source:'js_heap'});}if(typeof requestAnimationFrame==='function')raf=requestAnimationFrame(frame);}
  function stop(){stopped=true;if(raf!==null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(raf);}
  function recordTileLoad(ms,visible,resident){emit('tile_load_ms',ms,'ms');if(Number.isFinite(visible))emit('visible_tiles',visible,'tiles');if(Number.isFinite(resident))emit('resident_tiles',resident,'tiles');}
  function recordGeometryScan(ms,count){emit('geometry_scan_ms',ms,'ms',{buildingCount:Number.isFinite(count)?count:null});}
  return Object.freeze({start:start,stop:stop,mark:mark,measure:measure,recordTileLoad:recordTileLoad,recordGeometryScan:recordGeometryScan,emit:emit});
 }
 return {createBrowserTelemetry:createBrowserTelemetry};
});
