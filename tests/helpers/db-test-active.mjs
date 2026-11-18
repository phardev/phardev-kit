import { DB_NAME } from "../../scripts/db-test-env.mjs";

/** @type {string | null} */
let activeFileDb = null;

/** @param {string} name */
export function setActiveFileDb(name) {
  activeFileDb = name;
}

export function clearActiveFileDb() {
  activeFileDb = null;
}

export function getActiveDbName() {
  return activeFileDb ?? process.env.PHARDEV_TEST_DB ?? DB_NAME;
}
