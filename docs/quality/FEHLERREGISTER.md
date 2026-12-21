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


### 2026-12-21 – V8 exakter Gebäude-Mesh-Audit
- Branch `work/zug3d-v8`, Basis `caf90c8b5e4e850400068f4484f6c4f0f574250b`. D-Originalexport 17395422963 (Run 50699795345; ZIP-SHA256 8526e85f9cbf59442a72a0b09516422d469a2a677f26cd4d326832f031fbed29; Quelle 5a4b3bf464d42bfb05da633315be3159b22c5b6c2f57a74a332b7d2851310b3c; swissBUILDINGS3D 3.0 Beta 2025, Blatt 1131-23, Building_solid EPSG:2056). ZIP integritätsgeprüft. Alle 3459 FIDs / 271570 Originalflächen (270856 TIN + 714 MULTIPOLYGON) sind Dreiecks-Ringe. Keine Triangulation/Reparatur, kein Renderdatenwechsel.
- Python 3.12.16 / NumPy 2.3.5, `tools/v8-mesh-audit.py`: 32 synthetische Assertions erfolgreich. Exakte dyadische Integer-Koordinaten und rationale Schnittintervalle, AABB-Broadphase 2160775 Paare, exakte gemeinsame Vertex-/Kantenkontakte ausgenommen. 20 degenerierte Flächen in 4 FIDs; diese separat markiert und vom Schnitt-/gültigen-Kanten-Test ausgeschlossen. 23 auffällige Paare in 9 FIDs: 8 Duplikate, 2 ungeteilte Punktkontakte, 6 nichtkoplanare Kantenkontakte, 6 nichtkoplanare Durchdringungen, 1 koplanare Flächenüberdeckung. Keine positive Fehlergrösse/physische Relevanz behauptet; kein Toleranz-Snap. Nur Selbstschnitt je Feature, keine zwischen Gebäuden oder Gebäuden/Gelände; kein vollständiges Solid-Zertifikat.
- Raw-Kanten ohne Nullkanten: 0 offene, 26 überbelegte in 8 FIDs (frühere Zahl 30 zählt anders, inkl. Nullkanten); gültige Flächen: 6 offene in 2 FIDs (1179,1830), 14 überbelegte in 5 FIDs, 11 gleich orientierte Zweifachkanten in 4 FIDs, nichtmanifold Vertex-Links in 5 FIDs. Insgesamt 11 eindeutige auffällige FIDs: 129,1135,1179,1519,1727,1830,1871,2741,3124,3135,3313. 3448 ohne Befund in diesen Prüfungen (keine Freigabe). FIDs 1727 und 3313 haben echte nichtkoplanare Flächendurchdringungs-Paare nach exakten gespeicherten Koordinaten.
- Reproduzierbarer vollständiger lokaler Bericht SHA256 8447e0282eb64e1dce7aaa3077c628e788d35136908ffb652e7308ef45f1dfc6. Kompakter Befund `docs/quality/V8-MESH-AUDIT-FINDINGS.json` mit nullbasierten Original-Face-Indizes. CI-Workflow für bytegenauen Vergleich implementiert; Lauf ausstehend. Keine Browser- oder Releaseänderung. Nächster Schritt: Ausmass/Quelle der auffälligen Flächen prüfen, Reproduzierbarkeit und gegebenenfalls explizit genehmigte nichtdestruktive Diagnose-Reparaturvorschläge; Performance-Wiederholungsmessungen weiterhin offen.


### 2026-12-21 – V8 Mesh-Audit CI bestätigt / Schnittlängen
- Commit `e148bd3bc45e014f93f18de5a02706acca6bc5a1`, Run [50718742824](https://github.com/camenzindjan-cyber/kanton-zug-3d/actions/runs/50718742824) alle Schritte erfolgreich; Guard 50718742706 und Runner Diagnostics 50718742648 erfolgreich. Audit-Artefakt 17402818189 ZIP SHA256 bb4d82fa13a1fe66871b78217900f8bdf097d413e0d19567b6212f03597be380 lokal integritätsgeprüft; result.json bytegleich zum lokalen Bericht (SHA256 8447e0282eb64e1dce7aaa3077c628e788d35136908ffb652e7308ef45f1dfc6). Der erfolgreiche Workflow bestätigt reproduzierbare Prüfung, nicht fehlerfreie Gebäude.
- Zusatz lokal: `tools/v8-mesh-audit-metrics.py` / `docs/quality/V8-MESH-INTERSECTION-METRICS.json`, 12/12 nichtkoplanare Schnittsegmente neu aus exakten rationalen Intervallen berechnet, finale euklidische Länge in Float64. FID 1727 Durchdringungssegmente 2.7194 m, 5.3886 m, 3.026 mm, 0.0742 mm; FID 3313 Durchdringungssegmente 2.957 mm und 3.000 mm. FID 1179 Kantenkontakte 7.3851 m und 4.4315 m (bekannter T-Junction-Befund), FID 1830 Kantenkontakte 17.193 m und 9 mm. Das sind Längen der Schnittsegmente, keine Verschiebungs-/Abstandsgrössen; physische Ursache und Reparierbarkeit nicht bewiesen.
- Keine Originalgeometrie verändert, kein Browserlauf in dieser QA-Aufgabe, kein Release. Priorität nächster Schritt: FID 1727/1830/1179 anhand Originalflächen lokalisieren, nichtdestruktive Diagnose-Reparaturkandidaten vergleichen; FID 3313 Millimeterbefund separat klassifizieren. Wiederholte Performance-Messungen weiterhin offen.


### 2026-12-21 – V8 isolierte Reparaturkandidaten
- Branch `work/zug3d-v8`, Basis `d9fce80d1a85272ff556dee8c63ccc265fcae895`, Audit- und Originalexporthash vor/nach Prüfung unverändert. `tools/v8-mesh-repair-candidates.py`, `docs/quality/V8-REPAIR-CANDIDATES.json`. Lokal Python 3.12.16 / NumPy 2.3.5, 3 synthetische Partitions-Tests und erneuter Baseline-Abgleich aller 11 auffälligen FIDs bestanden. 24 Varianten in separatem Speicher mit dem exakten Audit geprüft; kein Eingriff in Original-WKB oder bestehende Renderdatei.
- Kandidatenmethoden: exakt degenerierte Nullflächen auslassen, bei identischen Dreiecken alle möglichen Originalrepräsentanten ausprobieren und nur bei bestandener Prüfung wählen; lange offene Kante nur an exakt vorhandenen, vollständigen Gegenkantenketten unterteilen. Normalensumme der Kinder stimmt exakt mit Elternfläche überein, keine neuen Koordinaten, kein Snap/Glätten/Orientierungsraten, unveränderte nichtdegenerierte Flächenunterstützung. Kandidaten enthalten Original-Face-IDs, Vertex-IDs in erster WKB-Auftretensreihenfolge, Original-WKB- und Mesh-Hashes. Keine automatische Übernahme.
- 5 Kandidaten bestehen die gelisteten Prüfungen ohne offene/überbelegte Kante, Orientierungs-Konflikt, nichtmanifold Vertex-Link, degenerierte Fläche oder intra-FID Schnittpaar: FID 1135 (2 Nullflächen), 1519 (8 Nullflächen), 1179 (9 Nullflächen, Face 18 in zwei an vorhandenem Punkt), 1830 (1 Nullfläche, Face 242 in zwei an vorhandenem Punkt), 3135 (exaktes doppeltes Face 90). Dies sind Diagnosekandidaten, kein Solid-Zertifikat oder Freigabe. 6 blockiert: 129,1871,2741,3124 (Duplikatentfernung allein erzeugt neue offene Kanten; keine vollständige Kantenpartition), 1727 und 3313 (Schnittbefunde bleiben ohne Änderung der Flächenunterstützung bestehen). Keine neuen Flächen oder Messwerte erfunden.
- Lokaler Bericht SHA256 9aefb717e388f9ce5c5496b8b2b9fb219caaed355f8149fd265a7e4ecd992b80; isolierte Kandidaten-Meshes SHA256 0deb565cec2524b5849d43399f8f7fb5ab622ca148c303bdbd52dd47c6e4ba52. CI-Workflow reproduziert beide gegen gepinnte Artefakte; Lauf ausstehend. Keine Browserprüfung, keine Veröffentlichung. Nächster Schritt: visuelle Original/Kandidat-Gegenüberstellung und Ursprungsnachweise für 6 verbleibende FIDs; weitere Performance-Wiederholungsmessungen offen.


### 2026-12-21 – V8 Reparaturkandidaten CI bestätigt
- Commit `1cb6f3fad58e3ebd8018da53f1410faf87fb22d8`, Run [50719404252](https://github.com/camenzindjan-cyber/kanton-zug-3d/actions/runs/50719404252) erfolgreich; Guard 50719404110 erfolgreich, Diagnostics 50719404074 success. Artefakt 17403941091 ZIP SHA256 7f509bfbe5e072a2dac680fede84ed960ad6f465762a0e3150d6853db2bab2f7 lokal integritätsgeprüft. result.json und candidate-meshes.json jeweils bytegleich zum lokalen Build. Original-Exporthash vor/nach CI geprüft. Fünf separate Kandidaten (1135,1179,1519,1830,3135), sechs weiterhin blockiert; keine Übernahme in Karte und keine Freigabe. Nächster Schritt: visueller Original/Kandidat-Vergleich mit Fehlerflächen, danach verbleibende sechs FIDs anhand Originalquelle untersuchen. Performance-Wiederholungsmessungen weiterhin offen.
