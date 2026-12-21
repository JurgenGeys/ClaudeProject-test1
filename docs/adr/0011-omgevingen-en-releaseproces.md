# ADR-0011: Omgevingen en releaseproces

- **Status**: Aanvaard (beslist door Jurgen 21/12/2026)
- **Datum**: 2026-12-21
- **Beslist door**: Jurgen, 21/12/2026 (alle zeven aanbevelingen gevolgd; commentaren op #214, #215, #216, #221, #220, #218 en #217)
- **Issues**: bouwplan #222; beslissingen #214, #215, #216, #217, #218, #220 en #221 (beslist); nog te kiezen: #224 (opslagdienst) en #225 (uptime-dienst). Bouwt voort op ADR-0002 (Supabase en Drizzle) en ADR-0004 (hosting op Vercel). Optie B2 wijkt af van een zin in ADR-0004; **ADR-0004 wordt niet nu aangepast maar aangevuld na een geslaagde B2-proef** (bouwplan stap 3); de proef zelf, met migraties via Vercel vóór die aanvulling, is door Jurgen goedgekeurd op #214.

## Samenvatting voor Jurgen

Drie woorden die je hieronder tegenkomt: een **workflow** is een automatisch draaiende reeks stappen in GitHub; een **environment** is een kluisje in GitHub met geheimen die enkel bepaalde workflows mogen gebruiken; een **token** is een sleutel waarmee een programma (of een agent) in jouw naam met GitHub praat.

- **Wat dit regelt:** hoe een wijziging van de computer van een agent bij een echte klant terechtkomt, zonder dat er onderweg gegevens verloren gaan of dat iets live gaat zonder dat jij het weet. Er is nog niets gebouwd.
- **Drie omgevingen:** ontwikkeling (waar de agents werken), test/acceptatie (online, nooit met echte klantdata) en productie (per klant een eigen Vercel- en Supabase-project, op het domein van de klant, in Frankfurt).
- **Releaseproces in het kort:** een wijziging wordt gemerged, komt automatisch op test, jij of de klant keurt ze goed, ze krijgt een versienummer (`v1.2.0`) met een uitleg in gewone taal, en jij start de productiestap. Die doet een back-up, de databasewijziging, de nieuwe app en een rooktest (op test: aanmelden en de takenlijst openen; op productie een lichte controle zonder aanmelden). Faalt iets, dan stopt het en krijg je een melding.
- **Terugdraaien:** de app kan met één klik terug naar de vorige versie. De database gaat nooit achteruit: wijzigingen moeten zo gemaakt zijn dat de vorige app ook met het nieuwe schema werkt.
- **Het eerlijke kernprobleem:** er is geen technische slagboom die enkel jij kunt openen. GitHub biedt "verplichte goedkeurders" voor privérepositories enkel met Enterprise Cloud, en alle agents werken met jouw GitHub-account. Wat een agent kan, kan dus technisch ook "jij": mergen, een workflow wijzigen en zelfs instellingen van een environment aanpassen. Het echte risico is dan **toegang tot de productiedatabase en willekeurige SQL op echte klantdata**, niet enkel "een te vroege migratie".
- **Beslist (21/12/2026, #214):** eerst **optie B2** uitproberen in een proef-productie: per klant een apart Vercel-productieproject waarvan automatische builds uitstaan, met de databasesleutel enkel in Vercel. Een build, en dus de migratie, start dan enkel door jouw klik in het Vercel-dashboard. Vóór de eerste echte klant komt daarnaast **optie C**: een apart GitHub-account voor Claude met beperkte rechten en een regel op `main` die voor elke merge jouw goedkeuring vraagt. Dat sluit ook het gat dat een agent code kan mergen die jij daarna bouwt.
- **Back-ups (beslist, #216):** de dagelijkse back-ups van Supabase Pro (7 dagen), wekelijks een eigen versleutelde kopie bij een Europese opslagdienst en een verse kopie vlak vóór elke productiemigratie, gemaakt door een taak in de EU (niet op een GitHub-runner). Point-in-Time Recovery ($100 per maand per project) enkel voor een klant die geen dag gegevens mag verliezen.
- **Kosten:** een vaste basis van circa $45 per maand voor Elmija (Vercel Pro $20 plus Supabase Pro $25) en circa $10 per maand per extra Supabase-project (alles na te kijken bij aankoop).
- **Alle zeven beslissingen zijn genomen** (zie "Beslissing"). Er blijven twee keuzes over: de Europese opslagdienst voor back-ups (#224) en de uptime-dienst (#225). Het bouwplan staat in #222 en begint met een proef-productie op een wegwerpomgeving.

## Context

ADR-0002 legt vast dat elke klant een eigen Supabase-project krijgt, ADR-0004 dat de applicatie op Vercel draait in Frankfurt. Wat nog ontbreekt, is het pad ertussen: welke omgevingen bestaan er, wie mag wat live zetten, wat gebeurt er bij een fout, en hoe blijven meerdere klantrepositories op niveau. Vandaag bestaat er enkel een testomgeving: Vercel deployt elke merge naar `main` meteen, en de database wordt daarna met de handmatige workflow `deploy-db.yml` (environment `test`, enkel vanaf `main`) bijgewerkt. Dat is voor een proefproject prima, maar voor echte klanten te los: de nieuwe app staat even live op een oud schema, er is geen back-up vooraf, geen rooktest en geen versienummer.

Randvoorwaarden:

- Jurgen schrijft zelf geen code en beheert geen servers (ADR-0002); het proces moet in gewone taal uitlegbaar en met een paar klikken te bedienen zijn.
- Data en applicatie blijven in de EU (GDPR). Elmija is verwerker; Supabase en Vercel zijn subverwerkers (ontwerp van de verwerkersovereenkomst, #206). Elke extra partij die persoonsgegevens aanraakt (een back-up-runner, opslag, monitoring) wordt ook een subverwerker en moet in dat ontwerp komen.
- Een klein bedrijf (0 tot 20 werknemers) betaalt weinig: de vaste kost per klant moet laag blijven.
- Geen echte klantdata in test (README: e2e-tests nooit tegen een online project; zoektermen kunnen in logs terechtkomen, #48 en #88).
- Wat Jurgen al beslist heeft (21/12/2026): **een repository per klant**, vertrokken van een gemeenschappelijk **sjabloon (template-repository)**; per klant een **eigen Supabase-project** (ADR-0002) en een **eigen Vercel-project**, met productie in Frankfurt.
- Alle agents schrijven op GitHub via het account van Jurgen (`CLAUDE.md`). Een Claude-account met minder rechten was eerst uitgesteld (21/12/2026) en is daarna beslist als voorwaarde vóór de eerste echte klant (#214).
- Vastgesteld in de repository (21/12/2026): de regel "main beschermen" vraagt een pull request met **0 goedkeuringen** plus de zes controles, zonder bypass-lijst, en er is **geen regel voor tags**. Een agent met Jurgens account kan dus een pull request mergen.

## Beslissing

Aanvaard door Jurgen op 21/12/2026. Hij volgde alle zeven aanbevelingen; de keuzes staan hieronder zoals genoteerd op de issues, en het voorstel in de rest van deze ADR is de uitwerking ervan.

1. **Goedkeuringspoort (#214):** eerst optie B2 testen in de proef-productie (productiebuild en migratie enkel na een klik van Jurgen in Vercel; databasesleutel enkel in Vercel). Vóór de eerste echte klant daarnaast optie C: een apart GitHub-account voor Claude met beperkte rechten, en een regel op `main` die voor elke merge een goedkeuring van Jurgen vraagt.
2. **Eigendom (#215):** Elmija is eigenaar van de Supabase-organisatie, het Vercel-team en een GitHub-organisatie "Elmija" (plan Team), met per klant een privérepo. In het contract staat dat de klant bij stopzetting de code en een export van de data krijgt. Mee na te kijken door de jurist (#206).
3. **Back-ups (#216):** standaard de dagelijkse back-ups van Supabase Pro (7 dagen); daarbovenop wekelijks een eigen versleutelde kopie bij een Europese opslagdienst en een verse kopie vlak vóór elke productiemigratie, gemaakt door een taak die in de EU draait (niet op een GitHub-runner). Point-in-Time Recovery ($100 per maand per project per 7 dagen) enkel voor een klant die geen dag gegevens mag verliezen. Nog te kiezen: welke Europese opslagdienst (#224).
4. **Testproject (#221):** een eigen Supabase-testproject per klant (ongeveer $10 per maand extra).
5. **Sjabloon (#220):** een sjabloonrepository met een lijst van sjabloonbestanden (manifest) en periodiek per klantrepo een pull request die enkel die bestanden bijwerkt, door Jurgen te mergen. In het sjabloon: aanmelden, gebruikersbeheer, auditlogboek, beveiliging, CI, agents en skills. Per klant: de eigen functionaliteit (hier taakplanning en klantenlijst).
6. **Rooktest in productie (#218):** enkel een lichte controle zonder aanmelden (pagina opent, database bereikbaar); bij de acceptatie meldt Jurgen of de klant één keer zelf aan. Geen rooktestaccount in productie.
7. **Monitoring (#217):** voorlopig de logs van Vercel en Supabase plus één gratis uptime-controle met melding, bij voorkeur bij een Europese aanbieder (keuze dienst: #225). Nog geen foutopvolgingsdienst; opnieuw bekijken na de eerste klant.

Daarnaast blijft staan wat Jurgen al op 21/12/2026 beslist had: een repository per klant vanuit een sjabloon, per klant een eigen Supabase-project en een eigen Vercel-project, productie in Frankfurt.

**ADR-0004** wordt hier niet aangepast. Is de B2-proef geslaagd, dan wordt ADR-0004 aangevuld (migraties voor productie lopen in de productiebuild van een apart Vercel-project, enkel na een klik van Jurgen).

## De drie omgevingen

| Omgeving              | Waar draait het                                                                                                                                            | Gegevens                                               | Wie                              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------- |
| **Ontwikkeling**      | De werkomgeving van Claude (de agents) en de CI-runners van GitHub, met een lokale Supabase (Docker) die bij elke run opnieuw wordt opgezet.               | Verzonnen testdata, wegwerpdatabase                    | Agents, CI                       |
| **Test / acceptatie** | Per klant een eigen Vercel-**testproject** (previews per pull request, en `main` als vaste testversie) met een eigen Supabase-**testproject** (Frankfurt). | Verzonnen of geanonimiseerd, **nooit echte klantdata** | Jurgen, klant (acceptatie)       |
| **Productie**         | Per klant een eigen Vercel-**productieproject** en een eigen Supabase-productieproject, beide in Frankfurt, op het domein van de klant.                    | Echte klantdata                                        | Klant (gebruik), Jurgen (beheer) |

### Verdeling van de Vercel-projecten per klant

Beide Vercel-projecten komen uit dezelfde klantrepository:

| Project             | Git-koppeling                                                                                                                                           | Variabelen en geheimen                                                                                                                                 | Wat het doet                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| `<klant>-test`      | Automatische builds aan. Productiebranch `main`: elke merge geeft een nieuwe testversie. Elke pull request geeft een preview.                           | Enkel de waarden van het Supabase-testproject, enkel op Production (zoals nu in de README); een preview toont een configuratiefout en raakt geen data. | Test en acceptatie.                    |
| `<klant>-productie` | **Automatische Git-builds uit** (in het dashboard; niet via `vercel.json`, want een agent kan dat bestand wijzigen). Een build start enkel door Jurgen. | Enkel de waarden van het productieproject; de databasesleutel staat **enkel hier**.                                                                    | Productie, op het domein van de klant. |

Het testproject staat in dezelfde regio als productie, zodat gedrag en snelheid vergelijkbaar zijn. Of dit per klant een eigen Supabase-testproject is of een gedeeld project, is beslist (#221): **per klant**, omdat elke klantrepo een eigen schema en migraties heeft. Een extra Vercel-project kost niets extra (de prijs hangt aan de seat, na te kijken bij aankoop).

### Wat "dezelfde build" betekent

De variabelen met `NEXT_PUBLIC_` worden bij het **bouwen** in de app vastgelegd (README). Test en productie zijn aparte Vercel-projecten, dus een build van test kan nooit naar productie "gepromoot" worden: een productiebuild is altijd een **nieuwe build uit exact dezelfde commit** (de tag) met de productievariabelen. "Hetzelfde" betekent: dezelfde commit en hetzelfde lockfile. Node (`engines.node`, `.nvmrc`) en pnpm (`packageManager`) liggen in de repo vast; ook de Node-versie van beide Vercel-projecten moet daarop afgestemd zijn (de tech-stack zegt dat Vercel `engines.node` volgt). De rooktest bewijst dat de productiebuild werkt.

## Het releaseproces

```text
 pull request gemerged (door Jurgen)
        |
        v
 [Test] migraties -> app -> rooktest              (automatisch)
        |
        v
 [Acceptatie] Jurgen of de klant klikt het door   (menselijk)
        |
        v
 [Release] versietag vX.Y.Z + release-note in gewone taal
        |
        v
 [Productie] Jurgen start de productiestap
        -> back-up
        -> migraties
        -> app (exact dezelfde commit)
        -> rooktest
        bij falen: stoppen en melden
```

1. **Merge naar `main`** (enkel Jurgen, zo staat het in `CLAUDE.md`; technisch is dat vandaag niet afgedwongen, zie het kernprobleem). Dat start de deploy naar test.
2. **Test, automatisch**: eerst de migraties op het Supabase-testproject, dan de app, dan de rooktest. Vandaag deployt Vercel de app bij elke merge meteen, vóór de migraties: de nieuwe app staat dan even op het oude schema. Op test is dat aanvaardbaar (geen echte data); het wordt in de proef-productie geoefend. De volgorde migraties-dan-app wordt voor productie strikt afgedwongen (zie hieronder).
3. **Acceptatie**: Jurgen of de klant klikt de wijzigingen door op test. De klant ziet enkel wat in de release-note staat.
4. **Release**: Jurgen geeft de commit een versietag `vX.Y.Z` (patch voor een fout, minor voor een nieuwe functie, major voor een breuk met bestaand gedrag). Bij de tag hoort een **release-note in gewone taal**: wat is nieuw, wat is opgelost, wat moet de gebruiker weten, en of er een databasewijziging bij zit. De tag is enkel een **label**: de productiestap moet controleren dat de tagcommit op `main` staat. Bij B2 draait er geen workflow: de buildopdracht in Vercel weigert een commit die niet op `main` staat (bv. door te controleren of de commit een voorouder is van `origin/main`; te testen in de proef), en Jurgens checklist voor de release herhaalt die controle. Daarnaast komt er een regel voor tags `v*` (zie het kernprobleem).
5. **Productie**, gestart door Jurgen (de technische vorm hangt van de gekozen optie af). Bij B2 zijn dit twee handelingen van Jurgen, in deze volgorde: eerst de EU-back-uptaak starten en nagaan dat ze geslaagd is, dan pas in Vercel de productiebuild starten (de migratie draait in die build). De volgorde "eerst back-up" is daar een procedure met een checklist, geen afgedwongen stap:
   1. **Back-up** vóór er iets verandert (zie "Back-ups"). Mislukt de back-up, dan stopt het proces.
   2. **Migraties** (Drizzle; alle openstaande migraties lopen in één transactie, zodat een mislukte migratie de database ongewijzigd laat).
   3. **App**: dezelfde commit als de tag, gebouwd met de productievariabelen.
   4. **Rooktest** op de productie-app (licht, zonder aanmelden; zie "Monitoring en rooktest").
   5. **Bij falen**: stoppen en melden aan Jurgen (de run faalt zichtbaar en GitHub of Vercel mailt). De samenvatting van een run bevat **geen geheimen en geen persoonsgegevens**: Postgres-foutmeldingen kunnen waarden bevatten (bv. `Key (email)=(...) already exists`) en worden dus gefilterd voor ze in een log of samenvatting komen. Er wordt niet automatisch iets teruggedraaid dat gegevens kan raken.
6. **Terugdraaien**:
   - **App**: in Vercel (_Deployments_) de vorige deployment terugzetten met **Instant Rollback** (staat al in de README). Dat duurt seconden en raakt geen data. Let op: een teruggezette deployment gebruikt de omgevingsvariabelen van toen. Na het vernieuwen van een sleutel draait een rollback dus met de oude, ingetrokken sleutel; vernieuw dan opnieuw. Of Vercel het automatisch koppelen van het productiedomein na een rollback uitzet, is niet geverifieerd (proef-productie).
   - **Database: enkel voorwaarts**, met het expand/contract-principe hieronder. Zo blijft de vorige app-versie met het nieuwe schema werken, en is een terugdraaiing van de app veilig.
   - **Een fout in de data**: terugzetten uit de back-up van vlak vóór de release. Dat is een noodprocedure, geen gewone terugdraaiing, omdat gegevens verloren kunnen gaan die sindsdien zijn ingevoerd.

### Expand/contract, nauwkeurig

- **Expand**: het nieuwe toevoegen (kolom, tabel), eventueel de bestaande gegevens overzetten (backfill) en tijdelijk naar beide plaatsen schrijven. De vorige app-versie moet ongestoord blijven werken.
- **Contract**: het oude pas opruimen (kolom of tabel verwijderen, hernoemen, type wijzigen) in een **latere** release, wanneer geen enkele app-versie dat nog gebruikt.
- Ook "toevoegende" wijzigingen kunnen de vorige versie breken en gelden dus als **niet veilig** zonder aanpak: een nieuwe `NOT NULL` zonder `DEFAULT`, een nieuwe `UNIQUE`- of `CHECK`-constraint (de vorige versie schrijft misschien waarden die ze weigert), een strengere RLS-policy, en een nieuwe trigger. Een migratiebestand is vrije SQL: "enkel toevoegend" is dus **geen technische garantie, maar een regel die gecontroleerd moet worden**.
- **Voorgestelde automatische controle in CI** (bouwplan #222): een script kijkt in elke pull request naar de nieuwe of gewijzigde bestanden in `drizzle/*.sql` en faalt bij onder meer `DROP`, `RENAME`, `ALTER ... TYPE`, `TRUNCATE`, `DELETE`, `SET NOT NULL`, `ADD COLUMN ... NOT NULL` zonder `DEFAULT`, `ADD CONSTRAINT` (`UNIQUE` of `CHECK`), `CREATE UNIQUE INDEX`, `CREATE TRIGGER` en wijzigingen aan policies. Een uitzondering vraagt een gemotiveerde markering in het bestand en goedkeuring van Jurgen (zoals bij `nosemgrep`). Dat is een CI-wijziging en vraagt dus eerst goedkeuring.

## Het kernprobleem: de goedkeuringspoort

### Wat we willen

De stap naar productie mag **enkel gebeuren als Jurgen dat wil**. Niet per ongeluk, niet door een agent die denkt dat de taak klaar is, en vooral niet zo dat een agent bij de productiedatabase of de productiesleutels kan.

### Wat GitHub daarvoor biedt, en wat niet

Opgezocht op 21/12/2026, via webzoeken door de coördinator (niet in de sessie die deze ADR schreef); na te kijken bij aankoop:

- GitHub heeft per environment **verplichte goedkeurders** (_required reviewers_): een run met productiegeheimen wacht dan tot iemand klikt. Maar: _"If you are on a GitHub Free, GitHub Pro, or GitHub Team plan, required reviewers are only available for public repositories."_ ([GitHub Docs](https://docs.github.com/actions/reference/deployments-and-environments)). **Klantrepositories worden privé**, dus daar bestaat deze functie enkel met GitHub Enterprise Cloud.
- Environments, environment-geheimen en het beperken van deployments tot branches of tags zijn voor privérepositories beschikbaar met GitHub Pro of Team ([GitHub Docs](https://docs.github.com/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment)). Dat beperkt **welke code** de geheimen mag gebruiken, niet **wie** de workflow start.
- **Alle agents werken via het GitHub-account van Jurgen.** Dat account is beheerder van de repository. Een agent kan dus technisch: een pull request mergen (de ruleset vraagt 0 goedkeuringen en heeft geen bypass-lijst), daarmee een gewijzigde productieworkflow op `main` krijgen, een workflow starten, tags maken en de beschermingen van een environment aanpassen. De regels in `CLAUDE.md` zijn een **afspraak**, geen technische beveiliging.
- Een beperkte **fine-grained token** (zonder `Actions: write`) blokkeert wel het handmatig starten van workflows, maar **sluit het gat niet**: met `Contents: write` blijft pushen en tags maken mogelijk en met `Pull requests: write` blijft mergen mogelijk. Het verkleint het risico; het neemt het niet weg, ook niet in combinatie met de regels onder punt 1 hieronder. Een regel die mergen voor die token technisch onmogelijk maakt, lukt niet met één identiteit.

### Vereisten, welke optie ook gekozen wordt

Zolang productiegeheimen of een productieworkflow in GitHub bestaan:

1. **Geen tag-gat.** Het environment `production` is **enkel voor `main`** beschikbaar, **geen tagpatroon**: wie mag pushen, kan anders een tag op een niet-gereviewde commit zetten en zo code laten draaien die de productiegeheimen krijgt. De productieworkflow heeft **enkel** `workflow_dispatch` (geen trigger op `push: tags`). De tag is enkel een label dat de workflow controleert (staat de tagcommit op `main`?). Daarnaast komt er een tagregel `v*` (alleen aanmaken door beheerders, geen verwijderen of verplaatsen); tegen dezelfde identiteit geeft die slechts beperkte bescherming.
2. **Het restrisico staat eerlijk in #214**: een agent met Jurgens account kan mergen, de productieworkflow wijzigen en de beschermingen van het environment aanpassen. Het reële restrisico is **toegang tot de productiedatabasestring en willekeurige SQL op echte klantdata**. Dat dit "beperkt blijft tot een enkel-toevoegende migratie" is onjuist: dat is een afspraak bij de review, geen technische controle.

### De opties

| Optie                                                                                         | Wat het is                                                                                                                                                                                                                                                                                                                    | Wat het wel en niet oplost                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. GitHub Enterprise Cloud**                                                                | Verplichte goedkeurders voor het environment `production`, ook in privérepositories.                                                                                                                                                                                                                                          | Standaardfunctie, goed logboek. Prijs niet opgezocht (na te kijken). Er bestaat een instelling "Prevent self-review": met één identiteit kan Jurgen zijn eigen runs dan niet goedkeuren, en zonder die instelling kan een agent het. Zolang er één identiteit is, lost A dus niets op.                                                                                                                                             |
| **B. Productiesleutels enkel in Vercel en Supabase, Jurgen klikt in Vercel**                  | De app gaat live door een klik van Jurgen in het Vercel-dashboard (promote of een productiedeployment aan het domein hangen).                                                                                                                                                                                                 | Een echte poort voor het **live zetten**, niet voor de **geheimen**: is het productieproject met Git gekoppeld en bouwt het automatisch, dan draait elke build code van `main` (die een agent kan mergen) met de productievariabelen in de bouwomgeving. Zo'n build kan geheimen lekken voordat iemand klikt. Dekt de databasemigratie niet.                                                                                       |
| **B2. Migratie in de productiebuild van een apart productieproject, automatische builds uit** | Het Vercel-productieproject (zie verdeling hierboven) heeft automatische Git-builds uit, ingesteld in het dashboard. De buildopdracht voert eerst `pnpm db:migrate` uit en dan `next build`. Enkel Jurgens klik in Vercel start een build, en dus de migratie. De databasesleutel staat **enkel in Vercel**, nooit in GitHub. | Een echte poort voor app **en** database, met één identiteit, zonder extra kost. Zie "Beoordeling van B2" hieronder voor de nadelen en wat niet opgelost is.                                                                                                                                                                                                                                                                       |
| **C. Apart GitHub-account (of beperkte token) voor Claude**                                   | De agents werken met een eigen identiteit die niet kan mergen, geen workflow of tag kan starten en geen instellingen kan wijzigen. Samen met een ruleset op `main` die **minstens 1 goedkeuring** vraagt, kan enkel Jurgens account mergen.                                                                                   | Sluit ook het gat dat een agent code naar `main` brengt die Jurgen daarna (onbewust) bouwt. Beslist op #214 als voorwaarde vóór de eerste echte klant (eerst uitgesteld op 21/12/2026). Wie schrijfrechten heeft, kan op GitHub in de regel ook een workflow starten en tags maken; een echt beperkt account werkt dus met een fork of een token zonder die rechten (te verifiëren). Plan of organisatie nodig (zie beslissing 2). |
| **D. Combinatie**                                                                             | B2 (of, als B2 niet haalbaar is, de terugvaloptie hieronder) nu, en C als einddoel.                                                                                                                                                                                                                                           | Elke stap geeft winst; het restrisico per stap staat expliciet.                                                                                                                                                                                                                                                                                                                                                                    |

### Beoordeling van B2

**Voordelen:** de databasestring en de productiesleutels bestaan nergens in GitHub; een build start enkel met Jurgens Vercel-login; geen extra account, geen extra kost; een mislukte migratie laat de database ongewijzigd (één transactie) en laat de build mislukken, dus er gaat niets live.

**Nadelen en risico's, eerlijk:**

1. **Een build draait de code die op `main` staat.** Kan een agent code mergen (0 goedkeuringen), dan kan die code tijdens de build bij de databasestring en de variabelen. B2 beschermt dus tegen een build die ongevraagd start, **niet** tegen ongereviewde code die Jurgen zelf laat bouwen. Wat Jurgen bouwt, is de commit van een release (een tag die gecontroleerd is door de reviewer); de werkelijke afdwinging vraagt C (agents kunnen niet mergen, `main` vraagt een goedkeuring van een andere identiteit).
2. **Geen `pg_dump` vooraf in de build.** De back-up moet apart (zie "Back-ups"): PITR, of een aparte back-upstap die Jurgen vooraf start. De volgorde "eerst back-up" is dan een procedure, geen afgedwongen stap.
3. **Builds draaien in de VS (ADR-0004).** De verbinding naar de database komt dus van daar. Het verkeer bevat enkel DDL (geen persoonsgegevens), maar de bouwomgeving heeft de sleutel.
4. **Geen lock.** Twee builds tegelijk of een build die opnieuw probeert, kunnen twee migratieruns geven (er is geen advisory lock; de `concurrency`-groep van een workflow bestaat hier niet). Dat vraagt een lock in het migratiescript of de afspraak "één build tegelijk".
5. **Afwijking van ADR-0004** ("Databasemigraties lopen niet via Vercel maar via de handmatige workflow `deploy-db.yml`"): dat geldt voor de testomgeving en wijzigt dan, met een expliciete aanpassing van ADR-0004 als B2 gekozen wordt.
6. **Niet geverifieerd:** of Vercel Pro een productiedeployment van een gekozen commit (de tag) uit het dashboard laat starten zonder Git-trigger, hoe "automatische Git-builds uit" precies ingesteld wordt, of een mislukte buildopdracht inderdaad niets live zet, en hoe de rooktest daarna gestart wordt. Dit moet de proef-productie aantonen.

### Terugvaloptie als B2 niet haalbaar blijkt (D, stap 1)

Een workflow in het environment `production` die enkel `workflow_dispatch` heeft, enkel op `main` draait en door Jurgen gestart wordt, met de vereisten onder punt 1 en 2 hierboven. De productiegeheimen staan dan wel in GitHub. Het restrisico (agent kan de workflow wijzigen en starten, dus willekeurige SQL op productie) moet Jurgen dan expliciet aanvaarden, en C wordt een **voorwaarde vóór de eerste klant**, niet pas later.

### Aanbeveling, door Jurgen gevolgd (#214)

1. **Eerst B2 testen in de proef-productie** (een wegwerpproject, zonder echte data). Het is de eenvoudigste echte poort voor app en database met één identiteit. Werkt het, dan zijn er geen productiegeheimen in GitHub nodig, ook niet voor de back-up: die draait in de EU, met het geheim bij die taak.
2. **C als einddoel**, vóór de eerste echte klant (beslist op #214), samen met een ruleset op `main` die 1 goedkeuring vraagt. Enkel C sluit het gat dat een agent code naar `main` brengt.
3. **A niet**: kost en complexiteit, en het lost de gedeelde identiteit niet op.
4. **Enkel B niet**: het is geen poort voor de geheimen en dekt de database niet.
5. **Valt B2 af:** de terugvaloptie hierboven, met C als voorwaarde vóór de eerste klant.

Een beperkte token kan als **extra** verkleining ingezet worden, maar nooit als poort.

## Back-ups

Opgezocht op 21/12/2026 (zie de opmerking onder "Kosten"); na te kijken bij aankoop:

- **Supabase Pro**: dagelijkse back-ups met **7 dagen** bewaring ([Supabase pricing](https://supabase.com/docs/pricing)). Worst case: tot een dag aan gegevens kwijt.
- **Point-in-Time Recovery (PITR)**: een add-on van **$100 per maand per 7 dagen bewaring**, per project, die minstens **Small compute** vraagt ([Supabase pricing](https://supabase.com/pricing.md)). Het herstelpunt kan op de minuut gekozen worden. De prijs van Small compute is niet opgezocht.
- **Een eigen versleutelde kopie** (`pg_dump`) buiten Supabase, in EU-opslag, met een **geteste terugzetting** (bij de opzet van elke klant en daarna elk kwartaal, op een leeg project; de frequentie is een voorstel). Reden: de Supabase-back-ups staan bij dezelfde leverancier als de database (account geblokkeerd, project per ongeluk verwijderd). Of Supabase-back-ups ook bestanden uit Storage bevatten, is na te kijken zodra de app foto's krijgt (#59).

### Hoe en waar de back-up vóór een migratie gemaakt wordt

De back-up vóór de migratie moet bestaan, maar **waar die draait is een GDPR-vraag**:

- Een `pg_dump` op een **GitHub-runner** zet persoonsgegevens (onversleuteld tot het versleutelen) op een machine van GitHub, die niet gegarandeerd in de EU draait. GitHub wordt dan een **subverwerker** en dat botst met "persoonsgegevens in de EU" (`docs/tech-stack.md`) en met de lijst van subverwerkers (nu enkel Supabase en Vercel). **Vermijden, of expliciet aanvaarden** met een aanpassing van de verwerkersovereenkomst (#206). Een back-up wordt nooit als GitHub-artefact bewaard.
- Alternatieven: **PITR** (geen extra partij; kost $100 per maand per project), een back-upjob op een **EU-gehoste** machine of dienst (een extra partij, die ook in de verwerkersovereenkomst moet; vraagt beheer), of de dagelijkse Supabase-back-up als minimum met de vaststelling dat die tot een dag oud kan zijn.
- Voor de **proef-productie** (geen echte data) mag een GitHub-runner gebruikt worden om de procedure te oefenen.
- Wat de jurist (#206) moet weten: de gekozen EU-opslag en een eventuele back-upmachine zijn (mogelijke) subverwerkers; de bewaartermijn van de eigen kopie is 30 dagen (voorstel); bij het einde van het contract worden ze gewist.

### Beslist niveau (#216)

| Wat                                       | Standaard voor elke klant                                        | Enkel voor een klant die geen dag gegevens mag verliezen |
| ----------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------- |
| Supabase Pro-back-ups                     | Ja (dagelijks, 7 dagen)                                          | Ja                                                       |
| Eigen versleutelde kopie, Europese opslag | Wekelijks, plus een verse kopie vlak vóór elke productiemigratie | Idem                                                     |
| Waar de taak draait                       | In de EU, niet op een GitHub-runner                              | Idem                                                     |
| PITR ($100 per maand per project)         | Nee                                                              | **Ja** (kost doorrekenen)                                |

De eigen kopie wordt versleuteld vóór ze Supabase verlaat; de privésleutel bewaart Jurgen, niet in GitHub. Een back-uptaak in de EU heeft leestoegang tot de productiedatabase nodig (een alleen-lezen rol): dat geheim staat bij die taak, niet in GitHub. Welke Europese opslagdienst en waar de taak precies draait, is nog te kiezen (#224); de dienst wordt een subverwerker in de verwerkersovereenkomst (#206).

## Kosten

Bronnen, **opgezocht op 21/12/2026** via webzoeken door de coördinator (niet in de sessie die deze ADR schreef); alle bedragen zijn indicatief en **na te kijken bij aankoop**: [Vercel Pro-plan](https://vercel.com/docs/plans/pro-plan), [Supabase pricing (docs)](https://supabase.com/docs/pricing) en [Supabase pricing](https://supabase.com/pricing.md).

| Post                                                | Bedrag                                                                                                                | Vast voor Elmija | Per extra klant                                              |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------ |
| Vercel Pro                                          | $20 per maand per seat, inclusief $20 gebruikskrediet. Hobby is enkel niet-commercieel (ADR-0004).                    | $20 (1 seat)     | Geen extra seat; gebruik boven het krediet is variabel       |
| Supabase Pro                                        | $25 per maand per organisatie                                                                                         | $25              | Geen                                                         |
| Supabase compute per project                        | Micro $10 per maand per project; het eerste project is gedekt door het krediet van $10 (voorbeeld: 2 projecten = $35) | (eerste gedekt)  | **$10 per extra project** (test en productie samen $20)      |
| Supabase PITR (optioneel)                           | $100 per maand per 7 dagen bewaring, per project; vraagt minstens Small compute (prijs van Small niet opgezocht)      | Nee              | Enkel voor klanten die het nodig hebben                      |
| GitHub Team (organisatie Elmija, privérepo's)       | Prijs niet opgezocht: na te kijken                                                                                    | Na te kijken     | Nee, zolang de repositories onder dezelfde organisatie staan |
| Extra GitHub-seat voor het Claude-account (optie C) | Waarschijnlijk een extra seat op het Team-plan; prijs niet opgezocht: na te kijken                                    | Na te kijken     | Nee                                                          |
| Monitoring (uptime, fouten)                         | Niet opgezocht; een foutopvolgingsdienst is mogelijk een nieuwe dependency                                            | Na te kijken     | Na te kijken                                                 |
| Opslag van de eigen back-upkopie                    | Niet opgezocht; klein                                                                                                 | Na te kijken     | Klein, na te kijken                                          |
| Domein van de klant                                 | Meestal door de klant betaald                                                                                         | Nee              | Door de klant                                                |

Samengevat (zonder PITR, GitHub en monitoring): een vaste basis van circa **$45 per maand** en daarbovenop **circa $10 per maand per Supabase-project**. Dit wordt doorgerekend in de prijs per klant.

**Wie bezit de accounts?** Beslist (#215): **Elmija** is eigenaar van de Supabase-organisatie, het Vercel-team en de GitHub-organisatie "Elmija" (plan Team), met per klant een privérepo. Facturen gaan naar Elmija en worden doorgerekend. In het contract staat dat de klant bij stopzetting de code en een export van de data krijgt. Dit past bij het ontwerp van de verwerkersovereenkomst (Elmija verwerker; Supabase en Vercel subverwerkers). De jurist (#206) kijkt het mee na. Een organisatie laat ook toe een apart Claude-account in te richten (optie C).

## Monitoring en rooktest

**Rooktest** (beslist, #218):

- **Test**: na elke deploy een klein, automatisch script dat de aanmeldpagina opent, aanmeldt met een testaccount en de takenlijst opent. Het bewijst dat app, database en Auth samenwerken.
- **Productie**: enkel een **lichte controle zonder aanmelden** (de pagina opent, de database is bereikbaar, via een gezondheidscontrole die geen gegevens toont). Bij de acceptatie meldt Jurgen of de klant één keer zelf aan. **Geen rooktestaccount in productie.** Faalt de controle, dan meldt het proces dat en kan Jurgen met Instant Rollback terug naar de vorige versie.

**Monitoring** (beslist, #217): voorlopig de logs van Vercel en Supabase plus **één gratis uptime-controle met melding**, bij voorkeur bij een Europese aanbieder (de keuze van de dienst: #225). **Nog geen foutopvolgingsdienst**; dat wordt na de eerste klant opnieuw bekeken. Zo komt er geen extra subverwerker bij die persoonsgegevens ziet. Zoektermen staan in de URL (#48), dus een latere foutopvolgingsdienst vraagt dat meldingen schoongemaakt worden, en is mogelijk een nieuwe dependency (goedkeuring van Jurgen). Een gezondheidscontrole-route is een kleine codewijziging, in het bouwplan.

## Geheimen per omgeving

- Elke omgeving heeft **eigen** geheimen: ontwikkeling (lokaal en CI: lokale, wegwerpsleutels), test (het Vercel-testproject en het GitHub-environment `test`) en productie (het Vercel-productieproject, en enkel in de terugvaloptie ook het GitHub-environment `production`).
- **Productiegeheimen zijn nooit bruikbaar in pull-requestruns of door agents.** Concreet: (a) een GitHub-environment `production` (enkel in de terugvaloptie) is beperkt tot de branch `main`, zonder tagpatroon, en de workflow heeft enkel `workflow_dispatch`; (b) pull-requestruns draaien enkel met lokale, wegwerpsleutels; (c) agents beheren, lezen of plakken geen productiegeheimen; Jurgen zet ze zelf; (d) productiegeheimen staan niet in `.env`-bestanden, niet in de repo en niet in chat.
- **Beperking, eerlijk**: zolang agents met Jurgens beheerdersaccount werken en code kunnen mergen, is "nooit bruikbaar door agents" **een doel dat pas met optie C (of B2 plus C) technisch afgedwongen wordt**. Tot dan is het een afspraak, met de risico's hierboven.
- Een geheim dat toch zichtbaar werd (gelekt, in een log), wordt meteen geroteerd. Een rollback in Vercel gebruikt de oude variabelen van toen (zie boven).

## De sjabloon-repository

**Wat erin zit:** de stack en de projectstructuur (Next.js, Drizzle, Tailwind, shadcn/ui, Vitest, Playwright), de CI-workflows (`.github/`), de controles (`.zap/`, `.gitleaks.toml`, `scripts/ci/`), `.claude/` (agents en skills), `CLAUDE.md`, `docs/tech-stack.md`, **de ADR's 0001 tot en met 0011 als basis**, de sjablonen en checklists (`docs/quality/templates/`, de skill `new-project-setup`) en de generieke onderdelen van de applicatie (aanmelden, gebruikersbeheer, auditlogboek, beveiligingsheaders). Wat klantspecifiek is (`docs/input`, `docs/analysis`, `docs/design`, de domeinlogica, de README-tekst over de klant), zit er niet in. Beslist (#220): generiek zijn aanmelden, gebruikersbeheer, auditlogboek, beveiliging, CI, agents en skills; klantspecifiek is de eigen functionaliteit (hier taakplanning en klantenlijst).

**Hoe een klantrepo start:** een nieuwe privérepository vanuit de template-repository ("Use this template"), daarna de checklist in `new-project-setup` (GitHub-instellingen, twee Vercel-projecten, twee Supabase-projecten, eerste audit). Klantgegevens komen in de eigen `docs/` en de eigen omgevingsvariabelen; geen geheimen of klantgegevens uit het sjabloon of het referentieproject.

**Hoe verbeteringen naar bestaande klantrepo's gaan.** Een repository uit een template houdt **geen verbinding** met het sjabloon (geen gedeelde geschiedenis): verbeteringen moeten bewust doorgegeven worden. Opties:

| Optie                                                                            | Hoe                                                                                                                                                                                                                                                                | Voordelen                                                               | Nadelen                                                                                                                                                                                   |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Periodieke pull requests met een lijst van sjabloonbestanden** (aanbevolen) | Het sjabloon heeft een manifest van bestanden die het beheert (workflows, agents, skills, ADR's 0001+, configuratie). Een script of agent maakt per klantrepo een pull request met enkel het verschil, bij elke sjabloonrelease en direct bij een beveiligingsfix. | Gewone review per klant; klantwerk blijft onaangeroerd; geen git-trucs. | Manifest en script moeten onderhouden worden; een klantaanpassing aan een sjabloonbestand geeft een conflict dat iemand moet beoordelen.                                                  |
| **2. Git-remote naar het sjabloon en samenvoegen**                               | `git merge` van het sjabloon in elke klantrepo.                                                                                                                                                                                                                    | Geen eigen tooling.                                                     | Zonder gedeelde geschiedenis rommelig (`--allow-unrelated-histories`); veel conflicten in documentatie; onvriendelijk voor een niet-programmeur.                                          |
| **3. Hergebruikte workflows (reusable workflows) uit een centrale repo**         | CI-workflows leven op één plaats en worden door de klantrepo's aangeroepen op een vaste versie (SHA of tag).                                                                                                                                                       | CI-verbeteringen volgen bij een versieverhoging.                        | Raakt enkel `.github/`; de centrale repo moet toegankelijk zijn voor privé-klantrepo's; een foute wijziging raakt alle klanten tenzij met vaste versies. CI-wijziging vraagt goedkeuring. |
| **4. Een fork in plaats van een template**                                       | Elke klantrepo is een fork van het sjabloon.                                                                                                                                                                                                                       | Verbindt de geschiedenis.                                               | Een fork van een privérepository blijft privé, maar klantwerk en sjabloon lopen door elkaar en forks hangen af van de eigenaar en zichtbaarheid van het origineel. Niet aanbevolen.       |

**Beslist (#220):** optie 1, desnoods later aangevuld met optie 3 voor de CI. De pull request wordt door Jurgen gemerged. Elke sjabloonrelease krijgt een versie (`template-vX.Y.Z`), zodat per klantrepo duidelijk is op welke sjabloonversie ze staat. Beveiligingsfixes gaan meteen naar alle klantrepo's; andere verbeteringen worden gebundeld, met een vaste ritmiek (bv. maandelijks).

## Overwogen alternatieven

- **Eén repo en één Vercel-project voor alle klanten (multi-tenant)**: goedkoper per klant, maar een fout raakt alle klanten, gegevens zijn minder strikt gescheiden en dit botst met ADR-0002 en met de beslissing van Jurgen (een repository per klant).
- **Productie rechtstreeks bij elke merge** (zoals de testomgeving nu): geen poort, geen back-up, geen versie. Voor echte klanten te riskant.
- **Rollback van de database via "down-migraties"**: moeilijk te testen en gevaarlijk bij echte data.
- **Supabase Branching met de GitHub-integratie**: het gebruikt migraties in het formaat van de Supabase CLI (`supabase/migrations`), wat botst met Drizzle als enige bron van migraties (ADR-0002), en brengt een kost per branch mee. Het zou ook helpen voor de testprojecten (#221), maar wordt om die redenen niet gekozen.
- **Eigen servers of een eigen deploystraat**: zie ADR-0004.

## Gevolgen

- Positief: duidelijke stappen van test naar productie; een back-up vóór elke migratie; een veilige terugweg voor de app; geheimen strikt per omgeving; een herhaalbaar startpunt voor elke klant.
- Negatief en risico's:
  - **Geen volledige technische poort** zolang er één GitHub-identiteit is: een agent kan code naar `main` mergen. B2 verkleint het risico voor de productiedatabase; enkel C sluit het. Jurgen koos B2 eerst te testen en C vóór de eerste klant (#214); tot C bestaat, geldt het restrisico hierboven.
  - B2 vraagt een aanpassing van ADR-0004, bevat een niet-geverifieerde aanname over Vercel, en geeft geen back-up in de build.
  - Vercel en Supabase zijn Amerikaanse bedrijven met data in Frankfurt (ADR-0004); back-upopslag, een eventuele back-upmachine en monitoringdiensten zijn extra subverwerkers. De verwerkersovereenkomst (#206) moet dan aangepast worden.
  - Extra kost per klant (circa $10 per project, meer met PITR), door te rekenen.
  - De proef-productie kan aantonen dat een aanname over Vercel niet klopt; dan wordt dit voorstel bijgewerkt.
  - Het sjabloon en de klantrepo's lopen uit elkaar als de synchronisatie niet gedisciplineerd gebeurt.
  - Bedragen en planvoorwaarden zijn op 21/12/2026 opgezocht en veranderen.
- Wat agents hierdoor wel en niet mogen doen: **wel** het voorgestelde proces uitwerken in kleine pull requests (zie #222), na goedkeuring van Jurgen voor elke CI- of beveiligingswijziging; **niet** een productiemigratie, een productiebuild of een tag voor een release starten; **niet** productiegeheimen lezen, plakken of in een PR-run bruikbaar maken; **niet** zelf een van de open opties kiezen; **niet** migraties schrijven die data verwijderen of hernoemen zonder goedkeuring van Jurgen.

## Open beslissingen

Alle zeven beslissingen zijn genomen (zie "Beslissing"). Twee keuzes blijven voor Jurgen:

1. **Europese opslagdienst voor de back-upkopieën** (en waar de EU-taak draait). (#224)
2. **Uptime-dienst**: één gratis controle met melding, bij voorkeur Europees. (#225)

## Gefaseerd bouwplan

Uitgewerkt in #222, in kleine pull requests (één onderwerp per pull request). Elke CI- of beveiligingswijziging vraagt eerst goedkeuring van Jurgen.

**Fase 1, proef-productie voor het testproject** (een wegwerpomgeving met een eigen Supabase- en Vercel-productieproject, zonder echte data):

1. Rooktest voor test (aanmelden en takenlijst) en een lichte controle voor productie (pagina opent, database bereikbaar), met tests.
2. `deploy-db.yml` omvormen tot een workflow voor `test`, in de volgorde migraties, app, rooktest. (CI: goedkeuring.)
3. **Proef van B2**: apart Vercel-productieproject met automatische builds uit, migratie in de buildopdracht (met lock), en de aannames onder "Beoordeling van B2" bevestigen of weerleggen. Jurgen keurde op #214 goed dat de proef migraties via Vercel laat lopen, vóór ADR-0004 is aangevuld (een afwijking van een aanvaarde ADR, enkel voor de proef). Geslaagd: daarna ADR-0004 aanvullen.
4. Automatische CI-controle op migratiebestanden (expand/contract). (CI: goedkeuring.)
5. Tagregel `v*` en de vereisten onder "Vereisten, welke optie ook gekozen wordt"; release-procedure met versietag en release-note in gewone taal. (Beveiligingsinstellingen en CI: goedkeuring.)
6. EU-back-uptaak: wekelijkse versleutelde kopie en een verse kopie vóór elke productiemigratie, in de EU (niet op een GitHub-runner), met een geteste terugzetting. Hangt van #224.
7. README en skill `new-project-setup` bijwerken (twee Vercel-projecten per klant, geheimen per omgeving, terugdraaien).
8. Droogoefening: een release, een terugdraaiing van de app, een terugzetting uit back-up. Korte rapportage.

**Fase 2, sjabloon en eerste klant:**

9. Sjabloonrepository met manifest, uit het referentieproject, onder de GitHub-organisatie "Elmija" (plan Team).
10. Synchronisatiescript of skill (pull request per klantrepo, door Jurgen te mergen).
11. Uptime-controle volgens de keuze in #225.
12. **Vóór de eerste klant**: apart GitHub-account voor Claude met beperkte rechten en een ruleset op `main` die voor elke merge 1 goedkeuring van Jurgen vraagt (optie C).
13. Checklist "klantproject opstarten" bijwerken met de eerste echte klant als proef.
