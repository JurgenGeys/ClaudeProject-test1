import { afterEach, describe, expect, it, vi } from "vitest";

import { MAX_CORRECTED_MINUTES, MAX_WORKED_MINUTES } from "@/lib/tasks/limits";
import {
  AUDIT_ACTIONS,
  AUDIT_EVENTS,
  AuditEventError,
  checkAuditEvent,
  type AuditEvent,
  CUSTOMER_CHANGED_FIELDS,
} from "./events";

const actor = "11111111-1111-4111-8111-111111111111";
const object = "22222222-2222-4222-8222-222222222222";

/** Keys that must never be allowed in `details` (ADR-0007, "Wat nooit in het logboek komt"). */
const FORBIDDEN_KEYS = [
  "email",
  "e_mail",
  "mail",
  "password",
  "wachtwoord",
  "token",
  "token_hash",
  "secret",
  "name",
  "full_name",
  "phone",
  "note",
  "notes",
  "ip",
  "ip_address",
  "user_agent",
  "address",
  "session_id",
];

function shapeKeysOf(schema: unknown): string[] {
  return Object.keys((schema as { shape: Record<string, unknown> }).shape);
}

describe("the list of audit events", () => {
  it("has every event of ADR-0007", () => {
    expect([...AUDIT_ACTIONS].sort()).toEqual(
      [
        "access_denied",
        "auth_ban_repaired",
        "customer_created",
        "customer_updated",
        "depot_updated",
        "technician_start_time_updated",
        "hours_corrected",
        "invitation_resent",
        "invitation_revoked",
        "link_verified",
        "login_blocked",
        "login_failed",
        "login_refused_inactive",
        "login_succeeded",
        "login_unblocked",
        "password_reset_requested",
        "password_set",
        "price_changed",
        "price_item_created",
        "price_item_deactivated",
        "price_item_reactivated",
        "price_item_updated",
        "session_expired",
        "task_cancelled",
        "task_completed",
        "task_created",
        "task_invoice_undone",
        "task_invoiced",
        "task_moved",
        "task_reset",
        "task_updated",
        "tasks_exported",
        "technician_deactivated",
        "technician_invited",
        "technician_reactivated",
      ].sort(),
    );
  });

  it("allows no key for an e-mail address, name, phone number, note, secret or IP address in any event", () => {
    for (const action of AUDIT_ACTIONS) {
      const keys = shapeKeysOf(AUDIT_EVENTS[action].details);
      for (const key of keys) {
        expect(FORBIDDEN_KEYS, `${action}.${key}`).not.toContain(key.toLowerCase());
      }
    }
  });

  it("refuses an unknown key in the details of every event", () => {
    for (const action of AUDIT_ACTIONS) {
      const result = AUDIT_EVENTS[action].details.safeParse({ extra_key: "x" });
      expect(result.success, action).toBe(false);
    }
  });

  it("has an object type only for events that are about one object, and a result for each", () => {
    for (const action of AUDIT_ACTIONS) {
      const definition = AUDIT_EVENTS[action];
      expect(definition.outcomes.length, action).toBeGreaterThan(0);
    }
    expect(AUDIT_EVENTS.login_failed.objectType).toBeNull();
    expect(AUDIT_EVENTS.login_blocked.objectType).toBeNull();
    expect(AUDIT_EVENTS.tasks_exported.objectType).toBeNull();
    expect(AUDIT_EVENTS.access_denied.objectType).toBeNull();
    expect(AUDIT_EVENTS.task_created.objectType).toBe("task");
    expect(AUDIT_EVENTS.customer_updated.objectType).toBe("customer");
    expect(AUDIT_EVENTS.technician_deactivated.objectType).toBe("profile");
  });
});

describe("auth_ban_repaired (issue #176)", () => {
  it("accepts a profile and a direction, without an actor", () => {
    expect(
      checkAuditEvent({
        action: "auth_ban_repaired",
        outcome: "success",
        objectId: object,
        details: { direction: "blocked" },
      }),
    ).toEqual({
      actorId: null,
      action: "auth_ban_repaired",
      outcome: "success",
      objectType: "profile",
      objectId: object,
      details: { direction: "blocked" },
    });
  });

  it("needs a direction from the fixed list, and allows nothing else in the details", () => {
    const base = { action: "auth_ban_repaired", outcome: "success", objectId: object };
    for (const details of [
      {},
      { direction: "sideways" },
      { direction: "blocked", email: "jan@voorbeeld.be" },
      { direction: "blocked", ip: "203.0.113.7" },
      { direction: "blocked", name: "Kevin Wouters" },
    ]) {
      expect(() => checkAuditEvent({ ...base, details } as unknown as AuditEvent)).toThrow(
        AuditEventError,
      );
    }
    expect(() =>
      checkAuditEvent({ ...base, outcome: "refused", details: { direction: "blocked" } } as never),
    ).toThrow(/result is not allowed/);
  });
});

describe("checkAuditEvent", () => {
  it("turns a valid event into the values to store", () => {
    expect(
      checkAuditEvent({
        action: "task_cancelled",
        outcome: "success",
        actorId: actor,
        objectId: object,
        details: { from_status: "assigned", to_status: "cancelled" },
      }),
    ).toEqual({
      actorId: actor,
      action: "task_cancelled",
      outcome: "success",
      objectType: "task",
      objectId: object,
      details: { from_status: "assigned", to_status: "cancelled" },
    });
  });

  it("stores no details for an event without keys, and no actor or object when there is none", () => {
    expect(checkAuditEvent({ action: "login_unblocked", outcome: "success" })).toEqual({
      actorId: null,
      action: "login_unblocked",
      outcome: "success",
      objectType: null,
      objectId: null,
      details: null,
    });
  });

  it("makes the compiler demand the details that an event needs, and refuses them at run time too", () => {
    // @ts-expect-error `customer_created` is a required key of the details of `task_created`
    const missing: AuditEvent = { action: "task_created", outcome: "success" };
    expect(() => checkAuditEvent(missing)).toThrow(AuditEventError);
    // @ts-expect-error `refused` is not a result of `task_created`
    const wrongResult: AuditEvent = {
      action: "task_created",
      outcome: "refused",
      details: { customer_created: true },
    };
    expect(() => checkAuditEvent(wrongResult)).toThrow(AuditEventError);
  });

  it("refuses an unknown event", () => {
    const event = { action: "made_up", outcome: "success" } as unknown as AuditEvent;
    expect(() => checkAuditEvent(event)).toThrow(AuditEventError);
  });

  it("refuses a result that the event does not have", () => {
    const event = {
      action: "task_created",
      outcome: "refused",
      details: { customer_created: false },
    };
    expect(() => checkAuditEvent(event as unknown as AuditEvent)).toThrow(/result is not allowed/);
  });

  it("refuses a key that the event does not allow, and names no value", () => {
    const event = {
      action: "task_created",
      outcome: "success",
      details: { customer_created: false, email: "jan@voorbeeld.be" },
    };
    let message = "";
    try {
      checkAuditEvent(event as unknown as AuditEvent);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain("unrecognized_keys");
    expect(message).not.toContain("jan@voorbeeld.be");
  });

  it("refuses an actor or object that is not a UUID", () => {
    expect(() =>
      checkAuditEvent({ action: "login_unblocked", outcome: "success", actorId: "jan" }),
    ).toThrow(/actor/);
    expect(() =>
      checkAuditEvent({ action: "login_unblocked", outcome: "success", objectId: "x" }),
    ).toThrow(/object/);
  });

  it("refuses an object for an event that has none", () => {
    expect(() =>
      checkAuditEvent({
        action: "login_blocked",
        outcome: "refused",
        objectId: object,
        details: { rule: "ip" },
      }),
    ).toThrow(/no object/);
  });

  it("US-65 AC-1: accepts a save of a customer that changed every field, by name only", () => {
    expect(
      checkAuditEvent({
        action: "customer_updated",
        outcome: "success",
        objectId: object,
        details: { changed_fields: [...CUSTOMER_CHANGED_FIELDS] },
      }),
    ).toMatchObject({ action: "customer_updated" });
  });

  it("refuses field names that are not on the list in changed_fields", () => {
    expect(() =>
      checkAuditEvent({
        action: "task_updated",
        outcome: "success",
        objectId: object,
        details: { changed_fields: ["password"] as never },
      }),
    ).toThrow(AuditEventError);
  });

  it("keeps no object type without an object (a reset request for an unknown address)", () => {
    expect(
      checkAuditEvent({ action: "password_reset_requested", outcome: "success" }),
    ).toMatchObject({
      objectType: null,
      objectId: null,
    });
  });

  it("only takes an operation name that looks like a name", () => {
    expect(() =>
      checkAuditEvent({
        action: "access_denied",
        outcome: "refused",
        details: { required_role: "backoffice", operation: "jan@voorbeeld.be" },
      }),
    ).toThrow(AuditEventError);
    expect(
      checkAuditEvent({
        action: "access_denied",
        outcome: "refused",
        details: { required_role: "backoffice", operation: "tasks/export" },
      }).details,
    ).toEqual({ required_role: "backoffice", operation: "tasks/export" });
  });

  it("refuses details that are too large to be a few fixed keys (changed_fields is capped)", () => {
    const tooMany = Array.from({ length: 21 }, () => "customer" as const);
    expect(() =>
      checkAuditEvent({
        action: "task_updated",
        outcome: "success",
        objectId: object,
        details: { changed_fields: tooMany },
      }),
    ).toThrow(AuditEventError);
  });
});

describe("the hours in the log follow the limits of the application", () => {
  const completed = (worked: number) =>
    ({
      action: "task_completed",
      outcome: "success",
      actorId: actor,
      objectId: object,
      details: { worked_minutes: worked, material_count: 0 },
    }) as AuditEvent;
  const corrected = (from: number, to: number) =>
    ({
      action: "hours_corrected",
      outcome: "success",
      actorId: actor,
      objectId: object,
      details: { from_minutes: from, to_minutes: to },
    }) as AuditEvent;

  afterEach(() => {
    vi.doUnmock("@/lib/tasks/limits");
    vi.resetModules();
  });

  it("accepts the hours of a technician up to MAX_WORKED_MINUTES, and no more", () => {
    expect(() => checkAuditEvent(completed(MAX_WORKED_MINUTES))).not.toThrow();
    expect(() => checkAuditEvent(completed(MAX_WORKED_MINUTES + 1))).toThrow(AuditEventError);
    expect(() => checkAuditEvent(completed(0))).toThrow(AuditEventError);
  });

  it("accepts a corrected total up to MAX_CORRECTED_MINUTES, and no more", () => {
    expect(() => checkAuditEvent(corrected(60, MAX_CORRECTED_MINUTES))).not.toThrow();
    expect(() => checkAuditEvent(corrected(60, MAX_CORRECTED_MINUTES + 1))).toThrow(
      AuditEventError,
    );
  });

  it("puts no upper limit on the previous hours: they can be older than a lowered limit", () => {
    expect(() => checkAuditEvent(corrected(MAX_CORRECTED_MINUTES * 10, 60))).not.toThrow();
  });

  it("follows a changed limit in src/lib/tasks/limits.ts (no copied number)", async () => {
    vi.resetModules();
    vi.doMock("@/lib/tasks/limits", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@/lib/tasks/limits")>()),
      MAX_WORKED_MINUTES: 600,
      MAX_CORRECTED_MINUTES: 1200,
    }));
    const changed = await import("./events");
    expect(() => changed.checkAuditEvent(completed(600))).not.toThrow();
    expect(() => changed.checkAuditEvent(completed(601))).toThrow(changed.AuditEventError);
    expect(() => changed.checkAuditEvent(corrected(60, 1200))).not.toThrow();
    expect(() => changed.checkAuditEvent(corrected(60, 1201))).toThrow(changed.AuditEventError);
  });
});

describe("depot and start time events (BT-K03)", () => {
  it("keeps the address and the times out of the log", () => {
    expect(
      checkAuditEvent({
        action: "depot_updated",
        outcome: "success",
        details: { changed_fields: ["street", "city"] },
      }),
    ).toMatchObject({ objectType: null, details: { changed_fields: ["street", "city"] } });
    expect(() =>
      checkAuditEvent({
        action: "depot_updated",
        outcome: "success",
        details: { changed_fields: ["street"], street: "Industriepark 7" } as never,
      }),
    ).toThrow();
    expect(() =>
      checkAuditEvent({
        action: "technician_start_time_updated",
        outcome: "success",
        details: { scope: "default", start_time: "07:30" } as never,
      }),
    ).toThrow();
  });
});
