# itch.io-Release – Kanton Zug 3D V146

## Status und Freigaberegel
Dieses Paket ist ein reproduzierbarer Kandidat für itch.io, keine automatische Veröffentlichung. V146 darf erst als freigegeben bezeichnet werden, wenn der GitHub-Actions-Workflow **V146 itch.io package and release gate** vollständig erfolgreich ist.

## Build
Der Workflow prüft zuerst:
- Node-, Geometrie-, Adapter-, Regression-, Stress- und Syntaxprüfungen;
- Chromium-, Firefox- und WebKit-Browsermatrix inklusive Mobile-/Tablet-Emulation;
- die Release-Sperre bei fehlgeschlagenen Prüfungen.

Erst danach wird das ZIP erstellt und als GitHub Actions Artifact gespeichert. Das ZIP enthält die vollständige Laufzeitbasis mit `index.html` im Projektstamm, Dachkacheln, Daten, Texturen und Startanleitung. Test-Abhängigkeiten und temporäre Browserartefakte werden ausgeschlossen.

## Lokaler Build
Im Ordner `imported-v145/zug126-work`:
```bash
bash scripts/package-itch.sh
```
Ausgabe: `release-output/Kanton-Zug-3D-V146.0.0-itch.zip` relativ zum Projektordner.

## itch.io
1. itch.io-Projekt als **HTML** konfigurieren.
2. Das geprüfte ZIP als Browser-Upload hochladen.
3. **This file will be played in the browser** aktivieren.
4. Viewport/Fullscreen nach itch.io-Projektlayout einstellen.
5. Erst nach manueller Sichtprüfung veröffentlichen.

Es werden keine itch.io-Zugangsdaten gespeichert und kein automatischer Upload ausgeführt. GitHub Actions erzeugt lediglich das geprüfte ZIP-Artefakt.
