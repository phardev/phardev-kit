-- Example tenant table for kit isolation tests (not shipped in generated empty app schema).
CREATE TABLE app.tenant_docs (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL,
  title text NOT NULL
);

ALTER TABLE app.tenant_docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.tenant_docs FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON app.tenant_docs
  AS PERMISSIVE
  FOR ALL
  TO public
  USING (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
  WITH CHECK (org_id = nullif(current_setting('app.org_id', true), '')::uuid);
