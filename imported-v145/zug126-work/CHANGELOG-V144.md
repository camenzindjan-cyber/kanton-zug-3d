# Kanton Zug 3D – V144

## NE-003: Automatisierte Prüf- und Reparaturkandidaten-Architektur
- Neue automatische Vollprüfung des eingebetteten V141-Gebäudebestands beim Laden der Anwendung.
- Verarbeitung in kleinen asynchronen Paketen (Standard: 40 Gebäude) mit Fortschrittsanzeige; erneuter Scan jederzeit über das Diagnosepanel.
- Lokale Audit-Historie in IndexedDB; bei fehlender/verweigerter IndexedDB-Verfügbarkeit erfolgt ein ausdrücklich als flüchtig gekennzeichneter Speicher-Fallback.
- Vollständiger Prüfbericht wird im Laufzeitstatus bereitgestellt und kann als JSON exportiert werden; Fehlerliste als CSV.
- Fehlerdatenbank speichert auffällige Gebäude und einzelne Befunde getrennt vom Quellbestand.
- Stabile Gebäude-Fingerprints und Baseline-Vergleich erkennen Änderungen, neue und fehlende IDs. Die erste erfolgreiche Prüfung initialisiert die Baseline.
- Konservative Reparaturkandidaten: ausschliesslich exakt aufeinanderfolgende doppelte Punkte und ein doppelter Schlusspunkt werden in einer separaten Kandidatenkopie entfernt und erneut validiert.
- Mehrdeutige Topologie (T-Kontakte, nicht benachbarte Duplikate, kollineare Kontakte/Überlappungen, Segmentkreuzungen) wird nicht automatisch verändert.
- Keine Reparatur wird angewendet; keine Änderung an Quelldaten, produktiven Meshes oder Hauptszene.
- Visuelle Prüfung bleibt explizit offen und wird nie als bestanden markiert.
- UI-Titel und Versionsbanner auf V144 aktualisiert.

## Daten- und Rollback-Schutz
- V143-Archiv und V142-Publish-ZIP bleiben unverändert.
- V141-Originalmanifest geprüft: 245/245 unveränderte Baseline-Dateien (ausser bewusst aktualisierte README und index.html) stimmen mit ihren SHA-256-Prüfsummen überein.
- V141-Originalindex bleibt unter `legacy/V141/index-v141-original.html` erhalten.

## Tests
- NE-001 Node-Tests: 9/9 bestanden.
- NE-002 echte V141-Fixture-Regressionstests: 10/10 bestanden.
- V144 Architekturtests: 11/11 bestanden.
- Synthetischer Kapazitätstest: 21'573/21'573 Datensätze verarbeitet, 0 ungültig, 0 nicht bewertet, keine Quellmutation; 740 ms in Node-Testumgebung.
- JavaScript-Syntaxprüfung aller neuen Engine-Module und Testdateien: bestanden.
- ZIP-Integrität und enthaltene Dateien: separat geprüft.

## Nicht durchgeführt / Freigabegrenzen
- Echter Browserlauf konnte nicht gestartet werden: Chromium blockiert sowohl `file://` als auch lokalen HTTP-Zugriff mit `ERR_BLOCKED_BY_ADMINISTRATOR`.
- Kein WebGL-Renderlauf, keine visuelle Gebäudefreigabe, kein echter iPhone-/Android-Gerätetest.
- Der 21'573-Datensatz-Kapazitätstest ist synthetisch und ersetzt keinen Scan der realen V141-Szene im Browser.
- Kein itch.io-Upload und keine Veröffentlichung. Paket ist nur lokal vorbereitet.

## Freigabestatus
**V144: automatisierte Prüfschicht implementiert; Node-Tests und synthetischer Kapazitätstest bestanden. Browser-/WebGL-/Mobilfreigabe offen.** Originaldaten und produktive Geometrie bleiben unverändert.
