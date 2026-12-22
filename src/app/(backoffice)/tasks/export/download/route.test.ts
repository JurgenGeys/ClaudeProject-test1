import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// The audit log has its own tests (`src/lib/audit`, `src/db/audit-events.db.test.ts`); here the
// writer only records what the action asks of it.
const audit = vi.hoisted(() => ({
  record: vi.fn(),
  records: vi.fn(),
  tryRecord: vi.fn(),
  denied: vi.fn(),
  blocked: vi.fn(),
  resetRefused: vi.fn(),
}));
vi.mock("@/lib/audit", () => ({
  recordAuditEvent: (...args: unknown[]) => audit.record(...args),
  recordAuditEvents: (...args: unknown[]) => audit.records(...args),
  tryRecordAuditEvent: (...args: unknown[]) => audit.tryRecord(...args),
  recordAccessDenied: (...args: unknown[]) => audit.denied(...args),
  tryRecordLoginBlocked: (...args: unknown[]) => audit.blocked(...args),
  tryRecordPasswordResetRefused: (...args: unknown[]) => audit.resetRefused(...args),
}));

const { requireRole, queryExportRows } = vi.hoisted(() => ({
  requireRole: vi.fn(),
  queryExportRows: vi.fn(),
}));
vi.mock("@/lib/auth/session", async () => {
  class AuthError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }
  return { requireRole, AuthError };
});
vi.mock("@/lib/export/query", () => ({ queryExportRows }));
vi.mock("@/db/client", () => ({ getDb: () => ({}) }));

import { AuthError, type AuthErrorCode } from "@/lib/auth/session";
import { buildCsv, CSV_BOM, EXPORT_COLUMNS, type ExportRow } from "@/lib/export/csv";

import { GET } from "./route";

const row: ExportRow = {
  number: 1042,
  completedDay: "2026-11-02",
  customerName: "Bakkerij",
  street: "Straat 1",
  postalCode: "2300",
  city: "Turnhout",
  technicianName: "Kevin Wouters",
  workType: "maintenance",
  instructions: "Onderhoud",
  minutes: 90,
  notes: null,
  status: "completed",
};

const call = (query: string) =>
  GET(new NextRequest(`http://localhost:3000/tasks/export/download${query}`));
const GOOD = "?from=2026-11-01&to=2026-11-30&scope=completed";

beforeEach(() => {
  vi.resetAllMocks();
  requireRole.mockResolvedValue({ id: "u1", role: "backoffice" });
  queryExportRows.mockResolvedValue([row]);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("GET /tasks/export/download", () => {
  it("checks the backoffice role before anything is read", async () => {
    requireRole.mockRejectedValue(new AuthError("forbidden"));
    const response = await call(GOOD);
    expect(requireRole).toHaveBeenCalledWith("backoffice");
    expect(response.status).toBe(403);
    expect(queryExportRows).not.toHaveBeenCalled();
  });

  it.each([
    ["unauthenticated", 401],
    ["inactive", 401],
    ["password-pending", 401],
    ["forbidden", 403],
    ["unavailable", 503],
  ])("answers %s with %i and no file", async (code, status) => {
    requireRole.mockRejectedValue(new AuthError(code as AuthErrorCode));
    const response = await call(GOOD);
    expect(response.status).toBe(status);
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(queryExportRows).not.toHaveBeenCalled();
  });

  it("answers with a stream: the first read holds only the BOM and the header line, the rest follows later", async () => {
    const many = Array.from({ length: 1200 }, (_, i) => ({
      ...row,
      number: 5000 + i,
      customerName: `Café Zoë ${i} 🍺`,
    }));
    queryExportRows.mockResolvedValue(many);
    const response = await call(GOOD);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-length")).toBeNull();
    expect(response.headers.get("x-export-count")).toBe("1200");

    // A buffered answer has the whole file in its first read; a stream does not.
    const reader = response.body!.getReader();
    const first = await reader.read();
    const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
    expect(decoder.decode(first.value)).toBe(`${CSV_BOM}${EXPORT_COLUMNS.join(";")}\r\n`);
    const parts: Uint8Array[] = [first.value!];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
    }
    expect(parts.length).toBeGreaterThan(2);
    const bytes = Buffer.concat(parts);
    expect(bytes.equals(Buffer.from(buildCsv(many), "utf8"))).toBe(true);
  });

  it("ends the stream with an error, and logs it without the data, when a row cannot be written", async () => {
    queryExportRows.mockResolvedValue([
      row,
      { ...row, completedDay: "geen datum", customerName: "Geheim" },
    ]);
    const response = await call(GOOD);
    const reader = response.body!.getReader();
    await reader.read(); // the header line comes out
    await expect(reader.read()).rejects.toThrow(/Invalid date/);
    expect(console.error).toHaveBeenCalledWith("Export stream failed: RangeError");
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).not.toContain("geen datum");
    expect(logged).not.toContain("Geheim");
  });

  it("writes the audit event before the first byte is read", async () => {
    const response = await call(GOOD);
    expect(audit.record).toHaveBeenCalledTimes(1);
    await response.arrayBuffer();
    expect(audit.record).toHaveBeenCalledTimes(1);
  });

  it("returns the file with the right headers, BOM and a safe file name", async () => {
    const response = await call(GOOD);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="taken-2026-11-01-tot-2026-11-30.csv"',
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-export-count")).toBe("1");
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes.slice(3))).toContain(
      "1042;02/11/2026;Bakkerij;Straat 1, 2300 Turnhout;Kevin Wouters;Onderhoud;Onderhoud;1,5;;Afgewerkt",
    );
  });

  it("passes the validated period and scope to the query", async () => {
    await call("?from=2026-11-01&to=2026-11-30&scope=all");
    expect(queryExportRows).toHaveBeenCalledWith(expect.anything(), {
      from: "2026-11-01",
      to: "2026-11-30",
      scope: "all",
    });
  });

  it("goes back to the export page with 'empty' when there is nothing to export", async () => {
    queryExportRows.mockResolvedValue([]);
    const response = await call(GOOD);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/tasks/export?from=2026-11-01&to=2026-11-30&scope=completed&problem=empty",
    );
  });

  it.each([
    ["", "missing", "/tasks/export?scope=completed&problem=missing"],
    [
      "?from=2026-11-30&to=2026-11-01",
      "reversed",
      "/tasks/export?from=2026-11-30&to=2026-11-01&scope=completed&problem=reversed",
    ],
    [
      "?from=2026-01-01&to=2027-01-02",
      "toolong",
      "/tasks/export?from=2026-01-01&to=2027-01-02&scope=completed&problem=toolong",
    ],
    [
      "?from=2026-11-01&to=2026-11-30&scope=bad",
      "scope",
      "/tasks/export?from=2026-11-01&to=2026-11-30&scope=completed&problem=scope",
    ],
  ])("redirects an invalid request %j to the export page (%s)", async (query, _problem, path) => {
    const response = await call(query);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`http://localhost:3000${path}`);
    expect(queryExportRows).not.toHaveBeenCalled();
  });

  it("never redirects anywhere else: hostile values do not end up in the address", async () => {
    const response = await call(
      "?from=https://evil.example&to=//evil.example&scope=//evil.example&next=https://evil.example",
    );
    const location = new URL(response.headers.get("location")!);
    expect(location.origin).toBe("http://localhost:3000");
    expect(location.pathname).toBe("/tasks/export");
    expect(location.search).not.toContain("evil");
  });

  it("answers 500 without personal data in the log when the database fails", async () => {
    queryExportRows.mockRejectedValue(new Error("duplicate key for jan@example.com"));
    const response = await call(GOOD);
    expect(response.status).toBe(500);
    expect(response.headers.get("content-disposition")).toBeNull();
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).not.toContain("jan@example.com");
  });
});

describe("GET /tasks/export/download: the audit log (ADR-0007)", () => {
  it("notes a successful export with the period, the kind and the number of rows", async () => {
    const response = await call(GOOD);
    expect(response.status).toBe(200);
    expect(audit.record).toHaveBeenCalledWith(expect.anything(), {
      action: "tasks_exported",
      outcome: "success",
      actorId: "u1",
      details: { from: "2026-11-01", to: "2026-11-30", scope: "completed", row_count: 1 },
    });
    // No customer data in the log: the details only hold the period, the kind and a number.
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain("Bakkerij");
  });

  it("writes the event before it hands out the file, and gives no file when that fails", async () => {
    audit.record.mockRejectedValue(new Error("audit down"));
    const response = await call(GOOD);
    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(await response.text()).not.toContain("Bakkerij");
  });

  it("notes a failed query as failed, best effort, and gives no file", async () => {
    queryExportRows.mockRejectedValue(new Error("db down"));
    const response = await call(GOOD);
    expect(response.status).toBe(500);
    expect(audit.tryRecord).toHaveBeenCalledWith(expect.anything(), {
      action: "tasks_exported",
      outcome: "failed",
      actorId: "u1",
      details: { from: "2026-11-01", to: "2026-11-30", scope: "completed" },
    });
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("notes nothing for an empty result or an invalid request", async () => {
    queryExportRows.mockResolvedValue([]);
    await call(GOOD);
    await call("");
    expect(audit.record).not.toHaveBeenCalled();
    expect(audit.tryRecord).not.toHaveBeenCalled();
  });

  it("notes a refused role through the access-denied writer, and writes no export", async () => {
    const denied = new AuthError("forbidden");
    requireRole.mockRejectedValue(denied);
    await call(GOOD);
    expect(audit.denied).toHaveBeenCalledWith(expect.anything(), denied, {
      operation: "tasks/export",
      requiredRole: "backoffice",
    });
    expect(audit.record).not.toHaveBeenCalled();
  });
});
