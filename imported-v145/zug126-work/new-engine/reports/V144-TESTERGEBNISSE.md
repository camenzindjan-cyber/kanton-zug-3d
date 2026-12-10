# V144 – Test- und Prüfprotokoll

Datum: 2026-12-09
Projektbasis: `Kanton-Zug-3D-V143-NE002-Parallel-Analyse.zip`
Quellbestand: V141 (21'573 Gebäudedatensätze)

## Ergebnisse

| Test | Resultat |
|---|---:|
| Bestehende NE-001 Node-Tests | 9/9 bestanden |
| NE-002 Regressionstests (14 echte V141-Grundrisse) | 10/10 bestanden |
| Neue V144 Architektur-/Sicherheitstests | 11/11 bestanden |
| Synthetischer Kapazitätstest | 21'573/21'573 verarbeitet |
| Synthetischer Kapazitätstest – ungültig / nicht bewertet | 0 / 0 |
| Synthetischer Kapazitätstest – Quellmutation | false |
| JavaScript-Syntax aller neuen/geänderten Engine-Module | bestanden |
| V141 Baseline-Integrität | 245/245 unveränderte Dateien SHA-256 identisch |
| ZIP-CRC/Integrität | bestanden |

Synthetische Kapazitätsmessung in Node: 759 ms für 21'573 einfache, gültige Vierecke bei Paketgrösse 50. Das ist ein reiner Engine-Kapazitätstest, kein Lauf auf den realen Projektgrundrissen und kein Browser-Benchmark.

## Geprüfte Sicherheitsregeln
- Read-only Adapter gibt defensive Kopien zurück.
- Reparaturkandidat wird nur bei exakten direkt benachbarten Duplikaten erstellt.
- Kandidaten werden erneut validiert und nicht angewendet.
- Selbstkreuzungen und mehrdeutige Topologie werden nicht automatisch repariert.
- Keine Szenenintegration.
- Visuelle Prüfung bleibt `not_run`.
- Audit-Historie nutzt IndexedDB; ein flüchtiger Fallback ist implementiert.

## Browser-/Gerätetests
Nicht durchgeführt. Chromium blockierte sowohl den lokalen `file://`-Zugriff als auch den lokalen HTTP-Testserver mit `ERR_BLOCKED_BY_ADMINISTRATOR`. Daher keine Browser-, WebGL-, Render-, Touch- oder physischen Smartphone-Tests. Die Funktionalität der Laufzeitoberfläche ist nicht als browserseitig freigegeben zu verstehen.

## Veröffentlichung
Kein Upload zu itch.io. Das Paket ist ein lokales Release-Artefakt und aktualisiert die veröffentlichte Seite nicht.

## Freigabestatus
**Teilfreigabe für Code-/Node-Testpaket.** Browser-/WebGL-/visuelle/Mobilfreigabe offen. Keine automatische Geometriekorrektur auf Quelldaten angewendet.
