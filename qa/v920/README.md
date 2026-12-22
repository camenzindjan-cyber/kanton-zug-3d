# V9.20-A – Gebäudehüllenprüfung | 22.12.2026
Arbeitsbranch work/zug3d-v9, unveränderte V9.19-C als Rückfall und itch-Testbasis. Keine neue Laufzeit-/itch-Version. Erfassungsdatum der Messquelle im Renderindex nicht dokumentiert; EPSG:2056, Quellen- und Positionshash im JSON.
## Nachweise
- Vollscan 3’459 FIDs, 271’570 Dreiecke. 9 analytische Fixtures erfolgreich. Alle fünf Zähler je FID stimmen mit V9.19-A überein. V9.19-A (Schnitte und numerischer Intersection-Screen) lokal erneut ausgeführt; CSV und Summary byte-identisch.
- 6 Randkanten bei zwei FIDs, 14 Nichtmannigfaltigkeitskanten bei fünf, 11 Orientierungsprobleme bei vier, 12 Duplikate bei sechs, 20 Nullflächendreiecke bei vier. Mehrfachbefunde nicht addieren.
- 1179/1830: exakt kollineare Randzyklen (0 m²), vorhandene Kandidaten teilen jeweils eine orientierte Fläche exakt an einem bestehenden Kantenpunkt. 1135/1519/3135: einzigartige orientierte Nichtnullflächen unverändert. Bei allen fünf keine neuen Eckpunkte. Die vorhandenen Varianten waren bereits in V9.19-C optional; keine Aktivierung oder neue Reparatur.
- 129/1871/2741/3124: Hypothesen entfernen je eine einzigartige Nichtnullfläche. Ohne Flächendeckungsnachweis gesperrt. 3313: numerischer Schnittkandidat, keine Variante. Keine Löcher künstlich geschlossen.
- 121 Laufzeitdateien stimmen mit V9.19-C Manifest überein; kein neuer Browsertest erforderlich für reinen Offline-Audit. Physischer iPhone-Performance-Test noch offen, Android verschoben.
## Nächster Schritt
V9.20-B: die vier gesperrten Hypothesen einzeln mit exakter Flächenüberdeckung und FID 3313 mit gezielter Schnittdiagnose prüfen. Keine Freigabe für Innenräume ohne separate Validierung.
