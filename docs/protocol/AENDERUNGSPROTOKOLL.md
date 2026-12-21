# ZUG3D – Änderungsprotokoll

Chronologische Liste der tatsächlichen Repository-Änderungen. Nur abgeschlossene Änderungen eintragen.

## Eintragsvorlage

### YYYY-MM-DD – Kurztitel
- Branch:
- Commit:
- Version:
- Dateien:
- Änderung:
- Begründung:
- Rückrollweg:
- Verifikation:

### 2026-12-21 – Mehrteilige Binärtransfer-Fixture und Dokumentation
- Branch: `work/zug3d`
- Commit: `c0d626128e816071581e57c59ee227370929a44b` (Fixture), Folgecommit (Dokumentation)
- Version: 7.4.0, ausschliesslich Transfer-Testdaten.
- Dateien: `docs/quality/fixtures/multipart-v1/`, Integrationsplan, Übergabe, Arbeits- und Änderungsprotokoll.
- Änderung: drei synthetische Binärteile und Hash-Manifest; Erfolgsnachweis ergänzt; versehentlich gelöschte historische Erstversuche aus Commit `d6b866208c66f816920a920d0011af58727de24e` wiederhergestellt.
- Rückrollweg: gezielt Fixture-/Dokumentationscommits revertieren (keine erzwungene Ref-Änderung); Ausgangsstand `ef0c33afdfd64c0302f8badebc495067c223ba1c`.
- Verifikation: 3/3 Teile, bytegleicher ZIP-Roundtrip, SHA-256 und ZIP-Integrität bestanden. Keine Originalgeometrie geändert.

### 2026-12-21 – Quellenfreigabe und Herkunftsbefunde dokumentieren
- Branch: `work/zug3d`
- Version: 7.4.0 (Referenz, nicht integriert)
- Dateien: Datenquellenregister, Datenmanifestprüfung, Übergabe, Arbeits-/Änderungsprotokoll, Fehlerregister.
- Änderung: ausdrückliche Freigabe, Produktdokumentation, offene Herkunft, 26 Blattkennungen und Wasserhöhenbefund protokolliert.
- Rückrollweg: diesen Dokumentationscommit gezielt revertieren (Ausgangscommit `b32566f95fec3f750a512664195bfd1deb5abbce`); keine Geometrie betroffen.
- Verifikation: statische Prüfung des Original-HTML und Repository-Inventar; Herkunft der Zusatzlayer weiterhin nicht nachgewiesen.


### 2026-12-21 – Nutzerfreigabe zur Regelentwicklung
- Branch: `work/zug3d`; Ausgangscommit: `dbb1568a56d3f78271c1088c2ec465d5b1bac1a7`.
- R-006, Sitzungsstart und Regelregister konsistent angepasst: selbstständige Regelergänzungen nur bei dokumentiertem konkretem Fehler, nachvollziehbarer Prävention und Überschneidungsprüfung; sonst ausdrückliche Freigabe.
- Anlass: Modellvorschlag wurde irrtümlich als verbindlicher Arbeitsablauf interpretiert. Keine verbindliche Modellwahl eingeführt.
- Nur Dokumentation; keine Geometrie-, HTML- oder Releaseänderung. Browser- und Mesh-Tests nicht ausgeführt.
- Nächster fachlicher Schritt unverändert: Layer-Herkunftsnachweise vervollständigen.


### 2026-12-21 – Workflow A: Quellenkatalog
- Branch: `work/zug3d`; Implementierungscommits `c21e7eb5b78e0a7cea069ff8971fd5c5b98d3bfa`, `75021af873cbd75a1be419ba59b29215ec121655`.
- Python-STAC-Abfrage der drei freigegebenen Produkte, GET-Paginierung, JSON/CSV, Fehlerstatus, keine Geometriedownloads. Suchrechteck 8.35,47.05,8.75,47.30 ist ein Suchbereich, keine amtliche Kantonsgrenze; Treffer sind Kandidaten, kein Herkunftsnachweis.
- Workflow manuell und bei Änderungen der beiden Implementierungsdateien auf Arbeitsbranch; erster Live-Test noch nicht bestätigt. Keine Browser-/Mesh-Tests oder Veröffentlichung.
- Nächster Schritt: Workflow-Ergebnis und Katalogartefakte prüfen; Kachelkennungen abgleichen.


### 2026-12-21 – Quellenprüfung bestanden / Pilotdownload
- Workflow A Run 50698628075, Commit `75021af873cbd75a1be419ba59b29215ec121655`, Erfolg; Syntax, Live-STAC und Artefakt-Upload bestanden. Artefakt 17395985102 lokal mit Python ZIP-Integrität und JSON-Auswertung geprüft; keine Katalogfehler.
- Gebäude 231 Items/589 Assets, Gelände 1956/7824, TLM 7/25; alle 26 bekannten Blattkennungen haben exakt einen 2025-GDB-ZIP-Kandidaten. Kein Nachweis der tatsächlichen V7.4.0-Quelldateien.
- Workflow B Pilot: ausschliesslich Blatt 1131-23 (2025), offizieller Kataloglink, 100 MiB Downloadlimit, ZIP-Prüfung und SHA-256, Artefaktaufbewahrung 7 Tage. Live-Test ausstehend; keine Geometrieintegration, kein Release.
