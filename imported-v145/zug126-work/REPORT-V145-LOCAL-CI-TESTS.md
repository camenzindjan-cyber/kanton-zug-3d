# V145 – Testergebnisse lokale Einrichtung und CI-Vorbereitung

Datum: 2026-12-09

## Projektstand
- V145 ZIP liess sich mit `unzip -t` ohne Fehler prüfen.
- Projektdateien in separate Arbeitskopie extrahiert.
- Kein `.git`-Verzeichnis und kein konfigurierter Remote vorhanden.

## Bestanden
- `npm ci --ignore-scripts`: bestanden.
- `npm run test:local:core`: bestanden.
  - NE-001: 9/9
  - NE-002: 10/10
  - V144: 11/11
  - V145: 11/11
  - Synthetischer Kapazitätstest: 21'573 Datensätze, sourceMutated=false.
  - JavaScript-Syntax: 17 Dateien.
- Lokaler HTTP-Server-Probe: HTTP 200, Content-Type text/html.
- GitHub Actions Workflow-YAML liess sich syntaktisch parsen.

## Browsermatrix – nicht bestanden / blockiert
Browsermatrix: 5 Profile; 0 bestanden, 3 administrativ blockiert, 2 Browser nicht installiert.
- Chromium Desktop: `ERR_BLOCKED_BY_ADMINISTRATOR` beim Navigieren zu `127.0.0.1`.
- Chromium Smartphone Touch (390×844): gleicher administrativer Navigationsblock.
- Chromium Tablet Touch (820×1180): gleicher administrativer Navigationsblock.
- Firefox Desktop: Playwright-Browser-Binary nicht installiert.
- WebKit Desktop: Playwright-Browser-Binary nicht installiert.
- Downloadversuch für Firefox/WebKit scheiterte an DNS-/Netzwerkfehler (`EAI_AGAIN`), daher nicht installierbar in dieser Laufzeit.

Die gemeldete Chromium-Verwaltungsrichtlinie unter `/etc/chromium/policies/managed/000_policy_merge.json` enthält `URLBlocklist: ["*"]`. Die Richtlinie wurde nicht verändert und nicht umgangen. Der HTTP-Server selbst funktioniert; die Sperre tritt bei der Browsernavigation auf.

## GitHub Actions
- Workflow-Datei vorbereitet und YAML-Syntax geprüft.
- `npm ci`-Pfad und Playwright-Installationsschritte konfiguriert.
- Kein Git-Remote vorhanden; Workflow konnte in dieser Sitzung nicht zu GitHub übertragen oder dort gestartet werden.
- CI-Ergebnis: **nicht ausgeführt**, nicht als bestanden gewertet.

## Release-Entscheid
Release-Gate bleibt geschlossen, bis ein GitHub-Actions-Lauf auf einem unabhängigen Runner die gesamte Browsermatrix erfolgreich durchführt. Kein WebGL-/Rendering-/FPS-/Touch-Test wurde lokal als bestanden gewertet, da keine Browsernavigation zustande kam.
