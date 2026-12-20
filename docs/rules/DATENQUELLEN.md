# ZUG3D – Datenquellenregister

## Verbindliche Vorgaben

- Für jeden Geometriebestand ist genau eine ausdrücklich freigegebene Messquelle zu benennen.
- Keine weitere Messquelle ohne ausdrückliche Freigabe des Produktentscheiders integrieren.
- Datenstände und Lizenzbedingungen bei jeder Aktualisierung neu erfassen.
- Abgeleitete Dateien müssen auf ihre Quelldatei und reproduzierbare Verarbeitung zurückführbar sein.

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

## Quellenmanifest – Einträge

| Datensatz-ID | Quelle | Datenstand | CRS | Layer | Freigabestatus |
|---|---|---|---|---|---|
| V74-BUILDINGS | swissBUILDINGS3D 3.0 Beta | 2025 (genannt) | EPSG:2056 (im 7.4.0-Manifest) | Gebäude | Quelle genannt; Freigabeentscheidung dokumentarisch offen |
| V74-TLM | swissTLM3D | 2026-02 (genannt) | offen | Strassen, Bahn, Wald, Wasser (genannt) | Quelle genannt; Freigabeentscheidung dokumentarisch offen |
| V74-ALTI | swissALTI3D | 490 Kacheln 2026; 18 aus 2022; 17 aus 2021 (genannt) | offen | Gelände | Quelle genannt; Freigabeentscheidung dokumentarisch offen |

**Wichtig:** Keine zusätzliche Quelle wird durch diesen Registereintrag neu freigegeben. Frühere Chat-Angaben werden als Herkunftshinweis übernommen, nicht als Ersatz für konkrete Layer-Metadaten oder die erforderliche Freigabeentscheidung.
