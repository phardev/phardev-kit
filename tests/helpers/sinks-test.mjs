import {
  createLocalKeyProvider,
  generateMasterKeyBase64,
  parseMasterKeyBase64,
} from "../../template/packages/db/src/index.ts";

/** In-memory AuditWriter for unit tests (not a library default). */
export function recordingAudit() {
  /** @type {import("../../template/packages/db/src/audit/meta.ts").AuditEntry[]} */
  const entries = [];
  return {
    entries,
    /** @param {import("../../template/packages/db/src/audit/meta.ts").AuditEntry} e */
    write: async (e) => {
      entries.push(e);
    },
  };
}

/** In-memory AuthEventSink for unit tests. */
export function recordingEvents() {
  /** @type {import("../../template/packages/auth/src/ports.ts").AuthEvent[]} */
  const events = [];
  return {
    events,
    /** @param {import("../../template/packages/auth/src/ports.ts").AuthEvent} e */
    emit: async (e) => {
      events.push(e);
    },
  };
}

/** Fresh LocalKeyProvider for createCore tests. */
export function testKeyProvider() {
  return createLocalKeyProvider({
    keys: { v1: parseMasterKeyBase64(generateMasterKeyBase64()) },
    currentKeyId: "v1",
  });
}
