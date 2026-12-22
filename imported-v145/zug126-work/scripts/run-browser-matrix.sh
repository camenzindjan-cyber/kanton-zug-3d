#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Use the host Chromium only when explicitly available; Playwright's pinned
# browser binaries remain the default on developer machines and CI runners.
if [[ -z "${PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH:-}" && -x /usr/bin/chromium ]]; then
  export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
fi
python tests/browser/run_browser_matrix.py --browsers chromium,firefox,webkit --mobile --tablet
