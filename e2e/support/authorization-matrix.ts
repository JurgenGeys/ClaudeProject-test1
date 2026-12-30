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

export const STATES = [
  "anonymous",
  "technician",
  "backoffice",
  "disabled",
  "invited",
  // A session that a "wachtwoord vergeten" link made (a row in `recovery_sessions`): only good
  // for choosing a new password, for 24 hours (`reset-pending`), after that it is ended
  // (`reset-expired`). See `src/lib/auth/session.ts`.
  "reset-pending",
  "reset-expired",
] as const;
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
  notFound: "Deze pagina bestaat (nog) niet",
  resetExpired: "De link is verlopen. Vraag een nieuwe link aan.",
  /** What a Server Action says for a form that is empty: the task changed, as for a form that is not ours. */
  taskChanged: "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw.",
  technicianNotFound: "Deze technieker bestaat niet (meer). Laad de pagina opnieuw.",
  /** What `unblockLogin` answers for a form without a valid profile id (BT-22). */
  userNotActive: "Deze gebruiker is niet (meer) actief. Laad de pagina opnieuw.",
  customerNotFound: "Deze klant bestaat niet (meer).",
  /** What `saveTechnicianStartTimes` answers for a form without any technician. */
  settingsChanged: "Deze instellingen zijn intussen gewijzigd. Bekijk ze opnieuw.",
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
  /** The page "niet gevonden", as for an address that does not exist. */
  | { type: "not-found" }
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
const snapshotRefusal = (status: number, error: string): RouteOutcome => ({
  type: "http",
  status,
  text: JSON.stringify({ error }),
});

const LOGIN = "/login";
const LOGIN_DISABLED = "/login?reason=disabled";
const SET_PASSWORD_INVITE = "/set-password?mode=invite";
const SET_PASSWORD_RESET = "/set-password?mode=reset";
/** Where a visitor with an expired recovery session ends: `/auth/reset-expired` ends the session first. */
const RESET_ENDED = "/set-password?mode=reset&error=expired";

const LOGIN_HEADING: Heading = { text: "Aanmelden bij de planning" };
const INVITED_HEADING: Heading = { pattern: /^Welkom, / };
const RESET_HEADING: Heading = { text: "Nieuw wachtwoord kiezen" };
const RESET_ENDED_HEADING: Heading = { text: "Wachtwoord instellen" };

/** The two recovery states of somebody who is sent to the page for choosing a new password. */
function recoveryRedirects(): Pick<RouteEntry["outcomes"], "reset-pending" | "reset-expired"> {
  return {
    "reset-pending": redirect(SET_PASSWORD_RESET, RESET_HEADING),
    "reset-expired": redirect(RESET_ENDED, RESET_ENDED_HEADING),
  };
}

/** A page that does not look at the session at all. */
function samePageForEverybody(heading: Heading): RouteEntry["outcomes"] {
  return Object.fromEntries(
    STATES.map((state) => [state, page(heading)]),
  ) as RouteEntry["outcomes"];
}

/** A page of one role: the other role is told it is not meant for them, everybody else is sent away. */
function roleBound(role: "backoffice" | "technician", heading: Heading): RouteEntry["outcomes"] {
  return {
    anonymous: redirect(LOGIN, LOGIN_HEADING),
    technician: role === "technician" ? page(heading) : { type: "not-for-you" },
    backoffice: role === "backoffice" ? page(heading) : { type: "not-for-you" },
    disabled: redirect(LOGIN_DISABLED, LOGIN_HEADING),
    invited: redirect(SET_PASSWORD_INVITE, INVITED_HEADING),
    ...recoveryRedirects(),
  };
}

/** A page of the invoicing: for the back office, and it does not exist for a technician. */
function hiddenFromTechnician(heading: Heading): RouteEntry["outcomes"] {
  return { ...roleBound("backoffice", heading), technician: { type: "not-found" } };
}

/** A public page that sends somebody who is signed in to where they belong. */
function signedInGoesHome(
  anonymous: RouteOutcome,
  invited: RouteOutcome,
  recovery: Pick<RouteEntry["outcomes"], "reset-pending" | "reset-expired"> = recoveryRedirects(),
): RouteEntry["outcomes"] {
  return {
    anonymous,
    technician: redirect("/my-tasks", { text: "Mijn taken" }),
    backoffice: redirect("/tasks", { text: "Taken" }),
    disabled: redirect(LOGIN_DISABLED, LOGIN_HEADING),
    invited,
    ...recovery,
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
    "reset-pending": own,
    "reset-expired": own,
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
      redirect(LOGIN, LOGIN_HEADING),
      redirect(SET_PASSWORD_INVITE, INVITED_HEADING),
    ),
  },
  {
    pattern: "/login",
    kind: "page",
    access: "public",
    outcomes: signedInGoesHome(page(LOGIN_HEADING), redirect(SET_PASSWORD_INVITE, INVITED_HEADING)),
  },
  {
    // The offline shell (ADR-0013): the server gives everybody the same static page without data.
    // What it shows comes from the store on the device itself (see `offline-screens.spec.ts`).
    pattern: "/offline",
    kind: "page",
    access: "public",
    outcomes: samePageForEverybody({ text: "Mijn taken" }),
  },
  {
    pattern: "/forgot-password",
    kind: "page",
    access: "public",
    outcomes: signedInGoesHome(
      page({ text: "Wachtwoord vergeten" }),
      redirect(SET_PASSWORD_INVITE, INVITED_HEADING),
    ),
  },
  {
    pattern: "/set-password",
    kind: "page",
    access: "public",
    // Without a valid link the page only says so; the invited user and the user with a
    // recovery session see their form; an expired recovery session is ended first.
    outcomes: signedInGoesHome(page({ text: "Wachtwoord instellen" }), page(INVITED_HEADING), {
      "reset-pending": page(RESET_HEADING),
      "reset-expired": redirect(RESET_ENDED, RESET_ENDED_HEADING),
    }),
  },
  {
    pattern: "/auth/confirm",
    kind: "page",
    access: "public",
    // Without a token the page sends everybody on to /set-password, which then decides.
    outcomes: signedInGoesHome(
      redirect("/set-password?mode=invite&error=link", { text: "Wachtwoord instellen" }),
      redirect("/set-password?mode=invite&error=link", INVITED_HEADING),
      {
        // The page sends on to /set-password, which then decides by the session.
        "reset-pending": redirect("/set-password?mode=invite&error=link", RESET_HEADING),
        "reset-expired": redirect(RESET_ENDED, RESET_ENDED_HEADING),
      },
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
    pattern: "/tasks/calendar",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { text: "Taken" }),
  },
  {
    pattern: "/tasks/calendar/settings",
    kind: "page",
    access: "backoffice",
    outcomes: roleBound("backoffice", { text: "Depot en startuur" }),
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
  // Role-bound pages: invoicing (back office)
  {
    pattern: "/invoicing",
    kind: "page",
    access: "backoffice",
    outcomes: hiddenFromTechnician({ text: "Te factureren" }),
  },
  {
    pattern: "/invoicing/proposals",
    kind: "page",
    access: "backoffice",
    outcomes: hiddenFromTechnician({ text: "Voorstellen" }),
  },
  {
    pattern: "/invoicing/exports",
    kind: "page",
    access: "backoffice",
    outcomes: hiddenFromTechnician({ text: "Exportbestanden" }),
  },
  {
    pattern: "/invoicing/prices",
    kind: "page",
    access: "backoffice",
    outcomes: hiddenFromTechnician({ text: "Prijzen" }),
  },
  // Role-bound pages: technician
  {
    pattern: "/my-tasks",
    kind: "page",
    access: "technician",
    outcomes: roleBound("technician", { text: "Mijn taken" }),
  },
  {
    pattern: "/my-tasks/beginscherm",
    kind: "page",
    access: "technician",
    outcomes: roleBound("technician", { text: "Werken zonder verbinding" }),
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
    // Acts only with the marker cookie of a phone that is signing out (design offline 8.5); none
    // of the matrix users has it (the tests in e2e/sign-out.spec.ts do).
    pattern: "/auth/finish-sign-out",
    kind: "handler",
    access: "public",
    outcomes: {
      anonymous: BACK_TO_START,
      technician: BACK_TO_START,
      backoffice: BACK_TO_START,
      disabled: BACK_TO_START,
      invited: BACK_TO_START,
      "reset-pending": BACK_TO_START,
      "reset-expired": BACK_TO_START,
    },
  },
  {
    pattern: "/auth/clear-session",
    kind: "handler",
    access: "public",
    // Public (it removes stale cookies), but it only acts for somebody who really has no session.
    outcomes: {
      anonymous: handlerRedirect(`${LOGIN}?cleared=1`),
      technician: BACK_TO_START,
      backoffice: BACK_TO_START,
      disabled: BACK_TO_START,
      invited: BACK_TO_START,
      "reset-pending": BACK_TO_START,
      "reset-expired": BACK_TO_START,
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
      "reset-pending": BACK_TO_START,
      "reset-expired": BACK_TO_START,
    },
  },
  {
    pattern: "/auth/invite-expired",
    kind: "handler",
    access: "public",
    outcomes: stateHandler(BACK_TO_START),
  },
  {
    // Acts only on a session older than 7 days (ADR-0008); none of the matrix users has one (the
    // dedicated test in e2e/session-max-age.spec.ts ages a session), so everybody goes back to the start.
    pattern: "/auth/session-expired",
    kind: "handler",
    access: "public",
    outcomes: stateHandler(BACK_TO_START),
  },
  {
    pattern: "/auth/reset-expired",
    kind: "handler",
    access: "public",
    outcomes: {
      ...stateHandler(BACK_TO_START),
      // The only state it acts on: it ends the session and shows why.
      "reset-expired": handlerRedirect(RESET_ENDED),
    },
  },
  {
    // The saved copy of the phone (design offline 6.4): it answers everybody itself, as JSON.
    pattern: "/api/offline/v1/snapshot",
    kind: "handler",
    access: "technician",
    outcomes: {
      anonymous: snapshotRefusal(401, "signed_out"),
      technician: { type: "http", status: 200 },
      backoffice: snapshotRefusal(403, "forbidden"),
      disabled: snapshotRefusal(403, "account_inactive"),
      invited: snapshotRefusal(401, "signed_out"),
      "reset-pending": snapshotRefusal(401, "signed_out"),
      "reset-expired": snapshotRefusal(401, "signed_out"),
    },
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
      "reset-pending": { type: "http", status: 401, text: "Je bent niet aangemeld." },
      "reset-expired": { type: "http", status: 401, text: "Je bent niet aangemeld." },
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
  /**
   * The caller got past the authorization check. The forged form is empty, so the action stops at
   * its own validation and changes nothing; `contains` is what it then answers. `{token}` stands for
   * the token of the test (the searched text of `searchCustomers`).
   */
  | { type: "gate-passed"; contains: string }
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
const passed = (contains: string): ActionOutcome => ({ type: "gate-passed", contains });

/** What an empty form gets from the action once the caller is let through (its own validation). */
function backofficeAction(
  key: string,
  shape: ActionShape,
  host: string,
  onEmptyForm: string,
): ActionEntry {
  return {
    key,
    access: "backoffice",
    shape,
    host,
    outcomes: {
      anonymous: proxy,
      technician: refused(MESSAGES.forbidden),
      backoffice: passed(onEmptyForm),
      disabled: refused(MESSAGES.disabled),
      invited: refused(MESSAGES.signedOut),
      "reset-pending": refused(MESSAGES.signedOut),
      "reset-expired": refused(MESSAGES.resetExpired),
    },
  };
}

function technicianAction(
  key: string,
  host: string,
  onEmptyForm: string,
  shape: ActionEntry["shape"] = "state-form",
): ActionEntry {
  return {
    key,
    access: "technician",
    shape,
    host,
    outcomes: {
      anonymous: proxy,
      technician: passed(onEmptyForm),
      backoffice: refused(MESSAGES.forbidden),
      disabled: refused(MESSAGES.disabled),
      invited: refused(MESSAGES.signedOut),
      "reset-pending": refused(MESSAGES.signedOut),
      "reset-expired": refused(MESSAGES.resetExpired),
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
      "reset-pending": outcome,
      "reset-expired": outcome,
    },
  };
}

const TASKS = "app/(backoffice)/tasks";
const CUSTOMERS = "app/(backoffice)/customers";
const PRICES = "app/(invoicing)/invoicing/prices";
const TECHNICIANS = "app/(backoffice)/technicians";
const SETTINGS = "app/(backoffice)/tasks/calendar/settings";
const CALENDAR = "app/(backoffice)/tasks/calendar";

// What the empty forged form of a caller who got through is answered with.
const STREET_REQUIRED = "Vul de straat en het huisnummer in.";
const CUSTOMER_NAME_REQUIRED = "Vul de naam van de klant in.";
const TECHNICIAN_NAME_REQUIRED = "Vul de naam in.";
const MATERIAL_UNKNOWN = "Dit materiaal bestaat niet (meer). Laad de pagina opnieuw.";
const MATERIAL_DESCRIPTION_REQUIRED = "Vul een omschrijving in.";

export const ACTIONS: ActionEntry[] = [
  backofficeAction(`${TASKS}/actions.ts#createTask`, "state-form", "/tasks/new", STREET_REQUIRED),
  backofficeAction(
    `${TASKS}/actions.ts#updateTask`,
    "state-form",
    "/tasks/1/edit",
    MESSAGES.taskChanged,
  ),
  backofficeAction(`${TASKS}/actions.ts#resetTask`, "state-form", "/tasks/1", MESSAGES.taskChanged),
  backofficeAction(
    `${TASKS}/actions.ts#correctHours`,
    "state-form",
    "/tasks/1",
    MESSAGES.taskChanged,
  ),
  backofficeAction(
    `${TASKS}/cancel-actions.ts#cancelTask`,
    "state-form",
    "/tasks/1",
    MESSAGES.taskChanged,
  ),
  backofficeAction(
    `${TASKS}/invoice-actions.ts#markInvoiced`,
    "state-form",
    "/tasks",
    MESSAGES.taskChanged,
  ),
  backofficeAction(
    `${TASKS}/invoice-actions.ts#unmarkInvoiced`,
    "state-form",
    "/tasks/1",
    MESSAGES.taskChanged,
  ),
  backofficeAction(
    `${SETTINGS}/actions.ts#saveDepot`,
    "state-form",
    "/tasks/calendar/settings",
    STREET_REQUIRED,
  ),
  backofficeAction(
    `${SETTINGS}/actions.ts#saveTechnicianStartTimes`,
    "state-form",
    "/tasks/calendar/settings",
    MESSAGES.settingsChanged,
  ),
  backofficeAction(
    `${CALENDAR}/actions.ts#setDayStartTime`,
    "state-form",
    "/tasks/calendar",
    MESSAGES.settingsChanged,
  ),
  backofficeAction(
    `${CALENDAR}/actions.ts#clearDayStartTime`,
    "state-form",
    "/tasks/calendar",
    MESSAGES.settingsChanged,
  ),
  // An empty form is not one of the calendar, so it says the task changed.
  backofficeAction(
    `${CALENDAR}/actions.ts#moveTask`,
    "state-form",
    "/tasks/calendar",
    MESSAGES.taskChanged,
  ),
  // The search text is the token of the test, so the customers of the test come back.
  backofficeAction(
    `${CUSTOMERS}/actions.ts#searchCustomers`,
    "text",
    "/tasks/new",
    "{token} Bakkerij",
  ),
  backofficeAction(
    `${PRICES}/actions.ts#savePriceVersion`,
    "state-form",
    "/invoicing/prices",
    MATERIAL_UNKNOWN,
  ),
  backofficeAction(
    `${PRICES}/actions.ts#createMaterial`,
    "state-form",
    "/invoicing/prices",
    MATERIAL_DESCRIPTION_REQUIRED,
  ),
  backofficeAction(
    `${PRICES}/actions.ts#updateMaterial`,
    "state-form",
    "/invoicing/prices",
    MATERIAL_UNKNOWN,
  ),
  backofficeAction(
    `${PRICES}/actions.ts#deactivateMaterial`,
    "state-form",
    "/invoicing/prices",
    MATERIAL_UNKNOWN,
  ),
  backofficeAction(
    `${PRICES}/actions.ts#reactivateMaterial`,
    "state-form",
    "/invoicing/prices",
    MATERIAL_UNKNOWN,
  ),
  backofficeAction(
    `${CUSTOMERS}/actions.ts#createCustomer`,
    "state-form",
    "/customers/new",
    CUSTOMER_NAME_REQUIRED,
  ),
  backofficeAction(
    `${CUSTOMERS}/actions.ts#updateCustomer`,
    "state-form",
    "/customers/1",
    MESSAGES.customerNotFound,
  ),
  backofficeAction(
    `${TECHNICIANS}/actions.ts#inviteTechnician`,
    "state-form",
    "/technicians",
    TECHNICIAN_NAME_REQUIRED,
  ),
  backofficeAction(
    `${TECHNICIANS}/actions.ts#resendInvite`,
    "state-form",
    "/technicians",
    MESSAGES.technicianNotFound,
  ),
  backofficeAction(
    `${TECHNICIANS}/actions.ts#deactivateTechnician`,
    "state-form",
    "/technicians",
    MESSAGES.technicianNotFound,
  ),
  backofficeAction(
    `${TECHNICIANS}/actions.ts#reactivateTechnician`,
    "state-form",
    "/technicians",
    MESSAGES.technicianNotFound,
  ),
  backofficeAction(
    `${TECHNICIANS}/actions.ts#revokeInvitation`,
    "state-form",
    "/technicians",
    MESSAGES.technicianNotFound,
  ),
  backofficeAction(
    `${TECHNICIANS}/actions.ts#unblockLogin`,
    "state-form",
    "/technicians",
    MESSAGES.userNotActive,
  ),
  technicianAction(
    "app/(technician)/my-tasks/actions.ts#pickUpTask",
    "/my-tasks/1",
    MESSAGES.taskChanged,
  ),
  technicianAction(
    "app/(technician)/my-tasks/actions.ts#completeTask",
    "/my-tasks/1/complete",
    MESSAGES.taskChanged,
  ),
  // The search text is the token of the test, so the material of the test comes back.
  technicianAction(
    "app/(technician)/my-tasks/actions.ts#searchMaterialsForCompletion",
    "/my-tasks/1/complete",
    "{token} Filter",
    "text",
  ),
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
      invited: passed("De twee wachtwoorden zijn niet gelijk."),
      // A recovery session is waiting for a password as well; an expired one is not let through.
      "reset-pending": passed("De twee wachtwoorden zijn niet gelijk."),
      "reset-expired": refused(MESSAGES.resetExpired),
    },
  },
];

/** Actions that end the session of the caller: the end-to-end test calls them last. */
export const SESSION_ENDING_ACTIONS = [
  "app/auth/actions.ts#signOut",
  "app/set-password/actions.ts#cancelPasswordReset",
];
