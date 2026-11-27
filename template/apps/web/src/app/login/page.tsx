import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  loadNeedsTwoFactorScreen,
  loadVerifiedSession,
} from "../../server/auth.ts";
import { resolveLoginDestination } from "../../server/login-soft-auth.ts";
import { LoginForm } from "./login-form.tsx";

/**
 * Public login — soft-auth routing via façade (#90).
 * Not a security gate (F-01): protected routes still call requireSession.
 * Never put session checks in proxy.ts.
 */
export default async function LoginPage() {
  const h = await headers();
  const dest = await resolveLoginDestination(
    {
      needsTwoFactorScreen: () => loadNeedsTwoFactorScreen(),
      getVerifiedSession: () => loadVerifiedSession(),
    },
    h,
  );
  if (dest === "two-factor") redirect("/login/two-factor");
  if (dest === "demo") redirect("/demo");

  return (
    <main>
      <h1>Connexion</h1>
      <p>Page publique — Better Auth est monté sur /api/auth/*.</p>
      <LoginForm />
    </main>
  );
}
