# NE-001 – Umsetzungs-Roadmap und Freigabe-Gates

| Gate | Umfang | Eintrittsbedingung | Austrittsbedingung |
|---|---|---|---|
| G0 | V141 einfrieren | V141-Projekt vorhanden | Originalindex und Quelldaten gehasht; Baseline unveraendert archiviert |
| G1 | Datenadapter | eingebettete Datenstruktur dokumentiert | 21.573 IDs lesbar; defensive Kopien; Metadaten reproduzierbar |
| G2 | Grundrissvalidierung | Koordinaten-/Einheitenbezug bekannt | Ringpruefung fuer Bestand; bekannte Testfaelle klassifiziert |
| G3 | Fassadengenerator | Hoehenbezug und Terraininterpolation bestaetigt | Wandkandidaten fuer Testgebiet; keine unerklaerten Mesh-Fehler |
| G4 | Dachgenerator | Dachkachelformat und Gebaeudezuordnung bestaetigt | Dach/Wand-Anschluss und Herkunft nachvollziehbar |
| G5 | Testgebiet Zug | repräsentative Gebaeudeauswahl | Vergleich alt/neu, visuelle Freigabe und Performanceprotokoll |
| G6 | Gesamtkanton | G5 freigegeben | gesamter Bestand verarbeitet, Quarantaene und Rollback je Gebaeude |
| G7 | Produktivumschaltung | G6 freigegeben | neue Engine als Standard, V141 weiterhin als Rollback |

## Harte Schutzregeln
1. Originaldaten sind read-only.
2. Kein automatisches Reparieren, kein stiller Fallback auf konvexe Huellen.
3. Neue Meshes bleiben Kandidaten, bis Geometrie- und Sichtpruefung bestanden sind.
4. Fehlende Daten sind `nicht_bewertbar`, nicht `bestanden`.
5. Jede Verarbeitung ist ueber Gebaeude-ID, Quellversion und Engine-Version nachvollziehbar.
6. Kein Gate wird allein durch erfolgreichen JavaScript-Lauf als visuell bestanden gewertet.
