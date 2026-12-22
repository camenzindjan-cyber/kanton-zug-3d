# V9.16 – Einheitliche Zoomgesten – 2026-12-22
Branch: work/zug3d-v9. Rückfall: verifizierte V9.15. Nutzerfeedback: Nahansicht wie Fernansicht bedienen.
- Implementiert: gleiche Drag-Richtung; perspektivische Verschiebung blendet begrenzt in 0.09m/CSS px über; horizontaler Zwei-Finger-Pan am Boden, zeitlich gebündelte Kontaktbewegungen gegen unbeabsichtigtes Gehen bei Pinch/Twist.
- Unverändert: Geometrie, Rendering, Augenhöhe 1.70m, Tilt/Rotation, 117/120 Laufzeitdateien bytegleich.
- Lokal bestanden: 262 Gestenprüfungen (8 Zoomstufen, 4 Richtungen, 2 Kontaktfolgen); 21 native Geländehöhen/Übergänge; 20 Tilt-Regressionen sowie Gesten, Terrain-Multisets/96 Frustumproben, Gebäudeprofile und gemockter Start.
- Lokaler deterministischer ZIP: 121 Einträge, index.html im Stamm, CRC und alle Hashes geprüft. SHA256 108e54caf1ac23112077135cb5b65ea32a71a092718ea7bf26a9a15896639c7b.
- Browser-CI und physischer iPhone-Test ausstehend; Android physisch zurückgestellt. Kein Release. Gebäudekollision bewusst nicht in dieser Version.
