# NE-002 – Analysebericht V143

## Ausgangsbasis
- Projektbasis: V142 / NE-001 parallel zur V141-Bestandsengine.
- Eingangsbericht: `zug-neue-engine-audit.json`, Lauf `full-footprint-scan`, Quelle V141.
- Umfang: 21’573 Grundrisse; 21’559 gültig, 14 ungültig, 54 Einzelbefunde.
- NE-001 meldet `sourceMutated: false`; visuelle Prüfungen: 0.

## Befunde der 14 Zielgebäude
| Gebäude | Punkte | Fläche (signiert) | Befunde |
|---:|---:|---:|---|
| 374 | 20 | -1799.5 | 1 doppelter Punkt, 3 T-Kontakte |
| 824 | 17 | 204.5 | 1 doppelter Punkt, 2 T-Kontakte, 1 kollinearer Kontakt |
| 826 | 18 | 223.5 | 1 T-Kontakt |
| 2286 | 10 | 713.5 | 1 doppelter Punkt, 4 T-Kontakte |
| 2294 | 15 | 312 | 1 doppelter Punkt, 4 T-Kontakte |
| 5454 | 7 | 90 | 1 kollineare Überlappung |
| 12847 | 35 | -767.5 | 1 doppelter Punkt, 4 T-Kontakte |
| 14501 | 10 | -189.5 | 1 doppelter Punkt, 4 T-Kontakte |
| 14502 | 19 | 533.5 | 1 doppelter Punkt, 4 T-Kontakte |
| 17244 | 72 | -4283.5 | 2 T-Kontakte |
| 17524 | 89 | -930 | 11 T-Kontakte |
| 18549 | 9 | -25 | 1 doppelter Punkt, 2 T-Kontakte, 1 kollinearer Kontakt |
| 20843 | 6 | -29.5 | 1 T-Kontakt |
| 20856 | 6 | 12.5 | 1 echte Segmentkreuzung |

Gesamt: 42 T-Kontakte, 8 doppelte Punkte, 2 kollineare Kontakte, 1 kollineare Überlappung, 1 Segmentkreuzung. Die Flächenvorzeichen beschreiben nur die Ringorientierung und sind für sich kein Fehler.

## Umsetzung
- NE-002 ist ein eigenständiges Analysemodul und verwendet den vorhandenen read-only V141-Adapter und den NE-001-Validator.
- Die Detailanalyse wurde zusätzlich offline direkt aus den eingebetteten V141-Grundrissdaten ausgeführt. Alle 14 Baseline-Abgleiche stimmen exakt.
- JSON-Ergebnis mit Punkt-/Segmentkoordinaten: `new-engine/reports/NE002-Detailanalyse-14-Gebaeude.json`.
- Der kleine Test-Fixture enthält ausschliesslich die 14 unveränderten V141-Grundrisse: `new-engine/tests/fixtures/ne002-targets-v141.json`.
- Baseline-Abgleich: Punktzahl, signierte Fläche und Befundtypen je Zielgebäude gegen den hochgeladenen NE-001-Bericht.
- NE-001 bleibt bestehen; keine Ersetzung, keine automatische Reparatur, kein Convex-Hull-Fallback und keine Integration in die Hauptszene.

## Einschränkungen
Der Eingangsbericht enthält keine abgeschlossenen Sichtprüfungen. NE-002 kann Koordinaten und topologische Relationen dokumentieren, aber keine visuelle Plausibilität, Fassadenqualität oder Dachzuordnung freigeben. Vor jeder späteren Reparatur ist eine separate Freigabe erforderlich.

## Tests
`node new-engine/tests/node-tests.js` und `node new-engine/tests/ne002-tests.js`. Der NE-002-Test verwendet die 14 aus dem Originalprojekt extrahierten V141-Grundrisse und gleicht alle Befunde gegen die NE-001-Baseline ab. Ein interaktiver Browser-/Mobilgerätetest wurde nicht abgeschlossen.
