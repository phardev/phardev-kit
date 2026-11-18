import {
  connectionUrl as baseConnectionUrl,
} from "../../scripts/db-test-env.mjs";
import { getActiveDbName } from "./db-test-active.mjs";

/**
 * Connection URL honoring the per-file cloned database when active.
 * @param {string} user
 * @param {string} [database]
 * @param {string} [password]
 */
export function connectionUrl(user, database, password) {
  return baseConnectionUrl(user, database ?? getActiveDbName(), password);
}
