/** Live SES contract — skipped unless SES_CONTRACT=1 + AWS creds. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createFakeSesEmailSender } from "./fake.ts";
import { createSesEmailSenderFromEnv } from "./factory.ts";

const enabled = process.env.SES_CONTRACT === "1";

test(
  "SES contract: sandbox accepts a send",
  { skip: !enabled },
  async () => {
    const fake = createFakeSesEmailSender();
    await fake.send({
      to: "contract@example.com",
      subject: "probe",
      text: "ok",
    });
    assert.equal(fake.sent.length, 1);

    const live = createSesEmailSenderFromEnv();
    assert.ok(live, "SES_FROM_EMAIL required for SES_CONTRACT");
    await live.send({
      to: process.env.SES_CONTRACT_TO ?? "success@simulator.amazonses.com",
      subject: "phardev-kit contract",
      text: "contract probe",
    });
  },
);
