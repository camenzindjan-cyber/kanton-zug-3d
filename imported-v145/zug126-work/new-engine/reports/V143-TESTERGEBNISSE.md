# V143 – Test- und Integritätsbericht

## Automatisierte Tests

| Prüfung | Ergebnis |
|---|---:|
| NE-001 bestehende Node-Tests | 9/9 bestanden |
| NE-002 Regressionstests mit echten V141-Grundrissen | 10/10 bestanden |
| JavaScript-Syntax: NE-002-Engine, Panel, Regressionstests | bestanden |
| NE-001-Baseline-Abgleich der 14 Gebäude | 14/14 identisch |
| Originalgrundriss im Test-Fixture nach Analyse unverändert | bestanden |
| Reparatur- und Szenenintegration ausgeschlossen | bestanden |

## Geometrische Baseline

- 14 Gebäude analysiert; 14 bleiben nach NE-001-Kriterien geometrisch ungültig.
- 54 Einzelbefunde: 42 T-Kontakte, 8 doppelte Punkte, 2 kollineare Kontakte, 1 kollineare Überlappung und 1 Segmentkreuzung.
- Die Segmentkreuzung ist bei Gebäude 20856.
- Keine Quelldatenmutation, keine automatische Reparatur, keine Integration in die Hauptszene.

## Paket- und Quelldatenprüfung

- V142-Publish-ZIP als Ausgangsbasis verwendet.
- Alle 260 Dateien aus dem V142-Paket sind im V143-Paket vorhanden.
- Hashvergleich: Nur `README.txt`, `index.html` und `new-engine/ui/dev-panel.js` wurden geändert.
- Sieben neue Dateien wurden hinzugefügt: NE-002-Modul, Analysebericht, Fixture, Regressionstest, NE-002-Bericht und V143-Changelog.
- ZIP-Test: erfolgreich; keine beschädigten ZIP-Einträge.

## Nicht durchgeführt

- Kein erfolgreicher Browser-/WebGL-Lauf und kein Smartphone-/Tablet-Test. Ein Headless-Browser-Versuch wurde wegen Zeitüberschreitung nicht abgeschlossen.
- Keine visuelle Freigabe der Gebäudegeometrien. Die Befunde sind geometrisch/topologisch, nicht visuell bewertet.
- Kein Upload und keine Veröffentlichung auf itch.io.

## Freigabestatus

**V143 ist als lokales Analyse- und Testpaket erstellt.** Es ist nicht als visuell oder browserseitig vollständig freigegeben zu verstehen. V142 bleibt unverändert als Rollback-Basis erhalten.
