# Kanton Zug 3D – V145

## Browser-Test- und Release-Gate
- Ursache `ERR_BLOCKED_BY_ADMINISTRATOR` anhand der aktiven Chromium-Verwaltungsrichtlinie untersucht.
- Bestätigter Befund: `/etc/chromium/policies/managed/000_policy_merge.json` enthält `URLBlocklist: ["*"]`.
- Ein lokaler HTTP-Server startet erfolgreich und liefert `200 OK`; erst Chromium-Navigation auf `http://127.0.0.1` wird mit `ERR_BLOCKED_BY_ADMINISTRATOR` abgewiesen. Auch `file://` wird abgewiesen.
- Keine administrativen Richtlinien verändert oder umgangen.
- Playwright-Python-Testmatrix und lokaler HTTP-Testserver ergänzt.
- Desktop-Browsermatrix für Chromium, Firefox und WebKit implementiert; Chromium zusätzlich mit Mobile-/Touch-Profil.
- Automatische Erfassung von Ladezeit, WebGL-Kontext/Renderer, 60-Frame-rAF-FPS, JS-Heap (wenn verfügbar), Konsolenfehlern, Seitenfehlern, fehlgeschlagenen Requests, Abstürzen und Screenshots.
- GitHub Actions Workflow installiert Playwright-Browser und führt Node-, Geometrie-, Regression-, Desktop-, WebGL- und Touch-Prüfungen aus.
- Release-Gate schlägt fehl, wenn Browserprüfungen nicht erfolgreich durchlaufen. Kein itch.io-Publish-Schritt.
- V145 verwendet einen eigenen IndexedDB-Namensraum; V144-Historie bleibt separat.

## Tests in dieser Arbeitsumgebung
- NE-001 Node-Tests: 9/9 bestanden.
- NE-002 Regressionstests: 10/10 bestanden.
- V144 Prüf-/Reparatursicherheitstests: 11/11 bestanden.
- V145 Browser-/Release-Konfigurationstests: 11/11 bestanden.
- Summe: 41/41 automatisierte Node-Assertions bestanden.
- JavaScript-Syntaxprüfung: 17 Dateien bestanden.
- Synthetischer Kapazitätstest: 21'573/21'573 Datensätze, 0 ungültig, 0 nicht bewertet, keine Quellmutation; 723 ms in Node.
- HTTP-Server-Selbsttest: 200 OK.

## Browsermatrix – nicht freigegeben
- Chromium Desktop: durch `URLBlocklist: ["*"]` blockiert.
- Chromium Mobile/Touch: durch dieselbe Richtlinie blockiert.
- Firefox: Playwright-Browserbinary in dieser Umgebung nicht installiert.
- WebKit: Playwright-Browserbinary in dieser Umgebung nicht installiert.
- Keine Browserseite erfolgreich geladen; daher keine echten WebGL-, Render-, FPS-, Speicher-, Touch- oder Screenshot-Ergebnisse.
- GitHub-Actions-Workflow ist konfiguriert, wurde aber nicht auf GitHub ausgeführt. CI-Ergebnis offen.
- Lokales Release-Gate hat erwartungsgemäss Exit-Code 2 geliefert und blockiert die Freigabe.

## Schutz und Veröffentlichung
- V144-Originalarchiv unverändert; V145 separat aufgebaut.
- Keine Gebäudereparaturen oder Änderungen an Originalgeometrien angewendet.
- Kein Upload und keine Veröffentlichung auf itch.io.

## Freigabestatus
**V145: Browser-Testinfrastruktur und Release-Sperre implementiert; Code-/Node-Tests bestanden. Keine vollständige Browser-/WebGL-/Mobilfreigabe. Release bleibt gesperrt, bis CI die Browsermatrix erfolgreich absolviert.**
