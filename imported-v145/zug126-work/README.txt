
VERSION 137 – 3D MAP INSPECTOR

Die Diagnoseoberflaeche wurde um ein modulares Inspector-Modul erweitert.
Enthaltene Laufzeitwerkzeuge:
- Gebaeude-Einzelpruefung der erzeugten Fassaden-Meshes (Dreiecke, degenerierte Flaechen, offene/nicht-mannigfaltige Kanten, Vertex-Wiederverwendung, Normalengruppen)
- Grundrissflaeche, Hoehenwerte und Terrain-Stichprobe aus den vorhandenen Laufzeitdaten
- Dach-Screening anhand bereits geladener Dachkacheln
- Neun Kameraansichten (acht Aussenwinkel plus Nah-/Innenansicht)
- Renderer-/FPS-Inventur und Regression-Inventur der vorhandenen Laufzeitbereiche
- Nicht-aendernde Reparaturvorschlaege
- JSON- und CSV-Export des jeweils letzten Inspector-Ergebnisses

WICHTIGE GRENZEN:
- Kein automatisches Isolieren einzelner Gebaeude-Meshes: Fassaden sind in gemeinsamen Meshes zusammengefasst; der Inspector markiert das Gebaeude und positioniert die Kamera.
- Keine vollstaendige Pixel-/Occlusion-/Z-Fighting-Pruefung. Das benoetigt echte Renderbildanalyse aus mehreren Ansichten.
- Keine automatische Gemeindezuordnung: Die Grenzgeometrien besitzen in dieser Quelle keine belastbare 1:1-Zuordnung zu Gemeindenamen.
- Dachpruefung wertet nur bereits geladene Dachkacheln aus; sie erzwingt keinen Download fehlender Kacheln.
- Mobile-Pruefung ist eine Laufzeit-Inventur, kein physischer Test auf iPhone/Android.
- Regression-Inventur prueft das Vorhandensein von Laufzeitfunktionen/Daten, nicht die visuelle Korrektheit jedes Layers.
- Keine Quelldaten und keine Gebaeudegeometrien werden automatisch repariert.

Version 137 ist eine Diagnoseerweiterung. Browser-/Geraete-Renderlauf wurde in dieser Build-Umgebung nicht erfolgreich abgeschlossen (Chromium WebGL/EGL konnte nicht initialisieren).


Fassung 137: Diagnoseoberflaeche und Inspector-Kennzeichnung auf V137 aktualisiert.


V137 KORREKTUR (Diagnoseexport)
- Hauptlauf exportiert version=137 und softwareVersion=137.
- Exporte mit version=136 stammen aus dem alten Hauptlauf und sind kein V137-Laufnachweis.
- PNG-Exportname ist kanton-zug-3d-render-v137.png.
- Keine Gebaeude-, Dach-, Strassen- oder Terrain-Quelldaten wurden geaendert.


V137 KORREKTUR NACH DATEI-AUDIT
- Hauptdiagnoseexport version=137 und softwareVersion=137.
- Kantenanalyse-Button ruft gebaeudeKantenDetailPruefung() auf.
- Grundriss-Ausgabeueberschrift und PNG-Exportname auf V137 aktualisiert.
- Keine Gebaeude-, Dach-, Strassen- oder Terrain-Quelldaten geaendert.


V137 – KOMPLETTPRUEFUNG
- Neuer Button: Komplette Pruefung mit allen Prueftools starten.
- Fuehrt Fassaden-/Mesh-Ist-Pruefung, Gebaeude-Einzelpruefung (eingegebene ID), System/Performance, Kantenanalyse, Dach-Screening, Regression-Inventur und Reparaturvorschlaege sequenziell aus.
- Jeder Teilschritt wird separat protokolliert; Fehler in einem Schritt stoppen die restlichen Schritte nicht.
- Gesamtergebnis wird als JSON und CSV exportierbar.
- Kameraansichten bleiben manuell; Dachpruefung umfasst nur bereits geladene Dachkacheln.


V138 – REGRESSION-KORREKTUR UND KANTENDETAIL
- Regression-Inventur prueft die echte Navigationsfunktion stellen().
- Kantenpruefung prueft gebaeudeKantenDetailPruefung() statt eines veralteten Funktionsnamens.
- Systemdiagnose Navigation auf stellen() korrigiert.
- Neue Inspector-Methode inspectorNichtMannigfaltigeGebaeude() listet alle betroffenen Gebaeude und Kantenanzahlen aus der Live-Mesh-Analyse.
- Keine Gebaeude- oder Dachmesswerte veraendert.
- Offen: T-Junction-Klassifikation, Gemeindegrenzen-Abgleich, gezieltes Dachkachel-Nachladen und visueller Browserlauf.


V139 – ROBUSTE GRUNDRISS-TOPOLOGIE
- ringTopologiePruefen() klassifiziert echte Kreuzungen, T-Kontakte, kollineare Beruehrungen/Ueberlappungen und doppelte nicht benachbarte Vertices.
- ringEinfach() verwendet die robuste Topologiepruefung statt ausschliesslich strikter Segmentkreuzungen.
- Neue Inspector-Methode inspectorGrundrissTopologie(ids) listet betroffene Gebaeude mit Kanten-/Vertex-Details.
- Quelldaten bleiben unveraendert; die bestehende Fallback-Geometrie wird nicht stillschweigend durch eine neue Reparaturstrategie ersetzt.
- Keine automatische Dach-/Fassadenreparatur behauptet; diese benoetigt polygonweise Triangulierungs- und Renderregression.


V140 – DIAGNOSE-EINGABE UND ZUORDNUNG
- Leere Gebäude-ID wird nicht mehr stillschweigend als Gebäude 0 interpretiert.
- Einzelprüfung, Grundrissprüfung, Markierung, Ansichtswechsel und Reparaturvorschläge verlangen eine explizite ID.
- Einzelbericht zeigt zusätzlich, in wie vielen Fassadennetzen und über wie viele Vertices die Gebäude-ID tatsächlich zugeordnet ist.
- Keine Gebäude-, Dach- oder Messdaten wurden verändert.
- Fassaden-/Dachgenerator wurde in dieser Version bewusst nicht geometrisch umgebaut: Ohne verlässliche Einzelprüfung wäre das eine nicht abgesicherte Änderung.
- Statische JavaScript-Prüfung und ZIP-Integrität sind geprüft; kein Browser-/WebGL- oder visueller Test.

Fassung V141 – Diagnose-Pruefer neu geordnet
============================================

- Die Diagnoseoberflaeche ist in Einzelgebaeude/Geometrie, Gesamtbestand/System,
  Sonderpruefungen und Komplettpruefung gegliedert.
- Doppelte Start-/Export-Schaltflaechen aus dem alten Diagnosepanel wurden entfernt.
- Die Komplettpruefung fuehrt alle automatischen Pruefpunkte sequenziell aus:
  Fassaden-Mesh-Gesamtpruefung, Grundriss-Topologie aller Gebaeude,
  Kantenanalyse, nicht-mannigfaltige Kanten, Dach-Screening,
  System/Performance und Regression-Inventur.
- Einzelpruefung, Grundrisspruefung, Topologie und Reparaturvorschlaege laufen
  automatisch fuer die Gebaeude 17524 und 18549. Eine zusaetzlich eingegebene
  Gebaeude-ID wird ebenfalls geprueft.
- Jeder Pruefschritt wird einzeln protokolliert. Nicht verfuegbare Daten (z.B.
  keine geladenen Dachkacheln) werden als "nicht_bewertbar" ausgewiesen.
- Die Pruefungen sind rein diagnostisch. Es werden keine Gebaeude-, Dach- oder
  Messdaten automatisch veraendert.
- Kameraperspektiven und pixelgenaue Sichtpruefung bleiben manuell und werden
  nicht als automatisch bestanden ausgewiesen.

V142 / NE-001 – PARALLELER NEUAUFBAU DER GEBAEUDE-ENGINE
======================================================

V141 bleibt als Bestands-Engine erhalten. NE-001 ist eine getrennte, additive
Entwicklungs-Engine. Originaldaten werden ausschliesslich lesend ueber eine
Datenbruecke angesprochen. Die neue Engine ersetzt keine Bestands-Meshes und
schreibt keine Geometrie in die produktive Hauptszene.

Erste implementierte Bausteine:
- Read-only V141-Datenbruecke mit defensiven Gebaeude-Kopien und Metadaten.
- Einheitlicher interner Gebaeudedatensatz mit unveraenderter Gebaeude-ID.
- Grundrissvalidator fuer doppelte Punkte, Nullkanten, Kreuzungen, T-Kontakte,
  kollineare Kontakte/Ueberlappungen und Flaecheninhalt.
- Experimenteller Fassaden-Kandidat aus validem Ring und Terrainhoehen.
- Kandidaten werden NICHT in die Hauptszene eingefuegt.
- Batchweiser Gesamtbestandsscan und JSON-Export im einklappbaren Panel.
- V141-Originalindex und Original-README unter legacy/V141 archiviert.
- Baseline-Pruefsummen unter reports/baseline.

Noch nicht freigegeben/umgesetzt:
- Dachgenerator und Dach-Wand-Verbindung.
- Vollstaendige Bedeutung aller Quellattribute ausser Traufhoehe.
- Visuelle Freigabe, Browser/WebGL-Lauf und Mobilgeraetetests.
- Produktive Umschaltung auf die neue Engine.
- Automatische Reparaturen (bleiben deaktiviert).

Siehe new-engine/README.md und new-engine/ROADMAP.md.
\n\nV142 NE-001 RELEASE-HINWEIS\n- Sichtbarer Versionsbanner: KANTON ZUG 3D · V142 · NE-001 PARALLELBETRIEB.\n- Der alte Diagnosebereich ist als Bestandsdiagnose V141 (Legacy) gekennzeichnet.\n- Das neue NE-001-Panel erscheint oben rechts und ist auf Mobilansichten leichter erreichbar.\n- Dieses ZIP muss als neue HTML-Spielversion auf itch.io hochgeladen werden; das Erstellen des ZIPs aktualisiert die veröffentlichte itch.io-Seite nicht automatisch.\n

V143 / NE-002: eigenstaendige, rein lesende Detailanalyse der 14 im NE-001-Bericht auffaelligen Grundrisse. NE-001 und die V141-Bestandsengine bleiben unveraendert. Keine automatische Reparatur und keine Szenenintegration. Details: new-engine/NE002-BERICHT.md; vollständiger JSON-Befund: new-engine/reports/NE002-Detailanalyse-14-Gebaeude.json. Versionsprotokoll: CHANGELOG-V143.md. Tests: node new-engine/tests/node-tests.js sowie node new-engine/tests/ne002-tests.js.

V144 – AUTOMATISCHE PRUEFENGINE / NE-003
=======================================
- Beim Laden startet nach Aktivierung der V141-Datenbruecke automatisch ein vollstaendiger, paketweiser Grundrissscan.
- Das Panel zeigt Fortschritt, gueltige/auffaellige Gebaeude und Befundzahlen.
- Prueflaeufe, Fehler, Reparaturkandidaten und Fingerprint-Baseline werden lokal in IndexedDB gespeichert (mit fluechtigem Fallback).
- JSON-Pruefbericht und CSV-Fehlerliste koennen direkt im Panel exportiert werden.
- Sichere Kandidatenkopien werden nur fuer exakt aufeinanderfolgende doppelte Punkte erstellt. Es wird nichts automatisch angewendet.
- Quelldaten, produktive Meshes und Hauptszene bleiben unveraendert.
- Browser-/WebGL-/Mobiltests sind in dieser Build-Umgebung nicht abgeschlossen; siehe new-engine/reports/V144-TESTERGEBNISSE.md.
- Installation und itch.io-Hinweise: INSTALLATION-V144.md.
