-- Two-factor tables/columns (Better Auth twoFactor plugin).

ALTER TABLE auth."user"
  ADD COLUMN two_factor_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE auth.two_factor (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth."user"(id) ON DELETE CASCADE,
  secret text NOT NULL,
  backup_codes text NOT NULL,
  verified boolean NOT NULL DEFAULT true,
  failed_verification_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz
);

ALTER TABLE auth.two_factor OWNER TO auth_svc;
