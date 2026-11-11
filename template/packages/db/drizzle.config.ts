import { defineConfig } from "drizzle-kit";
import { requireDatabaseUrl } from "./src/require-database-url.ts";

export default defineConfig({
  schema: "./src/schema.ts",
  out: "./migrations",
  dialect: "postgresql",
  // Connection is supplied by the environment / Lot 8 infra — never hardcode.
  dbCredentials: {
    url: requireDatabaseUrl(),
  },
  strict: true,
  verbose: true,
});
