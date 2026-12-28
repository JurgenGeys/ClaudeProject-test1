# ADR-0007: Auditlogboek voor beveiligingsrelevante gebeurtenissen

- **Status**: Aanvaard
- **Datum**: 16/12/2026 (beslist door Jurgen)
- **Beslist door**: Jurgen
- **Beslissing**: optie A, 12 maanden bewaren, geen IP-adres (zie "Beslissing")
- **Issue**: #110 (bevinding M4 uit `docs/quality/security-assessment-2026-12.md`); hangt samen met #106 / ADR-0005
  (aanmeldpogingen), #88 (privacy en bewaartermijnen) en de open vraag V15 (bewaartermijn taakgegevens)
- **Nummer**: 0007. Pull request #163 voegt `0006-supabase-ca-meeleveren.md` toe en is nog niet gemerged; dit
  voorstel neemt daarom 0007 om een botsing te vermijden (gecontroleerd op 16/12/2026: #163 is nog open en `0006` staat niet op `main`).
  Wordt #163 niet gemerged, dan mag dit document hernummerd worden naar 0006 (enkel de titel en de verwijzingen in dit document).

## Samenvatting voor Jurgen

**Het probleem in gewone taal.** Als er iets misgaat, kan de app nu niet zeggen wie het gedaan heeft. Wie alle
klanten exporteert, een collega uitschakelt of een klantgegeven aanpast, laat geen spoor na. Ook mislukte en
geblokkeerde aanmeldingen staan nergens met wie en wanneer. Wat er wel is, is beperkt:

- de kolommen `created_by`, `updated_by`, `invoiced_by`, `cancelled_by`, `completed_by` en `corrected_by` op taken:
  enkel de **laatste** wijziging, niet de geschiedenis;
- gewone serverlogs (Vercel) met id's, bedoeld voor technische fouten, kort bewaard en niet doorzoekbaar als bewijs;
- de tijdelijke teller `auth_attempts` (24 uur, bedoeld om te blokkeren, niet als logboek);
- `customers` heeft geen `updated_by`, `profiles` geen `deactivated_by`.

Dat maakt het moeilijk om bij een incident te achterhalen wat er gebeurd is, en om aan een klant te laten zien dat
we dat kunnen (GDPR art. 5.2 en 32; ASVS 4.0.3 hoofdstuk 7, waar de audit 7.1.3 en 7.1.4 als niet voldaan scoorde).

**Wat dit document doet.** Het legt vier manieren naast elkaar om een auditlogboek te maken, met voor- en nadelen,
en legt vast welke gebeurtenissen en velden erin komen, hoe lang ze bewaard worden, wie ze kan zien, hoe we
afdwingen dat elke nieuwe Server Action logt, en hoe we het testen. **Er is niets gebouwd.** Jurgen heeft op 16/12/2026
beslist (zie "Beslissing"); de bouw volgt de stappen onder "Implementatie".

**De opties in één zin.**

- **A. Eigen tabel `audit_events` in onze Postgres, geschreven vanuit de Server Actions** (aanvaard).
- **B. Databasetriggers op de domeintabellen** die elke wijziging automatisch noteren.
- **C. Enkel gestructureerde serverlogs naar Vercel.**
- **D. Een externe logdienst** (nieuwe leverancier).

| Optie                      | Dekt aanmelden, exports en weigeringen | Dekt wie-wat-wanneer van wijzigingen | Bewaartermijn onder eigen controle | Nieuwe leverancier of dependency | Doorzoekbaar en onwijzigbaar | Extra kost per klant        |
| -------------------------- | -------------------------------------- | ------------------------------------ | ---------------------------------- | -------------------------------- | ---------------------------- | --------------------------- |
| A. Eigen tabel via Drizzle | Ja                                     | Ja (met expliciete gebeurtenissen)   | Ja                                 | Nee                              | Ja (trigger tegen wijzigen)  | Geen (enkele rijen per dag) |
| B. Triggers op domeintabel | Nee                                    | Ja, ook buiten de app om             | Ja                                 | Nee                              | Ja                           | Geen                        |
| C. Enkel Vercel-serverlogs | Ja                                     | Ja, als de regel geschreven wordt    | Nee (bepaalt het Vercel-plan)      | Nee                              | Nee                          | Geen                        |
| D. Externe logdienst       | Ja                                     | Ja                                   | Afhankelijk van de leverancier     | Ja (en doorgifte controleren)    | Ja, afhankelijk              | Abonnement, te onderzoeken  |

**Beslissing.** Optie **A**, met een beperkte, vaste lijst gebeurtenissen (zie "Gebeurtenissen"), zonder
wachtwoorden, tokens, e-mailadressen of IP-adressen, 12 maanden bewaard, en
een trigger die wijzigen en wissen door de app onmogelijk maakt. Een guardtest zorgt dat elke nieuwe Server Action
ofwel logt ofwel met een motivatie op een uitzonderingenlijst staat. De serverlogs (optie C) blijven bestaan voor
technische fouten, zoals nu. Optie B is een mogelijke latere aanvulling, optie D niet nodig voor 0 tot 20
werknemers.

**Wat nog openstaat.** Alleen de privacydocumentatie per klant (#88): zie "Open punten". Het leesscherm is een aparte, latere stap.

## Context

### 1. Welke Server Actions en routes bestaan er (vastgesteld in de code op `main`)

| Bestand                                                   | Actie of route                                                                                                         | Rol               | Wat verandert er                                                        |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------- |
| `src/app/login/actions.ts`                                | `login`                                                                                                                | niemand (anoniem) | Sessie; schrijft naar `auth_attempts` (ADR-0005)                        |
| `src/app/forgot-password/actions.ts`                      | `requestPasswordReset`                                                                                                 | anoniem           | Mail via Supabase Auth, na het antwoord (`after()`); `auth_attempts`    |
| `src/app/auth/confirm/actions.ts`                         | `confirmLink`                                                                                                          | link met token    | Verifieert de uitnodigings- of herstellink; maakt een tijdelijke sessie |
| `src/app/set-password/actions.ts`                         | `setPassword`, `cancelPasswordReset`                                                                                   | tijdelijke sessie | Wachtwoord in Supabase Auth; wist aanmeldpogingen; `recovery_sessions`  |
| `src/app/auth/actions.ts`                                 | `signOut`                                                                                                              | aangemeld         | Sessie                                                                  |
| `src/app/(backoffice)/technicians/actions.ts`             | `inviteTechnician`, `resendInvite`, `revokeInvitation`, `deactivateTechnician`, `reactivateTechnician`, `unblockLogin` | backoffice        | `profiles` en Auth-gebruikers; `auth_attempts` (enkel `unblockLogin`)   |
| `src/app/(backoffice)/tasks/actions.ts`                   | `createTask`, `updateTask`, `resetTask`, `correctHours`                                                                | backoffice        | `tasks`, `task_completions`, eventueel een nieuwe klant                 |
| `src/app/(backoffice)/tasks/cancel-actions.ts`            | `cancelTask`                                                                                                           | backoffice        | `tasks`                                                                 |
| `src/app/(backoffice)/tasks/invoice-actions.ts`           | `markInvoiced` (meerdere taken), `unmarkInvoiced`                                                                      | backoffice        | `tasks`                                                                 |
| `src/app/(backoffice)/customers/actions.ts`               | `searchCustomers` (enkel lezen), `createCustomer`, `updateCustomer`                                                    | backoffice        | `customers`                                                             |
| `src/app/(backoffice)/tasks/calendar/settings/actions.ts` | `saveDepot`, `saveTechnicianStartTimes`                                                                                | backoffice        | `depot`, `profiles.default_start_time`                                  |
| `src/app/(technician)/my-tasks/actions.ts`                | `pickUpTask`, `completeTask`                                                                                           | technieker        | `tasks`, `task_completions`                                             |
| `src/app/(backoffice)/tasks/export/download/route.ts`     | `GET` (CSV-export)                                                                                                     | backoffice        | Niets; leest alle taken en klantgegevens van een periode                |

Er zijn dus 12 bestanden met Server Actions en 1 route handler die gegevens uitvoert (de andere routes onder
`src/app/auth/*` sturen enkel door). De bestaande guardtests (`src/app/route-authorization.test.ts`,
`src/app/authorization-matrix.test.ts`, `src/lib/auth/attempt-limiter-guard.test.ts`) tonen het patroon dat we hier
volgen: een test die de broncode doorzoekt en faalt als een nieuwe actie de regel vergeet.

### 2. Wat er nu al vastgelegd wordt

| Wat                                   | Waar                                                                                                             | Wat het wel en niet kan                                                                                                                                          |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fouten in Server Actions              | `console.error(...)` met `describeError` (Vercel-log)                                                            | Technische fouten, geen gebeurtenissen; bevat meestal geen id's van het object; kort bewaard (de duur hangt af van het Vercel-plan en is niet nagegaan, zie #88) |
| Het opheffen van een blokkering       | `console.info("Sign-in block lifted:", {event, by, profile})` in `unblockLogin`                                  | Enige gebeurtenis met een gestructureerde regel (wie en welk account), maar enkel in de serverlog                                                                |
| Blokkeringen en limieten              | `logEvent(...)` in `attempt-limiter.ts`                                                                          | Zonder e-mailadres en zonder IP (ADR-0005), enkel de soort                                                                                                       |
| Tijdelijke teller van pogingen        | tabel `auth_attempts` (e-mail, IP, tijdstip), 24 uur                                                             | Geen logboek: alleen mislukte pogingen, wordt gewist bij een gelukte aanmelding of een nieuw wachtwoord, en door `unblockLogin`                                  |
| Herstelsessies                        | tabel `recovery_sessions`                                                                                        | Technische status van een herstelstroom, geen logboek                                                                                                            |
| Wie een taak maakte of wijzigde       | `tasks.created_by`, `updated_by`, `cancelled_by`, `invoiced_by`, `completed_by`; `task_completions.corrected_by` | Enkel de laatste wijziging; een tweede correctie overschrijft de eerste (beslist 26/11/2026)                                                                     |
| Wanneer een rij wijzigde              | trigger `tasks_set_updated_at` (ADR-0003, migratie 0005)                                                         | Alleen op `tasks`, geen "wie" en geen "wat"                                                                                                                      |
| Klanten                               | `customers.created_by`                                                                                           | Geen `updated_by`: `updateCustomer` overschrijft zonder spoor                                                                                                    |
| Uitschakelen                          | `profiles.deactivated_at`                                                                                        | Geen `deactivated_by`                                                                                                                                            |
| Auth-gebeurtenissen van Supabase zelf | Supabase-dashboard                                                                                               | Niet nagegaan wat Supabase op ons plan bewaart en hoe lang (het auditrapport zegt hetzelfde); we kunnen er niet op steunen voor wat onze app doet                |

Ontbrekend: aanmelden gelukt, geblokkeerd of mislukt met een tijdstip dat achteraf te raadplegen is, uitnodigen,
intrekken, opnieuw versturen, uitschakelen, heractiveren, klantwijzigingen, exports en geweigerde toegang.

### 3. Wat ASVS 4.0.3 niveau 2, hoofdstuk 7 vraagt

Naar mijn lezing van ASVS 4.0.3 (de nummers zijn niet opnieuw tegen de brontekst gecontroleerd; het auditrapport
gebruikt dezelfde nummering). Hoofdstuk 7 gaat over fouten en logging:

- **7.1.3** beveiligingsgebeurtenissen loggen (aanmelden gelukt en mislukt, weigeringen van toegang);
- **7.1.4** voldoende context per logregel om een onderzoek te doen (wie, wat, wanneer; "waar vandaan" dekken we bewust niet
  af met een IP-adres, zie "Velden en privacy");
- **7.2.1 en 7.2.2** alle authenticatiebeslissingen worden gelogd, zonder wachtwoorden of sessie-identifiers; alle
  mislukte toegangscontroles worden gelogd;
- **7.3.1** tekens in logregels worden gecodeerd tegen log-injectie (bij JSON in een jsonb-kolom en vaste kolommen is
  dat gedekt; vrije tekst van gebruikers komt niet in het logboek);
- **7.3.3** beveiligingslogs zijn beschermd tegen ongeoorloofde toegang en wijziging (RLS, geen policies, een trigger
  tegen wijzigen en wissen);
- **7.3.4** tijdbronnen zijn gesynchroniseerd (we gebruiken de klok van de database, `now()`, zoals
  `task_completions.corrected_at` al doet);
- **7.1.1 en 7.1.2** geen wachtwoorden, tokens of onnodig gevoelige gegevens in logs.

De vereisten zeggen niets over de plaats of de duur van bewaring. Dat bepalen GDPR en onze afweging hieronder.

### 4. Wat is redelijk voor een KMO van 0 tot 20 werknemers, en wat zegt de GDPR

- **Volume**: enkele tientallen tot enkele honderden gebeurtenissen per dag, per klant. Een tabel van enkele honderdduizenden
  rijen na jaren (rijen van ongeveer 200 byte) is verwaarloosbaar voor Postgres en blijft ruim binnen de opslag van
  een Supabase-project.
- **Wie leest het**: bijna nooit iemand, en dan bij een incident of een vraag van een klant, een medewerker of een
  controleur. Het moet dus betrouwbaar zijn, niet fraai.
- **GDPR**:
  - Een auditlogboek bevat persoonsgegevens van medewerkers van de klant: wie (id van het profiel) deed wat en
    wanneer. De klant is verwerkingsverantwoordelijke, Elmija verwerker (zoals bij ADR-0005).
  - Grondslag: gerechtvaardigd belang van de klant (beveiliging, verantwoording; art. 6.1.f, art. 5.2 en 32). Dat is
    mijn lezing en geen juridisch advies; de klant of een jurist moet het bevestigen.
  - Dataminimalisatie (art. 5.1.c): enkel wat nodig is om een incident te onderzoeken. Daarom geen e-mailadressen,
    geen namen, geen vrije tekst, geen oude en nieuwe waarden van velden en geen IP-adres.
  - Opslagbeperking (art. 5.1.e): een vaste, korte termijn en automatische verwijdering.
  - Informatieplicht: werknemers moeten weten dat hun acties in de app worden vastgelegd en waarom. Dat hoort in de
    privacydocumentatie per klant (#88). De klant beslist hoe hij werknemers informeert.
  - Inzage (art. 15) is mogelijk: zoeken op het profiel-id geeft alles wat over iemand is vastgelegd. Wissen (art. 17):
    het logboek bevat geen namen of e-mailadressen, enkel een willekeurig id; zodra het profiel geanonimiseerd is
    (opvolgpunt L7) is het id niet meer aan een persoon te koppelen, en de rijen verdwijnen vanzelf na de bewaartermijn.
  - Locatie: de eigen Supabase-database van de klant, EU-regio Frankfurt (ADR-0002). Back-ups bevatten het logboek
    tot ze roteren.

## Eisen aan elke oplossing

1. Alle gebeurtenissen uit de lijst hieronder zijn vast te leggen, ook de mislukte, geweigerde en geblokkeerde.
2. Geen wachtwoorden, tokens, e-mailadressen of vrije tekst in het logboek.
3. De app (en dus een aanvaller met een bug in de app) kan geen rij wijzigen of wissen; enkel de geplande opschoning kan wissen.
4. Een gebeurtenis en de wijziging waar ze over gaat horen bij elkaar: geen gewijzigd gegeven zonder logregel.
5. Geen nieuwe dependency, geen nieuwe geheime sleutel of omgevingsvariabele per klant, geen nieuwe leverancier zonder
   goedkeuring (CLAUDE.md, ADR-0005).
6. Weinig extra last voor de aanvrager: enkele milliseconden per actie, geen extra wachttijd bij aanmelden.
7. Reviewbaar en testbaar in de repository en in de CI-pipeline; een vergeten logregel in een nieuwe actie valt op.
8. Per klant beheersbaar zonder dagelijks beheer (ADR-0002: elke klant heeft een eigen Supabase-project).

## Gebeurtenissen

Elke gebeurtenis krijgt een vaste naam (een TypeScript-unie, één bron van waarheid). De kolom "Resultaat" geeft de
waarden `success` (gelukt), `refused` (geweigerd door een regel, bv. toegang, blokkering, versieconflict) of `failed`
(technische fout; alleen waar de gebruiker iets te zien krijgt).

| Gebeurtenis (`action`)                             | Waar                                                                        | Actor                   | Object (`object_type`, `object_id`) | Resultaat                   | Details (vaste sleutels, geen persoonsgegevens)                        |
| -------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------- | ----------------------------------- | --------------------------- | ---------------------------------------------------------------------- |
| `login_succeeded`                                  | `login`                                                                     | het profiel             | profiel                             | success                     | `role`                                                                 |
| `login_failed`                                     | `login`                                                                     | onbekend (leeg)         | leeg                                | refused                     | `reason`: `invalid_credentials`                                        |
| `login_refused_inactive`                           | `login` (juist wachtwoord, account uitgeschakeld)                           | het profiel             | profiel                             | refused                     | leeg                                                                   |
| `login_blocked`                                    | limiter (drempel bereikt, **eenmaal** per blokkering)                       | onbekend                | leeg                                | refused                     | `rule`: `account_ip`, `account` of `ip`                                |
| `login_unblocked`                                  | `unblockLogin`                                                              | backoffice-gebruiker    | profiel dat gedeblokkeerd werd      | success                     | leeg                                                                   |
| `session_expired`                                  | `/auth/session-expired` (sessie ouder dan 7 dagen, ADR-0008)                | het profiel             | profiel                             | refused                     | leeg                                                                   |
| `auth_ban_repaired`                                | automatisch herstel van een Auth-slot (`repairAuthBan`, in `after()`)       | geen (leeg)             | profiel van de technieker           | success                     | `direction`: `blocked` of `unblocked`                                  |
| `password_reset_requested`                         | `requestPasswordReset` (in `after()`)                                       | onbekend                | profiel, als het bestaat            | success of refused (limiet) | `rule` bij `refused`                                                   |
| `link_verified`                                    | `confirmLink`                                                               | het profiel             | profiel                             | success of refused          | `kind`: `invite` of `recovery`                                         |
| `password_set`                                     | `setPassword`                                                               | het profiel             | profiel                             | success                     | `mode`: `invite` of `reset`                                            |
| `technician_invited`                               | `inviteTechnician`                                                          | backoffice-gebruiker    | profiel van de technieker           | success                     | leeg                                                                   |
| `invitation_resent`                                | `resendInvite`                                                              | backoffice-gebruiker    | profiel                             | success                     | leeg                                                                   |
| `invitation_revoked`                               | `revokeInvitation`                                                          | backoffice-gebruiker    | profiel                             | success                     | leeg                                                                   |
| `technician_deactivated`, `technician_reactivated` | `deactivateTechnician`, `reactivateTechnician`                              | backoffice-gebruiker    | profiel                             | success                     | leeg                                                                   |
| `task_created`                                     | `createTask`                                                                | backoffice-gebruiker    | taak                                | success                     | `customer_created`: ja of nee                                          |
| `task_updated`                                     | `updateTask`                                                                | backoffice-gebruiker    | taak                                | success                     | `changed_fields`: namen van velden, **geen waarden**                   |
| `task_moved`                                       | `moveTask` (BT-K06)                                                         | backoffice-gebruiker    | taak                                | success                     | veldnamen, `source`, `from_status`, `to_status`                        |
| `task_cancelled`, `task_reset`                     | `cancelTask`, `resetTask`                                                   | backoffice-gebruiker    | taak                                | success                     | `from_status`, `to_status`                                             |
| `task_completed`                                   | `completeTask`                                                              | technieker              | taak                                | success                     | `worked_minutes`                                                       |
| `hours_corrected`                                  | `correctHours`                                                              | backoffice-gebruiker    | taak                                | success                     | `from_minutes`, `to_minutes` (de reden staat al in `task_completions`) |
| `task_invoiced`, `task_invoice_undone`             | `markInvoiced` (één rij per taak), `unmarkInvoiced`                         | backoffice-gebruiker    | taak                                | success                     | leeg                                                                   |
| `customer_created`, `customer_updated`             | `createCustomer`, `updateCustomer` (ook de klant die `createTask` aanmaakt) | backoffice-gebruiker    | klant                               | success                     | `changed_fields`: namen van velden, geen waarden                       |
| `technician_start_time_updated`                    | `saveTechnicianStartTimes`                                                  | backoffice-gebruiker    | profiel van de technieker           | success                     | `scope`: `default` of `day` (`day` vanaf BT-K07)                       |
| `depot_updated`                                    | `saveDepot`                                                                 | backoffice-gebruiker    | leeg                                | success                     | `changed_fields`: namen van velden, geen waarden                       |
| `tasks_exported`                                   | export-route                                                                | backoffice-gebruiker    | leeg                                | success of failed           | `from`, `to`, `scope`, `row_count`                                     |
| `access_denied`                                    | Server Actions en route handlers (`requireRole` weigert)                    | de aangemelde gebruiker | leeg                                | refused                     | `required_role`, `operation` (naam van de actie of route)              |

**Bewust niet gelogd** (elk met motivatie, op de uitzonderingenlijst van de guardtest):

- `searchCustomers` en het bekijken van pagina's: lezen in kleine hoeveelheid; loggen zou veel ruis maken en de
  zoektermen (persoonsgegevens) in het logboek brengen. De export is wel gelogd, want dat is het massale lezen.
- `signOut` en `cancelPasswordReset`: geen beveiligingsrelevante beslissing; geen gegevens veranderen.
- `GET /auth/finish-sign-out`: dezelfde vrijwillige afmelding als `signOut`, afgerond op de gsm van een technieker.
  Randgeval: **Uitloggen** met een sessie ouder dan 7 dagen geeft geen `session_expired`.
  Uitzondering goedgekeurd door Jurgen op 25/12/2026, #325.
- `pickUpTask`: de technieker neemt zijn eigen taak op; `tasks.picked_up_at` en `assignee_id` leggen het al vast en
  `resetTask` is wel gelogd. Makkelijk toe te voegen als je het wilt.
- Geblokkeerde pogingen na de eerste (`login_blocked` komt eenmaal per blokkering, anders vult een aanvaller het logboek
  en blijft de serverlog zoals nu elke poging noteren).
- Toegangsweigeringen op pagina's (niet op acties of routes): een pagina toont enkel een melding en wijzigt niets.
  Dat is een bewuste beperking ten opzichte van ASVS 7.2.2 en staat in "Gevolgen".

## Velden en privacy

Voorgestelde tabel `audit_events` (naam uit het auditrapport):

| Kolom         | Type en regel                                                                            | Opmerking                                                                                                                        |
| ------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `uuid`, primaire sleutel, `gen_random_uuid()`                                            |                                                                                                                                  |
| `occurred_at` | `timestamptz not null default now()`                                                     | Klok van de database (ASVS 7.3.4); de app levert geen tijdstip aan                                                               |
| `actor_id`    | `uuid null`, geen foreign key (zie "Aanvulling bij de bouw")                             | Leeg als de actor onbekend is (mislukte aanmelding). Een ingetrokken uitnodiging verwijdert het profiel; daarom geen foreign key |
| `action`      | `text not null` met `check` op lengte; de toegelaten waarden staan in de TypeScript-unie | Geen pg-enum: een nieuwe gebeurtenis zou dan een migratie van het type vragen                                                    |
| `outcome`     | `text not null` met `check (outcome in ('success','refused','failed'))`                  |                                                                                                                                  |
| `object_type` | `text null` met `check` op lengte                                                        | `task`, `customer` of `profile`                                                                                                  |
| `object_id`   | `uuid null`                                                                              | Geen foreign key: het logboek moet blijven bestaan, ook zonder het object                                                        |
| `details`     | `jsonb null`, `check (pg_column_size(details) <= 2000)`                                  | Per gebeurtenis een vast Zod-schema met `.strict()`; onbekende sleutels worden geweigerd                                         |

- **Niet bewaard**: IP-adressen, wachtwoorden, tokens, `token_hash`, sessie-id's, e-mailadressen, namen, telefoonnummers, adressen,
  notities, redenen in vrije tekst, de oude en nieuwe waarde van velden, user agents, volledige headers.
- **Waarom geen e-mailadres bij een mislukte aanmelding.** Dat adres is vaak een tikfout of het adres van iemand anders
  en is dan een persoonsgegeven van een derde. De tijdelijke teller `auth_attempts` heeft het adres nodig om te blokkeren
  en wist het na 24 uur (ADR-0005); het logboek heeft het niet nodig om een aanval te herkennen (tijdstip en regel
  volstaan).
- **Waarom geen IP-adres, ook niet bij aanmelden (beslist door Jurgen).** Een IP-adres is een persoonsgegeven en voegt
  voor een KMO van 0 tot 20 werknemers weinig toe aan wat het logboek moet kunnen: wie deed wat en wanneer.
- **Hoe aanvallen dan toch herkend worden.**
  - De limiter (ADR-0005) blijft de bron van waarheid voor blokkeren. De tabel `auth_attempts` bewaart het IP-adres en het
    e-mailadres **24 uur** en wordt gewist bij een gelukte aanmelding, een nieuw wachtwoord of `unblockLogin`. Wie binnen
    die 24 uur een aanval onderzoekt, vindt daar de IP's, tellers en tijdstippen. Het auditlogboek bevat ze niet.
  - Het auditlogboek toont het patroon zonder IP: veel `login_failed`-rijen in korte tijd, een `login_blocked` met
    `rule` (`account_ip`, `account` of `ip`) en een eventuele `login_unblocked`. Daaruit is te zien dat en wanneer er
    een aanval was en welke regel sloeg.
  - Wat na 24 uur niet meer te achterhalen valt, is van welk adres of netwerk een aanval kwam, en of ze van binnen of
    buiten het bedrijf kwam. Dat is een bewuste afweging ten gunste van privacy. Is dat later nodig, dan is een IP-kolom
    toevoegen een nieuwe beslissing (nieuwe ADR en migratie).
- **Een wrapper, geen losse inserts.** Alle schrijfacties lopen via één functie `recordAuditEvent(db, event)` in
  `src/lib/audit/`. Die valideert met Zod en weigert sleutels die niet in het schema van de
  gebeurtenis staan. Een unit test controleert dat geen enkel schema sleutels met de namen `email`, `password`,
  `token`, `name`, `phone` of `note` toelaat.
- **Wie raakt de tabel aan.** Enkel server-code via Drizzle. RLS staat aan zonder policies (ADR-0002, regel 2) en de
  migratie doet `revoke all` voor `anon`, `authenticated` en `service_role`, zodat de Supabase-API niet tegen de tabel praat.

## Opties

### Optie A: eigen tabel `audit_events` in Postgres via Drizzle (aanvaard)

**Wat.** Een nieuwe tabel, een nieuwe migratie (een nieuwe tabel; geen gegevens verwijderd of hernoemd, dus geen extra
goedkeuring voor de migratie zelf), en `recordAuditEvent` op de plaatsen uit de lijst hierboven.

**Hoe schrijven.**

- Waar de wijziging in onze eigen database gebeurt (taken, klanten, `unblockLogin`, `setPassword` voor het deel in
  `profiles`): in **dezelfde transactie** als de wijziging. Mislukt de logregel, dan mislukt de wijziging. Zo is er nooit een
  wijziging zonder spoor. De bestaande `...InTransaction`-functies in `src/lib/tasks/` krijgen daarvoor een extra
  aanroep.
- Waar het effect bij Supabase Auth ligt (uitnodigen, mails, `ban`, intrekken): eerst de wijziging, dan de logregel. Mislukt
  die logregel, dan schrijven we een `console.error` met de gebeurtenisnaam en de id's en tonen we de gebruiker **geen**
  fout (de actie is gelukt). Het spoor bestaat dan nog in de serverlog.
- Aanmeldgebeurtenissen (`login_*`, `password_reset_requested`): een mislukte logregel mag het aanmelden **niet** blokkeren
  (beschikbaarheid); ze wordt in de serverlog genoteerd. De limiter zelf blijft de bron van waarheid voor blokkeren.
- `password_reset_requested`: de logregel gebeurt in `after()`, zoals het mailen nu, zodat er geen tijdsverschil
  tussen bestaande en onbestaande adressen ontstaat (ADR-0005, "lekt de applicatie gebruikersnamen").
- Bij `login_failed` zoeken we **geen** profiel op: dat zou een extra vraag geven voor bestaande adressen en dus een
  tijdsverschil. Daarom is het object leeg. Bij `login_blocked` kan het account via de limiter bekend zijn, maar ook
  daar blijft het object leeg: de regel volstaat.

**Integriteit.**

- Een `BEFORE UPDATE OR DELETE`-trigger (rij) en een `BEFORE TRUNCATE`-trigger (statement) gooien een fout, behalve
  voor `DELETE` van rijen die ouder zijn dan een ondergrens (90 dagen, zie "Bewaartermijn"). De trigger geldt ook voor de rol
  die de tabel bezit (en RLS omzeilt) en beschermt tegen de gewone update- en deletepaden in de code, en laat opschonen toe. De trigger staat in een
  handgeschreven migratie, zoals `0005` voor `updated_at` (ADR-0003), omdat drizzle-kit geen triggers genereert.
- **Beperking, eerlijk gezegd**: de app verbindt met de rol `postgres` (README: `DATABASE_URL`, ook via de pooler). Een
  `revoke update, delete` heeft op die rol geen effect, en wie het databasewachtwoord of het Supabase-dashboard heeft,
  kan de trigger uitschakelen of de tabel laten vallen. De trigger beschermt dus tegen **fouten in de gewone update- en deletepaden van de
  code**, niet tegen opzet: willekeurige SQL (door een bug met SQL-injectie) kan de trigger uitschakelen, want de app
  verbindt als eigenaar. Ook een beheerder of aanvaller met databasetoegang wordt niet tegengehouden. Daar helpt enkel een logdienst buiten de
  database (optie D) of een aparte databaserol voor de app met enkel `insert` en `select` op deze tabel. Die rol is
  een extra geheim per klant en daarom niet gekozen (beslist: de trigger volstaat).
- Een hashketen of ondertekening per rij is overkill voor deze schaal en wordt niet voorgesteld.

| Aspect               | Beoordeling                                                                                                                                                                                                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voordelen            | Dekt álle gebeurtenissen, ook aanmelden, exports en weigeringen. Atomisch met de wijziging. Doorzoekbaar met SQL. Eigen bewaartermijn en opschoning. Geen nieuwe dependency, leverancier of geheim. In de repository, reviewbaar, testbaar. Past bij het bestaande patroon (Drizzle, `auth_attempts`, handgeschreven triggermigratie). |
| Nadelen              | Elke actie moet de aanroep bevatten (daarom de guardtest). Wijzigingen buiten de app om (Supabase-dashboard, SQL) worden niet gezien. Beschermt niet tegen iemand met databasetoegang. Zonder scherm is het enkel via SQL te lezen (zie "Inzien").                                                                                     |
| Kost                 | Geen. Enkele tientallen tot honderden rijen per dag.                                                                                                                                                                                                                                                                                   |
| Onderhoud            | Een nieuwe actie voegt een gebeurtenis toe aan de unie, een Zod-schema en een aanroep; de guardtest dwingt dat af.                                                                                                                                                                                                                     |
| Effect op gebruikers | Geen merkbaar effect; één extra insert per actie in een bestaande transactie.                                                                                                                                                                                                                                                          |

### Optie B: Postgres-triggers op de domeintabellen

**Wat.** Een trigger op `tasks`, `task_completions`, `customers` en `profiles` die bij elke `INSERT`, `UPDATE` en
`DELETE` een rij naar een auditlogtabel schrijft, met oude en nieuwe waarden (bv. `to_jsonb(old)` en `to_jsonb(new)`).
De actor komt uit een sessievariabele die de app per transactie zet (`set_config('app.actor_id', …, true)`); dat
vraagt dat **elke** schrijfactie binnen een transactie loopt waarin die variabele staat.

| Aspect               | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Voordelen            | Kan niet vergeten worden in een nieuwe actie. Vangt ook wijzigingen buiten de app om (SQL-editor, scripts). Toont de volledige geschiedenis van een rij.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Nadelen              | Dekt **niet** wat geen tabelwijziging is: aanmelden, mislukte pogingen, geblokkeerd, exports, geweigerde toegang, wachtwoord vergeten. Dat is een groot deel van M4. Bewaart oude en nieuwe waarden, dus namen, telefoonnummers en adressen van klanten in het logboek: dat is niet minimaal en botst met wissen en anonimiseren (L7) en met een korte bewaartermijn. De actor ontbreekt als een schrijfactie de sessievariabele vergeet (stil, geen foutmelding). Een Supabase-Auth-actie (ban, mail) is geen tabelwijziging. Triggers zijn lastiger te lezen en te testen dan code, en een handmatige trigger per tabel moet bij elke schemawijziging mee. |
| Kost                 | Geen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Onderhoud            | Middel: elke nieuwe tabel moet een trigger krijgen (te borgen met een databasetest zoals de RLS-test).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Effect op gebruikers | Lichte vertraging bij elke schrijfactie; verwaarloosbaar op deze schaal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

**Conclusie.** Op zichzelf onvoldoende; als aanvulling op A te overwegen als een klant volledige veldgeschiedenis van
taken wil (zonder klantgegevens). Nu niet voorgesteld.

### Optie C: enkel gestructureerde serverlogs naar Vercel

**Wat.** Per gebeurtenis een `console.info(JSON.stringify({event, actor, object, …}))`, zoals `unblockLogin` nu al
doet. Geen tabel, geen migratie.

| Aspect               | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voordelen            | Goedkoopst en eenvoudigst. Geen migratie, geen privacy-opslag in onze database, geen extra databasevraag. Blijft nodig voor technische fouten.                                                                                                                                                                                                                                                                                                                                                                                                |
| Nadelen              | De bewaartermijn bepaalt het Vercel-plan, niet wij (niet nagegaan welke termijn op ons plan geldt; zie #88). Niet atomisch met de wijziging. Moeilijk te doorzoeken bij een incident. Geen bescherming tegen wijzigen of wissen (de toegang tot het Vercel-project bepaalt dat). Logs staan bij een Amerikaanse leverancier met een EU-regio voor de functies; of de logs zelf in de EU blijven is niet nagegaan (#88). Een export van de logs per klant is omslachtig. Moeilijk te bewijzen dat "elke actie logt" zonder dezelfde guardtest. |
| Kost                 | Geen binnen de huidige abonnementen; langere bewaring of een log drain vraagt waarschijnlijk een hoger plan (niet nagegaan).                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Onderhoud            | Laag.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Effect op gebruikers | Geen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

**Conclusie.** Voldoet niet aan "achteraf te raadplegen, onder eigen controle, aantoonbaar" voor M4. Wel nuttig naast A voor
technische fouten.

### Optie D: externe logdienst

**Wat.** De app (of een log drain van Vercel) stuurt de gebeurtenissen naar een dienst voor logbeheer (bv. een
SaaS-logplatform), met eigen bewaartermijn en onwijzigbare opslag.

| Aspect               | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voordelen            | Beschermt ook tegen iemand met toegang tot de database. Zoeken, filteren en waarschuwingen zijn ingebouwd. Onwijzigbaarheid is een kenmerk van de dienst.                                                                                                                                                                                                                                   |
| Nadelen              | Nieuwe leverancier: verwerkersovereenkomst, doorgifte buiten de EU controleren (zoals #88 bij Vercel), een abonnement per klant of per project, nieuwe geheime sleutels per klant, een afhankelijkheid die uitvalt of van prijs verandert, en een nieuwe dependency of aanpassing in de CI. Vraagt goedkeuring (CLAUDE.md) en waarschijnlijk een eigen ADR. Zwaar voor 0 tot 20 werknemers. |
| Kost                 | Abonnement (niet onderzocht), mogelijk per klant.                                                                                                                                                                                                                                                                                                                                           |
| Onderhoud            | Middel: een extra systeem per klant om op te zetten en te bewaken.                                                                                                                                                                                                                                                                                                                          |
| Effect op gebruikers | Geen.                                                                                                                                                                                                                                                                                                                                                                                       |

**Conclusie.** Niet nu. Te heroverwegen als een klant dat expliciet eist (bv. een sector met onwijzigbaar archief).

### Combinaties

- **A + C (aanvaard)**: het logboek voor gebeurtenissen, de serverlog voor technische fouten (zoals nu).
- **A + B**: later, als een klant veldgeschiedenis van taken wil. Aparte ADR.
- **A + D**: later, als een klant onwijzigbaarheid buiten de database eist. Aparte ADR en goedkeuring.

## Aanbeveling

Optie **A** (aanvaard), gevolgd door het bijwerken van de bestaande `console.info` in `unblockLogin` naar een echte gebeurtenis.
Motivatie:

1. Het is de enige optie die **alle** gebeurtenissen van M4 dekt (aanmelden, exports, weigeringen, beheer) en
   tegelijk de wijzigingen atomisch vastlegt.
2. Het volgt de bestaande stack en patronen: Drizzle, een nieuwe tabel met RLS, een handgeschreven triggermigratie zoals
   ADR-0003, een guardtest zoals bij autorisatie en limiter. Geen nieuwe dependency, geen nieuwe leverancier, geen
   nieuw geheim, geen extra kost per klant.
3. De privacy blijft klein: id's in plaats van namen en e-mailadressen, geen oude en nieuwe waarden, geen IP-adres,
   een vaste termijn en automatische opschoning.
4. De bekende zwakte (iemand met databasetoegang kan het wijzigen) is voor 0 tot 20 werknemers aanvaardbaar en wordt in dit
   document benoemd, niet verborgen. De uitweg (D, of een aparte databaserol) blijft open.

## Bewaartermijn

- **Beslist: 12 maanden** voor alle gebeurtenissen. Genoeg om een incident van een jaar geleden te onderzoeken, een
  jaarlijkse audit te doorstaan en een vraag van een medewerker te beantwoorden; kort genoeg om niet "voor altijd" te
  zijn. Alternatieven: 6 maanden (minimaal, wat de meeste KMO's nodig hebben) of 24 maanden (voor wie jaarlijks
  controleert en dossiers lang open laat). Er is geen wettelijke minimumtermijn voor een beveiligingslogboek die ik kan
  aanwijzen; de klant moet het bevestigen.
- **Link met V15 en #88.** V15 gaat over de bewaartermijn van taakgegevens (boekhouding, uren). Het logboek is geen
  boekhouding: het bevat geen uren of klantgegevens, enkel id's en tijdstippen. De termijn mag dus korter zijn dan die van
  V15 en hoeft niet erop te wachten. Wél moet de gekozen termijn in de privacydocumentatie van elke klant (#88) staan,
  samen met de gegevens en het doel (profiel-id's, tijdstippen, resultaten; geen IP-adressen).
- **Opschoning zonder cron** (zoals ADR-0005): bij het schrijven van een gebeurtenis wordt, hoogstens eenmaal per uur per
  serverproces, `delete from audit_events where occurred_at < now() - interval '12 months'` uitgevoerd (index op
  `occurred_at`, enkele rijen per keer). In een rustige periode blijven rijen dus langer staan; op deze schaal is dat
  aanvaardbaar en het moet in de privacydocumentatie staan. Een geplande taak (`pg_cron` in Supabase) kan later als een klant
  dat eist.
- **Ondergrens in de database**: de trigger laat `DELETE` enkel toe voor rijen ouder dan 90 dagen, onafhankelijk van wat de
  applicatie als termijn kent. Een fout in de app kan dus niet het hele recente logboek wissen. De termijn zelf staat
  als constante in de code (één plaats, getest).

## Inzien

- **Beslist, eerste versie**: enkel via de database, voor Elmija als verwerker (Supabase-dashboard, SQL-editor, leestoegang
  met de bestaande rol). Voor de klant zelf is er dus nog niets te zien. SQL in een dashboard is geen werkbare dagelijkse
  manier om dit te lezen. Daarom komt er in de README een korte sectie "Het auditlogboek raadplegen" met vaste queries
  (laatste aanmeldingen, acties van een profiel, geschiedenis van een taak, exports van de laatste maand), en
  een databasetest die elke query tegen het schema uitvoert zodat ze niet verouderen.
- **Later (beslist als aparte stap, niet in dezelfde PR)**: een leesscherm voor backoffice ("Activiteit"), met filter op
  gebruiker, soort en periode. Dat is een nieuw scherm en volgt dus de volgorde uit CLAUDE.md: eerst analyse en ontwerp
  (designer), dan goedkeuring door jou, dan bouwen. Er moet ook beslist worden of een backoffice-gebruiker de
  aanmeldgebeurtenissen van collega's mag zien (werknemersprivacy, te bespreken met de klant).
- **Autorisatie**: leestoegang tot de tabel via de applicatie is er niet; een scherm zou `requireRole("backoffice")` eisen
  en geen aanmeldgegevens van de eigen account verbergen. Geen enkele rol kan via de Supabase-API aan de tabel (RLS aan, geen policies, `revoke`).

## Hoe het gegarandeerd wordt dat elke nieuwe Server Action logt

Een guardtest `src/lib/audit/audit-guard.test.ts`, naar het model van `attempt-limiter-guard.test.ts` en de scan op
`"use server"` van `authorization-matrix.test.ts` (L1, PR #148):

1. Hij zoekt alle bestanden onder `src/` met `"use server"` (ook ingesprongen of inline) en alle `route.ts`-bestanden
   met een `GET`, `POST`, `PUT`, `PATCH` of `DELETE`.
2. Voor elke geëxporteerde functie in zulke bestanden eist hij een aanroep van `recordAuditEvent(` in de body, of de naam
   `(bestand, functie)` in een `EXCEPTIONS`-lijst met een verplichte `motivation` (de lijst hierboven: `searchCustomers`,
   `signOut`, `cancelPasswordReset`, `pickUpTask`, en `GET /auth/finish-sign-out`, #325).
3. Hij eist dat elke gebeurtenisnaam in de unie ten minste één keer in de code gebruikt wordt (geen dode namen) en dat elke
   gebeurtenis in de matrix van dit ADR en in de README voorkomt.
4. Hij faalt als een uitzondering niet meer bestaat (geen verouderde lijst) en als een nieuwe uitzondering geen motivatie heeft.
5. Hij is bewezen met tijdelijke bestanden: een nieuwe actie zonder aanroep laat de test falen, met een aanroep slaagt hij.

Een uitzondering toevoegen vraagt goedkeuring van Jurgen (zoals in ADR-0005). Beperking: de test leest tekst; hij bewijst dat
een aanroep **bestaat**, niet dat ze de juiste gebeurtenis schrijft of op het juiste moment. Dat bewijzen de actietests
hieronder.

## Testen

- **Unit (Vitest)**:
  - `recordAuditEvent`: schema per gebeurtenis (`.strict()`, onbekende sleutels geweigerd, verboden sleutels
    `email|password|token|name|phone|note|ip` nergens toegelaten), grootte van `details`.
  - Per Server Action: bij succes wordt precies de verwachte gebeurtenis geschreven (juiste actor, object, resultaat),
    bij een weigering `refused` waar voorzien, en bij een fout geen gebeurtenis. Bestaande actietests worden daarvoor uitgebreid.
  - De opschoningsregel en de constante voor de bewaartermijn.
  - De guardtest zelf (zie boven).
- **Database (`pnpm test:db`, `*.db.test.ts`)**:
  - De bestaande RLS-test (`rls.db.test.ts`) bewijst al dat `audit_events` RLS aan heeft; een extra test bewijst dat `anon`,
    `authenticated` en `service_role` geen rechten hebben.
  - `UPDATE`, `DELETE` van een jonge rij en `TRUNCATE` worden geweigerd, ook door de eigenaarrol; `DELETE` van een rij
    ouder dan de ondergrens slaagt.
  - Atomiciteit: als de logregel faalt (bv. door een bewust ongeldige waarde in een testtransactie), is de domeinwijziging
    teruggedraaid.
  - Elke query uit de README-sectie werkt tegen het schema.
- **End-to-end (Playwright)**: één stroom in de bestaande opzet (`e2e/support`, database via de hulpen van
  `authorization-support.ts`): een backoffice-gebruiker maakt een taak, schakelt een technieker uit en exporteert; daarna
  bevat `audit_events` de verwachte rijen, en een mislukte aanmelding geeft een `login_failed` zonder e-mailadres en zonder IP-adres.
- **CI**: draait binnen de bestaande jobs (lint met Prettier op het document, typecheck, unit, `test:db`, e2e). Er is geen wijziging van
  de CI-configuratie nodig. Semgrep blijft zoals het is.
- **Privacytest**: een test die een hele e2e-stroom doorloopt en daarna controleert dat in de rijen van `audit_events` (alle
  kolommen en `details`) geen `@`-teken, geen IP-adres (IPv4- of IPv6-patroon) en geen bekende testwachtwoord- of tokenwaarde
  voorkomt. Een databasetest controleert bovendien dat de tabel geen kolom `ip` heeft.

## Prestaties

- Eén `insert` van een kleine rij per actie, in een bestaande transactie of in `after()`: orde van enkele milliseconden;
  app en database staan allebei in Frankfurt (ADR-0002, ADR-0004).
- Drie indexen: `(occurred_at)` voor opschoning en overzichten, `(actor_id, occurred_at)` voor "wat deed deze gebruiker",
  `(object_type, object_id, occurred_at)` voor "wat gebeurde er met deze taak". Meer niet; elke index vertraagt het schrijven.
- Bulk: `markInvoiced` schrijft tot 50 rijen (één per taak, `PAGE_SIZE`) in één meervoudige `insert`.
- Een aanval met veel adressen kan veel `login_failed`-rijen veroorzaken. De limiter begrenst dat per IP (30 per 15 minuten) en
  het logboek schrijft `login_blocked` maar eenmaal per blokkering. Bij een aanval met duizenden IP's groeit de tabel (zonder dat die IP's erin staan);
  dat valt op de opschoning en de bewaartermijn op en is aanvaardbaar. Te bewaken, zie "Open punten".

## Beslissing

Jurgen heeft op 16/12/2026 beslist (commentaar op PR #167):

1. **Optie A**: een eigen tabel `audit_events` in Postgres via Drizzle, enkel aanvullen (geen wijzigen of wissen door de app),
   geschreven vanuit elke actie. De serverlogs blijven voor technische fouten.
2. **Bewaartermijn: 12 maanden.**
3. **Geen IP-adres**, ook niet bij aanmeldgebeurtenissen. De tabel heeft geen kolom `ip`. De limiter (`auth_attempts`) houdt
   de IP's 24 uur bij voor het blokkeren; het auditlogboek bevat ze nooit (zie "Velden en privacy").
4. **Inzien: eerst via de database** met kant-en-klare queries in de README; een leesscherm volgt later via een aparte
   ontwerpstap.

De overige voorstellen uit dit document zijn als aanbevolen aanvaard:

- de lijst gebeurtenissen en de weglatingen (`pickUpTask`, `searchCustomers`, `signOut`, `cancelPasswordReset`);
- `access_denied` enkel voor acties en routes, niet voor pagina's;
- een trigger tegen wijzigen en wissen in plaats van een aparte databaserol (met de beperking uit optie A);
- de uitvalregel: bij wijzigingen in onze eigen database faalt de actie als de logregel faalt; bij aanmelden en
  Supabase-Auth-acties wordt enkel een fout in de serverlog genoteerd;
- de guardtest en de testaanpak.

Nog niet beslist: wie de privacydocumentatie per klant (#88) schrijft (zie "Open punten").

## Aanvulling bij de bouw

Bij het bouwen (issue #110) bleek een aantal punten dat de tekst hierboven niet regelt. Ze zijn zo klein mogelijk ingevuld en
wachten op de goedkeuring van Jurgen in de pull request.

1. **Geen foreign key op `actor_id` en `object_id`** (afwijking van de tabel onder "Velden en privacy", waar `on delete restrict` stond).
   Een uitnodiging intrekken verwijdert het openstaande profiel, en de end-to-end-tests verwijderen hun eigen gebruikers. Met een
   foreign key zou het logboek die handelingen blokkeren. Zonder foreign key blijft het logboek bestaan na het verwijderen van
   de rij waarover het gaat, en dat is voor een logboek ook de bedoeling. De waarden zijn nog steeds enkel id's.
2. **`login_blocked` eenmaal per blokkade.** Een blokkade kan door iedereen onbeperk vaak uitgelokt worden. Er wordt enkel een
   rij geschreven als er sinds het begin van deze blokkade geen `login_blocked` met dezelfde regel (`account_ip`, `account`, `ip`)
   bestaat. Omdat het logboek geen e-mailadres of IP-adres bevat, tellen twee gelijktijdige blokkades met dezelfde regel als een.
3. **Geweigerde "wachtwoord vergeten"-aanvragen** (`password_reset_requested`, `refused`) worden eenmaal per uur per regel
   geschreven, om dezelfde reden.
4. **`access_denied` enkel voor `forbidden`**, dus voor een aangemelde gebruiker met de verkeerde rol. Niet aangemeld, uitgeschakeld,
   verlopen of Auth onbereikbaar komt van iedereen op het internet of van een storing en heeft geen actor. Het wordt ook geschreven
   voor `searchCustomers` en `pickUpTask`, die voor het succes zijn uitgezonderd.
5. **`link_verified` enkel voor een geldig token.** Een ongeldig of verlopen token kan iedereen insturen en wordt niet gelogd. Een geldig
   token van iemand die de link niet mag gebruiken (geen profiel, uitgeschakeld, verkeerd soort) krijgt `refused`.
6. **De export schrijft zijn gebeurtenis vóór het bestand wordt meegegeven.** Faalt het schrijven, dan is er geen bestand (HTTP 500):
   geen export zonder spoor. Een mislukte query schrijft `tasks_exported` met `failed` (best effort). Een lege export schrijft niets.
7. **Vier extra uitzonderingen in de guardtest**: de routes `src/app/auth/inactive`, `clear-session`, `reset-expired` en
   `invite-expired`. Ze beëindigen enkel een sessie en sturen door; iedereen kan ze aanroepen. De uitzonderingenlijst staat in
   `src/lib/audit/audit-guard.test.ts`, elk met een motivatie.
   Later kwam `GET /auth/finish-sign-out` erbij (BT-O06). Die route rondt enkel een vrijwillige afmelding af. Randgeval:
   tikt een technieker op **Uitloggen** terwijl zijn sessie ouder is dan 7 dagen, dan geldt dat als vrijwillig en komt er
   geen `session_expired`. Uitzondering goedgekeurd door Jurgen op 25/12/2026, #325.
8. **Opschoning**: een gewone `DELETE` door de app, hoogstens een keer per uur per serverproces, **na het antwoord** (`after()`) en op een
   eigen verbinding, nooit in de transactie van een actie: een trage of falende opschoning houdt die transactie niet open en
   draait haar niet terug. Buiten een request (een script) wordt niets ingepland; het volgende request doet het. De trigger staat een
   `DELETE` enkel toe voor rijen ouder dan 90 dagen; de app kiest zelf de 12 maanden. De trigger beschermt dus rijen jonger dan 90
   dagen, de app houdt de termijn van 12 maanden aan.
9. **Technieker uitschakelen, heractiveren en uitnodiging intrekken** schrijven hun gebeurtenis **in de transactie**, **vóór** de wijziging
   van de blokkade bij Supabase Auth. Faalt het schrijven, dan faalt de transactie en wordt Auth nooit aangeraakt; faalt de
   blokkade, dan draait de transactie en dus ook de gebeurtenis mee terug: geen wijziging zonder spoor. Enkel wat niet terug te draaien is blijft best effort: uitnodigen en opnieuw uitnodigen
   (de mail is dan al verstuurd; faalt enkel het schrijven, dan wordt dat in de serverlog gezet).
10. **Een falende logregel bij het openen van een link** (`link_verified`): de actie faalt, de sessie wordt beëindigd en de bezoeker
    ziet de technische melding. Maar Supabase heeft het eenmalige token dan al verbruikt (`verifyOtp`): de techniekers hebben een
    nieuwe uitnodiging nodig ("Uitnodiging opnieuw versturen"), bij "wachtwoord vergeten" een nieuwe link. Dat is bewust: een
    link zonder spoor in het logboek werkt niet.
11. **Ook `service_role` heeft geen enkel recht** op `audit_events` (de migratie neemt de rechten af van `anon`, `authenticated` en
    `service_role`). De applicatie gebruikt die rol niet voor deze tabel; Drizzle verbindt als eigenaar.
12. **Grenzen van `minutes`**: de uren in `task_completed` en `hours_corrected` volgen de constanten in `src/lib/tasks/limits.ts`
    (16 uur voor de technieker en voor de correctie); `from_minutes` heeft geen bovengrens, want dat kan oudere data zijn.
13. **`task_reset`** neemt `from_status` en `to_status` uit de uitkomst van de transactie.

## Aanvulling: herstel van een Auth-slot (17/12/2026)

- **Status van de aanvulling**: Aanvaard, beslist door Jurgen 17/12/2026
- **Issue**: #176 (uit pull request #174, issue #62)

**Context.** Bij een aanmeldpoging herstelt `repairAuthBan` (`src/lib/technicians/ban-repair.ts`, in `after()`) een afwijking tussen het slot in Supabase Auth en `profiles.is_active`. Dat kan een anonieme bezoeker uitlokken met enkel een e-mailadres. Het herstel zet of heft een slot op, maar schreef geen gebeurtenis; de guardtest ziet het niet omdat `login` al logt.

**Beslissing.** Een nieuwe gebeurtenis `auth_ban_repaired`:

- `outcome`: `success` (een herstel dat niet lukt wijzigt niets en schrijft niets);
- `object_type` en `object_id`: het profiel van de technieker; **geen actor** (leeg): een aanmeldpoging, mogelijk van een onbekende, zette het in gang;
- `details`: enkel `direction`: `blocked` (het slot is gezet, de technieker is uitgeschakeld) of `unblocked` (het slot is opgeheven, de technieker is actief); `.strict()`, dus geen IP-adres, e-mailadres of naam;
- geen limiet op het aantal rijen nodig: er komt enkel een rij als Auth en database echt verschilden en het herstel gelukt is; daarna zijn ze gelijk, dus een bezoeker kan er niet herhaald een uitlokken zonder dat iemand ze opnieuw uit elkaar zet.

**Hoe geschreven.** In dezelfde transactie als het herstel (de transactie die het profiel met `FOR UPDATE` vergrendelt), **vóór** de wijziging bij Auth, zoals punt 9 van "Aanvulling bij de bouw". Faalt het schrijven, dan wordt Auth niet aangeraakt; faalt Auth, dan draait de gebeurtenis mee terug. Eén rest blijft: Auth neemt de wijziging aan en daarna faalt de commit, dan is het slot gewijzigd zonder rij. Auth kan niet in onze transactie meedoen; bij de volgende aanmelding zijn ze gelijk en is het herstel dus niet opnieuw zichtbaar. Dat is een bewuste, kleine beperking. De bestaande serverlogregel blijft naast het logboek bestaan.

**Gevolgen.** Een uitschakeling of heractivering die niet goed in Auth terechtkwam, laat nu een spoor na. Bij een onderzoek: `action = 'auth_ban_repaired'` met het profiel-id (zie de README). De guardtest vraagt dat elke gebeurtenis in deze ADR en de README staat en door applicatiecode geschreven wordt; dat geldt ook hier.

## Aanvulling: afgedwongen afmelding na 7 dagen (18/12/2026)

- **Status van de aanvulling**: Aanvaard, beslist door Jurgen 18/12/2026
- **Issue**: #128 (ADR-0008, pull request #187)

**Context.** ADR-0008 laat een sessie die meer dan 7 dagen geleden begon, door de applicatie afmelden en bij Supabase intrekken. Dat is een beveiligingsbeslissing van het systeem (ASVS 7.1.3), geen vrijwillige afmelding zoals `signOut`, dat bewust niet gelogd wordt. Het eerste voorstel liet de route daarom als tijdelijke uitzondering op de guardtest staan, tot Jurgen besliste.

**Beslissing.** Een nieuwe gebeurtenis `session_expired`:

- `outcome`: `refused` (een regel, de maximale sessieduur, zei nee);
- **actor en `object_id`**: het profiel van wie de sessie was (`object_type` is `profile`); de gebruiker is bekend, want de sessie is geldig bij Supabase en het profiel actief;
- `details`: leeg (`.strict()`): geen IP-adres, e-mailadres, naam, sessie-id of leeftijd van de sessie;
- geen limiet op het aantal rijen nodig: de route handelt enkel een echt verlopen sessie af en trekt die in, dus een bezoeker kan hem niet herhaald uitlokken (een verzonnen link doet niets); per sessie komt hoogstens één rij.

**Hoe geschreven.** In `/auth/session-expired`, **vóór** het intrekken bij Supabase, met `tryRecordAuditEvent` (zoals de aanmeldgebeurtenissen: de wijziging ligt bij Supabase Auth, niet in onze transactie). **Faalt het schrijven, dan wordt de sessie toch ingetrokken**: veiligheid gaat voor logging. De fout komt dan in de serverlog (naam van de gebeurtenis en de id's, geen waarden) en de gebruiker merkt niets. Een sessie die te oud is, blijft dus nooit leven omdat het logboek niet bereikbaar is; het risico is een ontbrekende rij, geen openstaande sessie.

**Gevolgen.** De uitzondering voor deze route is uit de guardtest. Bij een onderzoek: `action = 'session_expired'` met het profiel-id (zie de README).

## Aanvulling: vierde index op `action` (21/12/2026)

- **Status van de aanvulling**: Voorgesteld door Claude; Jurgen keurt ze goed met de merge van de pull request van de volumetest
- **Bron**: `docs/quality/performance-2026-12.md`

**Context.** Het hoofdstuk "Prestaties" houdt het bij drie indexen ("Meer niet; elke index vertraagt het schrijven"). De volumetest
(`src/db/volume/queries.volume.test.ts`) voert de vaste queries van de README uit op een logboek van 12 maanden (68 000 rijen).
Twee daarvan filteren enkel op `action`, zonder tijdsgrens (`auth_ban_repaired`, `session_expired`), en lazen de hele tabel.

**Beslissing.** Een vierde index `(action, occurred_at)` (migratie `0011_audit_events_action_index`). De twee queries gebruiken ze nu;
ook elke andere vraag "wat gebeurde er van deze soort" (exports, geweigerde toegang) kan er gebruik van maken. De migratie voegt enkel een
index toe en raakt de Row Level Security, de rechten en de triggers niet.

**Gevolgen.** Elke rij die geschreven wordt, onderhoudt één index meer (enkele microseconden; er zijn per actie één of twee rijen). Zonder de
index leest die query op termijn de hele tabel: de tabel groeit tot de rijen van 12 maanden, dus het blijft beperkt, maar het is een
beheerderstaak zonder tijdsdruk. De volumetest faalt als de index ontbreekt.

## Aanvulling: prijslijst van de facturatie (28/12/2026)

- **Status van de aanvulling**: Voorgesteld door Claude; Jurgen keurt ze goed met de merge van de pull request van BT-F03
- **Issue**: #369 (ontwerp facturatie, "Auditlogboek")

Voor het scherm Prijzen komt er een nieuw `object_type`, `price_item` (het uurtarief of een materiaal), met deze
gebeurtenissen, telkens `success`, door een backoffice-gebruiker en in dezelfde transactie als de wijziging:

| Gebeurtenis              | Waar                                  | Details                                                        |
| ------------------------ | ------------------------------------- | -------------------------------------------------------------- |
| `price_item_created`     | `createMaterial`                      | leeg                                                           |
| `price_item_updated`     | `updateMaterial`, `savePriceVersion`  | `changed_fields`: `description`, `article_code` (geen waarden) |
| `price_item_deactivated` | `deactivateMaterial`                  | leeg                                                           |
| `price_item_reactivated` | `reactivateMaterial` (ontwerp, P-F2)  | leeg                                                           |
| `price_changed`          | `savePriceVersion` (een nieuwe prijs) | leeg: oude en nieuwe prijs staan in `price_versions` (US-74)   |

## Implementatie

Een developer kan met deze stappen starten. Elke stap is een eigen kleine pull request, zonder extra dependency, met tests.
De migratie maakt een nieuwe tabel aan en verwijdert of hernoemt niets; ze raakt de CI-configuratie niet.

1. **Migratie, schema en trigger** (`drizzle/`, `src/db/schema.ts`)
   - Tabel `audit_events` met de kolommen uit "Velden en privacy" (geen `ip`) en de drie indexen uit "Prestaties".
   - In dezelfde migratie: `alter table ... enable row level security` zonder policies en `revoke all` voor `anon`,
     `authenticated` en `service_role`.
   - Handgeschreven triggermigratie (zoals `0005`, ADR-0003): `BEFORE UPDATE OR DELETE` per rij en `BEFORE TRUNCATE` per
     statement; `DELETE` enkel toegestaan voor rijen ouder dan 90 dagen.
2. **Module `src/lib/audit/`**
   - TypeScript-unie met de gebeurtenisnamen, een `.strict()`-Zod-schema per gebeurtenis voor `details`, en
     `recordAuditEvent(db, event)`. De wrapper accepteert zowel de gewone database als een transactie.
   - Constante voor de bewaartermijn (12 maanden) en de opschoning: hoogstens eenmaal per uur per serverproces een `delete`
     van rijen ouder dan de termijn.
   - Unit tests: schema's, verboden sleutels, grootte van `details`, opschoningsregel.
3. **Aanroepen per actie**, in de volgorde van de kleine pull requests:
   - aanmeld- en beheergebeurtenissen (`login_*`, `password_*`, `link_verified`, `technician_*`, `invitation_*`,
     `login_unblocked`); de bestaande `console.info` in `unblockLogin` wordt een echte gebeurtenis;
   - taak- en klantgebeurtenissen en `tasks_exported`, in dezelfde transactie als de wijziging (de bestaande
     `...InTransaction`-functies in `src/lib/tasks/`);
   - `access_denied` bij weigering door `requireRole` in acties en routes.
   - Per actie een test: juiste actor, object en resultaat; bij een fout geen gebeurtenis; nooit een IP-adres of e-mailadres.
4. **Guardtest** `src/lib/audit/audit-guard.test.ts` zoals beschreven onder "Hoe het gegarandeerd wordt dat elke nieuwe Server
   Action logt", met de uitzonderingenlijst `searchCustomers`, `signOut`, `cancelPasswordReset`, `pickUpTask` (later ook
   `GET /auth/finish-sign-out`, #325).
5. **README-sectie "Het auditlogboek raadplegen"** met vaste queries (laatste aanmeldingen en blokkeringen, acties van een
   profiel, geschiedenis van een taak, exports van de laatste maand, aantal `login_failed` per uur) en een databasetest
   (`*.db.test.ts`) die elke query tegen het schema uitvoert.
6. **Databasetests** (`pnpm test:db`): geen rechten voor `anon`, `authenticated` en `service_role`, `UPDATE`/`DELETE` van een jonge rij en
   `TRUNCATE` geweigerd, `DELETE` van een oude rij toegestaan, atomiciteit met de domeinwijziging, geen kolom `ip`.
7. **End-to-end en privacytest** (Playwright): taak maken, technieker uitschakelen, exporteren en een mislukte aanmelding;
   daarna de verwachte rijen en geen `@`-teken, IP-adres of geheim in het logboek.
8. **Apart en later**: een leesscherm "Activiteit" voor backoffice, pas na analyse en ontwerp (CLAUDE.md, rollen en volgorde).

## Overwogen alternatieven

- **B (triggers)**: dekt niet wat geen tabelwijziging is (aanmelden, export, weigeringen) en brengt klantgegevens in het logboek.
- **C (enkel serverlogs)**: bewaartermijn en bereikbaarheid buiten onze controle, niet atomisch, niet doorzoekbaar.
- **D (externe dienst)**: nieuwe leverancier, doorgifte en kost; te zwaar voor deze schaal; mogelijk later.
- **Supabase Auth-auditlog gebruiken voor aanmelden**: niet nagegaan wat het plan bewaart; dekt geen app-gebeurtenissen.
- **Veldwaarden (oud en nieuw) bewaren**: meer bruikbaar bij een geschil, maar brengt persoonsgegevens van klanten in het logboek en
  maakt wissen en korte bewaring moeilijk. Alleen de namen van gewijzigde velden worden bewaard.
- **Een hashketen of ondertekening per rij**: beschermt tegen een beheerder, maar is complex en onnodig op deze schaal.

## Gevolgen

- Positief: een incident is te onderzoeken (wie deed wat, wanneer, met welk resultaat); we kunnen een klant tonen wat
  er vastgelegd wordt; M4 en ASVS 7.1.3 en 7.1.4 zijn opgelost, 7.2.1, 7.2.2 en 7.3.3 grotendeels; geen nieuwe leverancier
  of dependency; privacy-vriendelijk (geen e-mail, geen namen, geen waarden).
- Negatief / risico's:
  - Elke nieuwe actie moet een gebeurtenis kennen; de guardtest dwingt dat af maar bewijst enkel dat een aanroep bestaat.
  - Wijzigingen buiten de app om (SQL, dashboard) komen niet in het logboek; iemand met databasetoegang kan het logboek
    wijzigen (benoemd; Jurgen koos de trigger boven een aparte databaserol).
  - Toegangsweigeringen op pagina's worden niet gelogd (afwijking van ASVS 7.2.2, bewust).
  - Zonder leesscherm is het logboek enkel via SQL te raadplegen; de README-queries zijn een noodoplossing.
  - Zonder IP-adres is na 24 uur niet meer te zien van waar een aanval kwam (enkel `auth_attempts` heeft ze, 24 uur).
  - Het logboek bevat persoonsgegevens (profiel-id's en tijdstippen): informatieplicht en bewaartermijn horen in de privacydocumentatie
    van de klant.
  - De opschoning zonder cron laat rijen in een rustige periode langer staan dan 12 maanden.
- Wat agents hierdoor wel en niet mogen doen: na aanvaarding elke nieuwe Server Action of route handler een gebeurtenis laten
  schrijven of op de uitzonderingenlijst zetten (met goedkeuring van Jurgen); nooit wachtwoorden, tokens, e-mailadressen,
  namen of vrije tekst in het logboek zetten; nooit rijen uit `audit_events` bijwerken of wissen (behalve de opschoning); geen
  extern logsysteem toevoegen zonder nieuwe ADR en goedkeuring.

## Open punten

- Niet nagegaan en te controleren vóór de bouw: wat het Vercel-plan aan bewaartermijn voor serverlogs geeft (#88); wat Supabase
  Auth zelf aan gebeurtenissen bewaart; of de gebruikte databaserol op het gehoste project `TRUNCATE`-triggers en
  `revoke` toelaat zoals lokaal (de migratie moet in CI en op een testproject slagen); de exacte ASVS-nummering tegen de brontekst.
- Juridisch: de grondslag en de termijn zijn mijn lezing; de klant of een jurist bevestigt.
- Nog te beslissen: wie de privacydocumentatie per klant (#88) schrijft (analyst?) en dat de bewaartermijn en de gegevens van dit
  logboek daarin komen.
- Te bewaken na de bouw: groei van de tabel bij een aanval met veel IP's; of 12 maanden in de praktijk volstaat.
