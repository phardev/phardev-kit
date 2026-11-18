import { unauthorized } from "next/navigation";
import { demoPingAction } from "../../../server/actions/demo-ping.ts";
import { loadVerifiedSession } from "../../../server/auth.ts";
import { requireSession } from "../../../server/require-session.ts";

export const dynamic = "force-dynamic";

/**
 * Exemple de page protégée — la garde réelle est requireSession (et les actions).
 * Avec WEB_COMFORT_REDIRECTS=0, sans session → non autorisé (pas le proxy).
 */
export default async function DemoPage() {
  try {
    await requireSession(loadVerifiedSession);
  } catch {
    unauthorized();
  }

  const result = await demoPingAction();

  return (
    <main>
      <h1>Démo</h1>
      <p data-testid="demo-result">{JSON.stringify(result)}</p>
    </main>
  );
}
