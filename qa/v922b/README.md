# V9.22-B – visueller Prüfatlas · 2026-12-22
Branch work/zug3d-v9. Basis V9.22-A Commit 6d88bfa73a5897cab4978213e1e0336f7d83b1ac; unveränderter V9.21-C Runtime SHA256 139b117f0054a4f44fe21c9b1e772f0e9d08a37b557e89482d4f9e0c9c0a2c46.
- 43 Originalhüllen (42 auffällige Unterseiten + FID 994) mit je vier Ansichten: 3D-Diagnose, Draufsicht, zwei ausgewählte exakte Schnittlinien. 172 Ansichten erzeugt und als Kontaktbögen visuell gesichtet; Sonderfälle/Beispiele einzeln betrachtet. Keine Browser-Screenshots.
- Alle 3459 Original-WKB-Hashes und 43 Dreiecksmengen erneut verifiziert. 122 Runtime-Dateihashes geprüft. Native 2-m-Terraintriangulation ohne Extrapolation im untersuchten Bereich. Vier synthetische Schnitttests und 42 doppelte Freiraum-Nachweise bestanden; auf 6 Dezimalstellen identische Werte zu V9.22-A. FID 994 Schnitt am Render-Maximum. Terrainprofil-Zwischenwerte für alle 86 Schnitte geprüft.
- P1 = 2 Vollkontakt-Sonderfälle; P2 = 33 lokale stabile Freiräume; P3 = 8 Randfälle aus ursprünglichem Screening. Feinprüfung bei P3: 961 Proben je Fall (7688), 1 cm Abstand und 0.0037 m Versatz; 3 ohne zusätzlichen positiven Treffer, 4 vereinzelt, 1701 mit 819/961 Treffern und maximal 0.301 m. Kein Nachweis einer exakten Freiraumfläche. Die Auflösung ist keine Vermessungsgenauigkeit.
- FID 3176 global mindestens 0.130528 m oberhalb, stabile Probe 1.18 m. FID 994 global maximal -0.088934 m unterhalb. Beispiele FID 3439 (Ausleger), 3414 (bogenartige Öffnung), 2591 (Geländesenke). Visuelle Beobachtungen sind keine Aussage über reale Bauabsicht.
- Keine freigegebene geometrische Reparatur ohne zusätzlichen Nachweis. Keine neuen Messquellen, keine Runtime-Änderung, kein neuer Browser/iPhone-Test; Android-Gerätetest vertagt. Keine Veröffentlichung.
## Reproduktion
Python 3, NumPy, Matplotlib, Pillow; Originalarchiv pilot-source.zip, entpackter V9.21-C Build, V9.22-A Belege und Manifest.
1. python v922a-source-check.py pilot-source.zip runtime source-check.json contact-audit.json
2. python v922b-visual-audit.py runtime underside-audit.json source-check.json contact-audit.json out
3. python v922b-report.py out
HTML-Bericht: index.html am ZIP-Wurzelverzeichnis. Alle PNGs in images/.
## Nächster Schritt
V9.22-C: nicht-destruktiven Reparaturstatus mit dauerhafter FID/Quellhash-Zuordnung und expliziter Freigabesperre implementieren; V9.21-C Runtime stabil halten. Sonderfälle als Datenprüfbedarf dokumentieren, auskragende Hüllen und Öffnungen erhalten. Erst anschließend Vollkantons-Ausbau mit Daten- und Leistungsprüfungen planen.
