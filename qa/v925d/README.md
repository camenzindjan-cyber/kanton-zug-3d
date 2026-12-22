# V9.25-D – Terrain-Laufzeitpakete
2026-12-22, work/zug3d-v9. Eingabe V9.25-B Run 51105860000.
- Vier Detailblöcke je Kachel in genau eine 1-MB-Datei zusammenfassen; Blockoffsets, SHA256 und native 2-m-Rasterlage bleiben erhalten.
- Gemeinsame Übersichtsdatei statt separater Übersichtsdatei je Kachel; normaler HTTP-Abruf ohne Range-Zwang. Alle Werte exakt unverändert.
- Ziel 290 Nutzdatendateien statt 1445; keine Laufzeitintegration oder Mesh-Kantenprüfung. 
- Native 500x500-Kachel aus vier Originalblöcken wiederaufbauen, SHA256 gegen Originalproben prüfen; Übersicht exakt aus Originalwerten prüfen; Ausgabehashes prüfen.
- Lokale synthetische Regression: terrain-pack-tests.log. Vollständige reale Prüfung in GitHub Actions noch ausstehend.
- V9.21-C unveränderte Rückfall-Runtime. Kein Release.
