# Security-assessment taakplanning, december 2026

|               |                                                                                                                                                                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp** | Webapplicatie taakplanning (Next.js 16.4.6, Supabase Auth + Postgres, Drizzle, Vercel fra1)                                                                                                                                                                      |
| **Versie**    | `main` op commit `a36f407`                                                                                                                                                                                                                                       |
| **Datum**     | 6 december 2026                                                                                                                                                                                                                                                  |
| **Aanpak**    | Onafhankelijke audit: broncode, configuratie, workflows en git-geschiedenis gelezen; lokale proefjes (productiebuild, HTTP-headers, rechtstreekse Server Action-aanroepen, tijdelijke Postgres met Supabase-achtige rollen). Geen test tegen de online omgeving. |
| **Norm**      | OWASP ASVS 4.0.3, niveau 2                                                                                                                                                                                                                                       |

## 1. Samenvatting (voor een niet-programmeur)

**Wat goed is.** De kern van de applicatie is zorgvuldig gebouwd. Elke actie controleert eerst wie de
gebruiker is en welke rol hij heeft; een technieker kan geen taken van collega's zien of wijzigen, en
gegevens uit een formulier ("wie ben ik", "welke status") worden nooit geloofd. Gelijktijdige wijzigingen
(kantoor en technieker tegelijk) worden correct opgevangen. Er zijn geen klassieke programmeerfouten
gevonden zoals SQL-injectie, cross-site scripting of open redirects. De CSV-export is beschermd tegen
"formule-injectie" in Excel. Geheime sleutels staan niet in de code, niet in de git-geschiedenis en niet in
de bestanden die naar de browser gaan. Een uitgeschakelde technieker verliest meteen de toegang.

**Wat de risico's zijn.** De zwakke plekken zitten niet in de functies, maar in de "leidingen" eromheen:

1. **De verbinding tussen de applicatie en de database is zeer waarschijnlijk niet versleuteld.** De
   databasedriver versleutelt enkel als dat in het verbindingsadres gevraagd wordt, en dat staat er niet in.
   Klantgegevens en het databasewachtwoord gaan dan leesbaar over het internet (van Vercel naar Supabase).
2. **Er is geen eigen bescherming tegen het raden van wachtwoorden.** De applicatie leunt op de limiet van
   Supabase, maar omdat alle aanmeldingen via de server van de applicatie lopen, telt Supabase die per server
   en niet per aanvaller. Gevolg: één aanvaller kan het aanmelden voor iedereen tijdelijk blokkeren, en er is
   geen blokkering per account, geen tweede factor en (bij de audit; sinds PR #205: 12) een minimum van 8 tekens zonder controle op gelekte
   wachtwoorden.
3. **Sessies zijn te ruim.** Het aanmeldkoekje is leesbaar voor JavaScript, mist de vlag "enkel via https"
   en blijft tot 400 dagen staan; er is geen automatische afmelding na een periode. Wie een sessie te pakken
   krijgt (verloren gsm, gedeelde pc), kan bovendien via Supabase rechtstreeks het wachtwoord wijzigen zonder
   het oude te kennen.
4. **De gebruikelijke beveiligingsheaders ontbreken** (o.a. Content-Security-Policy, bescherming tegen
   inbedden in een andere site).
5. **Er is geen beveiligingslogboek.** Niemand kan achteraf zien wie wanneer aanmeldde, mislukte pogingen
   deed, een technieker uitschakelde of een export van alle klantgegevens maakte.

**Wat eerst.**

1. Certificaatcontrole (`verify-full`, gebouwd in #112) en "Enforce SSL" aan in Supabase (H1; het dashboard-deel is nog open).
2. Een eigen rate limit op aanmelden en "wachtwoord vergeten" (per IP en per e-mailadres) (H2; gebouwd in BT-21 en BT-22, zie de opvolging bij H2).
3. Sessiekoekjes `HttpOnly` en `Secure` maken, en een maximale sessieduur instellen (M1, M2).
4. Security headers in `next.config.ts` (M3).
5. Een eenvoudig auditlogboek voor aanmelden, beheeracties en exports (M4).

Geen enkele bevinding is als **Kritiek** beoordeeld: er is geen manier gevonden waarop een buitenstaander
zonder account rechtstreeks gegevens kan lezen of wijzigen.

## 2. Dreigingsmodel

### 2.1 Assets

| Asset                                                      | Waar                                                                              | Gevoeligheid                         |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------ |
| Klantgegevens (naam, adres, telefoon, e-mail, opmerkingen) | `customers`, taken (`location_*`)                                                 | Persoonsgegevens (GDPR)              |
| Uren en facturatie                                         | `task_completions`, `tasks.status/invoiced_*`                                     | Financieel: fout = verkeerde factuur |
| Accounts en sessies                                        | Supabase Auth, cookies `sb-*`, `profiles`, `recovery_sessions`                    | Toegang tot alles hierboven          |
| Secrets                                                    | `SUPABASE_SECRET_KEY`, `DATABASE_URL` (met wachtwoord), GitHub-environment `test` | Volledige controle over de database  |
| Eenmalige links                                            | `token_hash` in uitnodigings- en herstelmail                                      | Overname van een account             |

### 2.2 Actoren

| Actor                                                | Wat kan hij al                                     | Belangrijkste dreiging                                                          |
| ---------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Buitenstaander zonder account                        | Publieke pagina's, Server Actions aanroepen        | Wachtwoorden raden, aanmelden blokkeren (DoS), mails uitlokken, CSRF            |
| Technieker                                           | Eigen taken, oppikken, afmelden                    | Taken/klanten van anderen zien (IDOR), rol backoffice verwerven, uren vervalsen |
| Backoffice                                           | Alles in de app                                    | Misbruik zonder spoor (geen auditlog), export van alle klanten                  |
| Uitgeschakelde gebruiker                             | Oude sessie, oude cookie                           | Verder werken met bestaande sessie                                              |
| Iemand met gestolen/oude link                        | `token_hash` uit mail, browsergeschiedenis of logs | Account overnemen via uitnodiging of herstel                                    |
| Verloren gsm (technieker)                            | Aangemelde sessie, 400 dagen geldig                | Klantgegevens lezen, wachtwoord wijzigen                                        |
| Kwaadwillende/automatische mailscanner               | Opent links met GET                                | Eenmalig token verbruiken of laten loggen                                       |
| Iemand met toegang tot logs (Vercel, GitHub Actions) | Request-URL's, console-uitvoer                     | Tokens, zoektermen, wachtwoorden in logs                                        |
| Aanvaller op het netwerkpad                          | Verkeer tussen Vercel en Supabase                  | Databasewachtwoord en klantdata afluisteren                                     |

### 2.3 Vertrouwensgrenzen

1. **Browser ↔ Vercel** (HTTPS; Server Actions en route handlers zijn publieke endpoints).
2. **Vercel ↔ Supabase Auth** (HTTPS, publishable key en secret key).
3. **Vercel ↔ Supabase Postgres** (Postgres-protocol via de pooler, rol `postgres`; zie H1).
4. **Internet ↔ Supabase Data API (PostgREST/Auth)**: met de publishable key bereikbaar, los van de app.
5. **GitHub Actions ↔ Supabase** (workflow `deploy-db.yml` met secrets uit environment `test`).
6. **Mailbox ↔ app** (eenmalige token in een link).

### 2.4 STRIDE in het kort

|                            | Dreiging                                            | Maatregel in de code                                                     | Restrisico                                         |
| -------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
| **S**poofing               | Wachtwoord raden, sessie stelen, link stelen        | Supabase Auth, `getUser()` bij elk verzoek, POST-knop op `/auth/confirm` | H2, M1, M2, L3                                     |
| **T**ampering              | Velden vervalsen in Server Actions, race conditions | Zod, actor uit sessie, `FOR UPDATE` + versie                             | Laag                                               |
| **R**epudiation            | Ontkennen van uitschakelen, export, correcties      | `*_by`-kolommen op taken                                                 | M4: geen auditlog voor login/beheer/export/klanten |
| **I**nformation disclosure | IDOR, lekken via logs, onversleutelde DB-verbinding | Filters op `assignee_id`, foutmeldingen zonder data                      | H1, L3                                             |
| **D**enial of service      | Login-limiet uitputten, mailquota uitputten         | Eigen teller met opheffen door backoffice, Supabase-limieten             | H2 (rest)                                          |
| **E**levation of privilege | Technieker → backoffice, RLS omzeilen               | Rol enkel uit `profiles`, geen rolwissel in de app, RLS zonder policies  | Laag (L2, L4)                                      |

## 3. Toetsing aan OWASP ASVS 4.0.3 niveau 2

Legende: **V** = voldaan, **D** = deels, **N** = niet voldaan, **NV** = niet van toepassing, **?** = niet na te gaan
zonder dashboard/omgeving. "Test" betekent: een geautomatiseerde test dwingt het af.

### V1 Architectuur

| Eis                                                  | Status | Bewijs                                                                                                                                             |
| ---------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.1 Toegangscontrole op een vertrouwde servicelaag | V      | `requireRole` in elke Server Action en pagina (`src/lib/auth/session.ts:176-186`). Test: `src/app/route-authorization.test.ts` (met de gap van L1) |
| 1.4.4 Eén, beproefd toegangsmechanisme               | V      | Alles via `getAuthState`/`requireRole` (`session.ts:97-163`)                                                                                       |
| 1.6.1/1.6.2 Sleutelbeheer, secrets niet in code      | V      | `server-only` in `src/lib/supabase/admin.ts:1`, `.env*` in `.gitignore`; buildproef: geen secret in `.next` (zie 5.2)                              |
| 1.2.2/1.2.3 Minimale rechten tussen componenten      | D      | App gebruikt rol `postgres` (README:187-191), die RLS omzeilt (L4)                                                                                 |

### V2 Authenticatie

| Eis                                                | Status                                            | Bewijs                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1.1 Wachtwoord minstens 12 tekens                | **N** (bij de audit); **V na merge en dashboard** | Bij de audit `PASSWORD_MIN_LENGTH = 8`, via Auth-API zelfs 6 (M2). Opgelost (beslist door Jurgen, 21/12/2026, issue #203): `PASSWORD_MIN_LENGTH = 12` (`src/lib/validation/password-limits.ts`), `minimum_password_length = 12` (`supabase/config.toml`), tests op 11/12; voldaan zodra de PR gemerged is en "Minimum password length" in het dashboard van elk project op 12 staat |
| 2.1.2 Minstens 64 tekens toegestaan                | D                                                 | Max. 72 bytes door bcrypt (`password.ts:9`); bewuste en gedocumenteerde grens                                                                                                                                                                                                                                                                                                       |
| 2.1.7 Controle tegen gelekte wachtwoorden          | N / ?                                             | Niet in de code; Supabase "leaked password protection" is een dashboardinstelling (Pro)                                                                                                                                                                                                                                                                                             |
| 2.1.9 Geen samenstellingsregels                    | V                                                 | Enkel lengte (`password.ts:17-36`)                                                                                                                                                                                                                                                                                                                                                  |
| 2.2.1 Anti-automatisering (brute force)            | **N**                                             | Geen eigen limiet; Supabase-limiet telt per server-IP (H2). Opvolging 15/12: eigen teller gebouwd (BT-21), de rechtstreekse weg naar Supabase blijft afhankelijk van de Supabase-limieten                                                                                                                                                                                           |
| 2.2.3 Melding na wijziging van inloggegevens       | ?                                                 | Niet in de code; Supabase-mailmelding is een dashboardinstelling                                                                                                                                                                                                                                                                                                                    |
| 2.3.1 Activeringscodes willekeurig en tijdgebonden | V                                                 | Supabase OTP; app beperkt de sessie tot 24 u (`src/lib/auth/invite.ts`, `recovery.ts`). Test: `invite.test.ts`, `recovery.test.ts`, e2e `invite.spec.ts`                                                                                                                                                                                                                            |
| 2.5.1/2.5.2 Herstel zonder wachtwoord of hints     | V                                                 | Link via mail (`src/app/forgot-password/actions.ts:63-66`)                                                                                                                                                                                                                                                                                                                          |
| 2.5.4 Geen gedeelde of standaardaccounts           | V                                                 | Seed vraagt/genereert een wachtwoord; workflow eist een secret (`deploy-db.yml:99`)                                                                                                                                                                                                                                                                                                 |
| 2.5.6 Veilig herstelmechanisme                     | V                                                 | Tussenpagina met POST (`src/app/auth/confirm/actions.ts:62-139`), sessie beperkt tot G2. Test: `confirm/actions.test.ts`, e2e `forgot-password.spec.ts`                                                                                                                                                                                                                             |
| Gebruikersenumeratie (login, wachtwoord vergeten)  | V                                                 | Zelfde melding (`login/actions.ts:66-88`), werk na het antwoord (`forgot-password/actions.ts:54`). Test: `login/actions.test.ts`, `forgot-password/actions.test.ts`                                                                                                                                                                                                                 |
| 4.3.1 / 2.x MFA voor beheerfuncties                | N                                                 | Geen tweede factor voor backoffice                                                                                                                                                                                                                                                                                                                                                  |

### V3 Sessiebeheer

| Eis                                                      | Status | Bewijs                                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 3.1.1 Sessietoken nooit in de URL                        | V      | Cookies `sb-*`; (eenmalige `token_hash` staat wel in de URL, zie L3)                                                                                                                                                                                                                                                                                                                                               |
| 3.2.1 Nieuw token bij aanmelden                          | V      | `setSession` met de nieuwe sessie (`login/actions.ts:91-95`)                                                                                                                                                                                                                                                                                                                                                       |
| 3.3.1 Afmelden maakt de sessie ongeldig                  | D      | `signOut({scope:"local"})` (`src/app/auth/actions.ts:15`) trekt de refresh token in; het JWT blijft tot het verloopt geldig bij Supabase zelf (app controleert wel met `getUser`)                                                                                                                                                                                                                                  |
| 3.3.2 Herauthenticatie na 12 u / 30 min inactief         | D      | Opvolging 17/12/2026 (issue #128, ADR-0008): maximale sessieduur van **7 dagen vanaf het aanmelden**, afgedwongen in `getAuthState` (`auth.sessions.created_at`) en met `signOut` bij Supabase ingetrokken (refresh token onbruikbaar; e2e `session-max-age.spec.ts`). Bewust **niet** de 12 uur van de norm (keuze Jurgen), en nog **geen** inactiviteitsgrens aan serverkant (enkel het koekje, 7 dagen, zie M1) |
| 3.3.3 Andere sessies afmelden na wachtwoordwijziging     | D      | Ja in de resetstroom (`set-password/actions.ts:124`), niet bij wijziging via Auth-API (M2, zie opvolging M2)                                                                                                                                                                                                                                                                                                       |
| 3.3.4 Gebruiker ziet/beëindigt eigen sessies             | N      | Geen functie                                                                                                                                                                                                                                                                                                                                                                                                       |
| 3.4.1 Cookie `Secure`                                    | **N**  | Geen `cookieOptions` (`src/lib/supabase/server.ts:23-42`, `proxy.ts:25-44`); standaard zonder `secure`                                                                                                                                                                                                                                                                                                             |
| 3.4.2 Cookie `HttpOnly`                                  | **N**  | Standaard `httpOnly: false` in `@supabase/ssr`; de browserclient wordt nergens gebruikt (`src/lib/supabase/browser.ts` heeft geen importeurs)                                                                                                                                                                                                                                                                      |
| 3.4.3 Cookie `SameSite`                                  | V      | `sameSite: "lax"` (standaard `@supabase/ssr`)                                                                                                                                                                                                                                                                                                                                                                      |
| 3.4.4 `__Host-`-prefix                                   | N      | Cookienaam `sb-<project>-auth-token`                                                                                                                                                                                                                                                                                                                                                                               |
| 3.5.3 Tokens gecontroleerd                               | V      | `getUser()` bij de Auth-server (`session.ts:99`), `getClaims()` in de proxy                                                                                                                                                                                                                                                                                                                                        |
| 3.7.1 Herauthenticatie voor gevoelige accountwijzigingen | D      | Auth-API vraagt het huidige wachtwoord (`require_current_password`, M2, issue #162); enkel lokaal bewezen, het dashboardvinkje per klantproject is niet geverifieerd                                                                                                                                                                                                                                               |

### V4 Toegangscontrole

| Eis                                  | Status | Bewijs                                                                                                                                                                                                                                                            |
| ------------------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1.1 Server-side afgedwongen        | V      | `requireRole` vóór elke lees/schrijf. Test: `route-authorization.test.ts` + tests per actie (bv. `invoice-actions.test.ts:93-110`)                                                                                                                                |
| 4.1.2 Attributen niet manipuleerbaar | V      | Actor uit sessie (`my-tasks/actions.ts:87`, `pick-up.ts:73`); e-mail van technieker nooit uit formulier (`technicians/actions.ts` resendInvite)                                                                                                                   |
| 4.1.3 Minimale rechten               | D      | Eén backoffice-rol voor alles; DB-rol `postgres` (L4)                                                                                                                                                                                                             |
| 4.1.5 Faalt veilig                   | V      | `unavailable` ≠ afgemeld (`session.ts:100-102`); onverwachte fout → algemene melding                                                                                                                                                                              |
| 4.2.1 IDOR                           | V      | `getMyTaskDetail` filtert op `assignee_id` (`src/lib/tasks/detail.ts:210-213`); oppikken/afmelden controleren eigenaar onder slot (`pick-up.ts:63-75`, `complete.ts:222-234`). Test: `my-tasks.db.test.ts`, `pick-up-task.db.test.ts`, `complete-task.db.test.ts` |
| 4.2.2 CSRF                           | V      | Next.js vergelijkt `Origin` met host: proef met `Origin: https://evil.example` gaf HTTP 500 "Invalid Server Actions request"; cookies `SameSite=Lax`. Geen eigen test                                                                                             |
| 4.3.1 MFA voor beheer                | N      | Zie V2                                                                                                                                                                                                                                                            |

### V5 Validatie en encoding

| Eis                                           | Status | Bewijs                                                                                                                                                                              |
| --------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5.1.1 HTTP-parametervervuiling                | V      | Dubbele parameter = ongeldig (`export/download/route.ts:23-26`). Test: `route.test.ts`                                                                                              |
| 5.1.3 Server-side validatie (allow list)      | V      | Zod in elke actie (`src/lib/validation/*`), UUID's met `z.uuid()`                                                                                                                   |
| 5.1.5 Redirects enkel naar toegelaten doelen  | V      | Geen `?next=`; alle redirects naar vaste paden (`role-access.ts`, `auth/*/route.ts`, `export/download/route.ts:61,73`)                                                              |
| 5.3.3 XSS                                     | V      | Geen `dangerouslySetInnerHTML`/`innerHTML` in `src/`; `tel:` en Maps-links gesaneerd (`src/lib/phone.ts`, `src/lib/maps.ts:15-19`)                                                  |
| 5.3.4 SQL-injectie                            | V      | Drizzle-parameters; `sql.raw` enkel met constanten (`src/lib/customers/search.ts:51`, `src/db/schema/tasks.ts:117,180`); LIKE geëscaped (`search.ts:21-23`). Test: `search.test.ts` |
| Formule-injectie in CSV (OWASP CSV Injection) | V      | `neutralizeFormula` voor `= + - @ \t \r` (`src/lib/export/csv.ts:57-59`). Test: `csv.test.ts`                                                                                       |
| Mailsjablonen                                 | V      | Enkel `{{ .RedirectTo }}` en `{{ .TokenHash }}` (`supabase/templates/*.html`); geen gebruikersinvoer                                                                                |

### V7 Fouten en logging

| Eis                                      | Status | Bewijs                                                                                                                                                                                |
| ---------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7.1.1 Geen inloggegevens/tokens in logs  | D      | Applicatielogs loggen enkel fouttype (`describeError`-patroon, o.a. `login/actions.ts:102`); maar `token_hash` staat in de request-URL van `/auth/confirm` en dus in Vercel-logs (L3) |
| 7.1.2 Geen andere gevoelige data in logs | D      | Zoektermen in de URL (`?q=`, erkend in README:446)                                                                                                                                    |
| 7.1.3 Beveiligingsgebeurtenissen loggen  | **N**  | Geen log van aanmelden, weigeringen, uitschakelen, exports (M4)                                                                                                                       |
| 7.1.4 Voldoende context per logregel     | N      | Zie 7.1.3                                                                                                                                                                             |
| 7.4.1 Algemene foutmelding               | V      | Proef: productiefout geeft enkel `{"digest":"…"}`; acties geven vaste Nederlandse meldingen                                                                                           |

### V8 Gegevensbescherming

| Eis                                              | Status | Bewijs                                                                                                                                                |
| ------------------------------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 8.1.1 / 8.2.1 Geen caching van gevoelige data    | V      | Dynamische pagina's `Cache-Control: private, no-cache, no-store` (proef op `/login`); export `no-store` (`route.ts:84`); geen `"use cache"` in `src/` |
| 8.2.2 Geen gevoelige data in browseropslag       | D      | Sessiekoekje leesbaar voor JS (M1)                                                                                                                    |
| 8.3.1 Gevoelige data niet in querystring         | D      | Zoektermen en `token_hash` in URL (L3)                                                                                                                |
| 8.3.2 Gegevens kunnen gewist/geëxporteerd worden | N      | Geen verwijderfunctie voor klanten (geen `delete` op `customers` in `src/`) (L7)                                                                      |
| Dataminimalisatie export                         | V      | Export zonder e-mail/telefoon/id's (`src/lib/export/query.ts:14-16`)                                                                                  |

### V9 Communicatie

| Eis                                              | Status | Bewijs                                                                                                                                                  |
| ------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 9.1.1 TLS naar de gebruiker                      | ?      | Vercel; HSTS niet in `next.config.ts`, niet nagegaan op de omgeving                                                                                     |
| 9.2.2 Versleutelde verbinding naar backends (DB) | V      | Sinds #105 afgedwongen voor niet-lokale databases (`src/db/database-ssl.ts`); oorspronkelijk: `postgres(url, { prepare: false })` zonder TLS-optie (H1) |
| 9.2.1 Certificaat van de backend gecontroleerd   | V      | Sinds #112: ingebouwde Supabase-CA, `rejectUnauthorized: true`, servernaam (`src/db/database-ssl.ts`, ADR-0006); poolers na de merge te bevestigen      |

### V10 Kwaadaardige code

| Eis                                  | Status | Bewijs                                                                                                                                     |
| ------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 10.3.2 Integriteit van onderdelen    | D      | `pnpm install --frozen-lockfile`, acties op SHA gepind, Dependabot met cooldown (`.github/dependabot.yml`); Semgrep-image niet gepind (L5) |
| 10.2.x Zoeken naar kwaadaardige code | V      | Semgrep (`.github/workflows/semgrep.yml`), `pnpm audit` in CI                                                                              |
| Install-scripts                      | V      | pnpm 10 voert lifecycle-scripts van dependencies standaard niet uit; `ignoredBuiltDependencies` in `pnpm-workspace.yaml`                   |

### V12 Bestanden (export)

| Eis                        | Status | Bewijs                                                                                                                        |
| -------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| 12.1.x Uploads             | NV     | Geen uploads                                                                                                                  |
| Download veilig aangeboden | V      | `Content-Disposition: attachment`, `nosniff`, bestandsnaam enkel uit gevalideerde datums (`csv.ts:105-112`, `route.ts:79-88`) |

### V13 API (Server Actions en route handlers)

| Eis                                 | Status | Bewijs                                                                                                                                           |
| ----------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 13.1.3 Geen gevoelige info in URL's | D      | `token_hash` (L3)                                                                                                                                |
| 13.2.1 Enkel toegelaten methodes    | V      | Route handlers exporteren enkel `GET`                                                                                                            |
| 13.2.3 CSRF                         | V      | Zie 4.2.2                                                                                                                                        |
| Directe aanroep zonder sessie       | V      | Proxy stuurt elk niet-publiek pad zonder sessie naar `/login` (`src/lib/auth/routes.ts:99-104`); acties weigeren zonder sessie (tests per actie) |

### V14 Configuratie

| Eis                                          | Status | Bewijs                                                                            |
| -------------------------------------------- | ------ | --------------------------------------------------------------------------------- |
| 14.2.1 Onderdelen up-to-date                 | V      | `pnpm audit`: 1 moderate (esbuild via drizzle-kit, dev) en 1 low (minimatch, dev) |
| 14.3.2 Debugmodus uit                        | V      | Productiebuild geeft enkel digest                                                 |
| 14.3.3 Geen versie-info in headers           | N      | `X-Powered-By: Next.js` (proef)                                                   |
| 14.4.3 Content-Security-Policy               | **N**  | Niet ingesteld (`next.config.ts:7-18`)                                            |
| 14.4.4 `X-Content-Type-Options`              | D      | Enkel op de export (`route.ts:85`)                                                |
| 14.4.5 HSTS                                  | ?      | Niet in de app; Vercel-standaard niet nagegaan                                    |
| 14.4.6 Referrer-Policy                       | D      | Enkel `/auth/confirm` (`next.config.ts:10-15`)                                    |
| 14.4.7 `frame-ancestors` / `X-Frame-Options` | N      | Niet ingesteld                                                                    |
| 14.5.3 CORS                                  | V      | Geen `Access-Control-Allow-Origin`                                                |
| Permissions-Policy                           | N      | Niet ingesteld                                                                    |

## 4. Bevindingen

### Kritiek

Geen.

### Hoog

#### H1. Databaseverbinding zonder TLS (en zonder certificaatcontrole)

> **Opvolging (16 december 2026): deels opgelost in #105 en #112 (ADR-0006, voorgesteld).** TLS wordt nu in de code
> afgedwongen voor elke niet-lokale database (#105), en het certificaat wordt gecontroleerd tegen de ingebouwde
> Supabase-root-CA, inclusief servernaam (`verify-full`, #112; unit tests met vingerafdruk en een echte
> handshaketest). **Blijft open:** (1) "Enforce SSL" aanzetten in het Supabase-dashboard (README, checklist punt 8);
> (2) de session pooler (5432) en transaction pooler (6543) zijn niet vanuit de ontwikkelomgeving beproefd; dat
> gebeurt met de workflow **Deploy database** en de app na de merge; (3) de CA verloopt op 26 april 2031, opvolging
> staat in ADR-0006.

- **Beschrijving.** `getDb()` maakt de verbinding met `postgres(url, { prepare: false })` (`src/db/client.ts:36`),
  `drizzle.config.ts:26` gebruikt dezelfde URL. De driver postgres.js 4.1.1 heeft als standaard `ssl: false`
  (`node_modules/postgres/src/index.js:490`) en gebruikt TLS enkel als `sslmode` in de URL of `PGSSLMODE`
  gezet is. De README laat de Supabase-poolerstring overnemen zonder `sslmode` (README:329-330, 411) en
  `.env.example` vermeldt het niet. Zelfs `sslmode=require` controleert het servercertificaat niet
  (`socket.js:20-21`: `rejectUnauthorized: false`).
- **Bewijs (proef).** Tijdelijke Postgres met TLS aan; verbonden zoals `client.ts`:
  zonder `sslmode` → `pg_stat_ssl.ssl = false`; met `?sslmode=require` → `true, TLSv1.3`.
- **Impact.** Verkeer van Vercel (fra1) naar de Supabase-pooler gaat over het internet. Zonder TLS zijn het
  databasewachtwoord (rol `postgres`) en alle klant- en urengegevens af te luisteren en te wijzigen. Omdat de
  testomgeving werkt zonder `sslmode`, staat "Enforce SSL" in Supabase daar vermoedelijk uit (anders zou de
  verbinding geweigerd worden): het risico is dan reëel, niet theoretisch. Dit is niet geverifieerd op de omgeving.
- **Reproductie.** Een Postgres met `ssl = on` starten, `postgres(url, {prepare:false})` uitvoeren met
  `select ssl from pg_stat_ssl where pid = pg_backend_pid()`.
- **Voorstel.** `?sslmode=verify-full&sslrootcert=<pad naar Supabase root-CA>` (CA via het Supabase-dashboard),
  of minimaal `sslmode=require` in de code afdwingen (`ssl: "require"` of een controle die opstart weigert
  zonder TLS buiten localhost). In Supabase "Enforce SSL on incoming connections" aanzetten. Een unit test die
  faalt als `getDb` zonder TLS-optie verbindt naar een niet-lokale host. (Wijziging van beveiligingsinstelling:
  goedkeuring Jurgen.)

#### H2. Geen eigen bescherming tegen brute force; Supabase-limiet telt per server, niet per aanvaller

> **Opvolging (15 december 2026): grotendeels opgelost in issue #106 (ADR-0005, bouwtaken BT-21 en BT-22).** Aanmelden en
> "wachtwoord vergeten" hebben nu een eigen teller in Postgres (`auth_attempts`, `src/lib/auth/attempt-limiter.ts`): 5
> mislukte pogingen per account + IP, 20 per account en 30 per IP binnen 15 minuten geven 15 minuten blokkering;
> "wachtwoord vergeten" mag 3 keer per uur per adres en 10 keer per uur per IP een mail vragen (daarboven stil geen
> mail). Het IP komt uit `x-forwarded-for`, enkel op Vercel. Onbestaande adressen worden geteld en geblokkeerd met
> dezelfde melding. Een test laat de build falen als een nieuwe aanmeldweg de teller overslaat. **Blijft open:**
> (1) de rechtstreekse weg naar de Auth-API van Supabase loopt niet via de applicatie; daar gelden enkel de limieten van het
> Supabase-project, die per klant nagekeken worden (README, checklist punt 9); (2) het gedrag van `x-forwarded-for` op
> Vercel en de Supabase-limiet zijn nog niet getest tegen de online omgeving; (3) credential stuffing vanaf zeer veel
> IP-adressen met één poging per account blijft zichtbaar maar niet volledig te stoppen; (4) minimumlengte 12, controle op
> gelekte wachtwoorden en MFA uit het voorstel hieronder zijn niet gebouwd. **Deblokkeren (BT-22, gebouwd):** de backoffice
> ziet op het scherm Techniekers wie voor het moment niet kan aanmelden ("Aanmelden geblokkeerd tot 14:35", ook voor de
> kantoorcollega's in het blok Kantoor) en kan de blokkering opheffen. Dat is een Server Action die eerst de rol
> controleert (`requireRole("backoffice")`), enkel het id van een bestaand, actief profiel accepteert (Zod, geen ingetypt
> adres, dus geen manier om te testen welke adressen bestaan; een onbekend id, een uitgeschakeld account en een openstaande
> uitnodiging krijgen hetzelfde antwoord) en enkel de mislukte aanmeldpogingen van dat account wist, voor het adres van het
> profiel én dat van Supabase Auth. De pagina toont enkel het einde van de blokkering, nooit IP-adressen of aantallen;
> blokkeringen per IP zijn niet op te heffen (ze vervallen na 15 minuten). Het lockout-risico (iemand die een adres kent en
> het account vastzet) is daarmee beperkt tot hoogstens 15 minuten of tot kantoor ingrijpt. Getest met unit-, actie-,
> database-, end-to-end- en toegankelijkheidstests en in de autorisatiematrix. **Nog open:** er is geen auditlogboek (#110;
> het opheffen staat enkel in de serverlog, met id's), en iedere backoffice-gebruiker kan elke blokkering opheffen, ook die
> van een echte aanval: het dialoogvenster waarschuwt daarvoor. De tekst hieronder is de oorspronkelijke bevinding.

- **Beschrijving.** Aanmelden (`src/app/login/actions.ts:63-64`) en "wachtwoord vergeten"
  (`src/app/forgot-password/actions.ts:63`) roepen Supabase Auth aan **vanaf de server**. Supabase ziet dus
  het IP-adres van Vercel, niet dat van de bezoeker; er wordt geen `X-Forwarded-For` doorgegeven. Er is geen
  applicatielimiet, geen captcha, geen blokkering per account (Supabase kent die niet), geen MFA, en het
  minimum is (bij de audit; sinds PR #205: 12) 8 tekens zonder controle op gelekte wachtwoorden (bij de audit `password.ts:6`; nu `password-limits.ts`).
- **Impact.**
  1. _Beschikbaarheid_: zolang Vercel weinig uitgaande IP-adressen gebruikt, kan één aanvaller met ongeveer 30
     mislukte pogingen per 5 minuten (Supabase-standaard `sign_in_sign_ups`) iedereen laten vastlopen op "Te
     veel pogingen". Hetzelfde voor de mailquota via "wachtwoord vergeten" (uitnodigingen en herstelmails
     komen dan niet meer aan).
  2. _Brute force / credential stuffing_: als Vercel veel wisselende IP-adressen gebruikt, verspreidt de limiet
     zich over die adressen en is er feitelijk weinig rem op het raden per account.
     Welk van beide geldt, hangt af van Vercel; **niet geverifieerd** (geen test tegen de omgeving).
- **Reproductie (niet uitgevoerd).** 31 keer `login` posten met een fout wachtwoord vanaf één machine binnen 5
  minuten; daarna met het juiste wachtwoord vanaf een ander toestel aanmelden en kijken of "Te veel pogingen"
  verschijnt.
- **Voorstel.** Een eigen limiet per IP (van de bezoeker, `x-forwarded-for` van Vercel) en per e-mailadres op
  `login` en `requestPasswordReset` (bv. in Postgres-tabel of Vercel KV/Upstash; nieuwe dependency of tabel →
  ADR en goedkeuring), oplopende vertraging per account; minimum 12 tekens (ASVS 2.1.1); Supabase "leaked
  password protection" en MFA (TOTP) voor backoffice overwegen; eventueel Supabase CAPTCHA (Turnstile).

### Middel

#### M1. Sessiekoekjes zonder `HttpOnly` en `Secure`, 400 dagen geldig, geen time-out

> **Opvolging (17 december 2026): koekjes opgelost in PR #124 (issue #107); maximale sessieduur opgelost in issue #128
> (ADR-0008).** Een sessie is in de app hoogstens **7 dagen na het aanmelden** bruikbaar: `getAuthState` vergelijkt het aanmeldmoment
> (`auth.sessions.created_at` van de sessie uit de geverifieerde claim `session_id`; niet `iat`, niet `amr[].timestamp`,
> zie ADR-0008) met de klok en stuurt een te oude sessie naar `/auth/session-expired`. Die route meldt de sessie af met
> `signOut({ scope: "local" })` bij Supabase, zodat het refresh token niet meer werkt (e2e-test:
> `e2e/session-max-age.spec.ts`), en toont op het aanmeldscherm "Je sessie is verlopen. Meld je opnieuw aan." Geen
> Supabase Pro nodig. **Rest-risico's:** (1) geen inactiviteitsgrens aan serverkant: binnen die 7 dagen blijft een sessie
> geldig zolang ze gebruikt wordt; (2) een al uitgegeven access token blijft tot een uur geldig na het intrekken; (3) faalt
> de afmelding bij Supabase (netwerk), dan verwijdert de app enkel de koekjes en blijft het refresh token leven (serverlog);
> (4) de afgedwongen afmelding staat als `session_expired` in het auditlogboek (ADR-0007, beslist door Jurgen 18/12/2026); faalt dat schrijven, dan wordt de sessie toch ingetrokken.
> (5) het intrekken gebeurt pas bij het eerstvolgende verzoek aan de app: wie enkel het refresh token heeft en de app niet aanroept, kan bij Supabase blijven verversen, ook na 7 dagen (toegang beperkt tot de Auth-API; RLS zonder policies weigert de rest; dichten kan enkel met Supabase Pro);
> De tekst hieronder is de oorspronkelijke bevinding.

- **Beschrijving.** `createServerClient` krijgt geen `cookieOptions` (`src/lib/supabase/server.ts:23-42`,
  `src/lib/supabase/proxy.ts:25-44`). `@supabase/ssr` 0.12.7 gebruikt dan `httpOnly: false`, `sameSite: "lax"`,
  `maxAge: 400 dagen` en geen `secure` (`node_modules/@supabase/ssr/dist/main/utils/constants.js`). De
  browserclient (`src/lib/supabase/browser.ts`) wordt nergens geïmporteerd, dus JavaScript hoeft de koekjes
  niet te lezen. Supabase refresh tokens verlopen standaard niet; er is geen idle- of absolute time-out in de code.
- **Impact.** Elke toekomstige XSS of kwaadaardige browserextensie kan access én refresh token stelen. Een
  verloren gsm of gedeelde pc blijft maanden aangemeld. Zonder `Secure` kan het koekje over `http://` gaan als
  HSTS ontbreekt (niet nagegaan).
- **Reproductie.** Aanmelden, in de DevTools-console `document.cookie` → `sb-…-auth-token` is zichtbaar.
- **Voorstel.** `cookieOptions: { httpOnly: true, secure: true (behalve localhost), sameSite: "lax" }` en een
  kortere `maxAge`; de ongebruikte `browser.ts` verwijderen of documenteren dat ze dan niet meer werkt.
  Supabase "time-box user sessions" en "inactivity timeout" instellen (Pro) of zelf een maximale
  sessieleeftijd controleren in `getAuthState` (bv. via `iat` van de sessie).

#### M2. Wachtwoord (en e-mail) wijzigen via de Supabase Auth-API zonder huidig wachtwoord

> **Opvolging (16 december 2026): grotendeels opgelost in issue #108 en #67; rest-risico in #162.** "Secure password
> change" staat nu aan (lokaal in `supabase/config.toml`, per klantproject in de README-checklist, stap 4) en de
> minimale wachtwoordlengte van Supabase is gelijk aan de onze (8, geen samenstellingseisen). Een sessie van meer dan
> 24 uur oud kan het wachtwoord daardoor niet meer rechtstreeks wijzigen, en een te kort wachtwoord wordt ook op die weg
> geweigerd; de uitnodigings- en herstelstroom blijven werken. **E-mail-achterdeur (gesloten):** zonder "Secure email
> change" volstond de link in de mail naar het _nieuwe_ adres om het adres te wijzigen; daarna gaf "Wachtwoord vergeten"
> op dat adres een verse sessie en een eigen wachtwoord zonder mailcode (bewezen met e2e-tests op de lokale Auth-server,
> met een verse en een verouderde sessie). Jurgen besliste (#67) "Secure email change" aan te zetten
> (`double_confirm_changes = true`, samen met "Confirm email" / `enable_confirmations = true`: zonder die laatste doet Auth lokaal in automatische bevestiging toch alles met één klik; lokaal en per klantproject): enkel bevestigen via het nieuwe adres wijzigt het adres
> niet meer (e2e-test, faalt als de instelling uit gaat); bevestigen beide adressen, dan wijzigt het adres. Andere sessies
> verliezen bij een wachtwoordwijziging hun refresh-token (een al uitgegeven access token blijft tot een uur geldig).
> **Rest-risico (gesloten in issue #162, 18 december 2026):** met een sessie jonger dan 24 uur kon het wachtwoord nog
> rechtstreeks gewijzigd worden zonder het oude. Nu staat `require_current_password = true` aan (lokaal in
> `supabase/config.toml`, per klantproject in de README-checklist): een wijziging zonder of met een fout
> `current_password` wordt geweigerd, met een verse én een verouderde sessie; met het juiste huidige wachtwoord lukt het
> (e2e-tests in `e2e/auth-api-password.spec.ts`; een sessie ouder dan 24 uur heeft daarnaast nog de mailcode nodig).
> Uitnodiging en "Wachtwoord vergeten" werken ongewijzigd (bestaande e2e-tests, volledige CI groen). Wat enkel lokaal
> bewezen is: de naam van het vinkje in het Supabase-dashboard en het effect in een echt project zijn niet nagekeken
> (README, stap 4). De tekst hieronder is de oorspronkelijke bevinding.

- **Beschrijving.** De README vraagt "Secure password change" **uit** te zetten (README:181-183). Wie een
  geldige sessie heeft, kan dan met de publishable key `PUT /auth/v1/user` aanroepen en het wachtwoord
  wijzigen, buiten de app om. Dat omzeilt: de minimumlengte van 8 (Supabase: 6), "andere sessies afmelden"
  (`set-password/actions.ts:124`) en de bewering in `set-password/actions.ts:39-40` dat dit niet kan zonder het
  oude wachtwoord te kennen. Ook het Auth-e-mailadres kan zo gewijzigd worden (erkend in
  `technicians/actions.ts`, commentaar bij `existingAuth`).
- **Beperking.** De publishable key en de Supabase-URL staan niet in de browserbestanden (buildproef), maar ze
  zijn per definitie niet geheim; beveiliging mag er niet op rusten.
- **Impact.** Een gestolen sessie (M1, verloren gsm) wordt een blijvende overname: de aanvaller zet een eigen
  wachtwoord, de echte gebruiker kan er niet meer in.
- **Reproductie (niet uitgevoerd, geen omgeving).** Met access token uit het koekje:
  `curl -X PUT $SUPABASE_URL/auth/v1/user -H "apikey: $PUBLISHABLE" -H "Authorization: Bearer $AT" -d '{"password":"123456"}'`.
- **Voorstel.** "Secure password change" aan laten en de uitnodigingsstroom laten werken met
  `reauthenticate`/nonce, of het wachtwoord van een uitgenodigde technieker server-side zetten met de admin-API
  (de app controleert dan zelf de staat). Supabase-minimumlengte in het dashboard gelijk zetten aan de app.

#### M3. Beveiligingsheaders ontbreken

> **Opvolging (11 december 2026): opgelost in issue #109.** Alle voorgestelde headers staan er nu (vast in
> `next.config.ts`, CSP en HSTS in `src/proxy.ts`), met aanvullend de `Cross-Origin-*`-headers, en `X-Powered-By` is weg.
> Afwijking van het voorstel: de CSP gebruikt geen nonces maar `script-src 'self' 'unsafe-inline'`, omdat nonces niet
> werken met `cacheComponents` (zie README, "Beveiligingsheaders"), en HSTS staat zonder `includeSubDomains`. De
> ZAP-regels van M3 staan op `FAIL`. De tekst hieronder is de oorspronkelijke bevinding.
>
> **Opvolging CSP-controle (19 december 2026): aanvaard risico, issue #127.** Een strenge CSP (nonce met
> `'strict-dynamic'`) is onderzocht en gemeten (spike-PR #190, niet gemerged): ze kan enkel door `cacheComponents` los te
> laten, wat elke pagina per verzoek laat renderen (lokaal TTFB van `/tasks` van ongeveer 17 ms naar ongeveer 150 ms).
> Jurgen koos de snelheid: `'unsafe-inline'` in `script-src` blijft en wordt als **aanvaard restrisico** vastgelegd in
> [ADR-0009](../adr/0009-strenge-csp.md) (status Verworpen). Gevolg: de CSP is geen tweede verdedigingslinie tegen XSS;
> de eerste verdediging blijft dat React alle uitvoer escapet. Status #127: afgehandeld, geen codewijziging.

- **Beschrijving.** `next.config.ts:7-18` zet enkel `Cache-Control` en `Referrer-Policy` voor `/auth/confirm`.
  Proef op de productiebuild (`/login`): geen `Content-Security-Policy`, `X-Frame-Options`/`frame-ancestors`,
  `X-Content-Type-Options`, `Permissions-Policy`, `Strict-Transport-Security`, wel `X-Powered-By: Next.js`.
- **Impact.** Geen tweede verdedigingslinie tegen XSS; de app kan in een andere site ingebed worden
  (clickjacking). `SameSite=Lax` beperkt clickjacking van aangemelde schermen (koekjes gaan niet mee in een
  cross-site iframe), maar het aanmeldscherm zelf kan wel ingebed worden.
- **Voorstel.** In `headers()` voor `/:path*`: `Content-Security-Policy` (minstens `frame-ancestors 'none';
base-uri 'self'; form-action 'self'; object-src 'none'`, later strikter met nonces), `X-Content-Type-Options:
nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/microfoon/geolocatie
  uit), `Strict-Transport-Security: max-age=63072000; includeSubDomains`, en `poweredByHeader: false`. Met een
  test die de headers van `next.config.ts` controleert.

#### M4. Geen beveiligingslogboek of audit trail

- **Beschrijving.** Aanmelden (gelukt/mislukt), weigeringen (`forbidden`), uitnodigen, uitschakelen,
  heractiveren, intrekken, exports en klantwijzigingen worden nergens vastgelegd met wie/wanneer. `customers`
  heeft geen `updated_by` (`drizzle/0001_tasks_and_customers.sql:3-15`), `profiles` geen `deactivated_by`
  (`0000_profiles.sql:2-12`). `updateCustomer` overschrijft zonder spoor (`customers/actions.ts:125-161`).
  Enkel Supabase houdt zijn eigen Auth-auditlog bij (niet nagegaan).
- **Impact.** Bij een incident (iemand exporteert alle klanten, schakelt een collega uit, past een klant aan)
  is niet te achterhalen wie het deed. GDPR-verantwoording (art. 5.2, 33) wordt moeilijk.
- **Voorstel.** Een tabel `audit_events` (actor, actie, object, tijd, IP) met RLS, gevuld vanuit de Server
  Actions en de export-route; geen persoonsgegevens in de details. (Nieuwe tabel → ADR.)

### Laag

#### L1. Autorisatie-guardtest mist `cancel-actions.ts` en `invoice-actions.ts`

> **Opvolging (16 december 2026): opgelost in PR #148 (issue #111).** De guardtest scant nu alle bestanden onder `src/` op `"use server"` (ook ingesprongen of inline in een functie) en weigert re-exports en exportlijsten in zulke bestanden. Bewezen met tijdelijke bestanden in `src/lib` (de test faalt) en met tests op een tijdelijke map.

- **Bewijs.** `src/app/route-authorization.test.ts:72-74` filtert op `/(^|[\\/])actions\.ts$/`; `node -e` met
  die regex geeft `false` voor `tasks/cancel-actions.ts` en `tasks/invoice-actions.ts`. Beide bestanden roepen
  wel `requireRole` aan (`cancel-actions.ts:64`, `invoice-actions.ts:74,155`) en hebben eigen tests
  (`cancel-task-action.test.ts:91`, `invoice-actions.test.ts:93-110`).
- **Impact.** Een nieuwe actie in zo'n bestand zonder rolcontrole zou de guard niet doen falen.
- **Voorstel.** Regex `/(^|[\\/-])actions\.ts$/` of alle `"use server"`-bestanden scannen.

#### L2. RLS-test is te smal; `anon`/`authenticated` hebben TRUNCATE-recht

- **Bewijs.** `src/db/rls.db.test.ts:14-24` controleert enkel `relrowsecurity` voor tabellen (`r`, `p`), niet
  dat er **geen policies** zijn, niet views/materialized views, niet de grants; `recovery_sessions` ontbreekt in
  de lijst van regel 49-51. Proef op een tijdelijke Postgres met Supabase-standaardgrants (stub, aanname): als
  `anon` en `authenticated` geven SELECT 0 rijen, INSERT een RLS-fout, UPDATE/DELETE 0 rijen, maar
  `TRUNCATE task_completions` **slaagt** (RLS geldt niet voor TRUNCATE).
- **Impact.** Via PostgREST is TRUNCATE niet aan te roepen, dus vandaag niet uitbuitbaar. Een latere
  `create policy … using (true)` of een view zou de test niet doen falen.
- **Voorstel.** Test uitbreiden: `pg_policy` leeg voor alle tabellen (of expliciete lijst), geen views in
  `public` zonder `security_invoker`, en een test die als `set role anon` / `authenticated` probeert te lezen en
  schrijven. `revoke truncate, references, trigger on all tables in schema public from anon, authenticated;`
  in een migratie (beveiligingsinstelling → goedkeuring).

#### L3. Eenmalige token in de URL (logs, geschiedenis)

- **Bewijs.** De mail linkt naar `/auth/confirm?token_hash=…&type=…` (`supabase/templates/*.html`). De pagina
  zet `no-store` en `no-referrer` (`next.config.ts:10-15`, `auth/confirm/page.tsx:10-14`), maar de URL komt in
  de request-logs van Vercel en in de browsergeschiedenis. Een mailscanner die de link opent, laat het token
  dus ongebruikt in de logs achter.
- **Impact.** Wie Vercel-logs kan lezen, kan binnen de geldigheid (standaard 1 u) een niet-gebruikte
  uitnodiging of herstellink overnemen. Beperkte groep (teamleden Vercel).
- **Voorstel.** Token via een fragment (`#token_hash=`) aanbieden en met het formulier posten, of de
  geldigheid kort houden; toegang tot Vercel-logs beperken.

#### L4. Applicatie verbindt met de database als `postgres`

- **Bewijs.** README:187-191 raadt de rol `postgres` aan (leesrecht op `auth.users` voor
  `findAuthUserByEmail`, `src/lib/technicians/auth-users.ts:22-34`). Die rol omzeilt RLS en kan alles.
- **Impact.** Geen tweede vangnet: één latere SQL-injectie of een gelekte `DATABASE_URL` geeft volledige controle,
  ook over `auth`.
- **Voorstel.** Een eigen rol met enkel DML op de app-tabellen en `select` op `auth.users(id, email,
raw_app_meta_data)`; migraties met een aparte rol.

#### L5. CI/CD-verharding

> **Opvolging (16 december 2026): gedeeltelijk opgelost in PR #148 (issue #111).** `persist-credentials: false` staat nu ook in de Semgrep-workflow. Nog open: het Semgrep-image op een digest vastzetten en `pnpm audit --audit-level moderate` (beslissing van Jurgen).

- `semgrep.yml:149` gebruikt `image: semgrep/semgrep` zonder versie of digest (mutable); dat image leest de code.
- `ci.yml:21,51,112` gebruikt `actions/checkout` zonder `persist-credentials: false` (token blijft in
  `.git/config`; rechten zijn wel `contents: read`).
- `ci.yml:36` `pnpm audit --audit-level high` laat moderate kwetsbaarheden door.
- De repository is publiek (`ci.yml:96`); Actions-logs zijn dan ook publiek. De workflows lekken vandaag niets
  (secrets enkel in environment `test` op `main`, `deploy-db.yml:45-49`; wachtwoord nooit afgedrukt,
  `deploy-db.yml:99`).
- **Voorstel.** Image op digest pinnen, `persist-credentials: false` overal, overwegen `--audit-level moderate`.

#### L6. Backoffice-gebruikers niet uit te schakelen in de app

> **Opvolging (16 december 2026): procedure beschreven in PR #148 (issue #111).** De README bevat het stappenplan "Een backoffice-gebruiker uitschakelen". De stappen zijn niet uitgeprobeerd op een Supabase-dashboard; een scherm in de applicatie ontbreekt nog, dus de bevinding blijft open als latere functie.

- **Bewijs.** Uitschakelen bestaat enkel voor techniekers (`src/lib/technicians/deactivate.ts`); een
  vertrekkende kantoormedewerker moet via het Supabase-dashboard geblokkeerd worden.
- **Voorstel.** Procedure in de README, later een functie.

#### L7. Geen verwijderfunctie voor klantgegevens

- **Bewijs.** Geen `delete` op `customers` in `src/` (enkel `recovery_sessions` en `profiles`); bewaartermijn
  is open vraag V15 (`docs/analysis/taakplanning.md:475`).
- **Impact.** Recht op wissen (GDPR art. 17) enkel via SQL.
- **Voorstel.** Na beslissing V15: anonimiseren van klanten zonder lopende facturatieplicht.

### Info

- **I1. Geen geheimen in de git-geschiedenis.** Alle 154 commits doorzocht (`git log --all -p`) op
  `sb_secret_`, `sb_publishable_`, JWT's, connection strings met wachtwoord, `*.supabase.co`, `ghp_`, `AKIA`,
  private keys en toegevoegde `.env`-bestanden. Enkel voorbeeld- en testwaarden gevonden (bv.
  `postgres:pw@…abcdefgh…` in tests, `planning-test.vercel.app` als voorbeeld in de README).
- **I2. Geen sleutels in de build.** Productiebuild met merktekenwaarden: `SUPABASE_SECRET_KEY`, het
  DB-wachtwoord, `SITE_URL`, `COMPANY_PHONE` en de seedwaarde staan nergens in `.next`; de publishable key en
  de Supabase-URL enkel in `.next/server`, niet in `.next/static` of de HTML. Geen sourcemaps in `static`.
- **I3. Dependencies.** `pnpm audit`: esbuild ≤0.24.2 (moderate, via `drizzle-kit`, dev) en minimatch
  (low, via `eslint-config-next`, dev). Geen runtime-kwetsbaarheden.
- **I4. Redirect-URL's in Supabase.** De sjablonen gebruiken `{{ .RedirectTo }}`. Wie de Auth-API rechtstreeks
  aanroept, kan `redirect_to` kiezen; Supabase aanvaardt enkel adressen uit de allow list. Staat daar een
  wildcard (bv. `https://*.vercel.app/**` voor previews), dan kan een aanvaller een echte herstelmail met een
  link naar zijn eigen site laten versturen en het token stelen. De README vraagt een exact adres (README:166-168);
  het dashboard is niet nagegaan.
- **I5. Positief, met test bewezen:** race conditions bij statusovergangen (`FOR UPDATE` + versie,
  `*.db.test.ts` incl. racetests, 351 db-tests groen op tijdelijke Postgres), uitschakelen tijdens een sessie
  (e2e `deactivate.spec.ts`), herstelsessie beperkt tot G2 (`session.test.ts`, `set-password/actions.test.ts`),
  host-header-injectie voorkomen met `SITE_URL` (`src/lib/site-url.ts`, `site-url.test.ts`).
- **I6. Testresultaten tijdens de audit.** `pnpm test`: 2610 geslaagd. `pnpm test:db` (tijdelijke Postgres 16
  met Supabase-stub): 351 geslaagd. `pnpm build`: geslaagd. E2E niet gedraaid (geen lokale Supabase).

## 5. Wat deze audit niet kon nagaan

| Onderwerp                                                                                                                                                                                                                                                                                                                                                | Waarom niet                                                                          | Wat nodig is                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Dynamische test tegen de echte omgeving (rate limits, cookies, headers achter Vercel, M2, H2)                                                                                                                                                                                                                                                            | Geen toegang tot de online testomgeving                                              | Een testaccount per rol en toestemming voor een beperkte pentest; of een staging-omgeving |
| Supabase-dashboard: sign-up uit, redirect-URL's (I4), "Secure password change", minimale wachtwoordlengte, leaked password protection, rate limits, sessie-time-box/inactiviteit, Email OTP expiration, "Enforce SSL" (H1), blootgestelde schema's van de Data API, OpenAPI-zichtbaarheid, Storage-buckets en hun policies, MFA, auditlog, back-ups/PITR | Instellingen staan niet in de repository (`supabase/config.toml` geldt enkel lokaal) | Schermafdrukken of export van de instellingen, of leestoegang tot het project             |
| Werkelijke grants op `public` in Supabase (L2)                                                                                                                                                                                                                                                                                                           | Proef gebruikte een stub met aangenomen standaardgrants                              | `\dp public.*` en `select * from pg_policy` op het echte project                          |
| Vercel: scope van omgevingsvariabelen (Production/Preview), Deployment Protection voor previews, HSTS, logbewaring en wie logs kan lezen, teamleden, uitgaande IP-adressen (H2)                                                                                                                                                                          | Geen toegang                                                                         | Leestoegang tot het Vercel-project                                                        |
| GitHub: branch protection op `main`, verplichte reviews, environment-protection van `test`, secret scanning, wie workflows mag starten                                                                                                                                                                                                                   | Instellingen buiten de repository                                                    | Leestoegang tot de repository-instellingen                                                |
| Mail: SPF/DKIM/DMARC, eigen SMTP (K6 open), gedrag van echte mailscanners op `/auth/confirm`                                                                                                                                                                                                                                                             | Geen SMTP en geen domein                                                             | Na keuze K6: test met de echte mailstroom                                                 |
| E2E-tests                                                                                                                                                                                                                                                                                                                                                | Vereisen lokale Supabase (Docker)                                                    | `supabase start` en `pnpm test:e2e`                                                       |
| Gedrag van Supabase Auth bij `getUser` na afmelden (3.3.1) en timing-enumeratie bij aanmelden                                                                                                                                                                                                                                                            | Vereist een draaiende Auth-server                                                    | Proef tegen lokale Supabase                                                               |
