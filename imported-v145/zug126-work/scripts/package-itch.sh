#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUTPUT_DIR="${1:-$PROJECT_DIR/../../release-output}"
OUTPUT_DIR="$(mkdir -p "$OUTPUT_DIR" && cd "$OUTPUT_DIR" && pwd)"
VERSION="$(node -p "require('$PROJECT_DIR/package.json').version")"
if [[ "$VERSION" != "146.0.0" ]]; then
  echo "Expected release version 146.0.0, got $VERSION" >&2
  exit 1
fi
for required in index.html package.json new-engine/ui/dev-panel.js; do
  [[ -s "$PROJECT_DIR/$required" ]] || { echo "Missing required file: $required" >&2; exit 1; }
done
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$STAGE/Kanton-Zug-3D-V$VERSION"
cp -a "$PROJECT_DIR/." "$STAGE/Kanton-Zug-3D-V$VERSION/"
# Apply itch-only presentation changes to the staged copy. The development
# checkout and the V141 source remain unchanged.
python3 - "$STAGE/Kanton-Zug-3D-V$VERSION/index.html" <<'PY'
import re, sys
from pathlib import Path
p = Path(sys.argv[1])
html = p.read_text(encoding="utf-8")
html, removed = re.subn(r'<div id="zug-v142-release-banner"[^>]*>.*?</div>', '', html, count=1, flags=re.S)
if removed != 1:
    raise SystemExit("Expected development banner was not found; refusing to package an unreviewed page.")
html = html.replace(
    "<title>Kanton Zug 3D · V145 Browser- & Release-Testsystem</title>",
    "<title>Kanton Zug 3D · V146</title>",
    1,
)
if 'id="k_ebenen"' not in html or 'id="zug128-diagnose"' not in html:
    raise SystemExit("Expected map menu or legacy inspector was not found; refusing to package.")
if 'id="zug-itch-inspector-visibility"' in html:
    raise SystemExit("Itch inspector visibility patch already exists; refusing duplicate injection.")
style = """
<style id="zug-itch-inspector-visibility">
/* itch build: show diagnostics only while the map HUD menu is open */
#zug128-diagnose, #zug-new-engine-panel, #zug128-open { display:none !important; }
body.hud-offen #zug128-diagnose,
body.hud-offen #zug-new-engine-panel,
body.hud-offen #zug128-open { display:block !important; }
</style>
"""
html = html.replace("</head>", style + "\\n</head>", 1)
if "zug-itch-inspector-visibility" not in html:
    raise SystemExit("Could not install itch inspector visibility rules.")
if "BROWSER- & RELEASE-TESTSYSTEM" in html or "<title>Kanton Zug 3D · V145" in html:
    raise SystemExit("Development branding remains in the distributable page.")
p.write_text(html, encoding="utf-8")
PY
rm -rf "$STAGE/Kanton-Zug-3D-V$VERSION/node_modules" "$STAGE/Kanton-Zug-3D-V$VERSION/.venv" "$STAGE/Kanton-Zug-3D-V$VERSION/__pycache__" "$STAGE/Kanton-Zug-3D-V$VERSION/test-results" "$STAGE/Kanton-Zug-3D-V$VERSION/playwright-report"
rm -rf "$STAGE/Kanton-Zug-3D-V$VERSION/artifacts/browser" "$STAGE/Kanton-Zug-3D-V$VERSION/artifacts/ci"
cat > "$STAGE/Kanton-Zug-3D-V$VERSION/START-HERE-ITCH.txt" <<'EOF'
KANTON ZUG 3D – V146

Start:
1. Entpacke das ZIP vollständig.
2. Öffne index.html über einen lokalen Webserver oder lade das ZIP als HTML-Spiel auf itch.io hoch.
3. Verwende für lokale Tests z. B. Python: python -m http.server 8000
4. Rufe http://127.0.0.1:8000/ auf.

Prüfer:
Die Diagnose- und NE-003-Prüferfenster sind in der itch-Ausgabe standardmässig ausgeblendet.
Sie erscheinen nur, solange das Kartenmenü (☰) geöffnet ist.

Hinweis:
Die Browser-/WebGL-Freigabe gilt nur dann als bestanden, wenn der zugehörige GitHub-Actions-Release-Workflow erfolgreich abgeschlossen wurde.
EOF
cat > "$STAGE/Kanton-Zug-3D-V$VERSION/RELEASE-MANIFEST.txt" <<EOF
product=Kanton Zug 3D
version=$VERSION
entrypoint=index.html
package_type=itch.io HTML5 ZIP
built_at_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF
(
  cd "$STAGE/Kanton-Zug-3D-V$VERSION"
  zip -qr "$OUTPUT_DIR/Kanton-Zug-3D-V$VERSION-itch.zip" .
)
unzip -t "$OUTPUT_DIR/Kanton-Zug-3D-V$VERSION-itch.zip"
# itch.io HTML5 expects index.html at the archive root, not one folder below.
unzip -Z1 "$OUTPUT_DIR/Kanton-Zug-3D-V$VERSION-itch.zip" | grep -Fx "index.html"
echo "PACKAGE_CREATED=$OUTPUT_DIR/Kanton-Zug-3D-V$VERSION-itch.zip"
