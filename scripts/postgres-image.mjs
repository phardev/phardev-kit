/**
 * Pinned disposable Postgres image (minor + digest).
 * Used by docker-compose.db-test.yml and CI (KIT-0015 / supply-chain).
 */
export const POSTGRES_IMAGE =
  "postgres:17.7@sha256:2006493727bd5277eece187319af1ef82b4cf82cf4fc1ed00da0775b646ac2a4";
