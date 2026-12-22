import { NextResponse, type NextRequest } from "next/server";

import { getDb } from "@/db/client";
import { recordAccessDenied, recordAuditEvent, tryRecordAuditEvent } from "@/lib/audit";
import { AuthError, requireRole, type CurrentUser } from "@/lib/auth/session";
import { csvByteStream, exportFilename } from "@/lib/export/csv";
import { queryExportRows } from "@/lib/export/query";
import { exportPageHref, parseExportParams } from "@/lib/validation/export";
import { EXPORT_MESSAGES } from "@/lib/export/messages";
import { describeError } from "@/lib/describe-error";

function text(status: number, body: string): NextResponse {
  return new NextResponse(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** One value of a query parameter, or the list when it was given more than once (which is invalid). */
function param(url: URL, key: string): string | string[] | undefined {
  const values = url.searchParams.getAll(key);
  return values.length === 0 ? undefined : values.length === 1 ? values[0] : values;
}

/**
 * `GET /tasks/export/download?from=…&to=…&scope=completed|all` (design B4, chapter 6): the CSV
 * file for invoicing. Order of the steps:
 * 1. `requireRole("backoffice")` first (ADR-0002, rule 3); no data is read before;
 * 2. Zod validation of the parameters;
 * 3. one read through Drizzle, on the server;
 * 4. an invalid or empty request goes back to the export page (a fixed path, only validated
 *    values in the query: there is no open redirect) with `?problem=`; otherwise the file.
 * The file name is built from validated dates only. Nothing personal is logged.
 *
 * The export is the one place where a lot of customer data leaves the application at once, so
 * it is written in the audit log (ADR-0007): who, the period, the kind and the number of rows
 * (`tasks_exported`). The event is written **before** the file is handed out, and when writing
 * it fails there is no file (a 500): no export without a trace. A failing query is noted as
 * `failed`, best effort.
 *
 * The file is streamed (`csvByteStream`), so the answer is not limited to 4.5 MB on Vercel. The
 * event is still written before the first byte, on purpose: written afterwards, a download that
 * is aborted halfway (or a failing log) would leave data out without a trace. The price: the event
 * says "success" with the number of rows that were meant to go out, also if the client aborts.
 *
 * Once the first byte is out, the status (200) cannot change any more. A failure on the server
 * halfway (a row that cannot be written, a timeout, the memory limit of the function) ends the
 * stream with an error or cuts the connection: the browser sees a failed download, not a short
 * file that looks complete. The page then shows "Het bestand kon niet worden gemaakt"; the audit
 * event is already there (see above) and says "success". A row that cannot be written is logged
 * here (error type only); a timeout or the memory limit stops the function, and only the platform logs that.
 */
export async function GET(request: NextRequest) {
  let actor: CurrentUser;
  try {
    actor = await requireRole("backoffice");
  } catch (error) {
    if (error instanceof AuthError) {
      await recordAccessDenied(getDb(), error, {
        operation: "tasks/export",
        requiredRole: "backoffice",
      });
      if (error.code === "forbidden") {
        return text(403, "Deze pagina is niet voor jou bedoeld.");
      }
      if (error.code === "unavailable") {
        return text(503, "De aanmelding is tijdelijk niet beschikbaar. Probeer het later opnieuw.");
      }
      return text(401, "Je bent niet aangemeld.");
    }
    throw error;
  }

  const url = new URL(request.url);
  const parsed = parseExportParams({
    from: param(url, "from"),
    to: param(url, "to"),
    scope: param(url, "scope"),
  });
  if (!parsed.ok) {
    return NextResponse.redirect(new URL(exportPageHref(parsed), request.url), 303);
  }

  let rows;
  try {
    rows = await queryExportRows(getDb(), parsed.params);
  } catch (error) {
    console.error(`Export failed: ${describeError(error)}`);
    await tryRecordAuditEvent(getDb(), {
      action: "tasks_exported",
      outcome: "failed",
      actorId: actor.id,
      details: { from: parsed.params.from, to: parsed.params.to, scope: parsed.params.scope },
    });
    return text(500, EXPORT_MESSAGES.failed);
  }

  if (rows.length === 0) {
    return NextResponse.redirect(
      new URL(exportPageHref({ ...parsed.params, problem: "empty" }), request.url),
      303,
    );
  }

  try {
    await recordAuditEvent(getDb(), {
      action: "tasks_exported",
      outcome: "success",
      actorId: actor.id,
      details: {
        from: parsed.params.from,
        to: parsed.params.to,
        scope: parsed.params.scope,
        row_count: rows.length,
      },
    });
  } catch (error) {
    // No file without a trace in the log.
    console.error(`Writing the export to the audit log failed: ${describeError(error)}`);
    return text(500, EXPORT_MESSAGES.failed);
  }

  const filename = exportFilename(parsed.params.from, parsed.params.to);
  // A stream, without Content-Length: a non-streamed answer above 4.5 MB fails on Vercel.
  return new Response(
    csvByteStream(rows, undefined, (error) =>
      console.error(`Export stream failed: ${describeError(error)}`),
    ),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        // For the page, which shows "Het bestand met 12 taken is gedownload".
        "X-Export-Count": String(rows.length),
      },
    },
  );
}
