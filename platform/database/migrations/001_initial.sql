BEGIN;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE IF NOT EXISTS platform_schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS buildings (
 building_id text PRIMARY KEY, source_version integer NOT NULL DEFAULT 141,
 municipality text NOT NULL DEFAULT 'Zug', source_fingerprint text,
 source_attributes jsonb NOT NULL DEFAULT '{}'::jsonb, source_flags jsonb NOT NULL DEFAULT '{}'::jsonb,
 imported_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS building_geometries (
 building_id text NOT NULL REFERENCES buildings(building_id) ON DELETE RESTRICT,
 geometry_kind text NOT NULL CHECK (geometry_kind IN ('footprint','facade','roof','terrain_reference')),
 geometry geometry(Geometry), source_srid integer, geometry_fingerprint text,
 properties jsonb NOT NULL DEFAULT '{}'::jsonb, captured_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (building_id, geometry_kind)
);
CREATE INDEX IF NOT EXISTS building_geometries_gix ON building_geometries USING gist (geometry);
CREATE INDEX IF NOT EXISTS buildings_municipality_idx ON buildings (municipality);
CREATE TABLE IF NOT EXISTS audit_runs (
 run_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), engine text NOT NULL, engine_version text NOT NULL,
 source_version integer NOT NULL, commit_sha text,
 status text NOT NULL CHECK (status IN ('queued','running','passed','failed','cancelled')),
 started_at timestamptz, completed_at timestamptz, summary jsonb NOT NULL DEFAULT '{}'::jsonb,
 report_uri text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS geometry_findings (
 finding_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 run_id uuid NOT NULL REFERENCES audit_runs(run_id) ON DELETE CASCADE,
 building_id text REFERENCES buildings(building_id) ON DELETE RESTRICT,
 severity text NOT NULL CHECK (severity IN ('info','warning','error','critical')),
 finding_code text NOT NULL, message text NOT NULL, details jsonb NOT NULL DEFAULT '{}'::jsonb,
 resolved_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS geometry_findings_building_idx ON geometry_findings (building_id, created_at DESC);
CREATE TABLE IF NOT EXISTS source_fingerprints (
 building_id text NOT NULL REFERENCES buildings(building_id) ON DELETE RESTRICT,
 source_version integer NOT NULL, fingerprint text NOT NULL, observed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (building_id, source_version, fingerprint)
);
CREATE TABLE IF NOT EXISTS repair_candidates (
 candidate_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 building_id text NOT NULL REFERENCES buildings(building_id) ON DELETE RESTRICT,
 finding_id uuid REFERENCES geometry_findings(finding_id) ON DELETE RESTRICT,
 proposed_by text NOT NULL, status text NOT NULL DEFAULT 'proposed'
 CHECK (status IN ('proposed','validated','rejected','approved','applied')),
 source_fingerprint text NOT NULL, proposal jsonb NOT NULL, validation jsonb NOT NULL DEFAULT '{}'::jsonb,
 approved_by text, approved_at timestamptz, applied_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (status <> 'applied' OR approved_at IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS agent_tasks (
 task_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), role text NOT NULL, task_type text NOT NULL,
 status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','claimed','running','succeeded','failed','cancelled')),
 priority integer NOT NULL DEFAULT 100, input jsonb NOT NULL DEFAULT '{}'::jsonb, result jsonb, error text,
 requested_capabilities text[] NOT NULL DEFAULT '{}', attempt integer NOT NULL DEFAULT 0,
 max_attempts integer NOT NULL DEFAULT 2, claimed_by text, created_at timestamptz NOT NULL DEFAULT now(),
 started_at timestamptz, completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS agent_tasks_queue_idx ON agent_tasks (status, priority, created_at);
CREATE TABLE IF NOT EXISTS performance_metrics (
 metric_id bigserial PRIMARY KEY, build_version text NOT NULL, commit_sha text,
 browser text, device_profile text, metric_name text NOT NULL, metric_value double precision NOT NULL,
 unit text NOT NULL, dimensions jsonb NOT NULL DEFAULT '{}'::jsonb, recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS performance_metrics_lookup_idx ON performance_metrics (metric_name, recorded_at DESC);
INSERT INTO platform_schema_migrations(version) VALUES ('001_initial') ON CONFLICT (version) DO NOTHING;
COMMIT;
