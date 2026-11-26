import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "../../server/auth.ts";
import { resolveLoginDestination } from "../../server/login-soft-auth.ts";

/**
 * Public login — soft-auth routing via façade (#90).
 * Not a security gate (F-01): protected routes still call requireSession.
 * Never put session checks in proxy.ts.
 */
export default async function LoginPage() {
  const h = await headers();
  const auth = getAuth();
  const dest = await resolveLoginDestination(
    {
      needsTwoFactorScreen: (hdrs) => auth.needsTwoFactorScreen(hdrs),
      getVerifiedSession: (hdrs) => auth.getVerifiedSession(hdrs),
    },
    h,
  );
  if (dest === "two-factor") redirect("/login/two-factor");
  if (dest === "demo") redirect("/demo");

  return (
    <main>
      <h1>Connexion</h1>
      <p>Page publique — Better Auth est monté sur /api/auth/*.</p>
    </main>
  );
}
