#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p artifacts
# Browser runner (tests/browser/run_browser_matrix.py) is called via npm run test:local:browser.
npm run test:local:core 2>&1 | tee artifacts/release-gate-core.log
npm run test:local:browser 2>&1 | tee artifacts/release-gate-browser.log
printf '\nRELEASE GATE PASSED. No deployment performed.\n' | tee artifacts/release-gate-result.log
