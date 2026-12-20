# ZUG3D – Geometrie-Regeln

## G-001 – Eine freigegebene Messquelle
ALWAYS genau eine ausdrücklich freigegebene Messquelle je geometrischem Datenbestand verwenden. Keine stillschweigende Kombination oder Ergänzung weiterer Messquellen.

## G-002 – Fehlende Objekte
NEVER fehlende Sonderobjekte mit fremden Messdaten, erfundenen Positionen, Höhen oder Geometrien ergänzen. Fehlende Objekte bleiben gekennzeichnet, bis eine Quelle freigegeben ist.

## G-003 – Geometrie unverändert halten
NEVER Messgeometrien zur optischen Verbesserung verschieben, skalieren, glätten oder anderweitig verändern. Diorama-Sockel, Beleuchtung, Materialien und Konturen müssen getrennt von Messgeometrie umgesetzt werden.

## G-004 – Herkunft dokumentieren
ALWAYS Datenquelle, Datenstand, Koordinatenreferenzsystem (CRS), Layer, Lizenz und Verarbeitungsschritte dokumentieren.

## G-005 – Geometrieprüfung
ALWAYS Prüfungen auf ungültige Polygone, Selbstüberschneidungen, offene Kanten, nicht-manifold Geometrie und unerwartete Positionsänderungen getrennt ausweisen. Keine Fehlerzahl ohne reproduzierbare Auswertung veröffentlichen.

## G-006 – Transformationen
Jede notwendige CRS-Transformation muss mit Quell-CRS, Ziel-CRS, Transformationsbibliothek/-version und Parametern dokumentiert und numerisch geprüft werden. Eine Transformation darf nicht als kosmetische Änderung ausgegeben werden.
