# ZUG3D – Allgemeine Regeln

**Status:** verbindliche Projektregeln  
**Stand:** 2026-12-21

## R-001 – Ist-Zustand vor Änderungen
- **Regel:** ALWAYS den aktuellen Branch, Commit, Dateistand und betroffene Abhängigkeiten prüfen, bevor Änderungen vorgenommen werden.
- **Anlass:** Schutz bestehender Funktionen und Vermeidung von Änderungen auf veralteter Grundlage.
- **Prüfung:** manuell; Repository- und Commit-Prüfung protokollieren.
- **Fehlerreaktion:** Arbeit stoppen, Ist-Zustand nachholen.

## R-002 – Keine unbelegten Statusbehauptungen
- **Regel:** NEVER Implementierung, Test, Messung oder Veröffentlichung behaupten, wenn kein tatsächlicher Nachweis vorliegt.
- **Anlass:** Nachvollziehbarkeit und reproduzierbare QA.
- **Prüfung:** Review und Protokollabgleich; teilweise automatisierbar.
- **Fehlerreaktion:** Aussage korrigieren und Status auf den belegten Stand zurücksetzen.

## R-003 – Branch-Schutz
- **Regel:** NEVER `main`, geschützte Branches oder ausdrücklich schreibgeschützte Bereiche ohne ausdrückliche Freigabe verändern.
- **Anlass:** Schutz des stabilen Projektstands.
- **Prüfung:** Branch-Name im Workflow; Berechtigungen zusätzlich auf GitHub-Ebene prüfen.
- **Fehlerreaktion:** Änderung nicht pushen bzw. betroffenen Vorgang abbrechen.

## R-004 – Rückrollbarkeit
- **Regel:** ALWAYS Änderungen in nachvollziehbaren, kleinen Commits durchführen und vor Releases einen Rückrollweg dokumentieren.
- **Anlass:** Sichere Weiterentwicklung.
- **Prüfung:** Commit-Historie und Release-Checkliste.
- **Fehlerreaktion:** Release blockieren, bis Rückrollweg dokumentiert ist.

## R-005 – Regeln und Befunde trennen
- **Regel:** ALWAYS dauerhafte Regeln getrennt von zeitgebundenen Befunden und generiertem Status führen.
- **Anlass:** Veraltete Befunde dürfen nicht unbemerkt zu Regeln werden.
- **Prüfung:** Dokumentationsreview und Guard-Script.
- **Fehlerreaktion:** Inhalte in die passende Datei verschieben.

## R-006 – Fehlerbezogene Regelentwicklung
- **Regel:** NEVER eigenständig neue Projektregeln ohne tatsächlich aufgetretenen, dokumentierten Projektfehler einführen. Eine selbstständig ergänzte Regel muss diesen konkreten Fehler nachvollziehbar hätte verhindern können, gezielt formuliert sein und auf Überschneidungen geprüft werden. Andere Regeländerungen benötigen ausdrückliche Nutzerfreigabe.
- **Anlass:** Nutzerentscheidung vom 2026-12-21 nach eigenmächtiger Interpretation eines Modellvorschlags als verbindlicher Arbeitsablauf.
- **Prüfung:** Fehlernachweis, Präventionsbegründung und Abgleich bestehender Regeln im Regelregister dokumentieren; Ausnahme nur im Rahmen dieser Nutzerfreigabe.
- **Fehlerreaktion:** Unbegründete Regel nicht übernehmen; eigenmächtige Festlegung korrigieren.

## R-007 – Nachweise müssen rückverfolgbar sein
- **Regel:** ALWAYS Quelle, Zeitpunkt, Branch/Commit, Prüfumfang und Prüfer-Version für relevante Befunde und Tests dokumentieren.
- **Anlass:** Reproduzierbarkeit.
- **Prüfung:** Guard prüft Dokumentationsstruktur; fachliche Richtigkeit bleibt Review-Aufgabe.
- **Fehlerreaktion:** Ergebnis als unvollständig kennzeichnen.

## R-008 – Keine stillen Datenänderungen
- **Regel:** NEVER Messgeometrie, Messwerte, Objektpositionen oder Höhen stillschweigend verschieben, skalieren, glätten oder ergänzen.
- **Anlass:** Geometrische und messtechnische Korrektheit.
- **Prüfung:** Daten-Diffs, Quellmanifest und fachliche Geometrieprüfung.
- **Fehlerreaktion:** Änderung verwerfen oder vorab explizit freigeben lassen.
