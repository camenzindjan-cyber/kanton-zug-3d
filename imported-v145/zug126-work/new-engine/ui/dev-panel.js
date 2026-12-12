/* V145/NE-003 control panel: read-only diagnostics and isolated wall-candidate checks. */
(function(root){'use strict';
 // The legacy page marks the main scene ready before its asynchronous forest
 // image callback completes. That callback may later emit "Wald gebaut".
 // Keep readiness monotonic so diagnostics and release gates cannot regress.
 var initialStep = window.__schritt || 'unknown';
 window.__startupReady = window.__startupReady === true || initialStep === 'fertig' || (window.__p && typeof window.__p.aufbauMs === 'function');
 window.__startupSteps = window.__startupSteps || [];
 if (window.__startupReady && !window.__startupReadyAt) {
  window.__startupReadyAt = window.__p && typeof window.__p.aufbauMs === 'function'
   ? window.__p.aufbauMs() : Math.round(performance.now());
 }
 if (typeof window.__SCHRITT === 'function') {
  var originalStep = window.__SCHRITT;
  window.__SCHRITT = function(step) {
   if (window.__startupReady && step !== 'fertig') {
    window.__lastBackgroundStep = step;
    return;
   }
   window.__startupSteps.push({step:String(step), atMs:Math.round(performance.now())});
   if (step === 'fertig') {
    window.__startupReady = true;
    window.__startupReadyAt = window.__startupReadyAt || Math.round(performance.now());
   }
   return originalStep.apply(this, arguments);
  };
 }
 window.__startupTelemetry = {
  ready: window.__startupReady,
  readyAtMs: window.__startupReadyAt || null,
  initialStep: initialStep,
  forestStatus: window.__waldStatus || 'pending'
 };
 function el(tag,attrs,text){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){n.setAttribute(k,attrs[k]);});if(text!==undefined)n.textContent=text;return n;}
 function download(data,name,type){var blob=new Blob([data],{type:type}),url=URL.createObjectURL(blob),a=el('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1500);}
 function init(){
  if(!document.body||document.getElementById('zug-new-engine-panel'))return;
  var box=el('details',{id:'zug-new-engine-panel'}),summary=el('summary',{},'Prüfer öffnen · NE-003');
  // The itch.io build keeps diagnostics inside the existing HUD menu. The
  // entire section is therefore hidden until the user opens ☰.
  box.style.cssText='position:relative;z-index:auto;right:auto;top:auto;width:100%;max-width:100%;max-height:none;overflow:visible;box-sizing:border-box;background:rgba(18,24,32,.98);color:#f5f7fa;border:1px solid #607080;border-radius:10px;padding:10px;font:12px/1.45 system-ui;box-shadow:0 4px 18px #0004';
  if(!root.ZUG_PLATFORM_TELEMETRY){var telemetryScript=document.createElement('script');telemetryScript.src='new-engine/monitoring/browser-telemetry.js';telemetryScript.onload=function(){root.__ZUG_PLATFORM_METRICS=root.__ZUG_PLATFORM_METRICS||[];root.__ZUG_PLATFORM_TELEMETRY_COLLECTOR=root.ZUG_PLATFORM_TELEMETRY.createBrowserTelemetry({onMetric:function(m){if(root.__ZUG_PLATFORM_METRICS.length<500)root.__ZUG_PLATFORM_METRICS.push(m);}});root.__ZUG_PLATFORM_TELEMETRY_COLLECTOR.start();};document.head.appendChild(telemetryScript);}
  var desc=el('p',{},'NE-003 läuft parallel zur V141-Bestandsengine. Alle Prüfungen lesen Originaldaten nur über defensive Kopien. Kandidaten werden weder übernommen noch in die Hauptszene eingefügt.');
  var status=el('p',{'aria-live':'polite'},'Initialisiere Diagnosewerkzeuge …');
  var progress=el('progress',{max:'100',value:'0'});progress.style.cssText='width:100%;height:10px';
  var stats=el('div',{});stats.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px';
  var output=el('pre',{});output.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto;background:#0b1118;padding:8px;border-radius:6px';
  var controls=el('div',{});controls.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center';
  var idInput=el('input',{type:'number',min:'0',step:'1',inputmode:'numeric','aria-label':'Gebäude-ID',placeholder:'Gebäude-ID'});
  var scan=el('button',{},'Vollscan starten'),inspect=el('button',{},'Gebäude prüfen'),wall=el('button',{},'Fassaden-Kandidat prüfen'),targets=el('button',{},'14 NE-002-Ziele'),candidates=el('button',{},'Reparaturkandidaten'),reportBtn=el('button',{},'JSON exportieren'),issuesBtn=el('button',{},'CSV exportieren'),htmlBtn=el('button',{},'HTML exportieren'),liveBtn=el('button',{},'Live-Mesh/Dach prüfen'),uploadBtn=el('button',{},'Vollscan sicher übertragen'),metricsBtn=el('button',{},'Browser-Messwerte übertragen'),apiInput=el('input',{type:'text','aria-label':'Plattform-Endpunkt',placeholder:'/api/ne003/reports'}),tokenInput=el('input',{type:'password','aria-label':'Plattform-Control-Token',placeholder:'Control Token'});
  idInput.style.cssText='width:125px;min-height:32px;background:#111b25;color:#fff;border:1px solid #71869a;border-radius:6px;padding:5px;font:inherit';
  apiInput.style.cssText='width:170px;min-height:32px;background:#111b25;color:#fff;border:1px solid #71869a;border-radius:6px;padding:5px;font:inherit';apiInput.value='/api/ne003/reports';
  tokenInput.autocomplete='off';tokenInput.style.cssText='width:140px;min-height:32px;background:#111b25;color:#fff;border:1px solid #71869a;border-radius:6px;padding:5px;font:inherit';
  var controlCenter=el('section',{});controlCenter.style.cssText='display:grid;gap:6px;margin:8px 0;padding:8px;background:#202c38;border-radius:7px';
  var controlTitle=el('strong',{},'Control Center');
  var agentStatus=el('div',{},'KI-Agenten: Provider-Schnittstelle vorbereitet · Backend nicht verbunden');
  var engineStatus=el('div',{},'NE-003: wird initialisiert …');
  var databaseStatus=el('div',{},'Datenbank: wird geprüft …');
  var monitoringStatus=el('div',{},'Monitoring: keine Messwerte');
  var taskTitle=el('strong',{},'Aufgabenverwaltung');
  var taskInput=el('input',{type:'text',placeholder:'Neue Aufgabe …','aria-label':'Neue Control-Center-Aufgabe'});taskInput.style.cssText='width:100%;box-sizing:border-box;min-height:34px;background:#111b25;color:#fff;border:1px solid #71869a;border-radius:6px;padding:6px;font:inherit';
  var taskAdd=el('button',{},'Aufgabe speichern');taskAdd.type='button';taskAdd.style.cssText='background:#263849;color:white;border:1px solid #71869a;border-radius:6px;padding:7px 9px;font:inherit;cursor:pointer';
  var taskList=el('div',{});taskList.style.cssText='display:grid;gap:5px;max-height:150px;overflow:auto';
  controlCenter.appendChild(controlTitle);[agentStatus,engineStatus,databaseStatus,monitoringStatus].forEach(function(n){n.style.cssText='overflow-wrap:anywhere';controlCenter.appendChild(n);});controlCenter.appendChild(taskTitle);controlCenter.appendChild(taskInput);controlCenter.appendChild(taskAdd);controlCenter.appendChild(taskList);
  [scan,inspect,wall,targets,candidates,reportBtn,issuesBtn,htmlBtn,liveBtn,uploadBtn,metricsBtn].forEach(function(b){b.type='button';b.style.cssText='background:#263849;color:white;border:1px solid #71869a;border-radius:6px;padding:7px 9px;font:inherit;cursor:pointer'});
  var last=null,scanBusy=false;
  function say(s){status.textContent=s;}
  function updateControlCenter(){
   var api=root.ZUG_NEW_ENGINE||{},meta=null;try{meta=api.adapter&&api.adapter.getMetadata?api.adapter.getMetadata():null;}catch(e){}
   engineStatus.textContent='NE-003: '+(meta?'bereit · '+Number(meta.buildingCount||0).toLocaleString('de-CH')+' Gebäude · V141 read-only':'nicht verfügbar');
   databaseStatus.textContent='Datenbank: '+(api.auditStore?api.auditStore.storageMode():'nicht verfügbar');
   var queue=root.__ZUG_PLATFORM_METRICS||[];monitoringStatus.textContent='Monitoring: '+queue.length+' lokale Browser-Messwerte';
   var provider=root.ZUG_AGENT_PROVIDER_STATUS;agentStatus.textContent=provider&&provider.configured===true?'KI-Agenten: '+String(provider.provider||'Provider')+' konfiguriert (serverseitig)':'KI-Agenten: Schnittstelle vorbereitet · Runtime-Backend/Secret nicht verbunden';
   refreshPlatformHealth();
  }
  function refreshPlatformHealth(){
   if(typeof fetch!=='function')return;
   fetch(new URL('/api/health',location.href).href,{headers:{accept:'application/json'}}).then(function(response){if(!response.ok)throw new Error('HTTP '+response.status);return response.json();}).then(function(data){
    agentStatus.textContent=data.providerConfigured?'KI-Agenten: Provider serverseitig konfiguriert':'KI-Agenten: Backend erreichbar · Provider/Secret nicht konfiguriert';
    var db=data.database||{};databaseStatus.textContent=db.ok?'Datenbank: PostgreSQL/PostGIS verbunden · '+String(db.postgisVersion||'Version unbekannt'):'Datenbank: Backend erreichbar, PostGIS nicht bestätigt';
   }).catch(function(){agentStatus.textContent='KI-Agenten: Runtime-Backend nicht verbunden';databaseStatus.textContent='Datenbank: '+(root.ZUG_NEW_ENGINE&&root.ZUG_NEW_ENGINE.auditStore?root.ZUG_NEW_ENGINE.auditStore.storageMode():'lokal nicht verfügbar')+' · PostGIS-API nicht verbunden';});
  }
  function refreshTasks(){var store=root.ZUG_NEW_ENGINE&&root.ZUG_NEW_ENGINE.auditStore;if(!store||!store.getTasks)return;store.getTasks().then(function(tasks){taskList.textContent='';if(!tasks.length){taskList.appendChild(el('div',{},'Noch keine Aufgaben gespeichert.'));return;}tasks.sort(function(a,b){return String(b.createdAt||'').localeCompare(String(a.createdAt||''));}).forEach(function(task){var row=el('div',{});row.style.cssText='display:flex;gap:6px;align-items:center;padding:5px;background:#111b25;border-radius:5px';var toggle=el('button',{},task.done?'Erledigt':'Offen');toggle.type='button';toggle.style.cssText='background:#263849;color:white;border:1px solid #71869a;border-radius:5px;padding:4px 6px;font:inherit';toggle.addEventListener('click',function(){store.saveTask(Object.assign({},task,{done:!task.done,updatedAt:new Date().toISOString()})).then(refreshTasks);});var label=el('span',{},task.title);label.style.cssText='flex:1;overflow-wrap:anywhere;'+(task.done?'text-decoration:line-through;opacity:.65':'');var remove=el('button',{},'×');remove.type='button';remove.setAttribute('aria-label','Aufgabe löschen');remove.style.cssText='background:transparent;color:#fff;border:0;font:inherit;font-size:18px';remove.addEventListener('click',function(){store.deleteTask(task.id).then(refreshTasks);});row.appendChild(toggle);row.appendChild(label);row.appendChild(remove);taskList.appendChild(row);});}).catch(function(){taskList.textContent='Aufgaben konnten nicht geladen werden.';});}
  taskAdd.addEventListener('click',function(){var title=taskInput.value.trim(),store=root.ZUG_NEW_ENGINE&&root.ZUG_NEW_ENGINE.auditStore;if(!title||!store)return;store.saveTask({id:'task-'+Date.now()+'-'+Math.floor(Math.random()*100000),title:title,done:false,createdAt:new Date().toISOString()}).then(function(){taskInput.value='';refreshTasks();updateControlCenter();});});
  taskInput.addEventListener('keydown',function(e){if(e.key==='Enter')taskAdd.click();});
  function showStats(items){stats.textContent='';items.forEach(function(x){var c=el('div',{});c.style.cssText='padding:6px;background:#26313d;border-radius:5px;overflow-wrap:anywhere';c.textContent=x[0]+': '+String(x[1]);stats.appendChild(c);});}
  function showReport(r,label){
   last=r;var s=r.summary||{};
   showStats([['Engine',r.engine||'NE-002'],['Gebäude',s.total===undefined?'—':Number(s.total).toLocaleString('de-CH')],['Gültig',s.valid===undefined?'—':s.valid],['Auffällig',s.invalid===undefined?'—':s.invalid],['Befunde',s.issues===undefined?'—':s.issues],['Kandidaten',s.safeRepairCandidates===undefined?(r.repairCandidates||[]).length:s.safeRepairCandidates],['Speicher',r.storageMode||'—'],['Dachmessdaten',s.roofMeasurementBuildings===undefined?'—':s.roofMeasurementBuildings],['Dach-UV-Daten',s.roofUVBuildings===undefined?'—':s.roofUVBuildings],['Dachkacheln',s.roofTileKeysAvailable===undefined?'—':s.roofTileKeysAvailable],['Dach-Mesh geprüft',s.roofGeometryValidated===undefined?0:s.roofGeometryValidated],['Quell-Lesefehler',s.sourceReadErrors===undefined?'—':s.sourceReadErrors],['Quellversionsfehler',s.sourceVersionMismatch===undefined?'—':s.sourceVersionMismatch],['Quelländerungen',s.sourceMutationCount===undefined?'—':s.sourceMutationCount],['Cache-Treffer',s.adapterCache?s.adapterCache.hits:'—'],['Cache-Einträge',s.adapterCache?s.adapterCache.entries:'—'],['Sichtprüfung',s.visualChecksCompleted===undefined?0:s.visualChecksCompleted]]);
   output.textContent=JSON.stringify(r,null,2);
   var mutated=!!(r.safety&&r.safety.sourceMutated)||!!s.sourceMutated;var repairs=Number(s.automaticRepairsApplied||0);var integrated=Number(s.sceneIntegrations||0);say(label+' abgeschlossen. '+(mutated?'WARNUNG: Quell-Fingerprint-Abweichung erkannt.':'Quell-Fingerprints unverändert.')+' Reparaturen angewendet: '+repairs+' · Szenenintegration: '+integrated+'.');
   updateControlCenter();
  }
  function runScan(){
   if(scanBusy)return;scanBusy=true;var scanStarted=performance.now();scan.disabled=true;stats.textContent='';progress.value=0;say('Vollscan läuft …');output.textContent='';
   root.ZUG_NEW_ENGINE.auditRunner.run({batchSize:40,onProgress:function(p){progress.value=p.total?Math.round(p.done/p.total*100):0;say('Gebäudescan: '+p.done.toLocaleString('de-CH')+' / '+p.total.toLocaleString('de-CH')+' · '+p.invalid+' auffällig');}})
    .then(function(r){r.storageMode=root.ZUG_NEW_ENGINE.auditStore.storageMode();if(root.__ZUG_PLATFORM_TELEMETRY_COLLECTOR)root.__ZUG_PLATFORM_TELEMETRY_COLLECTOR.recordGeometryScan(performance.now()-scanStarted,r.summary&&r.summary.total);showReport(r,'NE-003-Vollscan');})
    .catch(function(e){say('Vollscan fehlgeschlagen: '+String(e&&e.message||e));})
    .finally(function(){scanBusy=false;scan.disabled=false;});
  }
  function scheduleAutomaticScan(){
   var scheduled=false;
   function scheduleIdle(){
    if(scheduled||root.__ZUG_SKIP_AUTO_AUDIT)return;
    if(document.hidden){document.addEventListener('visibilitychange',function onVisible(){if(!document.hidden){document.removeEventListener('visibilitychange',onVisible);scheduleIdle();}},{once:true});return;}
    scheduled=true;
    var start=function(){if(!document.hidden)runScan();else{scheduled=false;scheduleIdle();}};
    if(typeof root.requestIdleCallback==='function')root.requestIdleCallback(start,{timeout:15000});
    else setTimeout(start,3000);
   }
   function waitForReady(){if(root.__startupReady===true){scheduleIdle();return;}setTimeout(waitForReady,250);}
   waitForReady();
  }
  function getId(){var raw=idInput.value;if(raw.trim()===''){say('Bitte eine Gebäude-ID eingeben.');return null;}var id=Number(raw);if(!Number.isSafeInteger(id)||id<0){say('Gebäude-ID muss eine nichtnegative ganze Zahl sein.');return null;}return id;}
  scan.addEventListener('click',runScan);
  inspect.addEventListener('click',function(){var id=getId();if(id===null)return;try{var r=root.ZUG_NEW_ENGINE.pipeline.inspectBuilding(id);showReport({engine:'NE-003 Einzelprüfung',projectVersion:145,summary:{total:1,valid:r.status==='geometrisch_gueltig'?1:0,invalid:r.status==='geometrisch_ungueltig'?1:0,issues:(r.issues||[]).length,visualChecksCompleted:0},results:[r],safety:{sourceReadOnly:true,sourceMutated:false,automaticRepairApplied:false,sceneIntegration:false}},'Einzelprüfung Gebäude '+id);}catch(e){say('Einzelprüfung fehlgeschlagen: '+e.message);}});
  wall.addEventListener('click',function(){var id=getId();if(id===null)return;try{var r=root.ZUG_NEW_ENGINE.pipeline.buildFacadeCandidate(id);var meta=r.metadata||{};var meshValidation=r.geometry?root.ZUG_NEW_ENGINE.wallGenerator.validateGeometry(r.geometry):null;var result={engine:'NE-003 Fassaden-Kandidat',buildingId:id,status:r.status||'nicht_verfuegbar',ok:!!r.ok,reason:r.reason||null,validation:r.validation||null,meshValidation:meshValidation,metadata:meta,geometryCreated:!!(r.geometry),insertedIntoMainScene:false,sourceMutated:false};if(r.geometry&&typeof r.geometry.dispose==='function')r.geometry.dispose();showReport({engine:'NE-003 Fassaden-Kandidat',projectVersion:145,summary:{total:1,valid:r.ok?1:0,invalid:r.status==='geometrisch_ungueltig'?1:0,issues:(r.validation&&r.validation.issues||[]).length,visualChecksCompleted:0},results:[result],safety:{sourceReadOnly:true,sourceMutated:false,automaticRepairApplied:false,sceneIntegration:false}},'Fassaden-Kandidatenprüfung Gebäude '+id);}catch(e){say('Fassaden-Kandidatenprüfung fehlgeschlagen: '+e.message);}});
  targets.addEventListener('click',function(){try{var r=root.ZUG_NEW_ENGINE.ne002.analyze();showReport({engine:'NE-002 Zielgebäudeanalyse',projectVersion:145,summary:r.summary,results:r.results,safety:r.safety},'NE-002-Analyse der 14 Zielgebäude');}catch(e){say('NE-002-Fehler: '+e.message);}});
  candidates.addEventListener('click',function(){var r=root.ZUG_NEW_ENGINE.auditRunner.lastReport;if(!r){say('Zuerst den NE-003-Vollscan abschliessen.');return;}showReport({engine:'NE-003 Reparaturkandidaten – nur Vorschläge',projectVersion:145,summary:{total:(r.repairCandidates||[]).length,valid:0,invalid:0,issues:0,visualChecksCompleted:0},results:r.repairCandidates||[],safety:{sourceReadOnly:true,sourceMutated:false,automaticRepairApplied:false,sceneIntegration:false}},'Kandidatenliste');});
  reportBtn.addEventListener('click',function(){if(!last){say('Zuerst eine Prüfung ausführen.');return;}download(JSON.stringify(last,null,2),'Kanton-Zug-3D-V145-Pruefbericht.json','application/json');});
  htmlBtn.addEventListener('click',function(){if(!last){say('Zuerst eine Prüfung ausführen.');return;}var raw=JSON.stringify(last,null,2),safe=raw.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');var doc='<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kanton Zug 3D – Prüfbericht</title><style>body{font:14px system-ui;margin:24px;background:#f4f6f8;color:#17202a}main{max-width:1100px;margin:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:white;padding:16px;border:1px solid #ccd2d9;border-radius:8px}</style><main><h1>Kanton Zug 3D – NE-003 Prüfbericht</h1><p>Exportiert '+new Date().toISOString()+'</p><pre>'+safe+'</pre></main></html>';download(doc,'Kanton-Zug-3D-V145-Pruefbericht.html','text/html;charset=utf-8');});
  liveBtn.addEventListener('click',function(){try{if(!root.__p)throw new Error('V141-Live-Diagnose nicht verfügbar.');var mesh=typeof root.__p.gebaeudeNetzPruefung==='function'?root.__p.gebaeudeNetzPruefung():{available:false};var roof=typeof root.__p.dachAbstimmungPruefung==='function'?root.__p.dachAbstimmungPruefung():{available:false};var system=typeof root.__p.inspectorSystem==='function'?root.__p.inspectorSystem():{available:false};showReport({engine:'V141 Read-only Live-Mesh/Dach-Diagnose',projectVersion:145,summary:{total:mesh.gepruefteGebaeude||0,invalid:mesh.auffaelligeGebaeude||0,issues:(mesh.offeneKantenGesamt||0)+(mesh.nichtMannigfaltigeKantenGesamt||0),visualChecksCompleted:0},results:[{mesh:mesh,roof:roof,system:system}],safety:{sourceReadOnly:true,sourceMutated:false,automaticRepairApplied:false,sceneIntegration:false},limitations:['Dach-Screening berücksichtigt nur bereits geladene Dachkacheln.','Live-Mesh-Inventur ist eine Diagnose der vorhandenen V141-Szene; keine Änderung an Geometrien.']},'V141 Live-Mesh/Dach-Diagnose');}catch(e){say('Live-Diagnose fehlgeschlagen: '+e.message);}});
  issuesBtn.addEventListener('click',function(){if(!last){say('Zuerst eine Prüfung ausführen.');return;}var rows=['Gebäude-ID;Status;Befunde;Visuell'];(last.results||last.issues||[]).forEach(function(x){rows.push([x.buildingId===undefined?x.id:x.buildingId,x.status||'',(x.issues||[]).length,x.visualStatus||'visuell_nicht_geprueft'].join(';'));});download(rows.join('\n'),'Kanton-Zug-3D-V145-Pruefergebnisse.csv','text/csv;charset=utf-8');});
  metricsBtn.addEventListener('click',async function(){var queue=root.__ZUG_PLATFORM_METRICS||[];if(!queue.length){say('Keine Browser-Messwerte vorhanden.');return;}if(!tokenInput.value){say('Für den Upload ist ein Control Token erforderlich.');return;}metricsBtn.disabled=true;try{var response=await fetch(new URL('/api/metrics',location.href).href,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tokenInput.value},body:JSON.stringify({metrics:queue.slice(0,500)})}),data=await response.json();if(!response.ok)throw new Error(data.error||('HTTP '+response.status));queue.splice(0,data.count);say(data.count+' Browser-Messwerte gespeichert.');}catch(e){say('Metrik-Upload fehlgeschlagen: '+String(e&&e.message||e));}finally{tokenInput.value='';metricsBtn.disabled=false;}});
  uploadBtn.addEventListener('click',async function(){
   if(!last||last.engine!=='NE-003'||last.run!=='automatic-full-building-scan'||last.sourceVersion!==141||!Array.isArray(last.issues)){say('Nur ein abgeschlossener NE-003-Vollscan für V141 kann übertragen werden.');return;}
   if(!tokenInput.value){say('Für die Übertragung ist ein Control Token erforderlich.');return;}
   var target;try{target=new URL(apiInput.value||'/api/ne003/reports',location.href);}catch(e){say('Ungültiger API-Endpunkt.');return;}
   if(target.origin!==location.origin||target.pathname!=='/api/ne003/reports'){say('Sicherheitsprüfung: Nur derselbe Ursprung und /api/ne003/reports sind erlaubt.');return;}
   uploadBtn.disabled=true;say('Übertrage NE-003-Vollscan sicher …');
   try{var response=await fetch(target.href,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tokenInput.value},body:JSON.stringify(last)}),data=await response.json();if(!response.ok)throw new Error(data.error||('HTTP '+response.status));say('NE-003-Bericht gespeichert. Lauf-ID: '+data.runId+' · Befunde: '+data.persistedFindingCount+' · Status: '+data.status);}
   catch(e){say('Übertragung fehlgeschlagen: '+String(e&&e.message||e));}
   finally{tokenInput.value='';uploadBtn.disabled=false;}
  });
  controls.appendChild(idInput);controls.appendChild(apiInput);controls.appendChild(tokenInput);[inspect,wall,scan,targets,candidates,reportBtn,issuesBtn,htmlBtn,liveBtn,uploadBtn,metricsBtn].forEach(function(b){controls.appendChild(b);});
  box.appendChild(summary);box.appendChild(desc);box.appendChild(controlCenter);box.appendChild(controls);box.appendChild(status);box.appendChild(progress);box.appendChild(stats);box.appendChild(output);
  var host=document.getElementById('hudPanel')||document.body;host.appendChild(box);
  try{var api=root.ZUG_NEW_ENGINE,meta=api.adapter.getMetadata();updateControlCenter();refreshTasks();if(root.__ZUG_SKIP_AUTO_AUDIT){say('Engine geladen: NE-003 · V141 read-only · '+Number(meta.buildingCount).toLocaleString('de-CH')+' Gebäude. Vollscan wird im primären Chromium-Desktopprofil ausgeführt.');}else{say('Engine geladen: NE-003 · V141 read-only · '+Number(meta.buildingCount).toLocaleString('de-CH')+' Gebäude. Vollscan wird nach dem Kartenstart in einer Leerlaufphase gestartet.');scheduleAutomaticScan();}}catch(e){say('Engine nicht startbereit: '+String(e&&e.message||e));}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:globalThis);
