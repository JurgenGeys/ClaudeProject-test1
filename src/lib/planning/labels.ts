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
  noTechnicians: "Er zijn nog geen techniekers.",
  toTechnicians: "Naar Techniekers",
  startTimeNotSet: "Nog niet ingesteld: deze technieker kan niet mee in een automatisch voorstel.",
} as const;
