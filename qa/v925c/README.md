# V9.25-C – Indizierte Renderableitung
Arbeitsbranch work/zug3d-v9, 2026-12-22. V9.25-A, Run 51105397461, ist unveränderte Eingabe. V9.21-C bleibt Rückfall-Runtime.
- Pro Objekt Identität (Kachel, FID), WKB-Hash und Archiv-Hash; lokale Float32-Koordinaten (E,H,-N), Uint32-Indizes, Ursprung pro 1-km-Zelle. Originale WKB bleiben separat und unverändert.
- Nur identische Punkte innerhalb eines Objekts zusammengeführt; trianguläre Quellflächen bleiben in Reihenfolge auch bei degenerierten Originalflächen; keine erfundenen Punkte. Für andere planare, gültige Polygone: GEOS constrained Delaunay, Prüfung auf Originalvertices, Flächenabdeckung, Randkanten, Winding.
- Rücktransformation je Originalvertex: maximal zulässig 0,0005 m pro Komponente (Renderpräzision, keine Aussage zur Messgenauigkeit). Keine neue degenerierte Fläche, keine neue Fläche auf degenerierter Quelle, keine umgekehrte Orientierung.
- Nicht sicher ableitbare Objekte im Blockierregister; kein stilles Weglassen und keine Releasefreigabe.
- Lokale Regression: render-tests.log. Reale Pilotquelle (3459 Objekte): render-pilot.json. Vollkanton-Ausführung über GitHub Actions, Ergebnis erst nach Run. Keine Browserprüfung, keine Fassadenreparatur.
