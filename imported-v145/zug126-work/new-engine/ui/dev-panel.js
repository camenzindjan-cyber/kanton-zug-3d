/* V144 dashboard: automatic audit, durable local report, regression and safe repair quarantine. */
(function(root){'use strict';
 function el(tag,attrs,text){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){n.setAttribute(k,attrs[k]);});if(text!==undefined)n.textContent=text;return n;}
 function download(data,name,type){var blob=new Blob([data],{type:type}),url=URL.createObjectURL(blob),a=el('a',{href:url,download:name});document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1500);}
 function init(){if(!document.body||document.getElementById('zug-new-engine-panel'))return;
  var box=el('details',{id:'zug-new-engine-panel'}),summary=el('summary',{},'V145 · Automatische Gebäudeprüfung & Browserstatus');
  box.style.cssText='position:fixed;z-index:30000;right:12px;top:52px;width:min(440px,calc(100vw - 24px));max-height:55vh;overflow:auto;background:rgba(18,24,32,.97);color:#f5f7fa;border:1px solid #607080;border-radius:10px;padding:10px;font:12px/1.45 system-ui;box-shadow:0 4px 24px #0006';
  var desc=el('p',{},'Vollscan startet automatisch. Originaldaten bleiben schreibgeschützt. Reparaturen werden nur als getrennte Kandidaten gespeichert und nie automatisch angewendet.');
  var status=el('p',{'aria-live':'polite'},'Warte auf V141-Datenbrücke …'),progress=el('progress',{max:'100',value:'0'});progress.style.cssText='width:100%;height:10px';
  var stats=el('div',{});stats.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px';
  var output=el('pre',{});output.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:190px;overflow:auto;background:#0b1118;padding:8px;border-radius:6px';
  var actions=el('div',{});actions.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
  var scan=el('button',{},'Vollscan erneut starten'),targets=el('button',{},'14 Problemgebäude'),reportBtn=el('button',{},'Prüfbericht JSON'),issuesBtn=el('button',{},'Fehlerliste CSV');
  [scan,targets,reportBtn,issuesBtn].forEach(function(b){b.type='button';b.style.cssText='background:#263849;color:white;border:1px solid #71869a;border-radius:6px;padding:7px 9px;font:inherit'});
  var last=null;
  function show(r){last=r;stats.textContent='';[['Gebäude',r.summary.total],['Geometrisch gültig',r.summary.valid],['Auffällig',r.summary.invalid],['Befunde',r.summary.issues],['Reparaturkandidaten',r.summary.safeRepairCandidates],['Regressionen',r.regression.changed+r.regression.missing]].forEach(function(x){var c=el('div',{});c.style.cssText='padding:6px;background:#26313d;border-radius:5px';c.textContent=x[0]+': '+Number(x[1]).toLocaleString('de-CH');stats.appendChild(c);});
   var p=r.regression.status==='baseline_initialisiert'?'Baseline für Folgeläufe angelegt':(r.regression.changed||r.regression.missing?'Quellabweichung erkannt':'Keine Quellabweichung gegenüber Baseline');
   status.textContent='Scan abgeschlossen. '+p+'. Originaldaten unverändert; keine Reparatur angewendet.';
   output.textContent=JSON.stringify({engine:r.engine,version:r.projectVersion,summary:r.summary,regression:r.regression,safety:r.safety,problemBuildingIds:r.issues.map(function(x){return x.buildingId;}),repairCandidateIds:r.repairCandidates.map(function(x){return x.buildingId;})},null,2);
  }
  function run(){if(scan.disabled)return;scan.disabled=true;stats.textContent='';progress.value=0;status.textContent='Automatischer Vollscan läuft …';output.textContent='';
   root.ZUG_NEW_ENGINE.auditRunner.run({batchSize:40,onProgress:function(p){progress.value=Math.round(p.done/p.total*100);status.textContent='Gebäudescan: '+p.done.toLocaleString('de-CH')+' / '+p.total.toLocaleString('de-CH')+' · '+p.invalid+' auffällig';}}).then(show).catch(function(e){status.textContent='Prüfung fehlgeschlagen: '+String(e&&e.message||e);}).finally(function(){scan.disabled=false;});
  }
  scan.addEventListener('click',run);
  targets.addEventListener('click',function(){try{var r=root.ZUG_NEW_ENGINE.ne002.analyze();last={reportSchema:'zug3d-target-audit-v1',engine:'NE-002',projectVersion:145,summary:r.summary,results:r.results,safety:r.safety};output.textContent=JSON.stringify(last,null,2);status.textContent='14 Zielgebäude analysiert. Keine Reparatur angewendet.';}catch(e){status.textContent='NE-002-Fehler: '+e.message;}});
  reportBtn.addEventListener('click',function(){if(!last){status.textContent='Noch kein Bericht vorhanden.';return;}download(JSON.stringify(last,null,2),'Kanton-Zug-3D-V145-Pruefbericht.json','application/json');});
  issuesBtn.addEventListener('click',function(){if(!last||!last.issues){status.textContent='CSV ist nach dem Vollscan verfügbar.';return;}var rows=['Gebäude-ID;Status;Befunde;Visuell'];last.issues.forEach(function(x){rows.push([x.buildingId,x.status,x.issueCount,x.visualStatus].join(';'));});download(rows.join('\n'),'Kanton-Zug-3D-V145-Fehlerliste.csv','text/csv;charset=utf-8');});
  actions.appendChild(scan);actions.appendChild(targets);actions.appendChild(reportBtn);actions.appendChild(issuesBtn);box.appendChild(summary);box.appendChild(desc);box.appendChild(actions);box.appendChild(status);box.appendChild(progress);box.appendChild(stats);box.appendChild(output);document.body.appendChild(box);
  try{var meta=root.ZUG_NEW_ENGINE.adapter.getMetadata();status.textContent='Datenbrücke aktiv: '+meta.buildingCount.toLocaleString('de-CH')+' Gebäude · V141 read-only. Automatischer Scan startet …';setTimeout(run,1800);}catch(e){status.textContent='Datenbrücke nicht verfügbar: '+e.message;}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:globalThis);
