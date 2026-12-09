# Änderungsprotokoll – Kanton Zug 3D

## V145/V146 – Validierungs- und Diagnoseausbau (in Entwicklung, nicht veröffentlicht)
- Neuer Backup- und Arbeitsbranch für die nächste Prüfphase.
- Automatischer Zeitstempel-Backup-Workflow für jeden Push auf den V145/V146-Arbeitsbranch; erster Lauf erfolgreich.
- V141-Adapter mit begrenztem LRU-Cache und defensiven Kopien.
- Quellfingerprints umfassen Grundriss, Attribute und Provenienzflags.
- Vollscan prüft Datensätze zusätzlich mit einem uncached fresh read auf unerwartete Änderungen.
- Browsermatrix erweitert um Live-Fassadenmesh- und Kanteninzidenzprüfungen der V141-Szene.
- Grundriss-Topologieprüfung über alle 21'573 Gebäude.
- Dachscreening geladener Dachkacheln dokumentiert.
- Kameraansichten für bekannte Diagnoseziele werden automatisiert aufgenommen.
- Performance- und LOD-Inventur erweitert; 24 wiederholte Kamera-Wheel-Ereignisse mit Szenen-/LOD-Snapshots als Stresstest.
- JSON-, CSV- und HTML-Berichte für Browserläufe.
- HTML-Export und Live-Mesh/Dach-Diagnose im NE-003-Panel.
- Automatische Reparaturen und produktive Szenenintegration bleiben deaktiviert.

## Verifizierter Zwischenstand (09.12.2026)
- Core-CI auf Commit `220960365457c05eaf6782fc2ef1e184a3d62b27` erfolgreich: NE-001 9, Berichtsexport 5, NE-002 10, V144 11, V145 22; Syntaxprüfung 19 Dateien.
- Synthetischer Kapazitätstest 21'573 Datensätze in 1'533 ms; nicht mit echtem V141-Vollscan verwechseln.
- Automatischer Rollback-Branch für den Arbeitsbranch erfolgreich angelegt; zusätzlich manuelle Snapshots von `main` und `import/v145-extracted` erstellt.
- Browsermatrix im Actions-Lauf `48415840518` läuft; Browser-/Vollscan-Ergebnisse stehen noch aus.
- `main` und `import/v145-extracted` sind in GitHub noch nicht als geschützt markiert.

## Noch offen
- Branch-Protection und verpflichtende Statuschecks müssen nach Freischaltung von GitHub Pro in GitHub Settings administrativ aktiviert werden.
- Browsermatrix und echter NE-003-Vollscan müssen erfolgreich durchlaufen.
- Vollständige Dach-Mesh-Inventur über die tatsächlichen Dach-Buffer bleibt offen.
- Physische Geräte- und GPU/RAM-Messungen bleiben offen.
- Echtes LOD-/Tile-Streaming-Instrumentarium bleibt offen.
