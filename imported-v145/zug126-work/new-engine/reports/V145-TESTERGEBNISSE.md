# V145 – Test- und Prüfprotokoll

Datum: 2026-12-09
Basis: V144 ZIP, separat entpackt; Originalarchiv nicht überschrieben.

## Automatisierte Tests

| Testgruppe | Bestanden | Fehlgeschlagen | Ergebnis |
|---|---:|---:|---|
| NE-001 Polygon-/Adapter-/Mesh-Tests | 9 | 0 | Bestanden |
| NE-002 echte V141-Fixture-Regression | 10 | 0 | Bestanden |
| V144 Audit-/Reparatursicherheit | 11 | 0 | Bestanden |
| V145 Browser-/Release-Konfigurationsprüfungen | 11 | 0 | Bestanden |
| **Node-Assertions gesamt** | **41** | **0** | **Bestanden** |
| JavaScript-Syntaxprüfung | 17 Dateien | 0 | Bestanden |

## Kapazitätstest
- 21'573 synthetische Gebäudedatensätze verarbeitet.
- 21'573 gültig, 0 ungültig, 0 nicht bewertet.
- Keine Mutation der Quelldaten.
- Laufzeit: siehe `artifacts/stress-21573.json` (Node-Testumgebung; kein Browser-Benchmark).

## HTTP- und Browserprüfung
- Lokaler HTTP-Server: `200 OK`, `text/html`.
- Chromium Desktop: Navigation blockiert mit `ERR_BLOCKED_BY_ADMINISTRATOR`.
- Chromium Mobile/Touch: Navigation blockiert mit `ERR_BLOCKED_BY_ADMINISTRATOR`.
- Firefox Desktop: Playwright-Browserbinary nicht installiert.
- WebKit Desktop: Playwright-Browserbinary nicht installiert.
- 0/4 Browserprofile konnten die Anwendung laden.
- Keine WebGL-, Render-, FPS-, Speicher-, Touch- oder Crashmessungen in einem echten geladenen App-Kontext.
- Keine Screenshots erstellt, da keine Browsernavigation erfolgreich war.

## Ursache
Die aktive Chromium-Verwaltungsrichtlinie `/etc/chromium/policies/managed/000_policy_merge.json` enthält `URLBlocklist: ["*"]`. Der HTTP-Server funktioniert, Chromium darf jedoch keine URL öffnen. Die Richtlinie wurde nicht verändert oder umgangen. Die Browserbinarys für Firefox/WebKit fehlen zusätzlich.

## CI
Der GitHub-Actions-Workflow `.github/workflows/browser-release-gate.yml` ist enthalten. Er installiert Chromium, Firefox und WebKit, führt die Tests aus und lädt Artefakte hoch. Er wurde in dieser Sitzung nicht auf GitHub ausgeführt. Der CI-Lauf ist daher **konfiguriert, aber nicht verifiziert**.

## Release-Gate
Lokaler Gate-Aufruf: Exit-Code 2 – erwartete Sperre, weil die Browsermatrix nicht vollständig ausgeführt werden konnte. Freigabe bleibt blockiert, bis die Browsermatrix im CI erfolgreich ist.

## Veröffentlichung und Daten
- Keine Originalgeometrie geändert.
- Keine automatische Reparatur angewendet.
- V144 ZIP SHA-256 vor/nach Arbeit unverändert: `f832b0dd93fe7ec3dd71e19a878c017926ae3e787d9ef729e705d035f8ab2e5a`.
- Kein itch.io-Upload und keine Veröffentlichung.
