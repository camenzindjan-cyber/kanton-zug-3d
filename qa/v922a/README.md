# V9.22-A – Unterseitenprüfung (2026-12-22)
Branch: work/zug3d-v9. Unveränderte Laufzeit und Rückfallversion: V9.21-C, SHA256 139b117f0054a4f44fe21c9b1e772f0e9d08a37b557e89482d4f9e0c9c0a2c46, Commit af9bec893aa958a772a9a5d092e53084aa928223.
## Ergebnis
- Implementiert und lokal numerisch geprüft: vollständiger 1m Prüfraster inkl. projizierter vertikaler Flächen, Linien und Randtoleranz; Original-WKB-Vergleich.
- 3459 Quelldatensätze per WKB-Hash verifiziert; 43 Originalmesh-Dreiecksmengen nach Float32-Konvertierung identisch. Alle 122 Laufzeitdateien per Manifest verifiziert.
- 964160 Spalten, 1290 >0.25 m, 42 Gebäude; keine Befundentfernung oder neue Kandidaten. 1154 Punkte bestätigen sämtliche neun Nachbarproben (±0.1m).
- 43 ausgewählte Originalhüllen sind zusammenhängend, ohne offene oder nichtmannigfaltige Kanten und ohne inkonsistente Kantenorientierung. Kein Nachweis für Fehlerfreiheit beliebiger Selbstüberschneidungen.
- 41 Hüllen schneiden natives Geländemodell; FID 3176 komplett darüber, FID 994 komplett darunter. Exakte affine Dreieckskontakt-Extrema der Originalflächen stimmen mit Renderdaten bis max. 0.000020 m überein (numerische Differenz, nicht Messgenauigkeit).
- 33 Gebäude mit stabilen lokalen Freiräumen, 8 nur Rand/schmaler Befund, ein ganz oberhalb. 994 separater Untergrundfall. Keine Interpretation als Fundamentfehler oder beabsichtigter Überhang ohne weiteren Beleg.
- Keine Änderung an Laufzeit oder Messgeometrie; kein neuer Browser-/Hardware-Test für reinen Offline-Audit, keine Veröffentlichung. Android-Gerätetest zurückgestellt.
## Reproduktion
Benötigt: unverändertes pilot-source.zip, entpackter V9.21-C Build, V9.21-C Manifest und Kontaktbericht (in diesem Prüfarchiv).
python3 v922a-source-check.py pilot-source.zip runtime source-check.json contact-audit.json
node v922a-underside-audit.mjs runtime contact-audit.json source-check.json out
## Nächster Schritt
V9.22-B: visuelle Nachweisansichten der beiden Vollkontakt-Sonderfälle und der lokalen Kandidaten erstellen, nachvollziehbar priorisieren; keine Korrektur ohne Beleg. Für die spätere Vollkantons-Skalierung stabile technische Basis erhalten.
