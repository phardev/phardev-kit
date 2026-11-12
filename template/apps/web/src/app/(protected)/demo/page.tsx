import { unauthorized } from "next/navigation";
import { demoPingAction } from "../../../server/actions/demo-ping.ts";
import { loadVerifiedSession } from "../../../server/auth.ts";
import { requireSession } from "../../../server/require-session.ts";

export const dynamic = "force-dynamic";

/**
 * Example protected page — real gate is requireSession here (and in actions).
 * With WEB_COMFORT_REDIRECTS=0, missing session → unauthorized (not proxy redirect).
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
      <h1>Demo</h1>
      <p data-testid="demo-result">{JSON.stringify(result)}</p>
    </main>
  );
}
