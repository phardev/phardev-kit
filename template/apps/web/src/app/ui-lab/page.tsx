import { notFound } from "next/navigation";
import { UiLabClient } from "../../components/ui-lab-client.tsx";

export const dynamic = "force-dynamic";

/** UI lab — component showcase + reference screens (AppShell, list, form, import, dashboard). Dev only. */
export default function UiLabPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return (
    <main>
      <h1 className="p-6 text-lg font-semibold">Laboratoire UI</h1>
      <UiLabClient />
    </main>
  );
}
