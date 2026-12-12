# ZUG 3D Platform Foundation

Additive V146+ platform layer, isolated from the existing browser application and NE-003 engine.

- database/migrations: PostgreSQL/PostGIS schema.
- database/adapter.js: parameterized adapter using an injected pg Pool.
- agents/roles.js: constrained agent role registry.
- agents/coordinator.js: persistent task coordinator with injected executor.
- api: optional HTTP health and task API.
- dashboard: static Control Center starter.
- tests: dependency-free Node tests with mocks.

Run tests with npm test from this directory. Optional database service requires pg installation, a provisioned PostGIS database, migrations and DATABASE_URL. Never commit credentials.

AI execution status: the coordinator requires an explicitly injected executor. No model vendor, API key or external runtime is configured. Without that adapter, tasks cannot be executed by an AI model. Agent roles are policy metadata, not proof of autonomous AI operation.

Safety: no write access to main or V141; no arbitrary shell execution; repair candidates remain proposals; human review remains required for merges and releases.
