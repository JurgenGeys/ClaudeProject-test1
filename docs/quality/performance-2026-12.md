# Prestaties bij realistische volumes, december 2026

|               |                                                                                                                                                                                                                   |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Project**   | Webapplicatie taakplanning (Next.js, Supabase Postgres, Drizzle, Vercel fra1)                                                                                                                                     |
| **Datum**     | 21 december 2026                                                                                                                                                                                                  |
| **Opgesteld** | Claude (agent). Jurgen gaf op 21/12/2026 de opdracht voor de volumetest; de resultaten en conclusies zijn nog niet door hem nagelezen                                                                             |
| **Doel**      | Hard bewijs dat de toepassing vlot blijft met de gegevens van een druk bedrijf, en weten waar de grens van de huidige opzet ligt                                                                                  |
| **Bewijs**    | `pnpm volume:seed`, `pnpm test:volume`, `pnpm test:e2e:volume`; CI-workflow "Volume tests" ([run 50824137117](https://github.com/JurgenGeys/ClaudeProject-test1/actions/runs/50824137117), resultaten in het log) |

## 1. Conclusie in gewone taal

**Met 10 jaar aan gegevens van een bedrijf met 20 techniekers (250 000 taken, 3 000 klanten) blijft de toepassing bruikbaar.**
In een echte browser staat elke gemeten pagina na 0,3 tot 0,8 seconde met gegevens op het scherm (grens in de test: 3 seconden; de
meeste pagina's 0,35 tot 0,65 s, het klantdetail van de drukste klant 0,56 tot 0,73 s (runs A tot C; een latere run: 0,73 s) en "Alle, één jaar" 0,53 tot 0,64 s). Daarvan is
± 0,3 s de vaste kost van aanmelding en pagina; de database zelf is het kleinere deel.

Tijd in de database per scherm (alle queries samen, na de aanpassingen; lokaal = 2 vCPU, CI = GitHub-runner):

| Scherm                                       | Lokaal (ms) |   CI (ms) |
| -------------------------------------------- | ----------: | --------: |
| Takenoverzicht, een tab (tellingen en lijst) |   59 tot 84 | 48 tot 64 |
| Takenoverzicht, Gefactureerd, pagina 40      |          88 |        62 |
| Takenoverzicht, Gefactureerd, één maand      |          69 |        56 |
| Takenoverzicht, Geannuleerd, één jaar        |          84 |        60 |
| **Takenoverzicht, Alle, één jaar**           |     **535** |   **408** |
| Mijn taken, Te doen / Afgewerkt              |      2 / 24 |     1 / 8 |
| Klantenlijst (pagina 1, pagina 30, zoeken)   |   10 tot 22 |  6 tot 18 |
| Klanten zoeken                               |     1 tot 9 |  1 tot 10 |
| Klantdetail (gemiddelde / drukste klant)     |      3 / 14 |    1 / 10 |
| Taakdetail                                   |           3 |         4 |
| CSV-export, één maand / één jaar             |    22 / 172 |  16 / 112 |
| Auditlogboek, 9 vaste queries                |         < 3 |       < 2 |

**De meting vond ook wat niet goed was, en dat is opgelost.** Zonder aanpassing deed de lijst "Gefactureerd" er 0,4 tot 0,8
seconde over (en dat wordt meer naarmate er meer gefactureerde taken komen), de klantenlijst 0,13 tot 0,18 seconde, en lazen
tellingen met een periodefilter alle taken. Na de aanpassingen (sectie 4) is dat 30 tot 90 ms lokaal.

**Wat niet beter werd, en wat nog trager is.**

- **"Alle, één jaar" werd niet sneller, en in een meting trager** (646 ms voor, 879 ms in een eerdere meting na, 535 tot 638 ms in de
  laatste; CI 386 tot 451 ms): de tellingen werden sneller, de lijst niet, en de lijst schommelt tussen 530 en 880 ms op deze
  machine. Een index kan dat niet oplossen (sectie 5). Het blijft onder de grens van 1,5 s van de test, maar het is het traagste scherm.
- Het **klantdetail** van de drukste klant (2 880 taken) toont alle taken op één pagina: 20 000 elementen, 0,56 tot 0,73 s in de browser (runs A tot C, sectie 4.2; een latere run, 50880585887: 0,73 s).
- Een **CSV-export van een heel jaar** (21 000 rijen) duurt 0,1 tot 0,2 seconde in de database; het bestand is ± 5 MB.
- De **tellingen** op de tabs Afgewerkt en Gefactureerd tellen nu via de afmelding (zodat het getal op een tab altijd overeenkomt met
  wat de tab toont). Dat kost bij 250 000 taken ± 10 ms extra per paginaweergave, bij 1 000 000 taken ± 100 ms (sectie 6).

**De grens van de huidige opzet** (sectie 6): schermen die één rij openen (taak, mijn taken, klantenlijst, auditlogboek) groeien niet
mee. De schermen die alle taken tellen of een periode over twee tabellen filteren worden lineair trager: bij **2 maal** zoveel data
(500 000 taken) komen de tellingen per tab op ± 100 tot 125 ms, de tab met een maand op ± 120 ms en de jaarexport op ± 185 ms; bij
**4 maal** (1 000 000 taken) kost het tellen per tab 0,2 seconde en het periodefilter op "Alle" 4 seconden. Een grotere
Supabase-compute lost dat niet op; een aanpassing van de query of het datamodel wel. Gelijktijdig gebruik is **niet** gemeten (sectie 7).

**Wat ik niet kon doen.** Docker en Supabase draaien hier niet. De databasetests en de end-to-end-tests draaiden dus in CI;
lokaal draaide ik de volumetest van de queries en de bestaande databasetests (444 van 453 geslaagd; de 9 die falen
gebruiken Supabase-tabellen die in gewone PostgreSQL niet bestaan, ze slagen in CI) tegen een gewone PostgreSQL 16. De
paginametingen in de browser draaiden enkel in CI, en schommelen van run tot run (sectie 4.2).

## 2. Wat er gemeten is

De seed (`scripts/volume/seed-volume.mts`) maakt verzonnen data in de database zelf (`generate_series`, ± 15 seconden). Hij
weigert elke database die niet lokaal is en elke database die al taken of klanten bevat.

| Wat                              | Aantal                                                                                         | Opmerking                                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Taken                            | **250 000**, over 10 jaar                                                                      | 25 000 per jaar, op werkdagen; de laatste twee weken zijn gepland werk                               |
| Status                           | 235 003 gefactureerd, 13 372 geannuleerd, 850 afgewerkt, 621 toegewezen, 126 open, 28 opgepikt | Oude taken: 94,5 % gefactureerd, 5,4 % geannuleerd; de lijst "Actief" telt 1 625 taken               |
| Afmeldingen (`task_completions`) | **235 853**, waarvan 8 % met gecorrigeerde uren                                                | Een afmelding per afgewerkte of gefactureerde taak                                                   |
| Klanten                          | **3 000**                                                                                      | Een paar grote klanten en een lange staart: de drukste klant heeft 2 880 taken                       |
| Gebruikers                       | **20 techniekers, 3 kantoorgebruikers**                                                        | De drukste technieker heeft ± 25 000 taken                                                           |
| Auditlogboek                     | **67 920 rijen**                                                                               | Enkel de laatste 12 maanden: dat is de bewaartermijn (ADR-0007), oudere rijen ruimt de toepassing op |
| Grootte van de database          | 196 MB                                                                                         | Tabellen met indexen: taken 112 MB, afmeldingen 51 MB, auditlogboek 24 MB                            |

De toepassing werd niet met echte gegevens vergeleken: een echt bedrijf heeft langere instructies en meer variatie. Dat maakt
de rijen groter, niet het aantal.

## 3. Hoe er gemeten is

1. **`pnpm test:volume`** (Vitest, `src/db/volume/queries.volume.test.ts`). Voor elk scherm wordt de echte queryfunctie van de
   toepassing uitgevoerd; de SQL die Drizzle verstuurt wordt opgevangen en met `EXPLAIN (ANALYZE, BUFFERS)` uitgevoerd (mediaan
   van drie keer). Twee controles: (a) **geen sequentiële scan van 10 000 rijen of meer** waar een index hoort (een scan van een
   kleine tabel, of die uitdrukkelijk als aanvaard staat met een reden, telt niet); (b) **de tijd per query onder 200 ms** (1,5 s
   voor het bekende zware periodefilter), en de som van een scherm onder 500 ms. De grenzen zijn ruim: een kapotte index of plan
   is een factor 10 trager, geen 30 %.
2. **`pnpm test:e2e:volume`** (Playwright, `e2e/volume/`): de tijd vanaf het openen van de pagina tot de eerste rij met gegevens
   zichtbaar is, op het productiebouwsel in Chromium; mediaan van vijf keer na een opwarmronde. Grenzen: 3 s (mediaan) en 6 s (traagste).
3. Het bewijs dat de test kan falen: ik haalde de verbeteringen uit sectie 4 weg en de test faalde met meer dan dertig meldingen (o.a. "Gefactureerd:
   sequentiële scan van `tasks` (249 999 rijen) waar een index hoort", "375 ms, grens 200 ms", "klantenlijst 309 ms"). Zonder de index
   op het auditlogboek faalden de twee queries die zonder tijdsgrens op `action` filteren.

## 4. Resultaten

### 4.1 Wat de meting aanwees en wat is aangepast

Tijden in milliseconden, voor een scherm: alle queries samen, op één en dezelfde lokale machine (2 vCPU, PostgreSQL 16) voor en na.
"CI" is de tijd na de aanpassing op de GitHub-runner (run 50847597574).

| Scherm                                                   |        Voor |                             Na (lokaal) |                      Na (CI) | Aanpassing                                                                                                                                                |
| -------------------------------------------------------- | ----------: | --------------------------------------: | ---------------------------: | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Takenoverzicht, tab Gefactureerd, pagina 1               |         376 |                                      70 |                           49 | De lijst vereist een afmelding: de database loopt nu door de index op `completed_at` en stopt na een pagina (400 naar 2 ms)                               |
| Idem, pagina 40                                          |         432 |                                      88 |                           62 | Idem                                                                                                                                                      |
| Idem, laatste pagina (offset 235 000)                    |         509 |                              (begrensd) |                            - | Een offset van 235 000 rijen is de kost van de laatste pagina; de grens van 2 000 rijen (#240) laat dat niet meer toe                                     |
| Gefactureerd van één technieker                          |         122 |                                      57 |                           38 | Idem                                                                                                                                                      |
| Gefactureerd, één maand                                  |         309 |                                      69 |                           56 | Idem, plus de tellingen apart per soort periode                                                                                                           |
| Tellingen met een maand als periode (per paginaweergave) | 157 tot 174 |                   hele scherm 16 tot 27 |        hele scherm 14 tot 23 | Eén query per soort periode (geplande dag, dag van afmelden) in plaats van één voorwaarde over twee tabellen                                              |
| Tellingen zonder periode (per paginaweergave)            |   25 tot 32 |                               30 tot 41 |                    20 tot 26 | **Trager geworden**: Afgewerkt en Gefactureerd tellen nu via de afmelding, zodat het getal op de tab altijd klopt met de lijst                            |
| Geannuleerd, één jaar                                    |         165 |                                      84 |                           60 | Idem                                                                                                                                                      |
| **Alle, één jaar (lijst niet aangepast)**                |         646 | 535 tot 638 (879 in een eerdere meting) | 408 (386 in een eerdere run) | **Niet sneller, soms trager.** De tellingen werden sneller (157 naar ± 10 ms), de lijst niet: ze schommelt tussen 530 en 880 ms lokaal (sectie 5, punt 1) |
| Klantenlijst, pagina 1                                   |         184 |                                      10 |                            6 | Eerst de 50 klanten van de pagina, dan pas hun taken tellen (voorheen werden de taken van alle klanten geteld)                                            |
| Klantenlijst, pagina 30                                  |         143 |                                      11 |                            7 | Idem                                                                                                                                                      |
| Klantenlijst met zoekterm                                |          55 |                                      22 |                           18 | Idem                                                                                                                                                      |
| Mijn taken, tab Afgewerkt (drukste technieker)           |          59 |                                      24 |                            8 | De dag van afmelden wordt vergeleken als bereik, niet berekend op de kolom (zelfde Belgische dag, ook bij de klokwijziging)                               |
| Vaste queries auditlogboek zonder tijdsgrens             |    6 tot 13 |                                    0,05 |                         0,05 | Nieuwe index `(action, occurred_at)`, migratie `0011` (voorheen las de query het hele logboek)                                                            |

De waarden "Voor" zijn lokale metingen met de code van `main` vóór deze pull request (de eerste lokale volumeruns, zelfde machine); in CI is "voor" niet gemeten, behalve de tellingen zonder periode (± 15 ms in run A, 50824137117). "Na (CI)" komt uit run 50847597574.

Niet veranderd, wel gemeten (lokaal / CI): taakdetail 3 / 2,5 ms; klanten zoeken 1 tot 7 / 1 tot 6 ms; mijn taken "Te doen" 2 / 1 ms; export van
één maand (1 671 rijen) 17 / 16 ms.

**De migratie voegt enkel een index toe** (`drizzle/0011_audit_events_action_index.sql`); ze raakt Row Level Security,
de rechten en de append-only triggers niet. Dit wijkt licht af van ADR-0007 ("drie indexen, meer niet"); de aanvulling in die
ADR legt het uit. Het effect is klein (6 tot 13 ms op 68 000 rijen) en het logboek is begrensd tot 12 maanden: de index
maakt vooral dat het niet groeit met het logboek. Beslissing: #247.

### 4.2 Pagina's in een echte browser (CI, productiebouwsel, 250 000 taken)

Tijd tot de eerste rij gegevens zichtbaar is, mediaan van 5 keer na een opwarmronde, in drie runs van de workflow (A =
[50824137117](https://github.com/JurgenGeys/ClaudeProject-test1/actions/runs/50824137117), B =
[50845160681](https://github.com/JurgenGeys/ClaudeProject-test1/actions/runs/50845160681), C =
[50847597574](https://github.com/JurgenGeys/ClaudeProject-test1/actions/runs/50847597574)). De spreiding van run tot run is
echt: dezelfde pagina verschilt tot ± 100 ms, een koude eerste pagina kan er 0,8 s over doen (taakdetail in A en C).

| Pagina                                      |      A (ms) |      B (ms) |      C (ms) | Elementen in de pagina |
| ------------------------------------------- | ----------: | ----------: | ----------: | ---------------------: |
| Takenoverzicht, Actief                      |         402 |         425 |         410 |                  1 665 |
| Takenoverzicht, Gefactureerd                |         380 |         406 |         405 |                  1 676 |
| Takenoverzicht, Gefactureerd, één maand     |         407 |         373 |         404 |                  1 671 |
| Takenoverzicht, Alle, één jaar              |         532 |         643 |         546 |                  1 661 |
| Klantenlijst (pagina 1, pagina 30, zoeken)  | 349 tot 365 | 368 tot 374 | 348 tot 358 |            774 tot 823 |
| Taakdetail                                  |         351 |         346 |         826 |                    114 |
| Klantdetail, grootste klant (2 880 taken)   |         572 |         729 |         561 |                 20 249 |
| Mijn taken, Te doen (gsm)                   |         334 |         368 |         340 |                    691 |
| Mijn taken, Afgewerkt (gsm)                 |         349 |         367 |         351 |                  1 066 |
| CSV-export, één maand (1 672 rijen, 388 kB) |          45 |          92 |          38 |                      - |

In de runs A tot C schommelt het klantdetail tussen 560 en 730 ms en de CSV-download tussen 38 en 92 ms. Een latere run (50880585887) gaf 726 ms voor het klantdetail en 99 ms voor de CSV: dezelfde reeks, de CSV-download schommelt dus tussen 38 en 99 ms. Alle waarden blijven ver onder de grenzen van de test (3 s, 6 s).

De ± 0,3 seconde die elke pagina nodig heeft, is de vaste kost van aanmelding, verversen van de sessie en het schil van de pagina; de
gegevens zelf zijn het kleine deel. Het antwoord van de server begint na 4 tot 11 ms (de pagina stroomt binnen).

### 4.3 Plannen van de zwaarste queries (samengevat, CI)

Volledige tabel met elke query: log van de run, stap "Volume test of the queries" (en `test-results/volume/` in het artifact `volume-results`).

| Scherm                            | Hoe de database het leest                                                                                                                                                                                                                                                                                                                       |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Takenoverzicht, lijst per tab     | `tasks_status_date_idx` (Open, Toegewezen, Opgepikt); `tasks_scheduled_date_idx` (Geannuleerd, Alle, Actief); `task_completions_completed_at_idx` en `tasks_pkey` (Afgewerkt, Gefactureerd)                                                                                                                                                     |
| Takenoverzicht, tellingen per tab | Zonder filter: de soorten op geplande dag via `tasks_status_date_idx`; Gefactureerd als alle afmeldingen (één scan van `task_completions`, ± 20 ms) min de afmeldingen van de andere statussen (15 000 taken, via de index). Met een technieker of periode: een join met de afmelding (index op `completed_at`, of de taken van één technieker) |
| Takenoverzicht met periode        | `tasks_scheduled_date_idx` en `task_completions_completed_at_idx`; een jaar (21 000 afmeldingen, 8 %) wordt als hash join gelezen (`tasks`: 40 ms)                                                                                                                                                                                              |
| Mijn taken, Te doen               | `tasks_assignee_status_date_idx` (0,4 ms)                                                                                                                                                                                                                                                                                                       |
| Mijn taken, Afgewerkt             | Parallelle scan van `task_completions` (13 ms): 1 100 van 235 000 rijen, tegen de grens waar de planner de index niet meer neemt; beide zijn goed                                                                                                                                                                                               |
| Klanten zoeken                    | Naam: `customers_lower_name_idx`; telefoon of "bevat": scan van 3 000 klanten (5 ms). Een index helpt bij "bevat" niet zonder `pg_trgm`                                                                                                                                                                                                         |
| Klantenlijst                      | `customers_lower_name_idx` voor de pagina, daarna `tasks_customer_idx` (4 ms)                                                                                                                                                                                                                                                                   |
| Taakdetail                        | `tasks_number_unique`, `task_completions_task_id_unique`, `customers_pkey` (0,1 ms)                                                                                                                                                                                                                                                             |
| CSV-export                        | `task_completions_completed_at_idx`; een jaar leest `tasks` met een hash join (60 ms)                                                                                                                                                                                                                                                           |
| Auditlogboek (9 vaste queries)    | Elke query gebruikt een index; de twee zonder tijdsgrens nu `audit_events_action_occurred_at_idx`. **De seed maakt geen rijen voor `auth_ban_repaired` en `session_expired`**: die twee queries zijn gemeten op een lege selectie, dus hun tijd (0,0 ms) zegt niets over een logboek met zulke rijen (de index is wel in het plan te zien).     |

## 5. Wat nog trager of onbegrensd is

1. **Periodefilter op de tabs Actief en Alle.** De periode is per taak de geplande dag (de meeste statussen) of de dag van afmelden
   (Afgewerkt, Gefactureerd), beslist door Jurgen op 27/11/2026 zodat de aantallen op de tabs optellen. Dat is één voorwaarde over twee
   tabellen, die geen index kan bedienen. De tellingen zijn opgelost (twee queries); de lijst van "Alle" met een jaar kost 0,4 s (CI),
   0,5 tot 0,9 s lokaal. Een oplossing is een kolom "dag voor de periode" op `tasks`, bijgehouden door een trigger: een
   structurele keuze, dus een voorstel voor een ADR en een beslissing van Jurgen. Opvolgpunt: [#231](https://github.com/JurgenGeys/ClaudeProject-test1/issues/231).
2. **Klantdetail toont alle taken van de klant** (2 880 voor de drukste klant van de seed, 20 000 elementen). Een paginering of limiet
   is een ontwerpbeslissing. Opvolgpunt: [#232](https://github.com/JurgenGeys/ClaudeProject-test1/issues/232).
3. **Klanten zoeken op "bevat"** leest alle klanten. Bij 3 000 klanten 5 ms, bij 12 000 klanten 20 ms; boven ± 10 000 klanten faalt de
   volumetest (scan van 10 000 rijen) en is `pg_trgm` (een extensie, dus een beslissing) het antwoord ([#233](https://github.com/JurgenGeys/ClaudeProject-test1/issues/233)).
4. **Tellingen per tab lezen elke taak.** Op 250 000 taken 30 tot 40 ms per paginaweergave; lineair met het aantal taken (sectie 6).
5. **Takenoverzicht en export hadden geen bovengrens.** Nu begrensd (voorstel; de sortering bij de grens is #244, de exportgrens een eigen issue na de streaming-pull request #255): het overzicht
   toont hoogstens de eerste 2 000 taken (40 pagina's) met de melding "Er zijn meer dan 2 000 taken in deze periode. Kies een
   kortere periode of een filter."; een export met meer dan 20 000 rijen geeft geen bestand maar dezelfde soort melding. Een
   volledige jaarexport op deze data heeft 21 193 rijen en valt dus **boven de grens**: Jurgen beslist of 20 000 de juiste
   waarde is (bij een kleiner bedrijf is een jaar ruim onder de grens). Pull request [#240](https://github.com/JurgenGeys/ClaudeProject-test1/pull/240); ontwerp: `docs/design/taakplanning.md`, B1 en B4.

6. **Grootte van het antwoord van de export.** De route bouwt het hele bestand in het geheugen en stuurt het in één antwoord. Gemeten
   met `buildCsv` voor 20 000 rijen (het maximum van de grens): **4,3 MiB** met korte teksten zoals in de seed (60 tekens omschrijving, 40 tekens
   notitie), **12,0 MiB** met realistische teksten (300 en 200 tekens) en **31 MiB** met lange teksten (1 000 en 500 tekens; een notitie mag
   2 000 tekens zijn). Per rij is dat 224, 628 en 1 628 bytes. Voor Vercel Functions geeft een **niet-gestreamd** antwoord boven 4,5 MB een
   HTTP-fout 500 met de code `FUNCTION_RESPONSE_PAYLOAD_TOO_LARGE`; een gestreamd antwoord heeft die grens niet. Bron:
   <https://vercel.com/docs/errors/FUNCTION_RESPONSE_PAYLOAD_TOO_LARGE> (aangeleverd door de opdrachtgever; ik kon vercel.com
   zelf niet openen). De export is nu niet gestreamd; dat staat in #254 en pull request #255. Zonder streaming past
   20 000 rijen enkel met zeer korte teksten: bij 628 bytes per rij zijn het ± 7 000 rijen (een maand van een druk bedrijf is 1 700 tot 2 100 rijen,
   dus een maand past, een jaar niet), bij 1 628 bytes ± 2 700. Met streaming (#255) vervalt die grens van het antwoord; wat blijft is de vraag welke grens op het aantal rijen past
   (database en geheugen), zie het beslissingsissue over de exportgrens. Ik heb aan het gedrag niets veranderd.

## 6. De grens van de huidige opzet

Dezelfde seed op 2 en 4 maal zoveel taken: 500 000 taken (6 000 klanten, 125 000 auditrijen) en 1 000 000 taken (12 000 klanten, 943 000
afmeldingen, 253 000 auditrijen, 739 MB). Alle drie op dezelfde lokale machine (2 vCPU, PostgreSQL 16); in CI zijn de tijden ± 2 maal korter.
Query-tijden in ms, de zwaarste query van het scherm:

| Scherm                                           | 250 000 taken | 500 000 taken | 1 000 000 taken | Groei               |
| ------------------------------------------------ | ------------: | ------------: | --------------: | ------------------- |
| Takenoverzicht, tellingen per tab (alle taken)   |     30 tot 41 |    98 tot 125 |     179 tot 250 | lineair             |
| Takenoverzicht, Gefactureerd met één maand       |            57 |           119 |             450 | sneller dan lineair |
| Takenoverzicht, Geannuleerd met één jaar         |            81 |           140 |             289 | lineair             |
| Takenoverzicht, Alle met één jaar                |           522 |         1 011 |           4 199 | lineair of erger    |
| Mijn taken, Te doen / Afgewerkt                  |      0,8 / 15 |      1,2 / 11 |        2,4 / 22 | klein               |
| Klantenlijst (pagina 1)                          |             6 |           7,5 |              16 | klein               |
| Taakdetail                                       |           0,1 |           0,1 |             0,1 | geen                |
| Klanten zoeken (telefoon, scan van alle klanten) |             5 |          10,5 |              21 | met de klanten      |
| CSV-export, een jaar                             |            94 |           185 |             359 | lineair             |
| Auditlogboek (12 maanden, begrensd)              |           < 2 |           < 2 |             < 2 | begrensd            |

(Zwaarste query van het scherm, in een nieuwe meting met de huidige code; de eerdere tabel van dit rapport dateerde van vóór de
telling via de afmelding. De tellingen per tab zijn daardoor ± 10 ms (250 000 taken) tot ± 100 ms (1 000 000 taken) duurder
dan voordien, maar een derde van wat een gewone join zou kosten.)

**Wat dat betekent.**

- Wat met een **index** op één rij werkt (taak openen, mijn taken, klantenlijst, auditlogboek) groeit niet merkbaar: dat blijft ook
  bij 1 000 000 taken onder 30 ms.
- Wat **alle taken telt of een periode over twee tabellen filtert**, groeit lineair. Tot ± 250 000 taken (10 jaar bij 20
  techniekers) staat alles onder de 200 ms behalve de lijst van "Alle" met een jaar. Bij ± 500 000 taken (20 jaar bij 20 techniekers, of
  10 jaar bij 40) naderen de tellingen per tab (± 100 tot 125 ms), de tab met een maand (± 120 ms) en de jaarexport (± 185 ms) de grens van 200 ms, op de lokale machine; dat is het moment voor een **aanpassing van de
  query of het datamodel** (sectie 5, punt 1, en tellers per status). Een **grotere compute helpt dan maar beperkt**: de queries zijn
  reken- en leeswerk op één kern.
- Het geheugen is geen probleem: de hele database is 196 MB bij 250 000 taken (739 MB bij 1 000 000), de warme index-delen enkele tientallen MB;
  dat past in de cache van de kleinste compute van Supabase (te controleren in het dashboard van het echte project).
- **Verbindingen** zijn het eerste echte aandachtspunt van een serverless opstelling, niet de rekenkracht: elke instantie van Vercel
  opent een eigen verbindingspool. Die is nu begrensd op 5 verbindingen per instantie, met een inactiviteitstime-out van 20 seconden
  (`DATABASE_POOL_OPTIONS` in `src/db/client.ts`, `docs/tech-stack.md`); 20 gelijktijdige instanties gebruiken dan hoogstens 100 verbindingen, en dat
  moet onder de limiet van de transaction pooler van het Supabase-abonnement blijven (te controleren in het dashboard). Een grotere Supabase-compute is nodig als de CPU van de database
  aanhoudend boven 70 % zit, of als het aantal gelijktijdige verbindingen de limiet van het abonnement raakt; het eerste staat in het
  dashboard van Supabase (Reports), het tweede in `pg_stat_activity`.
- Een bedrijf met 5 techniekers komt in 10 jaar op ± 60 000 taken: 4 maal onder wat hier gemeten is.
- Boven ± 10 000 **klanten** faalt de volumetest op het zoeken (scan van alle klanten); dat is het moment voor `pg_trgm`.

## 7. Wat niet gemeten is

- **Gelijktijdige gebruikers.** De test is één gebruiker na de andere (bewust, geen k6 of autocannon zonder goedkeuring). Met 23 gebruikers en
  queries van enkele milliseconden is dat geen probleem op papier, maar het is niet bewezen.
- **De echte Supabase-compute en het netwerk tussen Vercel en Supabase.** De metingen draaien op een lokale PostgreSQL of een runner. De
  seed en de test weigeren een database die niet lokaal is, met opzet. Een meting op het echte project vraagt een aparte, bewuste beslissing.
- **Echte data.** De seed is verzonnen; teksten zijn korter dan echte instructies.
- **Het echte gedrag van de pooler** (`prepare: false`, transactiemodus): niet gemeten.
- **Koude start** van een serverless instantie.

De punten van dit hoofdstuk staan in issue [#233](https://github.com/JurgenGeys/ClaudeProject-test1/issues/233).

## 8. Herhalen

```bash
supabase start && pnpm db:migrate
pnpm volume:seed        # een verse database; nooit een database die je wilt houden
pnpm test:volume
pnpm test:e2e:volume
```

Of in GitHub: Actions, "Volume tests", "Run workflow". Een nieuwe query voor een lijst of zoekopdracht hoort in
`src/db/volume/queries.volume.test.ts`.
