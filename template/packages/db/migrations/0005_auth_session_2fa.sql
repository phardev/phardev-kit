-- Session-level 2FA verification stamp (Lot 4c review).

ALTER TABLE auth.session
  ADD COLUMN two_factor_verified_at timestamptz;
