# Technologiekeuzes

Status per keuze:

- **Beslist**: altijd volgen.
- **Voorstel**: volgen, tenzij Jurgen anders beslist.
- **Open**: nog niet gekozen. Agents kiezen dit niet zelf; vraag het aan Jurgen.

## Overzicht

| Laag                      | Keuze                                                                    | Status  |
| ------------------------- | ------------------------------------------------------------------------ | ------- |
| Taal                      | TypeScript, `strict` mode                                                | Beslist |
| Framework                 | Next.js met App Router                                                   | Beslist |
| Runtime                   | Node.js 26 LTS (zie richtlijn Runtime)                                   | Beslist |
| Package manager           | pnpm                                                                     | Beslist |
| Styling & UI-componenten  | Tailwind CSS + shadcn/ui                                                 | Beslist |
| Validatie van input       | Zod                                                                      | Beslist |
| Database                  | PostgreSQL via Supabase, EU-regio (Frankfurt)                            | Beslist |
| Database-toegang          | Drizzle ORM (schema en migraties in de repository)                       | Beslist |
| Authenticatie             | Supabase Auth                                                            | Beslist |
| Bestandsopslag            | Supabase Storage                                                         | Beslist |
| Hosting van de applicatie | Vercel, regio Frankfurt (`fra1`), zie ADR-0004                           | Beslist |
| Unit- en componenttests   | Vitest + Testing Library                                                 | Beslist |
| End-to-end tests          | Playwright                                                               | Beslist |
| Linting & formatting      | ESLint + Prettier                                                        | Beslist |
| CI/CD                     | GitHub Actions                                                           | Beslist |
| Beveiligingsscans         | Dependabot, Semgrep Community Edition, `pnpm audit`, gitleaks, OWASP ZAP | Beslist |

## Richtlijnen per laag

### Runtime

- Node.js 26 LTS, vastgelegd op één plaats per soort: `engines.node` (`26.x`) in `package.json`, `.nvmrc` en `node-version` in alle workflows onder `.github/workflows`. Deze moeten altijd gelijk blijven.
- `@types/node` volgt de runtime-major (`^26`). Dependabot stelt daarom geen major-update van `@types/node` voor; een major-sprong gebeurt samen met de runtime, in dezelfde pull request.
- Vercel volgt `engines.node` bij het bouwen en uitvoeren; er is geen aparte instelling in het Vercel-project nodig.

### TypeScript

- `strict: true`, geen `any` tenzij gemotiveerd in commentaar.
- Gedeelde types op één plaats; geen gedupliceerde definities.

### Next.js

- Server Components standaard; Client Components alleen waar interactie het vereist.
- Gegevens wijzigen via Server Actions of route handlers, nooit rechtstreeks vanuit de browser naar de database.
- Valideer alle input aan de serverkant met Zod, ook als er al validatie in het formulier zit.

### Dependencies

- Zo weinig mogelijk. Bestaat het al in de stack of in de standaardbibliotheek, voeg dan niets toe.
- Een nieuwe dependency vraagt goedkeuring (zie `CLAUDE.md`).

### Testen

- Elke functionele wijziging krijgt tests.
- Bedrijfslogica: unit tests (Vitest). Belangrijke gebruikersstromen: end-to-end tests (Playwright).
- Volumetest (zie README, "Volumetest", en `docs/quality/performance-2026-12.md`): een seed met 10 jaar data van een druk bedrijf
  (250 000 taken), een Vitest-test die `EXPLAIN (ANALYZE, BUFFERS)` draait op de zwaarste queries (geen sequentiële scan van een
  grote tabel waar een index hoort, tijd per query onder een ruime grens) en een Playwright-meting van de laadtijd. Geen extra
  dependency. Een nieuwe query die door een scherm met een lijst of een zoekopdracht gebruikt wordt, komt in de volumetest.
  Draait in een eigen workflow en is geen verplichte controle.

### Onderhoudbaarheid

Beslist door Jurgen op 21/12/2026. Geldt voor elk project en elke pull request; de reviewer toetst het.

- **Eén verantwoordelijkheid** per functie en per module. Doet iets twee dingen (bv. valideren én schrijven én mail
  sturen), splits het.
- **Afhankelijkheden in één richting**: UI-component, dan Server Action, dan domeinlogica in `src/lib`, dan database.
  Nooit omgekeerd: `src/lib` importeert niets uit `src/app` of uit een component.
- **Geen kopie** van meer dan 10 identieke regels in app-code (dat is ook ongeveer wat SonarQube als duplicaat meldt).
  Zoek eerst (grep) of een helper of component al bestaat; bestaat die niet, maak dan een gedeelde in plaats van te kopiëren.
- **Kleine functies** met namen die zeggen wat ze doen. Een functie van meer dan ongeveer 50 regels of met een cognitieve
  complexiteit boven 15 splits je op. De naam beschrijft wat de functie doet, zonder "en" of "of".
- **Geen dode of uitgecommentarieerde code.** Git bewaart de geschiedenis.
- **Commentaar legt het waarom uit**, niet het wat.
- **SOLID waar het zin heeft** in functionele React/TypeScript-code, vooral single responsibility en de richting van
  afhankelijkheden. Geen klassen of interfaces forceren om het patroon.

Meetinstrument: SonarQube Cloud, voorlopig **informatief** (zie "Informatieve tweede opinie" onder de CI-pipeline), voor
duplicatie en cognitieve complexiteit. Automatisch afdwingen via ESLint-grenzen volgt later, met grenzen op basis van
de meting hieronder. Grenzen worden enkel strenger, nooit soepeler. Zoiets in CI of lint zetten vraagt goedkeuring van Jurgen.

Meetdefinitie (reproduceerbaar via de API van sonarcloud.io; project `JurgenGeys_ClaudeProject-test1`, branch `main`):

- **Duplicatie in app-code**: `duplicated_lines_density` van het project
  (`api/measures/component?metricKeys=duplicated_lines_density`) = som van `duplicated_lines` gedeeld door som van
  `lines` over de bronbestanden (`api/measures/component_tree?qualifiers=FIL&strategy=all`; `.sonarcloud.properties`
  bepaalt welke bestanden bron zijn: alles behalve `docs/`, testbestanden en gegenereerde bestanden). Duplicatie in
  testbestanden rapporteert SonarQube Cloud niet; die wordt dus niet gemeten.
- **Cognitieve complexiteit**: metriek `cognitive_complexity`, een waarde **per bestand** (de som van de functies in
  dat bestand; geen waarde per functie), uit dezelfde `component_tree`. Per functie is het signaal regel
  `typescript:S3776` (functie boven 15; `api/issues/search?rules=typescript:S3776`).

**Nulmeting op `main`, commit `9e22d11`, 21/12/2026** (analyse van 13:12 UTC; 290 bronbestanden, 231 testbestanden):

- Duplicatie: **1,4 %** (461 van 33 741 regels). Alle gedupliceerde regels zitten in `src/` (2,1 % van de
  21 934 regels daar).
- Issues `typescript:S3776` (functies boven 15): **0**. Code smells: 1.
- Top 5 cognitieve complexiteit per bestand: `src/app/(backoffice)/technicians/actions.ts` 108 (588 regels code, issue
  #209); `scripts/seed-backoffice.mts` 82; `src/app/set-password/actions.ts` 56;
  `src/app/(backoffice)/tasks/actions.ts` 54; `src/app/(backoffice)/tasks/customer-picker.tsx` 48.

### Database en authenticatie (zie ADR-0002)

- Data lezen en schrijven enkel via Drizzle, vanuit server-code. `supabase-js` in de browser enkel voor inloggen, uitloggen en sessiebeheer.
- **Row Level Security staat aan op elke tabel**, in dezelfde migratie die de tabel aanmaakt.
- Een view in `public` wordt gemaakt met `security_invoker = true`, anders omzeilt ze RLS (een view draait met de rechten van haar eigenaar). Een materialized view hoort niet in `public`. De databasetest `src/db/rls.db.test.ts` controleert dit.
- Autorisatie (wie mag wat) wordt in elke Server Action gecontroleerd en getest; RLS is een tweede vangnet.
- Schemawijzigingen enkel via Drizzle-migraties in de repository, nooit manueel in het Supabase-dashboard.
- De service role key enkel server-side; nooit in client-code of in een `NEXT_PUBLIC_`-variabele.
- Geen eigen loginsysteem: gebruikers en wachtwoorden via Supabase Auth.
- Verbindingen: elke serverless-instantie opent een eigen pool, dus de pool is klein en begrensd (`DATABASE_POOL_OPTIONS` in
  `src/db/client.ts`: hoogstens 5 verbindingen per instantie, een inactieve verbinding sluit na 20 seconden). Zonder grens
  kan een piek aan instanties de verbindingslimiet van Supabase opgebruiken; de database zelf heeft ruim voldoende aan weinig
  verbindingen. De limiet van het abonnement (transaction pooler) controleer je in het Supabase-dashboard.
- Bovengrenzen op lijsten: het takenoverzicht toont hoogstens 2 000 taken (`MAX_OVERVIEW_ROWS`), een CSV-export hoogstens
  20 000 rijen (`MAX_EXPORT_ROWS`). Boven de grens volgt een melding, geen stil afgekapt resultaat.
- Ook de rechtstreekse weg naar de Auth-API volgt onze wachtwoordregels: in elk Supabase-project staat "Secure password
  change" aan en is de minimale wachtwoordlengte gelijk aan `PASSWORD_MIN_LENGTH` (12 tekens, ASVS 2.1.1, beslist door Jurgen op
  21/12/2026, issue #203; zie de README-checklist; lokaal in `supabase/config.toml`). Bestaande wachtwoorden die korter
  zijn blijven bruikbaar om aan te melden: Supabase controleert de lengte enkel bij instellen of wijzigen.
- In elk Supabase-project staan ook "Confirm email" en "Secure email change" aan (beslist door Jurgen, issue #67): een nieuw e-mailadres
  moet door het oude én het nieuwe adres bevestigd worden, anders is "adres wijzigen, dan wachtwoord vergeten" een
  achterdeur voor een gestolen sessie. Ook "Require current password" staat aan (issue #162): een wachtwoordwijziging via
  de Auth-API vraagt het huidige wachtwoord.
- Maximale sessieduur: 7 dagen vanaf het aanmelden, afgedwongen in de app bij het eerstvolgende verzoek (`getAuthState`, `auth.sessions.created_at`) en met `signOut({ scope: "local" })` bij Supabase ingetrokken (beslist door Jurgen, 17/12/2026, ADR-0008, issue #128). Geen Supabase Pro-instellingen ("time-box", "inactivity timeout") nodig of aanwezig; de duur staat op één plaats (`src/lib/auth/session-age.ts`).
- Elke klant krijgt een eigen Supabase-project.

### Beveiliging

- Volg de OWASP Top 10 als minimumniveau.
- De CSP houdt `'unsafe-inline'` in `script-src` (en `style-src`) en is dus geen tweede verdedigingslinie tegen XSS. Dat is een
  **aanvaard risico** (beslist door Jurgen, 19/12/2026, ADR-0009, issue #127): `cacheComponents` en de statische schil blijven
  aan voor de snelheid. Een strenge CSP met nonce vraagt `cacheComponents` los te laten en is verworpen; geen nonce-aanpak
  invoeren en de CSP niet versoepelen of verstrengen zonder goedkeuring van Jurgen.
- Geen secrets in code. Configuratie via environment variables.
- Persoonsgegevens van klanten van de KMO enkel opslaan als het nodig is, en in de EU.

### CI-pipeline (elke pull request)

1. Lint en formatting
2. Typecheck
3. Unit tests, met codedekking (drempel in `vitest.config.mts`; rapport als artifact)
4. End-to-end tests
5. Beveiligingsscan van dependencies (`pnpm audit`) en code (Semgrep)
6. Geheimenscan op de volledige git-geschiedenis (gitleaks, binary met gecontroleerde checksum;
   uitzonderingen enkel in `.gitleaks.toml`, elk met motivatie)
7. DAST: passieve OWASP ZAP-scan van de draaiende applicatie, bezocht door een browser (publiek, als
   backoffice en als technieker; uitzonderingen enkel in `.zap/rules.tsv`, elk met motivatie). De workflow start op elke
   pull request, maar de job slaat de scan zelf over (en slaagt) als alle gewijzigde bestanden zeker irrelevant zijn
   (docs, markdown, andere workflows; elk ander bestand scant); altijd een scan op `main` en wekelijks. De job is bedoeld als verplichte controle op `main` (in te stellen door Jurgen).
8. Het opstarten van de lokale Supabase in CI (`scripts/ci/start-supabase.sh`) wordt bij een fout één keer herhaald;
   tests worden nooit herhaald.

Daarnaast draait elke ochtend een geplande scan op `main` (`pnpm audit` en de geheimenscan), zodat
nieuwe kwetsbaarheden ook opduiken als er niets gemerged wordt.

Semgrep Community Edition wordt gebruikt in plaats van CodeQL: GitHub code scanning
is op private repositories enkel beschikbaar met het betalende GitHub Code Security.
Een Semgrep-bevinding blokkeert de pull request. Een vals positief wordt enkel
genegeerd met een `nosemgrep`-commentaar en een motivatie, na goedkeuring van Jurgen.

Een pull request met een falende stap wordt niet gemerged.

### Informatieve tweede opinie (geen verplichte check)

Naast de verplichte scans lopen twee gratis tools mee als tweede mening. Ze blokkeren niets en zijn geen
verplichte status check:

- **SonarQube Cloud** (gratis) met automatische analyse; instellingen in `.sonarcloud.properties` (alles wordt geanalyseerd,
  ook `.github/`, `.zap/` en de configbestanden in de root; `*.test.*`, `e2e/` en `zap/` tellen als test; `docs/**` met de
  HTML-mockups wordt niet geanalyseerd). Testdekking importeren kan niet met
  automatische analyse: daarvoor is een analyse in CI nodig (nieuwe stap in CI-configuratie, dus eerst goedkeuring
  van Jurgen). Dekking wordt dus niet getoond in SonarQube; de tests zelf blijven de bron.
- **Aikido** (gratis).

Een agent beoordeelt elke bevinding van deze tools. Het wordt een issue (en een fix), of een gemotiveerd vals
alarm: de motivatie staat in de pull request of het issue. Een vals alarm in SonarQube Cloud kan enkel Jurgen in de
SonarQube-UI als "false positive" markeren; agents doen dat niet.

## Open beslissingen

Geen open keuzes in dit overzicht. (Hosting is beslist door Jurgen op 26/11/2026: zie ADR-0004.)
