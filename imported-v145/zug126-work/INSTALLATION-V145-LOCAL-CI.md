# Kanton Zug 3D V145 – lokale Tests und GitHub Actions

## Voraussetzungen
- Node.js 22.x und npm
- Python 3.12 oder neuer
- Playwright-Browser Chromium, Firefox und WebKit (lokal installierbar)

## Einmalige Einrichtung
Linux/macOS:
```bash
bash scripts/setup-local-tests.sh
```
Windows PowerShell:
```powershell
.\scripts\setup-local-tests.ps1
```

Die Setup-Skripte erzeugen `.venv`, installieren Playwright Python und laden die drei Browser-Builds. Wenn ein Unternehmensgerät Browserdownloads blockiert, nicht versuchen, Richtlinien zu umgehen. In diesem Fall Core-Tests lokal ausführen und die Browsermatrix auf einem freigegebenen Runner starten.

## Lokaler Start und Tests
Manueller HTTP-Server:
```bash
npm run serve
```
Danach `http://127.0.0.1:8000/` öffnen. Stoppen mit Ctrl+C.

Nur Geometrie-, Regression-, Kapazitäts- und Syntaxprüfungen:
```bash
npm run test:local:core
```

Browsermatrix (Chromium, Firefox, WebKit; zusätzlich Chromium Smartphone und Tablet mit Touch):
```bash
npm run test:local:browser
```

Vollständiger lokaler Testlauf:
```bash
npm run test:local
```

Die Browsermatrix startet selbst einen temporären HTTP-Server und führt zuerst einen HTTP-Probe durch. Screenshots und JSON-Berichte landen unter `artifacts/browser/`.

## GitHub Actions erstmalig aktivieren
1. Ein privates oder öffentliches GitHub-Repository anlegen.
2. Den gesamten Inhalt dieses Projektordners in das Repository übernehmen, einschliesslich `.github/workflows/browser-release-gate.yml`.
3. Lokal im Projektordner:
```bash
git init
git add .
git commit -m "Kanton Zug 3D V145 local and CI test setup"
git branch -M main
git remote add origin https://github.com/DEIN-ACCOUNT/DEIN-REPOSITORY.git
git push -u origin main
```
4. `DEIN-ACCOUNT/DEIN-REPOSITORY` durch die tatsächliche Repository-Adresse ersetzen.
5. Auf GitHub unter **Actions** den Workflow **Kanton Zug 3D – Browser and release gate** öffnen und den Lauf abwarten.
6. Browserberichte und Screenshots aus den Actions-Artefakten herunterladen.

Der Workflow installiert Playwright-Browser auf `ubuntu-latest`, führt Core-Tests und die vollständige Browsermatrix aus und blockiert die Release-Freigabe bei Fehlern. Er veröffentlicht nichts und führt keinen itch.io-Upload aus.

## Aktueller Status dieser Lieferung
Das Arbeitsverzeichnis hatte kein `.git`-Verzeichnis und keinen Remote. Deshalb konnte ich den Workflow vorbereiten, aber nicht auf ein GitHub-Repository pushen oder einen echten Actions-Lauf starten. Die Browsermatrix ist in der aktuellen Arbeitsumgebung blockiert: Chromium durch `URLBlocklist: ["*"]`, Firefox/WebKit durch fehlende Playwright-Browserdateien und nicht erreichbare Download-CDNs. Die lokale HTTP-Prüfung liefert HTTP 200. Siehe `REPORT-V145-LOCAL-CI-TESTS.md`.

## Datenintegrität
Keine Originalgrundrisse oder produktiven Meshes verändert. Keine Browserrichtlinie geändert oder umgangen. Kein itch.io-Upload durchgeführt.
