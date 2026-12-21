/**
 * Made-up reference data and the argument parser of the volume seed. Pure functions only, so they
 * can be tested without a database. Nothing here is real: names, streets and phone numbers are
 * invented and the e-mail addresses end in `.example` (RFC 2606).
 */

export type VolumeOptions = {
  /** Years of history; the last days of it lie in the near future (planned work). */
  years: number;
  customers: number;
  tasks: number;
  technicians: number;
  backoffice: number;
};

/** What a KMO at the top of its range looks like: ten years, 20 technicians, 3 office users. */
export const DEFAULT_VOLUME: VolumeOptions = {
  years: 10,
  customers: 3000,
  tasks: 250_000,
  technicians: 20,
  backoffice: 3,
};

const LIMITS: Record<keyof VolumeOptions, { min: number; max: number }> = {
  years: { min: 1, max: 30 },
  customers: { min: 10, max: 100_000 },
  tasks: { min: 100, max: 2_000_000 },
  technicians: { min: 1, max: 200 },
  backoffice: { min: 1, max: 50 },
};

/** Reads `--tasks=1000 --customers=50 ...`; unknown or invalid arguments throw with an explanation. */
export function parseVolumeArgs(argv: readonly string[]): VolumeOptions {
  const options: VolumeOptions = { ...DEFAULT_VOLUME };
  for (const argument of argv) {
    const match = /^--([a-z]+)=(\d+)$/.exec(argument);
    const key = match?.[1] as keyof VolumeOptions | undefined;
    if (!match || !key || !Object.hasOwn(LIMITS, key)) {
      throw new Error(
        `Unknown argument "${argument}". Use ${Object.keys(LIMITS)
          .map((name) => `--${name}=<number>`)
          .join(", ")}.`,
      );
    }
    const value = Number(match[2]);
    const { min, max } = LIMITS[key];
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      throw new Error(`--${key} must be a whole number from ${min} to ${max}.`);
    }
    options[key] = value;
  }
  return options;
}

/** A PostgreSQL text array literal of fixed, trusted strings (`array['a','b']`). */
export function sqlTextArray(values: readonly string[]): string {
  return `array[${values.map((value) => `'${value.replaceAll("'", "''")}'`).join(",")}]::text[]`;
}

export const FIRST_NAMES = [
  "Jan",
  "Kevin",
  "Tom",
  "Bram",
  "Dirk",
  "Wim",
  "Koen",
  "Peter",
  "Stijn",
  "Joris",
  "Bart",
  "Maarten",
  "Nick",
  "Gert",
  "Luc",
  "Sofie",
  "An",
  "Els",
  "Katrien",
  "Lies",
];

export const SURNAMES = [
  "Peeters",
  "Janssens",
  "Maes",
  "Jacobs",
  "Mertens",
  "Willems",
  "Claes",
  "Goossens",
  "Wouters",
  "De Smet",
  "Dewaele",
  "Hermans",
  "Aerts",
  "Vermeulen",
  "Pauwels",
  "Lambrechts",
  "Segers",
  "Verbeke",
  "Stevens",
  "Hendrickx",
  "Michiels",
  "Cools",
  "Verhoeven",
  "Bogaerts",
  "Van den Broeck",
  "Smets",
  "Huybrechts",
  "Wuyts",
  "Dierckx",
  "Beckers",
];

export const BUSINESS_PREFIXES = [
  "Bakkerij",
  "Café",
  "Fam.",
  "Restaurant",
  "Slagerij",
  "Apotheek",
  "Garage",
  "Kapsalon",
  "Hotel",
  "Supermarkt",
  "Brouwerij",
  "Tandartspraktijk",
  "Bouwbedrijf",
  "Schrijnwerkerij",
  "Frituur",
];

export const CITIES: readonly (readonly [string, string])[] = [
  ["Turnhout", "2300"],
  ["Mol", "2400"],
  ["Geel", "2440"],
  ["Herentals", "2200"],
  ["Lier", "2500"],
  ["Mechelen", "2800"],
  ["Antwerpen", "2000"],
  ["Kasterlee", "2460"],
  ["Beerse", "2340"],
  ["Oud-Turnhout", "2360"],
  ["Hoogstraten", "2320"],
  ["Westerlo", "2260"],
  ["Lommel", "3920"],
  ["Hasselt", "3500"],
  ["Leuven", "3000"],
  ["Gent", "9000"],
];

export const STREETS = [
  "Gasthuisstraat",
  "Kerkstraat",
  "Stationsstraat",
  "Molenstraat",
  "Dorpsstraat",
  "Nijverheidslaan",
  "Steenweg op Mol",
  "Markt",
  "Schoolstraat",
  "Heidestraat",
];

export const INSTRUCTION_PARTS = [
  "Jaarlijks onderhoud van de koelinstallatie.",
  "Koelcel haalt de temperatuur niet meer, eerst de condensor controleren.",
  "Filters vervangen en de afvoer van de condensatie nakijken.",
  "Klant meldt een vreemd geluid bij het opstarten van de compressor.",
  "Lekdetectie uitvoeren en het koudemiddelregister bijwerken.",
  "Airco in de vergaderzaal blaast warme lucht, thermostaat nakijken.",
  "Inspectie voor de keuring, attest meenemen.",
  "Toegang via de achterdeur, bel eerst aan bij de eigenaar.",
  "Vervang de ventilatormotor van de verdamper, onderdeel ligt klaar in het magazijn.",
  "Na het werk de installatie testen en de klant een korte uitleg geven.",
];

export const CANCELLATION_REASONS = [
  "Klant heeft de afspraak afgebeld.",
  "Probleem bleek vanzelf opgelost.",
  "Dubbel ingepland.",
  "Klant is niet bereikbaar, nieuwe afspraak volgt.",
];

export const COMPLETION_NOTES = [
  "Filters vervangen, installatie werkt weer.",
  "Onderdeel besteld, volgende week terugkomen.",
  "Klant tevreden, geen verdere opmerkingen.",
  "Condensor gereinigd en afvoer vrijgemaakt.",
];

export const CORRECTION_REASONS = [
  "Verplaatsing werd meegeteld.",
  "Extra werk dat niet was opgegeven.",
  "Pauze werd niet afgetrokken.",
];
