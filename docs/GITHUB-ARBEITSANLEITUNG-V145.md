# V145/V146 – Entwicklungs- und Sicherheitsprotokoll

## Schutz und Branches
- `main` darf nicht direkt beschrieben werden.
- V141 bleibt die schreibgeschützte Quelldatenbasis.
- Originalgeometrien werden nicht verändert.
- Backup-Branch: `backup/v145-pre-hardening-2026-12-09`; automatische tägliche und push-basierte Snapshots sind zusätzlich konfiguriert.
- Arbeitsbranch: `work/v145-github-hardening`.
- Der frühere Integrationsstand bleibt unter `import/v145-extracted`.

## Automatische Rückfallversionen

Der Workflow `.github/workflows/automatic-branch-backup.yml` erstellt bei jedem Push auf `work/v145-github-hardening` einen eigenen Backup-Branch. Die Sicherung wurde für die Commits `2209603` und `4b13d95` erfolgreich ausgeführt. Der tägliche Snapshot-Workflow für `main` und `import/v145-extracted` liegt derzeit im Pull Request; er wird erst aktiv, wenn die Workflow-Datei in die jeweiligen Branches übernommen wurde. Für beide Ausgangsbranches existieren bereits manuelle Snapshots. Der Name enthält UTC-Zeitstempel und Quell-Commit. Die Sicherung verweist auf genau diesen Commit und verändert `main` nicht.

Der erste automatische Lauf wurde erfolgreich ausgeführt:
- Quell-Commit: `f43f86910f1c7a9bd67e11a0d203045208f94e0e`
- Rückfallbranch: `backup/auto/work-v145-v146-full-validation/20261209T215929Z-f43f8691`

Der manuelle Backup-Branch vor dieser Runde bleibt zusätzlich erhalten.

## Pull Requests und erforderliche Checks
Der Workflow **Kanton Zug 3D – V145 engine audit** führt folgende Jobs aus:
1. `NE-003 geometry, regression, stress and syntax`
2. `Chromium, Firefox, WebKit, smartphone and tablet`
3. `Release gate – no deployment`

Für `main` **und** `import/v145-extracted` (enthält die unveränderte V141-Quelle und Originalgeometrien) müssen in GitHub Settings → Branches (oder Rulesets) die Optionen **Require a pull request before merging** und **Require status checks to pass before merging** aktiviert werden. Zusätzlich **Do not allow force pushes**, **Do not allow deletions** und **Require review from Code Owners** aktivieren. `CODEOWNERS` ist vorhanden, erzwingt aber ohne diese Regel keine Freigabe. Als Checks die drei oben genannten Jobnamen auswählen, sobald sie in GitHub angeboten werden. Mindestens eine Freigabe und das Blockieren veralteter Review-Freigaben sind zusätzlich sinnvoll.

**Aktueller Status (09.12.2026):** GitHub meldet `main` und `import/v145-extracted` als `protected: false`. Der Rulesets-Endpunkt antwortet für dieses private Repository mit `403 – Upgrade to GitHub Pro or make this repository public`; die Branch-Protection-Endpunkte sind für die verbundene Integration nicht administrativ zugänglich. Ich habe das Repository nicht öffentlich gemacht und keine Schutzregel als eingerichtet ausgegeben. Die erforderlichen Regeln müssen nach Freischaltung von GitHub Pro durch den Repository-Inhaber gespeichert und anschliessend mit `protected: true` kontrolliert werden. Ein CODEOWNERS-Eintrag allein erzwingt keine Reviews.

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
- LOD-/Streaming-Telemetrie zählt sichtbare LOD-Objekte, führt 24 wechselnde Kamera-Wheel-Ereignisse aus und misst Kamera-/LOD-/Szenenobjektänderungen; Tile-Residency-Ereignisse sind weiterhin nicht instrumentiert.

## Berichte
Der Browserlauf erzeugt unter `artifacts/browser/`:
- `browser-matrix.json` – vollständige maschinenlesbare Ergebnisse;
- `browser-matrix.csv` – tabellarische Auswertung;
- `browser-matrix.html` – lesbarer Bericht;
- PNG-Screenshots für die getesteten Browserprofile und Diagnoseansichten.

Die NE-003-Diagnose exportiert zusätzlich JSON, CSV und HTML.

## Cache
Der V141-Adapter verwendet einen begrenzten LRU-Cache mit 512 Einträgen. Nach aussen werden stets defensive Kopien geliefert. `getBuildingFresh` umgeht den Cache und wird für den Unverändertheitsvergleich verwendet. Der Cache verändert keine Quelldaten.

## Mesh- und Dachdiagnostik
- `wallGenerator.validateGeometry` prüft finite Positions-/Normalwerte, degenerierte Dreiecke, doppelte Flächen, offene Kanten und Non-Manifold-Kanten. Offene Kanten bleiben als Messwert sichtbar; sie sind nicht pauschal ein Fehler.
- `wallGenerator.validateRoofGeometry` prüft Dreiecksorientierung (nach oben/unten), Flächeninhalt, Dachrandkanten und – wenn ein Wandmesh mitgeliefert wird – exakte Dach-Wand-Randkantenübereinstimmung.
- Zwei synthetische Dachtests sind im Core-Job bestanden: korrekt orientiertes Dach mit vier passenden Wandrandkanten sowie Zurückweisung invertierter Dreiecksorientierung.
- Diese Tests belegen das Prüfverfahren, nicht die Prüfung realer V141-Dachmeshes. Die Dach-Buffer der Bestandskarte sind über die Read-only-Diagnose-API noch nicht vollständig erreichbar.
- Selbstüberschneidungen, überlappende Dreiecke, UV-Nahtfehler und eine vollständige Normalkonsistenzprüfung aller realen Gebäudemeshes sind noch nicht abgedeckt.

## Reparaturkandidaten
Es werden ausschliesslich konservative Kandidaten für exakt aufeinanderfolgende doppelte Koordinaten vorgeschlagen. Kandidaten werden weder automatisch angewendet noch in die Hauptszene integriert.

## Was nicht als bestanden gilt
- Ein synthetischer Test mit 21'573 künstlichen Polygonen ist kein echter Daten- oder Renderingtest.
- Ein headless Browserprofil ist kein physisches Smartphone.
- FPS und Heap aus CI sind keine repräsentative GPU-/RAM-Messung auf Endgeräten.
- Dach-Bounding-Boxes sind keine vollständige Dach-Polygonprüfung.
- LOD-Zählung ohne Streaming-Ereignisse beweist keine korrekte Kachelverwaltung.
- Screenshot-Erzeugung allein beweist keine visuelle Korrektheit.

## Tatsächlicher Prüfstand
- Arbeitsbranch: `work/v145-github-hardening`, Commit `220960365457c05eaf6782fc2ef1e184a3d62b27`.
- `main` bleibt auf `6ddbf0286a60c3338820a68bc7c5304696db278e`; `import/v145-extracted` bleibt auf `2c89558b5885cd7c7383bd770eafed9a3bec1cbf`.
- Manuelle Rückfallbranches sichern beide Ausgangsstände; der automatische Backup-Workflow für den Arbeitsbranch wurde erfolgreich ausgeführt und hat denselben Commit `2209603` gesichert.
- Core-Job des Actions-Laufs `48416890806` auf Commit `26dff1e616531ae704323f8841e85e81be8d456d`: erfolgreich. Node-Geometrie-/Adaptertests 15, Berichtsexport 5, NE-002 10, V144 11, V145 23; JavaScript-Syntaxprüfung 19 Dateien.
- Synthetischer Kapazitätstest: 21'573 künstliche Datensätze, 21'573 gültig, 0 ungültig, 0 nicht bewertet, keine Quellmutation; 1'187 ms. **Kein echter Gebäudescannachweis.**
- Chromium-/Firefox-/WebKit-/Touchmatrix des Laufs `48416890806` ist noch in Ausführung. Echter NE-003-Scan, FPS-/RAM-Werte, Screenshots und Browserberichte sind erst nach Abschluss des Browserjobs bestätigt.
- Dachmesh-Inventur ist nicht vollständig verfügbar: Dachmess-/UV-Abdeckung und geladene Dachkacheln werden gezählt; echte Dach-Buffer werden nicht validiert.
- LOD-/Streaming-Stresstest führt 24 wechselnde Kamera-Wheel-Ereignisse aus und misst Kamera-/LOD-/Szenenobjektänderungen; Tile-Residency-Ereignisse sind weiterhin nicht instrumentiert.
- Fassadenkandidaten werden nur stichprobenartig generiert; V141-Live-Mesh-Prüfung erfasst vorhandene Szene-Meshes. Das ist noch keine vollständige Neugenerierung/Prüfung aller Fassadenmesh-Flächen.
- Mobile Profile sind emulierte Playwright-Profile, keine physischen Geräte.

## Freigaberegel
Kein Merge nach `main`, keine produktive NE-003-Umschaltung, keine automatische Reparatur und kein itch.io-Deployment ohne ausdrücklich erteilte Freigabe und bestandene Prüfungen.
