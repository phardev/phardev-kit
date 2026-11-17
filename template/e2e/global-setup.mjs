/**
 * Align LOGIN role passwords once before parallel setup projects (KIT-0015).
 * Password must already be set by playwright.config (e2eWebServerEnv).
 */
import { syncLoginPasswords } from "../.kit/scripts/db-test/sync-logins.mjs";

export default async function globalSetup() {
  if (!process.env.PHARDEV_DB_TEST_PASSWORD) {
    throw new Error(
      "e2e globalSetup: PHARDEV_DB_TEST_PASSWORD missing after config load",
    );
  }
  await syncLoginPasswords();
}
