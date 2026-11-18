import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createFakeSesEmailSender,
  createSesEmailSender,
} from "../../template/packages/integrations/ses/index.ts";

test("fake SES records sends without network", async () => {
  const fake = createFakeSesEmailSender();
  await fake.send({
    to: "user@example.com",
    subject: "Hello",
    text: "Body",
  });
  assert.equal(fake.sent.length, 1);
  assert.equal(fake.sent[0].to, "user@example.com");
});

test("SES client validates input and uses injected AWS client", async () => {
  /** @type {unknown[]} */
  const commands = [];
  const sender = createSesEmailSender({
    from: "noreply@example.com",
    timeoutMs: 500,
    createSendEmailCommand: (input) => input,
    client: {
      async send(command) {
        commands.push(command);
        return { MessageId: "msg-1" };
      },
    },
  });
  await sender.send({
    to: "user@example.com",
    subject: "Subj",
    text: "Hi",
  });
  assert.equal(commands.length, 1);
  const cmd = /** @type {{ FromEmailAddress: string, Destination: { ToAddresses: string[] } }} */ (
    commands[0]
  );
  assert.equal(cmd.FromEmailAddress, "noreply@example.com");
  assert.deepEqual(cmd.Destination.ToAddresses, ["user@example.com"]);
});
