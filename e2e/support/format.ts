/** `2032-03-05` as `05/03/2032`, the way the export file shows a day. */
export const shown = (day: string): string => day.split("-").reverse().join("/");
