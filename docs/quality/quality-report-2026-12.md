# Kwaliteitsrapport taakplanning, december 2026

|               |                                                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Project**   | Webapplicatie taakplanning (Next.js, Supabase Auth + Postgres, Drizzle, Vercel fra1), maatwerk voor een klein koeltechnisch bedrijf                        |
| **Versie**    | `main` op commit `a35c493a946f3cd91fa366bb9af6c02d59fa32f3` (merge van PR #179)                                                                            |
| **Datum**     | 19 december 2026                                                                                                                                           |
| **Opgesteld** | Claude (agent, skill `quality-report`)                                                                                                                     |
| **Doel**      | Vóór een eerste klantlevering: aantonen wat bewezen is (in de eerste plaats veiligheid), wat niet, en wat Jurgen nog moet beslissen of bevestigen          |
| **Methode**   | Lokale runs op een worktree van `origin/main` (zelfde commit), de laatste groene CI-runs op `main` (zelfde commit), mutatieproeven, REST-vragen aan GitHub |

Alle cijfers komen uit runs die ik zelf draaide (lokaal) of uit CI-runs met link. De CI-runs hieronder zijn de
`push`-runs van 18 december 2026 op exact dezelfde commit `a35c493` (controle: `head_sha` van de run).

## 1. Conclusie (voor een niet-programmeur)

**Wat aantoonbaar in orde is.**

- De programmeerwerk-controles zijn allemaal groen op de huidige versie: de geautomatiseerde controles op de code (3618
  kleine tests), op de database (452 tests), op de volledige gebruikersstromen in een echte browser (416 geslaagd) en de
  scans op geheimen en bekende fouten in code en onderdelen (0 bevindingen). Ik draaide de kleine tests zelf opnieuw en
  kwam op exact hetzelfde cijfer als de CI.
- Alle zes controles die GitHub vóór elke wijziging op `main` verplicht stelt, staan ook echt ingesteld en zijn groen.
- De veiligheidsmaatregelen die er het meest toe doen, bleken **echt te werken**: ik heb ze telkens even uitgeschakeld en
  de bijbehorende tests werden dan rood (toegangscontrole per pagina en per actie, beveiligingsheaders, de eigenschappen
  van het aanmeldkoekje, de beperking op het raden van wachtwoorden, het logboek, de versleutelde en gecontroleerde
  databaseverbinding). Een test die niet kan falen bewijst niets; deze wel.
- Van de audit van 6 december (0 kritieke, 2 hoge, 4 middelmatige bevindingen) zijn de hoge en middelmatige bevindingen
  in de code opgelost en getest. Jurgen bevestigde de belangrijkste instellingen in het Supabase-dashboard van het
  testproject (16 en 19 december).

**Wat niet of nog niet aantoonbaar is.**

- **De app is nooit met echte klantgegevens of echte gebruikers uitgeprobeerd.** Alle tests draaien op verzonnen testdata.
- Wat enkel op internet te zien is, is niet gecontroleerd: de echte Vercel-omgeving (HTTPS en HSTS online, hoeveel
  IP-adressen Vercel gebruikt, wie de logs kan lezen), het gedrag van de echte Supabase-pooler en de mailstroom.
- De handmatige controle in het echte Supabase-project (een uitnodiging aanvaarden en "wachtwoord vergeten" doorlopen
  nadat het vinkje "Require current password when updating" aanstaat) is **niet gedaan: actie Jurgen**.
- Er is geen test met een echte schermlezer gedaan, en de geautomatiseerde toegankelijkheidscontrole vindt maar een deel
  van de problemen.
- De beveiligingsscan van de draaiende app (ZAP) is "passief": ze kijkt mee naar wat de browser doet en vindt dus geen
  SQL-injectie of cross-site scripting. Bovendien bekijkt ze geen echte taak-, klant- of bewerkschermen (de database is
  leeg bij de scan).
- Een geplande geheimenscan faalde op 18 december (1 melding). Dat bleek een bewust fout testwachtwoord op een
  feature-branch (vals positief, geen echt geheim); het is verklaard en opgelost (sectie 7). De les: één zo'n branch
  blokkeert alle pull requests. Een voorstel om dat te vermijden is een beslissing voor Jurgen (issue #201).
- Een aantal bewuste, aanvaarde restrisico's blijft: de beveiligingsregel voor scripts staat `'unsafe-inline'` toe (beslist
  door Jurgen, vastgelegd in ADR-0009 in een nog lopende pull request), er is geen tweede inlogstap (MFA) voor kantoor, en
  de app verbindt met de database als de krachtigste rol (`postgres`).

**Klaar om te leveren?** Technisch en qua beveiliging is de basis degelijk en bewezen waar dat kon. Mijn advies: **nog
niet leveren aan een echte klant** vóór (1) de handmatige controle in het echte Supabase-project, (2) een korte proef op de echte
Vercel-omgeving (HTTPS/HSTS, logs, Pro-plan en regio, issue #88) en (3) een gewone gebruikerstest met de klant op testdata. De beslissing blijft van Jurgen.

## 2. Controles

Lokaal draaide alles op een worktree van `origin/main` op `a35c493` (`git rev-parse HEAD`). **Let op:** de lokale machine
heeft Node 22.23.5, het project vraagt Node 26 (`engines.node`), pnpm gaf daarvoor een waarschuwing. De uitkomst is toch
identiek aan de CI (die Node 26 gebruikt); de CI-cijfers zijn dus het bewijs voor "Node 26", de lokale cijfers een
tweede onafhankelijke meting.

| Controle                                                   | Resultaat                                                                                                             | Bewijs (link naar run of commando)                                                                                                                                     | Draaide lokaal?              |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `pnpm lint` (ESLint + Prettier)                            | Geslaagd, "All matched files use Prettier code style"                                                                 | `pnpm lint`, exit 0; in CI onderdeel van job 155336349673                                                                                                              | Ja (Node 22)                 |
| `pnpm typecheck`                                           | Geslaagd                                                                                                              | `pnpm typecheck`, exit 0; in CI zelfde job                                                                                                                             | Ja (Node 22)                 |
| `pnpm test` (aantal tests)                                 | **3618 geslaagd** in 157 testbestanden, 0 gefaald                                                                     | `pnpm test`, exit 0; CI toont eveneens 3618 en 157                                                                                                                     | Ja (Node 22)                 |
| `pnpm test:coverage` (statements/branches/functions/lines) | **87,35 % / 86,52 % / 88,48 % / 87,14 %** (3446/3945, 2786/3220, 784/886, 3370/3867)                                  | `pnpm test:coverage`, exit 0; CI geeft exact dezelfde getallen. Kleine opmerking: de run meldt een parsefout op `scripts/ci/start-supabase.sh` en laat dat bestand weg | Ja (Node 22)                 |
| Lint, typecheck, unit tests, audit (CI)                    | Geslaagd; `pnpm audit`: "found 0 vulnerabilities"                                                                     | [run 50353379148](https://github.com/JurgenGeys/ClaudeProject-test1/actions/runs/50353379148), job 155336349673                                                        | Nee, enkel CI                |
| End-to-end tests (CI)                                      | Geslaagd: **416 geslaagd**, 1 "flaky" (na herhaling geslaagd), 53 bewust overgeslagen; 8,1 min                        | zelfde run, job 155336350350                                                                                                                                           | Nee (geen Docker/Supabase)   |
| Security scan (Semgrep) (CI)                               | Geslaagd: 148 regels op 582 bestanden, **0 bevindingen**                                                              | [run 50353379100](https://github.com/JurgenGeys/ClaudeProject-test1/actions/runs/50353379100), job 155336219706                                                        | Nee, enkel CI                |
| Secret scan (gitleaks) (CI)                                | Geslaagd: 257 commits gescand, **geen lekken**                                                                        | [run 50353378983](https://github.com/JurgenGeys/ClaudeProject-test1/actions/runs/50353378983), job 155336219875                                                        | Nee, enkel CI (zie sectie 7) |
| Database tests (CI)                                        | Geslaagd: **452 tests** in 28 bestanden                                                                               | zelfde run als lint (50353379148), job 155336350232                                                                                                                    | Nee (geen Docker/Supabase)   |
| OWASP ZAP passive scan (CI)                                | Geslaagd: ZAP zag 45 adressen; 10 HTML-pagina's allemaal met CSP; enkel INFO- en IGNORE-meldingen (geen WARN of FAIL) | [run 50353379046](https://github.com/JurgenGeys/ClaudeProject-test1/actions/runs/50353379046), job 155336266446                                                        | Nee (geen Docker)            |

Aanvullend op `main`: de dagelijkse geplande `Daily dependency audit` (19/12, run 50477956430) en `Secret scan` (19/12, run 50479008442) zijn groen op dezelfde commit. De geplande Secret scan van 18/12 11:35 (run 50287027618, commit `c2236b9`)
was **rood** met "leaks found: 1": een vals positief op een feature-branch, verklaard en opgelost, zie sectie 7.

**Opmerkingen bij de e2e-run.**

- De "flaky" test is `[mobile] e2e/forgot-password.spec.ts:392`, "cancelling the second session leaves the first one
  restricted". Hij faalde op de eerste poging (`toHaveURL`) en slaagde bij herhaling. De CI laat bij een fout tot 2 keer
  herhalen (`playwright.config.ts`: `retries: process.env.CI ? 2 : 0`), wat een echte fout kan verbergen; dat staat al als
  issue #149 (en eerdere flakes #177, #178). Het CI-groen is dus voor deze test "groen na herhaling".
- De 53 overgeslagen tests komen van `test.skip` op projecttype (laptop/gsm) in o.a. `e2e/my-tasks.spec.ts:56`,
  `e2e/pick-up-task.spec.ts:60`, `e2e/complete-task.spec.ts:58`, `e2e/authorization-matrix.spec.ts:78`,
  `e2e/auth.spec.ts:125` en `e2e/main-flow.spec.ts:91`. Dat ze samen precies 53 zijn, heb ik niet apart nagerekend.

**Verplichte controles in de ruleset van `main`** (`gh api repos/JurgenGeys/ClaudeProject-test1/rules/branches/main`, door
mij gelezen op 19/12/2026): ruleset "main beschermen" (id 27933363), `enforcement: active`, geen bypass-gebruikers. Regels:
verwijderen verboden, geen force-push (`non_fast_forward`), pull request verplicht met 0 verplichte goedkeuringen, en
verplichte statuscontroles. **Alle zes aanwezig**: "Lint, typecheck, unit tests, audit", "End-to-end tests", "Security scan
(Semgrep)", "Secret scan (gitleaks)", "Database tests", "OWASP ZAP passive scan". Alle zes waren groen op de commit.
Twee kanttekeningen: `strict_required_status_checks_policy` staat uit (een branch hoeft niet bijgewerkt te zijn met `main` om
te mogen mergen) en er is geen verplichte menselijke goedkeuring (Jurgen merget zelf; CLAUDE.md eist de reviewagent).
Niet te zien via de REST-API: GitHub secret scanning en push protection: **niet nagegaan**.

## 3. Traceerbaarheid: eis, test, CI-bewijs

Legenda "Kan de test falen?": **Ja (proef)** = ik schakelde de maatregel uit en de test faalde (sectie 3.3);
**Niet nagegaan** = geen mutatieproef gedaan. CI-bewijs is, tenzij anders vermeld, de run van sectie 2 (unit en database in
run 50353379148, e2e job 155336350350). Eén gegeven geldt voor alle regels: een test die in de CI groen is, is hier groen
in de laatste groene run op `main`; `CI-bewijs` herhaalt dat niet per regel.

### 3.1 User stories

Alle negen Must-stories en de Should/Could-stories hebben minstens een test op het gedrag uit hun acceptatiecriteria.
Voor de functionele stories heb ik geen mutatieproef gedaan; "Kan de test falen" is daar dus "Niet nagegaan", behalve
waar een databasetest een echte race of weigering afdwingt (genoemd in de tekst).

| Eis                                            | Bouwtaak            | Test (bestand, naam)                                                                                                                                                                                                                                                                                                                    | Soort         | Kan de test falen?                                       | Status                                                                                                                          |
| ---------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| US-01 Taak aanmaken (Must)                     | BT-05, BT-08        | `e2e/create-task.spec.ts`: "an existing customer and no technician: the task is Open…", "an empty form gives a summary with the focus and a message under every field"; `src/app/(backoffice)/tasks/actions.test.ts:204`; `src/db/create-task.db.test.ts`; `task-form.test.tsx` (duur)                                                  | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| US-02 Taak toewijzen (Must)                    | BT-08, BT-10        | `e2e/create-task.spec.ts`: "with a technician the task is Toegewezen, and only active technicians are offered"; `e2e/task-detail.spec.ts`: "a Toegewezen task goes to another technician…"; `actions.test.ts:326` (uitgeschakelde technieker geweigerd); `src/db/update-task.db.test.ts`                                                | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| US-03 Mijn taken bekijken (Must)               | BT-03, BT-11        | `e2e/my-tasks.spec.ts`: "shows Bezig, Te laat and the days in order, only his own open tasks", "a task of a colleague, a task that is not assigned and a number that does not exist give the same page"; `src/db/my-tasks.db.test.ts`; `src/lib/tasks/my-tasks.test.ts`. Gsm: project `mobile` (Pixel 7)                                | unit, db, e2e | Niet nagegaan                                            | Voldaan. "Leesbaar zonder in te zoomen": enkel indirect (geen horizontale scroll, axe op gsm); niet met een echt toestel getest |
| US-04 Toewijzing wijzigen/terugzetten (Should) | BT-10, BT-14        | `e2e/reset-task.spec.ts`: "the office puts a picked up task back for another technician and date, who then sees it", "a task that is not picked up has no Terugzetten"; `e2e/task-detail.spec.ts`: "an afgewerkt task … has no Bewerken"; `reset-task-action.test.ts`; `src/db/reset-task.db.test.ts`                                   | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| US-05 Taak afmelden (Must)                     | BT-13               | `e2e/complete-task.spec.ts`: "from the card 'Bezig' to a finished task with its hours", "a colleague's task and a task that is not picked up give no form"; `complete-task-action.test.ts:116` (uren verplicht), `:127` (enkel kwartieren); `src/db/complete-task.db.test.ts`                                                           | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| US-06 Takenoverzicht (Must)                    | BT-09, BT-10        | `e2e/task-overview.spec.ts` (filters, tabs, lege toestand, kaarten op gsm, tabel op laptop); `e2e/task-detail.spec.ts`: "a task from the overview opens at its number, with info, timeline…"; `src/db/task-overview.db.test.ts`                                                                                                         | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs. Let op: het detailscherm van een onbestaand nummer geeft HTTP 200 (issue #114, zie sectie 4)               |
| US-07 Klanten bijhouden (Should)               | BT-08, BT-18        | `e2e/customers.spec.ts`: "lists and searches customers by name, city and phone number…", "two saves at the same moment: one is saved, the other is told that the customer changed"; `src/db/customers.db.test.ts`; `src/lib/customers/search.test.ts`                                                                                   | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| US-08 Techniekers beheren (Must)               | BT-02, BT-06, BT-07 | `e2e/invite.spec.ts`: "backoffice invites a technician, who chooses a password through the mail and lands on Mijn taken", "nobody can register by themselves"; `e2e/deactivate.spec.ts`: "a technician with open tasks cannot be switched off…"; `technicians/actions.test.ts:731`; `src/db/deactivate.db.test.ts`, `revoke.db.test.ts` | unit, db, e2e | Niet nagegaan (wel een e2e die een lopende sessie stopt) | Voldaan, met bewijs. Echte mailstroom (eigen SMTP, issue #49) nooit getest: de tests gebruiken de lokale testmailbox            |
| US-09 Locatie in navigatie (Could)             | BT-19               | `e2e/my-tasks.spec.ts`: "the address opens the maps app and the phone number has a Bellen button (BT-19)"; `src/lib/maps.test.ts`                                                                                                                                                                                                       | unit, e2e     | Niet nagegaan                                            | Voldaan voor de link. Openen op een echte iPhone/Android: niet getest (issue #92)                                               |
| US-10 Foto's (Could)                           | geen                | Niet gebouwd (bewust, issue #59 `later`)                                                                                                                                                                                                                                                                                                | n.v.t.        | n.v.t.                                                   | Niet in deze versie                                                                                                             |
| US-11 Taak oppikken (Must)                     | BT-12               | `e2e/pick-up-task.spec.ts`: "asks for confirmation, then picks the task up…", "a task that was given to a colleague meanwhile…", "a colleague's task number gives the same page as one that does not exist, without a button"; `src/db/pick-up-task.db.test.ts` (inclusief gelijktijdigheid)                                            | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| US-12 Uren corrigeren (Must)                   | BT-15               | `e2e/correct-hours.spec.ts`: "the office corrects the hours with a reason, and the original hours stay visible", "a Gefactureerd task has no 'Uren corrigeren'…"; `correct-hours-action.test.ts:208`; `src/db/correct-hours.db.test.ts`                                                                                                 | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| US-13 Exporteren voor facturatie (Must)        | BT-16               | `e2e/export-tasks.spec.ts`: "downloads the file with the right tasks, hours and protection…", "tells that there is nothing to export for a period without tasks"; `src/lib/export/csv.test.ts:69` (decimale komma), `:146` (BOM); `src/db/export.db.test.ts`                                                                            | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs. Of Excel het bestand bij de klant correct opent: niet getest (enkel de opmaak is getest)                   |
| US-14 Markeren als gefactureerd (Should)       | BT-17               | `e2e/invoice-tasks.spec.ts`: "tick tasks, see the bar, confirm, and find them under Gefactureerd", "mark it, see the locked hours, take the mark off again"; `invoice-actions.test.ts`; `src/db/invoice.db.test.ts`                                                                                                                     | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| Hoofdstroom (BT-20), alle Must                 | BT-20               | `e2e/main-flow.spec.ts`: "invite, plan, pick up, complete, correct, export and invoice, until the technician sees it as finished"; "a task that was cancelled by the office disappears from the technician's list"                                                                                                                      | e2e           | Niet nagegaan                                            | Voldaan, met bewijs                                                                                                             |
| P1 Wachtwoord vergeten                         | BT-06b              | `e2e/forgot-password.spec.ts` (waaronder de flaky test, sectie 2); `forgot-password/actions.test.ts`; `src/db/recovery-rows.db.test.ts`                                                                                                                                                                                                 | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs (echte mail niet getest)                                                                                    |
| P2 Taak annuleren; P3 heractiveren             | BT-14b, BT-07b      | `e2e/cancel-task.spec.ts`, `e2e/reactivate.spec.ts`; `src/db/cancel-task.db.test.ts`, `reactivate.db.test.ts`                                                                                                                                                                                                                           | unit, db, e2e | Niet nagegaan                                            | Voldaan, met bewijs (flaky: issue #178)                                                                                         |

Dat een Must-story niet zonder test staat, is hiermee gecontroleerd: geen enkele Must-story staat zonder test. Wat de
analyse nog **niet** beantwoord heeft (klantvragen #50 tot #54 en #72), is niet te testen tot de klant antwoordt.

### 3.2 Beveiligingseisen

| Eis                                                                                                              | Bouwtaak / issue            | Test (bestand, naam)                                                                                                                                                                                                                                       | Soort          | Kan de test falen? (hoe bewezen)                                                                                                                                    | Status                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route-autorisatie: zonder sessie naar `/login`                                                                   | BT-03; `routes.ts:120`      | `src/lib/auth/routes.test.ts` "sends visitors without a session from a protected page to the login page"; `e2e/authorization-matrix.spec.ts` ("every page and route handler", per toestand)                                                                | unit, e2e      | **Ja (proef A)**                                                                                                                                                    | Voldaan                                                                                                                                                                    |
| `requireRole` in elke Server Action (`session.ts:199`)                                                           | BT-02; ADR-0002             | `src/lib/auth/session.test.ts`; per actie een test (bv. `invoice-actions.test.ts`); `src/app/server-actions-matrix.test.ts`; `src/app/route-authorization.test.ts`; `e2e/authorization-matrix.spec.ts` "Server Actions, called directly with forged forms" | unit, e2e      | **Ja (proeven B en C)**                                                                                                                                             | Voldaan                                                                                                                                                                    |
| Technieker ziet/wijzigt geen taken van collega's (IDOR)                                                          | BT-11, BT-12, BT-13         | `src/db/my-tasks.db.test.ts`, `pick-up-task.db.test.ts`, `complete-task.db.test.ts`; `e2e/authorization-matrix.spec.ts:385` en `:807`; `e2e/my-tasks.spec.ts:497`                                                                                          | db, e2e        | Niet nagegaan                                                                                                                                                       | Voldaan, met bewijs                                                                                                                                                        |
| Uitgeschakelde gebruiker verliest toegang meteen                                                                 | BT-07                       | `e2e/deactivate.spec.ts` "…a running session is ended"; `e2e/authorization-matrix.spec.ts` ("disabled: …")                                                                                                                                                 | e2e            | Niet nagegaan                                                                                                                                                       | Voldaan                                                                                                                                                                    |
| Geen enumeratie van accounts (login, wachtwoord vergeten)                                                        | BT-03, BT-06b               | `e2e/authorization-matrix.spec.ts:944`; `login/actions.test.ts`, `forgot-password/actions.test.ts`                                                                                                                                                         | unit, e2e      | Niet nagegaan                                                                                                                                                       | Voldaan (timing-enumeratie niet onderzocht)                                                                                                                                |
| Beveiligingsheaders en CSP (M3, #109)                                                                            | `security-headers.ts:41,91` | `src/lib/security-headers.test.ts`; `src/proxy.test.ts`; `e2e/security-headers.spec.ts` (o.a. "a public page has the headers and is interactive under the CSP"); ZAP-regels 10038, 10020, 10063, 10021, 10037, 90004 op `FAIL`                             | unit, e2e, ZAP | **Ja (proef D)** voor frame-ancestors/X-Frame-Options; e2e en ZAP niet gemuteerd                                                                                    | Voldaan, met aanvaard restrisico (`'unsafe-inline'`)                                                                                                                       |
| HSTS                                                                                                             | `proxy.ts`                  | `src/proxy.test.ts:47` (aan in productie over https), `:57`, `:67`                                                                                                                                                                                         | unit           | Niet nagegaan                                                                                                                                                       | Enkel in code bewezen; **online niet nagegaan** (ZAP draait op http://localhost)                                                                                           |
| Sessiekoekje HttpOnly, SameSite=Lax, 7 dagen, Secure op https (M1, #107)                                         | `cookie-options.ts:34`      | `src/lib/supabase/cookie-options.test.ts`; `src/lib/supabase/session-cookies.integration.test.ts`; `e2e/session-cookies.spec.ts`; ZAP-regel 10010 op `FAIL`                                                                                                | unit, e2e, ZAP | **Ja (proef E)** voor HttpOnly; Secure/maxAge niet gemuteerd                                                                                                        | Voldaan. `Secure` is enkel unit-getest (lokaal en CI draaien op http); online niet nagegaan                                                                                |
| Maximale sessieduur 7 dagen (#128, ADR-0008)                                                                     | `session-age.ts:6`          | `src/lib/auth/session-age.test.ts`; `e2e/session-max-age.spec.ts` "a session older than 7 days is signed out, also at Supabase…"                                                                                                                           | unit, e2e      | Niet nagegaan                                                                                                                                                       | Voldaan; geen inactiviteitsgrens (bekend restrisico)                                                                                                                       |
| Aanmeldlimiet en "wachtwoord vergeten"-limiet (H2, #106, ADR-0005)                                               | BT-21, BT-22                | `src/lib/auth/attempt-rules.test.ts`; `attempt-limiter.db.test.ts`; `attempt-limiter-guard.test.ts`; `login/actions.test.ts`; `e2e/login-limit.spec.ts`; `e2e/unblock-login.spec.ts`; `src/lib/technicians/login-blocks.db.test.ts`                        | unit, db, e2e  | **Ja (proeven F1 en F2)**                                                                                                                                           | Voldaan in de code. Gedrag van `x-forwarded-for` op Vercel en de limiet van Supabase zelf: **niet nagegaan** (online)                                                      |
| Auditlogboek, elke actie schrijft een gebeurtenis (M4, #110, ADR-0007)                                           | #110                        | `src/lib/audit/audit-guard.test.ts` "finds no action or route handler that skips the log"; `events.test.ts`, `record.test.ts`; `src/db/audit-events.db.test.ts`; `e2e/audit-log.spec.ts`                                                                   | unit, db, e2e  | **Ja (proef G)** voor de guard                                                                                                                                      | Voldaan (de guard leest broncode en bewijst niet dat de aanroep op het juiste pad staat; de actietests doen dat)                                                           |
| TLS naar de database met `verify-full` (H1, #105, #112, ADR-0006)                                                | `database-ssl.ts:206`       | `src/db/database-ssl.test.ts`; `src/db/database-tls.handshake.test.ts` (echte handshake: fout host en fout CA geweigerd); `src/db/client.test.ts`                                                                                                          | unit           | **Ja (proef H)**                                                                                                                                                    | Voldaan in de code. "Enforce SSL" bevestigd door Jurgen (16/12). Echte poolers (5432, 6543): **niet nagegaan**                                                             |
| Row Level Security aan op elke tabel; views met `security_invoker`                                               | ADR-0002; PR #188           | `src/db/rls.db.test.ts` (o.a. "all use security_invoker…"); alle `*.db.test.ts`                                                                                                                                                                            | db             | PR #188 beschrijft proeven met een tijdelijke gewone view, een view met `security_invoker = false` en een materialized view; **lokaal niet nagegaan** (geen Docker) | Voldaan voor tabellen en views. Geen test op "geen policies" of op TRUNCATE-rechten (audit L2, issue #111) en niet op SECURITY DEFINER-functies (#196)                     |
| Auth-API volgt onze wachtwoordregels (M2: Secure password change, Require current password, Secure email change) | #108, #162, #67             | `e2e/auth-api-password.spec.ts` (o.a. "refuses a password shorter than the minimum…", "refuses a new password without the current password", "the new address alone cannot confirm the change…"); `src/lib/supabase/auth-config.test.ts`                   | e2e            | Niet nagegaan                                                                                                                                                       | Lokaal bewezen op de lokale Auth. In het testproject staan de vinkjes aan (Jurgen, 16 en 19/12). Handmatige controle in het echte project: **niet nagegaan, actie Jurgen** |
| Invoer server-side gevalideerd (Zod); CSV-formule-injectie; LIKE-escaping                                        | ADR-0001, BT-16             | `src/lib/export/csv.test.ts`; `src/lib/customers/search.test.ts`; `src/lib/validation/*` tests; `export/download/route.test.ts`                                                                                                                            | unit           | Niet nagegaan                                                                                                                                                       | Voldaan. SQL-injectie en XSS zijn niet dynamisch gescand (zie sectie 7)                                                                                                    |
| Geen geheimen in code of geschiedenis                                                                            | tech-stack                  | gitleaks (CI, 257 commits); Semgrep (0 bevindingen)                                                                                                                                                                                                        | CI             | Niet nagegaan                                                                                                                                                       | Voldaan op `main`; de rode geplande scan van 18/12 was een vals positief op een branch, zie sectie 7                                                                       |
| Afhankelijkheden zonder kwetsbaarheden                                                                           | tech-stack                  | `pnpm audit --audit-level high` in `ci.yml:49` ("found 0 vulnerabilities"); dagelijkse scan; `.github/dependabot.yml`                                                                                                                                      | CI             | Niet nagegaan                                                                                                                                                       | Voldaan op het niveau "high" (de drempel is bewust niet "moderate", zie #111/L5)                                                                                           |
| CSRF op Server Actions                                                                                           | Next.js                     | Geen eigen test; de audit toonde met een proef dat Next.js een vreemde `Origin` weigert                                                                                                                                                                    | geen           | Niet nagegaan                                                                                                                                                       | Open: geen eigen test (audit 4.2.2). Steunt op Next.js plus `SameSite=Lax`                                                                                                 |

### 3.3 Proeven "kan de test falen?" (mutatieproeven)

Uitgevoerd op de worktree `/home/claude/wt-quality` (commit `a35c493`) met `pnpm exec vitest run <testbestanden>`. Per
proef: de maatregel in de broncode tijdelijk uitgeschakeld (met `perl`), de tests gedraaid, het bestand hersteld met
`git checkout -- <bestand>`. Na afloop `git status` zonder wijzigingen in `src/` (de enige wijzigingen in de PR zijn dit
rapport en de gemelde correctie in sectie 9). Het script staat niet in de repository.

| Proef | Wat ik uitschakelde                                                                                                          | Tests die ik draaide                                                          | Resultaat                                                                                                                                                                                                                              |
| ----- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A     | `accessRedirect` (`src/lib/auth/routes.ts:120`): voorwaarde vervangen door `false`, dus niemand wordt naar `/login` gestuurd | `routes.test.ts`                                                              | **Faalt**: 1 van 20 ("sends visitors without a session from a protected page to the login page")                                                                                                                                       |
| B     | `requireRole` (`src/lib/auth/session.ts`): rolcontrole vervangen door `if (false)`                                           | `session.test.ts`, `invoice-actions.test.ts`, `server-actions-matrix.test.ts` | **Faalt**: 20 van 337 tests in 2 van 3 bestanden                                                                                                                                                                                       |
| C     | Een nieuw bestand `src/lib/zz-mutation-action.ts` met `"use server"` en een actie zonder `requireRole`                       | `src/app/route-authorization.test.ts`                                         | **Faalt**: "lib/zz-mutation-action.ts only exports async functions that check who is calling"; bestand daarna verwijderd                                                                                                               |
| D     | `frame-ancestors 'none'` uit de CSP en `X-Frame-Options: DENY` uit de vaste headers (`security-headers.ts`)                  | `security-headers.test.ts`                                                    | **Faalt**: 2 van 12 ("forbids framing…", "sets the fixed headers")                                                                                                                                                                     |
| E     | `httpOnly: true` naar `false` (`cookie-options.ts`)                                                                          | `cookie-options.test.ts`                                                      | **Faalt**: 2 van 17                                                                                                                                                                                                                    |
| F1    | Aanmeldlimiet `perAccountAndIp: 5` naar `500` (`attempt-rules.ts`)                                                           | `attempt-rules.test.ts`                                                       | **Faalt**: 6 van 55                                                                                                                                                                                                                    |
| F2    | In `login/actions.ts` de limiter-aanroep `beginLoginAttempt(` hernoemd, zodat de actie de teller niet meer aanroept          | `attempt-limiter-guard.test.ts`, `login/actions.test.ts`                      | **Faalt**: 40 van 68 tests in beide bestanden                                                                                                                                                                                          |
| G     | In `export/download/route.ts` alle auditaanroepen vervangen door een lege naam                                               | `audit-guard.test.ts`                                                         | **Faalt**: "finds no action or route handler that skips the log"                                                                                                                                                                       |
| H     | `databaseTlsOptions` (`database-ssl.ts:206`): `rejectUnauthorized: true` naar `false`                                        | `database-ssl.test.ts`, `database-tls.handshake.test.ts`, `client.test.ts`    | **Faalt**: o.a. "verifies the certificate of a non-local database against the built-in CA", "rejects a certificate from the trusted CA that is for another host name" en "rejects a certificate that was not issued by the trusted CA" |

Eerlijke noot bij proef H: mijn eerste poging veranderde per vergissing enkel de typedefinitie (de eerste regel met die
tekst), niet de echte instelling; alle 92 tests bleven toen groen. Dat was een **ongeldige proef** die ik herhaalde op de
juiste regel, met bovenstaand resultaat.

Niet gemuteerd en dus "niet nagegaan": e2e-tests (geen Docker), databasetests (idem), de ZAP-regels, `Secure` op de cookie,
`maxAge`, de sessieduur van 7 dagen en HSTS. Voor RLS verwijs ik naar PR #188 (zie de tabel); die proef zag ik niet zelf.

## 4. Beveiliging

- **Laatste beveiligingsaudit:** `docs/quality/security-assessment-2026-12.md`, 6 december 2026, `main` op commit `a36f407`,
  ASVS 4.0.3 niveau 2, onafhankelijk (agent `security-auditor`). Sindsdien zijn er veel wijzigingen gemerged (de
  opvolgingsnotities in het rapport zelf lopen tot 18 december). **Er is nog geen nieuwe audit op de huidige commit**;
  CLAUDE.md eist een audit vóór de eerste klantlevering en na grote wijzigingen. Volgens mij is dat nu het geval: advies is
  een herhaling (of een gerichte hertoets van de bevindingen hieronder) vóór levering.
- **Bevindingen in de audit:** 0 kritiek, 2 hoog (H1, H2), 4 middel (M1 tot M4), 7 laag (L1 tot L7), 6 informatief.
  Status per bevinding hieronder, op basis van de opvolgingsnotities in het auditrapport, de issues/PR's op GitHub en wat ik
  in de code las. Of de opgeloste punten ook echt opgelost zijn, steunt op de tests in sectie 3, niet op een nieuwe audit.

| Code | Titel                                                       | Ernst  | Issue                                     | Status                                                                                                                                                                                                                                                                                                      | PR                      |
| ---- | ----------------------------------------------------------- | ------ | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| H1   | Databaseverbinding zonder TLS en zonder certificaatcontrole | Hoog   | #105, #112 (gesloten)                     | Opgelost in code (`verify-full`, proef H). "Enforce SSL" bevestigd door Jurgen (16/12). Poolers online niet beproefd; CA verloopt 26/04/2031 (#164)                                                                                                                                                         | #105, #112              |
| H2   | Geen bescherming tegen wachtwoorden raden                   | Hoog   | #106 (gesloten), #165 (open)              | Grotendeels opgelost: eigen teller en deblokkeren (proeven F1, F2). Rest: de rechtstreekse weg naar de Auth-API volgt enkel de Supabase-limieten; `x-forwarded-for` op Vercel en de Supabase-limiet online niet getest; geen MFA, geen controle op gelekte wachtwoorden; lockout-risico aanvaard (ADR-0005) | BT-21, BT-22 (via #106) |
| M1   | Sessiekoekjes zonder HttpOnly/Secure, 400 dagen             | Middel | #107, #128 (gesloten)                     | Opgelost: HttpOnly, Secure op https, 7 dagen (proef E; `session-max-age.spec.ts`). Rest: geen inactiviteitsgrens aan serverkant; ingetrokken access token tot een uur geldig; `Secure` online niet nagegaan                                                                                                 | #124, ADR-0008          |
| M2   | Wachtwoord/e-mail wijzigen via de Auth-API zonder het oude  | Middel | #108 (**nog open**), #162, #67 (gesloten) | Opgelost in code en lokaal bewezen (e2e). Vinkjes in het testproject bevestigd door Jurgen (16/12 en 19/12, zie sectie 7). Handmatige controle in het echte project niet gedaan. Issue #108 staat nog open en kan dicht na die controle                                                                     | #180 e.a.               |
| M3   | Beveiligingsheaders ontbreken                               | Middel | #109 (gesloten), #127 (gesloten)          | Opgelost (proef D, ZAP-regels `FAIL`). `'unsafe-inline'` in `script-src` en `style-src` blijft: aanvaard risico door Jurgen; ADR-0009 staat in de lopende PR #198 (nog niet gemerged, dus nog niet in `docs/adr/` op `main`)                                                                                | #109; #198 (lopend)     |
| M4   | Geen auditlogboek                                           | Middel | #110 (gesloten)                           | Opgelost (proef G; ADR-0007)                                                                                                                                                                                                                                                                                | #175 e.a.               |
| L1   | Autorisatie-guardtest mist bestanden                        | Laag   | #111 (open, deels)                        | Opgelost (guard scant alle `"use server"`-bestanden; proef C)                                                                                                                                                                                                                                               | #148                    |
| L2   | RLS-test te smal; TRUNCATE-recht                            | Laag   | #111, #196 (open)                         | Deels: views en materialized views gedekt en `recovery_sessions` in de lijst. **Open**: test op "geen policies", revoke van TRUNCATE, SECURITY DEFINER-functies (#196)                                                                                                                                      | #188                    |
| L3   | Eenmalig token in de URL                                    | Laag   | #111 (open)                               | **Open**, niet gewijzigd                                                                                                                                                                                                                                                                                    | geen                    |
| L4   | App verbindt als `postgres`                                 | Laag   | #111 (open)                               | **Open** (aanvaard tot nader order; omzeilt RLS)                                                                                                                                                                                                                                                            | geen                    |
| L5   | CI/CD-verharding                                            | Laag   | #111 (open)                               | Deels: `persist-credentials: false` staat in 8 plaatsen. **Open**: Semgrep-image (`semgrep.yml:19`) zonder versie of digest; `pnpm audit` drempel blijft `high`                                                                                                                                             | #148                    |
| L6   | Backoffice-gebruikers niet uit te schakelen in de app       | Laag   | #111 (open)                               | Procedure in de README, geen functie. Niet uitgeprobeerd op een echt dashboard                                                                                                                                                                                                                              | #148                    |
| L7   | Geen verwijderfunctie voor klantgegevens                    | Laag   | #57 (`later`)                             | **Open** (bewust uitgesteld; wacht op de bewaartermijn)                                                                                                                                                                                                                                                     | geen                    |

Los van de audit: issue #114 (taakdetail met onbestaand nummer geeft HTTP 200 in plaats van 404) wordt opgelost in de
lopende PR #199 (ADR-0010 voorstel). Tot die gemerged is, zegt de ZAP-browsertest `zap/browse.spec.ts:70` dat expliciet.

## 5. Toegankelijkheid (axe, WCAG 2.1 A/AA)

Bron: `e2e/accessibility.spec.ts` (554 regels). Het bestand draait onder beide Playwright-projecten, dus **laptop**
(`Desktop Chrome`) en **gsm** (`Pixel 7`), met de axe-regels `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`. De lijst met
aanvaarde overtredingen (`ACCEPTED`) is leeg: elke overtreding laat de test falen. De tests slaagden in de CI-run
(geen falende toegankelijkheidstest in het e2e-log; de test `accessibility.spec.ts:235` was eerder flaky, issue #177).

| Scherm                                  | Staten (normaal, fout, leeg, dialoog)                                                                                                                                                                        | Laptop | Gsm | Test (in `e2e/accessibility.spec.ts`)                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | --- | ------------------------------------------------------------ |
| G1 Aanmelden                            | normaal, foutstaat                                                                                                                                                                                           | Ja     | Ja  | "login: the form and its error states"                       |
| G3 Wachtwoord vergeten                  | normaal, veldfout, antwoord                                                                                                                                                                                  | Ja     | Ja  | "forgot password: the form, the field error and the answer"  |
| G2 Wachtwoord instellen, bevestigpagina | zonder geldige link, uitnodiging normaal en fout                                                                                                                                                             | Ja     | Ja  | ":174" en "invited, choosing a password (G2)"                |
| T1 Mijn taken, T2 Taak, T3 Afmelden     | lijst, detail, dialoog Oppikken, afmeldformulier; en zonder taken                                                                                                                                            | Ja     | Ja  | "technician (T1, T2, T3)" (2 tests)                          |
| B1 Takenoverzicht                       | normaal, selectie en dialoog "Markeer als gefactureerd", leeg filter                                                                                                                                         | Ja     | Ja  | "the task overview, the invoicing selection and its dialog…" |
| B3 Taak (backoffice) in elke status     | Toegewezen (annuleerdialoog en fout, bewerkformulier), Opgepikt (terugzetten), Afgewerkt (uren corrigeren + fout, facturatiedialoog), Gefactureerd (markering ongedaan maken), Geannuleerd, onbestaande taak | Ja     | Ja  | "a task in every status, with its dialogs" (6 tests)         |
| B2 Nieuwe taak, B4 Exporteren           | normaal en foutstaten                                                                                                                                                                                        | Ja     | Ja  | "new task, export and their error states"                    |
| B5/B6 Klanten, B7 Techniekers           | lijsten, formulier, dialogen (toevoegen, uitschakelen, opnieuw activeren, uitnodiging intrekken)                                                                                                             | Ja     | Ja  | "customers and technicians, with their dialogs"              |

Niet getoetst in de axe-test: het scherm "Blokkering opheffen" (B7) en de foutpagina's `/auth/*` (verlopen sessie,
uitgeschakeld). Dat dit niet in de test staat, heb ik uit de testtitels en een grep op het bestand afgeleid; ik heb het
bestand niet regel voor regel naast elk scherm gelegd. Beperkingen: zie sectie 7 (geen schermlezer, geen zoom 200 %).

## 6. Dekking en drempels

Gemeten met `pnpm test:coverage` op `a35c493` (lokaal) en gelijk in CI (job 155336349673).

| Meting     | Waarde              | Drempel (`vitest.config.mts`) |
| ---------- | ------------------- | ----------------------------- |
| Statements | 87,35 % (3446/3945) | 85                            |
| Branches   | 86,52 % (2786/3220) | 84                            |
| Functions  | 88,48 % (784/886)   | 86                            |
| Lines      | 87,14 % (3370/3867) | 85                            |

Drempels gaan omhoog als de dekking stijgt en worden nooit verlaagd om een build te laten slagen (commentaar in
`vitest.config.mts:25-26`). De marge boven de drempel is 1,5 tot 2,5 procentpunt. Dekking meet welke regels de tests raken,
niet of de test ook het juiste controleert (daarom de mutatieproeven in sectie 3.3). Dekking van de e2e- en databasetests
zit niet in deze cijfers.

## 7. Bekende beperkingen en wat niet nagegaan is

**Niet met echte data of echte mensen getest.**

- De hele applicatie is enkel getest met verzonnen testdata en testaccounts. Niemand van de klant heeft ze gebruikt.
  Gebruiksvriendelijkheid, begrijpelijkheid van de teksten en of de flow bij de klant past, is niet getoetst.
- Een echte mailstroom (eigen SMTP, issue #49, SPF/DKIM/DMARC) en het gedrag van mailscanners op de uitnodigingslink zijn niet
  getest; de tests gebruiken de lokale testmailbox van Supabase.

**Wat de scans niet vinden.**

- De ZAP-scan is **passief**: ze analyseert enkel het verkeer van een browsertest. Ze vindt geen SQL-injectie, geen
  cross-site scripting en geen logicafouten in autorisatie. Dat een aanval niet lukt, volgt uit de code (Drizzle-parameters,
  React-escaping, Zod) en de eigen tests, niet uit ZAP.
- ZAP zag 45 adressen van de applicatie en 10 HTML-pagina's (`zap/browse.spec.ts`): `/login`, `/forgot-password`,
  `/tasks`, `/tasks/new`, `/tasks/export`, `/customers`, `/customers/new`, `/technicians`, `/my-tasks` en een 404. Het
  taakdetail wordt enkel met een **onbestaand nummer** bezocht (`/tasks/999999999`); echte detail- en bewerkschermen,
  klantdetail, `/auth/confirm` en `/set-password` worden niet gescand, want de database is bij de scan vrijwel leeg.
- Semgrep (Community Edition) vindt patronen in broncode, geen bedrijfslogica. 0 bevindingen is geen bewijs dat er niets is.
- De passieve scan draait op `http://localhost`; daarom kan ze HSTS niet beoordelen (ZAP rapporteert dat enkel over https).

**Wat enkel in CI draait** (lokaal niet beschikbaar: geen Docker/Supabase): de e2e-tests (416), de databasetests (452), ZAP,
Semgrep en gitleaks. Ik heb die uitslagen overgenomen uit de CI-run met link, niet zelf herhaald. Artifacts (ZAP-rapport,
Playwright-rapport, gitleaks-rapport) kon ik niet downloaden.

**Wat niet met een echte schermlezer is getest.** De axe-controle vindt grofweg een derde van de toegankelijkheidsproblemen.
Niet gecontroleerd: NVDA/VoiceOver/TalkBack, zoom tot 200 %, leesvolgorde, zinvolle tekst, een echte gsm. Open: de keuze of
foutmeldingen een rol krijgen (`role="status"` of geen rol) en de schermlezertest in issue #165; die beslissing staat nu als issue #202.

**Instellingen buiten de repository.**

| Instelling                                                                                                                                         | Status                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase (testproject): Enforce SSL, Confirm email, Secure email change, Secure password change, minimale wachtwoordlengte 8, signups uit          | **Bevestigd door Jurgen op 16/12/2026** (niet door mij gezien)                                                                                                                                                          |
| Supabase (testproject): "Require current password when updating" (#162, #180)                                                                      | **Bevestigd door Jurgen op 19/12/2026** (niet door mij gezien). Het label in het dashboard is dus "Require current password when updating", niet "…when changing password" zoals de README zei (gecorrigeerd, sectie 9) |
| Handmatige controle in het echte project: uitnodiging aanvaarden en "wachtwoord vergeten" doorlopen met dat vinkje aan                             | **Niet nagegaan, actie Jurgen**                                                                                                                                                                                         |
| Supabase: lekkende-wachtwoordcontrole, rate limits, redirect-URL's (geen wildcard, audit I4), grants op `public`, back-ups                         | **Niet nagegaan**                                                                                                                                                                                                       |
| Vercel: HSTS online, `Secure`-koekje online, omgevingsvariabelen per omgeving, Deployment Protection, logbewaring, uitgaande IP's, regio, Pro-plan | **Niet nagegaan** (issue #88)                                                                                                                                                                                           |
| GitHub: secret scanning en push protection, beveiliging van de environment `test`                                                                  | **Niet nagegaan**                                                                                                                                                                                                       |
| GitHub: ruleset van `main` (zes verplichte controles)                                                                                              | Door mij gelezen via REST (sectie 2)                                                                                                                                                                                    |

**Mislukte geplande geheimenscan (18 december 2026, 11:35): verklaard en opgelost (vals positief op een feature-branch).**
Run 50287027618 op commit `c2236b9` meldde "238 commits scanned. leaks found: 1". Oorzaak, onderzocht door de
coördinator op 18/12: `gitleaks git` bekijkt via `git log --all` alle branches (de checkout gebeurt met `fetch-depth: 0`),
niet enkel `main`. Op de branch `claude/require-current-password` stond commit `dfb6752` (gepusht 17/12 om 21:26) met een
bewust fout testwachtwoord in `e2e/auth-api-password.spec.ts:118` (regel `generic-api-key`): geen echt geheim. De
coördinator reproduceerde dat met gitleaks 8.30.1 en de config van `main` (1 lek met `--log-opts="--all"`), herschreef de
branch op 18/12 rond 13:14 zodat die commit van alle remote branches verdween, startte alle PR-checks opnieuw (groen) en
PR #180 is daarna gemerged. Wat ik zelf zag: de commit bestaat nog in mijn lokale objectdatabase (datum 17/12 21:26), en
gitleaks met de config van `main` meldt op precies die commit 1 lek; de geplande scan van 19/12 (257 commits) en de scan bij
de push van `a35c493` zijn groen. Mijn eerste lokale scans (tot `c2236b9` en over mijn lokale refs) vonden niets omdat die
commit toen niet in die selectie zat. Het herschrijven van de branch zelf heb ik niet gezien.

**Beperking en les: één branch kan alle pull requests blokkeren.** Omdat de scan alle branches bekijkt, blokkeert één
branch met een (vals) positief de scan van elke andere PR, ook als die er niets mee te maken heeft. Een CI-aanpassing
(op een PR enkel de commits van die PR scannen, de volledige scan blijft op `main`) is een beslissing voor Jurgen:
issue #201 (labels `opvolgpunt` en `beslissing`).

**Overige beperkingen.**

- Aikido: enkel informatief, nog niet besproken met Jurgen; niet beoordeeld in dit rapport.
- De audit (6/12) is niet herhaald op de huidige commit; de status in sectie 4 komt uit de opvolgingsnotities en de tests.
- Eén volledige browser (Chromium via Playwright); Safari/Firefox en echte toestellen niet getest.
- De e2e-run in CI herhaalt falende tests tot 2 keer (issue #149), waardoor flaky tests als groen tellen (1 in deze run).
- Lokaal draaide ik Node 22.23.5; het project eist Node 26 (zie sectie 2).
- De mutatieproeven dekken enkel de unit-laag; e2e-, database- en ZAP-controles zijn niet gemuteerd.
- README en ADR lopen deels achter op de code (zie sectie 9).

## 8. Open punten

Gecontroleerd met `gh api 'repos/JurgenGeys/ClaudeProject-test1/issues?state=open&labels=<label>'` op 19/12/2026 (na het aanmaken van
#201 en #202): 32 open issues, waarvan 18 met `opvolgpunt`, 3 met `beslissing`, 6 met `klantvraag` en 7 met `later` (#164 draagt `opvolgpunt` én
`later` en staat bij `opvolgpunt`; #201 draagt `opvolgpunt` én `beslissing` en staat bij `opvolgpunt`). Open pull requests: #198 (ADR-0009, CSP) en #199 (ADR-0010, echte 404, lost #114 op).

| Issue | Label                                 | Titel                                                                                  | Wie beslist of doet het                                          |
| ----- | ------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| #201  | opvolgpunt, beslissing                | CI: geheimenscan op een PR beperken tot de commits van die PR                          | Jurgen (CI-configuratie vraagt goedkeuring)                      |
| #197  | opvolgpunt, prio: could               | Kleine reviewpunten #183, #185, #189                                                   | Developer, wanneer er tijd is                                    |
| #196  | opvolgpunt, prio: should              | RLS-guardtest uitbreiden naar SECURITY DEFINER-functies in public                      | Developer                                                        |
| #195  | opvolgpunt, prio: should              | esbuild-override verwijderen zodra drizzle-kit @esbuild-kit laat vallen                | Developer, wacht op drizzle-kit                                  |
| #194  | opvolgpunt, prio: could               | e2e: gedeelde helper voor dialogen met lange reden                                     | Developer                                                        |
| #193  | opvolgpunt, prio: could               | deploy-db: reset_password wordt stil genegeerd als seed_user uit staat                 | Developer                                                        |
| #178  | opvolgpunt                            | Flaky e2e: cancel-task.spec.ts:109, loginformulier wordt niet gehydrateerd binnen 30 s | Developer/tester                                                 |
| #177  | opvolgpunt, accessibility             | Flaky e2e: accessibility.spec.ts:235, color-contrast op .bg-primary                    | Developer/tester                                                 |
| #165  | opvolgpunt, prio: could, beveiliging  | Openstaande punten uit #142 na PR #153: schermlezer en lockout-risico                  | Jurgen (schermlezertest; rol van de foutmeldingen)               |
| #164  | opvolgpunt, later, beveiliging        | Supabase-CA verloopt op 26/04/2031, tijdig vervangen                                   | Jurgen, ruim voor 2031                                           |
| #149  | opvolgpunt, prio: should              | e2e: retries: 2 in CI botst met "tests worden nooit herhaald" en verbergt flaky tests  | Jurgen (CI-configuratie vraagt goedkeuring)                      |
| #114  | opvolgpunt, prio: could, beveiliging  | Taakdetail met onbestaand nummer geeft HTTP 200 in plaats van 404                      | Jurgen keurt PR #199 (ADR-0010) goed; daarna bouwen              |
| #111  | opvolgpunt, prio: could, beveiliging  | L1 tot L7: kleine beveiligingspunten uit de audit (L2, L3, L4, L5-rest, L6, L7 open)   | Jurgen beslist per punt (sectie 4)                               |
| #108  | opvolgpunt, prio: should, beveiliging | M2: wachtwoord wijzigen zonder het oude via de Supabase Auth-API                       | Jurgen: handmatige controle in het echte project, daarna sluiten |
| #92   | opvolgpunt                            | Kaarten-link: officieel Google-formaat en iPhone zonder Google Maps                    | Developer, na overleg met Jurgen                                 |
| #88   | opvolgpunt                            | Vóór de eerste klant: Vercel-logs, data buiten de EU en Pro-plan nagaan                | Jurgen (dashboard)                                               |
| #62   | opvolgpunt                            | Achtergrondcontrole op afwijking tussen Auth-ban en database                           | Developer, na keuze van Jurgen                                   |
| #47   | opvolgpunt                            | README: herstelprocedure Auth-account zonder profiel nakijken op een echt project      | Jurgen/developer, op een echt project                            |
| #49   | beslissing                            | K6: eigen e-mailserver (SMTP) voor uitnodigingen en resetmails                         | Jurgen                                                           |
| #202  | beslissing                            | Beslissing: rol van foutmeldingen met focus (geen rol of `role="status"`)              | Jurgen, liefst na een test met een echte schermlezer (#165)      |
| #72   | klantvraag                            | Klant: moet de technieker zien dat kantoor zijn uren corrigeerde?                      | Jurgen met de klant                                              |
| #54   | klantvraag                            | Klant: aannames A12 tot A22 bevestigen                                                 | Jurgen met de klant                                              |
| #53   | klantvraag                            | Klant: afronding van uren bij facturatie                                               | Jurgen met de klant                                              |
| #52   | klantvraag                            | Klant: toestelgegevens, attest of logboek per airco nodig?                             | Jurgen met de klant                                              |
| #51   | klantvraag                            | Klant: reden bij annuleren, vrije tekst of vaste lijst?                                | Jurgen met de klant                                              |
| #50   | klantvraag                            | Klant: kloppen de soorten werk (Nazicht, Onderhoud, Herstelling)?                      | Jurgen met de klant                                              |

Bewust uitgesteld (label `later`, geen open punt voor levering): #60 terugkerend onderhoud, offline werken, handtekening; #59
foto's bij afmelding; #58 statusgeschiedenis; #57 klantgegevens anonimiseren (GDPR, ook audit L7); #56 zaakvoerder ook als
technieker; #55 kantoorgebruikers toevoegen via een scherm.

**Controle:** de lijst komt overeen met de open issues met label `opvolgpunt` (18), `beslissing` (3: #49, #201, #202) en `klantvraag` (6).

**Op 19/12 als issue vastgelegd (volgens CLAUDE.md):** #201 (CI-scan per PR) en #202 (rol van foutmeldingen, hoort bij #165). De
handmatige controle in het echte Supabase-project staat als commentaar onder #108. Er is geen open punt meer zonder issue.

Recente beslissingen, voor de volledigheid: de CSP blijft met `'unsafe-inline'` (aanvaard risico, ADR-0009 in PR #198, issue
#127 gesloten); #114 wordt opgelost in PR #199; #80 (versiecontrole bij afmelden) is gesloten met optie A.

## 9. Advies

**Klaar om te leveren? Nog niet aan een echte klant, wel bijna.** De code is voor wat hier bewezen kon worden degelijk en
beveiligd; de resterende punten zijn vooral instellingen en proeven op de echte omgeving, die ik niet kon uitvoeren.

Eerst doen (Jurgen):

1. Handmatige controle in het echte Supabase-project: een uitnodiging aanvaarden en "wachtwoord vergeten" doorlopen
   (README, stap 4); daarna issue #108 sluiten.
2. Issue #88 afwerken: Vercel (HTTPS/HSTS online, logs, regio, Pro-plan) en een korte proef op de echte omgeving (koekjes
   `Secure`, headers, `x-forwarded-for`, rate limits).
3. PR #198 (ADR-0009) en PR #199 (ADR-0010) beoordelen; de status van ADR-0006 (nog "Voorgesteld", terwijl de code gemerged
   is) bijwerken naar "Aanvaard".
4. Een gewone gebruikerstest met de klant op testdata, en de klantvragen #50 tot #54 en #72 beantwoorden.
5. Een nieuwe onafhankelijke beveiligingsaudit (of hertoets) op de commit die je aflevert.

Daarna, als je het zinvol vindt: de CI-scan per PR beperken (#201), de rol van foutmeldingen beslissen (#202) na een test met een echte schermlezer (#165), `retries: 2` heroverwegen (#149), en de lage
beveiligingspunten L2 tot L7 inplannen (#111).

**Volgende periodieke audit:** ik stel voor uiterlijk drie maanden na de eerste klantlevering, en eerder bij elke grote wijziging
(zoals een nieuwe inlogmethode of een eigen SMTP). De datum beslist Jurgen.

### Correcties in documentatie (aparte vermelding)

Deze PR bevat naast het rapport een kleine correctie van een aantoonbaar foute regel, op uitdrukkelijke vraag van Jurgen:
het label van het Supabase-vinkje is in het dashboard **"Require current password when updating"**, niet "…when changing
password". Aangepast in `README.md` (de opsomming bij stap 4 en de zin "Lokaal bewezen…") en in het commentaar bij
`require_current_password` in `supabase/config.toml` (alleen commentaar; geen instelling gewijzigd). `docs/tech-stack.md:73`
en `src/app/set-password/actions.ts:46` noemen het label niet volledig ("Require current password") en zijn juist.
Het auditrapport (`security-assessment-2026-12.md`) zegt nog dat het dashboardvinkje niet geverifieerd is; dat is een
historisch rapport en is niet aangepast.

**Nog achterhaald, niet aangepast (beslissing voor Jurgen):**

- `README.md:128` zegt dat "OWASP ZAP passive scan" pas verplicht is nadat Jurgen hem toevoegt; de ruleset bevat hem al
  (sectie 2). `docs/tech-stack.md:96` zegt "in te stellen door Jurgen" over dezelfde controle.
- ADR-0006 heeft status "Voorgesteld" terwijl de beslissing is uitgevoerd en gemerged (#112).
- De README en het auditrapport vermelden nog een openstaande status voor "Enforce SSL" en andere dashboardinstellingen die
  Jurgen op 16/12 bevestigde (niet gecontroleerd of alle plaatsen bijgewerkt zijn).
