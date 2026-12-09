/* V145/NE-003 control panel: read-only diagnostics and isolated wall-candidate checks. */
(function(root){'use strict';
 function el(tag,attrs,text){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){n.setAttribute(k,attrs[k]);});if(text!==undefined)n.textContent=text;return n;}
 function download(data,name,type){var blob=new Blob([data],{type:type}),url=URL.createObjectURL(blob),a=el('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1500);}
 function init(){
  if(!document.body||document.getElementById('zug-new-engine-panel'))return;
  var box=el('details',{id:'zug-new-engine-panel'}),summary=el('summary',{},'NE-003 · Gebäude-Engine & Diagnosewerkzeuge');
  box.style.cssText='position:fixed;z-index:30000;right:12px;top:52px;width:min(460px,calc(100vw - 24px));max-height:68vh;overflow:auto;background:rgba(18,24,32,.98);color:#f5f7fa;border:1px solid #607080;border-radius:10px;padding:10px;font:12px/1.45 system-ui;box-shadow:0 4px 24px #0006';
  var desc=el('p',{},'NE-003 läuft parallel zur V141-Bestandsengine. Alle Prüfungen lesen Originaldaten nur über defensive Kopien. Kandidaten werden weder übernommen noch in die Hauptszene eingefügt.');
  var status=el('p',{'aria-live':'polite'},'Initialisiere Diagnosewerkzeuge …');
  var progress=el('progress',{max:'100',value:'0'});progress.style.cssText='width:100%;height:10px';
  var stats=el('div',{});stats.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px';
  var output=el('pre',{});output.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto;background:#0b1118;padding:8px;border-radius:6px';
  var controls=el('div',{});controls.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center';
  var idInput=el('input',{type:'number',min:'0',step:'1',inputmode:'numeric','aria-label':'Gebäude-ID',placeholder:'Gebäude-ID'});
  idInput.style.cssText='width:125px;min-height:32px;background:#111b25;color:#fff;border:1px solid #71869a;border-radius:6px;padding:5px;font:inherit';
  var scan=el('button',{},'Vollscan starten'),inspect=el('button',{},'Gebäude prüfen'),wall=el('button',{},'Fassaden-Kandidat prüfen'),targets=el('button',{},'14 NE-002-Ziele'),candidates=el('button',{},'Reparaturkandidaten'),reportBtn=el('button',{},'JSON exportieren'),issuesBtn=el('button',{},'CSV exportieren'),htmlBtn=el('button',{},'HTML exportieren');
  [scan,inspect,wall,targets,candidates,reportBtn,issuesBtn,htmlBtn].forEach(function(b){b.type='button';b.style.cssText='background:#263849;color:white;border:1px solid #71869a;border-radius:6px;padding:7px 9px;font:inherit;cursor:pointer'});
  var last=null,scanBusy=false;
  function say(s){status.textContent=s;}
  function showStats(items){stats.textContent='';items.forEach(function(x){var c=el('div',{});c.style.cssText='padding:6px;background:#26313d;border-radius:5px;overflow-wrap:anywhere';c.textContent=x[0]+': '+String(x[1]);stats.appendChild(c);});}
  function showReport(r,label){
   last=r;var s=r.summary||{};
   showStats([['Engine',r.engine||'NE-002'],['Gebäude',s.total===undefined?'—':Number(s.total).toLocaleString('de-CH')],['Gültig',s.valid===undefined?'—':s.valid],['Auffällig',s.invalid===undefined?'—':s.invalid],['Befunde',s.issues===undefined?'—':s.issues],['Kandidaten',s.safeRepairCandidates===undefined?(r.repairCandidates||[]).length:s.safeRepairCandidates],['Speicher',r.storageMode||'—'],['Dachmessdaten',s.roofMeasurementBuildings===undefined?'—':s.roofMeasurementBuildings],['Dach-UV-Daten',s.roofUVBuildings===undefined?'—':s.roofUVBuildings],['Dachkacheln',s.roofTileKeysAvailable===undefined?'—':s.roofTileKeysAvailable],['Dach-Mesh geprüft',s.roofGeometryValidated===undefined?0:s.roofGeometryValidated],['Sichtprüfung',s.visualChecksCompleted===undefined?0:s.visualChecksCompleted]]);
   output.textContent=JSON.stringify(r,null,2);
   say(label+' abgeschlossen. Quelldaten unverändert; keine Reparatur und keine Szenenintegration.');
  }
  function runScan(){
   if(scanBusy)return;scanBusy=true;scan.disabled=true;stats.textContent='';progress.value=0;say('Vollscan läuft …');output.textContent='';
   root.ZUG_NEW_ENGINE.auditRunner.run({batchSize:40,onProgress:function(p){progress.value=p.total?Math.round(p.done/p.total*100):0;say('Gebäudescan: '+p.done.toLocaleString('de-CH')+' / '+p.total.toLocaleString('de-CH')+' · '+p.invalid+' auffällig');}})
    .then(function(r){r.storageMode=root.ZUG_NEW_ENGINE.auditStore.storageMode();showReport(r,'NE-003-Vollscan');})
    .catch(function(e){say('Vollscan fehlgeschlagen: '+String(e&&e.message||e));})
    .finally(function(){scanBusy=false;scan.disabled=false;});
  }
  function getId(){var raw=idInput.value;if(raw.trim()===''){say('Bitte eine Gebäude-ID eingeben.');return null;}var id=Number(raw);if(!Number.isSafeInteger(id)||id<0){say('Gebäude-ID muss eine nichtnegative ganze Zahl sein.');return null;}return id;}
  scan.addEventListener('click',runScan);
  inspect.addEventListener('click',function(){var id=getId();if(id===null)return;try{var r=root.ZUG_NEW_ENGINE.pipeline.inspectBuilding(id);showReport({engine:'NE-003 Einzelprüfung',projectVersion:145,summary:{total:1,valid:r.status==='geometrisch_gueltig'?1:0,invalid:r.status==='geometrisch_ungueltig'?1:0,issues:(r.issues||[]).length,visualChecksCompleted:0},results:[r],safety:{sourceReadOnly:true,sourceMutated:false,automaticRepairApplied:false,sceneIntegration:false}},'Einzelprüfung Gebäude '+id);}catch(e){say('Einzelprüfung fehlgeschlagen: '+e.message);}});
  wall.addEventListener('click',function(){var id=getId();if(id===null)return;try{var r=root.ZUG_NEW_ENGINE.pipeline.buildFacadeCandidate(id);var meta=r.metadata||{};var meshValidation=r.geometry?root.ZUG_NEW_ENGINE.wallGenerator.validateGeometry(r.geometry):null;var result={engine:'NE-003 Fassaden-Kandidat',buildingId:id,status:r.status||'nicht_verfuegbar',ok:!!r.ok,reason:r.reason||null,validation:r.validation||null,meshValidation:meshValidation,metadata:meta,geometryCreated:!!(r.geometry),insertedIntoMainScene:false,sourceMutated:false};if(r.geometry&&typeof r.geometry.dispose==='function')r.geometry.dispose();showReport({engine:'NE-003 Fassaden-Kandidat',projectVersion:145,summary:{total:1,valid:r.ok?1:0,invalid:r.status==='geometrisch_ungueltig'?1:0,issues:(r.validation&&r.validation.issues||[]).length,visualChecksCompleted:0},results:[result],safety:{sourceReadOnly:true,sourceMutated:false,automaticRepairApplied:false,sceneIntegration:false}},'Fassaden-Kandidatenprüfung Gebäude '+id);}catch(e){say('Fassaden-Kandidatenprüfung fehlgeschlagen: '+e.message);}});
  targets.addEventListener('click',function(){try{var r=root.ZUG_NEW_ENGINE.ne002.analyze();showReport({engine:'NE-002 Zielgebäudeanalyse',projectVersion:145,summary:r.summary,results:r.results,safety:r.safety},'NE-002-Analyse der 14 Zielgebäude');}catch(e){say('NE-002-Fehler: '+e.message);}});
  candidates.addEventListener('click',function(){var r=root.ZUG_NEW_ENGINE.auditRunner.lastReport;if(!r){say('Zuerst den NE-003-Vollscan abschliessen.');return;}showReport({engine:'NE-003 Reparaturkandidaten – nur Vorschläge',projectVersion:145,summary:{total:(r.repairCandidates||[]).length,valid:0,invalid:0,issues:0,visualChecksCompleted:0},results:r.repairCandidates||[],safety:{sourceReadOnly:true,sourceMutated:false,automaticRepairApplied:false,sceneIntegration:false}},'Kandidatenliste');});
  reportBtn.addEventListener('click',function(){if(!last){say('Zuerst eine Prüfung ausführen.');return;}download(JSON.stringify(last,null,2),'Kanton-Zug-3D-V145-Pruefbericht.json','application/json');});
  issuesBtn.addEventListener('click',function(){if(!last){say('Zuerst eine Prüfung ausführen.');return;}var rows=['Gebäude-ID;Status;Befunde;Visuell'];(last.results||last.issues||[]).forEach(function(x){rows.push([x.buildingId===undefined?x.id:x.buildingId,x.status||'',(x.issues||[]).length,x.visualStatus||'visuell_nicht_geprueft'].join(';'));});download(rows.join('\n'),'Kanton-Zug-3D-V145-Pruefergebnisse.csv','text/csv;charset=utf-8');});
  htmlBtn.addEventListener('click',function(){if(!last){say('Zuerst eine Prüfung ausführen.');return;}function exportNow(){var exporter=root.ZUG_NEW_ENGINE.reportExporter;if(!exporter){say('HTML-Exporter konnte nicht geladen werden.');return;}download(exporter.toHTML(last),'Kanton-Zug-3D-V145-Pruefbericht.html','text/html;charset=utf-8');}if(root.ZUG_NEW_ENGINE.reportExporter){exportNow();return;}var script=el('script',{src:'new-engine/report-exporter.js'});script.onload=exportNow;script.onerror=function(){say('HTML-Exporter konnte nicht geladen werden.');};document.head.appendChild(script);});
  controls.appendChild(idInput);[inspect,wall,scan,targets,candidates,reportBtn,issuesBtn,htmlBtn].forEach(function(b){controls.appendChild(b);});
  box.appendChild(summary);box.appendChild(desc);box.appendChild(controls);box.appendChild(status);box.appendChild(progress);box.appendChild(stats);box.appendChild(output);document.body.appendChild(box);
  try{var api=root.ZUG_NEW_ENGINE,meta=api.adapter.getMetadata();say('Engine geladen: NE-003 · V141 read-only · '+Number(meta.buildingCount).toLocaleString('de-CH')+' Gebäude. Automatischer Vollscan startet …');setTimeout(runScan,1200);}catch(e){say('Engine nicht startbereit: '+String(e&&e.message||e));}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:globalThis);
