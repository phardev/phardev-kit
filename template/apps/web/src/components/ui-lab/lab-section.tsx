import type { ReactNode } from "react";

export function LabSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-md font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}