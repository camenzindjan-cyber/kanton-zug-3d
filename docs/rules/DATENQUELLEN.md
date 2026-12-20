# ZUG3D – Datenquellenregister

## Verbindliche Vorgaben

- Für jeden Geometriebestand ist genau eine ausdrücklich freigegebene Messquelle zu benennen.
- Keine weitere Messquelle ohne ausdrückliche Freigabe des Produktentscheiders integrieren.
- Datenstände und Lizenzbedingungen bei jeder Aktualisierung neu erfassen.
- Abgeleitete Dateien müssen auf ihre Quelldatei und reproduzierbare Verarbeitung zurückführbar sein.

## Aktuell verbindliche Freigabe – 2026-12-21

Der Produktentscheider hat am 2026-12-21 ausdrücklich genehmigt: „Ich genehmige als verbindliche Messquellen: swissBUILDINGS3D 3.0 Beta (Gebäude); swissALTI3D (Gelände); swissTLM3D (Strassen, Bahn, Wald, Wasser). Herkunft der vorhandenen Layer weiterhin prüfen.“

| Geometriebestand | Einzige freigegebene Messquelle | Nachweis in V7.4.0 |
|---|---|---|
| Gebäude | swissBUILDINGS3D 3.0 Beta | Produkt und `Building_solid` ausdrücklich bezeichnet; Originaldateien/Kachelversionen und Verarbeitung noch nicht belegt |
| Gelände | swissALTI3D | Freigabe erteilt; tatsächliche Herkunft des eingebetteten Meshes offen |
| Strassen, Bahn, Wald, Wasser | swissTLM3D | Freigabe erteilt; tatsächliche Herkunft und jeweiliger Quelllayer offen |

Die Freigabe gilt je genanntem Bereich, nicht als pauschale Freigabe weiterer Quellen oder unbekannter Geometrie. Brücken, Stege, Schwellen, Schienen, Dämme, Platten, Beton und Kantonsumriss bleiben ohne belegte Ableitung/Zuordnung offen; keine stillschweigende Zuordnung oder zusätzliche Quelle. Keine Änderung der Messgeometrie. Die Freigabeentscheidung ersetzt keine Herkunftsprüfung der vorhandenen 7.4.0-Payloads. Historische Einträge unten bilden den früheren Stand ab.

### Offizielle Produkt- und Nutzungsdokumentation (abgerufen 2026-12-21)

- Gebäude: [swissBUILDINGS3D 3.0 Beta](https://www.swisstopo.admin.ch/de/landschaftmodell-swissbuildings3d-3-0-beta) – amtliche Gebäudemodelle, Solidmodell verfügbar.
- Gelände: [swissALTI3D](https://www.swisstopo.admin.ch/de/hoehenmodell-swissalti3d) – digitales Geländemodell ohne Bebauung und Bewuchs.
- Landschaft: [swissTLM3D](https://www.swisstopo.admin.ch/de/landschaftsmodell-swisstlm3d) – topografischer Vektordatensatz, Produktseite nennt Version 2.4.
- [OGD-Nutzungsbedingungen](https://www.swisstopo.admin.ch/de/nutzungsbedingungen-kostenlose-geodaten-und-geodienste) und [Quellenangabe](https://www.swisstopo.admin.ch/de/quellenangabe-ogd-swisstopo): Weitergabe/Nutzung kostenloser swisstopo-Geodaten erlaubt, mit verpflichtender Quellenangabe (z. B. ©swisstopo). Die konkrete Edition und Lizenz der tatsächlichen Exportdateien bleiben zu dokumentieren. Diese Produktseiten belegen nicht, welche Dateien für V7.4.0 verarbeitet wurden.

## Historisch vom Nutzer genannte Quellen – Version 7.4.0

Die folgenden Produkte und Datenstände wurden in früheren Projektgesprächen genannt. Sie werden hier als Quelleninventar festgehalten. **Die Nennung ist nicht automatisch eine dokumentierte Freigabe zur gemeinsamen Verwendung als Messgeometrie.** Vor einer technischen Integration muss die bestehende Vorgabe „genau eine freigegebene Messquelle“ eindeutig aufgelöst und die konkrete Rolle jedes Layers dokumentiert werden.

| Datenbereich | Genannte Quelle | Genannter Datenstand | CRS | Status |
|---|---|---|---|---|
| Gebäude | swissBUILDINGS3D 3.0 Beta, swisstopo | Kacheln 2025 | EPSG:2056 (im 7.4.0-Manifest genannt) | Nutzerseitig genannt; Freigabestatus der Messquelle nicht separat protokolliert |
| Strassen, Bahn, Wald, Wasser | swissTLM3D, swisstopo | 2026-02 | im Quellenhinweis nicht separat angegeben | Nutzerseitig genannt; Freigabe zur Geometrieintegration nicht separat protokolliert |
| Gelände | swissALTI3D, swisstopo | 490 Kacheln 2026, 18 Kacheln 2022, 17 Kacheln 2021 | im Quellenhinweis nicht separat angegeben | Nutzerseitig genannt; Freigabe zur Geometrieintegration nicht separat protokolliert |

Zusätzliche historische Angabe: Das Gebäudeattribut `GELAENDEPUNKT` wurde als aus derselben Erfassung stammend beschrieben. Diese Aussage ist bei der Datenmanifest-Prüfung der Gebäudequelle zu berücksichtigen.

## Noch zu belegende Metadaten

- Exakte Produkt-/Layernamen und Download- bzw. Kachel-IDs.
- Exakte Datenstände und Abruf-/Verarbeitungsdatum je Layer.
- Lizenz- und Attributionsangaben je Produkt.
- Quell-CRS und gegebenenfalls dokumentierte Transformationen je Layer.
- Zuordnung, welche Layer tatsächlich in Version 7.4.0 eingebettet sind.
- Explizite Freigabeentscheidung, wie die Ein-Quellen-Regel auf die genannten Layer angewendet wird.


## Prüfung der eingebetteten Version 7.4.0 – 2026-12-21

Der Audit `docs/quality/V7.4.0-DATENMANIFEST-PRUEFUNG.md` hat das eingebettete JSON-Manifest und die sichtbare Quellenangabe geprüft.

- **Gebäude:** HTML/JSON nennen explizit swissBUILDINGS3D 3.0 Beta, Layer `Building_solid`, EPSG:2056.
- **Gelände, Wasser, Wald, Strassen, Bahn, Brücken, Stege, Schwellen, Schienen, Damm, Platten, Beton und Umriss:** Im eingebetteten Manifest existieren entsprechende Datenblöcke, aber keine eindeutige Quellen-/Layer-Angabe.
- Eine Zuordnung dieser Blöcke zu swissTLM3D oder swissALTI3D ist aus der HTML-Datei allein nicht belegt.
- Keine zusätzliche Quelle wird durch diesen Befund freigegeben. G-001 bleibt verbindlich.
- Der Unterschied zwischen 36 Kacheln in der Fusszeile und 26 Gebäudeblöcken im JSON ist offen; diese Werte werden nicht als dieselbe Einheit interpretiert.

## Historischer Quellenmanifest-Stand vor ausdrücklicher Freigabe – Einträge

| Datensatz-ID | Quelle | Datenstand | CRS | Layer | Freigabestatus |
|---|---|---|---|---|---|
| V74-BUILDINGS | swissBUILDINGS3D 3.0 Beta | 2025 (genannt) | EPSG:2056 (im 7.4.0-Manifest) | Gebäude | Quelle genannt; Freigabeentscheidung dokumentarisch offen |
| V74-TLM | swissTLM3D | 2026-02 (genannt) | offen | Strassen, Bahn, Wald, Wasser (genannt) | Quelle genannt; Freigabeentscheidung dokumentarisch offen |
| V74-ALTI | swissALTI3D | 490 Kacheln 2026; 18 aus 2022; 17 aus 2021 (genannt) | offen | Gelände | Quelle genannt; Freigabeentscheidung dokumentarisch offen |

**Wichtig:** Keine zusätzliche Quelle wird durch diesen Registereintrag neu freigegeben. Frühere Chat-Angaben werden als Herkunftshinweis übernommen, nicht als Ersatz für konkrete Layer-Metadaten oder die erforderliche Freigabeentscheidung.
