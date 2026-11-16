#!/usr/bin/env node
import { pathToFileURL } from "node:url";
export {
  applyMigrations,
  bootstrapDisposableDb,
  waitReady,
} from "../template/.kit/scripts/db-test/bootstrap.mjs";
import { bootstrapDisposableDb } from "../template/.kit/scripts/db-test/bootstrap.mjs";

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === entry) {
  bootstrapDisposableDb()
    .then(() => {
      console.log("db:test:bootstrap — roles and schemas ready");
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
