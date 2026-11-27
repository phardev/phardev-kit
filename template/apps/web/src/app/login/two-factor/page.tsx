import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  loadNeedsTwoFactorScreen,
  loadVerifiedSession,
} from "../../../server/auth.ts";
import { resolveTwoFactorDestination } from "../../../server/login-soft-auth.ts";

/**
 * Soft-auth 2FA challenge screen (#90).
 * Challenge itself goes through Better Auth /api/auth/* (server-side).
 */
export default async function TwoFactorPage() {
  const h = await headers();
  const dest = await resolveTwoFactorDestination(
    {
      needsTwoFactorScreen: () => loadNeedsTwoFactorScreen(),
      getVerifiedSession: () => loadVerifiedSession(),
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
