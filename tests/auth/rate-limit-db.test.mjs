import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { authTestEnv, createTestAuth } from "../helpers/auth-test-env.mjs";
import {
  closeDbHelpers,
  psqlAs,
  resolveTestPassword,
  syncLoginPasswords,
} from "../helpers/db-test.mjs";

import { useFileDatabase } from "../helpers/file-db.mjs";

useFileDatabase();

resolveTestPassword();

/** @type {ReturnType<typeof createAuth> | null} */
let facade = null;
/** @type {ReturnType<typeof authTestEnv> | null} */
let env = null;

before(async () => {
  await syncLoginPasswords();
  env = authTestEnv();
  facade = createTestAuth({ env });
  await psqlAs("auth", `DELETE FROM auth.rate_limit`);
});

after(async () => {
  if (facade) await facade.close();
  await closeDbHelpers();
});

test("sign-in rate limit persists in auth.rate_limit and returns 429", async () => {
  assert.ok(facade && env);
  const url = `${env.BETTER_AUTH_URL}/api/auth/sign-in/email`;
  let saw429 = false;
  for (let i = 0; i < 5; i++) {
    const res = await facade.auth.handler(
      new Request(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://app.test.local",
          "x-forwarded-for": "203.0.113.50",
        },
        body: JSON.stringify({
          email: "rate@test.local",
          password: "WhateverPass12!",
        }),
      }),
    );
    if (res.status === 429) {
      saw429 = true;
      break;
    }
  }
  assert.equal(saw429, true);
  const rows = await psqlAs(
    "auth",
    `SELECT count(*)::text FROM auth.rate_limit WHERE key LIKE '%sign-in%' OR key LIKE '%203.0.113.50%'`,
  );
  assert.match(rows, /[1-9]/);
});
