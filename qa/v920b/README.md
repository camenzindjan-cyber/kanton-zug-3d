# V9.20-B – Exakter Flächennachweis | 22.12.2026
Arbeitsbranch work/zug3d-v9; Test- und Rückfallversion V9.19-C. Keine Änderungen an 121 Laufzeitdateien, Messgeometrie, Kamera oder Kollisionslogik.
## Prüfungen
- Lokale Grundlage: verifiziertes Pilotquellarchiv (Building_solid, EPSG:2056), SHA256 wie im Renderindex; Original-WKB-Hashes aller fünf FIDs verifiziert; Kandidatenhashes ebenfalls geprüft.
- Exakte rationale Halbebenen-Subtraktion: Überdeckung der entfernten Nichtnullfläche durch Vereinigung der beibehaltenen koplanaren Dreiecke, ohne Raster, Epsilon oder Verschweissen. Originale binary64- und gerenderte float32-Flächen separat.
- FID 129, 1871, 2741, 3124: je 100 % der entfernten einzigartigen Fläche unbedeckt in beiden Datendarstellungen (auch ohne Orientierungsanforderung). Die Hypothesen bleiben gesperrt.
- FID 3313: zwei strikt transversale Innen-/Innenschnitte (Quellflächen 33/47 und 47/68; jeweils ca. 3 mm Länge). Positive baryzentrische Koordinaten und exakte Schnittlängenquadrate im JSON; Original und Render beide betroffen. Reine Unterteilung oder Umorientierung beseitigt die geometrischen Kreuzungen nicht. Keine Entscheidung über die beabsichtigte reale Fläche ohne Messnachweis.
- 9 analytische Fixtures erfolgreich; Vollarchiv und daraus extrahierte 5 WKB-Datensätze liefern byte-identische Berichte. CI prüft die fünf WKB-Hashes gegen freigegebenen Renderindex; nicht das gesamte Quellarchiv. Vorhandener Profiltest: 5 exakte Varianten, 6 gesperrte FIDs (einschliesslich 1727), 10 Profilzyklen, unveränderte Originalpuffer; keine gesperrte Geometrie geladen.
- Keine neue Browser-/Geräteprüfung, da kein Runtime-Change. iPhone-Praxistest V9.19-C noch offen; Android zurückgestellt.
## Entscheidung
Keine automatische Reparatur der fünf verbleibenden FIDs. Nachweis dokumentiert; gesperrte Geometrien bleiben Original. Für eine fachliche Korrektur wäre eine geprüfte Korrektur der verbindlichen Messquelle erforderlich, nicht das Schätzen kleiner Flächen.
## Nächster Schritt V9.20-C
Separaten freigegebenen exakten Profilstand mit fünf bereits nachgewiesenen Varianten (1135, 1179, 1519, 1830, 3135) gegenüber Original testen, insbesondere Kollision und visuelle Gleichheit. Optionaler Modus bleibt rückrollbar; keine Freigabe von Innenräumen.
