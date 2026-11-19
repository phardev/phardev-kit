import { LOGIN } from "../../scripts/db-test-env.mjs";
import { connectionUrl } from "./db-test-url.mjs";
import { dockerDbRunning, psqlSuperDocker } from "./db-test-docker.mjs";
import { tcpAsLogin } from "./db-test-tcp.mjs";

/** @typedef {"migrator"|"app"|"lecture"|"auth"|"worker"|"ingest"} Carrier */

/** @type {Record<Carrier, string>} */
export const ROLE_FOR = {
  migrator: "migrator",
  app: "app",
  lecture: "lecture",
  auth: "auth_svc",
  worker: "worker",
  ingest: "ingest",
};

/**
 * postgres.js client as LOGIN carrier with SET ROLE (max 1 — role sticks).
 * @param {Carrier} carrier
 * @param {{ prepare?: boolean }} [options]
 */
export async function createCarrierDb(carrier, options = {}) {
  const login = LOGIN[carrier];
  const role = ROLE_FOR[carrier];
  if (!login || !role) throw new Error(`unknown carrier: ${carrier}`);
  const { createDb } = await import(
    "../../template/packages/db/src/client.ts"
  );
  const sql = createDb(connectionUrl(login), {
    max: 1,
    prepare: options.prepare ?? true,
  });
  await sql.unsafe(`SET ROLE ${role}`);
  return sql;
}

/** @param {Carrier} carrier @param {string} sqlText */
export async function psqlAs(carrier, sqlText) {
  const login = LOGIN[carrier];
  const role = ROLE_FOR[carrier];
  if (!login || !role) throw new Error(`unknown carrier: ${carrier}`);
  if (dockerDbRunning()) {
    return psqlSuperDocker(`
SET SESSION AUTHORIZATION ${login};
SET ROLE ${role};
${sqlText}
`);
  }
  return tcpAsLogin(login, role, sqlText);
}

/** @param {Carrier} carrier @param {string} sqlText */
export async function tryPsqlAs(carrier, sqlText) {
  try {
    const stdout = await psqlAs(carrier, sqlText);
    return { ok: true, error: "", stdout };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      stdout: "",
    };
  }
}
