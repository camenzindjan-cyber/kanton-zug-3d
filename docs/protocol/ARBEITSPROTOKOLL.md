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
