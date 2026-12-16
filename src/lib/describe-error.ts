import { SiteUrlError } from "@/lib/site-url";

/**
 * What goes in the server log for a caught error: only the kind of problem, never its message,
 * because the message of an error can hold form data, an e-mail address or a database value.
 * For an error with a `code` (Postgres, Supabase Auth) the code and the HTTP `status` are added,
 * for example `Error 57P01` or `AuthApiError over_email_send_rate_limit 429`. A `SiteUrlError`
 * is a configuration problem whose message holds no personal data, so that one is kept.
 */
export function describeError(error: unknown): string {
  if (error instanceof SiteUrlError) {
    return error.message;
  }
  if (error && typeof error === "object" && "code" in error) {
    const { name, code, status } = error as { name?: unknown; code?: unknown; status?: unknown };
    const kind = error instanceof Error ? error.name : typeof name === "string" ? name : "error";
    return [kind, code, status]
      .filter((part) => part !== undefined)
      .map(String)
      .join(" ");
  }
  return error instanceof Error ? error.name : typeof error;
}
