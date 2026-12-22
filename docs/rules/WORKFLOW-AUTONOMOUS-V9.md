# Workflow-Regeln für selbstständige Arbeitsphasen
- Ein Auftrag: mehrere abhängige kleine Schritte bearbeiten; Tests unmittelbar nach jeder Änderung. Bei grünen, belegten Gates automatisch zum nächsten sicheren Schritt.
- Nutzer nur für neue Datenquellen, Konflikte, wichtige Produktentscheidungen, echte Gerätetests oder Veröffentlichung fragen. Android zurückgestellt.
- GitHub-Arbeitsbranch work/zug3d-v9, main und funktionierende Rückfallversionen unverändert. Keine Routine-Test-ZIP beim Nutzer verlangen, wenn Runtime unverändert.
- Datenprüfungen einmal auf eindeutig gepinnten Originalartefakten ausführen und resultierende Nachweise wiederverwenden; Hash-Abgleich statt mehrfacher Downloads. Nur relevante Checks per Pfadtrigger, keine Release-Freigabe bei unvollständiger Abdeckung.
- Optimierung: Rohdaten-Artefakt V9.23-B (rund 210 MB) hat 30 Tage Aufbewahrung. Ein dauerhaftes, unveränderliches Datenarchiv mit SHA256-Manifest und getrennten Laufzeit-Builds ist empfohlen. Noch nicht eingerichtet; Ziel/Speicherentscheidung vor kostenpflichtiger oder öffentlicher Speicherung.
- Optimierung: Kantonsgrenze und Katalog-Footprints vor massenhaften Downloads. Terrain nur für tatsächlichen Umfang plus dokumentierten Rand; 2026-Lücken nicht durch ungeprüfte andere Jahrgänge füllen.
- Statussnapshot je Arbeitspaket dauerhaft in Repository, kompakter Sammelbericht statt jeder Zwischenversion. Fortschritt nur aufgrund realer ausgeführter Prüfungen; Geometrie- und Release-Gates getrennt halten.
