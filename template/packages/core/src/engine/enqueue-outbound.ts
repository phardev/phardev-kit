import type { SensitiveCrypto, TransactionSql } from "@repo/db";
import { v7 as uuidv7 } from "uuid";

export type EnqueueOutboundInput = {
  service: string;
  operation: string;
  payload: unknown;
};

export type EnqueueOutboundResult = { id: string };

const MAX_PAYLOAD_JSON = 65_536;

/**
 * Write an outbox row in the current action transaction (ADR-0022).
 * Payload is sealed as `sensible` before insert.
 */
export async function enqueueOutbound(
  tx: TransactionSql,
  sensitive: SensitiveCrypto,
  orgId: string,
  input: EnqueueOutboundInput,
): Promise<EnqueueOutboundResult> {
  const service = input.service.trim();
  const operation = input.operation.trim();
  if (!service || !operation) {
    throw new Error("enqueueOutbound: service and operation are required");
  }

  let json: string;
  try {
    json = JSON.stringify(input.payload) ?? "null";
  } catch {
    throw new Error("enqueueOutbound: payload is not JSON-serializable");
  }
  if (new TextEncoder().encode(json).byteLength > MAX_PAYLOAD_JSON) {
    throw new Error("enqueueOutbound: payload exceeds size limit");
  }

  const id = uuidv7();
  const ciphertext = await sensitive.encrypt(json, {
    schema: "app",
    table: "outbox",
    column: "payload",
    rowId: id,
  });

  await tx`
    INSERT INTO app.outbox (id, org_id, service, operation, payload, status)
    VALUES (
      ${id}::uuid,
      ${orgId}::uuid,
      ${service},
      ${operation},
      ${ciphertext},
      'pending'
    )
  `;
  return { id };
}
