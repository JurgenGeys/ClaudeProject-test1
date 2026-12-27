# ADR-0014: Dagelijkse factuurvoorstellen: planner, beveiligde start, melding en bewaring

- **Status**: Beslist (Jurgen, 23/12/2026, #269: planner A, Vercel Cron; melding M2 tot #49 beslist is)
- **Datum**: 2026-12-22
- **Beslist door**: Jurgen
- **Issue**: #251 (epic facturatie), #241 (klantvragen); hangt samen met #49 / K6 (eigen mailprovider), ADR-0004 (Vercel),
  ADR-0007 (auditlogboek)
- **Ontwerp**: `docs/design/taakplanning-facturatie.md`, hoofdstuk 6 ("De dagelijkse run")
- **Nummer**: 0014, zoals gevraagd; 0012 en 0013 kunnen door de kalender- en offline-epic gebruikt worden.

## Samenvatting voor Jurgen

- De toepassing moet elke avond zelf factuurvoorstellen klaarzetten (US-66). Vandaag bestaat er **geen enkele geplande taak**
  in de toepassing. Er is dus een **planner** nodig die de run start, en die keuze is structureel.
- De run zelf is ontworpen zodat hij **twee keer mag lopen of een dag mag overslaan** zonder dubbels of gaten (databaseregel:
  een taak zit in hoogstens één meetellend voorstel). De planner hoeft dus niet perfect te zijn.
- De start is beveiligd met een **geheim dat enkel op de server staat**; zonder dat geheim gebeurt er niets (US-66 AC-9).
- **Probleem**: de analyse wil dat Jurgen **per e-mail** verwittigd wordt als de run mislukt, "via de bestaande mailprovider"
  (A89). Die provider bestaat nog niet: K6 (#49) is open, en de ingebouwde mail van Supabase verstuurt enkel aanmeld-mails.
- **Bewaring**: de geschiedenis van voorstellen en prijzen staat in gewone tabellen (A86, voorlopig 7 jaar). Het auditlogboek
  blijft 12 maanden zoals ADR-0007. **Geen afwijking van ADR-0007 nodig.**

**Advies**: planner **A (Vercel Cron via `vercel.json`)**, en voor de melding **M2 (een dagelijkse bewaking in GitHub
Actions)** tot K6 beslist is; daarna **M1 (e-mail via de gekozen K6-dienst)**. Bewaring: zoals hieronder, niets wissen in
deze versie.

## Context

- Hosting: Vercel, functies in Frankfurt (ADR-0004). Vercel-configuratie mag in `vercel.json`, maar geen `@vercel/*`-pakketten
  zonder goedkeuring. Elke klant heeft een eigen Vercel-project en een eigen Supabase-project (ADR-0002).
- Een functie op Vercel heeft een **tijdslimiet**. De route zet die met `maxDuration` (route segment config van Next.js,
  die Vercel als limiet van de functie gebruikt; de grens per plan staat in de documentatie van Vercel, niet nagegaan voor
  ons plan). De run werkt met een tijdsbudget van 50 seconden en gaat de volgende keer verder.
- Volgens het vooronderzoek (`docs/research/2026-12-21-facturatie-onderzoek.md`, punt D2, met als bronnen
  vercel.com/docs/schedules/cron-jobs/usage-and-pricing, bijgewerkt 05-11-2026, en
  vercel.com/docs/schedules/cron-jobs/manage-cron-jobs, bijgewerkt 11-12-2026): Vercel Cron draait op Hobby hoogstens één keer
  per dag, ergens binnen het gekozen UTC-uur; op Pro per minuut. Het draait **enkel op de productie-deployment**, niet op
  previews. Vercel probeert **niet opnieuw** bij een fout, en een taak kan **wegvallen of twee keer draaien**. Cron werkt in
  **UTC** (België is UTC+1, in de zomer UTC+2). Volgens dezelfde bronnen noemt Vercel Cron Jobs "legacy" en migreert het naar
  "Schedules" met tijdzones. Supabase Cron (`pg_cron`) draait in de database en logt elke run (supabase.com/docs/guides/cron).
- Volume: een KMO van 0 tot 20 werknemers heeft enkele tot enkele tientallen afgewerkte taken per dag.
- Eisen uit de analyse (Bijlage A, "Dagelijkse run"): enkel de geplande start of een aangemelde backoffice-gebruiker kan
  starten; geen anonieme start; geheim enkel op de server; twee runs tegelijk geven geen dubbels; een mislukking is zichtbaar
  voor de backoffice en meldt zich bij Jurgen per e-mail.

## Wat in elk geval geldt (los van de keuze)

- De run is een gewone servicefunctie (`src/lib/invoicing/run.ts`), aangeroepen door een route handler
  `GET /api/cron/daily-invoicing` (geplande start) of door de Server Action `restartRun` (knop **Opnieuw starten**, enkel
  backoffice).
- **Idempotent**: een uniek partieel index `invoice_proposal_tasks(task_id) where counts` maakt een tweede voorstel voor
  dezelfde taak onmogelijk; elke taak in een eigen transactie; een rij `invoicing_runs` met `outcome = running` (uniek) laat
  maar één run tegelijk toe; een run die langer dan 15 minuten "loopt", geldt als vastgelopen.
- **Inhalen**: de run neemt alle in aanmerking komende taken, niet "die van vandaag". Een overgeslagen dag wordt dus de
  volgende keer ingehaald.
- **Bewaking in de toepassing**: F2 en B1 tonen een rode melding met **Opnieuw starten** als de laatste run mislukte,
  vastliep, of als er meer dan 26 uur geen geslaagde run was.

## Opties voor de planner

### A. Vercel Cron in `vercel.json` (aanbevolen)

`"crons": [{ "path": "/api/cron/daily-invoicing", "schedule": "0 19 * * *" }]` (20:00 in de winter, 21:00 in de zomer). Vercel
stuurt het geheim `CRON_SECRET` mee als `Authorization: Bearer …`.

- Voordelen: enkel configuratie in `vercel.json` (binnen ADR-0004), geen pakket, geen nieuwe leverancier; draait in
  Frankfurt naast de database; het geheim per Vercel-project = per klant; eenvoudig te testen (de route is een gewone
  route handler).
- **Uitzondering: een GET met een neveneffect.** Elders in de toepassing verandert een GET nooit gegevens. Vercel Cron stuurt
  echter enkel een GET. Dat is hier aanvaardbaar omdat het adres zonder het geheim niets doet (401), nergens in een link of
  pagina staat (dus geen prefetch, crawler of klik), en de run idempotent is (twee keer lopen maakt geen dubbels).
- Cron draait enkel op productie: op een preview start niets vanzelf; testen gebeurt met **Opnieuw starten** of in de
  route-tests.
- Nadelen: geen nieuwe poging bij een fout, en een run kan wegvallen (opgevangen door het inhalen en de melding na 26 uur);
  het uur is in UTC (een uur verschil tussen zomer en winter; of de klant dat erg vindt: V80); op Hobby ergens binnen het uur
  (commercieel gebruik vraagt toch Pro, ADR-0004); de migratie naar "Schedules" moet later gevolgd worden.

### B. Supabase Cron (`pg_cron` + `pg_net`) die het startadres oproept

- Voordelen: logt elke run in `cron.job_run_details`; tijdzone-onafhankelijk van Vercel; ADR-0007 noemt `pg_cron` als latere
  mogelijkheid.
- Nadelen: twee extensies per Supabase-project; het geheim moet in Supabase Vault en in Vercel staan (twee plaatsen, per klant);
  de opzet gebeurt in SQL buiten Drizzle of met een handgeschreven migratie die per omgeving een andere URL nodig heeft; geen
  nieuwe poging; meer bewegende delen voor dezelfde uitkomst.

### C. Geplande workflow in GitHub Actions die het startadres oproept

- Voordelen: GitHub mailt Jurgen automatisch als de workflow faalt (de melding zit erin); geen nieuwe leverancier.
- Nadelen: wijziging van de CI-configuratie (goedkeuring); per klant een environment met de URL en het geheim; geplande
  workflows kunnen bij drukte enkele minuten tot langer vertraagd worden of wegvallen; de productie van de klant hangt dan af
  van de CI-omgeving van Elmija.

### D. Geen planner: de run start bij het eerste bezoek van de backoffice na het uur

Zoals de opschoning van het auditlogboek (ADR-0007), in `after()`.

- Voordelen: geen infrastructuur, geen geheim.
- Nadelen: niet "automatisch, dagelijks" (letterlijke input): zonder bezoek geen run; het werk komt op het verzoek van een
  gebruiker; een mislukking is minder voorspelbaar. Niet aanbevolen.

## Opties voor de melding aan Jurgen (US-66 AC-6, A89)

- **M1. E-mail via de mailprovider van K6** (bv. een EU-dienst met een HTTP-API, aangeroepen met `fetch`, dus geen nieuw
  pakket). Kan pas als K6 beslist is: nieuwe leverancier, verwerkersovereenkomst, API-sleutel per klant als omgevingsvariabele.
  Inhoud: enkel "de dagelijkse facturatie van <klant> is mislukt op <datum>, soort fout <vaste waarde>", geen klantgegevens.
- **M2. Dagelijkse bewaking in GitHub Actions** (aanbevolen tot M1 kan): een geplande workflow, een uur na de run, vraagt per
  klant `GET /api/cron/daily-invoicing/health` op en faalt als de laatste run mislukte, vastliep of ouder is dan 26 uur. Dat
  adres vraagt een **eigen geheim** `INVOICING_HEALTH_SECRET` dat **enkel lezen** toelaat; het is **niet** `CRON_SECRET`, zodat
  wie de bewaking kan lezen (de GitHub-environment) de run niet kan starten. Zonder of met een fout geheim: 401 zonder inhoud. GitHub mailt Jurgen bij een mislukte workflow. Het antwoord bevat enkel `ok` of een vaste foutcode. Vraagt een
  wijziging van de CI-configuratie (goedkeuring Jurgen) en een environment per klant. Vangt ook een weggevallen Vercel-run op.
- **M3. Geen e-mail**, enkel de melding in de toepassing en de Vercel-logs. Wijkt af van A89 en US-66 AC-6; enkel als Jurgen
  dat zo aanvaardt.

## Bewaring (geen afwijking van ADR-0007)

- Voorstellen, versies, lijnen, geschiedenis, exportbestanden (enkel welke versies erin zaten), prijsversies en
  runs zijn **gewone gegevens**. Ze worden in deze versie **niet gewist** (A86: voorlopig 7 jaar, te bevestigen in V77).
- Het auditlogboek blijft zoals ADR-0007: vaste gebeurtenissen met id's, geen bedragen of vrije tekst, 12 maanden. Zijn
  opschoning wist enkel `audit_events` (databasetest US-74 AC-4).
- Een opschoning na de bewaartermijn komt **later**, als de boekhouder V77 bevestigde, met een eigen ontwerp (wat met klanten
  en taken gebeurt, P8). Tot dan: niets wissen.

## Beslissing

Nog te nemen door Jurgen. Voorstel: **A + M2**, later **M1** zodra K6 beslist is; bewaring zoals hierboven.

## Overwogen alternatieven

Zie B, C en D (planner) en M1, M3 (melding) hierboven.

## Gevolgen

- Positief: geen nieuw pakket; de run is veilig bij overslaan en dubbel lopen; de backoffice ziet altijd of de facturatie
  gelopen is; Jurgen krijgt een melding zonder nieuwe leverancier.
- Negatief / risico's: Vercel probeert niet opnieuw (opgevangen door inhalen, melding en **Opnieuw starten**); UTC-uur
  verschuift een uur met zomer- en wintertijd; M2 maakt de bewaking afhankelijk van GitHub Actions; per klant een extra
  geheim (`INVOICING_HEALTH_SECRET`) dat in Vercel en in de GitHub-environment gelijk moet zijn; de uitzondering "GET met
  neveneffect" voor het startadres.
- Wat agents hierdoor wel en niet mogen doen: de planner enkel in `vercel.json` (geen `@vercel/*`-pakket); de workflow voor
  M2 en elke wijziging van CI-configuratie enkel na goedkeuring van Jurgen; `CRON_SECRET` nooit in code, logs, URL's of een
  `NEXT_PUBLIC_`-variabele; niets uit de facturatietabellen wissen zonder nieuwe beslissing.

## Beveiliging en kwaliteit

- **Wat wordt beschermd, en tegen wie?** Het starten van de run (tegen anonieme oproepen die werk of logregels veroorzaken) en
  de facturatiegegevens (bedragen, klantgegevens) tegen techniekers en buitenstaanders.
- **Wat beschermt de beslissing niet?** Wie het geheim of databasetoegang heeft, kan de run starten of de gegevens wijzigen; de
  triggers tegen wijzigen beschermen tegen fouten in de code, niet tegen opzet (zoals ADR-0007).
- **Autorisatie**: het startadres aanvaardt enkel het geheim (vergeleken met `crypto.timingSafeEqual` op een hash van beide
  waarden); geen sessie geeft toegang, ook geen backoffice-sessie (die gebruikt de knop met `requireRole("backoffice")`). De run
  kan enkel conceptvoorstellen maken (A67). Getest in route- en action-tests.
- **Gegevens**: alles in de eigen Supabase-database van de klant (Frankfurt). De run leest taken, klanten en prijzen en schrijft
  enkel voorstellen. De melding (M1 of M2) bevat geen persoons- of bedragsgegevens.
- **Lekken**: het startadres antwoordt 401 zonder inhoud; het geheim komt nooit in een URL (enkel in een header), log of
  melding; foutcodes zijn vaste waarden.
- **Instellingen buiten de repository**: per klant `CRON_SECRET` (minstens 32 tekens) en `INVOICING_START_DATE` in Vercel; bij M2
  ook `INVOICING_HEALTH_SECRET` (minstens 32 tekens, anders dan `CRON_SECRET`) in Vercel en, met de URL, in een
  GitHub-environment (`CRON_SECRET` staat nooit in GitHub); bij M1 de API-sleutel van de mailprovider. Toe te voegen aan de
  README-checklist per klant.
- **Bewijs**: databasetests voor twee gelijktijdige runs, een gemiste dag en de startdatum; databasetests voor een vervroegde
  startdatum (de run vergelijkt met de grootste `start_date` van de geslaagde runs): vervroegen geeft `failed` met
  `start_date_moved_earlier` en maakt niets, een tweede run met dezelfde vervroegde datum mislukt opnieuw, later zetten slaagt; route-tests voor geen of een fout
  geheim (401, auditregel hoogstens één keer per uur, niets gemaakt); action-test voor **Opnieuw starten** (enkel backoffice);
  een test die een mislukte run nabootst en de melding controleert.
- **Restrisico en opvolging**: K6 (#49) voor M1; de migratie van Vercel Cron naar "Schedules" (opvolgpunt bij de bouw).
- **Herzien wanneer**: K6 beslist is; Vercel Cron vervangt door "Schedules"; de klant een ander uur of meerdere runs per dag
  wil; V77 (bewaartermijn) beantwoord is.
