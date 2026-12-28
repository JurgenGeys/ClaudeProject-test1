"use client";

import { useState } from "react";

import { FlashNotice } from "@/components/flash-notice";
import { useHydrated } from "@/components/use-hydrated";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PRICE_LIST_MESSAGES } from "@/lib/invoicing/messages";
import { formatEuro } from "@/lib/invoicing/money";
import type { PriceListItem } from "@/lib/invoicing/price-list";
import { formatDate } from "@/lib/time/format";

import { MaterialList } from "./material-list";
import { HistoryDialog, NewMaterialDialog, RateDialog } from "./price-dialogs";

type Props = {
  rate: PriceListItem | null;
  materials: PriceListItem[];
  /** The Belgian day, `YYYY-MM-DD`. */
  defaultValidFrom: string;
};

function matches(item: PriceListItem, search: string): boolean {
  const text = search.trim().toLocaleLowerCase("nl-BE");
  return [item.description, item.articleCode ?? ""].some((value) =>
    value.toLocaleLowerCase("nl-BE").includes(text),
  );
}

function RateSummary({ rate }: { rate: PriceListItem }) {
  if (rate.history.length === 0) {
    return (
      <p className="mt-1 text-sm">
        Er is nog geen uurtarief. Zonder uurtarief kunnen voorstellen niet goedgekeurd worden.
      </p>
    );
  }
  return (
    <>
      {rate.current ? (
        <>
          <p className="mt-1">
            <span className="text-2xl font-semibold tabular-nums">
              {formatEuro(rate.current.unitPriceCents)}
            </span>{" "}
            per uur, excl. btw
          </p>
          <p className="text-sm text-muted-foreground">
            Geldig vanaf {formatDate(rate.current.validFrom)}
            {rate.articleCode ? ` · artikelcode in het pakket: ${rate.articleCode}` : null}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm">Er geldt vandaag nog geen uurtarief.</p>
      )}
      {rate.planned ? (
        <p className="mt-1 text-sm">
          Gepland: <strong>{formatEuro(rate.planned.unitPriceCents)}</strong> vanaf{" "}
          {formatDate(rate.planned.validFrom)}
        </p>
      ) : null}
    </>
  );
}

/** F1: the hourly rate, and the materials with search and the tabs Actief and Uitgeschakeld. */
export function PriceListScreen({ rate, materials, defaultValidFrom }: Props) {
  const [notice, setNotice] = useState<{ message: string; count: number } | null>(null);
  const [search, setSearch] = useState("");
  const onDone = (message: string) =>
    setNotice((previous) => ({ message, count: (previous?.count ?? 0) + 1 }));

  const tabs = [
    { value: "active", label: "Actief", items: materials.filter((item) => item.isActive) },
    { value: "off", label: "Uitgeschakeld", items: materials.filter((item) => !item.isActive) },
  ];

  const hydrated = useHydrated();

  return (
    // `data-hydrated`: the buttons and the search only work once React has taken over.
    <div data-hydrated={hydrated ? "true" : undefined}>
      {/* The key: the same message twice in a row is announced twice. */}
      {notice ? <FlashNotice key={notice.count}>{notice.message}</FlashNotice> : null}
      <h1 className="text-2xl font-semibold tracking-tight">Prijzen</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Prijzen zijn exclusief btw. Elke prijs geldt voor taken die op of na de datum &quot;geldig
        vanaf&quot; afgemeld zijn. Vorige prijzen blijven bewaard. Techniekers zien geen prijzen.
      </p>

      {rate ? (
        <section
          aria-labelledby="rate-title"
          className="mt-6 flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-card p-5"
        >
          <div>
            <h2 id="rate-title" className="text-lg font-semibold">
              Uurtarief
            </h2>
            <RateSummary rate={rate} />
          </div>
          <div className="flex flex-wrap gap-2">
            {rate.history.length > 0 ? <HistoryDialog item={rate} name="Uurtarief" /> : null}
            <RateDialog item={rate} defaultValidFrom={defaultValidFrom} onDone={onDone} />
          </div>
        </section>
      ) : null}

      <section aria-labelledby="materials-title" className="mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="materials-title" className="text-lg font-semibold">
              Materialen
            </h2>
            <p className="text-sm text-muted-foreground">
              Techniekers kiezen deze materialen bij het afmelden.
            </p>
          </div>
          <NewMaterialDialog defaultValidFrom={defaultValidFrom} onDone={onDone} />
        </div>

        {materials.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center">
            Er staan nog geen materialen in de lijst. Voeg de materialen toe die techniekers vaak
            gebruiken; ze kunnen dan bij het afmelden kiezen.
          </p>
        ) : (
          <Tabs defaultValue="active" className="mt-4 gap-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="grid w-full max-w-xs gap-1">
                <Label htmlFor="material-search">Zoeken</Label>
                <Input
                  id="material-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Omschrijving of artikelcode"
                  autoComplete="off"
                  className="h-11 md:h-10"
                />
              </div>
              <TabsList aria-label="Materialen" className="h-11 md:h-10">
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="px-3">
                    {tab.label} ({tab.items.length})
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            {tabs.map((tab) => {
              const found = tab.items.filter((item) => matches(item, search));
              return (
                <TabsContent key={tab.value} value={tab.value}>
                  {found.length > 0 ? (
                    <MaterialList
                      items={found}
                      defaultValidFrom={defaultValidFrom}
                      onDone={onDone}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {search.trim()
                        ? PRICE_LIST_MESSAGES.noneFound(search.trim())
                        : "Geen materialen."}
                    </p>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        )}
      </section>
    </div>
  );
}
