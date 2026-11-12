-- Append-only audit journal (ADR-0008). Owned by migrator.
-- app: INSERT only; lecture: SELECT; no UPDATE/DELETE for app.

CREATE TABLE audit.audit_log (
  id uuid PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  actor_user_id uuid,
  actor_org_id uuid,
  action text NOT NULL,
  result text NOT NULL,
  resource text,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT audit_log_resource_format CHECK (
    resource IS NULL
    OR resource ~ '^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*(\.[a-z_][a-z0-9_]*)?$'
  )
);

ALTER TABLE audit.audit_log OWNER TO migrator;

GRANT INSERT ON TABLE audit.audit_log TO app;
GRANT SELECT ON TABLE audit.audit_log TO lecture;
REVOKE UPDATE, DELETE ON TABLE audit.audit_log FROM app;
REVOKE ALL ON TABLE audit.audit_log FROM PUBLIC;

CREATE INDEX audit_log_occurred_at_idx ON audit.audit_log (occurred_at DESC);
