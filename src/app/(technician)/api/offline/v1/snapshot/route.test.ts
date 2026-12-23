// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthError, type AuthErrorCode } from "@/lib/auth/session";
import { offlineSnapshotSchema, type SnapshotTask } from "@/lib/offline/schemas";

import { GET } from "./route";

vi.mock("server-only", () => ({}));

const h = vi.hoisted(() => ({
  requireRole: vi.fn(),
  getCurrentSession: vi.fn(),
  querySnapshotTasks: vi.fn(),
  recordAccessDenied: vi.fn(),
  tryRecordAuditEvent: vi.fn(),
  signOut: vi.fn(),
  deleteCookie: vi.fn(),
}));

vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  requireRole: h.requireRole,
  getCurrentSession: h.getCurrentSession,
}));
vi.mock("@/db/client", () => ({ getDb: () => ({ select: h.querySnapshotTasks }) }));
vi.mock("@/lib/audit", () => ({
  recordAccessDenied: h.recordAccessDenied,
  tryRecordAuditEvent: h.tryRecordAuditEvent,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { signOut: h.signOut } }),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [{ name: "sb-local-auth-token" }],
    delete: h.deleteCookie,
  }),
}));

const USER = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "kevin@example.com",
  fullName: "Kevin Wouters",
  role: "technician",
};
const SESSION = {
  id: "5e5510a9-0000-4000-8000-000000000001",
  startedAt: new Date("2026-11-20T06:00:00Z"),
};
const TASK: SnapshotTask = {
  number: 1042,
  status: "assigned",
  customerName: "Bakkerij Janssens",
  workType: "maintenance",
  scheduledDate: "2026-11-24",
  startTime: "09:00:00",
  estimatedMinutes: 45,
  locationStreet: "Straat 1",
  locationPostalCode: "2300",
  locationCity: "Turnhout",
  customerPhone: null,
  customerNotes: null,
  instructions: "Onderhoud",
  version: "2026-11-23T18:44:00.123456Z",
  pickedUpAt: null,
};

/** The query builder of the fake database: every step returns itself, awaiting gives the rows. */
function rowsQuery(rows: unknown[]) {
  const query: Record<string, unknown> = {};
  for (const step of ["from", "innerJoin", "where"]) {
    query[step] = () => query;
  }
  query.orderBy = async () => rows;
  return query;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ now: new Date("2026-11-23T23:30:00Z") });
  vi.stubEnv("COMPANY_PHONE", "014 00 00 00");
  h.requireRole.mockResolvedValue(USER);
  h.getCurrentSession.mockResolvedValue(SESSION);
  h.querySnapshotTasks.mockReturnValue(rowsQuery([TASK]));
});

async function answer() {
  const response = await GET();
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  return { status: response.status, body: await response.json() };
}

describe("GET /api/offline/v1/snapshot", () => {
  it("answers the technician with his saved copy, valid for the shared schema", async () => {
    const { status, body } = await answer();

    expect(status).toBe(200);
    expect(h.requireRole).toHaveBeenCalledWith("technician");
    expect(offlineSnapshotSchema.parse(body)).toEqual({
      account: { id: USER.id, name: "Kevin Wouters" },
      session: {
        tag: SESSION.id,
        startedAt: "2026-11-20T06:00:00.000Z",
        expiresAt: "2026-11-27T06:00:00.000Z",
      },
      serverTime: "2026-11-23T23:30:00.000Z",
      // Already the next day in Belgium.
      today: "2026-11-24",
      companyPhone: "014 00 00 00",
      tasks: [TASK],
      rejected: [],
    });
  });

  it("sends no e-mail address and leaves the office number out when it is not set", async () => {
    vi.stubEnv("COMPANY_PHONE", "");
    const { body } = await answer();
    expect(body.companyPhone).toBeNull();
    expect(JSON.stringify(body)).not.toContain(USER.email);
  });

  it.each<[AuthErrorCode, number, string]>([
    ["unauthenticated", 401, "signed_out"],
    ["password-pending", 401, "signed_out"],
    ["invite-expired", 401, "signed_out"],
    ["reset-pending", 401, "signed_out"],
    ["reset-expired", 401, "signed_out"],
    ["session-expired", 401, "session_expired"],
    ["inactive", 403, "account_inactive"],
    ["forbidden", 403, "forbidden"],
    ["unavailable", 503, "retry"],
  ])("refuses a caller that is %s with %i %s and reads nothing", async (code, status, error) => {
    h.requireRole.mockRejectedValue(new AuthError(code, USER.id));

    expect(await answer()).toEqual({ status, body: { error } });
    expect(h.querySnapshotTasks).not.toHaveBeenCalled();
    expect(h.getCurrentSession).not.toHaveBeenCalled();
    // Only an expired session is ended.
    expect(h.signOut).toHaveBeenCalledTimes(code === "session-expired" ? 1 : 0);
  });

  it("ends a session older than 7 days: notes session_expired and then revokes it", async () => {
    h.requireRole.mockRejectedValue(new AuthError("session-expired", USER.id));
    h.signOut.mockResolvedValue({ error: null });

    expect(await answer()).toEqual({ status: 401, body: { error: "session_expired" } });
    expect(h.tryRecordAuditEvent).toHaveBeenCalledWith(expect.anything(), {
      action: "session_expired",
      outcome: "refused",
      actorId: USER.id,
      objectId: USER.id,
    });
    expect(h.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(h.deleteCookie).toHaveBeenCalledWith(
      expect.objectContaining({ name: "sb-local-auth-token" }),
    );
    expect(h.tryRecordAuditEvent.mock.invocationCallOrder[0]).toBeLessThan(
      h.signOut.mock.invocationCallOrder[0]!,
    );
  });

  it("offers a refusal to the audit log, and writes nothing for an allowed caller", async () => {
    await answer();
    expect(h.recordAccessDenied).not.toHaveBeenCalled();
    expect(h.tryRecordAuditEvent).not.toHaveBeenCalled();
    expect(h.signOut).not.toHaveBeenCalled();

    const refused = new AuthError("forbidden", USER.id);
    h.requireRole.mockRejectedValue(refused);
    await answer();
    expect(h.recordAccessDenied).toHaveBeenCalledWith(expect.anything(), refused, {
      operation: "offline/snapshot",
      requiredRole: "technician",
    });
  });

  it("asks to try again when the session cannot be read", async () => {
    h.getCurrentSession.mockResolvedValue(null);
    expect(await answer()).toEqual({ status: 503, body: { error: "retry" } });
  });

  it.each([
    ["the database fails", () => Promise.reject(new Error("select failed for Bakkerij"))],
    ["a row holds more than A41", async () => [{ ...TASK, customerEmail: "klant@example.com" }]],
  ])("sends no data and logs no values when %s", async (_name, rows) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    h.querySnapshotTasks.mockReturnValue({
      ...rowsQuery([]),
      from: () => ({
        innerJoin: () => ({ where: () => ({ orderBy: rows }) }),
      }),
    });

    expect(await answer()).toEqual({ status: 503, body: { error: "retry" } });
    expect(log.mock.calls.flat().join(" ")).not.toMatch(/Bakkerij|klant@/);
    log.mockRestore();
  });
});
