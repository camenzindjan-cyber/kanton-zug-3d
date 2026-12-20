# ZUG3D – Letzter Stand

**Stand:** 2026-12-21  
**Branch:** work/zug3d (Architekturaufbau und Bestandsaufnahme)  
**Basis:** main, Ausgangscommit 6ddbf0286a60c3338820a68bc7c5304696db278e

## Implementiert
- Governance- und Diagnosegrundlage im Arbeitsbranch vorhanden.
- Statischer Audit der lokalen Referenzdatei Version 7.4.0 dokumentiert.
- Keine Änderung an der HTML-Referenzdatei; noch keine Integration in GitHub.

## Statische Tests
- SHA-256 und Dateigrösse geprüft.
- Eingebetteten JSON-Datenblock erfolgreich geparst.
- 26 Gebäudeblöcke ergeben exakt 24'649 Gebäude und 1'748'569 Gebäudedreiecke.
- Inline-JavaScript mit Node.js node --check erfolgreich.
- Keine Mesh-Topologie- oder Geometrievalidierung durchgeführt.

## Browser-Tests
- Noch nicht ausgeführt.

## Veröffentlicht
- Nein.

## Offene Punkte
1. Herkunft, Datenstand, Lizenz und Layer-Zuordnung der zusätzlichen Geometrie-Layer klären; Datenquellenregister bleibt offen.
2. Integrationsweg für die 19,78-MB-HTML-Referenzdatei prüfen; keine ungeprüfte Übertragung über Contents API.
3. Footer-Angabe 36 Kacheln gegenüber 26 Gebäudeblöcken klären.
4. MB-Anzeige fachlich korrekt definieren.
5. Erst danach unveränderte Referenzdatei samt Manifest kontrolliert integrieren.
6. Später Mesh-/Geometrie-, Browser- und Performance-Prüfungen ergänzen.

## Statuskennzeichnung
- Geplant: Datenherkunft klären und Integrationsweg bestimmen.
- Implementiert: Audit-Dokumentation wird in diesem Commit ergänzt.
- Statisch getestet: JSON und JavaScript-Syntax bestanden.
- Browser-getestet: nein.
- Veröffentlicht: nein.
