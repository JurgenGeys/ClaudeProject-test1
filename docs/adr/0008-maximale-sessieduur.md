# ADR-0008: Maximale sessieduur van 7 dagen, afgedwongen in de app

- **Status**: Aanvaard
- **Datum**: 2026-12-17
- **Beslist door**: Jurgen
- **Issue**: #128 (vervolg op #107 / PR #124; bevinding M1 uit `docs/quality/security-assessment-2026-12.md`, ASVS 3.3.2)
- **Aanvulling**: de auditgebeurtenis onder "Gevolgen" is **voorgesteld**, nog niet beslist (wijkt af van ADR-0007)

## Context

PR #124 maakte de sessiekoekjes `HttpOnly` en 7 dagen geldig. Dat is een **inactiviteitsgrens in de browser**: de
bibliotheek schrijft het koekje opnieuw bij elke verversing van het toegangstoken (ongeveer elk uur), dus wie de app
minstens elke week gebruikt, blijft aangemeld. Het koekje laten verlopen maakt de sessie bij Supabase bovendien niet
ongeldig: een gestolen refresh token blijft server-side geldig. ASVS 3.3.2 bleef daardoor "niet voldaan".

Supabase kan dit zelf afdwingen ("time-box user sessions" en "inactivity timeout"), maar enkel op het Pro-plan en per
project. Omdat elke klant een eigen project heeft (`docs/tech-stack.md`), zou dat op het verdienmodel wegen.

## Beslissing

Jurgen heeft op 17/12/2026 (commentaar op #128) beslist: **zelf afdwingen in de app, geen Supabase Pro**, met een
**maximale sessieduur van 7 dagen vanaf het aanmelden**. Bij overschrijding wordt de sessie ook bij Supabase ingetrokken,
zodat het refresh token ongeldig wordt. Het intrekken gebeurt bij het **eerstvolgende verzoek aan de app** na de 7 dagen; zie het rest-risico onder "Gevolgen". Concreet:

1. **Aanmeldmoment = `auth.sessions.created_at`** van de sessie van het verzoek. Het id van die sessie komt uit de
   claim `session_id` van het toegangstoken (`getClaims`, handtekening gecontroleerd; dezelfde claim die de
   herstelsessies al gebruiken). De waarde wordt met Drizzle gelezen, net als `auth.users` en `auth.sessions` elders
   (`recovery-rows.ts`). Niet `iat`: dat wordt bij elke verversing opnieuw gezet.
2. **Grens**: een sessie is verlopen als `nu - created_at` **strikt groter** is dan 7 × 24 uur (precies 7 dagen geldt
   nog). Een onleesbare of ontbrekende waarde telt als "niet te beoordelen" en geeft `unavailable` (geen afmelding,
   geen redirect), nooit als "geldig". `isSessionTooOld` telt een ongeldige datum bovendien als te oud, als laatste
   verdedigingslinie; in de praktijk komt `getAuthState` daar niet, want `readSessionStartedAt` geeft eerder `null`.
3. **Waar**: in `getAuthState`, dus voor elke pagina (`checkRoleAccess`), elke Server Action en route
   (`requireRole`). Nieuwe status `session-expired`. **Niet in de proxy**: die doet bewust geen databasetoegang
   en kent enkel de claims; hij laat het verzoek door, `getAuthState` beslist. De controle is één kleine query per
   verzoek, gecachet per verzoek zoals de rest van `getAuthState`.
4. **Wat de gebruiker ziet**: terug naar het aanmeldscherm (G1) met de neutrale melding
   **"Je sessie is verlopen. Meld je opnieuw aan."** Het ontwerp voorziet hiervoor geen tekst (het kent enkel
   "Je account is uitgeschakeld", "De link is verlopen" en de algemene melding); deze korte tekst is een keuze van de
   developer en wacht op de goedkeuring van Jurgen in de pull request. Een Server Action geeft dezelfde tekst als
   formulierfout. Een pagina stuurt naar de route `/auth/session-expired` (zoals `/auth/inactive`), die de sessie
   beëindigt, de koekjes verwijdert en naar `/login?reason=expired` stuurt. De route meldt enkel af als de sessie
   echt verlopen is, zodat een verzonnen link niemand kan afmelden.
5. **Intrekken**: `signOut({ scope: "local" })`, via de bestaande `endLocalSession`. Dat verwijdert de sessie
   (`auth.sessions`) en daarmee de refresh tokens ervan bij Supabase. **Niet `global`**: dat beëindigt ook de
   sessies van dezelfde gebruiker op andere toestellen, ook de jonge. Een technieker met gsm en tablet zou dan
   afgemeld worden omdat één toestel te oud is. De grens geldt per sessie; elke sessie met een te oud aanmeldmoment
   wordt bij haar eerstvolgende verzoek zelf afgemeld.

## Onderzoek: welk aanmeldmoment is betrouwbaar

| Bron                                       | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `iat` van het toegangstoken                | Uitgesloten: wordt bij elke verversing vernieuwd.                                                                                                                                                                                                                                                                                                                                                                                                      |
| `amr[].timestamp` (claim in het JWT)       | Niet gekozen. In `@supabase/auth-js` 2.120.0 is `amr` getypeerd als `AMREntry[] \| string[]`: de vorm zonder tijdstip bestaat dus nog en het veld is niet gegarandeerd. Ook **niet te verifiëren** zonder draaiende Auth-server: of GoTrue dit tijdstip bij een verversing laat staan, en hoe het zich gedraagt bij meerdere methoden (wachtwoord, link) in dezelfde sessie. Een e2e-test kan een JWT bovendien niet "verouderen": het is ondertekend. |
| `auth.sessions.created_at`                 | **Gekozen.** Eén tijdstip per sessie, gezet bij het aanmaken ervan, niet bij verversen. Bewijs in de repository: GoTrue's eigen regel "Secure password change" (sessie ouder dan 24 uur vraagt een mailcode) reageert op precies dit veld; `e2e/auth-api-password.spec.ts` veroudert `auth.sessions.created_at` en verwacht `reauthentication_needed`. Het is bovendien testbaar op dezelfde manier.                                                   |
| `auth.sessions.refreshed_at` / `not_after` | Niet bruikbaar: `refreshed_at` is een inactiviteitsmoment, `not_after` wordt enkel door de Pro-instelling ingevuld.                                                                                                                                                                                                                                                                                                                                    |

**Wat ik niet kon verifiëren** (geen Docker en dus geen lokale Supabase in de ontwikkelomgeving van deze wijziging; de
CI-controles "Database tests" en "End-to-end tests" doen dat wel):

- het kolomtype van `auth.sessions.created_at` (`timestamptz` of `timestamp`): de query leest daarom
  `extract(epoch from created_at)`, wat voor beide types dezelfde UTC-seconden geeft;
- dat `signOut({ scope: "local" })` het refresh token echt onbruikbaar maakt: de e2e-test bewijst het
  (`refreshSession` met het oude token geeft een fout);
- of Supabase `created_at` ooit zou terugzetten (bv. bij een wachtwoordwijziging): niets in de repository wijst daarop;
  dan zou de sessie langer leven dan 7 dagen. De unit- en databasetests bewaken enkel onze kant van dit contract.

## Overwogen alternatieven

- **Supabase "time-box" en "inactivity timeout" (Pro)**: afgewezen door Jurgen, wegens de kost per klantproject.
- **`amr[].timestamp` lezen uit het JWT**: zie het onderzoek; geen databasequery nodig, maar niet gegarandeerd en niet testbaar zoals de rest.
- **Een eigen tabel met aanmeldmomenten**: een nieuwe tabel voor iets dat Supabase al bewaart; extra migratie en onderhoud.
- **`signOut({ scope: "global" })`**: zie punt 5.
- **Controle in de proxy**: de proxy heeft geen databasetoegang (zie `src/lib/supabase/proxy.ts`), en een tweede plaats die dezelfde regel kent is een risico op verschil.

## Gevolgen

- Positief: een gestolen sessie is in de app onbruikbaar vanaf 7 dagen na het aanmelden, hoe vaak de eigenaar de app ook gebruikt, en het refresh token wordt bij Supabase ingetrokken zodra de app het eerstvolgende verzoek van die sessie ziet. ASVS 3.3.2 (12 uur voor niveau 2 en 30 minuten inactiviteit) is **gedeeltelijk** gedekt: de absolute duur is 7 dagen in plaats van 12 uur, een inactiviteitsgrens aan serverkant blijft ontbreken. Dat is een bewuste keuze van Jurgen (gebruiksgemak voor techniekers) en wordt in het auditrapport zo vermeld.
- Negatief: iedereen moet minstens elke 7 dagen opnieuw aanmelden, ook wie dagelijks werkt. Eén extra query per verzoek, plus `getClaims()` bij elk verzoek (vroeger enkel bij een herstelsessie). Met asymmetrische JWT-sleutels is dat lokaal en goedkoop; met een legacy HS256-secret valt auth-js 2.120.0 terug op een tweede `getUser()`-aanroep naar de Auth-server. Welke sleutels de klantprojecten gebruiken is niet nagegaan.
- **Rest-risico: intrekken pas bij het eerstvolgende verzoek.** Wie enkel het refresh token heeft en de app nooit aanroept, kan bij Supabase blijven verversen, ook na 7 dagen: de app ziet dat verzoek niet en kan er dus niet op reageren. In de app is de sessie wel onbruikbaar. Dat geeft nog toegang tot de Auth-API van Supabase zelf (RLS zonder policies weigert de rest, ADR-0002), die na de instellingen "Secure password change" en "Secure email change" beperkt is. Zonder Supabase Pro ("time-box") is dit niet te dichten.
- Risico: faalt de afmelding bij Supabase (netwerk), dan verwijdert de app de koekjes toch (anders een lus) en blijft het refresh token bij Supabase leven. De fout komt in de serverlog; de sessie is in de app wel onbruikbaar zonder de koekjes, enkel een dief met het token zelf heeft er nog iets aan. Dat risico is even groot als bij de bestaande afmeldroutes.
- **Auditlogboek (voorstel, wacht op Jurgen)**: ADR-0007 kent geen gebeurtenis voor een afgedwongen afmelding en noemt `signOut` bewust niet-gelogd (een vrijwillige afmelding). Een afmelding door het systeem is een beveiligingsbeslissing (ASVS 7.1.3). Voorstel: een nieuwe gebeurtenis `session_expired` (resultaat `refused`, actor en object = het profiel, geen details). Dat is een aanvulling op de vaste lijst van ADR-0007 en dus een afwijking die Jurgen eerst moet goedkeuren. **Tot dan wordt niets gelogd**; `src/app/auth/session-expired/route.ts` staat daarom met motivatie op de uitzonderingenlijst van de guardtest. Opvolgpunt: zie het issue dat bij deze pull request hoort.
- Wat agents hierdoor wel en niet mogen doen: de duur (`SESSION_MAX_AGE_MS`) staat op één plaats (`src/lib/auth/session-age.ts`); wijzigen vraagt een nieuwe beslissing. Geen tweede controle in de proxy of in losse acties: alles loopt via `getAuthState`.
