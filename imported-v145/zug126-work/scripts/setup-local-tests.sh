#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
command -v node >/dev/null || { echo 'Node.js fehlt (empfohlen: 22.x).'; exit 1; }
command -v npm >/dev/null || { echo 'npm fehlt.'; exit 1; }
command -v python3 >/dev/null || { echo 'Python 3 fehlt (empfohlen: 3.12+).'; exit 1; }
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements-test.txt
python -m playwright install chromium firefox webkit
npm install --package-lock-only --ignore-scripts
printf '\nSetup abgeschlossen. Danach: npm run test:local\n'
