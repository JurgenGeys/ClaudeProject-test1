"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { getAppInitial, getAppName } from "@/lib/offline/app-identity";
import { deviceKind, type Device } from "@/lib/offline/platform";

const subscribeToNothing = () => () => undefined;

function Steps({ children }: { children: ReactNode[] }) {
  return (
    <ol className="mt-5 space-y-4">
      {children.map((step, index) => (
        <li key={index} className="flex gap-3">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
          >
            {index + 1}
          </span>
          <p className="pt-1">{step}</p>
        </li>
      ))}
    </ol>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 rounded-md border border-border bg-muted px-4 py-3 text-sm">{children}</p>
  );
}

/** The temporary icon, as `src/app/apple-icon.tsx` draws it. */
function IconPreview() {
  return (
    <div className="mt-6 flex items-center gap-3 rounded-lg border border-border bg-card p-4">
      <span
        aria-hidden
        className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground"
      >
        {getAppInitial()}
      </span>
      <p className="text-sm">Zo ziet het icoon eruit. (Tijdelijk, tot de huisstijl klaar is.)</p>
    </div>
  );
}

function IphoneInstructions() {
  return (
    <>
      <p className="mt-2">
        Op een iPhone werkt de planning{" "}
        <strong>enkel zonder verbinding als je ze op je beginscherm zet</strong> en je daar
        aanmeldt. Zo doe je dat:
      </p>
      <Steps>
        {[
          <>
            Tik onderaan in Safari op <strong>Deel</strong> (het vierkantje met de pijl omhoog).
          </>,
          <>
            Kies <strong>Zet op beginscherm</strong>. Zie je het niet, scrol dan eerst wat naar
            beneden.
          </>,
          <>
            Tik op <strong>Voeg toe</strong>.
          </>,
          <>
            Open de app via het nieuwe icoon <strong>{getAppName()}</strong> en{" "}
            <strong>meld je daar opnieuw aan</strong>. De app op het beginscherm is apart van
            Safari.
          </>,
        ]}
      </Steps>
      <IconPreview />
      <Note>In Safari werkt de planning gewoon met verbinding, maar niet zonder.</Note>
      <Note>
        De app op het beginscherm en Safari zijn apart aangemeld. Log je uit in de app, dan blijf je
        in Safari aangemeld. Log daar ook uit als je de iPhone doorgeeft.
      </Note>
    </>
  );
}

function AndroidInstructions() {
  return (
    <>
      <p className="mt-2">
        Op Android werkt de planning ook in de browser zonder verbinding. Op je beginscherm open je
        ze sneller.
      </p>
      <Steps>
        {[
          <>
            Tik in Chrome rechtsboven op <strong>⋮</strong> (drie puntjes).
          </>,
          <>
            Kies <strong>Toevoegen aan startscherm</strong> of <strong>App installeren</strong>.
          </>,
          <>
            Tik op <strong>Installeren</strong> of <strong>Toevoegen</strong>.
          </>,
        ]}
      </Steps>
      <p className="mt-6 text-sm text-muted-foreground">
        Een andere browser? Zoek in het menu van je browser naar “Toevoegen aan startscherm”.
      </p>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/**
 * The explanation of T6 for the device it is read on. On another device, and in the server HTML,
 * both are shown.
 */
export function HomeScreenInstructions() {
  const device = useSyncExternalStore<Device>(subscribeToNothing, deviceKind, () => "other");
  if (device === "iphone") return <IphoneInstructions />;
  if (device === "android") return <AndroidInstructions />;
  return (
    <>
      <Section title="iPhone">
        <IphoneInstructions />
      </Section>
      <Section title="Android">
        <AndroidInstructions />
      </Section>
    </>
  );
}
