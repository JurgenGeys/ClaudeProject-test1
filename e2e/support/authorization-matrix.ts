/**
 * The authorization matrix: for every page, route handler and Server Action of the application,
 * what each kind of visitor gets. It is data only (no Playwright, no Next.js) so that
 * - `src/app/authorization-matrix.test.ts` can prove that it lists exactly what is in the file
 *   tree (a new route or action that nobody put here fails `pnpm test`), and that it agrees with
 *   the route group a file is in;
 * - `e2e/authorization-matrix.spec.ts` can walk through it against the running application.
 *
 * Expected texts are written out literally (not imported from the application), so a change in
 * the application's wording or behaviour is noticed here as well.
 */

export const STATES = ["anonymous", "technician", "backoffice", "disabled", "invited"] as const;
export type State = (typeof STATES)[number];

/** Who the file is meant for: the role of its route group, or everybody. */
export type Access = "backoffice" | "technician" | "public";

/** The texts that a refused Server Action answers with. */
export const MESSAGES = {
  forbidden: "Je hebt geen toegang om dit te doen.",
  signedOut: "Je bent niet (meer) aangemeld. Meld je opnieuw aan.",
  disabled: "Je account is uitgeschakeld. Neem contact op met kantoor.",
  inviteLinkInvalid: "Deze link is niet meer geldig. Vraag kantoor om een nieuwe uitnodiging.",
  notForYou: "Deze pagina is niet voor jou bedoeld",
  mismatch: "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw.",
} as const;
export const AUTH_REFUSALS = [MESSAGES.forbidden, MESSAGES.signedOut, MESSAGES.disabled] as const;

// ---------------------------------------------------------------------------------------------
// Pages and route handlers
// ---------------------------------------------------------------------------------------------

/** What the h1 of a page that is shown must say. */
export type Heading = { text: string } | { pattern: RegExp } | { customer: true };

export type RouteOutcome =
  /** The page itself, at the address that was asked for. */
  | { type: "page"; heading: Heading }
  /** The browser ends up somewhere else (proxy, page redirect or route handler). */
  | { type: "redirect"; to: string; heading?: Heading }
  /** "Deze pagina is niet voor jou bedoeld", at the address that was asked for. */
  | { type: "not-for-you" }
  /** A route handler that answers itself: status, and optionally the exact text. */
  | { type: "http"; status: number; text?: string }
  /** A route handler that answers with a redirect (not followed): status and `Location`. */
  | { type: "handler-redirect"; to: string };

export type RouteEntry = {
  pattern: string;
  kind: "page" | "handler";
  access: Access;
  outcomes: Record<State, RouteOutcome>;
};

const page = (heading: Heading): RouteOutcome => ({ type: "page", heading });
const redirect = (to: string, heading?: Heading): RouteOutcome => ({
  type: "redirect",
  to,
  heading,
});
const handlerRedirect = (to: string): RouteOutcome => ({ type: "handler-redirect", to });

const LOGIN = "/login";
const LOGIN_DISABLED = "/login?reason=disabled";
const SET_PASSWORD_INVITE = "/set-password?mode=invite";

/** A page of one role: the other role is told it is not meant for them, everybody else is sent away. */
function roleBound(role: "backoffice" | "technician", heading: Heading): RouteEntry["outcomes"] {
  return {
    anonymous: redirect(LOGIN),
    technician: role === "technician" ? page(heading) : { type: "not-for-you" },
    backoffice: role === "backoffice" ? page(heading) : { type: "not-for-you" },
    disabled: redirect(LOGIN_DISABLED),
    invited: redirect(SET_PASSWORD_INVITE),
  };
}

/** A public page that sends somebody who is signed in to where they belong. */
function signedInGoesHome(anonymous: RouteOutcome, invited: RouteOutcome): RouteEntry["outcomes"] {
  return {
    anonymous,
    technician: redirect("/my-tasks", { text: "Mijn taken" }),
    backoffice: redirect("/tasks", { text: "Taken" }),
    disabled: redirect(LOGIN_DISABLED),
    invited,
  };
}

/** The route handlers that only act for one very specific state and send everybody else to `/`. */
function stateHandler(own: RouteOutcome): RouteEntry["outcomes"] {
  return {
    // Not a public path: the proxy sends a visitor without a session to the login page.
    anonymous: handlerRedirect(LOGIN),
    technician: own,
    backoffice: own,
    disabled: own,
    invited: own,
  };
}

const BACK_TO_START = handlerRedirect("/");

export const ROUTES: RouteEntry[] = [
  // Public pages
  {
    pattern: "/",
    kind: "page",
    access: "public",
    outcomes: signedInGoesHome(
      redirect(LOGIN, { text: "Aanmelden bij de planning" }),
      redirect(SET_PASSWORD_INVITE),
    ),
  },
  {
    pattern: "/login",
    kind: "page",
    access: "public",
    outcomes: signedInGoesHome(
      page({ text: "Aanmelden bij de planning" }),
      redirect(SET_PASSWORD_INVITE),
    ),
  },
  {
    pattern: "/forgot-password",
    kind: "page",
    access: "public",
    outcomes: signedInGoesHome(
      page({ text: "Wachtwoord vergeten" }),
      redirect(SET_PASSWORD_INVITE),
    ),
  },
  {
    pattern: "/set-password",
    kind: "page",
    access: "public",
    // Without a valid link the page only says so; the invited user sees the form.
    outcomes: signedInGoesHome(
      page({ text: "Wachtwoord instellen" }),
      page({ pattern: /^Welkom, / }),
    ),
  },
  {
    pattern: "/auth/confirm",
    kind: "page",
    access: "public",
    // Without a token the page sends everybody on to /set-password, which then decides.
    outcomes: signedInGoesHome(
      redirect("/set-password?mode=invite&error=link", { text: "Wachtwoord instellen" }),
      redirect("/set-password?mode=invite&error=link", { pattern: /^Welkom, / }),
    ),
  },
  // Role-bound pages: backoffice
  {
    pattern: "/tasks",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { text: "Taken" }),
  },
  {
    pattern: "/tasks/new",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { text: "Nieuwe taak" }),
  },
  {
    pattern: "/tasks/[number]",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { customer: true }),
  },
  {
    pattern: "/tasks/[number]/edit",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { pattern: /bewerken$/ }),
  },
  {
    pattern: "/tasks/export",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { text: "Exporteren voor de facturatie" }),
  },
  {
    pattern: "/customers",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { text: "Klanten" }),
  },
  {
    pattern: "/customers/new",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { text: "Nieuwe klant" }),
  },
  {
    pattern: "/customers/[id]",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { customer: true }),
  },
  {
    pattern: "/technicians",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { text: "Techniekers" }),
  },
  // Role-bound pages: technician
  {
    pattern: "/my-tasks",
    kind: "page",
    access: "technician",
    outcomes: roleBound("technician", { text: "Mijn taken" }),
  },
  {
    pattern: "/my-tasks/[number]",
    kind: "page",
    access: "technician",
    outcomes: roleBound("technician", { customer: true }),
  },
  {
    pattern: "/my-tasks/[number]/complete",
    kind: "page",
    access: "technician",
    outcomes: roleBound("technician", { text: "Taak afmelden" }),
  },
  // Route handlers
  {
    pattern: "/auth/clear-session",
    kind: "handler",
    access: "public",
    // Public (it removes stale cookies), but it only acts for somebody who really has no session.
    outcomes: {
      anonymous: handlerRedirect(LOGIN),
      technician: BACK_TO_START,
      backoffice: BACK_TO_START,
      disabled: BACK_TO_START,
      invited: BACK_TO_START,
    },
  },
  {
    pattern: "/auth/inactive",
    kind: "handler",
    access: "public",
    outcomes: {
      anonymous: handlerRedirect(LOGIN),
      technician: BACK_TO_START,
      backoffice: BACK_TO_START,
      // The only state it acts on: it ends the session and shows why.
      disabled: handlerRedirect(LOGIN_DISABLED),
      invited: BACK_TO_START,
    },
  },
  {
    pattern: "/auth/invite-expired",
    kind: "handler",
    access: "public",
    outcomes: stateHandler(BACK_TO_START),
  },
  {
    pattern: "/auth/reset-expired",
    kind: "handler",
    access: "public",
    outcomes: stateHandler(BACK_TO_START),
  },
  {
    pattern: "/tasks/export/download",
    kind: "handler",
    access: "backoffice",
    outcomes: {
      // The proxy answers first for a visitor without a session.
      anonymous: handlerRedirect(LOGIN),
      technician: { type: "http", status: 403, text: "Deze pagina is niet voor jou bedoeld." },
      backoffice: { type: "http", status: 200 },
      disabled: { type: "http", status: 401, text: "Je bent niet aangemeld." },
      invited: { type: "http", status: 401, text: "Je bent niet aangemeld." },
    },
  },
];

// ---------------------------------------------------------------------------------------------
// Server Actions
// ---------------------------------------------------------------------------------------------

/** How the arguments of the action travel in the request. */
export type ActionShape =
  /** `(previousState, formData)`: `useActionState` forms. */
  | "state-form"
  /** `(formData)`. */
  | "form"
  /** `()`. */
  | "none"
  /** `(text)`. */
  | "text";

export type ActionOutcome =
  /** The proxy answers for a visitor without a session (the action is on a protected page). */
  | { type: "proxy-login" }
  /** The action ran its authorization check and refused, with this text. */
  | { type: "refused"; message: string }
  /** The caller got past the authorization check (the forged form is empty, so nothing is changed). */
  | { type: "gate-passed"; contains?: string }
  /** The action answers with a redirect (`x-action-redirect`). */
  | { type: "redirect"; to: string }
  /** The action answers normally, with this text in the result. */
  | { type: "answers"; contains: string };

export type ActionEntry = {
  /** `file#name`, as `deriveServerActions` reports it. */
  key: string;
  access: Access | "restricted";
  shape: ActionShape;
  /** The page the request is posted to: a page that has the action (see the build manifest). */
  host: string;
  outcomes: Record<State, ActionOutcome>;
};

const proxy: ActionOutcome = { type: "proxy-login" };
const refused = (message: string): ActionOutcome => ({ type: "refused", message });
const passed: ActionOutcome = { type: "gate-passed" };

function backofficeAction(key: string, shape: ActionShape, host: string): ActionEntry {
  return {
    key,
    access: "backoffice",
    shape,
    host,
    outcomes: {
      anonymous: proxy,
      technician: refused(MESSAGES.forbidden),
      backoffice: passed,
      disabled: refused(MESSAGES.disabled),
      invited: refused(MESSAGES.signedOut),
    },
  };
}

function technicianAction(key: string, host: string): ActionEntry {
  return {
    key,
    access: "technician",
    shape: "state-form",
    host,
    outcomes: {
      anonymous: proxy,
      technician: passed,
      backoffice: refused(MESSAGES.forbidden),
      disabled: refused(MESSAGES.disabled),
      invited: refused(MESSAGES.signedOut),
    },
  };
}

/** The same answer in every state (public actions). */
function everyone(
  key: string,
  shape: ActionShape,
  host: string,
  outcome: ActionOutcome,
): ActionEntry {
  return {
    key,
    access: "public",
    shape,
    host,
    outcomes: {
      anonymous: outcome,
      technician: outcome,
      backoffice: outcome,
      disabled: outcome,
      invited: outcome,
    },
  };
}

const TASKS = "app/(backoffice)/tasks";
const CUSTOMERS = "app/(backoffice)/customers";
const TECHNICIANS = "app/(backoffice)/technicians";

export const ACTIONS: ActionEntry[] = [
  backofficeAction(`${TASKS}/actions.ts#createTask`, "state-form", "/tasks/new"),
  backofficeAction(`${TASKS}/actions.ts#updateTask`, "state-form", "/tasks/1/edit"),
  backofficeAction(`${TASKS}/actions.ts#resetTask`, "state-form", "/tasks/1"),
  backofficeAction(`${TASKS}/actions.ts#correctHours`, "state-form", "/tasks/1"),
  backofficeAction(`${TASKS}/cancel-actions.ts#cancelTask`, "state-form", "/tasks/1"),
  backofficeAction(`${TASKS}/invoice-actions.ts#markInvoiced`, "state-form", "/tasks"),
  backofficeAction(`${TASKS}/invoice-actions.ts#unmarkInvoiced`, "state-form", "/tasks/1"),
  backofficeAction(`${CUSTOMERS}/actions.ts#searchCustomers`, "text", "/tasks/new"),
  backofficeAction(`${CUSTOMERS}/actions.ts#createCustomer`, "state-form", "/customers/new"),
  backofficeAction(`${CUSTOMERS}/actions.ts#updateCustomer`, "state-form", "/customers/1"),
  backofficeAction(`${TECHNICIANS}/actions.ts#inviteTechnician`, "state-form", "/technicians"),
  backofficeAction(`${TECHNICIANS}/actions.ts#resendInvite`, "state-form", "/technicians"),
  backofficeAction(`${TECHNICIANS}/actions.ts#deactivateTechnician`, "state-form", "/technicians"),
  backofficeAction(`${TECHNICIANS}/actions.ts#reactivateTechnician`, "state-form", "/technicians"),
  backofficeAction(`${TECHNICIANS}/actions.ts#revokeInvitation`, "state-form", "/technicians"),
  technicianAction("app/(technician)/my-tasks/actions.ts#pickUpTask", "/my-tasks/1"),
  technicianAction("app/(technician)/my-tasks/actions.ts#completeTask", "/my-tasks/1/complete"),
  // Public by design (see `OTHER_ACTIONS` in `route-authorization.test.ts` for the reasons).
  everyone("app/login/actions.ts#login", "state-form", "/login", {
    type: "answers",
    contains: "Vul je e-mailadres in.",
  }),
  everyone(
    "app/forgot-password/actions.ts#requestPasswordReset",
    "state-form",
    "/forgot-password",
    {
      type: "answers",
      contains: '"sent":true',
    },
  ),
  everyone("app/auth/confirm/actions.ts#confirmLink", "form", "/auth/confirm", {
    type: "redirect",
    to: "/set-password?mode=invite&error=link",
  }),
  everyone("app/auth/actions.ts#signOut", "none", "/set-password", {
    type: "redirect",
    to: "/login",
  }),
  everyone("app/set-password/actions.ts#cancelPasswordReset", "none", "/set-password", {
    type: "redirect",
    to: "/login",
  }),
  {
    // Only a session that is waiting for a password may use it; everybody else is refused,
    // also somebody who is fully signed in (otherwise anybody could change a password).
    key: "app/set-password/actions.ts#setPassword",
    access: "restricted",
    shape: "state-form",
    host: "/set-password",
    outcomes: {
      anonymous: refused(MESSAGES.inviteLinkInvalid),
      technician: refused(MESSAGES.inviteLinkInvalid),
      backoffice: refused(MESSAGES.inviteLinkInvalid),
      disabled: refused(MESSAGES.inviteLinkInvalid),
      invited: { type: "gate-passed", contains: "De twee wachtwoorden zijn niet gelijk." },
    },
  },
];

/** Actions that end the session of the caller: the end-to-end test calls them last. */
export const SESSION_ENDING_ACTIONS = [
  "app/auth/actions.ts#signOut",
  "app/set-password/actions.ts#cancelPasswordReset",
];
