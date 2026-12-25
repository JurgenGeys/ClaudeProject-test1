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
  noTasksInPeriod: (period: string) =>
    `Er zijn geen taken ${period}. Sleep een taak uit 'Niet ingepland' of`,
  newTaskFromEmpty: "maak een nieuwe taak aan",
  unplanned: "Niet ingepland",
  unplannedHint: "Taken zonder technieker.",
  /** Only on a wide screen: there is no dragging on a phone. */
  unplannedDragHint: "Sleep een taak op een technieker en een uur.",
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
    "Klik op een taak om ze te openen. Sleep ze om ze te verplaatsen, of neem ze op met de spatiebalk en schuif met de pijltjestoetsen. Datum, uur en technieker wijzig je ook met Bewerken op de taak.",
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

/** Moving a task by dragging it on the calendar (design B8, US-19 and US-20). Dutch. */
export const MOVE_MESSAGES = {
  moved: (task: string, day: string, time: string, technician: string) =>
    `Taak ${task} verplaatst naar ${day} om ${time} bij ${technician}.`,
  assigned: (task: string, technician: string, day: string, time: string) =>
    `Taak ${task} toegewezen aan ${technician}, ${day} om ${time}.`,
  unassigned: (task: string) => `Taak ${task} staat weer bij 'Niet ingepland'.`,
  today: (technician: string) =>
    `Deze taak is voor vandaag. Laat ${technician} het weten: hij krijgt geen melding.`,
  pickedUp: (task: string, technician: string) =>
    `Taak ${task} is opgepikt door ${technician} en ligt vast. Zet de taak eerst terug op de taakpagina als je ze wilt verplaatsen.`,
  finished: (task: string) => `Taak ${task} is afgewerkt en ligt vast.`,
  undo: "Ongedaan maken",
  toTask: "Naar de taak",
  reload: "Kalender herladen",
  close: "Melding sluiten",
  saving: "Bezig met bewaren…",
  /** For screen readers. */
  instructions:
    "Druk op spatie om de taak op te nemen. Verschuif met de pijltjestoetsen: omhoog en omlaag per kwartier, links en rechts naar een andere kolom. Druk op spatie om neer te zetten, of op Escape om te annuleren. Druk op Enter om de taak te openen.",
  pickedUpForDrag: (task: string, time: string, place: string) =>
    `Taak ${task} opgenomen. ${time}, ${place}.`,
  unplannedPlace: "niet ingepland",
  over: (time: string, place: string) => `${time}, ${place}.`,
  dropped: (task: string, time: string) => `Taak ${task} neergezet om ${time}.`,
  cancelled: (task: string) => `Verplaatsen van taak ${task} afgebroken.`,
} as const;
