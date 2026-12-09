# Kanton Zug 3D – V145 Installation und Testsystem

## Projekt starten
1. ZIP vollständig entpacken.
2. Im Projektordner einen HTTP-Server starten: `python -m http.server 8000`.
3. `http://127.0.0.1:8000/` öffnen.
4. Nicht einzelne Engine-Dateien separat öffnen; `file://` ist kein Ersatz für HTTP-Hosting.

## Testabhängigkeiten
- Node.js 22 oder kompatibel
- Python 3.12+
- Playwright Python: `pip install -r requirements-test.txt`
- Browser installieren: `python -m playwright install --with-deps chromium firefox webkit`

## Tests ausführen
- Node-/Geometrie-/Regressionstests: `npm run test:node`
- Browsermatrix inkl. Chromium Mobile/Touch: `npm run test:browsers`
- Vollständige Release-Sperre: `npm run release:gate`
- Browserberichte/Screenshots: `artifacts/browser/`
- Vollständiges lokales Gate-Protokoll: `artifacts/release-gate-local.log`

## Browsermatrix
- Desktop: Chromium, Firefox, WebKit
- Mobil: Chromium mit 390×844 Viewport, Touch und DPR 2
- Prüfpunkte: HTTP-Status, Seitenstart, Canvas, WebGL-Kontext/Renderer, Diagnosepanel, Abschluss des automatischen Audits, rAF-FPS, JS-Heap (falls verfügbar), Touch, Konsolen-/Seitenfehler, fehlgeschlagene Requests, Abstürze und Screenshots.

## ERR_BLOCKED_BY_ADMINISTRATOR – bestätigte Ursache
Die aktive Chromium-Verwaltungsrichtlinie `/etc/chromium/policies/managed/000_policy_merge.json` enthält `URLBlocklist: ["*"]`. Der lokale HTTP-Server selbst liefert `200 OK`; Chromium verweigert die Navigation auf `http://127.0.0.1` und auch auf `file://` mit `ERR_BLOCKED_BY_ADMINISTRATOR`.

Diese Richtlinie wird nicht verändert oder umgangen. In dieser Umgebung sind Firefox und WebKit Playwright-Binaries zudem nicht installiert. Die Browserläufe müssen auf einem separaten Runner stattfinden.

## CI / Release
`.github/workflows/browser-release-gate.yml` installiert Chromium, Firefox und WebKit auf einem GitHub Actions Runner, führt die Tests aus und lädt Browserberichte/Screenshots als Artefakte hoch. Ein nachgelagerter Gate-Job blockiert die Freigabe, wenn die Browsermatrix nicht erfolgreich ist.

Der Workflow wurde in dieser Sitzung nur konfiguriert, nicht auf GitHub ausgeführt. Erst ein erfolgreicher CI-Lauf bestätigt die Browsermatrix. Der Workflow veröffentlicht nichts auf itch.io.

## Datenintegrität
- V144-Originaldateien bleiben unverändert.
- V145 verwendet `zug3d-audit-v145` als separaten IndexedDB-Namensraum.
- Keine Originalgrundrisse werden verändert oder automatisch repariert.

## Lokale Einrichtung und GitHub Actions (Ergänzung)
Siehe `INSTALLATION-V145-LOCAL-CI.md` für lokale Setup-Skripte, HTTP-Server, getrennte Core-/Browser-Testbefehle sowie die Anleitung zum erstmaligen Push in ein GitHub-Repository. Die Browsermatrix umfasst Chromium Desktop, Smartphone und Tablet sowie Firefox und WebKit Desktop.
