"use client";

import { useState, type ReactNode } from "react";

import { freshnessOf, type Freshness } from "@/lib/offline/freshness";
import { telHref } from "@/lib/phone";
import { cn } from "@/lib/utils";

/** `failed`: the phone says it has a connection, but the last update did not work. */
export type Connection = "ok" | "offline" | "failed";

type Props = {
  connection: Connection;
  /** When the saved copy was last updated; missing when nothing is saved. */
  syncedAt?: string;
  /** The moment of the last look at the clock, to tell "today" from "yesterday". */
  now: Date | null;
  companyPhone?: string | null;
};

function CallSentence({ phone }: { phone?: string | null }) {
  if (!phone) {
    return "Maak verbinding of bel kantoor.";
  }
  return (
    <>
      Maak verbinding of bel kantoor:{" "}
      <a href={telHref(phone)} className="font-medium underline underline-offset-4">
        {phone}
      </a>
      .
    </>
  );
}

function Bar({ isWarning, children }: { isWarning: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "mb-4 flex items-start gap-3 rounded-md border px-4 py-3 text-sm",
        isWarning
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-slate-300 bg-slate-100 text-slate-900",
      )}
    >
      {/* Decoration only: the state is always written out. */}
      <span
        aria-hidden
        className={cn(
          "mt-1 size-2.5 shrink-0 rounded-full",
          isWarning ? "bg-amber-600" : "bg-slate-500",
        )}
      />
      <div>{children}</div>
    </div>
  );
}

function Message({ connection, freshness, companyPhone }: MessageProps) {
  if (connection === "failed") {
    const day = freshness?.isOutdated ? `${freshness.day} ` : "";
    return (
      <Bar isWarning={false}>
        <p>
          <span className="font-semibold">Bijwerken lukt nu niet</span>
          {freshness ? ` · bijgewerkt ${day}om ${freshness.time}` : null}. We proberen het opnieuw.
        </p>
      </Bar>
    );
  }
  if (freshness?.isOutdated) {
    const moment =
      freshness.day === "gisteren"
        ? `gisteren ${freshness.time}`
        : `${freshness.day} om ${freshness.time}`;
    return (
      <Bar isWarning>
        <p className="font-semibold">Offline · Deze gegevens zijn van {moment}.</p>
        <p>
          Ze kloppen mogelijk niet meer. <CallSentence phone={companyPhone} />
        </p>
      </Bar>
    );
  }
  return (
    <Bar isWarning={false}>
      <p>
        <span className="font-semibold">Offline</span>
        {freshness ? ` · bijgewerkt ${freshness.day} om ${freshness.time}` : null}
      </p>
      <p className="text-slate-700">
        Wijzigingen van kantoor zie je pas als je weer verbinding hebt.
      </p>
    </Bar>
  );
}

type MessageProps = {
  connection: Exclude<Connection, "ok">;
  freshness: Freshness | null;
  companyPhone?: string | null;
};

/**
 * The connection bar of the technician's screens (design offline 5.1): nothing while all is well.
 * The live region is always there, so a change is read out without moving the focus (US-42 AC-3).
 */
export function ConnectionBar({ connection, syncedAt, now, companyPhone }: Props) {
  const [wasInterrupted, setWasInterrupted] = useState(false);
  if (connection !== "ok" && !wasInterrupted) {
    setWasInterrupted(true);
  }
  return (
    <div role="status" aria-live="polite">
      {connection === "ok" ? (
        wasInterrupted && <p className="sr-only">Je bent weer online. Je taken zijn bijgewerkt.</p>
      ) : (
        <Message
          connection={connection}
          freshness={syncedAt && now ? freshnessOf(syncedAt, now) : null}
          companyPhone={companyPhone}
        />
      )}
    </div>
  );
}
