import { defineConfig } from "drizzle-kit";
import { requireDatabaseUrl } from "./src/require-database-url.ts";

/**
 * Credentials are resolved lazily when drizzle-kit reads `url` (migrate/push),
 * not at module import — so lint/typecheck can load this file without DATABASE_URL.
 *
 * Kit tables: `./src/schema.ts`. Project tables: `./src/schema/index.ts` (zone projet).
 */
export default defineConfig({
  schema: ["./src/schema.ts", "./src/schema/index.ts"],
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: {
    get url() {
      return requireDatabaseUrl();
    },
  },
  strict: true,
  verbose: true,
});
