# ZUG3D – Sitzungsstart

> Verbindlicher Einstiegspunkt für jede Arbeit am Projekt ZUG3D.

## Pflicht vor jeder Änderung

1. Diesen Einstieg lesen.
2. `docs/rules/ZUG3D-REGELN.md` und alle für die Aufgabe relevanten Regeldateien lesen.
3. `docs/handover/LETZTER-STAND.md`, offene Punkte und das jüngste Arbeitsprotokoll prüfen.
4. Den aktuellen Branch, Commit und die betroffenen Dateien direkt im Repository prüfen.
5. Maschinenstatus nur verwenden, wenn Commit-Zugehörigkeit und Erstellungszeitpunkt zum geprüften Stand passen. Andernfalls neu erzeugen.
6. Vor Code-/Datenänderungen Abhängigkeiten und bestehende Funktionen untersuchen.

Ohne diese Prüfung keine Aussage über den aktuellen Projektzustand treffen. Ist das Repository nicht erreichbar, die fehlende Prüfung offen nennen und nicht aus alten Sitzungen auf den aktuellen Stand schliessen.

## Quellenhierarchie

1. Aktueller Repository-Inhalt und überprüfbare Git-Historie.
2. Aktuelle, commit-gebundene Prüfergebnisse.
3. Protokolle und Übergabedokumente als Historie.
4. Chat-Kontext als Orientierung, niemals als Ersatz für aktuelle Repository-Prüfung.

Regeln, Befunde und generierter Status sind getrennt zu halten. Ein maschineller Status ist kein Beweis für die Qualität seines Prüfers.

## Sitzungsabschluss

- Tatsächlich ausgeführte Prüfungen und deren Ergebnisse dokumentieren.
- Nicht ausgeführte Prüfungen ausdrücklich als nicht ausgeführt markieren.
- Offene Punkte und Übergabe aktualisieren.
- Neue Regeln gemäss R-006 in `docs/quality/RULE-PROPOSALS.md` dokumentieren; nur nachgewiesen fehlerbezogene Regeln dürfen selbstständig übernommen werden.
- Log-Marker nur verwenden, wenn der zugehörige Eintrag tatsächlich geschrieben wurde.

## Projektbasis

- Repository-Root ist der ZUG3D-Projektroot.
- `main` bleibt unangetastet; Arbeit erfolgt auf freigegebenen Arbeitsbranches.
- `CLAUDE.md` wird nicht bearbeitet.
- Version 7.4.0 ist als Arbeitsgrundlage vorgemerkt, aber erst nach separater Integrationsprüfung Teil des Repository-Stands.
