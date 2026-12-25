"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { hideHomeScreenTip, isHomeScreenTipHidden } from "@/lib/offline/home-screen-tip";
import { HOME_SCREEN_PATH, homeScreenHint } from "@/lib/offline/platform";

const subscribeToNothing = () => () => undefined;

const HOW_CLASSES =
  "font-medium underline underline-offset-4 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** Safari on an iPhone: it cannot be dismissed, the home screen is required there (US-48). */
function IphoneBanner() {
  return (
    <Link
      href={HOME_SCREEN_PATH}
      className="mb-4 block rounded-md border border-border bg-muted px-4 py-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="font-semibold">Werk je soms zonder bereik?</span> Zet de app op je
      beginscherm. Enkel daar werkt ze zonder verbinding.{" "}
      <span className="font-medium underline underline-offset-4">Hoe?</span>
    </Link>
  );
}

/** Android, in the browser: recommended only, "Niet nu" puts it away for a while. */
function AndroidTip() {
  // Unknown until the phone has been asked, so that a dismissed tip never flashes by.
  const [isHidden, setIsHidden] = useState<boolean | null>(null);

  useEffect(() => {
    let isActive = true;
    void isHomeScreenTipHidden(new Date())
      // Without storage the tip is simply shown.
      .catch(() => false)
      .then((hidden) => {
        if (isActive) setIsHidden(hidden);
      });
    return () => {
      isActive = false;
    };
  }, []);

  if (isHidden !== false) return null;

  function dismiss() {
    setIsHidden(true);
    // When it cannot be kept, the tip is back on the next visit.
    hideHomeScreenTip(new Date()).catch(() => undefined);
  }

  return (
    <div className="mb-4 flex items-start justify-between gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm">
      <p>
        Tip: zet de app op je beginscherm, dan open je ze sneller, ook zonder verbinding.{" "}
        <Link href={HOME_SCREEN_PATH} className={HOW_CLASSES}>
          Hoe?
        </Link>
      </p>
      <Button type="button" variant="outline" className="h-11 shrink-0" onClick={dismiss}>
        Niet nu
      </Button>
    </div>
  );
}

/** Points to the home screen on T1 (design offline 5.7). Nothing in the server HTML. */
export function HomeScreenHint() {
  const device = useSyncExternalStore(subscribeToNothing, homeScreenHint, () => null);
  if (device === null) return null;
  return device === "iphone" ? <IphoneBanner /> : <AndroidTip />;
}
