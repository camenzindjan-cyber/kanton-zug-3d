# V146+ platform foundation

## Local PostGIS setup
1. Copy `.env.example` to `.env` and set unique strong values.
2. Start PostGIS: `docker compose --env-file .env -f docker-compose.yml up -d`.
3. Install dependencies: `npm install` (the initial platform scaffold does not yet include a lockfile).
4. Apply `database/migrations/001_initial.sql` with a PostgreSQL client.
5. Load environment values and start the API: `set -a && . ./.env && set +a && npm start`. It binds to 127.0.0.1 by default.

A GitHub commit does not provision a database. A running PostGIS instance and successful migration are required.

## AI provider and secrets
The provider adapter runs server-side only. Set `ZUG_AI_PROVIDER=openai`, `ZUG_AI_MODEL`, and `ZUG_AI_API_KEY` in a secret manager or local environment. Never place keys in HTML, browser storage, task input, logs, or source control. Without a key and model, agent task submission returns 503. The executor has no shell, repository-write, deployment, or geometry-repair tools. Model output is advisory JSON and requires human review.

A repository administrator must configure Actions/deployment secrets separately. The connected GitHub integration cannot read or write repository secrets.

## API
- `GET /api/health`: PostGIS and provider configuration.
- `GET /api/overview`: sanitized task, audit and metric summaries.
- `POST /api/tasks`: authenticated agent task submission.
- `POST /api/ne003/reports`: authenticated NE-003 report persistence.
- `POST /api/metrics`: authenticated allowlisted telemetry ingestion.

Protected routes require `Authorization: Bearer $ZUG_CONTROL_TOKEN`. The API binds to localhost by default and has no CORS. Use an authenticated reverse proxy before remote access.

## NE-003
The bridge accepts only full-scan reports with `engine: NE-003` and `sourceVersion: 141`. It stores audit metadata and findings only. Metadata-only building placeholders satisfy the relational foreign key; source geometry and V141 attributes are not imported. Reports declaring source mutation are rejected.

The NE-003 browser panel now includes an authenticated full-scan upload control. It only accepts a completed NE-003 full scan for V141 and only sends to the same-origin `/api/ne003/reports` path. Deploy the platform API behind the same-origin reverse proxy before using it; no cross-origin token forwarding is allowed. The audit runner's finding ID now uses the actual source record ID, not its array position.

## Monitoring
The browser collector is loaded by the NE-003 panel and measures navigation startup, JS heap where supported, FPS and full-scan duration. Tile-load durations/counts require explicit calls from the map's tile loader. The panel buffers metrics in memory and offers a manual same-origin authenticated upload; the token is typed for that session and is not stored in source or browser storage.
