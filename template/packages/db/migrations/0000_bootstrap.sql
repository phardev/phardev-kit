-- Bootstrap phardev-kit (ADR-0004, ADR-0005, ADR-0007, ADR-0008)
-- Privilege-carrier roles only: NOLOGIN, no passwords (KIT-0012).
-- Login users are created by disposable-test scripts or by infra (Lot 8).
-- Roles are cluster-wide: CREATE must be idempotent (#86 / kit-proposal 012).

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'migrator') THEN
    CREATE ROLE migrator NOLOGIN;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app') THEN
    CREATE ROLE app NOLOGIN NOBYPASSRLS;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'lecture') THEN
    CREATE ROLE lecture NOLOGIN;
  END IF;
END $$;

CREATE SCHEMA app AUTHORIZATION migrator;
CREATE SCHEMA ref AUTHORIZATION migrator;
CREATE SCHEMA import AUTHORIZATION migrator;
CREATE SCHEMA analytics AUTHORIZATION migrator;
CREATE SCHEMA audit AUTHORIZATION migrator;

REVOKE ALL ON SCHEMA public FROM PUBLIC;

GRANT USAGE ON SCHEMA app, ref, import, analytics, audit TO app;
GRANT USAGE ON SCHEMA app, ref, import, analytics, audit TO lecture;

-- Future tables created by migrator inherit minimal grants (ADR-0007 / ADR-0008).
-- app schema: full DML for app; SELECT for lecture
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA app
  GRANT SELECT ON TABLES TO lecture;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO lecture;

-- ref: read-only for app and lecture
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA ref
  GRANT SELECT ON TABLES TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA ref
  GRANT SELECT ON TABLES TO lecture;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA ref
  GRANT USAGE, SELECT ON SEQUENCES TO lecture;

-- import: DML for app (raw imports); SELECT for lecture
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA import
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA import
  GRANT SELECT ON TABLES TO lecture;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA import
  GRANT USAGE, SELECT ON SEQUENCES TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA import
  GRANT USAGE, SELECT ON SEQUENCES TO lecture;

-- analytics: SELECT only for app (dedicated writer role deferred to Lot 6)
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA analytics
  GRANT SELECT ON TABLES TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA analytics
  GRANT SELECT ON TABLES TO lecture;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA analytics
  GRANT USAGE, SELECT ON SEQUENCES TO lecture;

-- audit: append-only for app (INSERT); SELECT for lecture; no UPDATE/DELETE for app
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA audit
  GRANT INSERT ON TABLES TO app;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA audit
  GRANT SELECT ON TABLES TO lecture;
