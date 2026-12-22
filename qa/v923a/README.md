# V9.23-A – Dateninventar und Coverage-Gate · 22.12.2026
Branch work/zug3d-v9; Ausgangscommit V9.22-C 4029f7eff57b002a4e2b933324a89d646bcd2259.
V9.21-C Runtime unverändert: SHA256 139b117f0054a4f44fe21c9b1e772f0e9d08a37b557e89482d4f9e0c9c0a2c46.
## Tatsächlicher Bestand
- Nutzerreferenz kanton-zug-diorama-7.4.0(1).html: deklariert swissBUILDINGS3D 3.0 Beta / swisstopo, Building_solid, EPSG:2056, 10-cm-Quantisierung. Lizenzhinweis im HTML: freie Nutzung mit Quellenangabe; keine unabhängig verifizierte Lizenz oder Datenstand für sämtliche Layer. UI nennt 36 Kacheln, tatsächlich 26 nichtleere eingebettete Blöcke. Nicht nachgewiesen, ob übrige Kacheln leer oder fehlend.
- Alle 26 Referenzblöcke dekodiert, 24'649 Gebäude, 1'748'569 Dreiecke; Indexgrenzen, Materialcodes, kumulative Gebäudebereiche, Streamlängen und Gesamtsummen geprüft. 11 zusätzliche Mesh-Layer strukturell geprüft, 15 Wasserflächen vorhanden (keine geometrische Wasserprüfung). Keine FIDs, keine Roh-WKB, keine Original-Dateihashes.
- Pilot: Originalextrakt 3'459 WKB verifiziert, 271'570 Render-Dreiecke; 122 unveränderte Laufzeitdateien. 100 native 2-m-Geländekacheln, 6'250'000 Rasterknoten, ca. 24.98 km² zwischen äusseren Samplezentren. Originalextrakt auf GitHub Actions 50699795345 / Artefakt 17395422963, noch nicht abgelaufen. Extraktionslog verweist auf vorgelagertes Rohdatenartefakt 17395626586; dieses wurde hier nicht erneut materialisiert. Original-Quellhash im Extrakt 5a4b3bf464d42bfb05da633315be3159b22c5b6c2f57a74a332b7d2851310b3c. Kein vollständiger originaler Vollkanton-Datensatz lokal oder durch die gesuchten Library-/GitHub-Treffer nachgewiesen.
## Wesentliche Geometriewarnung
- Ordinalweiser Vergleich Referenzblock 1131-23 mit Pilot (keine stabile FID-Übereinstimmung behauptet): alle 3'459 horizontalen Bounding Boxes innerhalb 0.1 m, alle Oberkanten innerhalb 0.1 m, 3'455 gleiche Dreieckszahlen. Bei 3'290 Unterkanten liegt die Referenz mehr als 0.1 m höher als exakte Original-WKB-Unterkante; keine entsprechend abgesenkte Unterkante. Maximal 14.4834 m, Beispiel Pilot-FID 479: Original 424.8166 m, Referenzordinal 479 439.3 m. Der Render-Bounding-Box-Vergleich zum Original bleibt innerhalb 0.000121 m. Keine Aussage darüber, welcher konkrete historische Verarbeitungsschritt die Referenzhöhe verändert hat. Die Referenz ist kein Ersatz für Original-WKB.
## Coverage
- Umriss aus Referenz, nicht amtlich unabhängig verifiziert: diagnostische Polygonfläche 236.903 km². Regelmässiger 100-m-Punktraster innerhalb dieses Umrisses: 23'691 Proben, davon 23'002 mit Treffer in Referenz-Terraintriangulation (97.0917%), 689 ohne Treffer, vorwiegend am Rand; Pilot-Rasterabdeckung 2'500 Proben (10.5525%). Keine exakte Flächen- oder amtliche Abdeckungszertifizierung. 1-m-Koordinatenquantisierung des Referenzgeländes ist nicht native Rasterauflösung.
- Pilotgebäudezahl vs. Referenzzahl ist keine amtliche Gebäudeabdeckung. Keine Zusammenführung der beiden Bestände.
- Referenz-Gebäudebuffer grob rechnerisch 31'373'532 Bytes für Float32-Positionen und Uint32-Indizes (ohne JS, GPU-Duplikate, Terrain, Materialien, Kollisionsindex etc.). Keine RAM- oder FPS-Messung. Native Vollkanton-Daten nur streamen, nicht alles gleichzeitig laden.
## Gate
15 lokale Unittest-Fälle bestanden; echte CLI verweigert Vollkanton-Release (Exit 2), erlaubt Inspektion. Version ist ein read-only Gate, kein Runtime-Import. Erwarteter Digest aus vertrauenswürdigem Git-Stand, kein signierter Freigabeservice. Keine Geometrieänderungen, neue Datenquelle, Browser-/iPhone-Test, Android-Test oder Veröffentlichung.
## Nächster Schritt V9.23-B (Originaldatenbeschaffung und Importvorbereitung)
1. Vom freigegebenen ursprünglichen Datenbestand vollständige Kachel-/Versionsliste und Originalarchive für die fehlenden Gebiete sichern; Quelle, Datum, Lizenz, CRS, Layer, Kachelgrenzen, Rohdatei-SHA256 belegen. Keine neue Messquelle ohne Zustimmung.
2. Originaldaten verlustfrei extrahieren (WKB inkl. FID und Kachel-ID). Leere Kacheln positiv belegen; Grenzduplikate prüfen; niemals Referenz-Ordinal als FID benutzen. Bestands-/Erwartungsmanifest prüfen.
3. Originales Gelände desselben freigegebenen Bestands in nativen Kacheln sichern; Rasterabdeckung, NoData, Nahtstellen, Höhenbezug validieren. Referenzgelände dient nur der Orientierung.
4. Chunking/LOD-Prototyp: 500-m-Terrainkacheln, begrenzte aktive Cache-Menge; Gebäudeblöcke nach Original-Kachel/FID, räumliche Unterteilung für Streaming; bisherige V9.22-C Kandidaten unverändert erhalten. Performance erst am realen Import messen.
5. Vollkanton-Gate erst nach vollständigem Originalnachweis und Browser-/Geräte-QA neu bewerten.
## Reproduktion
Python 3, NumPy, SciPy, Matplotlib:
python v923a-inventory.py reference.html runtime pilot-source.zip v921c-manifest.json out
python v923a-coverage-test.py out
python v923a-coverage-gate.py out/inventory.json <vertrauenswürdiger Digest> whole_canton_release
