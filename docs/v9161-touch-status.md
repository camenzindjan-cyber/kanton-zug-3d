# V9.16.1 – Touch-Feinsteuerung – 2026-12-22
Branch work/zug3d-v9. Rückfall V9.16. Nutzerfeedback: Empfindlichkeit bei maximaler Nähe etwas reduzieren.
- Implementiert: Touch-Translation am Boden um 20% reduziert, von 0.09 auf 0.072m pro CSS-Pixel. Sanfter Übergang bis 12m Radius; Maus, Tilt, Twist, Pinch, Augenhöhe und Geometrie unverändert. 117/120 Laufzeitdateien bytegleich.
- Lokal: 262 Gestenprüfungen bestanden, exakte neue Gain-Prüfungen schlagen auf V9.16 erwartungsgemäss fehl. 21 Geländehöhen/Übergänge und 20 Tilt-Regressionen bestanden; unveränderte Maus-/direkte Translation 9m/100px.
- Lokale ZIP: 121 Einträge, Root-index.html, CRC und Dateihashes verifiziert. SHA256 0cc1a84cb08e1e4876554c5fe4049c09ff9262bcd236db68725f1b14c18a9ea2.
- Browser-CI bestanden: Run 50945414321, Job 157271521152. Chromium Desktop/Pixel 7, WebKit iPhone XR: 7.2m/100px Touch-Translation, Zwei-Finger-Pan, Tilt/Twist, Rückkehr und Canvas-Auflösung geprüft. Alle Schritte grün.
- CI-ZIP 17500460781; Bericht 17500526295. SHA256 stimmt exakt mit lokalem ZIP überein. Library libfile_9e9257d36500819183720499006dd6fb.
- Physischer iPhone-Test ausstehend; Android physisch zurückgestellt, kein Release. Nächster Schritt nach Freigabe: Gebäudekollisionsschutz V9.17.
