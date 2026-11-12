-- Auth tables (Better Auth core + organization). Owned by auth_svc.
-- Applied as superuser on disposable/CI bootstrap (same as 0000).

CREATE TABLE auth."user" (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  email_verified boolean NOT NULL DEFAULT false,
  image text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE auth.organization (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo text,
  metadata text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE auth.session (
  id uuid PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  ip_address text,
  user_agent text,
  user_id uuid NOT NULL REFERENCES auth."user"(id) ON DELETE CASCADE,
  active_organization_id uuid REFERENCES auth.organization(id) ON DELETE SET NULL
);

CREATE TABLE auth.account (
  id uuid PRIMARY KEY,
  account_key text NOT NULL,
  provider_key text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth."user"(id) ON DELETE CASCADE,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  scope text,
  password text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE auth.verification (
  id uuid PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE auth.member (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES auth.organization(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth."user"(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE TABLE auth.invitation (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES auth.organization(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  expires_at timestamptz NOT NULL,
  inviter_id uuid NOT NULL REFERENCES auth."user"(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE auth."user" OWNER TO auth_svc;
ALTER TABLE auth.organization OWNER TO auth_svc;
ALTER TABLE auth.session OWNER TO auth_svc;
ALTER TABLE auth.account OWNER TO auth_svc;
ALTER TABLE auth.verification OWNER TO auth_svc;
ALTER TABLE auth.member OWNER TO auth_svc;
ALTER TABLE auth.invitation OWNER TO auth_svc;

-- FK targets for app.org_id (migrator creates app tables).
GRANT REFERENCES ON TABLE auth.organization TO migrator;
