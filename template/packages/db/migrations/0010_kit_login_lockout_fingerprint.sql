-- 0010_kit_login_lockout_fingerprint (#97 / kit-proposal 023)
-- Forward-only: replace plaintext email key with HMAC subject fingerprint.
-- Lockout rows are ephemeral; recreate table (no data migration).

DROP TABLE IF EXISTS auth.login_lockout;

CREATE TABLE auth.login_lockout (
  id uuid PRIMARY KEY,
  subject_fingerprint text NOT NULL,
  failure_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT login_lockout_subject_fingerprint_key UNIQUE (subject_fingerprint)
);

ALTER TABLE auth.login_lockout OWNER TO auth_svc;

CREATE INDEX login_lockout_updated_at_idx ON auth.login_lockout (updated_at);
