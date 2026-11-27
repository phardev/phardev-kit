-- Kit-proposal 022 / #96 — transaction_timeout PG17+ (forward-only).
-- Aborts the whole transaction before the JS action race (actionMs − 2s).
-- Postgres < 17 is unsupported: this statement fails closed at migrate.
-- Login disposable roles (kit_*): mirrored in db-test bootstrap after CREATE ROLE.
ALTER ROLE app SET transaction_timeout = '28s';--> statement-breakpoint
ALTER ROLE auth_svc SET transaction_timeout = '28s';--> statement-breakpoint
ALTER ROLE worker SET transaction_timeout = '298s';
