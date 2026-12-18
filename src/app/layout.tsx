import type { Metadata } from "next";
import { connection } from "next/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Elmija – testproject",
  description: "Oefenproject voor maatsoftware voor KMO's",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every page, also the built-in 404 (`/_not-found`), is rendered per request: only then can Next.js put
  // the nonce of the CSP on its scripts. A prerendered page has no nonce and would be blocked.
  await connection();
  return (
    <html lang="nl" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
