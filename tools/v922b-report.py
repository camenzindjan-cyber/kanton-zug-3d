"""Assemble offline visual evidence report from v922b-visual-audit output."""
import json,html,csv,sys,collections,hashlib
from pathlib import Path
from PIL import Image
p=Path(sys.argv[1]);rows=json.loads((p/'cases.json').read_text())
notes={
'3176':'Kleine geschlossene Hülle mit freier Unterkante über einer Geländemulde. Beide Schnitte zeigen die Lücke, auch das globale Minimum ist positiv. Kein Nachweis, ob Hülle oder Gelände fehlerhaft ist.',
'994':'Geschlossene Hülle komplett unter der nativen Geländeoberfläche. Beide Schnitte zeigen Überdeckung. Ob unterirdisches Objekt oder Quellenabweichung, bleibt offen.',
'3439':'Lange seitliche Auskragungen beidseitig eines tiefer reichenden Hauptvolumens, im Längsschnitt deutlich sichtbar.',
'3438':'Gestufte Unterseite im Längsschnitt; freiliegender Streifen nahe der Stufe.',
'2216':'Auskragendes oberes Volumen seitlich des tiefer reichenden Hauptvolumens.',
'3415':'Breiter Teil der Unterseite oberhalb des Geländes, tiefer reichender schmaler Hüllenteil im Schnitt sichtbar.',
'1768':'Stufe der Unterseite am Gebäudeende; der übrige Körper reicht unter Gelände.',
'1398':'Schmaler langer Fortsatz des oberen Volumens, mit tiefer reichender angeschlossener Hülle.',
'1621':'Gestufter unterer Rand des kompakten Hüllenkörpers.',
'2794':'Langer schmaler Körper über Geländesenke, Geländeanbindung am ansteigenden Rand; keine eindeutige Absicht ableitbar.',
'1691':'Hoch liegender schmaler Ausleger an tiefer reichendem Hauptvolumen.',
'1692':'Hoch liegender schmaler Ausleger in Draufsicht und Schnitten; Haupthülle schneidet Gelände.',
'3329':'Kleiner vorspringender Hüllenteil neben tiefer reichendem Körper und Geländesenke.',
'3400':'Gestufter Körper, ein schmaler Teil reicht tiefer, ein anderer bleibt über Gelände.',
'3414':'Turmartige Hülle; beide Schnitte zeigen eine bogenartige Öffnung am unteren Bereich.',
'1759':'Schmale längliche Hülle am Hang; Öffnung im Querschnitt.',
'1440':'Dünne, gebogene und ringartige Hülle am Hang; lokale Freiräume an schmalen Abschnitten.',
'1405':'Dünne winklige Hülle; der Schnitt zeigt einen kleinen erhöhten Bogen/Steg.',
'1464':'Dünner länglicher Hüllenteil; lokale erhöhte Partie über geneigtem Gelände.',
'1399':'Schmale abgewinkelte Hülle; Schnitt zeigt eine kleine überhöhte Öffnung.',
'1537':'Winklige dünne Hülle am Hang; erhöhter Teil am Ende im Schnitt.',
'1770':'Schmaler freier Rand am gestuften unteren Körper.',
'2591':'Kleine Geländesenke unter einer ansonsten tief reichenden Hülle; lokal nur rund 0.53 m Freiraum.',
'2':'Probe an äußerer Hüllenkante; Schnitt zeigt tief reichenden Hauptkörper.',
'233':'Probe am Rand; Schnitte zeigen Hüllenkörper bis unter Gelände.',
'351':'Probe nahe Übergang schmaler Teilvolumen; Körper reichen unter Gelände.',
'373':'Probe an äußerer Hüllenkante; hoher Einzelabstand, Körper reicht unter Gelände.',
'457':'Probe an schmaler seitlicher Hüllenkante; übrige Hülle schneidet Gelände.',
'734':'Probe an Übergang/Kante zweier Teilvolumen; Hülle reicht in Gelände.',
'1701':'Geringer Freiraum unter großem Körper nahe Geländemulde; Schwellenwertnähe.',
'2781':'Probe an äußerer Hüllenkante; hoher Einzelabstand, übrige Hülle unter Gelände.'
}
for i in range(3179,3191):
 notes[str(i)]='Gestufte längliche Hülle mit freiliegendem Gebäudeende und tiefer reichendem Körper; ähnliche Geometrie in der benachbarten Gruppe. Keine Aussage zur baulichen Absicht.'
assert set(notes)=={r['fid'] for r in rows}
for r in rows:
 r['visualObservation']=notes[r['fid']]
 r['resolution']='NO_GEOMETRY_CHANGE_SOURCE_INTENT_UNVERIFIED'
 if r['fineEdge']:
  f=r['fineEdge'];r['visualObservation']+=f" Feinraster (0.01 m, 0.0037 m versetzt): {f['positive']} von {f['sampleCount']} Prüfpunkten >25 cm; {f['covered']} innerhalb der projizierten Fläche."
  if f['positive']==0:r['visualObservation']+=' Kein zusätzlicher flächenhafter Rastertreffer; kein Ausschluss subzentimetergroßer Freiräume.'
  elif f['positive']<20:r['visualObservation']+=' Nur vereinzelte Rastertreffer, keine Aussage über exakte Fläche.'
  else:r['visualObservation']+=' Lokaler flächenhafter Rasterbefund nahe der Schwelle.'
 f=p/r['image'];assert hashlib.sha256(f.read_bytes()).hexdigest()==r['imageSha256']
 with Image.open(f) as im:assert im.size==(1440,960);im.verify()
assert len(rows)==43 and sum(r['positive'] for r in rows)==1290 and sum(r['stable'] for r in rows)==1154
assert sum(r['fineEdge']['sampleCount'] for r in rows if r['fineEdge'])==7688
summary={'version':'V9.22-B','scope':'43 offline visual cases; exact original WKB sections over unchanged native terrain; no source intent validation','cases':len(rows),'views':len(rows)*4,'sourcePositive':sum(r['positive'] for r in rows),'stable':sum(r['stable'] for r in rows),'priorities':dict(collections.Counter(r['priority'] for r in rows)),'fineEdgeCases':8,'fineEdgeSamples':7688,'fineNoAdditionalPositive':3,'fineIsolatedPositive':4,'fineLocalNearThreshold':1,'sourceGeometryChanges':0,'authorizedRepairs':0,'maxSectionDifferenceM':max(abs(r['witnessGap']-v) for r in rows if r['witnessGap'] is not None for v in r['sectionLowerGaps'])}
(p/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');(p/'reviewed-cases.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
with (p/'reviewed-cases.csv').open('w') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
cards=[]
for r in rows:
 fid=r['fid'];img=r['image'];obs=html.escape(r['visualObservation']);g='–' if r['witnessGap'] is None else f"{r['witnessGap']:.2f} m"
 cards.append(f'<article data-fid="{fid}" data-priority="{r["priority"]}"><h2>FID {fid} <span>{r["priority"]} · {r["description"]}</span></h2><p>{obs}</p><p class="meta">Min./Max. Originalhülle vs. Gelände: {r["sourceMin"]:.3f} / {r["sourceMax"]:.3f} m · gezeigter Freiraum: {g} · stabile Punkte: {r["stable"]}</p><a href="{img}"><img loading="lazy" width="1440" height="960" src="{img}" alt="Vier Nachweisansichten zu FID {fid}"></a></article>')
(p/'index.html').write_text('''<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>V9.22-B · Visueller Prüfatlas</title><style>
*{box-sizing:border-box}body{margin:0;background:#eef1eb;color:#263126;font:16px system-ui}main{max-width:1050px;margin:auto;padding:18px}h1{font-size:1.65rem;margin-bottom:4px}h2{font-size:1.15rem}h2 span{display:block;font-size:.9rem;font-weight:500;color:#526453}article,section{padding:16px;margin:12px 0;border:1px solid #ccd4c9;border-radius:14px;background:white}img{width:100%;height:auto;display:block}label{display:block;margin:8px 0}input,select{font:inherit;padding:8px;border:1px solid #8d9b8c;border-radius:6px;max-width:100%}.meta,small{color:#4d5f4e}a{color:#205f75}article[hidden]{display:none}
</style></head><body><main><h1>V9.22-B · Visueller Prüfatlas</h1><small>22.12.2026 · Offline-Diagnose, kein Release</small><section><strong>43 Gebäude · 172 Ansichten · 0 Geometrieänderungen</strong><p>P1: 2 vollständig ohne Kontakt. P2: 33 lokal stabile Freiräume. P3: 8 ursprüngliche Randfälle, zusätzlich fein geprüft. Bei 3 davon keine zusätzlichen flächenhaften Rastertreffer, 4 nur vereinzelt, 1 lokal flächenhaft und nahe 25 cm.</p><p>Die 25-cm-Schwelle und das 1-cm-Prüfraster sind Diagnoseparameter, keine Messgenauigkeit. Originaldaten bleiben unverändert; Auskragungen und Öffnungen werden nicht künstlich aufgefüllt. Die bauliche Absicht ist nicht nachgewiesen.</p><p><a href="reviewed-cases.csv">CSV</a> · <a href="reviewed-cases.json">JSON</a> · <a href="summary.json">Zusammenfassung</a> · <a href="README.md">Reproduktion</a></p></section><section><label>Gebäude-ID <input id="fid" type="search" placeholder="z. B. 3176"></label><label>Priorität <select id="prio"><option value="">Alle</option><option>P1</option><option>P2</option><option>P3</option></select></label><strong id="count" aria-live="polite">43 Fälle</strong></section>'''+''.join(cards)+'''</main><script>const f=document.querySelector('#fid'),p=document.querySelector('#prio'),a=[...document.querySelectorAll('article')];function update(){let n=0;for(const e of a){e.hidden=!(e.dataset.fid.includes(f.value.trim())&&(!p.value||e.dataset.priority===p.value));if(!e.hidden)n++;}document.querySelector('#count').textContent=n+' Fälle';}f.addEventListener('input',update);p.addEventListener('change',update);</script></body></html>''')
print(json.dumps(summary,indent=2))
