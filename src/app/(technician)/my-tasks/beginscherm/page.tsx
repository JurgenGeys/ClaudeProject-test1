import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { checkRoleAccess } from "@/lib/auth/role-access";
import { cn } from "@/lib/utils";

import { HomeScreenInstructions } from "./home-screen-instructions";

export const metadata: Metadata = { title: "Werken zonder verbinding" };

/** T6: how to put the app on the home screen (design offline 5.7, US-48). */
export default async function HomeScreenPage() {
  // Every page checks the role itself (ADR-0002, rule 3); the layout only handles the display.
  const access = await checkRoleAccess("technician");
  if (access.kind !== "allowed") {
    return null; // The layout shows the "not for you" or "unavailable" message.
  }
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Werken zonder verbinding</h1>
      <HomeScreenInstructions />
      <Link
        href="/my-tasks"
        className={cn(buttonVariants({ variant: "outline" }), "mt-8 h-12 w-full text-base")}
      >
        Terug naar mijn taken
      </Link>
    </>
  );
}
