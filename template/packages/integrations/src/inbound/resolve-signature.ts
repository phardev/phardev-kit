type SignatureSource = {
  signatureHeader?: string | null;
  headers: Headers | Record<string, string | undefined>;
};

/** Prefer explicit signatureHeader, else common webhook header names. */
export function resolveSignatureHeader(
  input: SignatureSource,
): string | null | undefined {
  if (input.signatureHeader != null) return input.signatureHeader;
  if (input.headers instanceof Headers) {
    return (
      input.headers.get("x-signature") ??
      input.headers.get("x-webhook-signature")
    );
  }
  return (
    input.headers["x-signature"] ?? input.headers["x-webhook-signature"]
  );
}
