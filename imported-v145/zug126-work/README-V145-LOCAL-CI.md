# Kanton Zug 3D V145 – Local + GitHub Actions test setup

V145 includes a repeatable local test setup and a GitHub Actions browser matrix. The Actions workflow must be pushed to a real GitHub repository before it can run.

## Quick start
1. Install Node.js 22.x and Python 3.12+.
2. Run `bash scripts/setup-local-tests.sh` (Windows: `scripts/setup-local-tests.ps1`).
3. Run `npm run test:local:core` for geometry, regression, stress and JS syntax tests.
4. Run `npm run test:local:browser` for Chromium/Firefox/WebKit plus Chromium smartphone and tablet touch profiles.
5. Run `npm run test:local` for the complete local suite.

`npm run serve` hosts the project at `http://127.0.0.1:8000/`. The Playwright runner starts its own temporary HTTP server for automated browser runs.

## GitHub Actions
`.github/workflows/browser-release-gate.yml` installs Playwright with Chromium, Firefox and WebKit on `ubuntu-latest`, runs all core tests and the desktop/mobile/tablet browser matrix, then uploads screenshots and JSON/log artifacts. The release gate fails if required checks fail. There is no deployment step and no itch.io upload.

See `INSTALLATION-V145-LOCAL-CI.md` for setup and first push instructions.

## Verified environment limitations
- Local HTTP server probe: HTTP 200.
- Managed Chromium policy contains `URLBlocklist: ["*"]`; navigation to loopback URLs is blocked with `ERR_BLOCKED_BY_ADMINISTRATOR`.
- Playwright Firefox/WebKit binaries are not present. Download attempts failed due to DNS/network restriction (`EAI_AGAIN`).
- The current working directory has no Git metadata or configured remote. GitHub Actions is configured but has not been executed.
- No real browser rendering, WebGL, FPS, memory, or touch test is claimed as passed.
