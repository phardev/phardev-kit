import type { ReactNode } from "react";

/**
 * Convenience shell only — NOT a security barrier (F-01).
 * Server actions and pages must call requireSession themselves.
 */
export default function ProtectedShellLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <div data-shell="protected">{children}</div>;
}
