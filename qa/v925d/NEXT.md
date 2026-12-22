# V9.25-C/D – Verifizierter Arbeitsstand 2026-12-22
- Branch work/zug3d-v9; main, Originaldaten und V9.21-C-Rückfallversion unverändert.
- V9.25-C: Run 51110861828 grün; 24’708/24’708 Objekte, 371 Renderchunks, 1’752’383 Dreiecke, 925’500 indizierte Vertices, 30 bereits in Originaldaten degenerierte Dreiecke dokumentiert, 0 blockierte Objekte. Max. Render-Rücktransformationsfehler 0.00005800782 m pro Komponente. Positionen plus Indizes 32’134’596 Bytes gegenüber nicht indizierten Positionsdaten 63’085’788 Bytes (ohne Normalen und Metadaten).
- V9.25-D: Run 51111069513 grün; 289 Detaildateien à 1 MB und eine Übersicht; 72’250’000 native Höhenwerte bitgenau, 290 statt 1445 Nutzdateien.
- Zusammen 661 Nutzdatendateien, 324’141’352 Bytes ohne Metadaten, Runtime und weitere Assets. Dies ist kein fertiger itch-ZIP-Nachweis.
- Kein Browser-/iPhone-Test, keine neuen FPS-Angaben, kein Release. Android später.
- Nächster Schritt V9.25-E: validierter Runtime-Datenadapter mit relativen URLs und Puffer-/Hash-/Grenzenkontrolle, gemeinsame lokale Koordinaten, begrenzter Cache, Terrain-Nachbarschaft und native LOD-Seams verifizieren; erst danach Integration in die getestete Kamera- und Kollisions-Runtime. Browser-Stresstests und vollständiges ZIP-Gate nach Integration.
- Optimierte Arbeitsregeln bestätigt und dokumentiert. Datenartefakte weiter zeitlich befristet, dauerhaftes unveränderliches Archiv noch offen.
