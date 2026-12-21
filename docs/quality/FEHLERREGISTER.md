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


### 2026-12-21 – E2: Höhenabweichung und Polygon-Kanten
- Basis `880a5f9687bbad69a4853f413fad0efd450c185b`, Branch `work/zug3d`; Python 3.12.16 / NumPy 2.3.5, lokaler Nur-Lese-Test mit D-Artefakt 17395422963 (ZIP-SHA256 8526e85f9cbf59442a72a0b09516422d469a2a677f26cd4d326832f031fbed29), unveränderter HTML SHA256 e5446241f2419e2b1f6c31df2c76e25e8ab16a2de81a3b68d94daf1b389cb6c1.
- Alle 3459 gleichgeordneten Gebäude: XY-Bounding-Box und obere Höhe innerhalb je 0.05 m; 3299 untere Höhen >0.05 m angehoben, 3290 >0.10 m, 2915 >1 m, Maximum 14.4834 m, Median der 3299 angehobenen 1.8787 m. 3450/3451 TIN haben gleiche Dreieckszahl und gleiche XY-Dreiecksmultimenge je Gebäude. Global 270855/270856 XY-TIN-Dreiecke deckungsgleich nach Rundung. Die Reihenfolge-Zuordnung ist damit stark gestützt, nicht durch mitgelieferte FIDs im HTML belegt.
- Rundungsalternativen floor/ceil/trunc: nur 835/894/927 exakte 3D-Treffer, half_up 121306, rint 121987. Virtueller Diagnose-Clamp (gerundete TIN-Z-Werte nur im Arbeitsspeicher gegen die HTML-Minimalhöhe je Gebäude begrenzen) ergibt 270855/270856 exakte 3D-Treffer; keine Änderung der Quelle. Starker Hinweis auf eine Kappung der Unterkante, ursprünglicher Verarbeitungscode bzw. Herkunft des Grenzwerts noch nicht belegt.
- 8 MULTIPOLYGON: 714 Ringe (siehe Einzelergebnis im Audit); alle geschlossen, mindestens 4 Punkte, keine einfach inzidenten exakten 3D-Kanten; insgesamt 30 Kanten mit >2 Inzidenzen innerhalb der 8 Features (FID 129:1, 1135:2, 1179:9, 1519:5, 1871:3, 2741:4, 3124:3, 3135:3). Polygon-Selbstschnitt, Orientierung und Flächenvalidität nicht geprüft. Keine Reparatur.
- Reproduzierbarer Prüfer: `tools/zug3d-pilot-compare.py` (lokal ausgeführt); `docs/quality/V7.4.0-PILOT-E2.md` enthält Befunde und Rohoutput. Kein GitHub-Live-Test für E2, kein Browser-Test, keine Geometrieintegration/Veröffentlichung. Nächster Schritt: Herkunft der Unterkantenbegrenzung anhand GELAENDEPUNKT/Originalverarbeitung prüfen, ein verbleibendes TIN-Dreieck und Polygonkanten untersuchen; automatisierten E-Workflow erst mit verifiziertem HTML-Eingabetransfer aktivieren.
