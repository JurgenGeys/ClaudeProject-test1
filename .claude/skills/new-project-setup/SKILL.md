---
name: new-project-setup
description: Checklist om een nieuw klantproject op te zetten met dezelfde kwaliteits- en beveiligingsaanpak: GitHub-instellingen (secret scanning, push protection, Dependabot, ruleset met de zes verplichte controles), eigen Supabase-project in de EU met Enforce SSL en Auth-limieten, Vercel in fra1 met omgevingsvariabelen, Node-LTS en de eerste beveiligingsaudit. Gebruik bij de start van elk nieuw project.
---

# Nieuw klantproject opzetten

Deze checklist is voor Jurgen en de agents samen. **Agents wijzigen geen instellingen** van GitHub, Supabase of
Vercel en geen klantproject: ze maken de lijst, helpen kopiëren en controleren wat in de repository staat.
Instellingen in dashboards doet Jurgen zelf (of samen met een agent die meekijkt). Geheimen (sleutels,
wachtwoorden) gaan nooit via chat, mail of de repository.

De exacte stappen en schermnamen voor Supabase en Vercel staan in de README van het referentieproject
(sectie "Online testomgeving (Vercel + Supabase)", de vetgedrukte alinea "Een echt Supabase-project" onder
"Techniekers uitnodigen", en de Supabase-instellingen onder "Wachtwoord vergeten"). **Volg de dan geldende
README**: het dashboard verandert en de README wordt bijgehouden. Wijkt deze skill af van de README, geldt de
README en meld je het verschil.

## 0. Voorbereiding

- [ ] Goedgekeurde analyse en ontwerp voor het project (anders eerst de analyst en designer; zie `CLAUDE.md`).
- [ ] **Triage en levende specificatie** (zie `CLAUDE.md`, "Triage van een wijziging" en "Levende specificatie"): zie sectie 0b.
- [ ] Repository op basis van het referentieproject: `.claude/` (agents en skills), `CLAUDE.md`,
      `docs/tech-stack.md`, `docs/adr/`, `docs/quality/templates/`, de workflows in `.github/`, `.zap/`,
      `.gitleaks.toml`, `scripts/ci/`.
- [ ] Klantspecifieke tekst (README, `docs/analysis`, `docs/design`) vervangen; geen klantgegevens of
      geheimen uit het referentieproject meenemen.
- [ ] Node-LTS: `engines.node`, `.nvmrc` en `node-version` in alle workflows gelijk op de huidige LTS-major
      (zie `docs/tech-stack.md`); `@types/node` volgt dezelfde major.
- [ ] Open keuzes in `docs/tech-stack.md` beslist (en in een ADR) voor het bouwen begint.
- [ ] **Huisstijl** (zie `CLAUDE.md`: een vaste stap tussen analyse en ontwerp), zie sectie 0a.

### 0a. Huisstijl

De designer maakt na de goedgekeurde analyse een klein designsysteem (`docs/design/huisstijl.md`, volgens
`docs/quality/templates/huisstijl.md`). Het sjabloon start met de **Elmija-basisstijl** zodra die bestaat;
tot dan is het huidige standaard shadcn-thema (zwart en grijs) het vertrekpunt. De klant past dat aan met zijn eigen huisstijl.
De hoofdsessie zet de huisstijl om in een Claude Design System-artefact "Huisstijl <klant>"; Jurgen en de klant keuren ze
daarin goed. Elk schermontwerp komt daarna als klikbaar prototype in een Claude Design-canvas in dat Design System
(zie `CLAUDE.md`, Huisstijl en prototype in Claude Design).

- [ ] **Aan te leveren door Jurgen en de klant** (issue met label `actie: Jurgen`, en `klantvraag` voor wat
      de klant moet leveren): logo in vectorformaat (SVG), kleuren (kleurcodes), lettertype (en of de
      licentie zelf hosten toelaat), gewenste toon, en waar de huisstijl al gebruikt wordt (website, facturen).
      Heeft de klant niets, dan keurt Jurgen een eenvoudig voorstel van de designer goed.
- [ ] Huisstijl goedgekeurd door Jurgen (en de klant) vóór het schermontwerp start.
- [ ] Tokens overgenomen in `src/app/globals.css` (licht, en donker indien gewenst); contrastcontrole met de
      gemeten verhoudingen in `docs/design/huisstijl.md`; `src/app/contrast.test.ts` en de axe-tests groen.
- [ ] Favicon en app-icoon voor het beginscherm van de gsm geleverd; geen standaard Next.js-favicon meer.
- [ ] **Supabase-e-mailsjablonen** voor de mails die kunnen vertrekken (uitnodiging, wachtwoord vergeten,
      e-mailadres wijzigen, reauthentication; niet "e-mail bevestigen", want zelf aanmelden staat uit) in het
      Nederlands en in huisstijl in `supabase/templates/`, met per sjabloon de juiste plaatshouder behouden
      (uitnodiging en wachtwoord vergeten: `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=…`;
      e-mailadres wijzigen: `{{ .ConfirmationURL }}`; reauthentication: de code `{{ .Token }}`; zie de README en
      `docs/quality/templates/huisstijl.md`), een blok `[auth.email.template.*]` in `supabase/config.toml` per sjabloon en een
      README-regel; en **per Supabase-project** ingesteld (zie sectie 2): het
      dashboard van elk klantproject heeft eigen sjablonen, ze volgen niet automatisch uit de repository.

### 0b. Triage en levende specificatie

De werkwijze voor wijzigingen gaat mee met de repository (`CLAUDE.md`, `.claude/agents/`) en geldt vanaf de eerste taak:

- [ ] De analyse (`docs/analysis/<onderwerp>.md`) heeft een **wijzigingslog** bovenaan en elk acceptatiecriterium een
      **id** (`US-01 AC-1`), volgens het formaat in `.claude/agents/analyst.md`. Id's zijn uniek over alle analyses.
- [ ] `scripts/ci/check-ac-coverage.mts`, `scripts/ci/ac-coverage.mts` en `scripts/ci/ac-coverage-baseline.json` zijn
      meegenomen; de **baseline is leeg** (`"entries": []`) voor een nieuw project, en de stap "Acceptance criteria have tests" staat in de
      verplichte job "Lint, typecheck, unit tests, audit" (zo verandert de ruleset niet).
- [ ] Nieuwe, nog niet gebouwde stories staan in de analyse op **Gepland** met een issue (`**Status:** Gepland (issue #nn).`); de
      bouw-PR haalt de markering weg, samen met de tests.
- [ ] Het script draait groen op de eerste PR. Het script faalt bij een Must-criterium zonder test; dat is de bedoeling.
- [ ] Elk nieuw issue bevat de **triage** (groot of klein, met reden); bij twijfel het label `beslissing`.
- [ ] **Prototype**: per epic een klikbaar prototype in een Claude Design-canvas, in het Design System van de klant, door de
      hoofdsessie gemaakt als privé-artefact; de link staat in het ontwerp. De HTML-schetsen in `docs/design/screens/<onderwerp>/`
      blijven de werkspecificatie. Jurgen beslist of hij het prototype met de klant deelt (`actie: Jurgen`). Feedback wordt een `klantvraag`-issue; het ontwerp is pas
      goedgekeurd als die beantwoord zijn. Geen publieke hosting zonder beslissing van Jurgen.
- [ ] Bij elke grote wijziging blijft de specificatie kloppen: analyse, ontwerp en traceerbaarheid bijgewerkt, vervallen stories
      blijven staan met datum.

## 1. GitHub-instellingen (Jurgen)

- [ ] **Secret scanning** aan (Settings, Advanced Security / Code security).
- [ ] **Push protection** aan: een commit met een herkend geheim wordt geweigerd.
- [ ] **Dependabot alerts en security updates** aan; `.github/dependabot.yml` aanwezig (acties en npm).
- [ ] Workflows laten draaien op een eerste PR, zodat de controles bestaan (GitHub toont een controle pas in
      de lijst nadat hij gedraaid heeft).
- [ ] **Ruleset "main beschermen"** (Settings, Rules, Rulesets): pull request verplicht, geen directe pushes, geen
      force-push, en **Require status checks to pass** met deze **zes verplichte controles** (exacte namen,
      bron GitHub Actions):
  1. Lint, typecheck, unit tests, audit
  2. End-to-end tests
  3. Security scan (Semgrep)
  4. Secret scan (gitleaks)
  5. Database tests
  6. OWASP ZAP passive scan
- [ ] Controleer dat de ZAP-job altijd een resultaat rapporteert (hij slaat zichzelf over bij enkel docs; de
      workflow start altijd, zonder padfilter op de trigger).
- [ ] Merge doet enkel Jurgen. Overweeg een `CODEOWNERS`-bestand voor `.github/` en `scripts/ci/` (vraagt
      goedkeuring: het is een beveiligingsinstelling).
- [ ] E-mailmeldingen voor Actions aan (een mislukte geplande scan wordt gemaild); let op: geplande workflows
      stoppen na 60 dagen zonder activiteit.
- [ ] Environments met geheimen (bv. `test`) beperkt tot de branch `main`.
- [ ] Labels aanmaken: `bouwtaak`, `opvolgpunt`, `beslissing`, `klantvraag`, `later`, `actie: Jurgen`,
      `prio: must`, `prio: should`, `prio: could`.

## 2. Supabase: eigen project per klant (Jurgen)

Elke klant krijgt een **eigen Supabase-project** (zie ADR-0002).

- [ ] Regio **Central EU (Frankfurt)**: verplicht, de data blijft in de EU.
- [ ] Database-wachtwoord door Supabase laten genereren, in de wachtwoordbeheerder bewaren.
- [ ] **Allow new users to sign up** uit, vóór de applicatie online komt.
- [ ] **Enforce SSL on incoming connections** aan (Database, Settings, SSL Configuration); daarna controleren
      dat de app en de workflow "Deploy database" nog werken.
- [ ] **Auth-limieten** (Authentication, Rate Limits) nakijken: aanmelden, tokencontroles en mails per uur niet
      hoger dan de standaard, strakker als het plan het toelaat; noteer wat het plan niet laat wijzigen.
      Samen met Jurgen; een agent wijzigt ze niet.
- [ ] Wachtwoord- en e-mailinstellingen (Secure password change, minimale lengte en samenstelling, Secure email
      change, Confirm email): exact zoals de README voorschrijft.
- [ ] Site URL en Redirect URLs: exact `<SITE_URL>/auth/confirm`, **geen wildcards**. Mailsjablonen uit
      `supabase/templates/` (in huisstijl, Nederlands; ingesteld in dit project, zie sectie 0a). Email OTP-geldigheid ingesteld.
- [ ] **Eigen SMTP** (de ingebouwde mailserver is enkel voor testen): Jurgen beslist per klant welke mailserver of
      verzenddienst (issue #394); stappen in de README, "Eigen SMTP instellen in een Supabase-project". Het wachtwoord
      staat enkel in Supabase.
- [ ] Rol in `DATABASE_URL` kan `auth.users` lezen (controle uit de README).
- [ ] Migraties enkel via de GitHub-workflow "Deploy database", nooit met de hand in het dashboard.
- [ ] Controleer RLS op elke tabel (in dezelfde migratie als de tabel) en dat de Data API geen tabellen
      onbedoeld blootstelt.

## 3. Vercel (Jurgen)

- [ ] Regio **Frankfurt (`fra1`)** (staat in `vercel.json`); commercieel gebruik vraagt het Pro-plan.
- [ ] Omgevingsvariabelen enkel op **Production** (een preview toont dan een configuratiefout en raakt geen data):
      `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_COMPANY_NAME`
      (optioneel), `SUPABASE_SECRET_KEY`, `DATABASE_URL` (Transaction pooler, poort 6543, met `sslmode`),
      `COMPANY_PHONE` (optioneel), `SITE_URL` (na de eerste deploy).
- [ ] Alles met `NEXT_PUBLIC_` komt in de browser: **nooit** een geheim (secret key, database-string) achter
      zo'n naam.
- [ ] Na de eerste deploy: kijk of Vercel zelf ook HSTS zet (dubbele header), controleer de headers met
      `curl -I`, en controleer dat de IP-header (`x-forwarded-for`) betrouwbaar is voor de aanmeldlimiet.
- [ ] Logs: zoektermen en tokens in de URL kunnen in de logs komen; geen echte persoonsgegevens in de
      testomgeving.

## 4. Eerste beveiligingsaudit en kwaliteitsrapport

- [ ] Alle zes verplichte controles groen op `main`.
- [ ] **Eerste beveiligingsaudit** door de agent `security-auditor` (verplicht vóór de eerste klantlevering),
      rapport in `docs/quality/`, opvolgissues aangemaakt. Alle Kritieke en Hoge bevindingen opgelost of door Jurgen
      schriftelijk aanvaard.
- [ ] **Kwaliteitsrapport** volgens de skill `quality-report`.
- [ ] Dashboardinstellingen die de audit niet kon zien (sectie "Wat niet nagegaan kon worden") door Jurgen
      bevestigd.
- [ ] Afspraak over periodieke audit (minstens jaarlijks, en na grote wijzigingen).

## 4b. SonarQube Cloud en Aikido (informatief, Jurgen)

Een tweede opinie op codekwaliteit en beveiliging. Beide zijn gratis en **blokkeren niets**; ze zijn geen
verplichte controle en vervangen Semgrep en de audit niet. Agents stellen dit niet zelf in. Label elke stap met
`actie: Jurgen` (zie `CLAUDE.md`).

- [ ] `actie: Jurgen`: **SonarQube Cloud** (sonarcloud.io) koppelen aan de GitHub-repository en het project
      importeren; duplicatie en cognitieve complexiteit worden gemeten (richtlijn "Onderhoudbaarheid").
- [ ] `actie: Jurgen`: **Aikido** (gratis) koppelen aan dezelfde repository als informatieve tweede opinie.
- [ ] `actie: Jurgen`: `sonarcloud.io` toevoegen als toegelaten domein in de Claude-instellingen, zodat agents de
      resultaten kunnen lezen voor review en kwaliteitsrapport.
- [ ] Noteer de eerste meting (duplicatie, hoogste cognitieve complexiteit) in `docs/tech-stack.md`.

## 5. Na de start

- [ ] Eerste gebruiker via het seed-script of de workflow; daarna het tijdelijke seed-wachtwoord (secret)
      verwijderen en het wachtwoord wijzigen.
- [ ] Back-ups en bewaartermijn van persoonsgegevens met de klant afspreken (GDPR, recht op wissen).
- [ ] Wie bij de klant beheerrechten heeft, en wat er gebeurt als iemand vertrekt.
