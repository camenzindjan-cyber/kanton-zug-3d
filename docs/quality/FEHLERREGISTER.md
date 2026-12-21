# ZUG3D – Fehlerregister

Befunde sind zeitgebunden und keine dauerhaften Regeln. Jeder Befund benötigt einen aktuellen Nachweis.

## Befundvorlage

### BUG-YYYY-NNN – Titel
- Status: offen | in Prüfung | behoben | nicht reproduzierbar
- Erfasst am:
- Zuletzt geprüft am:
- Branch / Commit:
- Version:
- Betroffene Datei / Objekt-ID:
- Beobachtung:
- Reproduktionsschritte:
- Nachweis:
- Ursache (nur wenn belegt):
- Gegenmassnahme:
- Verifikation:

## Aktuelle Befunde – Version 7.4.0

### BUG-2026-001 – Footer nennt abweichende Kachelzahl
- Status: offen
- Erfasst / zuletzt geprüft: 2026-12-21
- Branch / Version: work/zug3d / 7.4.0
- Betroffene Stelle: Footer Zeilen 77–78
- Beobachtung: Footer nennt 36 Kacheln; JSON enthält 26 Einträge in `bloecke`.
- Nachweis: docs/quality/V7.4.0-IST-ANALYSE.md
- Ursache: nicht untersucht.
- Gegenmassnahme: Zählbedeutung klären, danach Text korrigieren oder Basis benennen.
- Verifikation: offen.

### BUG-2026-002 – MB-Anzeige misst JSON-Zeichenlänge
- Status: offen
- Erfasst / zuletzt geprüft: 2026-12-21
- Branch / Version: work/zug3d / 7.4.0
- Betroffene Stelle: Inline-JavaScript in __start()
- Beobachtung: `mb = el.textContent.length / 1048576`; dies ist die Zeichenlänge des JSON-Textes, kein Dateigrössen- oder RAM-Messwert.
- Nachweis: docs/quality/V7.4.0-IST-ANALYSE.md
- Ursache: Kennzahl wird aus Textlänge abgeleitet.
- Gegenmassnahme: Anzeige präzise benennen oder definierte Byte-Kennzahl separat berechnen.
- Verifikation: offen.

### BUG-2026-003 – Herkunft zusätzlicher Geometrie-Layer unvollständig dokumentiert
- Status: in Prüfung
- Erfasst / zuletzt geprüft: 2026-12-21
- Branch / Version: work/zug3d / 7.4.0
- Betroffene Layer: Gelände, Wasser, Wald, Strassen, Bahn, Brücken, Stege, Schwellen, Schienen, Damm, Platten und Beton
- Beobachtung: globales Quellenfeld nennt swissBUILDINGS3D 3.0 Beta und EPSG:2056; Einzelzuordnung von Quelle, Datenstand und Lizenz für Zusatzlayer fehlt im Manifest.
- Nachweis: docs/quality/V7.4.0-IST-ANALYSE.md
- Ursache: nicht untersucht.
- Gegenmassnahme: Herkunft aus Originalaufbereitung belegen; keine zusätzliche Quelle ohne Zustimmung integrieren.
- Verifikation: offen; keine Quelle durch diesen Befund freigegeben.

### Ergänzung BUG-2026-003 (2026-12-21)
- Die vorgesehenen drei Quellen sind je Bereich ausdrücklich durch den Nutzer freigegeben. Herkunft der vorhandenen Zusatzlayer bleibt offen; kein neuer Datenbestand integriert. Siehe Datenmanifestprüfung Abschnitt 8.

### BUG-2026-004 – Wasserflächen gegenüber gespeicherter Höhe angehoben
- Status: offen, statisch bestätigt.
- Version: 7.4.0; geprüft am 2026-12-21 in unveränderter Original-HTML (SHA-256 `e5446241f2419e2b1f6c31df2c76e25e8ab16a2de81a3b68d94daf1b389cb6c1`).
- Beobachtung: `n.position.y = w.y + 0.25` erhöht die Darstellung gegenüber dem gespeicherten Wasserwert. 15 Wasser-Einträge vorhanden.
- Nachweis: statischer Codeabgleich, früherer Prüfbericht F-740-002; keine unabhängige Messhöhe oder Browsermessung bestätigt.
- Gegenmassnahme: Textur-/Tiefenkonflikte ohne geometrischen Höhenversatz behandeln und gezielt auf Regressionen testen; erst nach Integrationsprüfung.


### 2026-12-21 – D abgeschlossen / E Pilotvergleich
- D Erstlauf 50699568526: 8 MULTIPOLYGON nicht unterstützt; Skriptfehler, kein belegter Messdatenfehler. Fix 4357568fef6d2346c8b95ad0e1087a89caa40979; Run 50699795345 und Guard/Runner erfolgreich. Artefakt 17395422963 lokal ZIP-geprüft: 3459 eindeutige FIDs, 3451 TIN, 8 MULTIPOLYGON, 270856 TIN-Dreiecke, keine Extraktionsfehler.
- E lokaler Python/NumPy-Pilotvergleich gegen unveränderte V7.4.0, Blatt 1131-23: 3459 Gebäude, 271551 Dreiecke im HTML. TIN-Koordinaten auf HTML-Raster 10 cm gerundet, Dreiecke als ungeordnete Vertex-Multimengen verglichen: 121987 gemeinsame Dreiecke; 148869 TIN-Dreiecke ohne exakten Rastertreffer, 149564 HTML-Dreiecke ohne TIN-Treffer (inkl. möglicher Polygontriangulierung). Kein Nachweis einer identischen Geometrie. Rundungs-/Triangulierungsunterschiede und Zuordnung weiter untersuchen.
- TIN-Teilprüfung je Gebäude mit exakten 3D-Koordinaten: 0 offene Kanten, 0 Kanten mit >2 Inzidenzen, 1 degeneriertes Dreieck (Kreuzprodukt exakt null). MULTIPOLYGON-Topologie, Selbstschnitt und Orientierung nicht geprüft. Keine Reparatur, kein Release.
