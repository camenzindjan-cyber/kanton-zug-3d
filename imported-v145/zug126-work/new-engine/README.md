# Neue Gebäude-Engine – NE-003 / Projektversion V145

## Betriebsmodus
NE-003 läuft parallel zur V141-Bestands-Engine. Die eingebetteten V141-Daten werden ausschliesslich über defensive Kopien gelesen. Die Engine ersetzt keine Bestands-Meshes, verändert keine Originaldaten und fügt keine Kandidaten in die Hauptszene ein.

## Automatischer Prüfprozess
- Automatischer Vollscan aller Gebäude erst nach abgeschlossenem Kartenstart und in einer Browser-Leerlaufphase (bei ausgeblendetem Tab pausiert); manueller Vollscan bleibt verfügbar.
- Asynchrone Pakete (Standard 40 Gebäude) zur Begrenzung langer synchroner Blockaden.
- Fortschrittsanzeige, erneuter Scan und JSON-/CSV-Export.
- IndexedDB-Historie für Läufe, Befunde, Kandidaten und Fingerprint-Baseline; flüchtiger Fallback bei fehlender Speicherung.
- Regressionserkennung über stabile Quellfingerprints.
- Separater Fehlerdatensatz für jedes auffällige Gebäude.

## Sichere Kandidaten
Ausschliesslich exakt aufeinanderfolgende doppelte Koordinaten (inklusive doppeltem Ring-Schlusspunkt) dürfen in einer separaten Kopie entfernt werden. Der Kandidat wird erneut validiert. Es erfolgt keine automatische Übernahme. Nicht benachbarte Duplikate, T-Kontakte, kollineare Kontakte/Überlappungen und Kreuzungen werden nicht automatisch verändert.

## Module
- `core/schema.js`: Datenvertrag und Sicherheitsregeln.
- `data/legacy-adapter.js`: read-only Adapter.
- `validation/polygon-validator.js`: Ringtopologie.
- `geometry/wall-generator.js`: experimenteller Fassadenkandidat; kein Szeneneinbau.
- `core/pipeline.js`: Einzelprüfung und Batchscan.
- `ne002/analyzer.js`: forensische Detailanalyse der 14 bekannten Problemgebäude.
- `repair/safe-candidates.js`: konservative, nicht angewendete Kandidaten.
- `storage/audit-store.js`: lokale IndexedDB-Historie und Fallback.
- `regression/fingerprint.js`, `regression/compare.js`: Baseline und Quellabweichungen.
- `automation/audit-runner.js`: automatischer Gesamtprozess.
- `ui/dev-panel.js`: Laufzeit-Dashboard und Export.

## Tests
- `node new-engine/tests/node-tests.js`
- `node new-engine/tests/ne002-tests.js`
- `node new-engine/tests/v144-tests.js`
- `node new-engine/tests/stress-21573.js` (synthetischer Kapazitätstest, kein echter Browser-Szenentest)

## Grenzen
Visuelle Plausibilität, Dach-Wand-Anschluss, Occlusion/Z-Fighting, WebGL-Renderleistung und physische Mobilgeräte sind mit dem Geometriescan nicht automatisch bewiesen. Keine Produktivumschaltung und keine automatischen Reparaturen.


## V145 Browser-Testsystem
- Playwright-Testmatrix: `python tests/browser/run_browser_matrix.py --browsers chromium,firefox,webkit --mobile`
- Browserinstallation: `python -m playwright install --with-deps chromium firefox webkit`
- Vollständiges Release-Gate: `bash scripts/release-gate.sh`
- GitHub Actions: `.github/workflows/browser-release-gate.yml`
