#!/usr/bin/env node
import { runDbTestUp } from "../template/.kit/scripts/db-test/up.mjs";

runDbTestUp().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
