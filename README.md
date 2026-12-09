# Kanton Zug 3D – V145

Dieses Repository enthält den importierten V145-Entwicklungs- und Prüfstand der 3D-Karte Kanton Zug.

## Einstieg
- [GitHub-Arbeitsanleitung V145](docs/GITHUB-ARBEITSANLEITUNG-V145.md)
- [Technischer V145-Gesamtbericht](imported-v145/zug126-work/AUDIT-V145-TECHNISCHER-GESAMTBERICHT.md)
- [NE-003-Engine-Dokumentation](imported-v145/zug126-work/new-engine/README.md)

## Branch-Sicherheit
- `main`: Hauptstand; keine direkten Änderungen.
- `import/v145-extracted`: V145-Importbasis.
- `work/v145-github-hardening`: technische CI-/Dokumentationsarbeiten.
- `backup/v145-pre-hardening-2026-12-09`: Rückfallpunkt vor dieser Runde.

## Sicherheitsstatus
V141 bleibt read-only. Originalgeometrien werden nicht verändert. Reparaturen werden nicht automatisch angewendet. Es erfolgt kein produktiver Engine-Wechsel und kein Deployment ohne separate Freigabe.

**Wichtig:** Branch-Schutz für `main` ist noch nicht nachweislich aktiv. Siehe die Arbeitsanleitung für die manuelle Einrichtung und die Tarifgrenze bei privaten Repositories.
