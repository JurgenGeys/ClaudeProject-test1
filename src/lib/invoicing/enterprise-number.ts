/**
 * The Belgian enterprise number (US-65 AC-4): 10 digits, starting with 0 or 1, of which the last
 * two are a check number: 97 minus the first eight modulo 97. It is kept as the 10 digits.
 */

/** The 10 digits of a number typed as `BE 0000.000.097`, or `null` when it is not a valid one. */
export function normalizeEnterpriseNumber(text: string): string | null {
  const digits = text.replace(/^\s*BE/i, "").replace(/[\s.]/g, "");
  if (!/^[01]\d{9}$/.test(digits)) {
    return null;
  }
  const checkNumber = 97 - (Number(digits.slice(0, 8)) % 97);
  return checkNumber === Number(digits.slice(8)) ? digits : null;
}

/** `0000000097` as `BE 0000.000.097`. */
export function formatEnterpriseNumber(digits: string): string {
  return `BE ${digits.slice(0, 4)}.${digits.slice(4, 7)}.${digits.slice(7)}`;
}
