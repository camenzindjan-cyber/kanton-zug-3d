# GitHub-Arbeitsanleitung – Kanton Zug 3D (V145)

Diese Anleitung erklärt den sicheren Arbeitsablauf. Es sind keine Git-Kenntnisse erforderlich, um die Prüfergebnisse zu lesen.

## 1. Wichtige Branches

| Branch | Zweck | Regel |
|---|---|---|
| `main` | freigegebener Hauptstand | niemals direkt bearbeiten |
| `import/v145-extracted` | unveränderter V145-Import-/Integrationsstand | nur über geprüfte Pull Requests aktualisieren |
| `work/v145-github-hardening` | aktuelle technische Verbesserungen | hier laufen die nächsten Änderungen |
| `backup/v145-pre-hardening-2026-12-09` | Rückfallpunkt vor dieser Entwicklungsrunde | nicht bearbeiten oder löschen |

Ein Branch ist eine getrennte Entwicklungslinie. Änderungen auf `work/...` ändern nicht automatisch `main`.

## 2. Was ist ein Commit?

Ein Commit ist ein gespeicherter Projektstand mit einer eindeutigen Kennung. Vor grösseren Arbeiten wird ein Backup-Branch angelegt. Damit bleibt der vorherige Stand auffindbar.

## 3. Was ist ein Pull Request?

Ein Pull Request (PR) ist ein Änderungsvorschlag. GitHub zeigt darin:
- welche Dateien geändert wurden;
- welche Prüfungen erfolgreich oder fehlgeschlagen sind;
- ob noch Kommentare oder Korrekturen nötig sind.

Ein PR wird nicht automatisch übernommen. Für V145 gilt:
1. Änderungen zuerst auf `work/v145-github-hardening`;
2. nach Prüfung in `import/v145-extracted` übernehmen;
3. `main` bleibt bis zu einer separaten, ausdrücklichen Freigabe unverändert.

## 4. Automatische Prüfungen

Der Workflow **Kanton Zug 3D – V145 engine audit** soll bei Änderungen und Pull Requests laufen.

Er führt aus:
- Node-, Geometrie-, Regression-, Stress- und Syntaxprüfungen;
- Chromium-, Firefox- und WebKit-Tests;
- Chromium-Smartphone- und Tablet-Touchprofile;
- einen Nachweis, dass exakt 21'573 echte Datensätze über den V141-Read-only-Adapter gescannt wurden;
- Prüfungen auf unveränderte Quelldaten und null automatische Reparaturen;
- Upload von JSON-Berichten, Screenshots und Logs.

Ein grüner Lauf bedeutet nur, dass die enthaltenen automatisierten Prüfungen bestanden wurden. Er ersetzt keine visuelle Prüfung auf echten Geräten.

## 5. Prüfergebnisse ansehen

1. Repository auf GitHub öffnen.
2. Register **Actions** auswählen.
3. Den neuesten Lauf **Kanton Zug 3D – V145 engine audit** öffnen.
4. Die Jobs **NE-003 geometry...** und **Chromium, Firefox...** prüfen.
5. Unter **Artifacts** die Testberichte herunterladen.

Rot = fehlgeschlagen. Gelb = läuft oder wartet. Grün = bestanden. Bei Rot wird nicht freigegeben.

## 6. Branch-Schutz für main

Der aktuelle GitHub-Tarif bzw. die verfügbare Integration verhindert derzeit, dass die Branch-Schutzregel automatisiert gesetzt oder ausgelesen wird. Der Branch wurde als ungeschützt gemeldet.

Empfohlene Einstellung (manuell durch den Repository-Inhaber):
1. Repository → **Settings** → **Branches**.
2. **Add branch protection rule** wählen.
3. Branch name pattern: `main`.
4. **Require a pull request before merging** aktivieren.
5. **Require status checks to pass before merging** aktivieren und die V145-Prüfjobs auswählen, sobald sie als Statuschecks angeboten werden.
6. **Do not allow bypassing the above settings** aktivieren, sofern die GitHub-Oberfläche dies anbietet.
7. Änderungen speichern und anschliessend kontrollieren, dass GitHub `main` als geschützt meldet.

Hinweis: GitHub kann Branch-Schutz für private Repositories abhängig vom Tarif einschränken. Falls GitHub ein Upgrade verlangt, Repository privat lassen und GitHub Pro prüfen. Das Repository nicht nur für Branch-Schutz öffentlich machen.

Bis die Regel nachweislich aktiv ist, gilt als organisatorische Schutzmassnahme: niemals direkt auf `main` committen; nur PRs verwenden und vor Merge ausdrücklich prüfen.

## 7. Unveränderliche Sicherheitsregeln für NE-003

- V141 bleibt read-only.
- Originalgeometrien bleiben unverändert.
- Reparaturvorschläge werden nur dokumentiert, nicht angewendet.
- Keine Integration von Kandidaten in die produktive Hauptszene.
- Kein Merge nach `main`, kein itch.io-Deployment ohne separate Freigabe.
- Ein synthetischer Lasttest mit 21'573 künstlichen Vierecken ist kein echter Vollscan der Gebäudedaten.

## 8. Aktueller Stand dieser Entwicklungsrunde

- Backup-Branch und Arbeitsbranch wurden erstellt.
- Die Root-GitHub-Actions-Datei wird auf dem Arbeitsbranch korrigiert: Die Python-Playwright-Abhängigkeit wird explizit installiert.
- Die Browsermatrix wird erweitert, damit sie den echten Vollscan über den V141-Adapter mit 21'573 Datensätzen nachweisen muss.
- Der Workflow sammelt Core- und Browserlogs sowie Browserartefakte.
- Branch-Schutz für `main` ist noch nicht aktiv; manuelle Einstellung bzw. passender GitHub-Tarif erforderlich.
- Browserausführung, echter Gebäudescan und Performancewerte gelten erst nach einem erfolgreichen Actions-Lauf als bestätigt.

## 9. Bedienung – was du tun musst

Im Normalfall genügt es, den Link zum Pull Request oder Actions-Lauf zu öffnen. Wenn ich eine Aktion von dir brauche, nenne ich genau:
- wo du klicken musst;
- was du sehen solltest;
- welche Information du mir zurückmelden sollst.

Du musst keine Dateien manuell bearbeiten oder Code in GitHub einfügen.
