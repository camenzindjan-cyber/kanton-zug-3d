# V145 – lokale Testeinrichtung und GitHub Actions

## Ausgangsbasis
- Geprüftes Ausgangsartefakt: `Kanton-Zug-3D-V145-Browser-Testsystem.zip`.
- ZIP-Test: bestanden; Archiv liess sich vollständig entpacken.
- V145-Projektordner wurde in eine separate Arbeitskopie extrahiert. Das Quellarchiv wurde nicht überschrieben.
- Vorhandene Testinfrastruktur und Workflows wurden vor Änderungen gelesen.

## Änderungen dieser Ergänzung
- Lokale Einrichtungsskripte für Linux/macOS und Windows PowerShell.
- `npm run serve` startet einen lokalen HTTP-Server auf `127.0.0.1:8000`.
- Getrennte Befehle für Core-Tests, Browsermatrix und kompletten lokalen Testlauf.
- Browsermatrix startet selbst einen kurzlebigen HTTP-Server und protokolliert den HTTP-Probe-Status.
- Smartphone-Profil (390×844) und Tablet-Profil (820×1180), beide mit Touch-Eingabe.
- Automatische Verwendung des vorhandenen System-Chromiums nur wenn es verfügbar ist; Playwright-Browser bleiben Standard.
- GitHub Actions verwendet `npm ci`, installiert Playwright samt Chromium, Firefox und WebKit, führt Core- und Browsermatrix aus und lädt Berichte/Screenshots als Artefakte hoch.
- Release-Gate schlägt bei fehlgeschlagenen Pflichtprüfungen fehl. Es gibt keinen Deployment- oder itch.io-Schritt.
- GitHub-Aktivierungsanleitung ergänzt.

## Daten- und Sicherheitsgrenzen
- Keine Gebäudegrundrisse, Meshes oder Originaldaten geändert.
- Keine administrativen Chromium-Richtlinien verändert oder umgangen.
- Keine Veröffentlichung auf itch.io.
- Kein Git-Repository und kein Git-Remote waren im Arbeitsverzeichnis vorhanden. Daher kein Push und kein echter GitHub-Actions-Lauf.
