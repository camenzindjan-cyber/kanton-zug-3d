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
for required in index.html package.json; do
  [[ -s "$PROJECT_DIR/$required" ]] || { echo "Missing required file: $required" >&2; exit 1; }
done
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$STAGE/Kanton-Zug-3D-V$VERSION"
cp -a "$PROJECT_DIR/." "$STAGE/Kanton-Zug-3D-V$VERSION/"
# Remove the development-only V145 test banner from the distributable copy.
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
p.write_text(html, encoding="utf-8")
if "BROWSER- & RELEASE-TESTSYSTEM" in html or "<title>Kanton Zug 3D · V145" in html:
    raise SystemExit("Development branding remains in the distributable page.")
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
