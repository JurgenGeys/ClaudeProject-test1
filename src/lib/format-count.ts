/**
 * A whole number for people, with a no-break space between the thousands: 2000 becomes "2 000" and
 * 20000 becomes "20 000" (Belgian Dutch also writes it with a point; the space is what the design
 * uses). A no-break space, so the number never splits over two lines. Done by hand instead of with
 * `Intl.NumberFormat`: for `nl-BE` ICU leaves four digits alone ("2000"), and the output of ICU
 * differs between Node versions.
 */
export function formatCount(count: number): string {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError(`Not a count: ${count}`);
  }
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
}
