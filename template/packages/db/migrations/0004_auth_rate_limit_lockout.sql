-- Rate limit (Better Auth database storage) + login lockout (kit, no admin plugin).

CREATE TABLE auth.rate_limit (
  id uuid PRIMARY KEY,
  key text NOT NULL UNIQUE,
  count integer NOT NULL,
  last_request bigint NOT NULL
);

CREATE TABLE auth.login_lockout (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  failure_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE auth.rate_limit OWNER TO auth_svc;
ALTER TABLE auth.login_lockout OWNER TO auth_svc;
