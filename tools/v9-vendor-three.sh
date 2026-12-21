#!/usr/bin/env bash
set -euo pipefail
root="${1:?package directory required}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
npm install --prefix "$tmp" --ignore-scripts --no-audit --no-fund --save-exact three@0.160.1
mkdir -p "$root/vendor/three/build" "$root/vendor/three/examples/jsm/controls"
cp "$tmp/node_modules/three/build/three.module.js" "$root/vendor/three/build/"
cp "$tmp/node_modules/three/examples/jsm/controls/OrbitControls.js" "$root/vendor/three/examples/jsm/controls/"
cp "$tmp/node_modules/three/LICENSE" "$root/vendor/three/"
python - "$root" <<'PY'
import sys
from pathlib import Path
p=Path(sys.argv[1])/'index.html'
s=p.read_text()
old='https://cdn.jsdelivr.net/npm/three@0.160.1/'
assert s.count(old)==2
p.write_text(s.replace(old,'./vendor/three/'))
PY
