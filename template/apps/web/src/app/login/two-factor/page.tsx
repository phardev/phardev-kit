import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "../../../server/auth.ts";
import { resolveTwoFactorDestination } from "../../../server/login-soft-auth.ts";

/**
 * Soft-auth 2FA challenge screen (#90).
 * Challenge itself goes through Better Auth /api/auth/* (server-side).
 */
export default async function TwoFactorPage() {
  const h = await headers();
  const auth = getAuth();
  const dest = await resolveTwoFactorDestination(
    {
      needsTwoFactorScreen: (hdrs) => auth.needsTwoFactorScreen(hdrs),
      getVerifiedSession: (hdrs) => auth.getVerifiedSession(hdrs),
    },
    h,
  );
  if (dest === "demo") redirect("/demo");
  if (dest === "login") redirect("/login");

  return (
    <main>
      <h1>Vérification en deux étapes</h1>
      <p>Challenge 2FA — Better Auth est monté sur /api/auth/*.</p>
    </main>
  );
}
