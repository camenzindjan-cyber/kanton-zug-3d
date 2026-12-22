# V9.19-A – Kollisionsdiagnose | 22.12.2026
Branch: work/zug3d-v9. Rückfall: unveränderte V9.18. Status: Audit implementiert und lokal mit Node v24.24.0 ausgeführt; Release gesperrt. Keine neue Laufzeitversion.

## Daten und Befunde
3'459 FIDs / 271'570 Dreiecke, EPSG:2056, unveränderte Original-Positionen. Die Quell-, Positions- und Index-Hashes stehen im JSON. Erhebungsdatum der Daten nicht im Index dokumentiert. Keine neue Datenquelle. 3'449 geschlossene Topologie-Kandidaten, 7 nur auf drei Schnitthöhen plausible Kandidaten, 3 nur Oberflächenkandidaten. Keine Klasse ist bereits als Kollisionsvolumen zertifiziert. 10 auffällige FIDs: 129, 1135, 1179, 1519, 1830, 1871, 2741, 3124, 3135, 3313. Die 5 bestehenden Exakt-Support-Alternativen (1135, 1179, 1519, 1830, 3135) werden mit demselben Scanner als geschlossene Kandidaten bewertet. Sie sind nicht neu aktiviert. Keine Originaldaten geändert. Bei Diagnosen sind Mehrfachbefunde möglich; keine Addition zu Gebäudeanzahl.

## Reproduktion
5 erwartete Negativbefunde: Near-Pan, Near-Zoom, Near-Rotation, Near-Neigung jeweils ohne Kollisionsabfrage und mit synthetischem Flächendurchgang; Ground-Ort nach Eintritt durch synthetische Öffnung kollisionsfrei nach Kontaktprüfung, aber von der separaten Paritätsprüfung als innen bewertet. Positive Kontrolle blockiert eine gemessene simulierte Wand. Öffnungen sind nicht automatisch Fehler; keine willkürliche Schliessung. Der vom Nutzer berichtete konkrete Durchgang hat noch keine FID/Positionsaufnahme. 
Bestehende Regressionen lokal erfolgreich: 280 Gestenprüfungen, 33 Geländetests, 20 synthetische/Integrationstests, 40 FID-Wandtests auf kontrollierter Höhenebene, FID 1164 in vier nativen Gelände-Fenstern. Fünf analytische Scanner-Prüfassertionen erfolgreich. V9.18 ZIP CRC und Root-index.html geprüft. V9.19-A ändert keine Laufzeitdatei, kein neuer physischer oder Browser-Test.

## Korrekturen und Grenzen
Scanner erfordert bei geschlossenen Kandidaten zusätzlich drei plausible Schnitte, zählt nur tatsächlich betroffene Gebäude, verwendet einen festen Volumenbezugspunkt. Keine unsicheren automatischen Änderungen an Messgeometrie oder Kamera. Die vier fehlenden Near-Pfadprüfungen sowie Ground-Belegungsproblem sind bestätigt, aber noch NICHT behoben. Die gemeinsame Kollisionsrichtlinie gehört zu B. Numerischer Schnittscreen überspringt gemeinsame Vertices und prüft keine FID-übergreifenden Schnittpunkte; keine exakte mathematische Volumengarantie. Die relative Schnittebene ist keine tatsächliche Körperhöhe. Die beiden vollständigen CSV/JSON-Prüfberichte werden im Audit erzeugt, die Schnittdaten zusätzlich als CI-Artefakt. Die CI prüft Reproduzierbarkeit bekannter Fehler, nicht Fehlerfreiheit; kein ZIP-Release.

## Reproduktion
Mit unverändertem entpacktem V9.18:
- `node tools/v919a-audit.mjs mobile-extracted audit-results`
- `node tools/test-v919a-path-audit.mjs mobile-extracted audit-results`
- `node tools/test-v917-collision.mjs mobile-extracted`
- `node tools/test-v918-terrain-move.mjs mobile-extracted`
- `node tools/test-v9162-gesture.mjs mobile-extracted`

## Weiter
B: einheitliche geprüfte Kamerapose für sämtliche Bewegungen; kontinuierliche Oberflächenkollision, zuverlässige Volumenklassifikation an tatsächlich relevanten Höhen, sichere Übergänge, Kontaktgleiten; vorhandene Negativfälle in positive Tests überführen. C: Browser/physischer iPhone-Test und Leistungsprofil. Android-Hardware später. Innenansicht erst separat nach Freigabe.
