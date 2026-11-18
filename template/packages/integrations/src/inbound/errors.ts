export class InvalidSignatureError extends Error {
  readonly code = "WEBHOOK_BAD_SIGNATURE";
  constructor() {
    super("invalid webhook signature");
    this.name = "InvalidSignatureError";
  }
}
