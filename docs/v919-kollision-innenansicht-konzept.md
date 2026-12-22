# Kanton Zug 3D – Konzept V9.19+ 
## Sichere Aussenansicht, Gebäudeinspektion und spätere Innenräume
**Stand:** 22.12.2026 · **Status:** Konzept zur Freigabe, keine neue Laufzeitimplementierung  
**Basis:** V9.18 (Browser-CI grün, physischer iPhone-Test meldet weiterhin Gebäudedurchgänge)  
**Arbeitsbranch:** `work/zug3d-v9` · Rückfall: V9.18 / V9.16.2 für die zuvor bestätigte Bedienung

## 1. Ziel und Nicht-Ziele

Ein durchgängiges, intuitives 3D-Diorama aus realen Messdaten. Die Kamera soll in der Übersicht frei navigieren, in Gebäudenähe keine sichtbaren Fassaden durchdringen und auf Augenhöhe verlässlich ausserhalb von Gebäuden bleiben. Eine bewusst gewählte Gebäudeinspektion darf dagegen die gemessene Gebäudehülle von innen zeigen. Ein echter begehbarer Innenraum ist erst ein späteres, separiertes Produktmerkmal.

- Keine stillschweigende Änderung von Fassaden, Dachformen, Höhen oder Positionen.
- Keine automatisch erfundenen Türen, Fenster, Etagen, Räume oder Treppen.
- Kein globaler Schalter, der unbeabsichtigt sämtliche Gebäudekollisionen ausschaltet.
- Kein Ersetzen der bestätigten Touch-Gesten oder Reduzieren der iOS-Bildschärfe.
- Keine Freigabe aufgrund eines einzigen erfolgreichen Wandtests.

## 2. Geprüfter Ist-Zustand

| Bereich | Tatsächlicher V9.18-Stand |
|---|---|
| Messgeometrie | 3’459 Gebäude, 271’570 nicht indizierte Originaldreiecke, EPSG:2056 |
| Datenbezug | `render/render-index.json`, `render/positions.bin`, native Geländeoberfläche; keine weitere Messquelle |
| Identität | Source SHA-256 `8526e85f9cbf59442a72a0b09516422d469a2a677f26cd4d326832f031fbed29` |
| Positionsdaten | SHA-256 `28f00b75f52dd5d1483b0154273a245963f71f8f39c25b112db88419a5312d9b` |
| Ursprung | E 2’683’500 m, N 1’225’500 m, H 553.9292602539062 m (lokale Darstellung: x=E−E0, y=H−H0, z=−(N−N0)) |
| Datenstand | Erhebungsdatum und Ursprungsprodukt im vorliegenden Renderindex nicht spezifiziert; aus freigegebener Quellen-Metadokumentation ergänzen, nicht raten |
| Steuerung | `map-touch.mjs`: getrennte POV-Gesten; `near-camera.mjs`: Orbit, Near, Ground |
| Kollision | `building-collision.mjs`: 24m-FID-Index, 0.28m Körperabstand, 0.25–1.85m Körperhöhenband, max. 0.12m Teilschritte, 45° Geländelimit |
| Sicherer Einstieg | Wandkontakt und Innenraumparität nur beim Ground-Einstieg; Suche bis 12m; sonst Near |
| Geprüfter Fehler | Physisch weiterhin Durchgänge. Exaktes Gebäude/FID und Zoommodus noch offen. CI belegt eine gezielte Wandkollision, nicht lückenlosen Schutz aller Gebäude. |

**Konkrete Architekturlücken:** Nur Ground-Pan ruft die Kollisionsauflösung auf. Near-Pan, Near-Zoom, Neigung und Rotation berechnen die Kameraposition unmittelbar; damit ist eine Fassadendurchdringung prinzipiell möglich. Im Ground-Modus wird während der Bewegung Kontakt mit gemessenen Dreiecken geprüft, nicht die Innenraumbelegung. Bei Lücken, nicht geschlossenen Flächen oder fehlenden Fassaden kann ein Kontakt ausbleiben. Der aktuelle Nutzerfehler ist damit plausibel erklärbar, aber noch nicht individuell reproduziert.

## 3. Bedien- und Moduskonzept

| Zustand | Navigation | Kollision | Nutzeraktion |
|---|---|---|---|
| **Diorama** | Bestehendes Orbit, freie Übersicht | Terrain-/Szenengrenzen; räumliche Gebäudekollision sobald der Kamerakörper tatsächlich in Gebäudenähe gerät | Normaler Zoom |
| **Gebäudenahe Aussenansicht** | Bestehende Gesten; freie Blickrichtung | Kamerakugel gegen Fassaden und Dächer über vollständigen Bewegungsweg, auch bei Drehung/Neigung/Zoom | Automatisch durch Zoom; keine neuen Buttons |
| **POV Aussen** | Augenhöhe 1.70m; Ziehen, Drehen, Neigen, Pinch | Körperkapsel bzw. gleichwertiger geprüfter Swept-Test; Wandkontakt, Innenraumbelegung, Terrain, Konturgleiten | Automatisch am Boden |
| **Hülleninspektion** | Freie Inspektionskamera für ausgewähltes FID, keine Behauptung realer Räume | Nur diese Hülle wird für die Inspektion gezielt ausgespart, alle anderen Gebäude bleiben geschützt | FID auswählen → „Gebäudehülle innen ansehen“ |
| **Innenraum** (Zukunft) | Begehbare Geschosse und geprüfte Wege | Raum- und Tür-/Treppenkollision aus autorisierten Daten | FID mit explizit freigegebenem Innenraumpaket auswählen |

**Modusregeln:** Start immer im Diorama/Aussenmodus. Hülleninspektion niemals durch blosses Heranzoomen oder versehentlichen Kontakt aktivieren. Auswahl über vorhandenen einklappbaren Diagnose-/Menübereich oder Gebäudeauswahl; keine dauerhafte zusätzliche Bedienleiste. Ein gut sichtbarer kleiner Hinweis „Hülleninspektion – keine Raumdaten“ plus „Zurück nach aussen“ bleibt im Inspektionsmodus. Keine automatische Wiederherstellung eines Innenmodus nach Reload.

### Zustandswechsel

```mermaid
flowchart TD
    A[Diorama] <-->|Zoom| B[Gebäudenahe Aussenansicht]
    B <-->|Zoom / sicherer Einstieg| C[POV Aussen]
    B -->|FID auswählen + bewusst aktivieren| D[Hülleninspektion]
    C -->|FID auswählen + bewusst aktivieren| D
    D -->|Zurück / Abbruch / Zoom heraus| E[Sichere Aussenposition]
    E --> C
    D -.->|Nur mit freigegebenem Innenraumpaket| F[Innenraum – Zukunft]
    F -->|Verlassen| E
```

Beim Eintritt werden FID, letzte sichere Aussenposition, Kamerawinkel, Modus, Zoom und Datenrevision gespeichert. Beim Austritt wird diese Position neu validiert; falls inzwischen nicht mehr gültig, nur auf eine geprüfte benachbarte Aussenposition zurückkehren. Bei fehlendem Ziel kein Sprung ins Gebäude, stattdessen sichere Nahansicht. Unterbrechung, Profilwechsel, Geländeneuladen oder Kontextverlust dürfen den Schutz nicht deaktivieren.

## 4. Technisches Zielbild

**Trennschicht statt zweier unabhängiger Kameras:** Eingabe → Gesteninterpretation → gewünschte Pose → Navigations-/Kollisionsrichtlinie für den Modus → geprüfte Pose → Kamera/Rendering. Jede Positionsänderung, nicht nur Pan, muss durch dieselbe Prüfung. Rotation in place bleibt frei, soweit Nahclip/Umgebung keinen visuellen Durchbruch erzeugen.

### 4.1 Bewegung und Kollision
1. Gemeinsames Abfragen eines räumlichen Index pro FID; aktive Exakt-Support-Varianten und Datenrevision berücksichtigen.
2. Kollision gegen originale gerenderte Dreiecke, nicht gegen Gebäude-Bounding-Boxen. AABBs nur Breitphase.
3. Ground: Körperabstand zunächst 0.28m, bestehendes Gelände-Limit 45°, Augenhöhe 1.70m; Swept-Körper über vollständigen Weg oder nachgewiesen sichere Subdivision. Bewegung entlang echter Flächennormalen projizieren und verbleibenden Weg erneut prüfen. Mehrfachkontakte/Innenecken begrenzt iterieren; kein Tunneln und kein Pendeln. Bestehende Sensitivität erhalten.
4. Near/Orbit: gewünschte Kamerakugel von alter zu neuer Pose prüfen, bei Orbit-Änderung auch Bogen-Zwischenpositionen. Kugelradius aus Near-Clip-Volumen/FOV/Aspect samt Sicherheitsabstand begründen; keine unkontrollierte Distanzänderung. Kontakt stoppt oder begrenzt die Bewegung; freie Blickrichtung und letzte gültige Pose erhalten. Weit entfernte Kameras belasten keine unnötigen Detailprüfungen.
5. Kontinuierliche Belegungsprüfung zusätzlich zum Kontakt: geschlossene, validierte Messhüllen per geeigneter Punkt-in-Volumen-/Schnittpolygonprüfung auswerten. Dachüberstände, Innenhöfe, Durchgänge und separate Gebäudeteile dürfen nicht durch eine naive Bounding-Box oder konvexe Hülle versperrt werden. Belegte Bereiche nicht betretbar; Ausnahmen nur gezielt im Inspektionsmodus.
6. Bei Zoom-Einstieg, Scope-Wechsel, LOD-Wechsel oder Reparaturprofil-Umschaltung erneute Pose-Validierung. Keine plötzliche Bewegung durch Gebäude bei einem Wechsel; bei Fehler letzte sichere Pose, wenn auch diese ungültig: kontrollierte Rückkehr in sichere Übersicht mit Statusmeldung.

### 4.2 Geometrievertrauen und Umgang mit Lücken

Pro FID ein **nicht sichtbarer Navigationsdatensatz**, unabhängig von der Originalgeometrie:

- `VERIFIED_CLOSED`: validierte geschlossene Hülle, reproduzierbare Punkt-in-Volumen-Prüfung.
- `VERIFIED_SECTION`: überprüfbare geschlossene horizontale Schnitte auf relevanten Höhen, eindeutige Aussen-/Innenringe; nur für nachgewiesene Höhenspanne.
- `SURFACE_ONLY`: Originalflächen kollidierbar, Volumen unvollständig/mehrdeutig.
- `UNKNOWN`: zu wenig zuverlässige Geometrie oder widersprüchliche Topologie; kein lückenloser Schutz behaupten.

Klassifikation aus realen Koordinaten: Kanten, doppelte Flächen, Selbstüberschneidungen, Komponenten, Manifold-/Schliessungsprüfung, Schnittschleifen, Raster-/Toleranzprüfung. Toleranzen aus Messquelle und Float32-Auflösung ableiten und protokollieren. Kleine numerische Spalten dürfen nur durch gesonderte, messdatengetreue und nachweisbare Kollisionsrepräsentation behandelt werden. Kein Füllen fehlender Fassaden als Messgeometrie.

**Unsichere Bereiche:** Wenn keine belegbare Hülle existiert, kann eine ausdrücklich gekennzeichnete, konservative Navigationssperre für unklare Bereiche sinnvoll sein. Sie ist keine vermessene Wand und kann zugängliche Wege zu stark begrenzen. Vor Einführung solcher Näherungs-/Sperrregeln FID-Bericht, Auswirkungen und Nutzerfreigabe; bis dahin Fehlerstatus/Schutzgrenze dokumentieren. Keine Vollständigkeitsgarantie der ungeschlossenen Ausgangsdaten. Gebäudehüllen mit Schutzklasse nicht als vollständige Innenräume einstufen.

### 4.3 Hülleninspektion (erste Innenansichtsvariante, separat freizugeben)

- Raycast auf sichtbare FID, eindeutige Gebäudeauswahl und Vorschau. Falls Raycast bei zusammengefassten Geometrien nutzt: Dreieck-zu-FID-Zuordnung aus Originalranges erhalten; Auswahl der Kandidatenvarianten korrekt berücksichtigen.
- Eintrittspunkt als **virtueller Inspektionspunkt**, nur in zuverlässig belegter Hülle, nicht als real existierende Tür ausgeben. Wenn kein geeigneter Innenpunkt, kontrollierte Schnittansicht von aussen statt freier Innenkamera.
- Nur das gewählte FID erhält eine modusspezifische Durchdringungs-/Schnittberechtigung. Keine global deaktivierten Collider. Andere Gebäude und Terrain weiterhin aktiv.
- Hülle optional durch lokale Clipping-Ebene, halbtransparenten Darstellungsmodus oder gezieltes Ausblenden eines Gehäuseteils zeigen; keine Änderungen an Messvertices und kein Verlust der Originalmaterialien bei Rückkehr. Sichtbares, korrektes `DoubleSide`-Verhalten prüfen; keine erfundenen Innenwandflächen erzeugen.
- Virtuelle Kamera frei bewegen/umsehen; ohne verifizierte Böden keine vorgetäuschte begehbare Etage, Schwerkraft oder Treppe. Innenleere ist ausdrücklich als Hülleninspektion gekennzeichnet.
- Rückkehr stellt Aussenpose, Material-/Clippingzustand und Kollisionsrichtlinie wieder her; bei Gebäudewechsel muss zuerst die vorige Inspektion sauber beendet werden.

### 4.4 Echter Innenraummodus (Zukunft)

Optionales pro FID andockbares Datenpaket mit Herkunft, Datenstand, CRS, Einheiten, Höhenbezug, freigegebener Version, Qualitätsklasse und Hash. Schema: Gebäude-FID, Stockwerke/vertikale Bezugshöhen, Räume/Volumen, Trag-/Trennwände, Böden/Decken, reale Türen/Öffnungen, Verbindungselemente (Treppen etc.), Zugangspunkte, Kollision/Navgraph. Nur für autorisierte Daten und mit expliziter Freigabe einer zusätzlichen Messquelle. Wenn stattdessen illustrative Innenräume gewünscht werden, separater Datenlayer und sichtbare Kennzeichnung „fiktiv/illustrativ“, keine Vermischung mit amtlicher Messgeometrie. Zugang und Rechte an privaten Innenraumdaten vor Nutzung prüfen. Ohne Paket kein echter Innenraummodus.

## 5. Mobile Performance und Diagnose

- Bestehende räumliche Batches, Terrain-Chunks, LOD und 2x-iOS-Pixelprofil erhalten. Keine Reduktion der Bildschärfe als erster Performance-Fix.
- FID-nahe Kollisionsdaten lazy/vorgewärmt laden, räumlichen Index und geprüfte Schnittdaten wiederverwenden; Datenaufbau nicht synchron bei jedem Touch. Keine zusätzliche unkomprimierte Geometriekopie des ganzen Bestands nur für Kollision.
- Collision caching nach FID, Datenrevision, LOD/aktivem Profil und relevanter Höhenspanne; Invalidierung bei Wechseln. Kollisionsabfrage unabhängig vom Sicht-Frustum (auch ausserhalb des Bildes relevante Wände).
- Eingaben pro Renderframe bündeln; keine Neuberechnung bei weiterhin gleicher Pose, bounded iterations und klare Obergrenzen. Bei ausstehender Kollision keine ungeschützte Kameraposition übernehmen.
- Diagnose (standardmässig verborgen): Kamera-Modus, letzte sichere Pose, FID/Teildreieck, Kontaktpunkt und Normalen, Schutzklasse, Blockgrund, räumliche Kandidaten, Abfragezeit, Geländestatus, Revisionshash. „Fehler melden“-Funktion für reproduzierbare FID + Pose + Gestentyp + Zoom, keine persönlichen Standortdaten notwendig.
- Messziele (noch keine Ergebnisse): stabile vorhandene iOS-Schärfe, keine zusätzlichen Terrain-Neubauten pro festgehaltener Geste; Kollisionsabfrage p95 möglichst unter 4ms auf Ziel-iPhone bei typischer Bewegung, Gesamtframe-/Inputlatenz gegenüber V9.18 messen. 60 FPS als Ziel, kein versprochener Wert; p50/p95/p99 und Speicherprofil dokumentieren. Android-Hardware bleibt vorerst zurückgestellt.

## 6. QA- und Freigabekriterien

| Prüfpaket | Abnahme |
|---|---|
| Reproduktion | Physische Fehlerstelle/Zoommodus möglichst mit FID oder Screenshot erfassen; zusätzlich automatisierte Fälle für Near-/Ground-Umgehung und offene Hüllen. Vor Fix rot, nach Fix grün. |
| Daten-Audit | Alle 3’459 FIDs mit Qualitätsklasse, Umfang/Anteil unsicherer Fälle, relevante Kanten-/Schnittbefunde und Kandidatenliste. Originalhashes bytegleich. |
| Kontakt-/Volumentests | Wandkontakt bei langsamem/schnellem Drag aus beiden Richtungen, diagonal, Ecken, Mehrfachkontakt, Rückzug. Geschlossene Innenvolumen nicht betretbar; unsichere Klassifikation nachvollziehbar. |
| Freie Bereiche | Enge Gassen, korrekte Durchgänge, Innenhöfe, Überhänge, unterschiedliche Höhen und Geländesteigungen ohne falsche Sperren im geprüften Datensatz. |
| Kamerapfade | Near-Pan/Zoom/Rotation/Neigung, Dome/Orbit-Bogen, Ground-Einstieg/-Ausstieg, Perspektivwechsel und Pause/Resume; jede Pose kontrolliert. Keine Regression der 280 Gesten-/33 Geländetests. |
| Profilwechsel | Originale und 5 geprüfte Exakt-Support-Varianten, Reset, Reload, Streaming-Update; keine veralteten Kollisionsdaten. |
| Inspektionsmodus | Bewusste FID-Aktivierung, andere Gebäude bleiben geschützt, gesperrtes FID nicht zufällig freigeben, Rückkehr exakt oder begründet sicher, kein vergessener Clipping-/Materialzustand, kein automatischer Innenraum nach Reload. |
| Browser & Gerät | Chromium Desktop, Pixel 7 Browserprofil, WebKit iPhone XR/13; physisches iPhone (Nutzer) zwingend für Freigabe, Android-Hardware später separat. Keine FPS-/RAM-Aussage ohne Messung. |
| Paket | Deterministischer HTML5-itch-ZIP, Root-`index.html`, CRC/Datei-Hashes, Versionslabel, Changelog, CI-Artefakte, Rückfallversion und keine stillen Datenänderungen. |

**Release-Gate:** Browser grün allein reicht nicht. Keine bekannten reproduzierbaren Wanddurchgänge in den als verifiziert klassifizierten Fällen; unklare Bereiche mit belegten Grenzen und akzeptierter Behandlung. Kein neues Benutzermodus-Release ohne physischen iPhone-Test und Produktfreigabe. Bleibt ein kritischer Fall offen, Testbuild statt Produktionsrelease.

## 7. Reihenfolge und Freigabeentscheidungen

| Etappe | Inhalt | Ergebnis |
|---|---|---|
| **V9.19-A · empfohlen, zuerst** | Fehlerdiagnose in Near/Ground, FID-Audit, Negativtests | Reproduzierbare Fälle + Schutzklassen |
| **V9.19-B** | Gemeinsame Kollisionsrichtlinie, vollständige Kamerapfade, Innenbelegung, Kollisionsgleiten | Verifizierter Aussenmodus, Rückfall V9.18 |
| **V9.19-C** | Mobile QA, Profil-/Streamingtests, Performance-Budget und iPhone-Test | Freigabe oder dokumentierter Blocker |
| **V9.20 · nach Freigabe** | Optionale Gebäudehülleninspektion eines ausgewählten FID inkl. sicherer Rückkehr | Innenbesichtigung der vorhandenen Hülle, keine erfundenen Räume |
| **V9.21+ · separater Auftrag** | Echte Innenräume, Datenbeschaffung/Freigabe, Layer-/Navgraph-Adapter, Pilotgebäude | Verifizierte Innenraumfunktion, sofern Daten vorliegen |

Die Versionsnummern sind Planwerte. Bei ausstehendem FID-Feedback kann V9.19-A die systemischen Fehlerpfade bereits analysieren, ohne einen konkreten Nutzer-Durchgang zu erfinden.

### Empfehlung zur Produktentscheidung

1. Standard bleibt kollisionsgeschützter Aussenmodus.
2. Innenbesichtigung als **bewusste Auswahl** des Gebäudes – zuerst Hülle/Clipping, nicht durch alle Gebäude laufen.
3. Echte Räume als eigene, optionale spätere Ausbaustufe; Datengrundlage vor Beginn freigeben.
4. Unsichere Navigationssperren erst nach Audit und Freigabe der sichtbaren Auswirkungen.

**Nächster konkret ausführbarer Schritt:** V9.19-A – FID-/Topologie- und Kamerapfad-Audit, reproduzierbare Negativtests und gezielt danach V9.19-B. Dieses Konzept ist keine Behauptung, dass der physische Kollisionsfehler bereits behoben sei.
