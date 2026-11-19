-- Worker may append audit rows for crypto.reencrypt_batch (#26).
-- Append-only: INSERT only (same posture as app).
GRANT INSERT ON TABLE audit.audit_log TO worker;
REVOKE UPDATE, DELETE ON TABLE audit.audit_log FROM worker;
