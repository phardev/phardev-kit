import type { SensitiveCrypto, Sql } from "@repo/db";
import { v7 as uuidv7 } from "uuid";
import { InvalidSignatureError } from "./errors.ts";
import { whitelistInboundHeaders } from "./headers.ts";
import { toProviderDate } from "./parse-timestamp.ts";
import { resolveSignatureHeader } from "./resolve-signature.ts";
import { verifyHmacSha256 } from "./signature.ts";
import {
  assertWebhookTimestamp,
  MissingTimestampError,
  StaleWebhookError,
} from "./timestamp.ts";

export type ReceiveWebhookInput = {
  service: string;
  externalEventKey: string;
  rawBody: string;
  headers: Headers | Record<string, string | undefined>;
  signatureHeader?: string | null;
  secret: string;
  providerTimestamp?: Date | number | string | null;
  toleranceSec: number;
  /**
   * When true, missing provider timestamp → MissingTimestampError.
   * False only for providers that never send timestamps (document in fiche).
   */
  requiresTimestamp: boolean;
  orgId?: string | null;
};

export type ReceiveWebhookResult =
  | { status: "stored"; id: string }
  | { status: "duplicate" };

export { InvalidSignatureError } from "./errors.ts";
export { MissingTimestampError, StaleWebhookError };

/** Store encrypted raw body first (idempotent). INSERT-only ingest role. */
export async function receiveWebhook(
  ingestSql: Sql,
  sensitive: SensitiveCrypto,
  input: ReceiveWebhookInput,
): Promise<ReceiveWebhookResult> {
  if (
    !verifyHmacSha256({
      rawBody: input.rawBody,
      signatureHeader: resolveSignatureHeader(input),
      secret: input.secret,
    })
  ) {
    throw new InvalidSignatureError();
  }
  assertWebhookTimestamp({
    providerTimestamp: input.providerTimestamp,
    toleranceSec: input.toleranceSec,
    requiresTimestamp: input.requiresTimestamp,
  });

  const id = uuidv7();
  const headers = whitelistInboundHeaders(input.headers);
  const ciphertext = await sensitive.encrypt(input.rawBody, {
    schema: "app",
    table: "inbound_event",
    column: "raw_body",
    rowId: id,
  });
  const providerTs = toProviderDate(input.providerTimestamp);

  // INSERT-only role: no RETURNING (needs SELECT) and no ON CONFLICT peek.
  try {
    await ingestSql`
      INSERT INTO app.inbound_event (
        id, org_id, service, external_event_key, raw_body, headers,
        status, provider_timestamp
      ) VALUES (
        ${id}::uuid,
        ${input.orgId ?? null}::uuid,
        ${input.service},
        ${input.externalEventKey},
        ${ciphertext},
        ${ingestSql.json(headers)},
        'received',
        ${providerTs}
      )
    `;
    return { status: "stored", id };
  } catch (err) {
    if (isUniqueViolation(err)) {
      return { status: "duplicate" };
    }
    throw err;
  }
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: unknown }).code === "23505"
  );
}
