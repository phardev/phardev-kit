-- Auth schema + dedicated carrier (Lot 4c, ADR-0005 / ADR-0006).
-- Privilege-carrier only: NOLOGIN (KIT-0012). Login users: disposable-test / infra.

CREATE ROLE auth_svc NOLOGIN NOBYPASSRLS;

CREATE SCHEMA auth AUTHORIZATION auth_svc;

REVOKE ALL ON SCHEMA auth FROM PUBLIC;

-- migrator creates objects then ownership moves to auth_svc (see 0002).
GRANT USAGE, CREATE ON SCHEMA auth TO migrator;

-- app / lecture: no USAGE on auth → cannot read password / TOTP / tokens.
-- REFERENCES on auth.organization granted after the table exists (0002).
