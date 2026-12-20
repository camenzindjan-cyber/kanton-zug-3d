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
