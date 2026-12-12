# V146+ – Neon, GitHub Actions und bestehendes itch.io-Projekt

Stand: 2026-12-12  
Arbeitsbranch: `work/v146-platform-foundation`  
Pull Request: #6 (Draft; nicht mergen)

## Sicherheits- und Freigabegrenzen

- `main` und die geschützte V141-Datenbasis bleiben unverändert.
- Zuerst eine separate Neon-Entwicklungsbranch/Datenbank verwenden. Keine Produktionsdaten importieren.
- Keine Migration automatisch beim normalen Push ausführen.
- itch.io-Veröffentlichung bleibt manuell und darf erst nach bestandenem Release-Gate erfolgen.
- Geheimnisse ausschliesslich als GitHub Actions Secrets speichern; niemals in Git, Issues, Logs oder Chat einfügen.

## 1. Neon-Projekt vorbereiten

1. In der Neon Console ein neues Projekt für V146+ erstellen. Region Frankfurt (`eu-central-1`) ist für den Standort Schweiz eine sinnvolle Latenz-Ausgangswahl; die tatsächliche Latenz muss nach dem Anlegen gemessen werden.
2. Eine separate Branch für Entwicklung/Test erstellen. Keine bestehende produktive Datenbank überschreiben.
3. Über **Connect** die Verbindungsdaten abrufen. Für die Laufzeit kann die gepoolte Verbindung verwendet werden; für Schemaänderungen/Migrationen die direkte Verbindung verwenden.
4. Im Neon SQL Editor zunächst nur die Extension aktivieren und prüfen:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
SELECT PostGIS_Version();
```

5. Den Inhalt von `platform/database/migrations/001_initial.sql` im SQL Editor der Entwicklungsdatenbank ausführen. Das Skript legt Tabellen/Indizes an und registriert `001_initial` in `platform_schema_migrations`.
6. Danach prüfen:

```sql
SELECT version, applied_at
FROM platform_schema_migrations
ORDER BY version;

SELECT PostGIS_Version();
SELECT count(*) AS building_rows FROM buildings;
```

Erwartung bei einer frischen Datenbank: Migration `001_initial` ist registriert, PostGIS antwortet, `building_rows` ist zunächst 0. Das ist noch kein Gebäudeimport.

## 2. GitHub Actions Secrets

Im Repository **Settings → Secrets and variables → Actions → New repository secret** diese Secrets anlegen:

| Secret | Inhalt / Verwendung |
|---|---|
| `DATABASE_URL` | Neon-Connection-String (für Plattform-API/CI) |
| `ZUG_CONTROL_TOKEN` | Separater, zufällig erzeugter langer Bearer-Token |
| `ZUG_AI_API_KEY` | Provider-API-Key; nur wenn KI-Aufgaben aktiviert werden |
| `ZUG_AI_MODEL` | Freigegebene Modell-ID, kein API-Key |
| `BUTLER_API_KEY` | itch.io API-Key mit Quelle `wharf`, nur für Butler-Upload |

Hinweise:
- `DATABASE_URL` muss auf die V146+-Entwicklungsdatenbank zeigen, nicht auf V141-Produktionsdaten.
- Für Produktionsbetrieb später eigene GitHub Environment `production` mit Environment-Secrets und erforderlicher manueller Freigabe verwenden.
- Das Repository speichert Secrets verschlüsselt; die Werte sind nach dem Speichern nicht mehr auslesbar.
- Secrets wurden durch diese Änderung nicht erstellt oder verändert.

## 3. GitHub-hosted Runner prüfen

Die letzten V146+-Jobs endeten vor dem ersten Schritt: `runner_id=0`, keine Schritte, keine Logs. Das beweist keinen Fehler in den Tests und verrät nicht die konkrete Ursache.

Im GitHub Repository prüfen:
1. **Settings → Actions → General**: Actions sind für das Repository erlaubt; erforderliche Actions/Reusable Workflows sind zugelassen.
2. **Settings → Actions → Runners**: GitHub-hosted Runner werden nicht durch eine Organisationsrichtlinie blockiert.
3. **Settings → Billing and plans** bzw. Organisations-/Account-Abrechnung: keine ausgeschöpften Actions-Minuten oder gesperrte Abrechnung.
4. **Actions →** einen fehlgeschlagenen Lauf öffnen. Erst wenn ein Job einem Runner zugewiesen wurde und Schritte startet, sind Testresultate aussagekräftig.

Die Workflows verwenden bereits `ubuntu-24.04`. Ein Wechsel des Labels ohne Diagnose wäre keine belegte Fehlerbehebung.

## 4. Bestehendes itch.io-Projekt vorbereiten

Zielprojekt gemäss bisheriger Projektadresse: `jantravolta/zug` (https://jantravolta.itch.io/zug).

1. In itch.io prüfen, dass das Konto Zugriff auf das bestehende Projekt hat.
2. Den API-Key in den itch.io API-Key-Einstellungen erzeugen. Für Butler muss die Quelle `wharf` sein.
3. Den Key als GitHub Secret `BUTLER_API_KEY` speichern.
4. Im itch.io-Projekt die vorhandenen Upload-Channels prüfen. Den bestehenden Web/HTML5-Channel verwenden; keinen neuen öffentlichen Channel automatisch erzeugen.
5. Upload erst nach erfolgreichem Release-Gate und ausdrücklicher Freigabe auslösen. Die CI-Verbindung verwendet `BUTLER_API_KEY` als Umgebungsvariable; niemals den Key ausgeben.

## 5. Reihenfolge für den tatsächlichen Betrieb

1. Neon-Entwicklungsprojekt erstellen und PostGIS/Migration manuell ausführen.
2. Die oben genannten GitHub Secrets hinterlegen.
3. GitHub Actions Runner-Verfügbarkeit wiederherstellen.
4. Plattformtests ausführen und vollständige Logs/Ergebnisse sichern.
5. Neon-Verbindungstest und API-Health-Test ausführen.
6. Erst danach den vollständigen Chromium/Firefox/WebKit- und itch.io-Paket-Release-Gate starten.
7. itch.io Upload nach Freigabe auf den bestehenden Channel durchführen.

## 6. Ehrlicher Status

| Teil | Status |
|---|---|
| Neon-kompatibles PostgreSQL/PostGIS-Schema im Branch | Programmiert; noch nicht auf Neon ausgeführt |
| Neon-Projekt/DB-Verbindung | Nicht eingerichtet; Zugangsdaten fehlen |
| GitHub-hosted Runner | Workflow vorhanden; Runner-Zuweisung in den letzten Läufen fehlgeschlagen |
| GitHub Secrets | Nicht gesetzt; Verbindung kann sie nicht lesen/schreiben |
| itch.io Zielprojekt | Bestehende Projektadresse dokumentiert; Channel und Schreibzugriff nicht verifiziert |
| itch.io Upload | Nicht ausgeführt |
| Release-Freigabe | Gesperrt bis alle Pflichtprüfungen bestanden sind |

## Offizielle Anleitungen

- Neon Console: https://console.neon.tech/
- itch.io Butler CI-Anmeldung: https://itch.io/docs/butler/login.html
- itch.io Butler Upload-Befehl: https://itch.io/docs/butler/pushing.html
