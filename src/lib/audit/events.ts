import { userRoles } from "@/lib/auth/roles";
import { MAX_MATERIALS_PER_COMPLETION } from "@/lib/invoicing/constants";
import { MAX_CORRECTED_MINUTES, MAX_WORKED_MINUTES } from "@/lib/tasks/limits";
import { taskStatuses } from "@/lib/tasks/types";
import { z } from "@/lib/zod";

/**
 * The events of the audit log (ADR-0007): one fixed list, the single source of truth. Every event
 * has a name, the results it can have, the kind of object it is about and a Zod schema for
 * `details`. Nothing else can be written: `recordAuditEvent` refuses an unknown name, a result
 * that the event does not have, an object that does not belong, and every key that is not in the
 * schema (`.strictObject`).
 *
 * Privacy (ADR-0007, "Velden en privacy"): ids and fixed words only. Never an e-mail address, a
 * name, a phone number, free text, an IP address, a secret, or the old and new value of a field
 * (only the names of the fields that changed). `events.test.ts` proves that no schema accepts a
 * key such as `email`, `password`, `token`, `name`, `phone`, `note` or `ip`.
 */

export const AUDIT_OUTCOMES = ["success", "refused", "failed"] as const;
/** `success`: it worked. `refused`: a rule said no. `failed`: a technical failure the user saw. */
export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];

export const AUDIT_OBJECT_TYPES = ["task", "customer", "profile", "price_item"] as const;
export type AuditObjectType = (typeof AUDIT_OBJECT_TYPES)[number];

/** The fields of a task whose names go in `changed_fields` (never their values). */
export const TASK_CHANGED_FIELDS = [
  "customer",
  "location_street",
  "location_postal_code",
  "location_city",
  "work_type",
  "instructions",
  "scheduled_date",
  "start_time",
  "estimated_minutes",
  "assignee",
] as const;
export type TaskChangedField = (typeof TASK_CHANGED_FIELDS)[number];

/** The fields of a customer whose names go in `changed_fields` (never their values). */
export const CUSTOMER_CHANGED_FIELDS = [
  "name",
  "street",
  "postal_code",
  "city",
  "phone",
  "email",
  "notes",
  "customer_kind",
  "enterprise_number",
  "billing_street",
  "billing_postal_code",
  "billing_city",
  "package_customer_number",
] as const;
export type CustomerChangedField = (typeof CUSTOMER_CHANGED_FIELDS)[number];

/** The fields of the depot whose names go in `changed_fields` (never their values). */
export const DEPOT_CHANGED_FIELDS = ["street", "postal_code", "city"] as const;
export type DepotChangedField = (typeof DEPOT_CHANGED_FIELDS)[number];

/** The fields of a price item whose names go in `changed_fields` (never their values). */
export const PRICE_ITEM_CHANGED_FIELDS = ["description", "article_code"] as const;
export type PriceItemChangedField = (typeof PRICE_ITEM_CHANGED_FIELDS)[number];

/** Where a move on the calendar came from: a drag, or "Ongedaan maken". */
export const TASK_MOVE_SOURCES = ["calendar", "undo"] as const;
export type TaskMoveSource = (typeof TASK_MOVE_SOURCES)[number];

/** A start time is changed as the default of a technician, or for one day (calendar B8 and B9). */
export const START_TIME_SCOPES = ["default", "day"] as const;

/** Which rule of the sign-in limiter blocked (ADR-0005). */
export const LOGIN_BLOCK_RULES = ["account_ip", "account", "ip"] as const;
export type LoginBlockRule = (typeof LOGIN_BLOCK_RULES)[number];

/** Which rule of the "wachtwoord vergeten" limiter refused (ADR-0005). */
export const PASSWORD_RESET_RULES_REFUSING = ["account", "ip"] as const;

/** What a repair of an Auth block did: it set the block (`blocked`) or lifted it (`unblocked`). */
export const AUTH_BAN_REPAIR_DIRECTIONS = ["blocked", "unblocked"] as const;
export type AuthBanRepairDirection = (typeof AUTH_BAN_REPAIR_DIRECTIONS)[number];

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/**
 * The limits come from `src/lib/tasks/limits.ts`, the same constants as the forms, so a changed
 * limit cannot make the log refuse an hours entry that the application accepts (an action would
 * then fail because of its own log). The previous hours (`from_minutes`) have no upper limit: they
 * can be data from before a limit was lowered.
 */
const workedMinutes = z.number().int().min(1).max(MAX_WORKED_MINUTES);
const correctedMinutes = z.number().int().min(1).max(MAX_CORRECTED_MINUTES);
const previousMinutes = z.number().int().min(1);
const none = z.strictObject({});

type EventDefinition = {
  outcomes: readonly AuditOutcome[];
  /** The kind of object that `objectId` points at, or `null` when the event has no object. */
  objectType: AuditObjectType | null;
  details: z.ZodType;
};

/** The events of ADR-0007, in the order of its table. */
export const AUDIT_EVENTS = {
  login_succeeded: {
    outcomes: ["success"],
    objectType: "profile",
    details: z.strictObject({ role: z.enum(userRoles) }),
  },
  login_failed: {
    outcomes: ["refused"],
    objectType: null,
    details: z.strictObject({ reason: z.literal("invalid_credentials") }),
  },
  login_refused_inactive: { outcomes: ["refused"], objectType: "profile", details: none },
  login_blocked: {
    outcomes: ["refused"],
    objectType: null,
    details: z.strictObject({ rule: z.enum(LOGIN_BLOCK_RULES) }),
  },
  login_unblocked: { outcomes: ["success"], objectType: "profile", details: none },
  // A session older than 7 days was ended by the application (ADR-0008; addition to ADR-0007 of
  // 18/12/2026). The actor and the object are the same profile: the user whose session it was.
  session_expired: { outcomes: ["refused"], objectType: "profile", details: none },
  // The automatic repair of an Auth block that disagreed with `profiles.is_active` (issue #176).
  // No actor (a sign-in attempt set it off, possibly an anonymous one); only the direction.
  auth_ban_repaired: {
    outcomes: ["success"],
    objectType: "profile",
    details: z.strictObject({ direction: z.enum(AUTH_BAN_REPAIR_DIRECTIONS) }),
  },
  password_reset_requested: {
    outcomes: ["success", "refused"],
    objectType: "profile",
    details: z.strictObject({ rule: z.enum(PASSWORD_RESET_RULES_REFUSING).optional() }),
  },
  link_verified: {
    outcomes: ["success", "refused"],
    objectType: "profile",
    details: z.strictObject({ kind: z.enum(["invite", "recovery"]) }),
  },
  password_set: {
    outcomes: ["success"],
    objectType: "profile",
    details: z.strictObject({ mode: z.enum(["invite", "reset"]) }),
  },
  technician_invited: { outcomes: ["success"], objectType: "profile", details: none },
  invitation_resent: { outcomes: ["success"], objectType: "profile", details: none },
  invitation_revoked: { outcomes: ["success"], objectType: "profile", details: none },
  technician_deactivated: { outcomes: ["success"], objectType: "profile", details: none },
  technician_reactivated: { outcomes: ["success"], objectType: "profile", details: none },
  task_created: {
    outcomes: ["success"],
    objectType: "task",
    details: z.strictObject({ customer_created: z.boolean() }),
  },
  task_updated: {
    outcomes: ["success"],
    objectType: "task",
    details: z.strictObject({ changed_fields: z.array(z.enum(TASK_CHANGED_FIELDS)).max(20) }),
  },
  task_moved: {
    outcomes: ["success"],
    objectType: "task",
    details: z.strictObject({
      changed_fields: z.array(z.enum(TASK_CHANGED_FIELDS)).max(3),
      source: z.enum(TASK_MOVE_SOURCES),
      from_status: z.enum(taskStatuses),
      to_status: z.enum(taskStatuses),
    }),
  },
  task_cancelled: {
    outcomes: ["success"],
    objectType: "task",
    details: z.strictObject({ from_status: z.enum(taskStatuses), to_status: z.enum(taskStatuses) }),
  },
  task_reset: {
    outcomes: ["success"],
    objectType: "task",
    details: z.strictObject({ from_status: z.enum(taskStatuses), to_status: z.enum(taskStatuses) }),
  },
  task_completed: {
    outcomes: ["success"],
    objectType: "task",
    details: z.strictObject({
      worked_minutes: workedMinutes,
      material_count: z.number().int().min(0).max(MAX_MATERIALS_PER_COMPLETION),
    }),
  },
  hours_corrected: {
    outcomes: ["success"],
    objectType: "task",
    details: z.strictObject({ from_minutes: previousMinutes, to_minutes: correctedMinutes }),
  },
  task_invoiced: { outcomes: ["success"], objectType: "task", details: none },
  task_invoice_undone: { outcomes: ["success"], objectType: "task", details: none },
  customer_created: { outcomes: ["success"], objectType: "customer", details: none },
  customer_updated: {
    outcomes: ["success"],
    objectType: "customer",
    details: z.strictObject({
      changed_fields: z.array(z.enum(CUSTOMER_CHANGED_FIELDS)).max(CUSTOMER_CHANGED_FIELDS.length),
    }),
  },
  price_item_created: { outcomes: ["success"], objectType: "price_item", details: none },
  price_item_updated: {
    outcomes: ["success"],
    objectType: "price_item",
    details: z.strictObject({ changed_fields: z.array(z.enum(PRICE_ITEM_CHANGED_FIELDS)).max(2) }),
  },
  price_item_deactivated: { outcomes: ["success"], objectType: "price_item", details: none },
  price_item_reactivated: { outcomes: ["success"], objectType: "price_item", details: none },
  // A new price version. No amounts: old and new price are the versions themselves (US-74 AC-2).
  price_changed: { outcomes: ["success"], objectType: "price_item", details: none },
  technician_start_time_updated: {
    outcomes: ["success"],
    objectType: "profile",
    details: z.strictObject({ scope: z.enum(START_TIME_SCOPES) }),
  },
  depot_updated: {
    outcomes: ["success"],
    objectType: null,
    details: z.strictObject({ changed_fields: z.array(z.enum(DEPOT_CHANGED_FIELDS)).max(3) }),
  },
  tasks_exported: {
    outcomes: ["success", "failed"],
    objectType: null,
    details: z.strictObject({
      from: day,
      to: day,
      scope: z.enum(["completed", "all"]),
      row_count: z.number().int().min(0).max(1_000_000).optional(),
    }),
  },
  access_denied: {
    outcomes: ["refused"],
    objectType: null,
    details: z.strictObject({
      required_role: z.enum(userRoles),
      // The name of the action or the route, chosen in code, never taken from the request.
      operation: z
        .string()
        .min(1)
        .max(64)
        .regex(/^[A-Za-z][A-Za-z0-9_./-]*$/),
    }),
  },
} as const satisfies Record<string, EventDefinition>;

export type AuditAction = keyof typeof AUDIT_EVENTS;
export const AUDIT_ACTIONS = Object.keys(AUDIT_EVENTS) as AuditAction[];

/** An object without any key: assignable to `details` only when none of its keys is required. */
type NoKeys = Record<never, never>;

type DetailsInput<A extends AuditAction> = z.input<(typeof AUDIT_EVENTS)[A]["details"]>;

/**
 * An event as the code hands it to `recordAuditEvent`. The type follows the table above: the
 * results, and the keys of `details`, are those of the named event. `details` can be left out
 * when the event has no required key. There is no time (the database clock sets it) and no IP
 * address (there is none in the log).
 */
export type AuditEvent = {
  [A in AuditAction]: {
    action: A;
    outcome: (typeof AUDIT_EVENTS)[A]["outcomes"][number];
    /** `null` or left out when the actor is unknown (a failed sign-in). */
    actorId?: string | null;
    /** The object the event is about; only for an event that has an object type. */
    objectId?: string | null;
  } & (NoKeys extends DetailsInput<A>
    ? { details?: DetailsInput<A> }
    : { details: DetailsInput<A> });
}[AuditAction];

/** A checked event, as the columns of `audit_events`. */
export type AuditRowValues = {
  actorId: string | null;
  action: AuditAction;
  outcome: AuditOutcome;
  objectType: AuditObjectType | null;
  objectId: string | null;
  details: Record<string, unknown> | null;
};

/** Thrown for an event that does not follow the list. Says what is wrong, never a value. */
export class AuditEventError extends Error {
  constructor(action: string, problem: string) {
    super(`Invalid audit event ${action}: ${problem}`);
    this.name = "AuditEventError";
  }
}

const idSchema = z.uuid();

function isAuditAction(action: string): action is AuditAction {
  return Object.hasOwn(AUDIT_EVENTS, action);
}

/**
 * Checks one event against the list and returns the values to store. Throws `AuditEventError` for
 * an unknown event, a result or an object that does not belong, an id that is no UUID and any
 * key in `details` that the event does not allow. The error names the problem, never a value.
 */
export function checkAuditEvent(event: AuditEvent): AuditRowValues {
  const action: string = event.action;
  if (!isAuditAction(action)) {
    throw new AuditEventError("(unknown)", "the event is not in the list");
  }
  const definition: EventDefinition = AUDIT_EVENTS[action];
  if (!definition.outcomes.includes(event.outcome)) {
    throw new AuditEventError(action, "this result is not allowed for the event");
  }
  const actorId = event.actorId ?? null;
  if (actorId !== null && !idSchema.safeParse(actorId).success) {
    throw new AuditEventError(action, "the actor is not a UUID");
  }
  const objectId = event.objectId ?? null;
  if (objectId !== null) {
    if (definition.objectType === null) {
      throw new AuditEventError(action, "the event has no object");
    }
    if (!idSchema.safeParse(objectId).success) {
      throw new AuditEventError(action, "the object is not a UUID");
    }
  }
  const details = definition.details.safeParse(
    "details" in event && event.details !== undefined ? event.details : {},
  );
  if (!details.success) {
    // Paths and codes only: an issue message can name a value.
    const where = details.error.issues
      .map((issue) => `${issue.code} at ${issue.path.join(".") || "(root)"}`)
      .join("; ");
    throw new AuditEventError(action, `details: ${where}`);
  }
  const data = details.data as Record<string, unknown>;
  return {
    actorId,
    action,
    outcome: event.outcome,
    // No object, no type: a row never points at "a profile" without saying which.
    objectType: objectId === null ? null : definition.objectType,
    objectId,
    details: Object.keys(data).length > 0 ? data : null,
  };
}
