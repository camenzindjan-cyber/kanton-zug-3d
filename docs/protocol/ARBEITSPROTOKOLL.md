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
