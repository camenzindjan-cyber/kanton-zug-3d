# Kanton Zug 3D – V145/V146 Entwicklungsstand

## Einstieg
- [GitHub-Arbeitsanleitung V145/V146](docs/GITHUB-ARBEITSANLEITUNG-V145.md)
- [Änderungsprotokoll](CHANGELOG.md)
- [NE-003-Engine-Dokumentation](imported-v145/zug126-work/new-engine/README.md)
- [Technischer V145-Gesamtbericht](imported-v145/zug126-work/AUDIT-V145-TECHNISCHER-GESAMTBERICHT.md)

## Branches
- `main`: freigegebener Hauptstand – nicht direkt bearbeiten.
- `import/v145-extracted`: importierter V145-Bestand.
- `work/v145-github-hardening`: vorherige CI-Härtung.
- `backup/v145-v146-pre-validation-2026-12-09`: Rückfallpunkt vor dieser Runde.
- `work/v145-v146-full-validation`: aktueller Entwicklungsbranch.
- `backup/v145-pre-hardening-2026-12-09`: früherer Rückfallpunkt.

## Sicherheitsregeln
V141 bleibt read-only. Originalgeometrien bleiben unverändert. Kandidaten werden nur vorgeschlagen, nicht angewendet. Kein Merge nach `main`, keine produktive Umschaltung und kein Deployment ohne separate Freigabe.

## Teststatus
GitHub Actions führt Core-, Geometrie-, Browser- und Geräteprofiltests aus. Ein vollständiger grüner Lauf ist Voraussetzung für eine Freigabe. Headless-/emulierte Tests sind kein Ersatz für reale Endgeräte.
