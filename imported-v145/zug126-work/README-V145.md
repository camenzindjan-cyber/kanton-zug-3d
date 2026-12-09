# Kanton Zug 3D – V145

V145 ergänzt die Projektbasis V144 um eine reproduzierbare Playwright-Browser-Testmatrix und ein Release-Gate.

- `tests/browser/run_browser_matrix.py`: lokaler HTTP-Server, Chromium/Firefox/WebKit, Chromium Mobile/Touch, WebGL-/Performance-/Fehlertelemetrie und Screenshots.
- `.github/workflows/browser-release-gate.yml`: CI-Installation und Browserläufe; Freigabe wird bei fehlgeschlagener Matrix blockiert.
- `scripts/release-gate.sh`: führt Node-, Geometrie-, Regression-, Syntax- und Browserprüfungen aus.
- `CHANGELOG-V145.md`: Änderungen und Einschränkungen.
- `INSTALLATION-V145.md`: Installation und Ausführung.

**Aktueller Status:** 41/41 Node-Assertions bestanden; synthetischer 21'573-Datensatz-Test bestanden. Browserprüfung in der bereitgestellten Umgebung durch eine administrative Chromium-URL-Blockliste blockiert; Firefox/WebKit-Binaries fehlen. GitHub Actions ist konfiguriert, aber noch nicht ausgeführt. V145 ist daher nicht browserseitig freigegeben.
