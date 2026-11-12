import { UiLabClient } from "../../components/ui-lab-client.tsx";

export const dynamic = "force-dynamic";

/** Public UI lab — DropdownMenu + Popover + one-button (Lot 9 B). */
export default function UiLabPage() {
  return (
    <main>
      <h1 className="p-6 text-lg font-semibold">Laboratoire UI</h1>
      <UiLabClient />
    </main>
  );
}
