import { cn } from "@repo/ui";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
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
    // Geist (next/font/local, self-hosted — CSP font-src 'self'). The font
    // variables live on <html> so :root tokens (--token-font-sans) can resolve them.
    <html lang="fr" className={cn(GeistSans.variable, GeistMono.variable)}>
      <body
        data-nonce={nonce}
        className="min-h-dvh bg-background font-sans text-foreground antialiased"
      >
        {children}
      </body>
    </html>
  );
}
