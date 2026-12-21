# ZUG3D – Arbeitsprotokoll

Chronologisches Protokoll tatsächlich ausgeführter Arbeit. Einträge nicht rückwirkend überschreiben oder löschen; Korrekturen als neuen Eintrag mit Verweis ergänzen.

## Eintragsvorlage

### YYYY-MM-DD – Kurztitel
- Branch:
- Commit:
- Version:
- Umfang / betroffene Dateien:
- Ausgeführt:
- Ergebnis:
- Tests (Umgebung, Umfang, Ergebnis):
- Nicht ausgeführt / Einschränkungen:
- Nachweise:

### 2026-12-21 – Statische Bestandsaufnahme Version 7.4.0
- Branch: work/zug3d
- Version: 7.4.0 (lokale Referenzdatei, noch nicht integriert)
- Umfang: lokale HTML-Datei; Analysebericht docs/quality/V7.4.0-IST-ANALYSE.md
- Ausgeführt: SHA-256 und Dateigrösse geprüft; HTML-/Scriptstruktur analysiert; JSON-Datenblock geparst; Block-Summen abgeglichen; Inline-JavaScript mit Node.js node --check geprüft.
- Ergebnis: 19'784'113 Bytes; SHA-256 e5446241f2419e2b1f6c31df2c76e25e8ab16a2de81a3b68d94daf1b389cb6c1; 24'649 Gebäude und 1'748'569 Gebäudedreiecke; 26 Blöcke mit übereinstimmenden Summen; JSON und Syntaxprüfung erfolgreich.
- Tests: lokales Runtime-Dateisystem; Python JSON-Parser und Node.js-Syntaxprüfung; bestanden.
- Nicht ausgeführt: Browser-/WebGL-/Touch-/Performance-/Mesh-Prüfung; Herkunft weiterer Layer nicht vollständig dokumentiert; HTML nicht verändert und nicht integriert.
- Nachweis: docs/quality/V7.4.0-IST-ANALYSE.md

### 2026-12-21 – Datenmanifestvergleich und Integrationsweg 7.4.0
- Branch: `work/zug3d`
- Commits:
  - `1fed06bc6e5f342833bc66acac28ad64bae2f8ef` – Audit um Vergleich 6.4.0/7.4.0 ergänzt.
  - `5dc92d2bf76d323fe1f8e660bfcd670b83bc4400` – Übergabe um Versionsvergleich ergänzt.
  - `65f17fde3c5f0a6a62d4376bdaeb1652f099c254` – Integrationsplan angelegt.
- Version: Referenz 7.4.0; Vergleich mit lokal verfügbarer 6.4.0.
- Umfang / betroffene Dateien:
  - `docs/quality/V7.4.0-DATENMANIFEST-PRUEFUNG.md`
  - `docs/handover/LETZTER-STAND.md`
  - `docs/quality/V7.4.0-INTEGRATIONSPLAN.md`
- Ausgeführt:
  - JSON-Manifeste 6.4.0 und 7.4.0 strukturell verglichen.
  - Zusätzliche JSON-Schlüssel in 7.4.0 dokumentiert.
  - Repository-Root und bestehende Part-Dateien eingesehen.
  - Git-LFS-Verfügbarkeit in der lokalen Laufzeit geprüft; nicht installiert.
  - Integrationsweg über Git Data API als Kandidat dokumentiert.
- Ergebnis:
  - 7.4.0 enthält zusätzlich `schwellen`, `schienen`, `damm`, `platten`, `beton`; Herkunft im Manifest nicht ausgewiesen.
  - Keine Originaldatei übertragen und keine Messgeometrie verändert.
  - Integrationsplan im Repository gespeichert.
- Tests (Umgebung, Umfang, Ergebnis):
  - Lokale Runtime: beide JSON-Manifeste parsebar; Strukturvergleich durchgeführt.
  - GitHub Connector: Root-Inhaltsliste und zwei bestehende Part-Dateien gelesen.
  - Branchvergleich: 13 Commits ahead, 0 behind gegenüber `main`.
  - Kein Binärtransfer-Test, kein Browser-Test.
- Nicht ausgeführt / Einschränkungen:
  - Kein Test-Blob angelegt.
  - Keine Git-Blob-/Tree-/Commit-Operation für die HTML-Referenzdatei.
  - Keine LFS-Konfiguration.
  - Keine Browser-, Mesh- oder Performance-Prüfung.
- Nachweise:
  - `docs/quality/V7.4.0-DATENMANIFEST-PRUEFUNG.md`
  - `docs/quality/V7.4.0-INTEGRATIONSPLAN.md`
  - `docs/handover/LETZTER-STAND.md`

### 2026-12-21 – Erneute Absicherung und GitHub-Binärtransfer-Test
- Branch: `work/zug3d`
- Commit: folgt in diesem Protokoll-Commit
- Version: Referenzdatei 7.4.0 (19'784'113 Bytes)
- Umfang / betroffene Dateien: Repository-Metadaten, Branchvergleich, Projektregeln, Arbeits-/Änderungsprotokoll, Handover, Integrationsplan; dieses Arbeitsprotokoll.
- Ausgeführt:
  - Repository-Zugriff, Sichtbarkeit, Default-Branch und Berechtigungen kontrolliert.
  - `main` gegen `work/zug3d` verglichen.
  - Startanweisung, drei Regeldateien, beide Protokolle, Handover und Integrationsplan erneut gelesen.
  - Einen kleinen, ungefährlichen Test-Blob über GitHub Git Data API mit Base64-Encoding erstellt und direkt über Blob-SHA zurückgelesen.
- Ergebnis:
  - Repository öffentlich; Default-Branch `main`; Schreibberechtigung vorhanden.
  - Branch `work/zug3d`: 14 Commits ahead, 0 behind; `main` bleibt unverändert.
  - Test-Blob SHA: `34a20f3edfc9689b31516d6b69bfd746c46e1ec6`.
  - Gesendete Bytes entsprechen UTF-8-Text `ZUG3D-BLOB-TEST\n`; Rückleseinhalt stimmt zeichen- und bytegleich mit dem erwarteten UTF-8-Inhalt überein.
  - Die Fetch-Antwort liefert dekodierten Text statt Base64. Der Test belegt den Base64-Schreib-/Rückleseweg für diesen kleinen UTF-8-Testinhalt, nicht für beliebige Binärdaten.
- Tests (Umgebung, Umfang, Ergebnis):
  - GitHub Connector / Git Data API: ein kleiner Base64-Blob angelegt und anhand SHA zurückgelesen; erfolgreich.
  - Branchvergleich: 14 ahead / 0 behind.
  - Keine Änderung an Branch-Referenzen oder Dateien der Messgeometrie.
- Nicht ausgeführt / Einschränkungen:
  - Maximale Connector-Payloadgrösse und API-Requestgrenze nicht empirisch bestimmt.
  - Kein grosser Payloadtest; keine Originaldatei übertragen.
  - Kein Test mit nicht-UTF-8-Binärdaten.
  - Kein Browser-Test.
- Übertragungsplanung:
  - Die 19'784'113-Byte-HTML-Datei würde bei Base64-Kodierung rund 26,38 MB Inhalt ergeben, noch ohne JSON-/Transport-Overhead.
  - Als konservativer nächster Versuch sind 512-KiB- bis 1-MiB-Rohdaten-Chunks vorgesehen; dies ist eine Planung, keine bestätigte Connector-Grenze.
  - Vor dem Originaltransfer müssen Chunk-Reihenfolge, Wiederzusammensetzung und SHA-256 an einem kleinen Mehrteil-Test verifiziert werden.
- Nachweise:
  - Blob SHA: `34a20f3edfc9689b31516d6b69bfd746c46e1ec6`.
  - Repository-Branchvergleich am 2026-12-21.

### 2026-12-21 – Korrektur Branchvergleich und Übertragungsgrenzen
- Branch: `work/zug3d`
- Commit: `15e57ace4576b82a9f26ee1c65463ecdc20e14ec`
- Version: 7.4.0
- Dateien: `docs/protocol/ARBEITSPROTOKOLL.md`
- Änderung: Frühere Angabe von 13 Commits ahead im Integrations-/Vergleichseintrag ist durch den aktuellen Stand 14 ahead, 0 behind zu ersetzen; der neue Testeintrag hält den aktuellen Wert fest.
- Begründung: Der erneute Live-Compare nach dem Protokoll-Commit ergab 14 ahead, 0 behind.
- Übertragungsgrenzen: Die Connector- und API-Maximalgrenzen wurden nicht verbindlich ermittelt. Der Base64-Test bestätigt nur den kleinen UTF-8-Testpayload. 512 KiB bis 1 MiB Rohdaten je Chunk sind ein konservativer Testvorschlag, kein bestätigtes Limit.
- Verifikation: Protokolldatei nach Commit erneut abrufbar; Blob-Roundtrip erfolgreich. Keine grosse Datei übertragen.

### 2026-12-21 – Mehrteiliger Base64-Payloadtest
- Branch: `work/zug3d`
- Commit: siehe Folgecommit dieses Protokolleintrags
- Version: 7.4.0 – Transferweg, Testdaten בלבד
- Umfang / betroffene Dateien: `docs/quality/V7.4.0-INTEGRATIONSPLAN.md`; dieses Arbeitsprotokoll.
- Ausgeführt:
  - Drei getrennte Test-Blobs mit je 524'288 Rohbytes (512 KiB) als Base64 an GitHub Git Data API gesendet und über Blob-SHA zurückgelesen.
  - Einen zusätzlichen Test-Blob mit 1'048'576 Rohbytes (1 MiB) gesendet und zurückgelesen.
  - Jeden Rückleseinhalt exakt mit dem jeweiligen Testinhalt verglichen.
- Ergebnis:
  - 3/3 512-KiB-Blobs exakt; 1/1 1-MiB-Blob exakt.
  - Base64-Eingabelänge: 699'052 Zeichen je 512-KiB-Chunk; 1'398'104 Zeichen für 1 MiB.
  - Test-SHAs:
    - 512 KiB: `1e789aee1811968b0d30a0e2aa562cf212f1ab01`
    - 512 KiB: `db0421ee17693f277e42a8d517feafe5299cbb17`
    - 512 KiB: `5bab6a93f44490c367a83e75a8659c95c6d1216f`
    - 1 MiB: `2d1b1a251853e4e2988f55c1b764eb5d83df8f35`
- Tests (Umgebung, Umfang, Ergebnis):
  - GitHub Connector / Git Data API; vier Test-Blobs, jeweils erfolgreiches Create-/Fetch-Roundtrip und exakter Stringvergleich.
- Nicht ausgeführt / Einschränkungen:
  - Keine maximale Payloadgrenze ermittelt; grössere Payloads nicht getestet.
  - Keine gemischte Chunk-Wiederzusammensetzung und kein SHA-256-Test über zusammengesetzte Daten.
  - Keine Originaldatei übertragen; keine Branch-Tree-/Commit-Änderung für Test-Blobs; keine Geometrie geändert.
- Nachweise: Test-Blob-SHAs oben; Integrationsplan Abschnitt 7.

### 2026-12-21 – Gemischter Mehrteil-Roundtrip
- Branch: `work/zug3d`
- Version: Transferweg für Referenz 7.4.0; Testdaten בלבד
- Umfang / betroffene Dateien: `docs/quality/V7.4.0-INTEGRATIONSPLAN.md`, `docs/handover/LETZTER-STAND.md`, dieses Arbeitsprotokoll.
- Ausgeführt:
  - Drei unterschiedliche Testteile (524'288, 524'288 und 524'280 Bytes) separat als Base64-Blobs erstellt.
  - Alle drei anhand Blob-SHA zurückgelesen und in ursprünglicher Reihenfolge zusammengesetzt.
  - Gesamtlänge und vollständigen zusammengesetzten Inhalt exakt mit dem erzeugten Referenzinhalt verglichen.
  - SHA-256 des deterministischen Referenzinhalts lokal berechnet.
- Ergebnis:
  - 3/3 Teile erfolgreich; 1'572'856 Bytes zusammengesetzt; exakter Zeichen-/Byteinhaltvergleich bestanden.
  - SHA-256 Referenzfolge: `72a51512ef45a7940fa5f808d628ac0da2664b30f4654170ec9076b858cfdfb8`.
  - Blob-SHAs: `1e789aee1811968b0d30a0e2aa562cf212f1ab01`, `f6f21d22ec30582032413f7857e5c97da0db33cd`, `42d1fa899b708eda4510bb873ae640bf9ff07643`.
- Tests (Umgebung, Umfang, Ergebnis):
  - GitHub Git Data API: 3 Create-/Fetch-Roundtrips; zusammengesetzter Inhalt exakt.
  - Lokale Python-SHA-256-Berechnung auf deterministischem Referenzinhalt; erfolgreich.
- Nicht ausgeführt / Einschränkungen:
  - SHA-256 nicht direkt auf einem exportierten GitHub-Binärartefakt berechnet.
  - Keine beliebigen Binärbytes getestet; nur ASCII-Testdaten.
  - Maximale Payloadgrenze unbekannt.
  - Originaldatei 7.4.0 nicht übertragen; kein Branch-Tree/Commit für Test-Blobs angelegt; keine Geometrie geändert.
- Nachweise: Integrationsplan Abschnitt 8; Blob-SHAs oben.


### 2026-12-21 – ZIP-Binärtest und Rücklesegrenze
- Branch: `work/zug3d`
- Version: Transferwegtest für Referenz 7.4.0; keine Änderung an der Referenzdatei.
- Umfang: lokales ZIP-Testarchiv mit Textdateien und Nicht-Text-Binärpayload; GitHub Git Data API.
- Ausgeführt:
  - ZIP-Archiv mit drei Einträgen erstellt, darunter 512 Bytes Nicht-Textdaten und UTF-8-Sonderzeichen.
  - Lokale ZIP-Integrität mit Python `zipfile.testzip()` geprüft.
  - Archiv als Base64-Git-Blob an GitHub übertragen.
  - Blob-Rücklesen mit `fetch_blob` versucht.
- Ergebnis:
  - Lokale ZIP-Prüfung bestanden; 899 Bytes; SHA-256 `d4d3bb4c895e79a62da3c3ec0288537d96d7ffe7ac003f19d425b6e5ba475c51`.
  - Blob-Erstellung erfolgreich; SHA `b172da30e94b2cc64f03137e5659b651d86c03b6`.
  - Rücklesen fehlgeschlagen, da der Connector Binärdaten als UTF-8-Text dekodieren will (HTTP 400). Allgemeiner GitHub-Fetch lehnt nicht-UTF-8-Antworten ebenfalls ab.
- Tests (Umgebung, Umfang, Ergebnis):
  - Lokal: ZIP-Integrität bestanden.
  - GitHub Connector: Blob-Schreiben bestanden; Binär-Rücklesen nicht bestanden/nicht unterstützt.
- Nicht ausgeführt / Einschränkungen:
  - Kein vollständiger ZIP-Roundtrip, kein Rücklese-SHA-Vergleich.
  - Test-Blob nicht in Branch-Tree/Commit aufgenommen; Branch-Ref unverändert.
  - Keine Übertragung der Originaldatei 7.4.0.
- Nachweis: Blob-SHA oben; lokaler Archivhash oben.

### 2026-12-21 – ZIP-Binär-Roundtrip über Base64-Contents erfolgreich
- Branch: `work/zug3d`
- Commit mit Testfixture: `d6b866208c66f816920a920d0011af58727de24e`
- Umfang: `docs/quality/fixtures/zug3d-binary-roundtrip-test.zip` (899 Bytes).
- Ausgeführt:
  - Den zuvor erstellten Binär-Blob in einen Git-Tree und Commit auf dem Arbeitsbranch aufgenommen.
  - Datei mit `fetch_file(encoding=base64)` zurückgelesen und lokal Base64-dekodiert.
  - Rücklesedatei mit ZIP-Integritätsprüfung, Eintragsliste, Binärpayloadvergleich und SHA-256 geprüft.
- Ergebnis:
  - Rücklese-Blob-SHA stimmt mit Schreib-Blob-SHA überein: `b172da30e94b2cc64f03137e5659b651d86c03b6`.
  - Original/Rücklese: 899 Bytes; SHA-256 auf beiden Seiten `d4d3bb4c895e79a62da3c3ec0288537d96d7ffe7ac003f19d425b6e5ba475c51`.
  - ZIP-Integrität bestanden; drei Einträge vorhanden; 512-Byte-Binärpayload exakt.
  - Vollständiger Binär-Roundtrip über Blob-Upload und Contents-Base64-Download bestanden.
- Einschränkung: `fetch_blob` kann Binärdaten weiterhin nicht als UTF-8 dekodieren; der erfolgreiche Rückleseweg ist `fetch_file` mit `encoding=base64`.
- Nicht ausgeführt: Transfer der 7.4.0-Originaldatei; kein Browser-Test.

### 2026-12-21 – Mehrteiliger ZIP-Binär-Roundtrip und lokale ZIP-Vorbereitung 7.4.0
- Testcommit: `c0d626128e816071581e57c59ee227370929a44b`; Branch: `work/zug3d`; Basis: `ef0c33afdfd64c0302f8badebc495067c223ba1c`.
- Synthetisches ZIP (keine Geodaten), 1'200'264 Bytes, drei Teile: 524'288, 524'288, 151'688 Bytes. Manifest: `docs/quality/fixtures/multipart-v1/manifest.json`.
- GitHub Git Data API: Base64-Blob-Erstellung, Tree und Commit, anschliessend Rücklesen jedes Teils am exakten Testcommit via `fetch_file(encoding=base64)`.
- Lokale Python 3.12.16 / SHA-256-Prüfung: 3/3 Teilgrössen, Teilhashes und Blob-SHAs stimmen; dekodierte Rückleseteile zusammengesetzt. Original und Rücklese-ZIP exakt bytegleich; SHA-256 beider: `828258b1d1d230b2cefcff447591a4841e5c22c2e6555e23dc7198828f1f6002`. ZIP-Integrität und Hash des 1'200'000-Byte-Binärpayloads bestanden.
- Vor Ref-Update rekursiven Tree verglichen: genau vier neue Fixture-/Manifestdateien, keine bestehende Datei verändert/entfernt.
- Lokale 7.4.0-Originaldatei weiterhin 19'784'113 Bytes, SHA-256 `e5446241f2419e2b1f6c31df2c76e25e8ab16a2de81a3b68d94daf1b389cb6c1`. Ein temporäres lokales ZIP (14'255'919 Bytes, SHA-256 `6b2c33c45cfad0b5a92521fa0888cccb5c99335a07154bffaeeb121542dec07c`) wurde erstellt und vollständig entpackt/bytegleich verifiziert. Bei 512 KiB wären 28 Teile erforderlich. Das Archiv wurde nicht hochgeladen.
- Status: Transferfixture implementiert und statisch getestet; keine maximale Connector-Grenze, keine Originalintegration, keine Mesh-/Browser-/Performanceprüfung und keine Veröffentlichung.
- Nächster Schritt: explizite Quellenfreigabe und Layer-Herkunft klären; erst danach unveränderte Referenzdatei mit Manifest kontrolliert übertragen und vollständig rückprüfen.
- Dokumentationskorrektur: die im Commit `d6b866208c66f816920a920d0011af58727de24e` versehentlich entfernten historischen Erstversuche in drei Dateien wiederhergestellt (aus dessen Lösch-Diff); spätere Erfolgseinträge unverändert erhalten. Kein History-Rewrite.

### 2026-12-21 – Messquellenfreigabe und Herkunftsprüfung V7.4.0
- Branch: `work/zug3d`
- Ausgangscommit: `b32566f95fec3f750a512664195bfd1deb5abbce`
- Prüfumgebung: Python 3.12, GitHub Connector, Library-Titelsuche, offizielle swisstopo-Produktseiten.
- Produktfreigabe am 2026-12-21 ausdrücklich erteilt und im Datenquellenregister festgehalten; je Bereich genau eine der benannten Quellen.
- Erneute statische Prüfung: 26 eindeutige Blattkennungen aus dem Gebäudemanifest; für Zusatzlayer weiterhin keine eindeutigen Herkunftsmetadaten. Originalexporte in der aktuellen Dateiliste/gezielten Library-Suche nicht gefunden; ältere V145-Archive nicht entpackt. Offizielle Produktseiten und OGD-Attribution referenziert, kein Nachweis der verwendeten Edition.
- Historischer Prüfbericht: abweichendes Hash-Ende; aktuell berechneter Referenzhash unverändert `e5446241f2419e2b1f6c31df2c76e25e8ab16a2de81a3b68d94daf1b389cb6c1`. Wasserhöhenversatz im Originalcode `w.y + 0.25` bestätigt, als offener Fehler erfasst.
- CI des geprüften Ausgangscommits `b32566f95fec3f750a512664195bfd1deb5abbce`: Documentation Guard (50695607951) und Runner Diagnostics (50695607980) erfolgreich; keine Browser-/Mesh-Freigabe.
- Keine Originalgeometrie oder HTML geändert; keine Originaldatei übertragen oder veröffentlicht. Nächster Schritt: Originalexport-/Aufbereitungsnachweise beschaffen, dann den geprüften Integrationsweg nutzen.
- Nachweise: Datenquellenregister, Datenmanifestprüfung Abschnitt 8, Fehlerregister.


### 2026-12-21 – Nutzerfreigabe zur Regelentwicklung
- Branch: `work/zug3d`; Ausgangscommit: `dbb1568a56d3f78271c1088c2ec465d5b1bac1a7`.
- R-006, Sitzungsstart und Regelregister konsistent angepasst: selbstständige Regelergänzungen nur bei dokumentiertem konkretem Fehler, nachvollziehbarer Prävention und Überschneidungsprüfung; sonst ausdrückliche Freigabe.
- Anlass: Modellvorschlag wurde irrtümlich als verbindlicher Arbeitsablauf interpretiert. Keine verbindliche Modellwahl eingeführt.
- Nur Dokumentation; keine Geometrie-, HTML- oder Releaseänderung. Browser- und Mesh-Tests nicht ausgeführt.
- Nächster fachlicher Schritt unverändert: Layer-Herkunftsnachweise vervollständigen.


### 2026-12-21 – Workflow A: Quellenkatalog
- Branch: `work/zug3d`; Implementierungscommits `c21e7eb5b78e0a7cea069ff8971fd5c5b98d3bfa`, `75021af873cbd75a1be419ba59b29215ec121655`.
- Python-STAC-Abfrage der drei freigegebenen Produkte, GET-Paginierung, JSON/CSV, Fehlerstatus, keine Geometriedownloads. Suchrechteck 8.35,47.05,8.75,47.30 ist ein Suchbereich, keine amtliche Kantonsgrenze; Treffer sind Kandidaten, kein Herkunftsnachweis.
- Workflow manuell und bei Änderungen der beiden Implementierungsdateien auf Arbeitsbranch; erster Live-Test noch nicht bestätigt. Keine Browser-/Mesh-Tests oder Veröffentlichung.
- Nächster Schritt: Workflow-Ergebnis und Katalogartefakte prüfen; Kachelkennungen abgleichen.


### 2026-12-21 – Quellenprüfung bestanden / Pilotdownload
- Workflow A Run 50698628075, Commit `75021af873cbd75a1be419ba59b29215ec121655`, Erfolg; Syntax, Live-STAC und Artefakt-Upload bestanden. Artefakt 17395985102 lokal mit Python ZIP-Integrität und JSON-Auswertung geprüft; keine Katalogfehler.
- Gebäude 231 Items/589 Assets, Gelände 1956/7824, TLM 7/25; alle 26 bekannten Blattkennungen haben exakt einen 2025-GDB-ZIP-Kandidaten. Kein Nachweis der tatsächlichen V7.4.0-Quelldateien.
- Workflow B Pilot: ausschliesslich Blatt 1131-23 (2025), offizieller Kataloglink, 100 MiB Downloadlimit, ZIP-Prüfung und SHA-256, Artefaktaufbewahrung 7 Tage. Live-Test ausstehend; keine Geometrieintegration, kein Release.


### 2026-12-21 – Pilotprüfung und Extraktion
- B Run 50699193495 erfolgreich, Artefakt 17395626586 (19923037 Bytes). C Run 50699402671 erfolgreich, Bericht 17395950943 lokal ausgelesen. GDAL 3.12.2, EPSG:2056 für alle Layer; Building_solid 3459, Roof_solid 7363, Roof 7362, Floor 3459, Wall 3459. SHA-256 der Quelle: 5a4b3bf464d42bfb05da633315be3159b22c5b6c2f57a74a332b7d2851310b3c. Guard und Runner Diagnostics erfolgreich für C.
- D Pilotextraktion implementiert: Building_solid allein, ISO-WKB verlustfreier Serialisierungs-Roundtrip, TIN-Dreieckstruktur und endliche Koordinaten prüfen, gzip JSONL, Fehlerbericht. Kein CRS-Wechsel, keine Reparatur, keine Integration. Live-Test ausstehend; keine vollständige Topologieprüfung. Eingabeartefakt läuft am 28.12.2026 ab.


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


### 2026-12-21 – E3 Attributprüfung
- Ausgangscommit 90ce3636997fdce8fe3bd95fa5cc7b3bd5457481; Workflow `.github/workflows/zug3d-pilot-attributes.yml` implementiert in 15ac1b5351dca7eaba7259ecf3cd3e5376a376be. Originalartefakt aus B, SHA-Abgleich, Export aller Building_solid-Attribute, FID und 3D-Envelope; Anzahl und eindeutige FIDs geprüft im Workflow (Laufresultat noch nicht bestätigt).
- Nächster Schritt: Artefakt auswerten und GELAENDEPUNKT bzw. vorhandene Höhenattribute gegen HTML-Unterkanten vergleichen. Keine Geometrieänderung, keine Browserprüfung oder Freigabe.


### 2026-12-21 – E3 Attributvergleich
- Run 50701369585 erfolgreich, Guard 50701369543 erfolgreich, Runner Diagnostics 50701369495 abgebrochen. Artefakt 17395973297 lokal ZIP-geprüft. Python/NumPy: 3459 Attribute per FID mit D-Reihenfolge verbunden; XY-Envelope-Abweichung maximal 0.05 m. Alle GELAENDEPUNKT-Werte vorhanden. Von 3299 um >5 cm angehobenen Unterkanten stimmen 0 innerhalb 5 cm mit GELAENDEPUNKT überein. Median HTML-Minimum minus GELAENDEPUNKT -1.81 m; direkter max(Quellminimum,GELAENDEPUNKT) stimmt nur bei 2/3459 innerhalb 5 cm überein. Keine Geometrieänderung. Nächster Schritt: systematische Offset-Hypothesen und eingebettetes Gelände prüfen; Herkunft nicht bewiesen. Browserprüfung und Release offen.


### 2026-12-21 – V8 Terrain Pilot
- Basis 149e59c60f841151992613a1ab424e7376a11750; Branch work/zug3d-v8. Run 50702524604, Guard 50702524635, Diagnostics 50702524578 erfolgreich. Artefakt 17396264478 lokal Python zipfile geprüft: ZIP fehlerfrei, 25/25 TIFF-SHA256 stimmen mit Manifest überein, 6250000 native 2-m-Höhenwerte. Ursprung E=2683500, N=1225500, H=553.9292602539062 m (Median laut Workflow-Manifest). Horizontal EPSG:2056, vertikal LN02 laut Assetkennung 5728, nicht unabhängig im WKT bestätigt. Keine Geometrieintegration. Nächster Schritt: vertikale Referenz beider Quellen abgleichen, TIN und MULTIPOLYGON originalgetreu in gemeinsamen Renderraum übertragen, Float32-Abweichung und Topologie prüfen. Artefakt verfällt 28.12.2026. Keine Browserprüfung oder Veröffentlichung.


### 2026-12-21 – V8 Chromium-Pilot
- HTML-Upload im Repository-Root; SHA256-Prüfung erfolgreich. Browserlauf 50707456366 scheiterte bei Playwright 1.51.1 auf Ubuntu 26.04 (Installationslog). Runner auf ubuntu-24.04 festgelegt, Commit fc306ed90f968f929c524335b5d03e362d308ef0. Lauf 50709321485 erfolgreich: Chromium, WebGL-Kontext, Kamerabildänderung, keine erfassten JS-/Konsolenfehler. Artefakt 17399352937 enthält Browserbericht und Screenshots. Guard 50709321423 und Diagnostics 50709321435 erfolgreich. Software-Rendering, kein mobiler Leistungsnachweis. Diagnoseversion, keine Freigabe. Nächster Schritt: Topologie und Problem-FIDs 1135, 1179, 1519 sowie Gelände-LOD prüfen. Keine Messgeometrieänderung durch CI-Fix.


### 2026-12-21 – V8 Polygon-Topologie lokal
Python/NumPy, D-Artefakt 17395422963, acht MULTIPOLYGON-FIDs. Exakte XYZ-Ringkanten, Nullkanten separat, SVD-Rangschwelle 1e-9 m. Virtuelle Auslassung degenerierter Flächen: FID 1135 (2) und 1519 (8) jeweils 0 offene und 0 mehrfach belegte Kanten; FID 1179 (9) danach 3 offene, 0 mehrfach belegte Kanten. Übrige fünf FIDs behalten mehrfach belegte Kanten. Keine Reparatur, keine Selbstschnittprüfung oder Dichtheitszertifizierung. Nächster Schritt: gültige Flächen diagnostisch integrieren, FID 1179 separat prüfen. Lokale Berichte v8-topology-audit.py/json; noch nicht im Repo.


### 2026-12-21 – V8 Diagnose-Browserprüfung
- Commit 150779f934521e7b426ecbe84b9c29b2a609d75a, Run 50711008225, Chromium/Playwright 1.51.1 auf Ubuntu 24.04. Alle Job-Schritte erfolgreich, inklusive SHA256 und Smoke-Test. Artefakt 17400786090 vorhanden, Inhalt in dieser Sitzung nicht separat geprüft. Vorherige Pilot-HTML bleibt erhalten. Kein Nachweis vollständiger Mesh-Gültigkeit oder mobiler Leistung. Nächster Schritt: dynamisches Gelände-LOD, Nahtprüfung und mobile Tests. Keine Freigabe.


### 2026-12-21 – V8 adaptives Gelände-LOD lokal
Basis 8f48157cd77f6c0443974708b0e230b4e371c4ab. Lokaler Generator v8-build-lod.py integriert v8-terrain-lod.mjs in zug3d-v8-lod.html (29540042 Bytes, SHA256 9783f7ea76d5347035ce2b418bf0f3a78779bb0d729124ae1a6699ee4215453f). Originalraster und Gebäude verlustfrei gzip-komprimiert; Gebäude-Eingabe bytegleich zur Diagnose-HTML. Gemeinsames adaptives Raster, Aktualisierung bei Distanzband/quantisiertem Kameraziel, alte GPU-Geometrie dispose. Node-Syntax und 16 Raster-Testkonfigurationen bestanden; Browserintegration nicht getestet. Datei über 25 MB, GitHub-Webupload daher nicht geeignet. Nächster Schritt: separate komprimierte Datenpakete oder reproduzierbarer CI-Build, Browserprüfung, mobile Messung. Keine Freigabe.


### 2026-12-21 – V8 LOD Browser-Smoke-Test
Commit 51676c3bae648b3c171265b02c72f676424d67ed, Run 50711741928: alle Chromium-Job-Schritte erfolgreich, inklusive Zusammenführung und SHA256-Prüfung. Artefakt 17400272815 vorhanden (655150 Bytes), Inhalt noch nicht separat geprüft. Software-Rendering Ubuntu 24.04/Playwright 1.51.1. Kein gezielter LOD-Bandwechsel oder mobiler Leistungsnachweis. Nächster Schritt: gezielte LOD- und Touch-Tests mit Messbericht. Keine Freigabe.


### 2026-12-21 – LOD-Interaktion
Run 50712213830, Commit 57dc0a079dcf292893b2394e3572bc786591f196, Artefakt 17400544390 result.json gelesen: passed, WebGL true, errors [], Touch-Pinch 20→10→4→2 m, 125000→145800→217800→369800 Geländedreiecke. Chromium-Mobil-Emulation 390×844 DPR2, Software-Rendering: Ready 17329 ms, JS-Heap 167000000 Bytes, 60 rAF-Intervalle überwiegend 467–483 ms. Kein echter Geräte-RAM oder GPU-FPS-Nachweis. Performance auffällig langsam; nächste Priorität Render-on-demand und reale Gerätetests, danach Mesh-Validierung. Keine Freigabe.


### 2026-12-21 – Demand-Rendering
Fehler Run 50712924888 laut Nutzerlog: 9 statt 0 Render-Aufrufe in 3 s nach 10 s Wartezeit. Fix 823a04aa82427f793345abf9f4b212752c9f533b: ereignisgesteuerte Einzelbilder, Damping und AutoRotate deaktiviert. Run 50713237562 alle Schritte erfolgreich, inklusive unveränderter Null-Idle-Assertion, Kamera und LOD. Artefakt 17400464187 vorhanden, Messwerte und Kandidatenhash noch separat auszuwerten. Keine Geometrieänderung oder Release. Nächster Schritt: Startzeit und Speicherprofil, echte Geräteprüfung.


### 2026-12-21 – V8 Memory Decode verifiziert / V8 Terrain Streaming
- Branch `work/zug3d-v8`, Basis `ff9ac408fef6fbd109571347edd67a9ba97d2490`, Rückfall: unveränderte LOD-Parts und Memory-Workflow. Demand Run 50713237562 / Artefakt 17400464187, Kandidat e0e5a1f39780aeba82063f3455b573b69a532e02509a482c4be437b6a2815e8e. Memory Run 50713806959 / Artefakt 17401327491, Kandidat fa0b66d3e7f9f7f96e957e40c6266b8452c8ade615cfdd43b54983e18353e8e0 (lokal aus verifizierter LOD-HTML reproduziert). Beide ZIPs lokal integritätsgeprüft; Memory-ZIP SHA256 66df7a4c42af75e4b9b2399c0c7943f37c7ea99dbbc304186a6c5722f3472d3d. Chromium Ubuntu 24.04 / Playwright 1.51.1 / SwiftShader, 390×844 DPR2: 2298→1232 ms Ready, 167→157 MB JS-Heap, 0 Idle-Render in 3 s, LOD 20→10→4→2 m, keine erfassten Fehler. Einzellaufwerte, keine echte iPhone-Prüfung oder FPS-Aussage.
- V8 Streaming-Kandidat: `tools/v8-build-streaming.py`, `tools/v8-streaming.mjs`, `tools/v8-streaming-test.mjs`. Originalraster 25'000'000 Bytes, SHA256 78580ab782a1bbcfe27eadf04633b0d5e5854e311e3468c5859cc0a1bed4b294. 100 Blöcke à 250×250 Float32, coarse 251×251 (252004 Rohbytes), max. 16 dauerhaft gecachte Blöcke, max. vier parallele Ladevorgänge; aktive Mesh-Berechnung kann weitere Blöcke temporär halten. Native Rasterbits komplett bytegleich rekonstruiert; Gebäudeblob und Renderursprung unverändert. Keine Quelle oder Geometrie ergänzt.
- Lokal Python 3.12.16 / Node 24.24.0: 20/20 Konfigurationen (5 Zentren × 4 LOD) Positionen, Indizes und Achsen exakt zum Originalgenerator; Cachegrenze bestanden, Teststart 20 m ohne Feinblöcke. HTML 2'872'094 Bytes, coarse gzip 209'328 Bytes; zusammen 3'081'422 Bytes ohne Modul/CDN, gegenüber 29'540'042 Bytes monolithischer LOD-HTML; Dateigrössen, noch kein gemessener Netz-/RAM-/Startzeitgewinn. HTML SHA256 lokal 1bf11d77d9c886ae9f15a0d9af3ae061cce46fd54c4415f73173d5e00658b47e.
- Status: implementiert und lokal statisch getestet. GitHub-Workflow `.github/workflows/zug3d-v8-streaming.yml` prüft Build, Gleichheit, Chromium-WebGL, mobile LODs, Cache und Null-Idle; Lauf noch ausstehend. Diagnose, keine Veröffentlichung. Nächster Schritt: CI/Artefakte prüfen, ggf. Fehler beheben, weitere Streaming-Stress- und echte Gerätetests; offene Topologie/Selbstschnittprüfung weiterhin Release-blockierend.


### 2026-12-21 – V8 Streaming Browser-QA bestanden
- Commit `4e7a7bc8f120a8a97fca735bad82992628292c42`, Run [50715072344](https://github.com/camenzindjan-cyber/kanton-zug-3d/actions/runs/50715072344) erfolgreich. Guard 50715072276 und Diagnostics 50715072267 ebenfalls erfolgreich. Bericht 17402201563 ZIP SHA256 496f50b3fdb0ce778b4f182220838c50c0643a75d3cb10d730e265db497dd389, lokal Integrität, result.json, Mesh-Bericht und Kandidatenhash geprüft; letzterer entspricht lokalem Build. Diagnosepaket 17402112582 (20'555'098 Bytes) vorhanden; Paketinhalt noch nicht separat geprüft.
- Chromium / Ubuntu 24.04 / Playwright 1.51.1 / SwiftShader, emuliertes Mobile 390×844 DPR2: WebGL, Desktop-Kamera, Touch-Pinch, 20→10→4→2 m (125000→145800→217800→369800 Dreiecke), Start ohne Feinblock, Cache max. 16, 0 Render-Aufrufe in 3 s Idle, keine Browserfehler. 410 ms bis erster Render; JS-Heap 81'400'000 Bytes nach Zoom. Einzellauf, Ready-Definition hier strenger als beim Memory-Lauf (erster Render zusätzlich geprüft); kein echter iPhone-/Geräte-RAM-/FPS-Nachweis.
- Offener Performance-Befund: 36 Block-Ladeaufrufe pro Übergang, insgesamt 108, obwohl die benötigte Blockzahl je feiner Stufe 36 bleibt. Nicht gleichbedeutend mit 108 Netzwerktransfers (HTTP-Cache möglich). Cache-/Wiederverwendungsoptimierung mit Rückzoom, Panning und schnellen Zielwechseln als nächster Schritt; tatsächliche Transferbytes bzw. Cache-Treffer messen. Originaldaten und Rückfall unverändert, keine Veröffentlichung; Mesh-Selbstschnitt und weitere Topologieprüfungen offen.


### 2026-12-21 – V8 Cache-Arbeitsmenge und Stressprüfung
- Branch `work/zug3d-v8`, Basis `27e7e0bc9f817c57e9d9f1c575e3b8985a5eb3ac`; Rückfall auf bisherigen Browser-geprüften Streaming-Commit `4e7a7bc8f120a8a97fca735bad82992628292c42`. Vorheriges Diagnosepaket 17402112582 lokal ZIP-geprüft, SHA256 5e555779a136446f696fd4b754b6d0bc6914173417c08bd4c9e56153a35dc1d9; 101/101 Rasterblöcke inkl. coarse stimmen mit Manifest und lokalem Build bytegenau überein; HTML-Hash stimmt.
- Cache auf maximal 36 Feinblöcke (9'000'000 Rohbytes statt 4'000'000) ausgelegt; Treffer der benötigten Arbeitsmenge vor Misses gesichert, nur nicht benötigte alte Blöcke frühzeitig verdrängt. Zähler für Cache-Treffer, Rohbytes, verworfene veraltete Builds und Ziel-/Mesh-Key. Keine Änderung der Messwerte oder Geometrie. Ressourcen-Timing für tatsächliche Transfergrössen im Browser; Rohcachegrenze ist nicht Gesamt-RAM.
- Lokaler Python 3.12.16 / Node 24.24.0: Build und Raster-Roundtrip, 20/20 bisherige und 12/12 zusätzliche exakte Mesh-/Cache-Fälle bestanden. Fixes Ziel 20→10→4→2→20→2 m: Ladeaufrufe je Schritt 0,36,0,0,0,0; bei Verschiebung auf (1500,1240) 8 Misses/28 Treffer. JS-Syntaxcheck bestanden. HTML-Kandidat SHA256 7f1b92ecb160105c789e0af1cd9350e6711da59b0eb95ba4fd54b4c3b10dab5c. Browserworkflow erweitert um Rückzoom, Pan, schnelle Zielwechsel, ResourceTiming und Cachebudget. Status: implementiert und statisch getestet; CI-Browserresultat ausstehend. Keine Veröffentlichung; echte iPhone- und Mesh-Topologieprüfung weiterhin offen.


### 2026-12-21 – V8 Cache Browser-QA bestanden
- Commit `a1ddc83a681e09b24081b610f3050a091848e972`, Run [50715721942](https://github.com/camenzindjan-cyber/kanton-zug-3d/actions/runs/50715721942) erfolgreich, Guard 50715721926 und Diagnostics 50715721919 erfolgreich. Artefakt 17402740428 ZIP-SHA256 562cba11f903386b0eef5d62e234f347e4f2189dc93c0493e0dbe92991b3dab2 lokal integritätsgeprüft, Mesh-Bericht 20+12 bestanden; Kandidatenhash identisch zum lokalen Build. Diagnose 17402019191 ZIP-SHA256 854a13224125ca4243aa504e5b6dcc6efb37433d88adf2c7a60de258125ef6fc komplett lokal geprüft: 101/101 native/coarse Blöcke, HTML und Modul bytegleich.
- Chromium/Ubuntu 24.04/Playwright 1.51.1/SwiftShader, Mobile 390×844 DPR2: 262 ms bis erster Render, 68'000'000 Bytes JS-Heap im nahen und zurückgezoomten Zustand, 0 Idle-Render in 3 s, 0 erfasste Fehler. Alle LODs 20→10→4→2→20; 36 statt 108 Fine-Loader-Aufrufe bis 2 m, 72 Treffer bis 2 m, 144 nach Rückzoom; keine zusätzlichen Ladeaufrufe beim Rückzoom. Cache max. 36 / 9 MB Rohdaten. 36 ResourceTiming-Einträge: 6'790'683 Transferbytes (inkl. Header nach Browser-Metrik), 6'779'883 encodedBodySize; vorherige Transferbytes nicht gemessen. Einzelmessungen, keine echten Gerätewerte/FPS-Aussage.
- Desktop-Pan: Ziel 1240:1240→1200:380; sechs schnelle Zoom-/Pan-Kombinationen enden bei Ziel/aktuellem Mesh 1680:140:5, Cache 36, 44 Ladeaufrufe. Kein veralteter Build im Test beobachtet (stale=0), daher Verwerfung unter absichtlich verzögerten Antworten und Fehler-/Retry-Verhalten noch nicht nachgewiesen. Nächster Schritt: verzögertes/fehlgeschlagenes Streaming und Wiederanlauf gezielt prüfen, danach Mesh-Selbstschnitt/Topologie. Kein Release; Originalquellen unverändert.


### 2026-12-21 – V8 Streaming-Fehlertoleranz
- Branch `work/zug3d-v8`, Basis `602956f7b243d2b9a3a3ff88fe3f973dd612c488`, Rückfall auf Browser-geprüften Cache-Commit `a1ddc83a681e09b24081b610f3050a091848e972`. Befund: bisher war jeder Ladefehler permanent blockierend; Promise.all konnte Geschwisteranfragen nach Fehler noch laufen lassen. Verzögerungs-/Fehlerszenarien jetzt gezielt geprüft.
- Rasterloader: pro Block maximal drei Versuche, 10 s Request-Timeout, 400/1000 ms Retry-Abstand; SHA-256, Byteanzahl und endliche Float32-Werte vor Nutzung. WebCrypto benötigt HTTPS oder localhost. Batch wartet auf alle vier Anfragen; gültige Geschwisterblöcke bleiben wiederverwendbar. Bei Fine-Fehler bleibt das letzte vollständige Mesh, per Retry-Button/online-Event oder neuem Kameraziel Wiederanlauf; bei persistentem Kaltstartfehler erneutes Laden statt erfundener Höhen. Veraltete Meshes werden weiterhin verworfen. Keine Geometrieänderung.
- Lokal Python 3.12.16 / Node 24.24.0: 32 bisherige exakte Mesh-/Cache-Fälle und 5 neue Resilienzprüfungen (HTTP 503, falsche Prüfsumme, abgeschnittenes gzip, Timeout, Batch-Fehler mit Wiederanlauf) bestanden. Raster-Roundtrip identisch. HTML SHA256 4d828af13e000f81279589582161c18cc692844dc81f0fb284fffe92907e8bcf. Syntaxprüfung bestanden. GitHub-Workflow erweitert um fünf Browser-Fehlerinjektionen (verzögerte alte Antwort, temporärer HTTP-Fehler, permanente Fine-Fehler/Retry, Offline/Online, permanenter Startfehler/Reload). Status: implementiert/statisch getestet, Browserresultat ausstehend. Keine Veröffentlichung; danach Topologie/Selbstschnittprüfung.


### 2026-12-21 – V8 Streaming-Fehlertoleranz Browser-QA bestanden
- Commit `a0c3edd9ed9204e587bd501f5df9bd84393959d8`, Run [50716609418](https://github.com/camenzindjan-cyber/kanton-zug-3d/actions/runs/50716609418) alle Schritte erfolgreich; Guard 50716609354 und Diagnostics 50716609347 ebenfalls erfolgreich. Bericht 17401644300 ZIP SHA256 8e0726c95d1bdf51d7703c3ee8e162f5d641a0c5a97687d33f4e1dcb739e25d4 lokal integritätsgeprüft, result.json/faults.json/mesh-equivalence.json und Kandidatenhash geprüft. Diagnose 17401469915 ZIP SHA256 ef41ad1bfd43fbfd3da5a20334e2293052f229af375367e64f5bff4288461ec1 lokal vollständig geprüft: 101/101 Blöcke, HTML und Modul bytegleich.
- Chromium/Ubuntu 24.04/Playwright 1.51.1/SwiftShader: 5/5 Browser-Störungsszenarien bestanden. Verzögerte alte Antwort: 1 stale Build verworfen, zuletzt gültiges Mesh bis Abschluss erhalten, finale Mesh-/Ziel-Key 940:1360:5. Temporär coarse und fine 503 je einmal; beide automatisch erholt. Permanente Fine-Störung: 12 fehlgeschlagene Anfragen (4×3), dann Stopp; manuell erholt. Browser Offline/Online-Wechsel: gültiges Mesh erhalten, automatisch erholt. Permanenter coarse-Startfehler: 3 Versuche, manuelles Reload erfolgreich. Erwartete Netzwerkfehler separat protokolliert, keine unerwarteten Fehler. 32 Mesh-/Cache- und 5 lokale/CI-Resilienzfälle bestanden.
- Normaler Browser-Smoke: 36 Fine-Loader-Aufrufe, 0 Idle-Render, keine Fehler. Mobile-Emulation: 470 ms Start und 91.7 MB JS-Heap nah (vorher 262 ms/68 MB). Einzelmessungen; mögliche zusätzliche Kosten der Prüfsummen/Validierung noch nicht isoliert, Vergleichsmessungen erforderlich. Keine echte iPhone-/FPS-Aussage. Sichere Prüfungen nicht entfernen, keine Freigabe. Nächster Schritt: Gebäudetopologie und Selbstschnitt reproduzierbar prüfen, parallel Performance-Wiederholungsmessungen als offener QA-Punkt. Keine Originaldatenänderung.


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
