# CesiumJS-Preview für Kanton Zug

Diese Vorschau ist als isolierter Einstiegspunkt angelegt und verändert weder die bestehende V141 Data Bridge noch die bisherige V145/V146-Hauptkarte.

## Start

1. `cesium-zug/index.html` über einen lokalen HTTP-Server oder einen statischen Webhost öffnen.
2. Einen Cesium-Ion-Token mit Zugriff auf das Google-Photorealistic-3D-Tiles-Asset eingeben.
3. **3D-Welt laden** wählen. Die Vorschau startet über dem Zentrum von Zug.

## Technische Eckdaten

- CesiumJS CDN: 1.148.1
- Google Photorealistic 3D Tiles über Cesium ion Asset ID 2275207
- `requestRenderMode: true`, `maximumRenderTimeChange: Infinity`
- `resolutionScale: 0.85`, Antialiasing deaktiviert
- Automatischer Kamera-Kreisflug; Pause bei Touch-/Maus-/Tastatureingabe und Fortsetzung nach 5 Sekunden
- Golden-Hour-Zeitstempel sowie Atmosphäre und leichter Dunst
- Responsive Vollbildansicht

## Token-Sicherheit

Der Token wird zur Laufzeit in das Passwortfeld eingegeben und nur im Arbeitsspeicher der Seite verwendet. Er ist nicht in dieser Datei, im Repository oder in GitHub Actions hinterlegt. Ein Token in einer Browseranwendung ist für den Browser sichtbar und daher kein echtes Server-Secret. Vor einer öffentlichen Veröffentlichung muss ein eigener, eingeschränkter Cesium-Ion-Token mit passenden Domain-/URL-Beschränkungen verwendet werden.

## Status / Grenzen

- Datei und Branch wurden in GitHub angelegt.
- Noch nicht als Teil der bestehenden Hauptkarte eingebunden.
- Noch kein Browserlauf und kein realer Smartphone-Test ausgeführt.
- Der tatsächliche Zugriff auf Google Photorealistic 3D Tiles hängt von Token-Berechtigung, Cesium-Ion-Konfiguration und Netzverbindung ab.
- Keine Änderung an `main`, keine Veröffentlichung und kein Merge.
