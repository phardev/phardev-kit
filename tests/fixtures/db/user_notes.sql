-- Per-user tenant table for kit app.user_id isolation tests.
CREATE TABLE app.user_notes (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL,
  user_id uuid NOT NULL,
  body text NOT NULL
);

ALTER TABLE app.user_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.user_notes FORCE ROW LEVEL SECURITY;

CREATE POLICY user_notes_isolation ON app.user_notes
  AS PERMISSIVE
  FOR ALL
  TO public
  USING (
    org_id = nullif(current_setting('app.org_id', true), '')::uuid
    AND user_id = nullif(current_setting('app.user_id', true), '')::uuid
  )
  WITH CHECK (
    org_id = nullif(current_setting('app.org_id', true), '')::uuid
    AND user_id = nullif(current_setting('app.user_id', true), '')::uuid
  );
