# V145/V146 – Entwicklungs- und Sicherheitsprotokoll

## Schutz und Branches
- `main` darf nicht direkt beschrieben werden.
- V141 bleibt die schreibgeschützte Quelldatenbasis.
- Originalgeometrien werden nicht verändert.
- Backup-Branch: `backup/v145-pre-hardening-2026-12-09`; automatische tägliche und push-basierte Snapshots sind zusätzlich konfiguriert.
- Arbeitsbranch: `work/v145-github-hardening`.
- Der frühere Integrationsstand bleibt unter `import/v145-extracted`.

## Automatische Rückfallversionen

Der Workflow `.github/workflows/automatic-branch-backup.yml` erstellt bei jedem Push auf `work/v145-github-hardening` einen eigenen Backup-Branch. Der Name enthält UTC-Zeitstempel und Quell-Commit. Die Sicherung verweist auf genau diesen Commit und verändert `main` nicht.

Der erste automatische Lauf wurde erfolgreich ausgeführt:
- Quell-Commit: `f43f86910f1c7a9bd67e11a0d203045208f94e0e`
- Rückfallbranch: `backup/auto/work-v145-v146-full-validation/20261209T215929Z-f43f8691`

Der manuelle Backup-Branch vor dieser Runde bleibt zusätzlich erhalten.

## Pull Requests und erforderliche Checks
Der Workflow **Kanton Zug 3D – V145 engine audit** führt folgende Jobs aus:
1. `NE-003 geometry, regression, stress and syntax`
2. `Chromium, Firefox, WebKit, smartphone and tablet`
3. `Release gate – no deployment`

Für `main` müssen in GitHub Settings → Branches (oder Rulesets) die Optionen **Require a pull request before merging** und **Require status checks to pass before merging** aktiviert werden. Als Checks die drei oben genannten Jobnamen auswählen, sobald sie in GitHub angeboten werden. Mindestens eine Freigabe und das Blockieren veralteter Review-Freigaben sind zusätzlich sinnvoll.

**Einschränkung:** Die verbundene GitHub-Integration stellt in dieser Sitzung nur lesende Branch-/Ruleset-Endpunkte und Datei-/Branch-Aktionen bereit. Sie kann Branch-Protection-Regeln nicht administrativ setzen oder deren Status vollständig auslesen. Deshalb ist die Durchsetzung noch nicht als eingerichtet bestätigt. Ein CODEOWNERS-Eintrag allein erzwingt keine Reviews.

## Tests und Nachweise
- Node-/Geometrie-/Regression-/synthetischer Kapazitätstest.
- Browsermatrix Chromium, Firefox und WebKit.
- Chromium Smartphone- und Tablet-Touchprofile (emuliert).
- NE-003 scannt jeden Datensatz über den V141-Read-only-Adapter; jeder Datensatz wird zusätzlich mit einem uncached fresh read auf identische Fingerprints verglichen.
- V141-Live-Geometrieprüfung über vorhandene Diagnose-API: Fassaden-Dreiecke, degenerierte Flächen, offene vertikale Kanten, Kanteninzidenz.
- Vollständige Grundriss-Topologieprüfung für 21'573 Gebäude.
- Dachscreening über geladene Dachkacheln; die vorhandene API kennzeichnet ausdrücklich, dass dies nur geladene Kacheln und Bounding-Box-Abweichungen bewertet.
- Zusätzliche Live-Dach-Mesh-Inventur ist noch nicht eingebunden, da die Dach-Mesh-Arrays im grossen bestehenden HTML in einer privaten Closure liegen und nicht über die read-only Diagnose-API exportiert werden.
- Kameraansichten für die bekannten Diagnoseziele 17524 und 18549; Screenshots sind Indizien, kein pixelgenauer automatischer Beweis.
- Performance-Telemetrie: Startup-Zeit, requestAnimationFrame-FPS, JS-Heap soweit verfügbar, Renderer-Statistik.
- LOD-/Streaming-Telemetrie zählt sichtbare LOD-Objekte, prüft Kamera-Wheel-Reaktion und meldet explizit, wenn Tile-Residency-Ereignisse nicht instrumentiert sind.

## Berichte
Der Browserlauf erzeugt unter `artifacts/browser/`:
- `browser-matrix.json` – vollständige maschinenlesbare Ergebnisse;
- `browser-matrix.csv` – tabellarische Auswertung;
- `browser-matrix.html` – lesbarer Bericht;
- PNG-Screenshots für die getesteten Browserprofile und Diagnoseansichten.

Die NE-003-Diagnose exportiert zusätzlich JSON, CSV und HTML.

## Cache
Der V141-Adapter verwendet einen begrenzten LRU-Cache mit 512 Einträgen. Nach aussen werden stets defensive Kopien geliefert. `getBuildingFresh` umgeht den Cache und wird für den Unverändertheitsvergleich verwendet. Der Cache verändert keine Quelldaten.

## Reparaturkandidaten
Es werden ausschliesslich konservative Kandidaten für exakt aufeinanderfolgende doppelte Koordinaten vorgeschlagen. Kandidaten werden weder automatisch angewendet noch in die Hauptszene integriert.

## Was nicht als bestanden gilt
- Ein synthetischer Test mit 21'573 künstlichen Polygonen ist kein echter Daten- oder Renderingtest.
- Ein headless Browserprofil ist kein physisches Smartphone.
- FPS und Heap aus CI sind keine repräsentative GPU-/RAM-Messung auf Endgeräten.
- Dach-Bounding-Boxes sind keine vollständige Dach-Polygonprüfung.
- LOD-Zählung ohne Streaming-Ereignisse beweist keine korrekte Kachelverwaltung.
- Screenshot-Erzeugung allein beweist keine visuelle Korrektheit.

## Freigaberegel
Kein Merge nach `main`, keine produktive NE-003-Umschaltung, keine automatische Reparatur und kein itch.io-Deployment ohne ausdrücklich erteilte Freigabe und bestandene Prüfungen.
