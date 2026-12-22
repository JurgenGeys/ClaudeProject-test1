import { getCompanyName } from "@/lib/company";

/**
 * Name and colors of the app on the home screen. Temporary until the house style is approved
 * (issue #227, decision of Jurgen, 22/12/2026, #268).
 */

const APP_SUFFIX = "Planning";

/** The theme colors of `src/app/globals.css` in hex; a test keeps the two equal. */
export const APP_COLORS = {
  primary: "#171717",
  primaryForeground: "#fafafa",
  background: "#ffffff",
} as const;

export function getAppName(): string {
  const companyName = getCompanyName();
  return companyName ? `${companyName} ${APP_SUFFIX}` : APP_SUFFIX;
}

/** The first letter of the app name, shown on the temporary icon. */
export function getAppInitial(): string {
  return ([...getAppName()][0] ?? APP_SUFFIX[0]).toLocaleUpperCase("nl-BE");
}
