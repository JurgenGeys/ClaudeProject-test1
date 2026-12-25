/** Shown by the screens of the calendar when there is no technician. Dutch, for end users. */
export const NO_TECHNICIANS_MESSAGES = {
  none: "Er zijn nog geen techniekers.",
  toTechnicians: "Naar Techniekers",
} as const;

/** Messages of the screen "Depot en startuur" (calendar design B9). Dutch, for end users. */
export const DEPOT_SETTINGS_MESSAGES = {
  depotSaved: "Depot bewaard.",
  startTimesSaved: (count: number) =>
    count === 0
      ? "Startuur bewaard."
      : `Startuur bewaard voor ${count === 1 ? "1 technieker" : `${count} techniekers`}.`,
  /** The summary above a refused form. */
  notSaved: (count: number) =>
    `Er is niets bewaard. ${
      count === 1 ? "Kijk het gemarkeerde veld na." : `Kijk de ${count} gemarkeerde velden na.`
    }`,
  /** Somebody else saved the depot or a start time after the page was opened. */
  changed: "Deze instellingen zijn intussen gewijzigd. Bekijk ze opnieuw.",
  reload: "Pagina herladen",
  noDepot:
    "Stel het adres van het depot in. Zonder dat adres kan de kalender de rit van en naar het depot niet berekenen.",
  startTimeNotSet: "Nog niet ingesteld: deze technieker kan niet mee in een automatisch voorstel.",
} as const;

/** Texts of the calendar (design B8). Dutch, for end users. */
export const CALENDAR_MESSAGES = {
  noTasksInColumn: "Geen taken",
  noTasksInPeriod: (period: string) => `Er zijn geen taken ${period}.`,
  newTaskFromEmpty: "Maak een nieuwe taak aan",
  unplanned: "Niet ingepland",
  unplannedHint: "Taken zonder technieker.",
  unplannedLate: "Te laat",
  nothingUnplanned: "Alle taken hebben een technieker.",
  openLater: (count: number) => `Nog ${count} andere open ${count === 1 ? "taak" : "taken"}`,
  addTechnicianFirst: "Voeg eerst een technieker toe.",
  startTimeNotSet: "startuur niet ingesteld",
  startLine: (time: string) => `startuur depot ${time}`,
  startInList: (time: string, note?: string) =>
    `${time} vertrek depot (startuur${note ? `, ${note}` : ""})`,
  locked: "ligt vast",
  switchedOff: "(uitgeschakeld)",
  warnings: (count: number) => `${count} ${count === 1 ? "waarschuwing" : "waarschuwingen"}`,
  overlap: (minutes: number) =>
    `overlapt: ${minutes} ${minutes === 1 ? "minuut" : "minuten"} te weinig tijd`,
  openHint:
    "Klik op een taak om ze te openen. Datum, uur en technieker wijzig je daar met Bewerken.",
  moveHint: "Iets verplaatsen? Tik op de taak en kies Bewerken.",
} as const;

/** Another start time for one day (calendar design B8, US-27). Dutch, for end users. */
export const DAY_START_MESSAGES = {
  /** After the time on the calendar, only for a day with another start time. */
  onlyThisDay: (today: boolean) => (today ? "enkel vandaag" : "enkel deze dag"),
  title: (name: string, day: string) => `Startuur van ${name} op ${day}`,
  usual: (firstName: string, time: string) =>
    `Standaard vertrekt ${firstName} om ${time} op het depot.`,
  noUsual: "Er is geen standaard startuur ingesteld.",
  field: "Startuur voor deze dag",
  // Without "de waarschuwingen worden opnieuw berekend": that comes with the travel time (BT-K10).
  hint: "Per kwartier. De geplande uren van de taken blijven staan.",
  cancel: "Annuleren",
  reset: "Terug naar standaard",
  save: "Bewaren",
  saving: "Bezig met bewaren…",
  saved: (name: string, day: string, time: string) => `Startuur van ${name} op ${day} is ${time}.`,
  restored: (name: string, day: string, time: string | null) =>
    time === null
      ? `${name} heeft op ${day} geen afwijkend startuur meer.`
      : `${name} vertrekt op ${day} weer om zijn standaard startuur, ${time}.`,
  /** The column of B9. */
  deviations: "Afwijkingen",
  noDeviations: "geen",
} as const;
