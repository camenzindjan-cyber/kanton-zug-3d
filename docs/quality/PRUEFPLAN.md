# ZUG3D – Prüfplan

## Prüfklassen

| Prüfklasse | Mindestumfang | Nachweis | Status |
|---|---|---|---|
| Repository-Ist-Zustand | Branch, Commit, Dateien, Abhängigkeiten | GitHub-/Git-Ausgabe | pro Sitzung |
| Dokumentations-Guard | Pflichtdateien, Regel-IDs, offene Vorschläge | CI-Log | automatisierbar |
| JavaScript-Statik | Syntax und definierte statische Checks | CI-Log | abhängig von Projektdateien |
| Datenintegrität | Hashes, Counts, CRS, Layer und Manifest | Maschinenbericht | noch einzurichten |
| Mesh-/Geometrieprüfung | Topologie, Selbstüberschneidungen, Kanten | JSON/CSV/HTML-Bericht | noch einzurichten |
| Browser-QA | unterstützte Browser und Interaktionen | Testprotokoll | noch einzurichten |
| Performance | Ladezeit, FPS, Speicher, Streaming/LOD | Messbericht mit Umgebung | noch einzurichten |
| Release-Gate | Build, Changelog, Tests, Rollback | Release-Checkliste | noch einzurichten |

## Grundsatz
Ein Prüfpunkt gilt nur dann als bestanden, wenn der konkrete Lauf, die Umgebung, der Commit und das Ergebnis nachgewiesen sind. Nicht ausgeführte Prüfungen bleiben offen.
