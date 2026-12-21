# ZUG3D V8 – Neuaufbau
Freigabe: 2026-12-21, Produktentscheider.
Basis: 7f88e1d52eccdacfd24c965b5ae3c507e073f146.
V7.4.0 bleibt lokale Vergleichsreferenz, nicht Eingabe der neuen Geometrie.
Pilot: Blatt 1131-23, swissBUILDINGS3D 3.0 Beta 2025, Building_solid, EPSG:2056; bestehender D-Export 17395422963.
Gelände: swissALTI3D; Strassen, Bahn, Wald, Wasser: swissTLM3D. Sonderobjekte ohne belegte Quelle bleiben offen.
Gemeinsamer Ursprung (E0,N0,H0), H0 als Median einer dokumentierten Referenzstichprobe, für alle Layer identisch. Renderabbildung (E-E0,H-H0,-(N-N0)), Meter, keine Höhenübertreibung, kein Clamp. Pilotursprung erst nach Auswahl der Geländedaten finalisieren.
TIN und MULTIPOLYGON separat behandeln, keine stillschweigende Auslassung oder Reparatur. Original-WKB erhalten. Vor Freigabe Topologie, Koordinaten-Roundtrip, Triangulierung und Browser prüfen.
Status: Branch angelegt, Architektur dokumentiert; Pilotimplementierung und Tests offen.
