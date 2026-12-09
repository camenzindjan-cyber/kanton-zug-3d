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
- Performance- und LOD-Inventur erweitert.
- JSON-, CSV- und HTML-Berichte für Browserläufe.
- HTML-Export und Live-Mesh/Dach-Diagnose im NE-003-Panel.
- Automatische Reparaturen und produktive Szenenintegration bleiben deaktiviert.

## Noch offen
- Branch-Protection und verpflichtende Statuschecks müssen in GitHub Settings administrativ aktiviert werden.
- Browsermatrix und echter NE-003-Vollscan müssen erfolgreich durchlaufen.
- Vollständige Dach-Mesh-Inventur über die tatsächlichen Dach-Buffer bleibt offen.
- Physische Geräte- und GPU/RAM-Messungen bleiben offen.
- Echtes LOD-/Tile-Streaming-Instrumentarium bleibt offen.
