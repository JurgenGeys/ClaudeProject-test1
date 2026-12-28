# ClaudeProject-test1

Oefenproject voor een agentic ontwikkelomgeving met Claude Code.
Projectregels voor de agents: [`CLAUDE.md`](CLAUDE.md). Technologiekeuzes: [`docs/tech-stack.md`](docs/tech-stack.md).

## Lokaal opstarten

Eenmalig nodig: [Node.js](https://nodejs.org) 26 (LTS; vastgelegd in `.nvmrc` en `engines` in `package.json`, bv. `nvm use`) en pnpm (`corepack enable`).

```bash
pnpm install      # dependencies installeren
pnpm dev          # applicatie starten op http://localhost:3000
```

## Controles

| Commando               | Wat het doet                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm lint`            | ESLint en Prettier (formatting)                                                                   |
| `pnpm format`          | Formatting automatisch rechtzetten                                                                |
| `pnpm typecheck`       | TypeScript-controle                                                                               |
| `pnpm test`            | Unit- en componenttests (Vitest)                                                                  |
| `pnpm test:coverage`   | Idem, met codedekking en drempels (rapport in `coverage/`)                                        |
| `pnpm test:db`         | Databasetests (Vitest) tegen de lokale Supabase; zie [Database](#database)                        |
| `pnpm test:e2e`        | End-to-end-tests (Playwright) tegen de lokale Supabase; zie [End-to-end tests](#end-to-end-tests) |
| `pnpm volume:seed`     | Verzonnen data in de grootte van een druk bedrijf (250 000 taken); zie [Volumetest](#volumetest)  |
| `pnpm test:volume`     | Volumetest van de zwaarste queries (EXPLAIN ANALYZE); zie [Volumetest](#volumetest)               |
| `pnpm test:e2e:volume` | Laadtijd van de pagina's in een echte browser op die data; zie [Volumetest](#volumetest)          |

Dezelfde controles draaien automatisch bij elke pull request (`.github/workflows/`; DAST: zie hieronder).

## Werkwijze en kwaliteit

Elk project met deze aanpak volgt dezelfde kwaliteitsstappen; ze zijn vastgelegd in de agents en skills, niet in
het geheugen van iemand.

| Wat                       | Waar                                        | Wanneer                                                                |
| ------------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| Reviewer met checklist    | `.claude/agents/reviewer.md`                | bij elke pull request                                                  |
| Tester met checklist      | `.claude/agents/tester.md`                  | na elke feature                                                        |
| Beveiligingsaudit         | `.claude/agents/security-auditor.md`        | vóór de eerste klantlevering, na grote wijzigingen, minstens jaarlijks |
| Skill `security-review`   | `.claude/skills/security-review/SKILL.md`   | PR of hele toepassing beveiligingsmatig beoordelen                     |
| Skill `quality-report`    | `.claude/skills/quality-report/SKILL.md`    | kwaliteitsrapport met bewijs per punt                                  |
| Skill `new-project-setup` | `.claude/skills/new-project-setup/SKILL.md` | checklist bij de start van een nieuw klantproject                      |
| Sjablonen                 | `docs/quality/templates/`                   | auditrapport, kwaliteitsrapport, beveiligingsparagraaf voor een ADR    |

Open punten uit reviews, audits en het bouwen worden meteen een GitHub-issue met het label `opvolgpunt`. Een
pull request is klaar als lint, typecheck en tests slagen, de zes verplichte controles (hieronder) groen zijn en de
reviewer goedkeurt. Dashboardinstellingen (GitHub, Supabase, Vercel) wijzigt Jurgen zelf; de agents maken enkel de
lijst en controleren wat in de repository staat.

## CI en beveiligingscontroles

Elke pull request en elke push naar `main` doorloopt (`.github/workflows/`):

| Controle                  | Workflow           | Wat het bewijst                                                                                                                                        |
| ------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lint, typecheck, tests    | `ci.yml`           | De code is netjes, typeert en de unit-tests slagen. Daarbij wordt de **codedekking** gemeten (zie hieronder).                                          |
| `pnpm audit`              | `ci.yml`           | Geen bekende kwetsbaarheden (high of hoger) in de dependencies.                                                                                        |
| End-to-end, databasetests | `ci.yml`           | De gebruikersstromen en de database (RLS, triggers) werken tegen een echte lokale Supabase.                                                            |
| Semgrep                   | `semgrep.yml`      | Statische codescan (OWASP Top 10, TypeScript, React, secrets).                                                                                         |
| Geheimenscan (gitleaks)   | `secrets-scan.yml` | Geen sleutels, tokens of wachtwoorden in de **volledige git-geschiedenis**.                                                                            |
| DAST (OWASP ZAP)          | `dast.yml`         | Passieve scan van de draaiende applicatie, publiek en achter de login (de hoofdpagina's, zie hieronder): geen meldingen buiten wat bewust aanvaard is. |

**Codedekking.** `pnpm test:coverage` meet de dekking van `src/` en `scripts/` (v8) en faalt onder de drempels in
`vitest.config.mts`. Meting van 6 december 2026: statements 86,62 %, branches 85,65 %, functions 87,76 %,
lines 86,43 %; de drempels staan er net onder (85 / 84 / 86 / 85) zodat de dekking niet ongemerkt zakt. Verhoog ze
als de dekking stijgt; verlaag ze nooit om een build te laten slagen. Het HTML-rapport staat als artifact
`coverage-report` bij de run (7 dagen).

**Geheimenscan.** Gebruikt de gitleaks-binary (vaste versie, SHA-256 gecontroleerd) in plaats van `gitleaks-action`,
dat voor repositories van een organisatie een licentiesleutel vraagt. Een vondst blokkeert; de samenvatting van de
run toont regel, bestand, regelnummer en commit, nooit de waarde. Een gevonden geheim is publiek zodra het gepusht
is: eerst roteren, dan pas de geschiedenis opruimen. `.gitleaks.toml` bevat enkel bewuste valse positieven, elk met
motivatie (nu: de verzonnen testwachtwoorden van de e2e-gebruikers in de lokale Supabase). De versie staat in de
workflow en wordt niet door Dependabot bijgewerkt.

**DAST.** `dast.yml` start dezelfde omgeving als de e2e-job (lokale Supabase, migraties, `pnpm build && pnpm start`) en
draait OWASP ZAP als passieve scanner. Dat betekent dat ZAP alle antwoorden inspecteert en geen aanvallen verstuurt: de
scan vindt dus geen SQL-injectie of XSS, enkel zichtbare problemen zoals ontbrekende headers, cookievlaggen en
informatielekken. Een echte browser (Playwright, `zap/browse.spec.ts`) meldt de testgebruikers aan en opent de
hoofdpagina's: publiek (`/login`, `/forgot-password`, een onbekend adres met doorverwijzing naar de login), als
backoffice-gebruiker (`/tasks`, `/tasks/new`, `/tasks/export`, `/tasks/calendar/settings`, `/customers`, `/customers/new`, `/technicians`, een onbekend
adres en een onbestaande taak) en als technieker (`/my-tasks`). Al dat verkeer loopt via ZAP. De test faalt als een
pagina niet antwoordt zoals verwacht (status, geen doorverwijzing naar de login), en een tweede controle faalt als ZAP een
adres dat de browser opende nooit zag. Het is dus bewezen dat de pagina's achter de login gescand zijn. Pagina's die een
bestaande taak, klant of ander record nodig hebben (detail- en bewerkschermen) worden niet geopend: de scan draait op een
lege database. Dat is een beperking.

De image ligt vast (versie en digest), maar ZAP werkt zijn scanregels (add-ons) bij elke start bij: dezelfde code kan op
een andere dag een nieuwe melding geven. Triëer zo'n melding in `.zap/rules.tsv` (aanvaarden met motivatie) of los ze op.
Dat bestand heeft per regel vier kolommen (regel-id, actie `IGNORE`/`INFO`/`WARN`/`FAIL`, een selector, beschrijving).
De selector is `-`, een regex op de parameter of het adres, of `name=<regex>` / `alertRef=<regex>` om een variant van
een regel aan te wijzen (ZAP meldt alle varianten van regel 10055 met dezelfde parameter). Een regel-id mag op meer dan
een lijn staan; wat bij geen enkele selector past, faalt alsnog (het formaat staat bovenaan het bestand). Het bestand wordt bij elke run
gevalideerd. Het script `.zap/check-findings.sh` doet de controle op de meldingen die rechtstreeks uit de ZAP-API komen (de gegenereerde rapporten tonen maar enkele adressen per regel) en faalt ook als de invoer geen lijst van meldingen is, als ZAP voor de site geen enkele melding geeft (een lege scan is geen schone scan: bv. scanregels die niet laden), en als een selector `name=` of `alertRef=` niet verankerd is (`^…$`). Een controle faalt als de melding "CSP ontbreekt" (10038) op een geopende HTML-pagina staat, en een aparte stap
controleert rechtstreeks met `curl` dat de headers op een pagina, een statisch bestand en een onbekend adres staan. Een
melding die niet aanvaard is, laat de job falen. Op `FAIL` staan de cookie zonder `HttpOnly` (10010, auditbevinding M1,
issue #107, opgelost) en de regels voor de beveiligingsheaders en `X-Powered-By` (M3, issue #109): verdwijnt een header of
de `HttpOnly`-vlag, dan faalt de scan. Aanvaard (`INFO`, zichtbaar maar niet blokkerend) zijn enkel nog de ontbrekende
anti-CSRF-tokens bij Server Actions en GET-formulieren (10202) en precies twee varianten van regel 10055: "CSP:
script-src unsafe-inline" en "CSP: style-src unsafe-inline" (zie hieronder en issue #127); elke andere 10055-variant
(wildcard, `unsafe-eval`, ontbrekende of foute instelling) laat de job falen. Regels 10019 en 10112 staan op `IGNORE`
(motivatie in het bestand). Een onbestaande taak geeft 200 in plaats van 404: een aanvaard risico (ADR-0010, issue
#114 gesloten); de browsertest legt dat gedrag vast en faalt als het verandert.

De meldingen staan als artifact `zap-report` (14 dagen), enkel met een vaste lijst velden (adres, parameter, regel, risico):
zonder `evidence`, `other`, `attack` en request- of responsegegevens, omdat die een sessietoken kunnen bevatten. De samenvatting van de run
toont per melding de parameter (bv. de cookienaam) en de adressen. Op een pull request draait de job (circa 10 minuten)
enkel als er iets anders dan documentatie wijzigt (zie hieronder); altijd op `main`; wekelijks; en handmatig via "Run workflow".

**De ZAP-scan start altijd, en slaat zichzelf soms over.** `dast.yml` start op elke pull request en elke push naar `main`
(geen padfilter op de trigger). De job "OWASP ZAP passive scan" bepaalt in zijn eerste stap
(`scripts/ci/dast-relevant.sh`, met `git diff --name-only`) of de scan nodig is. Enkel op een pull request en enkel als
**alle** gewijzigde bestanden op een korte lijst staan die de scan zeker niet raakt (`docs/`, markdown buiten `src/` en `e2e/`,
`.claude/`, `LICENSE`, issue-templates, andere workflows dan `dast.yml` en `ci.yml`), worden de volgende stappen
overgeslagen: de job meldt dan "scan overgeslagen: geen relevante wijzigingen" (met de bestandslijst in de samenvatting) en slaagt.
Elk ander bestand, een onbekende basiscommit, een push naar `main`, de wekelijkse run en "Run workflow" betekenen: scannen.
De job zelf wordt nooit overgeslagen en rapporteert dus altijd een resultaat. Een padfilter op de trigger zou een verplichte
controle op "Expected - waiting for status" laten staan, omdat de workflow dan niet start en er nooit een resultaat komt.

**Opstart van de testdatabase.** `supabase start` (e2e, databasetests en DAST) gebeurt via `scripts/ci/start-supabase.sh`.
Faalt het opstarten (bv. een image die niet binnenkomt), dan ruimt het script op (`supabase stop --no-backup`,
`docker network prune`) en probeert het **één keer** opnieuw. Enkel het opstarten wordt herhaald, nooit tests. Faalt het
een tweede keer, dan faalt de job met de laatste 40 regels van het log. Vóór de start reserveert het script de poorten
54320-54329 in de kernel (`ip_local_reserved_ports`, enkel met sudo zonder wachtwoord) zodat het systeem ze niet aan een
uitgaande verbinding geeft, en vóór de herpoging logt het wie de poorten vasthoudt.

**Controles en verplichte controles.** De namen hieronder zijn de exacte namen van de jobs in GitHub:
"Lint, typecheck, unit tests, audit", "End-to-end tests", "Security scan (Semgrep)", "Secret scan (gitleaks)",
"Database tests" en "OWASP ZAP passive scan". Deze zes horen de verplichte controles op `main` te zijn; "OWASP ZAP passive scan" **is pas verplicht** nadat
Jurgen hem toevoegt aan de regel (stappen hieronder). Controleer in de regel "main beschermen" of de andere vijf er staan.

Na het mergen van de pull request die dit invoert:

1. Laat `dast.yml` minstens één keer draaien (de merge zelf start een run op `main`); GitHub toont een controle pas in de
   keuzelijst nadat hij bestaat.
2. GitHub, **Settings**, **Rules**, **Rulesets**, **main beschermen**, **Edit**.
3. **Require status checks to pass**, **Add checks**, kies "OWASP ZAP passive scan" (bron: GitHub Actions), **Save**.
4. Open pull requests hebben een nieuwe run nodig (push of "Re-run") voordat de controle voor hen bestaat.

**Offline (service worker, ADR-0013).** `public/sw.js` bewaart enkel de statische schil `/offline`, de bestanden onder
`/_next/static/`, het manifest en de iconen; nooit pagina's of gegevens van een aangemelde gebruiker. Enkel techniekers
krijgen hem, niet in Safari op een iPhone en niet met `pnpm dev`: probeer offline dus met `pnpm build && pnpm start`.
`sw.js` krijgt zijn eigen CSP en `Cache-Control: no-cache` uit `next.config.ts`. `pnpm typecheck` controleert het apart
met `tsconfig.sw.json`. Naam en icoon op het beginscherm zijn tijdelijk (tot de huisstijl, #227) en komen uit
`NEXT_PUBLIC_COMPANY_NAME`. De schil `/offline` toont T1 en T2 (enkel lezen)
uit de versleutelde kopie op de gsm.
Op zo'n toestel werkt de app de versleutelde kopie van de eigen taken in IndexedDB bij: bij het openen van een pagina,
bij terugkeer, als de verbinding terug is, na een oppikking en elke 5 minuten; de vervaldatum wordt elke minuut nagekeken.
Uitloggen wist de kopie, ook zonder verbinding. Wat er bewaard wordt, hoe lang, en wat dat niet beschermt:
[privacy](docs/quality/privacy-offline.md). Op echte toestellen is dit nog niet nagekeken:
[toestelchecklist](docs/quality/toestelchecklist-offline.md), vóór de eerste klantlevering.

**Beveiligingsheaders.** Antwoorden van de toepassing krijgen (audit M3, issue #109): `Content-Security-Policy`,
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy` (camera, microfoon, locatie, betalen, usb enz. uit; de app gebruikt ze niet),
`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` en
`Cross-Origin-Embedder-Policy: credentialless` (de app heeft geen cross-origin isolation nodig; `credentialless` blokkeert
later ingebedde bronnen van andere sites niet), en geen `X-Powered-By`. `Strict-Transport-Security` (twee jaar, zonder
`includeSubDomains`: de app beheert de andere subdomeinen van het domein van de klant niet) komt er enkel bij in een
productiebuild over https; lokaal over http niet. Na de eerste deploy moet gecontroleerd worden of de host (Vercel) zelf
ook HSTS zet, want dan staat de header dubbel. De vaste headers staan in `next.config.ts` (zo ook op `/_next/static`),
de CSP en HSTS in `src/proxy.ts`; de waarden staan in `src/lib/security-headers.ts`. De CSP hangt van de omgeving af
(enkel `'unsafe-eval'` in `next dev`), niet van een URL. Statische bestanden krijgen de vaste headers maar geen CSP: die
geldt voor het document dat ze laadt, niet voor het bestand zelf.

_Wat de CSP wel beschermt:_ tegen inbedden van de app in een frame van een andere site (clickjacking,
`frame-ancestors 'none'`); tegen scripts, stijlbestanden en plugins van andere sites (`script-src 'self'`,
`object-src 'none'`); tegen `fetch`/XHR naar andere sites (`connect-src 'self'`: de browser praat enkel met de app zelf,
nooit rechtstreeks met Supabase, alles loopt via Server Actions); tegen misbruik van `<base>` (`base-uri 'self'`); en
tegen formulieren die naar een andere site posten (`form-action 'self'`). _Wat ze niet beschermt:_ `script-src` en
`style-src` bevatten `'unsafe-inline'`. Een ingespoten inline script wordt dus niet geblokkeerd: het kan de pagina nog
laten navigeren (en zo gegevens in een adres naar een andere site sturen) of, als de ingelogde gebruiker, Server Actions
aanroepen. De CSP is dus geen tweede verdedigingslinie tegen XSS. De eerste verdediging blijft dat React alle uitvoer
escapet (en dat de app geen `dangerouslySetInnerHTML` gebruikt).

_Waarom `'unsafe-inline'`._ Scripts: Next.js start React met inline scripts, en de nonce-aanpak uit de
Next.js-documentatie werkt niet samen met `cacheComponents` (de statische schil wordt gebouwd zonder verzoek, dus zonder
nonce; geprobeerd: geen enkele pagina werd interactief). Hashes kunnen niet, want de inhoud van die scripts verschilt per
verzoek. Stijlen: `react-remove-scroll` (onder elke Radix-dialoog, 9 dialogen) zet bij het openen een `<style>` in de
pagina met een inhoud die niet vastligt; zonder `'unsafe-inline'` in `style-src` zou dat in productie geblokkeerd
worden. Naast het al toegelaten inline script is het extra risico van inline stijlen verwaarloosbaar. Dit is een
beslissing van Jurgen: een strengere CSP is uitgezocht en verworpen om de snelheid te behouden, het
restrisico is aanvaard ([ADR-0009](docs/adr/0009-strenge-csp.md),
[issue #127](https://github.com/JurgenGeys/ClaudeProject-test1/issues/127)). ZAP meldt dit als "CSP: script-src
unsafe-inline" en "CSP: style-src unsafe-inline" (regel 10055); precies die twee staan gemotiveerd in `.zap/rules.tsv`.

_Zod zonder JIT._ Zod test bij het maken van een schema of `eval` mag (`new Function("")`); onder deze CSP meldt de
browser daar een schending van, ook al wordt de fout opgevangen. Daarom importeert alle productiecode `z` uit
`src/lib/zod.ts`, dat Zod met `jitless` instelt (alleen een snelheidsoptimalisatie valt weg; een ESLint-regel (`no-restricted-imports`, ook voor
re-exports en dynamische imports) verbiedt rechtstreeks importeren uit `zod`). De gedeelde e2e-testfunctie vond dit.

_Tests._ Een gedeelde testfunctie (`e2e/support/test.ts`, door elke e2e-spec gebruikt) laat een test falen als de browser
een CSP-schending meldt (`securitypolicyviolation`) of een verzoek weigert door een antwoordheader
(`ERR_BLOCKED_BY_RESPONSE`); vlak voor de controle wacht ze kort op de laatste meldingen. Een tweede apparaat is de fixture
`newContext` van diezelfde testfunctie (ook bewaakt en gecontroleerd bij het einde van de test). ESLint verbiedt in `e2e/`
het importeren van `test` uit `@playwright/test` en `browser.newContext()` / `browser.newPage()`, zodat de bewaking niet
ongemerkt kan ontbreken. `e2e/security-headers.spec.ts` controleert de headers per soort adres (pagina, ingelogde
pagina, statisch bestand, CSV-download, redirect, echte 404, uitnodigingslink) en opent een modale dialoog.

**Dagelijkse scan.** `scheduled-audit.yml` draait elke ochtend `pnpm audit --audit-level high`, en `secrets-scan.yml`
draait elke ochtend de geheimenscan, allebei op `main`. Zo duiken nieuwe kwetsbaarheden ook op als er een week niets
gemerged wordt. Bij een vondst faalt de run en staat er een duidelijke samenvatting in de run (zonder geheimen).
GitHub stuurt een e-mail naar de persoon die de cron-regel in de workflow het laatst wijzigde als een geplande run
mislukt; controleer dat e-mailmeldingen voor Actions aan staan (GitHub > Settings > Notifications > Actions). Let op:
GitHub zet geplande workflows uit na 60 dagen zonder activiteit in de repository.

## Database

De database is PostgreSQL via Supabase; de applicatie leest en schrijft enkel via Drizzle (zie
[ADR-0002](docs/adr/0002-database-supabase-drizzle.md)). Schema en migraties staan in `src/db/schema/` en `drizzle/`.

Lokaal werken met een eigen Supabase vraagt [Docker](https://docs.docker.com/get-docker/) en de
[Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) (geen npm-dependency):

```bash
cp .env.example .env.local   # vul DATABASE_URL in; lokaal: postgresql://postgres:postgres@127.0.0.1:54322/postgres
supabase start               # lokale database, auth en testmailbox (configuratie: supabase/config.toml)
pnpm db:generate             # na een schemawijziging: migratie genereren in drizzle/
pnpm db:migrate              # migraties toepassen
pnpm test:db                 # databasetests, o.a. "elke tabel in public heeft Row Level Security aan"
supabase stop                # lokale Supabase stoppen
```

### Omgevingsvariabelen

Zie `.env.example`; de waarden komen in `.env.local` (nooit committen). Lokaal toont `supabase status -o env` de sleutels.

| Variabele                              | Waarvoor                                                                                                                                | Waar zichtbaar |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `DATABASE_URL`                         | Verbinding voor Drizzle en `pnpm db:migrate` (zie hieronder)                                                                            | Enkel server   |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL van het Supabase-project                                                                                                            | Ook browser    |
| `SITE_URL`                             | Publiek adres van de toepassing; de link in de uitnodigingsmail wordt hieruit gebouwd                                                   | Enkel server   |
| `NEXT_PUBLIC_COMPANY_NAME`             | Naam van het bedrijf van de klant, boven de titel op het aanmeldscherm (leeg = geen naam)                                               | Ook browser    |
| `COMPANY_PHONE`                        | Telefoonnummer van het kantoor van de klant, voor "Bel kantoor op …" bij de technieker (leeg of ongeldig = die zinnen verschijnen niet) | Enkel server   |
| `INVOICING_START_DATE`                 | Eerste dag van het werk dat via factuurvoorstellen gefactureerd wordt, `JJJJ-MM-DD` (leeg of ongeldig = facturatie uit)                 | Enkel server   |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publieke sleutel, enkel voor aanmelden en sessies                                                                                       | Ook browser    |
| `SUPABASE_SECRET_KEY`                  | Geheime sleutel (omzeilt alle beveiliging per rij): enkel server en scripts                                                             | Enkel server   |
| `SEED_BACKOFFICE_PASSWORD`             | Optioneel: wachtwoord voor de eerste backoffice-gebruiker (min. 12 tekens)                                                              | Enkel script   |

### Versleutelde databaseverbinding

Elke verbinding met een database die niet lokaal is (alles behalve `localhost`, `127.0.0.1` en `::1`) wordt altijd
versleuteld met TLS **en gecontroleerd** (`verify-full`): in de applicatie, in `pnpm db:migrate` (drizzle-kit) en in het
seed-script. De driver controleert dan dat het certificaat van de server van Supabase komt (het publieke CA-certificaat
"Supabase Root 2021 CA" zit ingebouwd in `src/db/supabase-ca.ts`) en dat het bij de servernaam in `DATABASE_URL` past.
`sslmode` in `DATABASE_URL` mag ontbreken of `require` zijn: dat betekent nu ook volledige controle, zodat **de connection
strings uit Supabase ongewijzigd blijven** en je in Vercel of GitHub niets hoeft aan te passen. De lokale Supabase en de
CI-runner (`127.0.0.1`) werken zonder TLS, zoals eerder.

- Een URL die TLS uitzet voor een niet-lokale database (`sslmode=disable`, `allow`, `prefer` of `ssl=false`) wordt
  geweigerd met een duidelijke fout; er is bewust geen schakelaar om dat toch toe te laten. Ook `sslrootcert` in de URL wordt geweigerd.
- Mislukt de controle, dan faalt de verbinding; er is geen terugval op een zwakkere controle. De betekenis van de
  foutcodes:

  | Foutcode                                                                                      | Betekenis                                                                                                              |
  | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
  | `SELF_SIGNED_CERT_IN_CHAIN`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `DEPTH_ZERO_SELF_SIGNED_CERT` | Het certificaat is niet door de ingebouwde Supabase-CA ondertekend. Controleer dat `DATABASE_URL` naar Supabase wijst. |
  | `ERR_TLS_CERT_ALTNAME_INVALID`                                                                | Het certificaat is niet geldig voor de host in `DATABASE_URL`. Neem de string uit Supabase over.                       |
  | `CERT_HAS_EXPIRED`                                                                            | Certificaat of systeemklok niet in orde; zie ADR-0006.                                                                 |

- Het ingebouwde certificaat verloopt op **26 april 2031**. Wat er bij een wissel van Supabase moet gebeuren, staat in
  [ADR-0006](docs/adr/0006-supabase-ca-meeleveren.md).
- De logica staat in `src/db/database-ssl.ts` (met unit tests in `src/db/database-ssl.test.ts` en een echte
  TLS-handshaketest in `src/db/database-tls.handshake.test.ts`).

### Gebruikers en rollen

Elke gebruiker bestaat in Supabase Auth (login) en heeft een rij in `profiles` (rol `backoffice` of
`technician`, naam, actief of uitgeschakeld). Er is geen scherm om backoffice-gebruikers toe te voegen;
de eerste (zaakvoerder of backoffice-medewerker) maak je eenmalig aan na `pnpm db:migrate`:

```bash
pnpm seed:backoffice "Voornaam Achternaam" naam@bedrijf.be
```

Voer eerst `pnpm db:migrate` uit: het script controleert vooraf of de database bereikbaar is en `profiles`
bestaat, en maakt anders niets aan. Het script maakt de gebruiker in Supabase Auth en het profiel met rol
`backoffice`. Het wachtwoord komt uit `SEED_BACKOFFICE_PASSWORD`; is dat leeg, dan wordt er een gegenereerd en
meteen getoond zodra het account bestaat (één keer, bewaar het). Opnieuw uitvoeren
is veilig: een bestaande gebruiker of een bestaand profiel blijft ongemoeid, en een half afgewerkte eerdere
poging wordt aangevuld. Een bestaande Auth-gebruiker zonder profiel of een uitgeschakeld backoffice-profiel
levert een duidelijke waarschuwing op. Het script heeft `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` en `DATABASE_URL` nodig.

Een gebruiker met een profiel kan niet via het Supabase-dashboard verwijderd worden (`ON DELETE RESTRICT` op
`profiles.id`). Dat is bedoeld: zo blijven gewerkte uren traceerbaar. Gebruikers worden in de toepassing
uitgeschakeld, nooit verwijderd.

### Aanmelden in de toepassing

Aanmelden (`/login`) gaat met e-mail en wachtwoord via Supabase Auth. Na het aanmelden gaat een technieker
naar `/my-tasks` en een backoffice-gebruiker naar `/tasks`; `/` stuurt iedereen naar de juiste startpagina
(of naar `/login` zonder sessie). Lokaal aanmelden, met de lokale Supabase of met een eigen Supabase-project:

**Sessiekoekjes.** De sessie staat in de koekjes `sb-<project>-auth-token` (eventueel in stukken `.0`, `.1`). Ze zijn
`HttpOnly` (JavaScript kan ze niet lezen; de browserclient `src/lib/supabase/browser.ts` wordt nergens gebruikt),
`SameSite=Lax`, `Path=/`, `Secure` zodra de bezoeker via https komt (op http, lokaal en in CI, staat `Secure` uit) en
7 dagen geldig (`SESSION_COOKIE_MAX_AGE_SECONDS`). Die 7 dagen lopen opnieuw af telkens de sessie ververst wordt (circa
elk uur dat de app gebruikt wordt): het is dus een inactiviteitsgrens van het koekje, geen absolute maximumduur. Alle plekken die
koekjes zetten (`server.ts`, `proxy.ts`) gebruiken dezelfde opties uit `src/lib/supabase/cookie-options.ts`; pas een
waarde enkel daar aan.

**Maximale sessieduur (ADR-0008).** Los van het koekje is een sessie in de app hoogstens **7 dagen na het aanmelden** bruikbaar
(`SESSION_MAX_AGE_MS` in `src/lib/auth/session-age.ts`), ook voor wie elke dag de app gebruikt. `getAuthState` (dus elke
pagina, Server Action en route) vergelijkt het aanmeldmoment, `auth.sessions.created_at` van de sessie uit de
geverifieerde claim `session_id`, met de klok. Een te oude sessie gaat naar `/auth/session-expired`, die ze bij Supabase
intrekt (`signOut` met scope `local`: enkel deze sessie, dus ook het refresh token; andere toestellen van dezelfde
gebruiker blijven werken) en naar `/login` stuurt met "Je sessie is verlopen. Meld je opnieuw aan." Dit werkt zonder
Supabase Pro en zonder instelling in het dashboard: er hoort geen "time-box user sessions" of "inactivity timeout" bij
de checklist. Het intrekken gebeurt bij het eerstvolgende verzoek aan de app: wie enkel een gestolen refresh token gebruikt en de app niet
aanroept, kan bij Supabase blijven verversen (dat kan enkel Supabase Pro dichten). Een al uitgegeven access token blijft na het intrekken tot een uur geldig. De afgedwongen afmelding komt als
`session_expired` in het auditlogboek; faalt dat schrijven, dan wordt de sessie toch ingetrokken.

```bash
supabase start                                   # enkel voor de lokale Supabase; zie `.env.example` voor de waarden
pnpm db:migrate
SEED_BACKOFFICE_PASSWORD="kies-een-wachtwoord-van-12+" pnpm seed:backoffice "Voornaam Achternaam" naam@bedrijf.be
pnpm dev                                         # open http://localhost:3000 en meld aan met dat adres
```

Met een eigen Supabase-project vul je de URL, de sleutels en `DATABASE_URL` van dat project in `.env.local` in
(zie de tabel hierboven) en voer je dezelfde `db:migrate`- en `seed:backoffice`-stappen uit. Techniekers voeg je toe
via het scherm Techniekers (zie [Techniekers uitnodigen](#techniekers-uitnodigen)). Een uitgeschakelde gebruiker kan
niet aanmelden; is hij al aangemeld, dan wordt hij bij het volgende verzoek afgemeld en naar `/login` gestuurd.

### Aanmeldpogingen beperken

Aanmelden en "wachtwoord vergeten" hebben een eigen teller (ADR-0005, issue #106): de tabel `auth_attempts` in de database
van de klant, enkel via de server (Drizzle) te lezen en te schrijven; Row Level Security staat aan zonder policies, dus de
publieke API van Supabase kan er niets mee. De code staat in `src/lib/auth/attempt-rules.ts` (de regels, zuiver en
getest met een meegegeven klok) en `src/lib/auth/attempt-limiter.ts` (de database).

| Wat                                       | Regel (binnen 15 minuten)    | Gevolg                                                                           |
| ----------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------- |
| Mislukte aanmeldpogingen per account + IP | 5                            | 15 minuten blokkering, gerekend vanaf de poging die de drempel bereikte          |
| Mislukte aanmeldpogingen per account      | 20                           | idem                                                                             |
| Mislukte aanmeldpogingen per IP           | 30                           | idem                                                                             |
| Aanvragen "wachtwoord vergeten" (per uur) | 3 per e-mailadres, 10 per IP | Stil geen mail; het scherm antwoordt precies zoals altijd (nooit een blokkering) |

- **Wat de gebruiker merkt.** Tijdens een blokkering staat bovenaan het formulier "Te veel pogingen. Probeer het over enkele
  minuten opnieuw." Dezelfde tekst, plaats en stijl voor een bestaand en een onbestaand adres (ook onbestaande adressen
  worden geteld). Supabase wordt dan niet aangeroepen, ook niet met het juiste wachtwoord. Pogingen tijdens een blokkering
  tellen niet mee. Een gelukte aanmelding wist de mislukte pogingen van dat account vanaf dat IP. Wie via "Wachtwoord
  vergeten" met succes een nieuw wachtwoord kiest, heeft zijn mislukte aanmeldpogingen meteen opgeheven (ze tellen niet meer mee voor het account, wel nog voor de blokkering
  per IP; de pogingen van andere accounts blijven). Een technische fout of een limiet van Supabase zelf telt niet als mislukte poging.
- **Het IP-adres** komt uit het eerste adres van `x-forwarded-for`, **enkel op Vercel** (daar is `VERCEL` gezet en
  overschrijft Vercel die header). Overal elders (lokaal, CI) wordt de header genegeerd en delen alle bezoekers één teller;
  anders kon een bezoeker de teller omzeilen met een vervalste header. IPv6 wordt herleid tot het `/64`-prefix; een IPv4-adres
  in IPv6-vorm (`::ffff:1.2.3.4` of `::ffff:102:304`) telt als dat IPv4-adres.
  **Let op lokaal:** `vercel env pull` schrijft `VERCEL=1` in `.env.local`. Dan vertrouwt de app ook op je eigen machine
  `x-forwarded-for`, en kan een bezoeker (of een test) de teller omzeilen met een vervalste header. Haal die regel uit
  `.env.local` (of pull niet) voor je lokaal werkt of tests draait.
- **Gegevens.** Genormaliseerd e-mailadres en IP in klare tekst, soort en tijdstip; niets anders (geen wachtwoord, geen user
  agent). Een HMAC-sleutel is bewust niet gebruikt (geen extra omgevingsvariabele). Rijen ouder dan 24 uur worden bij elke
  poging verwijderd (aanmelden of wachtwoord vergeten); er is geen cron-job. In een rustige periode blijft een rij dus langer
  dan 24 uur staan, tot de eerstvolgende poging. Neem dit op in de privacy-documentatie van de klant (#88): doel, gegevens,
  bewaartermijn ("verwijderd bij de eerstvolgende poging na 24 uur").
- **Logboek.** Een blokkering of mislukte poging schrijft een regel in de serverlog met enkel de soort gebeurtenis en de
  regel die gold, zonder e-mailadres, IP of wachtwoord. Daarnaast staat het in het auditlogboek (zie
  [Het auditlogboek raadplegen](#het-auditlogboek-raadplegen)), ook zonder e-mailadres en IP.
- **Lockout-risico (aanvaard, issue #165).** De limiet van 20 mislukte pogingen per account is bereikt met 4 IP-adressen
  (of 4 IPv6-/64's) x 5 pogingen. Wie een e-mailadres kent, kan dat account dus elke 15 minuten opnieuw blokkeren. Dit is
  aanvaard in ADR-0005; de uitwegen zijn "Wachtwoord vergeten" (die telt niet als aanmelding en heft de mislukte pogingen op
  na een nieuw wachtwoord), de knop om een blokkering op te heffen op `/technicians` (BT-22) en gewoon 15 minuten wachten.
  Opvolgen in de praktijk (het auditlogboek toont de blokkeringen) en bij het herbekijken van de drempels.
- **Schermlezers (issue #165).** De meldingen op het aanmeldscherm zijn een `role="status"` die na elke poging de focus
  krijgt (ontwerp G1; niet `role="alert"`, dat zou dubbel voorlezen). De automatische toegankelijkheidscontrole (axe, in de
  e2e-tests) vindt hier niets, maar **dit is niet nagegaan met een echte schermlezer** (NVDA, VoiceOver, TalkBack): sommige
  combinaties kunnen een `status` met focus toch twee keer voorlezen. Bij de handmatige test voor de eerste klantlevering
  de melding na een mislukte poging beluisteren; leest de schermlezer ze dubbel, laat dan `role="status"` weg (focus alleen),
  voor alle meldingen op dit scherm tegelijk, zodat er geen verschil tussen meldingen ontstaat.
- **Niet beschermd.** De rechtstreekse weg naar de Auth-API van Supabase (de publishable key is publiek) loopt niet via de
  applicatie. Daar gelden enkel de limieten van het Supabase-project: zie punt 9 van de checklist bij
  [Techniekers uitnodigen](#techniekers-uitnodigen).
- **Nieuwe aanmeldweg?** Een test (`src/lib/auth/attempt-limiter-guard.test.ts`) laat de build falen als een bestand
  `signInWithPassword` of `resetPasswordForEmail` aanroept zonder eerst de teller te raadplegen. Enige uitzondering, met
  motivatie in de test: de ene aanroep in `resendInvite` (enkel voor aangemelde backoffice). Elke aanroep wordt apart
  gecontroleerd; een tweede aanroep, ook in dezelfde functie of bestand, faalt.
- **Deblokkeren** door de backoffice (BT-22) kan op `/technicians` (menu Techniekers). Bij een actieve technieker, en bij
  een collega in het blok **Kantoor**, staat "Aanmelden geblokkeerd tot 14:35" (Belgische tijd) en de knop **Blokkering
  opheffen** (met bevestigingsdialoog), zolang er voor dat account een blokkering loopt (de regel per account, of per
  account + IP). Het uur komt uit dezelfde functie als het aanmelden (`getLoginBlocks`). De actie `unblockLogin` krijgt enkel
  het id van een bestaand, actief profiel (nooit een ingetypt adres), heft de mislukte aanmeldpogingen van dat account
  op, van elk IP (de rijen worden gemarkeerd met `cleared_at`, niet gewist: ze tellen nog mee voor de regel per IP, #144) en voor beide adressen (dat van het profiel en dat in Supabase Auth, die kunnen verschillen) en schrijft de
  gebeurtenis `login_unblocked` in het auditlogboek (enkel id's) in dezelfde transactie. Blokkeringen per IP zijn niet zichtbaar en niet op te heffen: ze vervallen na 15 minuten,
  net als alle andere blokkeringen. Geen IP-adressen of aantallen op het scherm.
  Een aanvraag voor "wachtwoord vergeten" blijft ook na het opheffen meetellen (de teller voor mails wordt niet gewist).

### Het auditlogboek raadplegen

De toepassing legt beveiligingsrelevante gebeurtenissen vast in de tabel `audit_events` (ADR-0007, issue #110): wie deed wat,
wanneer en met welk resultaat. Het is een logboek, geen boekhouding: enkel id's, vaste woorden en tijdstippen, nooit een
e-mailadres, naam, telefoonnummer, vrije tekst, wachtwoord, token of **IP-adres** (zie hieronder). Er is nog geen scherm:
Elmija leest het logboek als verwerker met SQL (het SQL-editor-scherm van het Supabase-project, of een databaseclient).
Een leesscherm voor backoffice komt later, na analyse en ontwerp.

| Gebeurtenis (`action`)                                                                              | Wanneer                                                                                                                                                              | Resultaat (`outcome`)         |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `login_succeeded`                                                                                   | aangemeld                                                                                                                                                            | `success`                     |
| `login_failed`                                                                                      | mislukte aanmelding (geen account, geen e-mailadres, geen IP in het logboek)                                                                                         | `refused`                     |
| `login_refused_inactive`                                                                            | juist wachtwoord, maar het account is uitgeschakeld                                                                                                                  | `refused`                     |
| `login_blocked`                                                                                     | aanmelden geblokkeerd door de limiet (eenmaal per blokkering, met de `rule`)                                                                                         | `refused`                     |
| `login_unblocked`                                                                                   | kantoor heft een blokkering op                                                                                                                                       | `success`                     |
| `session_expired`                                                                                   | een sessie ouder dan 7 dagen is door de app afgemeld en bij Supabase ingetrokken (profiel-id, geen details; ook als het schrijven faalt wordt de sessie ingetrokken) |
| `auth_ban_repaired`                                                                                 | een slot in Supabase Auth dat niet klopte met het profiel is automatisch hersteld (`direction`: `blocked` of `unblocked`; geen actor, geen e-mailadres of IP)        | `success`                     |
| `password_reset_requested`                                                                          | "wachtwoord vergeten" gevraagd (ook voor een onbekend adres; zelfde antwoord)                                                                                        | `success`, `refused` (limiet) |
| `link_verified`                                                                                     | link uit een mail (uitnodiging of herstel) gebruikt                                                                                                                  | `success`, `refused`          |
| `password_set`                                                                                      | wachtwoord gekozen (uitnodiging of herstel)                                                                                                                          | `success`                     |
| `technician_invited`, `invitation_resent`, `invitation_revoked`                                     | uitnodigen, opnieuw versturen, intrekken                                                                                                                             | `success`                     |
| `technician_deactivated`, `technician_reactivated`                                                  | uitschakelen, opnieuw activeren                                                                                                                                      | `success`                     |
| `task_created`, `task_updated`, `task_cancelled`, `task_reset`, `task_completed`, `hours_corrected` | wijzigingen aan taken (bij `task_updated` enkel de namen van de gewijzigde velden)                                                                                   | `success`                     |
| `task_moved`                                                                                        | een taak op de kalender verplaatst of dat ongedaan gemaakt (enkel veldnamen, statussen en `source`)                                                                  | `success`                     |
| `task_invoiced`, `task_invoice_undone`                                                              | gefactureerd, of die markering weggehaald (één rij per taak)                                                                                                         | `success`                     |
| `customer_created`, `customer_updated`                                                              | klant aangemaakt of gewijzigd (enkel veldnamen, geen waarden)                                                                                                        | `success`                     |
| `price_item_created`, `price_item_updated`                                                          | materiaal toegevoegd, of omschrijving of artikelcode gewijzigd (enkel veldnamen)                                                                                     | `success`                     |
| `price_item_deactivated`, `price_item_reactivated`                                                  | materiaal uitgeschakeld of opnieuw ingeschakeld                                                                                                                      | `success`                     |
| `price_changed`                                                                                     | nieuw uurtarief of nieuwe materiaalprijs (geen bedragen; die staan in `price_versions`)                                                                              | `success`                     |
| `depot_updated`                                                                                     | het adres van het depot bewaard (enkel veldnamen, geen adres)                                                                                                        | `success`                     |
| `technician_start_time_updated`                                                                     | het startuur van een technieker gewijzigd (`scope`: `default` of `day`; geen uren)                                                                                   | `success`                     |
| `tasks_exported`                                                                                    | CSV-export (periode, soort en aantal rijen)                                                                                                                          | `success`, `failed`           |
| `access_denied`                                                                                     | een aangemelde gebruiker met de verkeerde rol probeerde een actie of route                                                                                           | `refused`                     |

**Niet vastgelegd** (bewust, met motivatie in `src/lib/audit/audit-guard.test.ts`): klanten zoeken (`searchCustomers`),
afmelden, een herstel annuleren, een taak oppikken (dat staat al in `tasks.picked_up_at`), geblokkeerde pogingen na de
eerste van een blokkering, en toegangsweigeringen op pagina's (geen actie). Wie niet aangemeld is of een uitgeschakelde of
verlopen sessie heeft, krijgt geen `access_denied`: dat kan iedereen op het internet veroorzaken en zegt niet wie het deed.

**Vaste queries.** Kopieer ze in de SQL-editor. In de queries met een id staat `00000000-0000-0000-0000-000000000000`:
vervang dat door het id van het profiel of de taak. Een databasetest (`src/db/audit-events.db.test.ts`) voert elke query
hieronder uit tegen het schema, zodat ze niet verouderen. Tijdstippen zijn UTC (de klok van de database).

Laatste aanmeldingen en blokkeringen van de laatste 7 dagen:

```sql
select occurred_at, action, outcome, actor_id, details
from audit_events
where action in ('login_succeeded', 'login_failed', 'login_refused_inactive', 'login_blocked', 'login_unblocked')
  and occurred_at > now() - interval '7 days'
order by occurred_at desc
limit 100;
```

Alles wat een profiel deed of wat met een profiel gebeurde (ook de inzage van een medewerker, GDPR art. 15):

```sql
select occurred_at, action, outcome, actor_id, object_id, details
from audit_events
where actor_id = '00000000-0000-0000-0000-000000000000'
   or (object_type = 'profile' and object_id = '00000000-0000-0000-0000-000000000000')
order by occurred_at desc
limit 200;
```

Het id van een taak opzoeken aan de hand van het taaknummer (kan leeg zijn):

```sql
-- kan leeg zijn
select id, number from tasks where number = 1042;
```

De geschiedenis van een taak (vul het id van hierboven in):

```sql
select occurred_at, action, outcome, actor_id, details
from audit_events
where object_type = 'task' and object_id = '00000000-0000-0000-0000-000000000000'
order by occurred_at;
```

Automatische herstellen van een Auth-slot (een uitschakeling of heractivering die bij Supabase Auth niet goed aankwam):

```sql
select occurred_at, object_id as profiel_id, details ->> 'direction' as richting
from audit_events
where action = 'auth_ban_repaired'
order by occurred_at desc
limit 100;
```

Sessies die na 7 dagen afgemeld werden (ADR-0008):

```sql
select occurred_at, object_id as profiel_id
from audit_events
where action = 'session_expired'
order by occurred_at desc
limit 100;
```

Exports van de laatste maand:

```sql
select occurred_at, actor_id, outcome,
       details ->> 'from' as van, details ->> 'to' as tot,
       details ->> 'scope' as soort, details ->> 'row_count' as aantal_rijen
from audit_events
where action = 'tasks_exported' and occurred_at > now() - interval '1 month'
order by occurred_at desc;
```

Aantal mislukte aanmeldingen per uur in de laatste 24 uur (een piek wijst op een aanval):

```sql
select date_trunc('hour', occurred_at) as uur, count(*) as aantal
from audit_events
where action = 'login_failed' and occurred_at > now() - interval '24 hours'
group by 1
order by 1 desc;
```

Geweigerde toegang van de laatste 30 dagen:

```sql
select occurred_at, actor_id, details ->> 'operation' as actie, details ->> 'required_role' as vereiste_rol
from audit_events
where action = 'access_denied' and occurred_at > now() - interval '30 days'
order by occurred_at desc;
```

- **Geen IP-adres** (beslist door Jurgen, 16/12/2026). De tabel heeft geen kolom daarvoor. Het IP-adres en het e-mailadres van
  een mislukte poging staan 24 uur in `auth_attempts` (zie [Aanmeldpogingen beperken](#aanmeldpogingen-beperken)); het
  logboek toont het patroon (veel `login_failed`, een `login_blocked` met de regel, een `login_unblocked`), niet van waar het
  kwam. Na 24 uur is dat niet meer te achterhalen: een bewuste afweging ten gunste van de privacy.
- **Bewaartermijn: 12 maanden** (`src/lib/audit/retention.ts`). Er is geen cron-job: bij het schrijven van een gebeurtenis
  worden rijen ouder dan 12 maanden verwijderd, hoogstens eenmaal per uur per serverproces. In een rustige periode blijven
  rijen dus langer staan. Zet de termijn, de gegevens (profiel-id's, tijdstippen, resultaten; geen IP-adressen) en het doel
  in de privacy-documentatie van de klant (#88).
- **Enkel aanvullen.** Een trigger weigert elke `UPDATE` en `TRUNCATE`, en elke `DELETE` van een rij jonger dan 90 dagen,
  ook voor de eigenaar van de tabel. Dat beschermt tegen de gewone update- en deletepaden in de code: een fout in de
  applicatie kan het logboek niet per ongeluk wijzigen of leegmaken. Het is geen bescherming tegen opzet: de applicatie
  verbindt als eigenaar van de tabel, dus willekeurige SQL (door een bug met SQL-injectie, of door iemand met het
  databasewachtwoord of toegang tot het Supabase-dashboard) kan de trigger uitschakelen of de tabel laten vallen
  (ADR-0007, "Beperking"). Row Level Security staat aan zonder policies en `anon`, `authenticated` en `service_role`
  hebben geen enkel recht: de Supabase-API kan niets met de tabel.
- **Ook niet vastgelegd:** wijzigingen die buiten de toepassing om gebeuren (SQL-editor, het Supabase-dashboard).
- **Een nieuwe Server Action of route handler?** Die moet een gebeurtenis schrijven (`recordAuditEvent`, in dezelfde
  transactie als de wijziging) of op de uitzonderingenlijst van `src/lib/audit/audit-guard.test.ts` staan, met motivatie en
  na goedkeuring van Jurgen. De test faalt anders. Een nieuwe gebeurtenis voeg je toe aan `src/lib/audit/events.ts`, aan
  de tabel hierboven en aan ADR-0007.

### Techniekers uitnodigen

Een backoffice-gebruiker voegt een technieker toe op `/technicians` (menu Techniekers, knop **Technieker toevoegen**).
De applicatie laat Supabase Auth een uitnodigingsmail sturen (`inviteUserByEmail` met de geheime sleutel, server-side)
en maakt een profiel met rol `technician` aan. Tot de technieker een wachtwoord koos staat hij als **Uitgenodigd** in
de lijst, met de knoppen **Uitnodiging opnieuw versturen** en **Uitnodiging intrekken**.

### Uitnodigingen intrekken

Bij een **uitgenodigde** technieker staat de knop **Uitnodiging intrekken** (met bevestigingsdialoog), voor een
verkeerd e-mailadres of iemand die afhaakt voor hij aanvaardt. In één transactie wordt zijn profiel verwijderd en
zijn Auth-account geblokkeerd; daarna wordt het account verwijderd. De link in de mail werkt dan niet meer en hij
verdwijnt uit de lijst. Heeft hij intussen een wachtwoord gekozen, of hangen er gegevens aan, dan wordt het geweigerd.
Mislukt enkel het verwijderen, dan blijft een geblokkeerd account zonder profiel achter (nutteloos, gelogd met het
id); opnieuw uitnodigen van hetzelfde adres hergebruikt het. Details: ontwerp, hoofdstuk 6.

**Bekende beperking (race).** Trekt iemand een uitnodiging in terwijl een collega op dat moment **Uitnodiging
opnieuw versturen** kiest, dan kan Supabase toch nog een uitnodigingsmail versturen (het account werd net
verwijderd en Supabase maakt er een nieuw aan). De technieker krijgt dan een mail met een link die niet werkt; de
applicatie maakt dat account onschadelijk (gemarkeerd als door de applicatie aangemaakt, zonder profiel) en meldt
de collega dat de technieker niet meer bestaat. Dat geval is gelogd met het id van de technieker. Het is niet te
voorkomen zonder de mail zelf te versturen.

### Techniekers uitschakelen

Bij een **actieve** technieker staat op `/technicians` de knop **Uitschakelen** (met bevestigingsdialoog). Dat kan enkel
als hij geen open taken heeft (Toegewezen of Opgepikt); anders weigert de applicatie en toont ze het aantal, met een
link naar zijn taken. Uitschakelen zet in één transactie `is_active = false` en `deactivated_at` én blokkeert zijn
Auth-account (`ban_duration` van tien jaar, in dezelfde transactie, zodat het één geheel is). Zijn afgewerkte taken
en uren blijven bewaard. Een aangemelde technieker wordt bij zijn volgende verzoek afgemeld ("Je account is
uitgeschakeld"); aanmelden geeft hem de algemene melding. Een uitgenodigde technieker die nog geen wachtwoord koos kan
niet uitgeschakeld worden (wel ingetrokken, zie hierboven). Details: ontwerp, hoofdstuk 6.

### Een backoffice-gebruiker uitschakelen (vertrekkende medewerker)

De applicatie heeft hier nog geen scherm voor (auditbevinding L6, issue #111); de knop **Uitschakelen** geldt enkel voor
techniekers. Vertrekt een kantoormedewerker, dan blokkeer je het account zelf, per klantproject, in deze volgorde:

1. Controleer dat er nog minstens één **andere** actieve backoffice-gebruiker is, anders zit niemand meer in de
   applicatie. Voer in het Supabase-dashboard (_SQL Editor_) uit:

   ```sql
   select email from profiles where role = 'backoffice' and is_active;
   ```

   Staat daar enkel het adres van de vertrekkende medewerker, stop dan en maak eerst een andere backoffice-gebruiker aan.

2. Voer in dezelfde _SQL Editor_ uit (vul het adres van de medewerker in):

   ```sql
   update profiles
   set is_active = false, deactivated_at = now()
   where lower(email) = lower('naam@bedrijf.be') and role = 'backoffice'
   returning id, full_name, email;
   ```

   Beide kolommen moeten samen gezet worden (de controle `profiles_active_matches_deactivated_at` eist dat). Vanaf het
   volgende verzoek wordt de medewerker afgemeld ("Je account is uitgeschakeld"); de applicatie leest dit bij elk verzoek.
   Het resultaat moet precies één rij zijn; geen rij betekent dat het adres niet klopt. **Noteer de `id`**: dat is het
   UID van het Auth-account voor stap 3.

3. Blokkeer daarna ook het Auth-account, **op dat UID** uit stap 2 (niet op het e-mailadres): _Authentication, Users_,
   de gebruiker met dat UID kiezen en **Ban user** met een lange duur (tien jaar, zoals bij techniekers). Zonder
   dashboard kan het met de admin-API (server-side, met de geheime sleutel; die komt nooit in de browser of in de
   repository): `PUT <project-url>/auth/v1/admin/users/<uid>` met header `apikey` en
   `Authorization: Bearer <geheime sleutel>` en body `{"ban_duration":"87600h"}` (tien jaar). Zo kan de medewerker geen
   nieuwe sessie meer krijgen, ook niet via de Auth-API van Supabase zelf.
4. Verwijder de medewerker ook uit Vercel, GitHub en Supabase als die daar een account had, en **roteer de gedeelde
   geheimen** waar hij of zij toegang toe had: wachtwoorden in de wachtwoordbeheerder, `SUPABASE_SECRET_KEY`,
   `DATABASE_URL` (het databasewachtwoord) en de toegang tot Vercel en GitHub (tokens, deploy keys). Pas na het
   roteren van de sleutels in Vercel opnieuw deployen.

Wat dit wel en niet doet:

- **Sessies.** Een al uitgegeven access token van Supabase blijft tot een uur geldig, maar dat geeft geen toegang tot de
  applicatie: `requireRole` leest bij elk verzoek het profiel en weigert alles voor een uitgeschakeld profiel. De ban
  voorkomt dat er nog een nieuw token komt.
- **Openstaande uitnodiging of herstellink.** Heeft de medewerker nog een niet gebruikte uitnodigings- of herstelmail,
  dan blokkeert de ban het verifiëren ervan niet automatisch in alle gevallen; de profielcontrole in de applicatie
  weigert het account wel. Gaat het om een uitnodiging die niet meer nodig is, trek ze dan in.
- **Opnieuw activeren.** Zet dan `is_active = true, deactivated_at = null` en heft de ban op in het dashboard (of met
  `{"ban_duration":"none"}`). De mislukte aanmeldpogingen en de blokkering van dat account staan in het blok **Kantoor**
  op `/technicians`; heeft de medewerker daar een blokkering, dan kan een collega die opheffen.
- **Gegevens.** De gegevens van de medewerker (zoals aangemaakte taken) blijven bewaard.

**Niet geverifieerd.** Deze procedure is opgesteld zonder toegang tot een Supabase-dashboard: de exacte namen van de
knoppen en de keuzes voor de ban-duur in het dashboard, het gedrag van de admin-API bij `ban_duration`, en het gedrag
van een al verstuurde uitnodigings- of herstellink na een ban zijn niet uitgeprobeerd. Loop de stappen één keer door op
een testproject voor je ze bij een echte klant gebruikt.

### Techniekers opnieuw activeren

Bij een **uitgeschakelde** technieker staat op `/technicians` de knop **Opnieuw activeren** (met bevestigingsdialoog).
Dat zet in één transactie `is_active = true` en `deactivated_at = null` én heft de blokkering van zijn Auth-account op
(`ban_duration: "none"`). Lukt het opheffen niet, dan gebeurt er niets; lukt de commit niet, dan wordt de blokkering
opnieuw gezet. Hij meldt zich daarna aan met zijn bestaande wachtwoord (vergeten: "Wachtwoord vergeten"); er wordt
geen uitnodiging verstuurd. Zijn taken worden niet automatisch teruggegeven. Een actieve, uitgenodigde of onbestaande
technieker, of een backoffice-gebruiker, wordt geweigerd.

De stroom:

1. De mail bevat een link `<SITE_URL>/auth/confirm?token_hash=…&type=invite`.
2. `/auth/confirm` toont enkel een uitleg en de knop **Wachtwoord instellen**. Het openen van de link (ook door een
   mailscanner of linkvoorbeeld) verbruikt het token niet. Pas de klik controleert het token en maakt een tijdelijke
   sessie; daarna gaat de technieker naar `/set-password?mode=invite` (scherm "Wachtwoord instellen").
3. Zolang `profiles.invite_pending` waar is, geldt die sessie nergens anders: elke pagina en elke Server Action
   behandelt de gebruiker als "nog zonder wachtwoord" en stuurt hem naar `/set-password`. Aanmelden met een
   wachtwoord kan dan ook niet. De knop **Annuleren** op dat scherm meldt de sessie af. De sessie telt 24 uur vanaf de
   klik (`profiles.invite_verified_at`, databaseklok); daarna wordt ze afgemeld met "De link is verlopen. Vraag kantoor
   om een nieuwe uitnodiging." Na het kiezen van een wachtwoord (minstens 12 tekens) is hij aangemeld en gaat hij
   naar `/my-tasks`.
4. Een ongeldige, verlopen of al gebruikte link toont "Deze link is niet meer geldig. Vraag kantoor om een nieuwe
   uitnodiging."

`SITE_URL` (bv. `http://localhost:3000`, zonder pad) bepaalt het adres in de mail. Het komt nooit uit de
`Host`-header van een verzoek (anders kan iemand een mail met een link naar een andere site uitlokken). Zonder
`SITE_URL` (of met een ongeldige waarde) lukt het uitnodigen niet, met een duidelijke fout in de serverlog. Gewone
`http` wordt enkel voor `localhost` aanvaard.

**Lokaal**: `supabase start` (zie boven), `SITE_URL=http://localhost:3000` in `.env.local`, `pnpm dev`, meld aan als
backoffice-gebruiker en voeg een technieker toe. De mail komt niet in een echte mailbox maar in de testmailbox
(Mailpit) van de lokale Supabase op <http://127.0.0.1:54324>; open daar de mail en klik op de link.
`supabase/config.toml` bevat daarvoor het sjabloon (`supabase/templates/invite.html`), de toegelaten redirect-URL's
(`http://localhost:3000/auth/confirm` en dezelfde met `127.0.0.1`) `enable_signup = false` en hogere limieten voor het aantal
mails per uur en het aantal tokencontroles (`email_sent`, `token_verifications`, enkel lokaal). Draai je de app op een andere poort of host, pas dan `SITE_URL` en
`additional_redirect_urls` aan.

**Een echt Supabase-project** leest `supabase/config.toml` niet. Stel dit in het dashboard in
(per klantproject, zie ADR-0002):

1. _Authentication, URL Configuration_: **Site URL** = de waarde van `SITE_URL`; bij **Redirect URLs** komt
   `<SITE_URL>/auth/confirm` (exact dat adres). Staat het adres niet in de lijst, dan valt Supabase terug op de Site
   URL en werkt de link niet.
2. _Authentication, Email Templates_: bij **Invite user** onderwerp "Je uitnodiging voor de planning" en als inhoud de
   tekst uit `supabase/templates/invite.html`; bij **Reset password** onderwerp "Kies een nieuw wachtwoord voor
   de planning" en de tekst uit `supabase/templates/recovery.html` (die mail dient voor "Wachtwoord vergeten" en voor het
   opnieuw versturen aan een technieker die de eerste link al opende, zie hieronder). De sjablonen gebruiken `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=…`; het
   standaardsjabloon met `{{ .ConfirmationURL }}` werkt niet met deze stroom.
3. _Authentication, Sign In / Providers_: laat de e-mailprovider aan, en zet **Allow new users to sign up** uit
   (beslist door Jurgen, 25/11/2026). Gebruikers komen enkel via een uitnodiging (of het seed-script); de admin-API
   (uitnodigen) blijft werken. Als extra veiligheid hergebruikt de applicatie een Auth-account zonder profiel enkel als
   ze het zelf aanmaakte (`invited_by_app` in `app_metadata`); een ander account geeft "Er bestaat al een gebruiker met
   dit e-mailadres."
4. _Authentication, Sign In / Providers, Email_: de geldigheid van de link is de **Email OTP Expiration** (standaard
   1 uur, maximaal 24 uur). Een technieker die te laat is, krijgt via **Uitnodiging opnieuw versturen** een nieuwe mail.
   Zet in dezelfde sectie (_Authentication, Sign In / Providers, Email_ en _Password Strength_) deze instellingen
   (beslist door Jurgen, issues #67, #108 en #162):

   - **Confirm email**: aan (standaard aan bij een nieuw project).
   - **Secure email change**: aan.
   - **Secure password change**: aan.
   - **Require current password when updating**: aan (config-sleutel `require_current_password`; dit is de exacte
     naam in het dashboard, bevestigd door Jurgen op 19/12/2026 in het testproject).
   - **Minimale wachtwoordlengte** (_Minimum password length_): **12** (gelijk aan `PASSWORD_MIN_LENGTH` in
     `src/lib/validation/password-limits.ts`; ASVS 2.1.1, beslist door Jurgen, 21/12/2026, issue #203), zonder
     eisen aan de samenstelling (hoofdletters, cijfers, symbolen), zoals onze eigen regel.

   Uitleg:

   - _Secure password change_: een sessie die ouder is dan 24 uur kan het wachtwoord enkel wijzigen met een code die
     per mail wordt gestuurd; wie een sessie steelt, kan dus niet rechtstreeks via de Auth-API van Supabase een eigen
     wachtwoord zetten (bevinding M2, issue #108). De uitnodiging en "Wachtwoord vergeten" werken er gewoon mee: de
     tijdelijke sessie van zo'n link is net aangemaakt (minder dan 24 uur oud) en de applicatie laat ze toch maar 24 uur
     gelden. Een wachtwoordwijziging via de Auth-API vraagt daarnaast
     altijd het huidige wachtwoord (zie hieronder). Andere sessies van die gebruiker
     kunnen daarna niet meer verversen (Auth trekt hun refresh-token in, vastgesteld in de e2e-test op de lokale
     Supabase); een al uitgegeven access token blijft tot het verloopt (maximaal een uur) bruikbaar.
   - _Require current password_: een wachtwoordwijziging via de Auth-API (`updateUser({ current_password, password })`)
     werkt enkel met het juiste huidige wachtwoord, ook met een verse sessie. Een gestolen verse sessie kan zo geen
     eigen wachtwoord zetten (issue #162). Uitnodiging en "Wachtwoord vergeten" blijven werken (e2e-tests in CI; de
     tijdelijke sessie van zo'n link heeft geen huidig wachtwoord en Auth slaat de controle daar over). Lokaal bewezen;
     in het testproject staat het vinkje aan (bevestigd door Jurgen, 19/12/2026), maar het effect in een gehost project
     (de manuele controle hieronder) is nog niet nagekeken.
   - _Secure email change_: een e-mailadres wijzigen via de Auth-API (kan met een sessie van om het even welke
     leeftijd) werkt dan enkel als _ook het oude adres_ de wijziging bevestigt. Zonder de instelling _Secure email
     change_ volstond de link in de mail naar het _nieuwe_ adres alleen, en gaf "Wachtwoord vergeten" op dat adres
     daarna een verse sessie en dus een nieuw wachtwoord, zonder mailcode: een gestolen sessie werd zo een overname van
     het account (lokaal bewezen met een e2e-test). Bevestigen beide adressen, dan wijzigt het adres en blijft het
     wachtwoord gelijk.
   - _Confirm email_ moet aan staan, want zonder die optie draait Auth in automatische bevestiging en volstaat een klik
     op een van beide links toch (lokaal bewezen in CI).
   - _Minimale wachtwoordlengte_: zo volgt ook de rechtstreekse weg via de Auth-API onze regels. Supabase controleert
     de lengte **enkel bij het instellen of wijzigen** van een wachtwoord, niet bij het aanmelden. Een bestaande
     gebruiker met een korter wachtwoord kan dus nog aanmelden; een nieuw of gewijzigd wachtwoord moet 12 tekens
     hebben (e2e-test `e2e/auth-api-password.spec.ts`). Wie een korter wachtwoord heeft, krijgt de melding pas bij de
     eerstvolgende wijziging; er is geen automatische dwang om te wijzigen.

   **Manuele controle per klantproject** na het aanzetten van _Require current password_: loop één keer een
   uitnodiging door (aanvaarden en een wachtwoord kiezen) en één keer "Wachtwoord vergeten" (nieuw wachtwoord kiezen).
   Beide werken enkel omdat Auth de tijdelijke sessie van zo'n link vrijstelt van de controle op het huidige
   wachtwoord. Dat is waargenomen met Supabase CLI 3.4.0 (lokaal, in CI) en niet gedocumenteerd; verandert Supabase dat
   gedrag in een gehost project, dan krijgt een technieker bij "Wachtwoord kiezen" een algemene technische melding en
   merkt CI dat niet.

   De lokale `supabase/config.toml` heeft dezelfde waarden (`minimum_password_length`, `secure_password_change`,
   `require_current_password`, `double_confirm_changes`, `enable_confirmations`) en een test (`src/lib/supabase/auth-config.test.ts`) bewaakt ze; een
   echt project moet je zelf nakijken.

5. _Mail versturen_: de ingebouwde mailserver van Supabase is enkel om te testen (zeer weinig mails per uur, en enkel
   naar teamleden van het project). Stel daarom een eigen SMTP-server in: zie
   [Eigen SMTP instellen](#eigen-smtp-instellen-in-een-supabase-project). Doe dit vóór punt 2: op een gratis project
   laat Supabase de mailsjablonen enkel aanpassen met een eigen SMTP-server. De testomgeving gebruikt de
   Combell-mailserver van Jurgen (beslist door Jurgen, 28/12/2026, issue #49); de keuze per klant voor productie volgt
   in issue #394.
6. De omgevingsvariabele `SITE_URL` op de hosting van de applicatie, met hetzelfde adres als de Site URL.
7. _Databaserol_: de rol in `DATABASE_URL` moet `auth.users` kunnen lezen (`SELECT`); het uitnodigen zoekt daar het
   adres op (`findAuthUserByEmail`). Controleer het met dezelfde verbinding:
   `select id from auth.users limit 1;`. Krijg je "permission denied for table users", gebruik dan een verbinding met de
   rol `postgres` (de connection string van het project, ook via de pooler), of geef de gebruikte rol leesrecht met
   `grant usage on schema auth to <rol>; grant select on auth.users to <rol>;` (eenmalig, in de SQL-editor van het
   project; geen schemawijziging van de applicatie). Zonder leesrecht mislukt het opzoeken en geeft uitnodigen de
   technische foutmelding.
8. _Database, Settings, SSL Configuration_: zet **Enforce SSL on incoming connections** aan. De applicatie versleutelt
   de verbinding al zelf (zie [Versleutelde databaseverbinding](#versleutelde-databaseverbinding)); deze instelling zorgt
   dat Supabase onversleutelde verbindingen ook aan de serverkant weigert. De connection strings hoeven daarvoor niet te
   wijzigen. Controleer na het aanzetten dat de app nog werkt en dat de workflow **Deploy database** nog slaagt.
9. _Authentication, Rate Limits_ (Supabase-Auth-limieten nakijken): de eigen teller hierboven beschermt enkel de weg via
   de applicatie; wie de Auth-API van Supabase rechtstreeks aanroept, wordt enkel door deze limieten afgeremd. Controleer
   per klantproject dat de limiet voor aanmelden (standaard 30 per 5 minuten per IP-adres), voor tokencontroles
   (standaard 30 per 5 minuten per IP-adres) en voor mails per uur **niet hoger** staan dan de standaardwaarde, zet ze strakker
   als het plan dat toelaat, en noteer welke van deze instellingen het plan niet laat wijzigen. De precieze waarden worden
   met Jurgen afgesproken zodra duidelijk is wat het dashboard toelaat (ADR-0005, open punt 3). Doe dit samen met hem: de
   applicatie of een agent wijzigt de instellingen van een klantproject niet.
10. _Databaseverbinding controleren_: de applicatie controleert het certificaat van de database zelf (zie
    [Versleutelde databaseverbinding](#versleutelde-databaseverbinding)); er is niets in te stellen. Controleer bij een nieuw
    project dat **Deploy database** slaagt met de **Session pooler**-string en dat de app werkt met de **Transaction pooler**-string.
    Staat in _Database, Settings, SSL Configuration_ een ander CA-certificaat dan "Supabase Root 2021 CA" (vingerafdruk
    `80:70:25:AD:…:CA:FA`, zie ADR-0006), meld dat dan: de app weigert de verbinding tot het certificaat is bijgewerkt.

**Opnieuw versturen na openen.** Supabase stuurt geen uitnodiging meer naar een adres dat het al bevestigd heeft (na de
klik op de knop). Heeft de technieker toen geen wachtwoord gekozen, dan stuurt **Uitnodiging opnieuw versturen** de mail
"Reset password" (type `recovery`, via `resetPasswordForEmail`) met een nieuwe link naar dezelfde tussenpagina. Daarom
moet dat sjabloon ook ingesteld zijn. Voor een technieker die nog geen wachtwoord koos (`invite_pending`) geeft zo'n link de
uitnodigingssessie; voor iedere andere actieve gebruiker is het de herstelsessie van "Wachtwoord vergeten" (hieronder).

### Taken aanmaken

Backoffice klikt op `/tasks` op **Nieuwe taak** (`/tasks/new`, scherm B2). Het formulier heeft drie blokken: **Klant**
(zoeken op naam, telefoon of gemeente, of **+ Nieuwe klant**), **Locatie** (ingevuld met het adres van de klant en
aanpasbaar voor deze taak) en **Taak** (soort werk, instructies, datum, startuur per kwartier, geschatte duur tot 8u00,
technieker). Zonder technieker ("Nog niet toewijzen") wordt de taak **Open**, met een technieker **Toegewezen**. In de
keuzelijst staan enkel actieve techniekers die hun wachtwoord kozen. De server valideert alles met Zod en bewaart de
taak (en een nieuwe klant) in één transactie; de technieker wordt daarin met `FOR SHARE` gelezen en op `is_active`
gecontroleerd, zodat een technieker die op hetzelfde moment wordt uitgeschakeld nooit een taak krijgt. Het taaknummer
komt van de database. Na het bewaren toont het taakdetail `/tasks/1051` "Taak #1051 bewaard." (BT-10; bewerken via `/tasks/1051/edit`). Details:
ontwerp, scherm B2 en hoofdstuk 6.

### Wachtwoord vergeten

Op de aanmeldpagina staat naast het veld Wachtwoord de link **Wachtwoord vergeten?** naar `/forgot-password`. Daar vult
iemand zijn e-mailadres in en krijgt hij **altijd** dezelfde melding ("Als dit e-mailadres bij ons gekend is, krijg je
binnen enkele minuten een mail ..."), ook voor een onbekend of uitgeschakeld adres en ook als Supabase geen nieuwe mail
meer wil sturen (limiet). Het scherm verraadt dus niet welke adressen bestaan. De mail wordt pas na het antwoord
verstuurd (`after`), zodat ook het tijdsverschil niets verraadt; mislukt het versturen, dan staat dat enkel in de
serverlog. Alleen een bestaand, actief profiel krijgt een mail. Per e-mailadres (3 per uur) en per IP-adres (10 per uur) geldt een eigen limiet (zie [Aanmeldpogingen beperken](#aanmeldpogingen-beperken)); daarboven wordt stil geen mail gevraagd en blijft het antwoord hetzelfde.

De stroom daarna:

1. De mail (Supabase "Reset password", sjabloon `supabase/templates/recovery.html`) bevat een link
   `<SITE_URL>/auth/confirm?token_hash=…&type=recovery`. Zoals bij een uitnodiging toont die pagina eerst een knop;
   pas de klik verbruikt het token.
2. De klik maakt een **herstelsessie**: de server bewaart het id van die ene sessie en het tijdstip in
   een rij van de tabel `recovery_sessions`. Die sessie mag enkel `/set-password?mode=reset`
   gebruiken (pagina's, Server Actions en `/` sturen ernaartoe; aanmelden met die sessie opent niets). Ze duurt 24 uur
   (daarna: afgemeld met "De link is verlopen. Vraag een nieuwe link aan.") en heeft een knop **Annuleren**. Andere
   sessies van dezelfde gebruiker (bv. een gsm die al aangemeld is) blijven gewoon werken tot het wachtwoord gekozen is.
   Twee herstellinks op twee toestellen geven twee beperkte sessies; **Annuleren** op het ene toestel laat het andere
   beperkt.
3. Na het kiezen van een nieuw wachtwoord worden **alle andere sessies** van die gebruiker beëindigd
   (`signOut` met scope `others`) en gaat hij naar het startscherm van zijn rol. Het nieuwe wachtwoord moet verschillen van het vorige
   ("Kies een ander wachtwoord dan je vorige.").
4. Een uitgeschakelde gebruiker, een gebruiker zonder profiel en een ongeldige, verlopen of gebruikte link krijgen
   dezelfde melding: "Deze link is niet meer geldig. Vraag een nieuwe link aan." met een knop naar `/forgot-password`.

Instellingen voor een echt Supabase-project (naast de punten hierboven):

- _Authentication, Email Templates, Reset password_: het sjabloon uit `supabase/templates/recovery.html` (het gebruikt
  `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`; `{{ .ConfirmationURL }}` werkt niet met deze stroom).
- _Authentication, URL Configuration, Redirect URLs_: `<SITE_URL>/auth/confirm`. Dat is dezelfde URL als voor de
  uitnodiging; er komt geen extra adres bij. Staat hij er niet in, dan valt Supabase terug op de Site URL en werkt de
  link niet.
- De geldigheid van de link is de **Email OTP Expiration** (standaard 1 uur); de herstelsessie zelf duurt daarna nog 24
  uur. Supabase laat per adres maximaal één mail per minuut toe en kent een limiet per uur voor het hele project (zie
  [Eigen SMTP instellen](#eigen-smtp-instellen-in-een-supabase-project)); de gebruiker merkt dat niet aan het scherm.

**Auth-account zonder profiel (uitnodigen zegt "Er bestaat al een gebruiker met dit e-mailadres.").** Dit gebeurt als
er een account in Supabase Auth staat dat de applicatie niet zelf aanmaakte (geen `invited_by_app` in `app_metadata`) en
er geen profiel bij hoort, bv. een handmatig aangemaakte gebruiker of een mislukte eerdere poging. Oplossing:

1. Zoek het adres op in _Authentication, Users_ van het Supabase-dashboard en bepaal of het account bedoeld is.
2. Ongewenst of een restant: verwijder het account in het dashboard (_Delete user_) en nodig de technieker opnieuw uit.
3. Wel bedoeld: laat de applicatie het hergebruiken door het merkteken te zetten met de admin-API (server-side, met de
   geheime sleutel; die komt nooit in de browser of in de repository):
   `PUT <project-url>/auth/v1/admin/users/<id>` met header `apikey` en `Authorization: Bearer <geheime sleutel>` en body
   `{"app_metadata": {"invited_by_app": true}}`. Nodig daarna opnieuw uit; de applicatie maakt dan het profiel aan en
   stuurt de mail.

### End-to-end tests

`pnpm test:e2e` bouwt de toepassing, start ze en draait Playwright in Chromium en WebKit (Safari), telkens op laptop- en gsm-formaat. De tests melden echt aan,
dus ze hebben een draaiende Supabase nodig (Docker en de Supabase CLI), met gemigreerde database:

```bash
supabase start
pnpm db:migrate
supabase status -o env       # zet NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
                             # SUPABASE_SECRET_KEY en DATABASE_URL in .env.local (zie .env.example)
pnpm exec playwright install chromium webkit   # eenmalig
pnpm test:e2e
```

De tests voor het uitnodigen (`e2e/invite.spec.ts`) en voor wachtwoord vergeten (`e2e/forgot-password.spec.ts`) lezen de mail uit de testmailbox van de lokale Supabase
(Mailpit, standaard `http://127.0.0.1:54324`, aan te passen met `E2E_MAIL_URL`; enkel een adres op deze machine wordt
aanvaard) en openen de link daaruit. Daarvoor moet `SITE_URL` het adres zijn waarop de tests de app openen
(`http://localhost:3000`; `playwright.config.ts` zet die waarde als hij niet ingesteld is).

Een Playwright global setup (`e2e/global-setup.ts`) maakt vóór de tests de testgebruikers aan (backoffice,
technieker, een uitgeschakelde en een geblokkeerde technieker); de tests van `e2e/deactivate.spec.ts`, `e2e/reactivate.spec.ts` en `e2e/create-task.spec.ts` maken een eigen technieker aan en ruimen hem (en zijn taken) op: in Supabase Auth via de admin-API en hun profiel
via Drizzle. `create-task.spec.ts` ruimt ook de klanten en taken op die het formulier aanmaakte. Het testwachtwoord staat in `e2e/support/test-users.ts` (of in `E2E_TEST_PASSWORD`); het is enkel een
testwaarde voor de lokale Supabase, geen geheim. Gebruik de tests nooit tegen een echt Supabase-project: ze maken
gebruikers aan.

In CI doet de job `End-to-end tests` hetzelfde op de runner: Supabase CLI via de officiële action, `supabase start`,
`pnpm db:migrate`, de lokale URL en sleutels uit `supabase status -o env` als omgeving voor build en tests, en
daarna `pnpm test:e2e`. Die sleutels bestaan enkel op de runner. `supabase/config.toml` verhoogt de rate limit voor aanmeldingen van de lokale Auth-server naar 1000 per 5 minuten (de tests melden naar schatting 400 à 500 keer aan in 8 minuten vanaf één IP-adres; 300 zat er dicht tegenaan, issue #115); dat geldt enkel lokaal en in CI, niet voor echte Supabase-projecten. De eigen teller voor aanmeldpogingen (zie [Aanmeldpogingen beperken](#aanmeldpogingen-beperken)) is in de tests niet uitgeschakeld of versoepeld: alle tests komen van één IP-adres (één gedeelde teller), en `e2e/support/test.ts` leegt de tabel `auth_attempts` na elke test, met de testgebruikers `e2e-limit-…` van `e2e/login-limit.spec.ts` als enige uitzondering. Wie een test schrijft met opzettelijk foute aanmeldpogingen of veel mailaanvragen voor één adres, gebruikt een eigen adres en leegt het zelf (`clearAuthAttemptsOf`). CI zet `NEXT_PUBLIC_COMPANY_NAME` op een testwaarde die een test op het aanmeldscherm controleert, en `SITE_URL` op
`http://localhost:3000` voor de link in de uitnodigingsmail.

`pnpm test` draait zonder database; databasetests (`*.db.test.ts`) lopen enkel via `pnpm test:db`.

## Online testomgeving (Vercel + Supabase)

Met deze stappen zet je een testomgeving online die je zelf kunt aanklikken: de applicatie draait op Vercel
(regio Frankfurt, zie [ADR-0004](docs/adr/0004-hosting-vercel.md)) en gebruikt een eigen Supabase-project in
Frankfurt. Je hoeft niets te programmeren; je kopieert enkel waarden van het ene scherm naar het andere.
Behandel de geheime waarden (sleutels en wachtwoorden) als een bankcode: stuur ze nooit per mail of chat en zet ze
nooit in de repository.

Voorwaarde: deze wijziging (pull request) is eerst gemerged naar `main`. De workflow voor de database start
bewust enkel vanaf `main`.

**Let op:** de end-to-end tests (`pnpm test:e2e`) maken gebruikers aan en ruimen ze op. Draai ze **nooit** tegen dit
project, enkel tegen de lokale Supabase.

### Stap 1. Supabase-project aanmaken

1. Ga naar <https://supabase.com/dashboard> en meld je aan. Kies **New project**.
2. Kies een naam (bv. `planning-test`) en bij **Region** de regio **Central EU (Frankfurt)**. Dat is verplicht: de
   data moet in de EU blijven.
3. Laat Supabase het **database-wachtwoord** genereren (knop _Generate a password_), of kies er zelf een met enkel
   letters en cijfers. Tekens als `@ # / : ? %` breken de connection string. Bewaar het in je wachtwoordbeheerder; je
   kunt het later niet meer bekijken, enkel vervangen.
4. Wacht tot het project klaar is (enkele minuten).
5. Zet meteen, vóór de applicatie online komt, _Authentication, Sign In / Providers_, **Allow new users to sign up** uit.
   Gebruikers komen enkel via een uitnodiging of het seed-script.

### Stap 2. Waarden verzamelen

Open het project en klik bovenaan op **Connect**.

| Waarde                                                | Waar vind je ze                                                                                                                                     | Geheim?                 |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Project-URL (`https://<id>.supabase.co`)              | _Project Settings, Data API_ (of het tabblad **Connect**)                                                                                           | Nee                     |
| Publishable key                                       | _Project Settings, API Keys_, de sleutel die met `sb_publishable_` begint                                                                           | Nee (mag publiek)       |
| Secret key                                            | _Project Settings, API Keys_, de sleutel die met `sb_secret_` begint (klik op het oogje)                                                            | **Ja**                  |
| Connection string **Session pooler** (poort 5432)     | **Connect**, tabblad _Connection string_, methode **Session pooler**. Vul `[YOUR-PASSWORD]` in met je database-wachtwoord. Voor de GitHub-workflow. | **Ja** (met wachtwoord) |
| Connection string **Transaction pooler** (poort 6543) | Zelfde plek, methode **Transaction pooler**, ook met je wachtwoord ingevuld. Voor Vercel.                                                           | **Ja** (met wachtwoord) |

Gebruik niet de _Direct connection_: die werkt enkel via IPv6, en zowel Vercel als GitHub Actions gebruiken IPv4.
De poolers (gebruikersnaam `postgres.<project-id>`) werken wel. De applicatie gebruikt `prepare: false` en is
daarom compatibel met de transaction pooler.

### Stap 3. De database inrichten via GitHub

De tabellen worden nooit met de hand in Supabase aangemaakt, maar met de migraties uit de repository.

1. Open de repository op GitHub, ga naar _Settings, Environments_ en kies **New environment**. Naam: `test`.
2. In die environment: zet bij **Deployment branches and tags** de optie op **Selected branches and tags** en voeg
   `main` toe. Voeg onder **Environment secrets** deze vier secrets toe (naam exact zo):
   - `DATABASE_URL`: de **Session pooler**-string (poort 5432) uit stap 2;
   - `NEXT_PUBLIC_SUPABASE_URL`: de project-URL;
   - `SUPABASE_SECRET_KEY`: de secret key;
   - `SEED_BACKOFFICE_PASSWORD`: een wachtwoord naar keuze voor jezelf, minstens 12 tekens.

   Migreren alleen (zonder de eerste gebruiker) heeft enkel `DATABASE_URL` nodig.

3. Ga naar _Actions_, kies links **Deploy database (test environment)** en klik **Run workflow** (branch `main`).
   Vink **Also create a user** aan, laat **user_role** op `backoffice` staan en vul je naam en e-mailadres in. De
   workflow past de migraties toe en maakt de eerste backoffice-gebruiker met het wachtwoord uit `SEED_BACKOFFICE_PASSWORD`. De logs tonen nooit
   een geheime waarde, maar het e-mailadres en de naam die je invult staan wel in de Actions-log. Opnieuw starten is veilig.
4. Na de eerste aanmelding: wijzig het wachtwoord van de backoffice-gebruiker, en verwijder daarna de secret
   `SEED_BACKOFFICE_PASSWORD` uit de environment `test`.

Start de workflow **direct na de merge** van deze wijziging (of van elke latere wijziging met een nieuwe migratie):
Vercel deployt na elke merge naar `main` meteen, en de nieuwe code verwacht de nieuwe tabellen. De migraties lopen in
één transactie. Mislukt de workflow, dan blijft de database ongewijzigd. Los de fout op en start de workflow opnieuw,
of zet in Vercel (_Deployments_) de vorige deployment terug met **Instant Rollback**.

Gaat er iets mis ("permission denied for table users")? Zie punt 7 van de checklist in
[Een echt Supabase-project](#techniekers-uitnodigen), hierboven.

### Eigen SMTP instellen in een Supabase-project

De testomgeving gebruikt de Combell-mailserver van Jurgen (beslist door Jurgen, 28/12/2026, issue #49). Welke
mailserver of verzenddienst een klant in productie gebruikt, wordt per klant beslist (issue #394). Jurgen stelt dit
in het dashboard in; een agent wijzigt geen instellingen.

1. _Authentication, Emails, SMTP Settings_: zet **Enable Custom SMTP** aan en vul de velden in.

   | Veld                                | Waarde in de testomgeving                                                                         |
   | ----------------------------------- | ------------------------------------------------------------------------------------------------- |
   | **Sender email**                    | het afzenderadres; gebruik een adres waarvoor de mailbox mag verzenden                            |
   | **Sender name**                     | de naam die de ontvanger als afzender ziet                                                        |
   | **Host**                            | `smtp-auth.mailprotect.be`                                                                        |
   | **Port**                            | `587` (STARTTLS)                                                                                  |
   | **Username**                        | het volledige e-mailadres van de mailbox                                                          |
   | **Password**                        | het wachtwoord van de mailbox: **enkel hier**, nooit in de repository, een issue, chat of logboek |
   | **Minimum interval between emails** | laat op 60 seconden (één mail per minuut per adres)                                               |

2. Plak daarna de twee mailsjablonen onder _Authentication, Email Templates_: **Invite user**
   (`supabase/templates/invite.html`) en **Reset password** (`supabase/templates/recovery.html`), met de onderwerpen uit
   punt 2 van de checklist in [Een echt Supabase-project](#techniekers-uitnodigen).
3. Controleer onder _Authentication, URL Configuration_ dat bij **Redirect URLs** exact `<SITE_URL>/auth/confirm` staat.
4. Kijk onder _Authentication, Rate Limits_ de limiet voor mails per uur na (standaard 30 per uur met een eigen
   SMTP-server).
5. Test met "Technieker toevoegen" of "Wachtwoord vergeten" en controleer onder _Logs, Auth_ dat er geen fout bij het
   versturen staat. De app toont een mislukte herstelmail bewust niet op het scherm.

Een mail zonder fout in de logs is nog niet noodzakelijk afgeleverd: kijk in de mailbox (ook bij ongewenste mail) of ze
aankomt. SPF, DKIM en DMARC van het afzenderdomein stel je niet in Supabase in; die controle valt buiten deze stappen.

### Een technieker aanmaken zonder mail (terugvaloptie)

In de testomgeving is een eigen SMTP-server ingesteld (#49, zie [hierboven](#eigen-smtp-instellen-in-een-supabase-project)).
Zodra ook de mailsjablonen geplakt zijn, horen de uitnodiging ("Technieker toevoegen") en "Wachtwoord vergeten" te werken;
controleer dat één keer met een echte uitnodiging. Gebruik deze weg enkel als mail niet werkt, bv. in een Supabase-project zonder eigen SMTP-server of bij een storing van de mailserver. Ze is **enkel voor de
testomgeving**; in productie nodig je techniekers uit via de app. Een technieker maak je dan rechtstreeks met een
wachtwoord aan:

1. Voeg in de GitHub-environment `test` (zie stap 3) de secret `SEED_TECHNICIAN_PASSWORD` toe: een wachtwoord naar
   keuze, minstens 12 tekens. Het verschilt bewust van het backoffice-wachtwoord.
2. _Actions_, **Deploy database (test environment)**, **Run workflow** (branch `main`). Vink **Also create a user** aan,
   kies bij **user_role** `technician` en vul naam en e-mailadres van de technieker in. Het e-mailadres en de naam
   staan wel in de Actions-log; het wachtwoord nooit.
3. De technieker kan meteen inloggen met dat e-mailadres en wachtwoord. Er wordt geen mail verstuurd. Het account heeft
   dezelfde markering (`invited_by_app`) en dezelfde profielvelden als een uitgenodigde technieker, maar het
   wachtwoord is meteen ingesteld.
4. Opnieuw starten is veilig: bestaat de technieker al en heeft hij al een wachtwoord, dan meldt het script dat en
   wijzigt het niets (ook het wachtwoord niet). Een bestaand account dat niet door de applicatie is aangemaakt, wordt
   geweigerd. Na een eigen onderbroken run (het account bestaat, het profiel nog niet) maakt het script enkel het
   ontbrekende profiel aan, als openstaande uitnodiging, en meldt dat de technieker nog geen wachtwoord heeft; start
   dan opnieuw met **reset_password** (stap 5).
5. **Heeft iemand al op "Technieker toevoegen" geklikt?** Dan bestaat die technieker al, zonder wachtwoord: de
   uitnodigingsmail is niet aangekomen, dus hij kan niet inloggen, en stap 2 weigert met de melding dat hij nog geen
   wachtwoord heeft (er verandert niets). Start de workflow dan opnieuw met dezelfde naam en hetzelfde e-mailadres en
   vink ook **reset_password** aan. Het script zet dan het wachtwoord uit `SEED_TECHNICIAN_PASSWORD`, beëindigt de
   openstaande uitnodiging en heft een eventuele blokkade op. Dit gebeurt enkel op uitdrukkelijke vraag, enkel voor een
   technieker die nog nooit een wachtwoord koos, en enkel als zijn profiel actief is (een gedeactiveerde technieker
   activeer je eerst in de app). Het wachtwoord van een technieker die zelf een wachtwoord koos en zijn uitnodiging
   afsloot, wordt nooit overschreven. (Mislukte het afsluiten van de uitnodiging nadat hij zelf een wachtwoord zette, dan
   staat zijn profiel nog als openstaand en kan **reset_password** dat wachtwoord overschrijven: gebruik de optie dus
   enkel voor een technieker die niet kan inloggen.) **reset_password** bij `user_role=backoffice` laat de workflow
   mislukken. Lokaal: `pnpm seed:technician "Jan Janssens" jan@example.be --reset-password`.
6. Verwijder de secret `SEED_TECHNICIAN_PASSWORD` als je klaar bent en laat de technieker het wachtwoord liefst wijzigen.

Lokaal kan hetzelfde met `SEED_TECHNICIAN_PASSWORD=... pnpm seed:technician "Jan Janssens" jan@example.be`.

### Stap 4. De applicatie op Vercel zetten

1. Ga naar <https://vercel.com/signup> en kies **Continue with GitHub**. Voor louter testen volstaat het gratis
   Hobby-plan; voor commercieel gebruik is het betalende Pro-plan nodig.
2. Kies **Add New, Project**, geef Vercel toegang tot de repository en klik **Import**. Vercel herkent Next.js zelf;
   laat de standaardinstellingen staan. De regio staat al vast op Frankfurt (`fra1`) door `vercel.json`.
3. Open vóór het deployen **Environment Variables** en voeg toe (vink bij elke variabele **Production** aan; zie de
   opmerking over previews hieronder):

   | Naam                                   | Waarde                                                | Mag `NEXT_PUBLIC_`? |
   | -------------------------------------- | ----------------------------------------------------- | ------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`             | project-URL                                           | Ja, moet zo heten   |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key                                       | Ja, moet zo heten   |
   | `NEXT_PUBLIC_COMPANY_NAME`             | bedrijfsnaam van de klant (optioneel)                 | Ja, moet zo heten   |
   | `SUPABASE_SECRET_KEY`                  | secret key                                            | **NEE, nooit**      |
   | `DATABASE_URL`                         | **Transaction pooler**-string (poort 6543) uit stap 2 | **NEE, nooit**      |
   | `COMPANY_PHONE`                        | telefoonnummer van het kantoor (optioneel)            | **NEE**             |
   | `INVOICING_START_DATE`                 | startdatum van de facturatie (zie hieronder)          | **NEE**             |
   | `SITE_URL`                             | wordt in stap 5 ingevuld                              | **NEE**             |

   Alles met `NEXT_PUBLIC_` komt in de browser terecht en wordt bij het bouwen vastgelegd: wijzig je zo'n waarde, dan
   moet je opnieuw deployen. De andere variabelen worden bij elk verzoek op de server gelezen. Zet een geheime waarde
   (secret key, database-string) dus nooit achter een naam met `NEXT_PUBLIC_`.

   **Startdatum van de facturatie (per klant, bij de ingebruikname).** Spreek met de klant de eerste dag af waarvan
   het werk via factuurvoorstellen gefactureerd wordt, en zet die in `INVOICING_START_DATE` (bv. `2027-01-04`). Zonder
   waarde staat de facturatie uit. Later zetten mag, **vroeger zetten niet**: werk van vóór de datum kan al op de oude
   manier gefactureerd zijn. Een wijziging vraagt een nieuwe deploy en staat niet in het auditlogboek. De schermen van
   de facturatie worden in latere bouwtaken gevuld. In het scherm Prijzen bepaalt de waarde al vanaf wanneer een prijs
   mag gelden: niet vóór de startdatum, en zolang die niet ingesteld is niet in het verleden.

4. Klik **Deploy**. Na een paar minuten toont Vercel het adres, bv. `https://planning-test.vercel.app`. Kopieer het
   (zonder `/` op het einde).

### Stap 5. Adres instellen en Supabase afstellen

1. Vercel, _Settings, Environment Variables_: voeg `SITE_URL` toe met dat adres (enkel Production). Ga naar
   _Deployments_, open de laatste deployment, kies **Redeploy**.
2. Stel in het Supabase-dashboard de punten uit de checklist hierboven in ([Een echt Supabase-project](#techniekers-uitnodigen),
   punten 1 tot 4): **Site URL** = hetzelfde adres; bij **Redirect URLs** komt `<adres>/auth/confirm`; controleer dat **Allow new
   users to sign up** uit staat (stap 1); stel eerst [eigen SMTP](#eigen-smtp-instellen-in-een-supabase-project) in; plak de mailsjablonen uit `supabase/templates/invite.html` en `recovery.html` (de uitleg staat bij de
   punten). Zet ook **Enforce SSL on incoming connections** aan (punt 8 van die checklist) en kijk de Supabase-Auth-limieten na (punt 9).
3. Open het adres in je browser en meld je aan met het e-mailadres en het wachtwoord van de backoffice-gebruiker
   uit stap 3. Voeg daarna een technieker toe om de uitnodigingsmail te testen.

### Goed om te weten

- **Mails**: de testomgeving verstuurt via een eigen SMTP-server (zie
  [Eigen SMTP instellen](#eigen-smtp-instellen-in-een-supabase-project)). Zonder eigen SMTP-server verstuurt Supabase zeer
  weinig mails per uur, en enkel naar teamleden van het Supabase-project.
- **`SITE_URL` en previews**: Vercel maakt voor elke pull request een eigen preview-adres. `SITE_URL` staat vast: de link in een
  uitnodigings- of herstelmail wijst **altijd** naar dat ene adres (de testomgeving), niet naar de preview, ook als de
  mail vanuit een preview verstuurd werd. Dat is bewust (anders kan iemand met een vervalste `Host`-header een mail met een link naar een andere site uitlokken).
  Aanmelden met een wachtwoord werkt op een preview wel (als de variabelen er staan), maar de link in een mail opent de
  testomgeving en niet de preview. Daarom staan de variabelen in stap 4 enkel op **Production**: een preview toont dan een
  duidelijke configuratiefout en raakt nooit je data. Wil je previews met de testdatabase gebruiken, vink dan **Preview**
  aan; uitnodigen en "Wachtwoord vergeten" testen kan dan enkel op de testomgeving zelf.
- **Wijzigingen**: elke merge naar `main` deployt automatisch naar Production. Nieuwe migraties zet je pas in de
  database door de workflow opnieuw te starten (zonder het vinkje voor de backoffice-gebruiker).
- **Logs en privacy**: zoektermen staan in de URL (bv. `?q=Peeters`) en kunnen in de logs van Vercel belanden. Gebruik in de testomgeving dus
  geen echte persoonsgegevens.

## Volumetest

Bewijs dat de toepassing vlot blijft met de gegevens van een druk bedrijf: 10 jaar, 250 000 taken, 3 000 klanten,
20 techniekers en 3 kantoorgebruikers, met een auditlogboek van 12 maanden (de bewaartermijn). De resultaten en de
conclusie staan in [`docs/quality/performance-2026-12.md`](docs/quality/performance-2026-12.md).

```bash
supabase start && pnpm db:migrate     # een verse lokale database (`supabase db reset` maakt hem leeg)
pnpm volume:seed                      # ± 20 seconden; `-- --tasks=5000` voor een klein proefrun
pnpm test:volume                      # EXPLAIN (ANALYZE, BUFFERS) van de zwaarste queries
pnpm test:e2e:volume                  # laadtijd van de pagina's in een echte browser (productiebouwsel)
```

- **De seed is enkel voor lokale databases.** Hij weigert elke `DATABASE_URL` die, zoals de databasedriver ze leest, niet
  naar `127.0.0.1` of `localhost` op poort 54322 (de lokale Supabase) wijst, en elke URL met `#`, `,`, een tweede `@` of
  `?host=`, `?hostaddr=` of `?port=` (daarmee ziet een URL er lokaal uit terwijl de driver naar een andere server gaat). Hij
  weigert ook elke database die al taken of klanten bevat. Dezelfde controle beschermt de end-to-end-tests. **Niet
  gedetecteerd**: een SSH-tunnel die een echte database op `127.0.0.1:54322` laat antwoorden; zet nooit zo'n tunnel open
  terwijl je de seed of de tests draait. Het
  auditlogboek kan niet leeggemaakt worden (append-only), dus seed nooit een database die je wilt houden.
- **`pnpm test:volume`** voert de echte queryfuncties van de toepassing uit (takenoverzicht per tab en filter, mijn taken,
  klanten zoeken en de klantenlijst, taakdetail, de CSV-export en de vaste queries uit
  [Het auditlogboek raadplegen](#het-auditlogboek-raadplegen)), legt de SQL vast die Drizzle verstuurt en draait daar
  `EXPLAIN (ANALYZE, BUFFERS)` op. Hij faalt bij een sequentiële scan van 10 000 rijen of meer waar een index hoort (een
  aanvaarde uitzondering staat in de test, met reden) en bij een query boven de tijdsgrens (200 ms; 1,5 s voor het bekende
  zware periodefilter van Actief en Alle). De tabel met tijden en plannen staat in het logboek en in de samenvatting van de run.
- **`pnpm test:e2e:volume`** meet in Chromium hoe lang een pagina erover doet tot de eerste rij gegevens zichtbaar is
  (mediaan van vijf keer, na een opwarmronde), en een CSV-download van één maand. Grenzen: 3 s (mediaan) en 6 s (traagste).
  Ontbreekt de volumedata, dan maakt de setup ze zelf aan. De technieker van de tests krijgt het werk van de drukste
  technieker van de seed, zodat "Mijn taken" met de zwaarste realistische geschiedenis gemeten wordt.
- **In CI** staat dit in een eigen workflow, `volume.yml` ("Volume tests"), **geen verplichte controle**: de zes verplichte
  controles blijven even snel. Hij draait (3 tot 5 minuten) op een pull request die `drizzle/`, `src/db/`, `src/lib/tasks/`, `src/lib/customers/`,
  `src/lib/export/`, de seed of de volumetests raakt, op elke push naar `main`,
  elke maandag en met "Run workflow". Een rode run betekent: een query of pagina is veel trager geworden dan de grenzen. Lees
  eerst de samenvatting van de run.

## CI

Elke pull request draait drie jobs: `Lint, typecheck, unit tests, audit`, `End-to-end tests` en
`Database tests`. De laatste twee starten een lokale Supabase op de runner en passen de Drizzle-migraties toe;
`Database tests` draait daarna `pnpm test:db`, `End-to-end tests` draait `pnpm test:e2e`. Acties staan vastgezet op een commit-SHA (vereiste van de Semgrep-scan).
