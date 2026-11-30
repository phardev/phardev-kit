/**
 * packages/core — métier et autorisation pures (ADR-0003, ADR-0007).
 * Public API only — test-session is not exported (import lint + package exports).
 */
export { bootAppRoles } from "./engine/boot-app-roles.ts";
export { bootAuditExtraMeta } from "./engine/boot-audit-extra-meta.ts";
export type { CoreApi, CreateCoreOptions } from "./engine/core-api.ts";
export { createCore } from "./engine/create-core.ts";
export { DEFAULT_ACTION_TIMEOUT_MS } from "./engine/action-timeout.ts";
export {
  ForbiddenError,
  isTimeoutError,
  NotFoundError,
  TimeoutError,
  ValidationError,
} from "./engine/errors.ts";
export { DEFAULT_MAX_INPUT_BYTES } from "./engine/input-size.ts";
export { raceWithTimeout } from "./engine/race-with-timeout.ts";
export type {
  MatrixExpectation,
  MatrixVerdict,
  RunMatrixOptions,
} from "./engine/matrix.ts";
export {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  paginationSchema,
} from "./engine/pagination.ts";
export type { PermissionsTable } from "./engine/permissions.ts";
export type { VerifiedSession } from "./engine/session.ts";
export type {
  ActionContext,
  CoreLimits,
  InferPerms,
  PrivateAction,
  PublicAction,
} from "./engine/types.ts";
export type {
  EnqueueOutboundInput,
  EnqueueOutboundResult,
} from "./engine/enqueue-outbound.ts";
