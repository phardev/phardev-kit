import { notFound } from "next/navigation";
import { UiLabClient } from "../../components/ui-lab-client.tsx";

export const dynamic = "force-dynamic";

/** UI lab — component showcase + reference screens (AppShell, list, form, import, dashboard). Dev only. */
export default function UiLabPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return (
    <main className="ui-page-grid min-h-dvh">
      <h1 className="px-6 pt-8 text-lg font-semibold md:px-10 md:pt-10">Laboratoire UI</h1>
      <UiLabClient />
    </main>
  );
}
