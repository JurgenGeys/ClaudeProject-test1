---
name: security-review
description: Beoordeel een pull request of de hele toepassing op beveiliging, volgens OWASP Top 10 en ASVS 4.0.3 niveau 2, met de projectchecklist (autorisatie, Zod, RLS, lekken, CSP, axe, bewijs dat tests kunnen falen, CI-workflowbeveiliging). Gebruik bij elke review van een pull request, bij een beveiligingsaudit en wanneer je twijfelt of een wijziging veilig is.
---

# Beveiligingsreview

Deze skill wordt gebruikt door de agents `reviewer`, `tester` en `security-auditor`, en door de developer als
zelfcontrole vóór een pull request klaar is.

## Twee modi

**Pull request (reviewer).** Lees de diff (`git diff origin/main...HEAD`, nadat je main hebt opgehaald met
`git fetch origin +refs/heads/main:refs/remotes/origin/main`; nooit `FETCH_HEAD`, want parallelle sessies delen dat bestand; controleer de head van de PR met `gh api repos/<eigenaar>/<repo>/pulls/<nr> --jq .head.sha`), de
PR-beschrijving en de gewijzigde tests. Loop de checklist hieronder af voor wat de diff raakt. Elke
bevinding krijgt bestand, regel, probleem en reden, en de klasse **Blokkerend**, **Belangrijk** of
**Suggestie**. Wat niet in deze PR wordt opgelost, wordt een issue (zie onderaan).

**Hele toepassing (security-auditor).** Werk de checklist volledig af per ASVS-hoofdstuk, met bewijs per eis
en de ernstschaal H/M/L, en schrijf het rapport met `docs/quality/templates/beveiligingsaudit-rapport.md`.
Zie de agent `.claude/agents/security-auditor.md` voor de werkwijze en wanneer de audit nodig is.

## Checklist

### 1. Autorisatie (ASVS V4, OWASP A01)

- Elke Server Action en route handler begint met `requireRole(...)`, vóór validatie, lezen of schrijven.
- De actor (gebruiker, rol) komt uit de sessie. Velden als `role`, `userId` of `assigneeId` uit een formulier
  worden nooit geloofd.
- Records van anderen: query's filteren op eigenaar (IDOR). Een technieker krijgt voor andermans taak
  hetzelfde antwoord als voor een onbestaande.
- Uitgeschakeld, uitgenodigd zonder wachtwoord, herstelsessie en verlopen sessie zijn aparte toestanden met
  eigen tests.
- Een nieuwe actie, route of pagina staat in de autorisatiematrix (Vitest en e2e). Die tests falen als iets
  ontbreekt; controleer dat de matrix niet versoepeld is.
- Bij een nieuw beheerrecht: kan een backoffice-gebruiker er misbruik van maken zonder spoor? Noem het als
  er geen auditlogboek is.

### 2. Invoer en uitvoer (V5, A03)

- Zod aan de serverkant, altijd, ook als het formulier al valideert. `z` komt uit `src/lib/zod.ts`
  (jitless; anders schendt Zod de CSP). Zod enkel via `src/lib/zod.ts` (afgedwongen door een test of lintregel).
- Ids met `z.uuid()`, vrije tekst met maximumlengte, opsommingen met een vaste lijst; onbekende velden niet
  doorlaten naar de database.
- Geen `dangerouslySetInnerHTML`/`innerHTML`; `tel:`- en kaartlinks gesaneerd; CSV-export neutraliseert
  formules (`= + - @`); LIKE-invoer geëscaped; `sql.raw` enkel met constanten.
- Redirects enkel naar vaste paden, nooit naar een door de gebruiker meegegeven adres.

### 3. Database (V1, V8, A01/A02)

- Row Level Security aan op elke tabel, in dezelfde migratie die de tabel aanmaakt, met een databasetest
  die bewijst dat `anon` en `authenticated` niets kunnen lezen of schrijven.
- Gegevens enkel via Drizzle vanuit server-code; de service role key en `DATABASE_URL` nooit in
  client-code of achter `NEXT_PUBLIC_`.
- Migraties die data verwijderen of hernoemen: goedkeuring van Jurgen eerst.
- Gelijktijdigheid bij statusovergangen: `FOR UPDATE` plus versie, met een racetest.
- Verbinding versleuteld (`sslmode`), en "Enforce SSL" aan in het Supabase-project.

### 4. Aanmelden en sessies (V2, V3, A07)

- Geen eigen loginsysteem: Supabase Auth. Elke aanroep van `signInWithPassword` of `resetPasswordForEmail`
  gaat eerst via de eigen teller (guardtest). Faalt de teller zelf, dan faalt het aanmelden gesloten.
- Geen gebruikersenumeratie: zelfde melding en vergelijkbaar gedrag voor een bestaand en onbestaand adres.
- Sessiekoekjes `HttpOnly`, `Secure` op https, `SameSite=Lax`, begrensde duur (opties via
  `src/lib/supabase/cookie-options.ts`); een test tegen de echte `@supabase/ssr`-bibliotheek bewijst dat alle
  stukken van een gesplitst koekje dezelfde opties krijgen.
- Eenmalige links verbruiken pas bij een klik (POST), niet bij het openen (mailscanners).
- Vertrouw `x-forwarded-for` enkel op het platform dat de header betrouwbaar zet (Vercel).

### 5. Geen lekken (V7, A09)

- Meldingen aan de gebruiker zijn vast en Nederlands: geen uitzonderingstekst, SQL, paden of gegevens van
  anderen.
- Logregels bevatten enkel het fouttype en interne id's: nooit e-mailadres, IP, wachtwoord, token, sleutel of
  zoekterm. Gevoelige waarden staan nooit in URL's of querystrings (ze komen in logs en geschiedenis terecht).
- Geen secrets in code, fixtures, tests, PR-beschrijvingen of workflowlogs. Een gelekt geheim: eerst roteren,
  dan pas opruimen.
- Rapporten en artifacts van scans bevatten geen request- of responsegegevens (kunnen een token bevatten).

### 6. Browser en headers (V14, A05)

- Beveiligingsheaders aanwezig op pagina's, statische bestanden, downloads, redirects en 404's: CSP,
  `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP/COEP, HSTS
  in productie, geen `X-Powered-By`. Waarden staan op één plaats (`src/lib/security-headers.ts`).
- **CSP-fixture in e2e**: elke e2e-spec gebruikt de gedeelde testfunctie uit `e2e/support/test.ts`, die faalt
  bij een CSP-schending of een door een header geblokkeerd verzoek. Eigen browsercontexts enkel via de
  bewakende fixture in `e2e/support/test.ts`.
- Wees eerlijk over wat de CSP niet doet (bv. met `'unsafe-inline'` is ze geen tweede verdedigingslinie
  tegen XSS) en leg een versoepeling vast in README en een issue.

### 7. Toegankelijkheid en kwaliteit

- **axe** (WCAG 2.1 A/AA) voor elk nieuw of gewijzigd scherm, op laptop en gsm, met foutstaat, lege toestand
  en dialogen. Een zichtbare tekst moet in de toegankelijke naam van een knop of link voorkomen
  (`label-content-name-mismatch`).
- Foutmeldingen en statusmeldingen zijn een `status` met focus, zodat een schermlezer ze één keer voorleest.

### 8. Tests bewijzen iets

- Bij een bugfix of beveiligingsmaatregel is er een test die **zonder de wijziging faalt**. Controleer dat
  (tijdelijk de oplossing terugdraaien of de voorwaarde omkeren) en noteer het in de PR of het rapport.
- Een test die nooit kan falen (assert op eigen mock, altijd-waar-voorwaarde, `try/catch` die alles slikt) is
  een bevinding.
- Geen tests uitgeschakeld, overgeslagen of verzwakt; drempels voor codedekking worden nooit verlaagd.
- Integratietests met de echte bibliotheek (bv. `@supabase/ssr`) boven een mock van de bibliotheek.
- Tests die enkel in CI draaien (e2e, databasetests, ZAP) zijn eerlijk gemeld als "niet lokaal gedraaid";
  de CI-run bewijst ze. Keur niet goed zonder groene CI.

### 9. CI-workflows en scripts (A05, A08)

- Elke `uses:` op een volledige commit-SHA (versie in commentaar); images op digest; geen `latest`.
- `permissions:` minimaal, standaard `contents: read`; per job verruimen enkel waar nodig.
- `actions/checkout` met `persist-credentials: false`.
- **Geen injectie**: nooit `${{ github.event.pull_request.title }}`, branchnamen, bestandsnamen of
  andere door gebruikers beïnvloedbare waarden rechtstreeks in `run:`; zet ze in `env:` en citeer ze. Geen
  `pull_request_target` met code van de PR. Bestandsnamen veilig tonen in logs en samenvattingen.
- Verplichte controles rapporteren altijd een resultaat: geen padfilter op de trigger (de controle blijft
  anders op "Expected - waiting for status" staan); overslaan gebeurt binnen de job en de job slaagt dan.
- Enkel het opstarten van infrastructuur mag één keer worden herhaald, nooit tests.
- Binaries en downloads met gecontroleerde checksum. Dependabot staat aan; `pnpm audit` blokkeert.
- CI-wijzigingen en beveiligingsinstellingen vragen goedkeuring van Jurgen.

### 10. Afhankelijkheden en documentatie

- Geen nieuwe dependency zonder goedkeuring van Jurgen; zeg in de PR welke en waarom.
- Is een ADR of `docs/tech-stack.md` achterhaald door de wijziging, dan is dat een beslissing voor Jurgen.
- Beschrijf in README en PR ook wat **niet** beschermd of **niet** nagegaan is.

## Bewijs en ernst

Elke bevinding heeft bewijs (bestand en regel, test, proef, CI-job). Ernstschaal:

- **Hoog**: een buitenstaander of gewone gebruiker kan realistisch gegevens lezen of wijzigen, of een
  kritieke verdediging ontbreekt volledig.
- **Middel**: verdediging zwak of onvolledig, misbruik vraagt extra voorwaarden.
- **Laag**: verharding of kleine afwijking. **Info**: opmerking of positieve vaststelling.
- Alleen "Kritiek" als een anoniem persoon rechtstreeks gegevens kan lezen of wijzigen.

## Open punten worden issues

Wat niet in de PR wordt opgelost, wordt een GitHub-issue met label `opvolgpunt` (open keuze: `beslissing`;
vraag aan de klant: `klantvraag`), via de REST API (GraphQL werkt niet vanuit Claude Code):

```bash
gh api repos/<eigenaar>/<repo>/issues -f title="H2: ..." -f body="..." -f 'labels[]=opvolgpunt'
```

Zoek eerst of het issue al bestaat. Vermeld het nummer in het rapport of de review. Je lost zelf niets op in
de rol van reviewer of auditor.
