"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UNIT_LABELS } from "@/lib/invoicing/labels";
import { formatEuro } from "@/lib/invoicing/money";
import type { PriceListItem } from "@/lib/invoicing/price-list";
import { formatDate, formatDateTime } from "@/lib/time/format";

import { ActionDialog } from "./action-dialog";
import {
  createMaterial,
  deactivateMaterial,
  reactivateMaterial,
  savePriceVersion,
  updateMaterial,
} from "./actions";
import { ArticleCodeField, DescriptionField, PriceFields, UnitField } from "./price-fields";

type ItemDialogProps = {
  item: PriceListItem;
  onDone: (message: string) => void;
};

const SMALL = "h-11 px-3 md:h-9";

function ItemFields({ item }: { item: PriceListItem }) {
  return (
    <>
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="version" value={item.version} />
    </>
  );
}

export function RateDialog({
  item,
  defaultValidFrom,
  onDone,
}: ItemDialogProps & { defaultValidFrom: string }) {
  const hasRate = item.history.length > 0;
  return (
    <ActionDialog
      trigger={
        <Button type="button" className="h-11 px-4 md:h-10">
          {hasRate ? "Uurtarief wijzigen" : "Uurtarief instellen"}
        </Button>
      }
      title={hasRate ? "Uurtarief wijzigen" : "Uurtarief instellen"}
      description="Het vorige tarief blijft bewaard. Voorstellen die al goedgekeurd zijn, veranderen niet."
      action={savePriceVersion}
      submitLabel="Bewaren"
      onDone={onDone}
    >
      {(errors) => (
        <>
          <ItemFields item={item} />
          <PriceFields
            label="Nieuw uurtarief"
            defaultValidFrom={defaultValidFrom}
            errors={errors}
          />
          <ArticleCodeField value={item.articleCode} error={errors.articleCode} />
        </>
      )}
    </ActionDialog>
  );
}

export function NewMaterialDialog({
  defaultValidFrom,
  onDone,
}: {
  defaultValidFrom: string;
  onDone: (message: string) => void;
}) {
  return (
    <ActionDialog
      trigger={
        <Button type="button" className="h-11 px-4 md:h-10">
          Materiaal toevoegen
        </Button>
      }
      title="Materiaal toevoegen"
      description="De prijs is per eenheid, exclusief btw. De eenheid kan later niet meer wijzigen."
      action={createMaterial}
      submitLabel="Bewaren"
      onDone={onDone}
    >
      {(errors) => (
        <>
          <DescriptionField error={errors.description} />
          <UnitField error={errors.unit} />
          <PriceFields
            label="Verkoopprijs per eenheid"
            defaultValidFrom={defaultValidFrom}
            errors={errors}
          />
          <ArticleCodeField error={errors.articleCode} />
        </>
      )}
    </ActionDialog>
  );
}

export function PriceChangeDialog({
  item,
  defaultValidFrom,
  onDone,
}: ItemDialogProps & { defaultValidFrom: string }) {
  return (
    <ActionDialog
      trigger={
        <Button type="button" variant="outline" className={SMALL}>
          Prijs wijzigen
        </Button>
      }
      title={`Prijs wijzigen: ${item.description}`}
      description={`De prijs is per ${UNIT_LABELS[item.unit]}, exclusief btw. De vorige prijs blijft bewaard.`}
      action={savePriceVersion}
      submitLabel="Bewaren"
      onDone={onDone}
    >
      {(errors) => (
        <>
          <ItemFields item={item} />
          <PriceFields label="Nieuwe prijs" defaultValidFrom={defaultValidFrom} errors={errors} />
        </>
      )}
    </ActionDialog>
  );
}

export function EditMaterialDialog({ item, onDone }: ItemDialogProps) {
  return (
    <ActionDialog
      trigger={
        <Button type="button" variant="outline" className={SMALL}>
          Bewerken
        </Button>
      }
      title="Materiaal bewerken"
      description="De eenheid kan niet wijzigen: taken gebruiken dit materiaal al. Maak een nieuw materiaal en schakel dit uit."
      action={updateMaterial}
      submitLabel="Bewaren"
      onDone={onDone}
    >
      {(errors) => (
        <>
          <ItemFields item={item} />
          <DescriptionField value={item.description} error={errors.description} />
          <p className="text-sm">
            <span className="font-medium">Eenheid:</span> {UNIT_LABELS[item.unit]}
          </p>
          <ArticleCodeField value={item.articleCode} error={errors.articleCode} />
        </>
      )}
    </ActionDialog>
  );
}

export function DeactivateMaterialDialog({ item, onDone }: ItemDialogProps) {
  return (
    <ActionDialog
      trigger={
        <Button type="button" variant="outline" className={SMALL}>
          Uitschakelen
        </Button>
      }
      title={`${item.description} uitschakelen?`}
      description="Techniekers kunnen het dan niet meer kiezen bij het afmelden. Op oude taken en voorstellen blijft het staan."
      action={deactivateMaterial}
      submitLabel="Uitschakelen"
      destructive
      onDone={onDone}
    >
      {() => <ItemFields item={item} />}
    </ActionDialog>
  );
}

export function ReactivateMaterialDialog({ item, onDone }: ItemDialogProps) {
  return (
    <ActionDialog
      trigger={
        <Button type="button" variant="outline" className={SMALL}>
          Inschakelen
        </Button>
      }
      title={`${item.description} opnieuw inschakelen?`}
      description="Techniekers kunnen het dan opnieuw kiezen bij het afmelden. De prijsgeschiedenis blijft behouden."
      action={reactivateMaterial}
      submitLabel="Inschakelen"
      onDone={onDone}
    >
      {() => <ItemFields item={item} />}
    </ActionDialog>
  );
}

/** Every price of an item, the newest first, with who saved it and when (US-74 AC-2). */
export function HistoryDialog({ item, name }: { item: PriceListItem; name: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className={SMALL}>
          Prijsgeschiedenis
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Prijsgeschiedenis: {name}</DialogTitle>
          <DialogDescription>Prijzen exclusief btw, de nieuwste datum eerst.</DialogDescription>
        </DialogHeader>
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className="py-1 pr-2 font-medium">
                Prijs
              </th>
              <th scope="col" className="py-1 pr-2 font-medium">
                Geldig vanaf
              </th>
              <th scope="col" className="py-1 font-medium">
                Bewaard
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {item.history.map((version) => (
              <tr key={version.id} className="align-top">
                <td className="py-2 pr-2 whitespace-nowrap tabular-nums">
                  {formatEuro(version.unitPriceCents)}
                </td>
                <td className="py-2 pr-2">{formatDate(version.validFrom)}</td>
                <td className="py-2">
                  {formatDateTime(version.createdAt)} door {version.createdByName}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="h-11 md:h-10">
              Sluiten
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
