import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "../../server/auth.ts";

/**
 * Public login — soft-auth 2FA via façade (#90).
 * Not a security gate (F-01): protected routes still call requireSession.
 * Never put session checks in proxy.ts.
 */
export default async function LoginPage() {
  if (await getAuth().needsTwoFactorScreen(await headers())) {
    redirect("/login/two-factor");
  }

  return (
    <main>
      <h1>Connexion</h1>
      <p>Page publique — Better Auth est monté sur /api/auth/*.</p>
    </main>
  );
}
