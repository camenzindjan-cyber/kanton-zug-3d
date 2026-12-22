# V9.22-C – Reparaturregister und Ursachennachweis · 22.12.2026
Branch: work/zug3d-v9. Basis V9.22-B ecdcf92eee060a4bb1d02fabc02a8f105a308312.
Unveränderte Runtime/Rückfallversion V9.21-C SHA256 139b117f0054a4f44fe21c9b1e772f0e9d08a37b557e89482d4f9e0c9c0a2c46.
## Ursachen
- Nachweisbarer früherer technischer Fehler: vereinfachte 20-m-Übersichts-Terraintriangulation relativ zur nativen 2-m-Oberfläche; V9.21-B 10 rein overview-bedingte positive Prüfpunkte, V9.21-C 0. Kein neuer Eingriff nötig.
- 43 Originalhüllen identisch zu Render-Dreiecksmengen (Float32-Konvertierung als Vergleich), keine offenen Kanten, überzähligen Kanten oder inkonsistente Kantenorientierung in der untersuchten Auswahl; keine allgemeine Aussage zu Selbstüberschneidungen.
- P1 FID 3176 komplett über Gelände, kleinster Abstand +0.130528 m; FID 994 komplett darunter, grösster Abstand -0.088934 m. Ob das an der Gebäudeerfassung, Geländeabtastung, einem unterschiedlichen Datenstand oder tatsächlicher Bauweise liegt, lässt sich mit diesem Datenpaket nicht beweisen. Extrahierte Gebäudedaten enthalten FID, Dreiecksanzahl und WKB, keine Nutzungsattribute. 2-m-Geländemodell kann kleinräumige Strukturen nicht vollständig abbilden; dies ist eine mögliche Erklärung, kein individueller Ursachenbeweis.
- P2 33 lokale stabile Freiräume: u.a. auskragende Gebäudeteile (3439), bogenartige Öffnungen (3414), kleine Geländesenke (2591). Die Lagebeziehung ist belegt; die bauliche Absicht nicht.
- P3 8 Randfälle: 3 keine zusätzlichen positiven Proben im versetzten 1-cm-Raster, 4 vereinzelte Treffer, 1 nahe Diagnosegrenze (1701). Kein flächenhafter Fehler allein aus Einzelpunkten ableitbar.
- Alle 1290 positiven Rasterproben stimmen mit der ursprünglichen Lagebeziehung überein. Diagnose-Schwelle 0.25 m, nicht Messgenauigkeit.
## Implementiert
Deterministisches JSON-Register (43 Kandidaten), Schlüssel aus FID, Original-WKB-Hash, Quellarchiv-Hash, Gelände-Quellhash und CRS. Revisionshash zusätzlich über gesamtes Register. Status: 2 Quellenklärungen, 33 erhalten bis Fehler belegt, 8 beobachten. Alle Geometrieänderungen im V9.22-C Vorschlags-Gate verboten. Review-/Erhaltungs-/Klärungsanfragen erlaubt, ohne Schreiboperation. Auch Mischanfragen mit einem unzulässigen Element werden vollständig abgelehnt. Vertrauenswürdiger erwarteter Revisionshash muss aus dem geschützten/vereinbarten Git-Stand kommen, nicht aus einer beliebigen Anfrage. Kein kryptografisch signierter Freigabedienst; kein Runtime-Hook, keine automatisierte Reparatur-Engine und kein globaler Schutz vor externen Dateiedits.
## Lokale Prüfungen
23 Unittest-Fälle bestanden (inkl. alle 43 Geometrieanfragen einzeln blockiert). 3459 WKB-Hashes, 122 unveränderte Runtime-Dateien und Reproduzierbarkeit des Registers bestätigt. Keine Geometrieänderung, keine neue Browser- oder Geräteprüfung und keine Veröffentlichung. Android zurückgestellt.
## Reproduktion
`python v922c-repair-register.py build runtime pilot-source.zip underside-audit.json reviewed-cases.json v921c-manifest.json old-lod-summary.json current-lod-summary.json out`
`python v922c-register-test.py out`
`python v922c-repair-register.py gate registry.json <vertrauenswürdiger Revisionshash> proposal.json`
V9.22-A/B Befunde und V9.21-B/C Zusammenfassungen sind Eingaben. Gate CLI exit 0 = nur Review erlaubt, 2 = abgelehnt. Keine Dateischreiboperation im Gate.
## Nächster Schritt
V9.23-A: Vollkantons-Dateninventar und Coverage-Gate planen/implementieren, Datenstand/CRS/Lizenz/Layer des freigegebenen Quellenbestands nachweisen; reale Coverage und Chunking ermitteln, noch keine neue Messquelle oder unbewiesene Reparatur anwenden.
