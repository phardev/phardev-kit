import assert from "node:assert/strict";
import { test } from "node:test";
import { findRevueOkAdder } from "../../template/.kit/scripts/ci/revue-ok.mjs";

/**
 * @param {number} count
 * @param {{ login: string, label?: string, event?: string }[]} [overrides]
 */
function buildEvents(count, overrides = []) {
  /** @type {unknown[]} */
  const events = [];
  for (let i = 0; i < count; i += 1) {
    events.push({
      event: "labeled",
      label: { name: "other" },
      actor: { login: `noise-${i}` },
      created_at: `2026-01-01T00:00:${String(i % 60).padStart(2, "0")}Z`,
    });
  }
  for (const o of overrides) {
    events.push({
      event: o.event ?? "labeled",
      label: { name: o.label ?? "revue-ok" },
      actor: { login: o.login },
      created_at: "2026-11-18T12:00:00Z",
    });
  }
  return events;
}

test("findRevueOkAdder pagine au-delà de 100 et garde le DERNIER labeled revue-ok", () => {
  const page1 = buildEvents(99, [{ login: "old-reviewer" }]);
  assert.equal(page1.length, 100);

  const page2 = buildEvents(50, [
    { login: "middle-reviewer" },
    { login: "Piamias-Victor" },
  ]);

  /** @type {Map<number, unknown[]>} */
  const pages = new Map([
    [1, page1],
    [2, page2],
  ]);

  const adder = findRevueOkAdder("owner/repo", 42, {
    fetchEventsPage: (_repo, _pr, page) => pages.get(page) ?? [],
  });

  assert.ok(adder);
  assert.equal(adder.login, "Piamias-Victor");
});

test("findRevueOkAdder ignore unlabeled et labels autres", () => {
  const adder = findRevueOkAdder("o/r", 1, {
    fetchEventsPage: (_r, _p, page) => {
      if (page !== 1) return [];
      return [
        {
          event: "unlabeled",
          label: { name: "revue-ok" },
          actor: { login: "evil" },
          created_at: "2026-01-01T00:00:00Z",
        },
        {
          event: "labeled",
          label: { name: "risque-🔴" },
          actor: { login: "someone" },
          created_at: "2026-01-02T00:00:00Z",
        },
        {
          event: "labeled",
          label: { name: "revue-ok" },
          actor: { login: "Piamias-Victor" },
          created_at: "2026-01-03T00:00:00Z",
        },
      ];
    },
  });
  assert.equal(adder?.login, "Piamias-Victor");
});

test("findRevueOkAdder retourne null si aucun labeled revue-ok", () => {
  const adder = findRevueOkAdder("o/r", 1, {
    fetchEventsPage: (_r, _p, page) => (page === 1 ? buildEvents(5) : []),
  });
  assert.equal(adder, null);
});
