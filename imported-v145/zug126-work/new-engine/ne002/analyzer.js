/* NE-002: read-only forensic analysis of NE-001 footprint findings. */
(function (root) {
  'use strict';
  var TARGET_IDS = Object.freeze([374,824,826,2286,2294,5454,12847,14501,14502,17244,17524,18549,20843,20856]);
  var BASELINE = Object.freeze({
    374:{points:20,area:-1799.5,types:{doppelter_punkt:1,t_kontakt:3}},
    824:{points:17,area:204.5,types:{doppelter_punkt:1,t_kontakt:2,kollinear_kontakt:1}},
    826:{points:18,area:223.5,types:{t_kontakt:1}},
    2286:{points:10,area:713.5,types:{doppelter_punkt:1,t_kontakt:4}},
    2294:{points:15,area:312,types:{doppelter_punkt:1,t_kontakt:4}},
    5454:{points:7,area:90,types:{kollinear_ueberlappung:1}},
    12847:{points:35,area:-767.5,types:{doppelter_punkt:1,t_kontakt:4}},
    14501:{points:10,area:-189.5,types:{doppelter_punkt:1,t_kontakt:4}},
    14502:{points:19,area:533.5,types:{doppelter_punkt:1,t_kontakt:4}},
    17244:{points:72,area:-4283.5,types:{t_kontakt:2}},
    17524:{points:89,area:-930,types:{t_kontakt:11}},
    18549:{points:9,area:-25,types:{doppelter_punkt:1,t_kontakt:2,kollinear_kontakt:1}},
    20843:{points:6,area:-29.5,types:{t_kontakt:1}},
    20856:{points:6,area:12.5,types:{kreuzung:1}}
  });
  function clonePoint(p){return [Number(p[0]),Number(p[1])];}
  function edgeEvidence(ring,index){return {edgeIndex:index,start:clonePoint(ring[index]),end:clonePoint(ring[(index+1)%ring.length])};}
  function classify(type){
    if(type==='kreuzung') return {severity:'kritisch',meaning:'Nicht benachbarte Segmente kreuzen sich; der Ring ist an dieser Stelle selbstschneidend.',nextStep:'Koordinaten und Segmentlage in einer Karten-/Geometrieansicht prüfen.'};
    if(type==='kollinear_ueberlappung') return {severity:'hoch',meaning:'Zwei nicht benachbarte Segmente liegen teilweise auf derselben Geraden und überdecken sich.',nextStep:'Überlappungsstrecke und mögliche doppelte Randführung visuell prüfen.'};
    if(type==='doppelter_punkt') return {severity:'hoch',meaning:'Dieselbe Koordinate kommt an zwei nicht identischen Ringpositionen vor.',nextStep:'Punktfolge und angrenzende Segmente prüfen; keine automatische Entfernung.'};
    if(type==='kollinear_kontakt') return {severity:'mittel',meaning:'Nicht benachbarte Segmente berühren sich kollinear an einem Kontaktpunkt.',nextStep:'Kontaktstelle und beabsichtigte Ringtopologie prüfen.'};
    if(type==='t_kontakt') return {severity:'mittel',meaning:'Ein Endpunkt eines Segments liegt auf einem anderen, nicht benachbarten Segment.',nextStep:'Kontaktstelle und Quellpunktfolge visuell prüfen; nicht pauschal auftrennen.'};
    return {severity:'pruefen',meaning:'Geometrischer Befund ohne hinterlegte Detailklassifikation.',nextStep:'Manuelle Prüfung erforderlich.'};
  }
  function inspect(id){
    var rec=root.ZUG_NEW_ENGINE.adapter.getBuilding(id);
    if(!rec) return {buildingId:id,status:'nicht_bewertbar',sourceMutated:false};
    var ring=rec.footprint.map(clonePoint), v=root.ZUG_NEW_ENGINE.polygonValidator.validate(ring);
    var issues=v.issues.map(function(issue){
      var out={type:issue.type,classification:classify(issue.type)};
      if(Number.isInteger(issue.first)){out.firstVertex=issue.first;out.secondVertex=issue.second;out.coordinate=clonePoint(ring[issue.first]);}
      if(Number.isInteger(issue.vertex)){out.vertex=issue.vertex;out.coordinate=clonePoint(ring[issue.vertex]);}
      if(Number.isInteger(issue.edge)){out.edge=edgeEvidence(ring,issue.edge);}
      if(Number.isInteger(issue.edgeA)){out.edgeA=edgeEvidence(ring,issue.edgeA);out.edgeB=edgeEvidence(ring,issue.edgeB);}
      return out;
    });
    var counts={};issues.forEach(function(x){counts[x.type]=(counts[x.type]||0)+1;});
    var base=BASELINE[id]||null;
    var baselineMatch=!!base && base.points===v.pointCount && Math.abs(base.area-v.area)<1e-7 && JSON.stringify(base.types)===JSON.stringify(counts);
    return {buildingId:id,status:v.status,sourceVersion:rec.sourceVersion,pointCount:v.pointCount,signedArea:v.area,orientation:v.orientation,issueCount:issues.length,issueCounts:counts,issues:issues,sourceAttributes:rec.sourceAttributes.slice(),sourceFlags:Object.assign({},rec.sourceFlags),baseline:{matched:baselineMatch,expected:base||null},visualStatus:'visuell_nicht_geprueft',sourceMutated:false,automaticRepairApplied:false,sceneIntegration:false};
  }
  function analyze(ids){
    var list=(ids||TARGET_IDS).slice(),results=list.map(inspect),summary={total:results.length,valid:0,invalid:0,notAssessed:0,baselineMatched:0,baselineMismatch:0,issueCounts:{},criticalBuildings:[],sourceMutated:false,automaticRepairs:0,sceneIntegrations:0,visualChecksCompleted:0};
    results.forEach(function(r){
      if(r.status==='geometrisch_gueltig')summary.valid++;else if(r.status==='geometrisch_ungueltig')summary.invalid++;else summary.notAssessed++;
      if(r.baseline){if(r.baseline.matched)summary.baselineMatched++;else summary.baselineMismatch++;}
      Object.keys(r.issueCounts||{}).forEach(function(k){summary.issueCounts[k]=(summary.issueCounts[k]||0)+r.issueCounts[k];});
      if((r.issueCounts||{}).kreuzung)summary.criticalBuildings.push(r.buildingId);
    });
    return {engine:'NE-002',engineVersion:'1.0.0',sourceEngine:'NE-001',sourceVersion:141,run:'target-footprint-forensic-analysis',timestamp:new Date().toISOString(),scope:'Nur die 14 im NE-001-Bericht als geometrisch ungueltig markierten Gebaeude.',summary:summary,results:results,safety:{readOnly:true,sourceMutated:false,automaticRepair:false,convexHullFallback:false,mainSceneIntegration:false,visualChecksCompleted:0}};
  }
  root.ZUG_NEW_ENGINE=root.ZUG_NEW_ENGINE||{};
  root.ZUG_NEW_ENGINE.ne002={version:'1.0.0',targetIds:TARGET_IDS,baseline:BASELINE,inspect:inspect,analyze:analyze};
})(typeof window!=='undefined'?window:globalThis);
