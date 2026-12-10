# Kanton Zug 3D – V144 Installation

## Lokaler Test
1. ZIP vollständig entpacken.
2. `zug126-work/index.html` über einen lokalen Webserver öffnen (nicht einzelne Engine-Dateien separat öffnen).
3. Das Panel rechts oben `V144 · Automatische Gebäudeprüfung` öffnen.
4. Nach Verfügbarkeit der V141-Datenbrücke startet der vollständige Gebäudescan automatisch.
5. Fortschritt und Resultate erscheinen direkt im Panel. `Vollscan erneut starten` wiederholt die Prüfung.
6. `Prüfbericht JSON` exportiert den letzten Bericht; `Fehlerliste CSV` exportiert die auffälligen Gebäude.

## Hosting / itch.io
- Als HTML-Spiel/HTML5-Projekt den Inhalt des Ordners `zug126-work` gemäss itch.io HTML5-Uploadprozess hochladen.
- `index.html` muss am Root des hochgeladenen HTML-Projekts liegen. Falls das ZIP einen übergeordneten Ordner enthält, dessen Inhalt statt des übergeordneten Ordners hochladen.
- Der Upload wurde in dieser Lieferung NICHT durchgeführt. Das Live-Projekt auf itch.io bleibt unverändert.

## Datenspeicherung
- Prüfberichte, Fehler und Kandidaten werden lokal im Browser via IndexedDB gespeichert.
- Speicherung ist browser- und originbezogen; sie synchronisiert nicht zwischen Geräten und ist kein Server-Backup.
- Wenn IndexedDB nicht verfügbar ist, läuft die Prüfung mit flüchtigem Arbeitsspeicher-Fallback. Beim Neuladen kann dieser Fallback-Verlauf verloren gehen. In diesem Fall den JSON-Bericht exportieren.
- Die Baseline wird beim ersten erfolgreichen Vollscan initialisiert. Spätere Läufe vergleichen die Quell-Fingerprints mit dieser Baseline.

## Reparatur-Sicherheit
- Originalgrundrisse werden nie verändert.
- Nur exakt benachbarte doppelte Punkte können als bereinigte Kandidatenkopie vorgeschlagen werden.
- Kandidaten werden nicht automatisch angewendet oder in die Szene integriert.
- T-Kontakte, nicht benachbarte Punktduplikate, kollineare Kontakte/Überlappungen und Segmentkreuzungen benötigen eine separate geometrische Beurteilung.

## Freigabehinweis
V144 wurde statisch und mit Node-Tests geprüft. Browser-/WebGL-, visuelle und physische Mobilgerätetests sind offen. Vor einer öffentlichen Freigabe ist ein echter Browserlauf erforderlich.
