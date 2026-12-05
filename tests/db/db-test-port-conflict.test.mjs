import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  checkDbTestPortConflict,
  findContainersPublishingPort,
  formatPortConflictMessage,
} from "../../template/.kit/scripts/db-test/port-conflict.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");

test("findContainersPublishingPort matches host publish syntax", () => {
  const stdout = [
    "alpha-app-db-test\t0.0.0.0:54902->5432/tcp",
    "other\t127.0.0.1:54329->5432/tcp",
    "idle\t",
  ].join("\n");
  assert.deepEqual(findContainersPublishingPort(stdout, 54902), [
    "alpha-app-db-test",
  ]);
  assert.deepEqual(findContainersPublishingPort(stdout, 54329), ["other"]);
  assert.deepEqual(findContainersPublishingPort(stdout, 54330), []);
});

test("formatPortConflictMessage names port, holders, and remediations", () => {
  const msg = formatPortConflictMessage({
    port: 54902,
    holders: ["beta-app-db-test"],
    wantedContainer: "alpha-app-db-test",
  });
  assert.match(msg, /54902/);
  assert.match(msg, /beta-app-db-test/);
  assert.match(msg, /alpha-app-db-test/);
  assert.match(msg, /PHARDEV_DB_TEST_PORT/);
  assert.match(msg, /db_test_port/);
});

test("checkDbTestPortConflict ignores our own container", () => {
  const spawnSyncFn = (cmd) => {
    if (cmd === "docker") {
      return {
        status: 0,
        stdout: "alpha-app-db-test\t0.0.0.0:54902->5432/tcp\n",
        stderr: "",
      };
    }
    return { status: 1, stdout: "", stderr: "" };
  };
  assert.equal(
    checkDbTestPortConflict(54902, "alpha-app-db-test", { spawnSyncFn }),
    null,
  );
});

test("checkDbTestPortConflict: own container + lsof output → still null (#031)", () => {
  let lsofCalls = 0;
  const spawnSyncFn = (cmd) => {
    if (cmd === "docker") {
      return {
        status: 0,
        stdout: "alpha-app-db-test\t0.0.0.0:54902->5432/tcp\n",
        stderr: "",
      };
    }
    if (cmd === "lsof") {
      lsofCalls += 1;
      return {
        status: 0,
        stdout: "COMMAND  PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\ndocker-proxy 1 root 4u IPv4 0 0t0 TCP *:54902 (LISTEN)\n",
        stderr: "",
      };
    }
    return { status: 1, stdout: "", stderr: "" };
  };
  assert.equal(
    checkDbTestPortConflict(54902, "alpha-app-db-test", { spawnSyncFn }),
    null,
  );
  assert.equal(lsofCalls, 0, "lsof must not run when wanted container holds port");
});

test("checkDbTestPortConflict: lsof-only (no docker holder) → message", () => {
  const spawnSyncFn = (cmd) => {
    if (cmd === "docker") {
      return { status: 0, stdout: "", stderr: "" };
    }
    if (cmd === "lsof") {
      return {
        status: 0,
        stdout: "node 99 user 4u IPv4 0 0t0 TCP *:54902 (LISTEN)\n",
        stderr: "",
      };
    }
    return { status: 1, stdout: "", stderr: "" };
  };
  const msg = checkDbTestPortConflict(54902, "alpha-app-db-test", {
    spawnSyncFn,
  });
  assert.ok(msg);
  assert.match(msg, /autre processus/);
});

test("checkDbTestPortConflict reports foreign container", () => {
  const spawnSyncFn = (cmd) => {
    if (cmd === "docker") {
      return {
        status: 0,
        stdout: "beta-app-db-test\t0.0.0.0:54902->5432/tcp\n",
        stderr: "",
      };
    }
    return { status: 1, stdout: "", stderr: "" };
  };
  const msg = checkDbTestPortConflict(54902, "alpha-app-db-test", {
    spawnSyncFn,
  });
  assert.ok(msg);
  assert.match(msg, /beta-app-db-test/);
  assert.match(msg, /PHARDEV_DB_TEST_PORT/);
});

test("up.mjs wires port-conflict helpers", () => {
  const src = readFileSync(
    join(repoRoot, "template/.kit/scripts/db-test/up.mjs"),
    "utf8",
  );
  assert.match(src, /checkDbTestPortConflict/);
  assert.match(src, /formatPortConflictMessage/);
});
