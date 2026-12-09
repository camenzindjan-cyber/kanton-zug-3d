# Technischer Gesamtbericht – Kanton Zug 3D V145

**Prüfbasis:** Branch `import/v145-extracted`, Importpaket V145, geprüft am 2026-12-09.  
**Repository:** `camenzindjan-cyber/kanton-zug-3d`  
**Sicherheitsgrenze:** Es wurden keine Quelldaten, Gebäudekoordinaten oder Dateien im Branch `main` geändert. Dieser Bericht ist eine additive Dokumentation im Import-Branch.

## 1. Projektstruktur und Umfang

Der Git-Baum des importierten Projektordners `imported-v145/zug126-work` enthält 343 Einträge: 316 Dateien und 27 Verzeichnisse.

Wichtige Bestandteile:
- `index.html` (~8.50 MB): eingebettete Hauptanwendung.
- `legacy/V141/`: archivierte V141-Referenzdateien.
- `dachkacheln/`: Dachkachel-Daten; zusätzlich Dachatlas- und Gelände-Rasterbilder.
- `new-engine/`: NE-001 bis NE-003 / V145 Adapter, Validator, Analyse, Kandidatengenerator, Audit-Speicher, Regression, UI und Tests.
- `tests/browser/` und `.github/workflows/`: Playwright-Browsermatrix und Release-Gate.
- `artifacts/`: vorhandene Logs, Browsermatrix und frühere Testergebnisse.

Das Paket enthält sowohl große Bestandsdaten als auch Entwicklungs-/Prüfwerkzeuge. Die neue Engine ist laut Dokumentation parallel zur V141-Bestandsengine angelegt und noch nicht produktiv integriert.

## 2. Versions- und Datenbestand

Die Projektmetadaten nennen V145. Das Paket führt V141 als Bestands-/Baseline, V142/NE-001, V143/NE-002 und V144/NE-003/V145 als Entwicklungsfolge auf. Das importierte Verzeichnis heißt historisch `zug126-work`; der Verzeichnisname ist kein Beleg dafür, dass die enthaltene Anwendung V126 ist.

Dokumentierte Datenbasis:
- 21'573 Gebäudedatensätze werden in den V142/NE-001-Berichten als eingebetteter Bestand genannt.
- Der V141-Baselinebericht nennt 247 Originaldateien: 245 unverändert; `index.html` und `README.txt` sind gegenüber dem Originalbestand geändert; keine Originaldateien fehlten.
- Der V145-Manifestbericht behauptet keine Quelldatenmutation und null automatische Reparaturen.
- Im NE-002-Bericht werden 14 auffällige Grundrisse beschrieben. Der Bericht nennt 42 T-Kontakte, 8 doppelte Punkte, 2 kollineare Kontakte, 1 kollineare Überlappung und 1 Segmentkreuzung. Die Vorzeichen der Flächen werden ausdrücklich nicht allein als Fehler gewertet.

**Einschränkung:** Die 21'573-Zahl stammt aus den Projektberichten und dem synthetischen Kapazitätstest. Der synthetische Test verwendet 21'573 künstliche Vierecke und ist kein vollständiger Lauf über alle echten eingebetteten Gebäudepolygone.

## 3. Vorhandene Tests – dokumentierte Evidenz

Die vorhandenen Logs `artifacts/local-core-tests.log` und `artifacts/release-gate-local.log` protokollieren:
- NE-001: 9/9 Assertions bestanden.
- NE-002: 10/10 Assertions bestanden.
- V144: 11/11 Assertions bestanden.
- V145-Konfigurationsprüfungen: 11/11 Assertions bestanden.
- Summe: 41/41 Node-Assertions bestanden.
- JavaScript-Syntax: 17 Dateien bestanden.
- Synthetischer Kapazitätstest: 21'573/21'573 künstliche Datensätze als gültig bewertet; `sourceMutated=false`; im gespeicherten Log 723–766 ms.

**Verifikation in dieser Prüfung:** Diese Zahlen wurden aus den mitgelieferten Logdateien und Berichten gelesen. Sie wurden in diesem Prüfschritt nicht erneut auf einem unabhängigen Runner ausgeführt. Die GitHub-Actions-Läufe, die den Import ausgeführt haben, prüften Zusammensetzen, ZIP-Integrität, Entpacken und Branch-Push – nicht die Projekt-Node- oder Browser-Test-Suite.

## 4. 3D-Geometrie und Gebäudedaten

Statisch geprüft wurden die Implementierungen von:
- `new-engine/validation/polygon-validator.js`: Ringlänge, Koordinaten, doppelte Punkte, Nullkanten, nicht-benachbarte Segmentkontakte/-kreuzungen und signierte Fläche.
- `new-engine/geometry/wall-generator.js`: erstellt bei validem Ring und vorhandenen Höhenwerten einen isolierten Wandkandidaten aus zwei Dreiecken je Ringkante.
- `new-engine/core/pipeline.js`: Einzelprüfung, paketweiser Scan und Ergebniszusammenfassung.
- `new-engine/tests/stress-21573.js`: künstlicher 21'573-Datensatz-Kapazitätstest.

Befundgrenzen:
- Der Wandgenerator erzeugt ausdrücklich weder Dach noch Boden-/Deckfläche und fügt Kandidaten nicht in die Hauptszene ein.
- NE-002 ist eine Koordinaten-/Topologieanalyse; sie ersetzt keine visuelle Plausibilitätsprüfung, keine Dach-Wand-Prüfung und keine Mesh-/Renderprüfung.
- Das Paket weist visuelle Checks als nicht durchgeführt aus.
- Keine Gebäude wurden in diesem Audit repariert oder verändert.

## 5. Browser- und Gerätekompatibilität

Die gespeicherte Browsermatrix protokolliert fünf Profile: Chromium Desktop, Chromium Smartphone-Touch, Chromium Tablet-Touch, Firefox Desktop und WebKit Desktop. Ergebnis im mitgelieferten Log: 0 bestanden, 3 durch administrative Chromium-URL-Blockliste blockiert, 2 Browser-Binaries nicht installiert. Die Ursache wird im V145-Bericht als `URLBlocklist: ["*"]` in der damaligen Arbeitsumgebung beschrieben.

Daraus folgt:
- Es gibt keinen bestätigten erfolgreichen App-Ladevorgang aus dieser lokalen Matrix.
- Es liegen daraus keine belastbaren WebGL-, Render-, FPS-, Heap-, Touch-, Screenshot- oder visuellen Ergebnisse vor.
- Dies beweist weder einen App-Fehler noch Browserkompatibilität.
- Ein physischer iPhone-/Android-Test ist nicht dokumentiert.

Die Datei `.github/workflows/browser-release-gate.yml` installiert Chromium, Firefox und WebKit und führt Core- und Browsermatrix aus. Sie enthält ein Release-Gate, aber keinen itch.io-Deploy-Schritt.

## 6. Performance und Speicher

Die einzige konkrete Laufzeitmessung in den vorhandenen Logs ist der synthetische Node-Kapazitätstest mit 21'573 künstlichen Datensätzen (723–766 ms je nach Log). Das ist kein Browserbenchmark und kein Nachweis für die Leistung der vollständigen 3D-Szene.

Der Playwright-Runner ist so geschrieben, dass er Startup-Zeit, 60 requestAnimationFrame-Ticks, WebGL-Informationen und – falls verfügbar – `performance.memory` erfasst. Da kein Profil die App erfolgreich geladen hat, gibt es keine Messwerte für die echte Anwendung.

Mobile RAM-/GPU-Auslastung, Ladezeiten realer Dachkacheln, LOD-Verhalten, Speicherfreigabe und FPS unter realer Szenenlast bleiben offen.

## 7. Codequalität und Sicherheit – statische Stichprobe

Positiv dokumentiert/erkennbar:
- Neue Engine und V141-Bestand sind getrennt.
- Der Adapter und die Tests betonen defensive Kopien und `sourceMutated=false`.
- Reparaturkandidaten sind als Vorschläge ausgelegt; automatische Übernahme ist deaktiviert.
- Der Browser-Workflow blockiert Release bei fehlgeschlagener Browsermatrix und enthält keinen Deployment-Schritt.
- Die Importautomation hat das Archiv in einen separaten Branch entpackt; `main` blieb unberührt.

Offene Prüfpunkte:
- Vollständiger Lint-/SAST-/Dependency-Audit wurde nicht nachgewiesen.
- Die HTML-Hauptdatei ist sehr groß (~8.50 MB); Inline-Code, Script-Reihenfolge, Daten-Payload und Laufzeitabhängigkeiten wurden in diesem Durchgang nicht vollständig zeilenweise auditiert.
- Polygonvalidator und Fassadenkandidat wurden statisch stichprobenartig gelesen, nicht mit zusätzlichen Fuzz-/Property-Tests geprüft.
- Die mitgelieferten Node-Tests prüfen zahlreiche Regeln, aber nicht den visuellen Szenenoutput.
- Die 21'573er synthetische Last verwendet identische einfache Vierecke; sie deckt keine realistische Geometrievielfalt oder Spitzenlast beim Rendering ab.

## 8. Technischer Gesamtstatus

| Bereich | Status |
|---|---|
| Import und ZIP-Integrität | **Im GitHub-Importworkflow erfolgreich** |
| Projektinventar | **343 Einträge inventarisiert** |
| Historische Node-/Syntax-Tests | **41/41 und 17 Dateien laut mitgelieferten Logs bestanden; nicht neu ausgeführt** |
| Echte vollständige Gebäudepolygonprüfung | **Nicht durch diesen Audit nachgewiesen** |
| Visuelle Geometrie-/Dach-/Fassadenprüfung | **Offen** |
| Browser/WebGL/Mobilmatrix | **Nicht freigegeben; historische lokale Matrix blockiert/nicht installiert** |
| Realistische Performance-/Speichermessung | **Offen** |
| Sicherheits-/Dependency-Vollprüfung | **Offen** |
| Originaldaten verändert | **Nein, durch diesen Audit nicht verändert** |
| `main` verändert | **Nein** |
| itch.io veröffentlicht | **Nein** |

## 9. Empfohlene nächste Schritte

1. Den Browser-Release-Gate-Workflow in GitHub Actions auf einem Pull Request gegen `main` ausführen; Ergebnisse und Artefakte aus dem unabhängigen Runner sichern.
2. Die echten 21'573 eingebetteten Gebäude durch den NE-003-Scan laufen lassen und den vollständigen Ergebnisexport mit Fingerprint-Baseline sichern.
3. Für die 14 NE-002-Zielgebäude plus repräsentative komplexe Gebäude gezielte Geometrie-/Mesh- und visuelle Prüfungen durchführen.
4. Erst nach nachvollziehbaren Befunden isolierte Reparaturkandidaten erzeugen; keine automatische Übernahme in Quelldaten.
5. Performanceprofile auf Desktop und realen Mobilgeräten durchführen, bevor die Engine produktiv umgeschaltet wird.

**Freigabeempfehlung:** V145 bleibt ein Entwicklungs-/Prüfstand. Keine Produktivumschaltung, kein Merge nach `main` und kein itch.io-Release auf Basis dieses Audits.


## 10. GitHub-Actions-Erreichbarkeit im Repository

Beim Abgleich mit den tatsächlichen GitHub-Actions-Läufen wurden nur die beiden Import-/Assemble-Workflows auf Root-Ebene gefunden und erfolgreich abgeschlossen. Die V145-Datei `browser-release-gate.yml` liegt im importierten Projekt unter `imported-v145/zug126-work/.github/workflows/` und damit verschachtelt innerhalb des Projektarchivs. GitHub erkennt diesen verschachtelten Pfad nicht als aktiven Repository-Workflow.

Der Draft-Pull-Request wurde erstellt, aber es ist kein Browser-Release-Gate-Lauf gestartet worden. Die vorhandene V145-CI-Datei ist daher derzeit nur Teil des importierten Projektbestands, nicht als aktiver Workflow registriert. Eine Aktivierung erfordert das Hinzufügen der Workflow-Datei nach `.github/workflows/` auf dem Repository-Standardbranch. Das würde `main` verändern und wurde ausdrücklich nicht ohne Freigabe vorgenommen.
