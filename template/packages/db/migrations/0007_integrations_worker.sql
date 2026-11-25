-- Lot 6 — integration engine roles + tables (ADR-0005 / ADR-0022 / ADR-0007).
-- Privilege-carriers only: NOLOGIN, no BYPASSRLS (KIT-0012).
-- Roles are cluster-wide: CREATE must be idempotent (#86).

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'worker') THEN
    CREATE ROLE worker NOLOGIN NOBYPASSRLS;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ingest') THEN
    CREATE ROLE ingest NOLOGIN NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA app TO worker;
GRANT USAGE ON SCHEMA app TO ingest;
GRANT USAGE ON SCHEMA analytics TO worker;
GRANT USAGE ON SCHEMA import TO worker;
GRANT USAGE ON SCHEMA audit TO worker;

-- No USAGE/SELECT on auth for app/worker (Lot 4c). FK checks use the
-- referenced table owner's rights; only migrator needs REFERENCES to create FKs.

-- Future analytics tables: worker is the writer (bootstrap deferred this to Lot 6).
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA analytics
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO worker;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA analytics
  GRANT USAGE, SELECT ON SEQUENCES TO worker;

-- ---------------------------------------------------------------------------
-- app.outbox
-- ---------------------------------------------------------------------------
CREATE TABLE app.outbox (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL REFERENCES auth.organization (id) ON DELETE RESTRICT,
  service text NOT NULL,
  operation text NOT NULL,
  payload text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  processing_until timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT outbox_status_check CHECK (
    status IN ('pending', 'processing', 'sent', 'dead')
  ),
  CONSTRAINT outbox_attempts_nonneg CHECK (attempts >= 0)
);

ALTER TABLE app.outbox OWNER TO migrator;

CREATE INDEX outbox_poll_idx ON app.outbox (status, next_attempt_at);
CREATE INDEX outbox_org_idx ON app.outbox (org_id);

ALTER TABLE app.outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.outbox FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON app.outbox
  AS PERMISSIVE FOR ALL TO public
  USING (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (org_id = nullif(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY worker_outbox_all ON app.outbox
  AS PERMISSIVE FOR ALL TO worker
  USING (true) WITH CHECK (true);

-- Explicit grants: migrations run as superuser then OWNER TO migrator
-- (DEFAULT PRIVILEGES for migrator only apply when migrator creates the table).
GRANT SELECT, INSERT ON TABLE app.outbox TO app;
GRANT SELECT ON TABLE app.outbox TO lecture;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE app.outbox TO worker;

-- ---------------------------------------------------------------------------
-- app.inbound_event
-- ---------------------------------------------------------------------------
CREATE TABLE app.inbound_event (
  id uuid PRIMARY KEY,
  org_id uuid REFERENCES auth.organization (id) ON DELETE RESTRICT,
  service text NOT NULL,
  external_event_key text NOT NULL,
  raw_body text NOT NULL,
  headers jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'received',
  provider_timestamp timestamptz,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inbound_event_status_check CHECK (
    status IN ('received', 'processed', 'failed')
  ),
  CONSTRAINT inbound_event_service_ext_unique UNIQUE (service, external_event_key)
);

ALTER TABLE app.inbound_event OWNER TO migrator;

CREATE INDEX inbound_event_poll_idx ON app.inbound_event (status, received_at);
CREATE INDEX inbound_event_org_idx ON app.inbound_event (org_id);

ALTER TABLE app.inbound_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.inbound_event FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON app.inbound_event
  AS PERMISSIVE FOR ALL TO public
  USING (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (org_id = nullif(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY worker_inbound_all ON app.inbound_event
  AS PERMISSIVE FOR ALL TO worker
  USING (true) WITH CHECK (true);

CREATE POLICY ingest_inbound_insert ON app.inbound_event
  AS PERMISSIVE FOR INSERT TO ingest
  WITH CHECK (true);

REVOKE ALL ON TABLE app.inbound_event FROM app;
GRANT SELECT ON TABLE app.inbound_event TO app;
GRANT SELECT ON TABLE app.inbound_event TO lecture;
GRANT INSERT ON TABLE app.inbound_event TO ingest;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE app.inbound_event TO worker;

-- ---------------------------------------------------------------------------
-- app.external_ref
-- ---------------------------------------------------------------------------
CREATE TABLE app.external_ref (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL REFERENCES auth.organization (id) ON DELETE RESTRICT,
  service text NOT NULL,
  local_kind text NOT NULL,
  local_key uuid NOT NULL,
  external_ref text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT external_ref_ext_unique UNIQUE (org_id, service, external_ref),
  CONSTRAINT external_ref_local_unique UNIQUE (org_id, service, local_kind, local_key)
);

ALTER TABLE app.external_ref OWNER TO migrator;

CREATE INDEX external_ref_org_idx ON app.external_ref (org_id);

ALTER TABLE app.external_ref ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.external_ref FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON app.external_ref
  AS PERMISSIVE FOR ALL TO public
  USING (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (org_id = nullif(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY worker_external_ref_all ON app.external_ref
  AS PERMISSIVE FOR ALL TO worker
  USING (true) WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE app.external_ref TO app;
GRANT SELECT ON TABLE app.external_ref TO lecture;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE app.external_ref TO worker;

-- ---------------------------------------------------------------------------
-- app.sync_cursor
-- ---------------------------------------------------------------------------
CREATE TABLE app.sync_cursor (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL REFERENCES auth.organization (id) ON DELETE RESTRICT,
  service text NOT NULL,
  cursor text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sync_cursor_org_service_unique UNIQUE (org_id, service)
);

ALTER TABLE app.sync_cursor OWNER TO migrator;

ALTER TABLE app.sync_cursor ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.sync_cursor FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON app.sync_cursor
  AS PERMISSIVE FOR ALL TO public
  USING (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (org_id = nullif(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY worker_sync_cursor_all ON app.sync_cursor
  AS PERMISSIVE FOR ALL TO worker
  USING (true) WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE app.sync_cursor TO app;
GRANT SELECT ON TABLE app.sync_cursor TO lecture;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE app.sync_cursor TO worker;

-- ---------------------------------------------------------------------------
-- analytics.worker_run — minimal write target for privilege tests
-- ---------------------------------------------------------------------------
CREATE TABLE analytics.worker_run (
  id uuid PRIMARY KEY,
  ran_at timestamptz NOT NULL DEFAULT now(),
  note text NOT NULL DEFAULT ''
);

ALTER TABLE analytics.worker_run OWNER TO migrator;

GRANT SELECT ON TABLE analytics.worker_run TO app;
GRANT SELECT ON TABLE analytics.worker_run TO lecture;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE analytics.worker_run TO worker;
