# V146+ P4/P5/P6 continuation – 2026-12-12

## Branch and safety
- Working branch: `work/v146-p4-p6-control-center`.
- Base: `work/v146-platform-foundation`; the existing root-level platform scaffold is retained.
- `main` is not changed. V141 source data and original geometries remain read-only.
- No automatic repair, production engine switch, merge or itch.io upload was performed.

## P4 – AI agents
The existing root `platform/agents/` implementation is retained: OpenAI provider adapter, agent roles/capability allowlist, coordinator and advisory executor. The API key is read only from server environment variables. The server does not return the key to the browser. The executor has no shell, repository-write, deployment or geometry-repair tools.

Required runtime configuration is documented in `platform/README.md` and `platform/.env.example`. No secrets were added to GitHub or source files. No provider request was made because runtime credentials and deployment are not configured.

## P5 – Control Center
The existing standalone dashboard in `platform/dashboard/` remains connected to the authenticated platform API and PostgreSQL/PostGIS adapter. It presents database health, provider configuration, task queue, audit reports and monitoring data.

The in-map NE-003 panel now also contains a compact Control Center section:
- NE-003/V141 adapter readiness and building count;
- local IndexedDB mode and browser telemetry buffer;
- platform health lookup at same-origin `/api/health` (reports unavailable when no same-origin backend exists);
- local task list with create, complete and delete actions.

The NE-003 IndexedDB store is upgraded from version 1 to version 2 with a `tasks` object store and a memory fallback. This is browser-local task storage; server-side agent tasks remain in PostgreSQL.

## P6 – NE-003
The existing NE-003 modules and V141 read-only bridge were reviewed. Script order in the map loads the legacy bridge before the NE-003 modules. The panel's API input initialization order was corrected. The panel is now appended to the existing `#hudPanel`, not to `document.body` as a floating overlay. On the itch.io map, it is therefore hidden until the user opens the HUD menu (☰); the Prüfer section itself remains expandable.

The existing manual authenticated upload to `/api/ne003/reports` is retained. The root API bridge accepts full-scan reports for source version 141 and persists report metadata/findings, not original geometry. No real full scan or report upload was run during this continuation.

## Tests and verification
- Added a Node test for local task storage and included it in the NE-003 core test command.
- Added a platform test workflow covering NE-003 core/syntax checks and root platform provider, agent, API, database-adapter and NE-003 bridge tests.
- GitHub Actions run #12 for the new core/Control Center workflow ended with `failure` before any job step started. The job reports zero steps and its log artifact is unavailable (`BlobNotFound`). No tests ran; no automated pass is claimed.
- No browser test, PostGIS migration, live DB connection, AI API request, real 21,573-building scan, ZIP build or physical-device test was executed.

## External setup still required
1. Provision PostGIS and apply `platform/database/migrations/001_initial.sql`.
2. Configure `DATABASE_URL`, `ZUG_AI_PROVIDER`, `ZUG_AI_API_KEY`, `ZUG_AI_MODEL` and `ZUG_CONTROL_TOKEN` in a server-side secret store.
3. Deploy the API behind an authenticated same-origin reverse proxy for map-panel uploads and health status.
4. Run the GitHub Actions workflows and inspect artifacts before release approval.
5. Keep itch.io upload manual until all release gates pass.
