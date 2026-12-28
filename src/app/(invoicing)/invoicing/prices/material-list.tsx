"use client";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UNIT_LABELS } from "@/lib/invoicing/labels";
import { formatEuro } from "@/lib/invoicing/money";
import type { PriceListItem } from "@/lib/invoicing/price-list";
import { formatDate } from "@/lib/time/format";

import {
  DeactivateMaterialDialog,
  EditMaterialDialog,
  HistoryDialog,
  PriceChangeDialog,
  ReactivateMaterialDialog,
} from "./price-dialogs";

type Props = {
  items: PriceListItem[];
  defaultValidFrom: string;
  onDone: (message: string) => void;
};

function CurrentPrice({ item }: { item: PriceListItem }) {
  return (
    <>
      {item.current ? formatEuro(item.current.unitPriceCents) : "nog geen prijs"}
      {item.planned ? (
        <span className="block text-xs text-muted-foreground">
          vanaf {formatDate(item.planned.validFrom)}: {formatEuro(item.planned.unitPriceCents)}
        </span>
      ) : null}
    </>
  );
}

function Actions({
  item,
  defaultValidFrom,
  onDone,
}: Omit<Props, "items"> & { item: PriceListItem }) {
  const history = <HistoryDialog item={item} name={item.description} />;
  return (
    <div className="flex flex-wrap gap-2">
      {item.isActive ? (
        <>
          <PriceChangeDialog item={item} defaultValidFrom={defaultValidFrom} onDone={onDone} />
          <EditMaterialDialog item={item} onDone={onDone} />
          {history}
          <DeactivateMaterialDialog item={item} onDone={onDone} />
        </>
      ) : (
        <>
          {history}
          <ReactivateMaterialDialog item={item} onDone={onDone} />
        </>
      )}
    </div>
  );
}

/** The materials as a table on a laptop and as cards on a phone (design facturatie F1). */
export function MaterialList({ items, ...actions }: Props) {
  return (
    <>
      <div className="hidden rounded-lg border border-border bg-card md:block">
        <Table>
          <TableCaption className="sr-only">Materialen</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Omschrijving</TableHead>
              <TableHead scope="col">Eenheid</TableHead>
              <TableHead scope="col" className="text-right">
                Prijs nu (excl. btw)
              </TableHead>
              <TableHead scope="col">Geldig vanaf</TableHead>
              <TableHead scope="col">Artikelcode</TableHead>
              <TableHead scope="col">
                <span className="sr-only">Acties</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id} className="align-top">
                <TableCell className="font-medium whitespace-normal">{item.description}</TableCell>
                <TableCell>{UNIT_LABELS[item.unit]}</TableCell>
                <TableCell className="text-right tabular-nums">
                  <CurrentPrice item={item} />
                </TableCell>
                <TableCell>{item.current ? formatDate(item.current.validFrom) : "–"}</TableCell>
                <TableCell>{item.articleCode ?? "–"}</TableCell>
                <TableCell className="whitespace-normal">
                  <Actions item={item} {...actions} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul
        aria-label="Materialen"
        className="divide-y divide-border rounded-lg border border-border bg-card md:hidden"
      >
        {items.map((item) => (
          <li key={item.id} className="grid gap-2 px-4 py-3">
            <span className="font-medium break-words">{item.description}</span>
            <span className="text-sm tabular-nums">
              <CurrentPrice item={item} /> per {UNIT_LABELS[item.unit]}
            </span>
            <span className="text-sm text-muted-foreground">
              {item.current ? `Geldig vanaf ${formatDate(item.current.validFrom)}` : null}
              {item.articleCode ? ` · artikelcode ${item.articleCode}` : null}
            </span>
            <Actions item={item} {...actions} />
          </li>
        ))}
      </ul>
    </>
  );
}
