import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Phardev",
  description: "Porte d'entrée web du kit Phardev",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const h = await headers();
  const nonce = h.get("x-nonce") ?? undefined;

  return (
    <html lang="fr">
      <body data-nonce={nonce} className="min-h-dvh bg-bg text-fg antialiased">
        {children}
      </body>
    </html>
  );
}
