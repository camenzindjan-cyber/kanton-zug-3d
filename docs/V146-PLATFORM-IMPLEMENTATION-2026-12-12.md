# V146+ implementation continuation – 2026-12-12

## Branch safety
Changes are on `work/v146-platform-foundation`; PR #6 remains open, draft and unmerged. `main` and V141 source files were not changed. The NE-003 adjustment is limited to the imported V145 working copy.

## Implemented in source
- Server-side OpenAI provider adapter with server-only API key, fixed HTTPS endpoint, timeout and JSON response validation.
- Agent executor with advisory output only; no shell, repository-write, deployment or geometry-repair capability.
- Expanded database adapter for sanitized task/audit/metric listing and metadata-only NE-003 building placeholders.
- Authenticated API routes for task submission, NE-003 reports and allowlisted metrics. Localhost binding by default, constant-time bearer-token comparison, request-size limits and security headers.
- Control Center with live DB/provider/task/audit/metric panels and token entered only for the current page session.
- PostGIS Compose service and credential template; placeholders only.
- Browser telemetry collector loaded by the NE-003 panel for navigation startup, JS heap where supported, FPS and full-scan duration; manual same-origin metric upload is available. Tile-loader metrics still require explicit tile-loader instrumentation.
- NE-003 bridge validates full-scan shape, engine/version, source-mutation flag and actual building IDs. It persists metadata/findings only.
- NE-003 audit runner now stores `rec.id` instead of the record array position in issue records.
- Added provider, API and NE-003 bridge tests.

## Actions diagnosis
Runner smoke-test run `48924534864` and platform test run `48924539518` both failed before any step started. Jobs have no runner assignment, no steps and no downloadable logs (BlobNotFound). This confirms that GitHub did not provide a usable runner for these attempts, but does not identify why. No test result is claimed.

## Outstanding external work
- PostGIS service has not been started; migration and live DB connection have not been run.
- GitHub Actions secrets cannot be configured through this connection. An administrator must set `ZUG_AI_API_KEY`, `ZUG_AI_MODEL`, `ZUG_CONTROL_TOKEN` and database/deployment credentials in the appropriate secret store.
- No AI API request has been made; no key was available.
- NE-003 panel export is not yet automatically wired to the report API; a trusted relay or authenticated same-origin bridge is required.
- Browser telemetry collector is loaded by the NE-003 panel and has manual authenticated metric upload; live metric ingestion has not been run. Tile-loader metrics still require app-specific instrumentation.
- No 21,573-building import, full NE-003 scan, browser matrix, release gate, snapshot restore, rollback execution, merge, release or itch.io publication has been performed.
- Branch protection remains an administrative task unavailable through the current GitHub connection.

## Validation status
Code and tests have been added, but the Actions jobs fail before the first step. No automated test pass/fail result is asserted. Treat this continuation as programmed but not dynamically tested.
## Itch.io-Prüferanzeige
- The itch packaging script injects an itch-only visibility rule into the staged release copy.
- The legacy V141 inspector, the NE-003 development panel and its reopen control are hidden by default and shown only while the existing map HUD menu is open (body.hud-offen).
- The rule is applied only to the staged ZIP copy; the development source and V141 engine files are not modified.
- Static source inspection confirms the map menu toggles body.hud-offen and both inspector roots exist. The package build and browser interaction could not be executed because GitHub Actions jobs were assigned no runner and returned no step logs.
