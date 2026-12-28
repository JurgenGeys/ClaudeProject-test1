/** Messages of the price list (design facturatie F1). Dutch, for end users. */
import { formatDate } from "@/lib/time/format";

import { formatEuro } from "./money";

function priceFrom(unitPriceCents: number, validFrom: string): string {
  return `${formatEuro(unitPriceCents)} vanaf ${formatDate(validFrom)}`;
}

export const PRICE_LIST_MESSAGES = {
  rateSaved: (cents: number, validFrom: string) =>
    `Uurtarief bewaard: ${priceFrom(cents, validFrom)}.`,
  priceSaved: (cents: number, validFrom: string) =>
    `Prijs bewaard: ${priceFrom(cents, validFrom)}.`,
  validFromTooEarly: (earliest: string) =>
    `'Geldig vanaf' mag niet vóór ${formatDate(earliest)} liggen.`,
  materialAdded: "Materiaal toegevoegd.",
  materialSaved: "Materiaal bewaard.",
  materialDeactivated: "Materiaal uitgeschakeld.",
  materialReactivated: "Materiaal opnieuw ingeschakeld.",
  zeroRate:
    "Een uurtarief van € 0,00 betekent dat alle arbeid gratis aangerekend wordt. Toch bewaren?",
  notFound: "Dit materiaal bestaat niet (meer). Laad de pagina opnieuw.",
  changed: "De prijslijst is intussen gewijzigd. Bekijk ze opnieuw.",
  reload: "Pagina herladen",
  noneFound: (text: string) => `Geen materiaal gevonden voor '${text}'.`,
} as const;
