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
- Generische Dachmesh-Prüfung ergänzt: Orientierung, Dreiecksfläche, Randkanten und exakter Dach-Wand-Randkantenabgleich; zwei synthetische Dachtests bestanden.
- Mesh-Prüfung um explizite Diagnose von Dach-/Wandrandkanten erweitert; Grenzen realer V141-Dachbuffer dokumentiert.
- JSON-, CSV- und HTML-Berichte für Browserläufe.
- HTML-Export und Live-Mesh/Dach-Diagnose im NE-003-Panel.
- Automatische Reparaturen und produktive Szenenintegration bleiben deaktiviert.

## Verifizierter Zwischenstand (09.12.2026)
- Core-CI auf Commit `26dff1e616531ae704323f8841e85e81be8d456d` erfolgreich: Node-Geometrie-/Adaptertests 15, Berichtsexport 5, NE-002 10, V144 11, V145 23; Syntaxprüfung 19 Dateien.
- Zwei synthetische Dachmesh-Tests bestanden.
- Synthetischer Kapazitätstest 21'573 Datensätze in 1'187 ms; nicht mit echtem V141-Vollscan verwechseln.
- Automatischer Rollback-Branch für den Arbeitsbranch erfolgreich angelegt; zusätzlich manuelle Snapshots von `main` und `import/v145-extracted` erstellt.
- Browsermatrix im Actions-Lauf `48416890806` läuft; Browser-/Vollscan-Ergebnisse stehen noch aus.
- `main` und `import/v145-extracted` sind in GitHub noch nicht als geschützt markiert.

## Noch offen
- Branch-Protection und verpflichtende Statuschecks müssen nach Freischaltung von GitHub Pro in GitHub Settings administrativ aktiviert werden.
- Browsermatrix und echter NE-003-Vollscan müssen erfolgreich durchlaufen.
- Vollständige Dach-Mesh-Inventur über die tatsächlichen Dach-Buffer bleibt offen.
- Physische Geräte- und GPU/RAM-Messungen bleiben offen.
- Echtes LOD-/Tile-Streaming-Instrumentarium bleibt offen.

- V141-Adapter-LRU optimiert: Cache-Hits aktualisieren die MRU-Reihenfolge direkt in `Map`; Eviction entfernt den ältesten Map-Eintrag. Separate Array-Suche und -Verschiebung entfallen. Regressionstest für 512er Cache-Kapazität und echtes LRU-Verhalten ergänzt; CI-Nachprüfung ausstehend.\n\n## V145/V146 – Startdiagnostik und Browser-Stabilisierung (10.12.2026)
- Startbereitschaft wird im NE-003-Panel monoton erfasst; nach abgeschlossenem Hauptaufbau kann ein asynchroner Wald-Aufbau den Status nicht mehr auf einen früheren Schritt zurücksetzen.
- Browsermatrix wartet auf die tatsächliche Karten-API statt ausschliesslich auf den internen Status-String und protokolliert Canvas-Tag, Startzeit, Startschritte, Paint-Timing sowie Wald-Hintergrundstatus.
- Firefox-Testprofil fordert Mesa-Software-Rendering und WebGL explizit an; tatsächliche WebGL-Verfügbarkeit bleibt ein Laufzeitkriterium.
- Screenshot-Zeitlimit erhöht und Animationen für Fehlerbelege deaktiviert.
- Zusätzliche Konfigurationstests für Startbereitschaft, Firefox-WebGL und Browserdiagnostik ergänzt.
- Rückfallbranch backup/auto/pre-startup-mobile-20261210 vor Änderungen erstellt.
- CI-Nachprüfung dieser Änderungen: ausstehend. Keine Veröffentlichung und kein Merge nach main.

## V146 – itch.io-Releasevorbereitung (10.12.2026)
- Reproduzierbarer Paketbauer `imported-v145/zug126-work/scripts/package-itch.sh` ergänzt.
- ZIP-Prüfung stellt sicher, dass `index.html` direkt im Archivstamm liegt (itch.io HTML5-Einstiegspunkt).
- Startanleitung und Release-Manifest werden in das Paket aufgenommen.
- GitHub-Actions-Workflow `.github/workflows/v146-itch-package.yml` führt Core-/Geometrie-/Regression-/Syntaxprüfungen und die Chromium-/Firefox-/WebKit-/Mobile-Matrix aus; erst danach wird das ZIP-Artefakt erzeugt.
- itch.io-Upload ist bewusst nicht automatisiert; Zugangsdaten werden nicht gespeichert. Veröffentlichung bleibt manuell.
- Workflow-Ausführung für die neuen Commits wurde über die verfügbare GitHub-Actions-Abfrage noch nicht zurückgemeldet. V146 ist deshalb weiterhin NICHT freigegeben.


## V146+ – P4/P5/P6 Control Center und itch.io-Prüferzugriff (12.12.2026)
- NE-003-Prüfer wird im Kartenfenster nicht mehr als separates Overlay angehängt. Er liegt innerhalb des vorhandenen `hudPanel`; die itch.io-Seite zeigt ihn damit erst nach Öffnen des HUD-Menüs (☰). Die Prüferdetails bleiben zusätzlich einklappbar.
- Initialisierungsfehler im Prüfer behoben: API-Endpunkt- und Token-Eingabefelder werden erst nach ihrer Erstellung formatiert.
- Control-Center-Bereich ergänzt: NE-003-/V141-Status, Gebäudeanzahl, Datenbankmodus, lokale Browser-Messwerte und Aufgabenliste.
- Aufgaben werden in der bestehenden IndexedDB-Datenbank gespeichert; Schema auf Version 2 erweitert und Memory-Fallback beibehalten.
- Vorhandene serverseitige V146-Provider-/Agentenplattform unter Repository-Root `platform/` weiterverwendet (OpenAI-Adapter, Rollen/Capabilities, Coordinator, geschützte API, PostGIS-Adapter und separates Control Center). Keine zweite Provider-Implementierung im itch-Paket belassen.
- Aufgaben-Speichertest in `test:node` aufgenommen; vorhandene Provider-/API-/Agententests liegen im Root-Platform-Testpaket.
- Grenzen: Das Root-Platform-Backend ist implementiert, aber PostGIS wurde nicht gestartet, Migration/Live-Datenbankverbindung nicht ausgeführt und Runtime-Secrets/Deployment nicht eingerichtet. Deshalb wurde kein echter KI-Agentenaufruf durchgeführt. GitHub Secrets müssen durch den Repository-Inhaber eingerichtet und serverseitig an den geschützten Runtime-Dienst übergeben werden.
- Keine Änderung an `main`, keine Änderung an V141-Originaldaten, keine automatische Reparatur, kein itch.io-Upload und keine Veröffentlichung.
- GitHub Actions Lauf #12 für den neuen Core-/Control-Center-Workflow endete mit `failure`, bevor ein Jobschritt startete. Der Job enthält 0 Schritte; die Logdatei ist über GitHub nicht verfügbar (`BlobNotFound`). Damit sind keine Tests gelaufen und kein Test bestanden.
