(function (root) {
  'use strict';
  var api={
    inspectBuilding:function(id){
      var rec=root.ZUG_NEW_ENGINE.adapter.getBuilding(id);
      if(!rec) return {buildingId:id,status:'nicht_bewertbar',reason:'Gebaeude-ID nicht vorhanden.'};
      var v=root.ZUG_NEW_ENGINE.polygonValidator.validate(rec.footprint);
      return {buildingId:id,status:v.status,sourceVersion:rec.sourceVersion,pointCount:v.pointCount,area:v.area,orientation:v.orientation,issues:v.issues,relationCounts:v.relations,sourceAttributes:rec.sourceAttributes,sourceFlags:rec.sourceFlags,visualStatus:'visuell_nicht_geprueft',sourceMutated:false};
    },
    buildFacadeCandidate:function(id){
      var rec=root.ZUG_NEW_ENGINE.adapter.getBuilding(id);
      if(!rec) return {ok:false,status:'nicht_bewertbar',reason:'Gebaeude-ID nicht vorhanden.'};
      return root.ZUG_NEW_ENGINE.wallGenerator.buildCandidate(rec,function(x,z){return root.ZUG_NEW_ENGINE.adapter.getTerrainHeight(x,z);},root.THREE);
    },
    scan:function(ids,onProgress,onDone,batchSize){
      var list=ids||Array.from({length:root.ZUG_NEW_ENGINE.adapter.getCount()},function(_,i){return i;}), pos=0, results=[], size=Math.max(1,batchSize||150), budgetMs=8, batches=0;
      function now(){return root.performance&&typeof root.performance.now==='function'?root.performance.now():Date.now();}
      function next(){
        var start=now(), end=Math.min(pos+size,list.length);
        do {
          results.push(api.inspectBuilding(list[pos]));
          pos++;
        } while(pos<end && now()-start<budgetMs);
        batches++;
        if(onProgress) onProgress(pos,list.length,results);
        if(pos<list.length) setTimeout(next,0); else if(onDone) onDone(results,api.summarize(results));
      }
      next();
      return {total:list.length,batchSize:size,timeBudgetMs:budgetMs,sourceMutated:false};
    },
    summarize:function(results){
      var s={total:results.length,valid:0,invalid:0,notAssessed:0,issues:0,sourceMutated:false,visualChecksCompleted:0};
      results.forEach(function(r){if(r.status==='geometrisch_gueltig')s.valid++;else if(r.status==='geometrisch_ungueltig')s.invalid++;else s.notAssessed++;if(r.issues)s.issues+=r.issues.length;if(r.visualStatus==='visuell_geprueft')s.visualChecksCompleted++;});
      return s;
    }
  };
  root.ZUG_NEW_ENGINE=root.ZUG_NEW_ENGINE||{};
  root.ZUG_NEW_ENGINE.pipeline=api;
})(typeof window !== 'undefined' ? window : globalThis);
