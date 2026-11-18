/** External integrations engine + adapters (ADR-0022). */
export {
  createWorkerRuntime,
  type CreateWorkerRuntimeOptions,
  type WorkerRuntime,
} from "./worker/index.ts";
export { createIngest, type CreateIngestOptions, type IngestFacade } from "./ingest/create-ingest.ts";
export { withTimeout, TimeoutError } from "./timeout.ts";
export {
  sanitizeLastError,
  mapToSafeOutboxCode,
  SAFE_OUTBOX_ERROR_CODES,
  SAFE_ERROR_NAMES,
  type SafeOutboxErrorCode,
  type SanitizeLastErrorInput,
} from "./last-error.ts";
export { NonRetriableError, isNonRetriable } from "./outbox/errors.ts";
export {
  DEFAULT_RETRY_POLICY,
  nextDelayMs,
  nextAttemptAt,
  type RetryPolicy,
} from "./outbox/retry.ts";
export {
  dispatchClaimedRow,
  type OutboundHandler,
  type DispatchOptions,
} from "./outbox/dispatch.ts";
export {
  whitelistInboundHeaders,
  INBOUND_HEADER_ALLOWLIST,
} from "./inbound/headers.ts";
export { verifyHmacSha256 } from "./inbound/signature.ts";
export {
  assertWebhookTimestamp,
  isWebhookTimestampFresh,
  MissingTimestampError,
  StaleWebhookError,
} from "./inbound/timestamp.ts";
export {
  receiveWebhook,
  InvalidSignatureError,
  type ReceiveWebhookInput,
  type ReceiveWebhookResult,
} from "./inbound/receive.ts";
export {
  markInboundProcessed,
  claimInboundBatch,
} from "./inbound/process.ts";
