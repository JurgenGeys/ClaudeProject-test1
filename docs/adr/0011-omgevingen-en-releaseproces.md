# ADR-0011: Omgevingen en releaseproces

- **Status**: Voorgesteld
- **Datum**: 2026-12-21
- **Beslist door**: Jurgen (nog te beslissen; zie "Open beslissingen")
- **Issues**: bouwplan #222; beslissingen #214 tot #221. Bouwt voort op ADR-0002 (Supabase en Drizzle) en ADR-0004 (hosting op Vercel).

## Samenvatting voor Jurgen

- **Wat dit regelt:** hoe een wijziging van een computer van een agent bij een echte klant terechtkomt, zonder dat er onderweg gegevens verloren gaan of dat iets live gaat zonder dat jij het weet. Het is enkel een voorstel in woorden; er is niets gebouwd.
- **Drie omgevingen:** ontwikkeling (waar de agents werken), test/acceptatie (online, nooit met echte klantdata) en productie (per klant een eigen Vercel- en Supabase-project, op het domein van de klant, in Frankfurt).
- **Releaseproces in het kort:** een wijziging wordt gemerged, komt automatisch op test, jij of de klant keurt ze goed, ze krijgt een versienummer (`v1.2.0`) met een uitleg in gewone taal, en jij geeft de toestemming voor productie. Dan volgt een back-up, de databasewijziging, de nieuwe app en een rooktest (aanmelden en de takenlijst openen). Faalt iets, dan stopt het proces en krijg je een melding.
- **Terugdraaien:** de app kan met één klik terug naar de vorige versie. De database gaat nooit achteruit: wijzigingen zijn enkel toevoegend, zodat de vorige app ook met het nieuwe schema werkt.
- **Het eerlijke kernprobleem:** er is geen technische slagboom die enkel jij kunt openen. GitHub biedt "verplichte goedkeurders" voor privérepositories enkel met Enterprise Cloud, en alle agents werken met jouw GitHub-account. Wat een agent kan, kan dus technisch ook "jij". Mijn **aanbeveling is optie D** (gefaseerd): de livegang van de app altijd via jouw eigen Vercel-login, de databasestap via een workflow die enkel jij start, en op termijn een apart account of een beperkte sleutel voor Claude. Ik beslis dit niet; je kiest in #214.
- **Back-ups:** standaard de dagelijkse back-ups van Supabase Pro (7 dagen) plus een eigen versleutelde kopie buiten Supabase. Punt-in-tijd-herstel ($100 per maand per project) enkel voor klanten waarvoor een dag gegevens verliezen onaanvaardbaar is.
- **Kosten:** een vaste basis van circa $45 per maand voor Elmija (Vercel Pro $20 plus Supabase Pro $25) en circa $10 per maand per extra Supabase-project (een klant met een test- en een productieproject: circa $20; zie de tabel, alles na te kijken bij aankoop).
- **Acht beslissingen voor jou** staan onderaan, elk met een eigen issue, en het bouwplan in kleine stappen staat in #222. Het begint met een proef-productie op een wegwerpomgeving.

## Context

ADR-0002 legt vast dat elke klant een eigen Supabase-project krijgt, ADR-0004 dat de applicatie op Vercel draait in Frankfurt. Wat nog ontbreekt, is het pad ertussen: welke omgevingen bestaan er, wie mag wat live zetten, wat gebeurt er bij een fout, en hoe blijven meerdere klantrepositories op niveau. Vandaag bestaat er enkel een testomgeving: Vercel deployt elke merge naar `main` meteen, en de database wordt daarna met de handmatige workflow `deploy-db.yml` (environment `test`) bijgewerkt. Dat is voor een proefproject prima, maar voor echte klanten te los: de nieuwe app staat dan even live op een oud schema, er is geen back-up vooraf, geen rooktest en geen versienummer.

Randvoorwaarden:

- Jurgen schrijft zelf geen code en beheert geen servers (ADR-0002); het proces moet in gewone taal uitlegbaar en met een paar klikken te bedienen zijn.
- Data en applicatie blijven in de EU (GDPR). Elmija is verwerker, Supabase en Vercel zijn subverwerkers (zie het ontwerp van de verwerkersovereenkomst, #206).
- Een klein bedrijf (0 tot 20 werknemers) betaalt weinig: de vaste kost per klant moet laag blijven.
- Geen echte klantdata in test (README: de e2e-tests mogen nooit tegen een online project draaien; zoektermen kunnen in logs terechtkomen, #48 en #88).
- Wat Jurgen al beslist heeft (21/12/2026): **een repository per klant**, vertrokken van een gemeenschappelijk **sjabloon (template-repository)**; per klant een **eigen Supabase-project** (ADR-0002) en een **eigen Vercel-project**, met productie in Frankfurt.
- Alle agents schrijven op GitHub via het account van Jurgen (`CLAUDE.md`, "Acties voor Jurgen"). Een Claude-account met minder rechten is door Jurgen uitgesteld (21/12/2026).

## Beslissing

Voorgesteld (nog niet aanvaard):

1. **Drie omgevingen** met gescheiden geheimen, zoals hieronder beschreven.
2. **Een releaseproces** met testen, goedkeuren, een versietag en een productiestap met back-up, migraties, rooktest en stoppen bij falen.
3. **Databasewijzigingen enkel voorwaarts en enkel toevoegend** (expand/contract); terugdraaien gebeurt voor de app, niet voor de database.
4. **De goedkeuringspoort**: aanbeveling optie D (zie "Het kernprobleem"). Deze keuze ligt bij Jurgen (#214).
5. **Back-ups**: Supabase-back-ups plus een eigen versleutelde kopie buiten Supabase, met een geteste terugzetting.
6. **Een sjabloon-repository** met een lijst van sjabloonbestanden en periodieke pull requests naar de klantrepo's.

## De drie omgevingen

| Omgeving              | Waar draait het                                                                                                                                         | Gegevens                                               | Wie                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------- |
| **Ontwikkeling**      | De werkomgeving van Claude (de agents) en de CI-runners van GitHub, met een lokale Supabase (Docker) die bij elke run opnieuw wordt opgezet.            | Verzonnen testdata, wegwerpdatabase                    | Agents, CI                       |
| **Test / acceptatie** | Een Vercel-preview per pull request, en `main` op een eigen Supabase-**testproject** (Frankfurt). Hier kijkt Jurgen of de klant of een wijziging klopt. | Verzonnen of geanonimiseerd, **nooit echte klantdata** | Jurgen, klant (acceptatie)       |
| **Productie**         | Per klant een eigen Vercel-project en een eigen Supabase-project, beide in Frankfurt, op het domein van de klant (bv. `planning.klant.be`).             | Echte klantdata                                        | Klant (gebruik), Jurgen (beheer) |

Afspraken per omgeving:

- **Ontwikkeling** raakt nooit een online database. De e2e-tests en databasetests draaien enkel tegen de lokale Supabase (bestaande regel uit de README).
- **Test**: previews van pull requests krijgen geen databasegeheimen (zoals nu: de variabelen staan enkel op Production en op de branch `main`); een preview toont dan een duidelijke configuratiefout en raakt geen data. Het testproject staat in dezelfde regio als productie, zodat gedrag en snelheid vergelijkbaar zijn. Of dit per klant een eigen testproject is of een gedeeld project, is beslissing 8 (#221); de aanbeveling is **per klant**, omdat elke klantrepo een eigen schema en eigen migraties heeft.
- **Productie**: eigen domein van de klant (met `SITE_URL` en de Redirect URLs in Supabase daarop afgestemd; checklist in de skill `new-project-setup`). Geen enkel geheim van productie bestaat in test of in ontwikkeling, en omgekeerd.

Een praktisch gevolg voor Vercel: de variabelen met `NEXT_PUBLIC_` worden bij het **bouwen** in de app vastgelegd (README). Een test-build die naar productie "gepromoot" wordt, zou dus de testwaarden meedragen. Voor productie wordt de app daarom opnieuw **gebouwd uit exact dezelfde commit** (de tag) met de productievariabelen, niet bit voor bit hergebruikt. "Exact hetzelfde" betekent hier: dezelfde commit en hetzelfde lockfile; de rooktest bewijst dat de productiebuild werkt. Of Vercel dit netjes toelaat (productiebranch, uitschakelen van automatisch live zetten, stabiele testbranch), moet de proef-productie eerst bevestigen; ik heb dit niet in een echt project uitgeprobeerd.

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
 [Productie] goedkeuring Jurgen
        -> back-up
        -> migraties
        -> app (exact dezelfde commit)
        -> rooktest
        bij falen: stoppen en melden
```

1. **Merge naar `main`** (enkel Jurgen). Dat start de deploy naar test.
2. **Test, automatisch**: eerst de migraties op het Supabase-testproject, dan de app, dan de rooktest (zie "Monitoring en rooktest"). Vandaag deployt Vercel de app bij elke merge meteen, vóór de migraties: de nieuwe app staat dan even op het oude schema. Op test is dat aanvaardbaar (geen echte data) en het wordt in de proef-productie net geoefend; voor productie komt de volgorde migraties-dan-app wel strikt uit het proces (zie hieronder). Hoe test dezelfde volgorde krijgt, is een bouwstap (#222, stap 2).
3. **Acceptatie**: Jurgen of de klant klikt de wijzigingen door op test. De klant ziet enkel wat in de release-note staat.
4. **Release**: Jurgen geeft de commit een versietag `vX.Y.Z` (semver: een patch voor een fout, een minor voor een nieuwe functie, een major voor een breuk met bestaand gedrag). Bij de tag hoort een **release-note in gewone taal**: wat is nieuw, wat is opgelost, wat moet de gebruiker weten, en of er een databasewijziging bij zit. Geen codejargon; de klant moet het kunnen lezen.
5. **Productie, met goedkeuring van Jurgen** (hoe die goedkeuring technisch gebeurt, is het kernprobleem hieronder):
   1. **Back-up** van de productiedatabase, vóór er iets verandert. Mislukt de back-up, dan stopt het proces.
   2. **Migraties** (Drizzle, in één transactie; bestaand gedrag). Mislukt een migratie, dan blijft de database ongewijzigd en stopt het proces.
   3. **App**: dezelfde commit als de tag, gebouwd met de productievariabelen.
   4. **Rooktest** op de productie-app.
   5. **Bij falen op elk moment**: stoppen, niets verder uitrollen en melden aan Jurgen (de workflow faalt zichtbaar en Jurgen krijgt de e-mail van GitHub Actions; de uitleg van het falen staat in de samenvatting van de run, zonder geheimen). Er wordt niet automatisch iets teruggedraaid dat gegevens kan raken.
6. **Terugdraaien**:
   - **App**: in Vercel (_Deployments_) de vorige deployment terugzetten met **Instant Rollback** (staat al in de README). Dat duurt seconden en raakt geen data.
   - **Database: enkel voorwaarts.** Migraties zijn **enkel toevoegend** (nieuwe tabellen en kolommen, nieuwe nullable velden, nieuwe indexen). Hernoemen of verwijderen gebeurt in twee releases: eerst de app die het oude niet meer gebruikt (_expand_), later pas de migratie die het oude opruimt (_contract_). Zo werkt de **vorige app-versie altijd met het nieuwe schema**, en is een terugdraaiing van de app veilig. Een migratie die data verwijdert of hernoemt vraagt toch al goedkeuring van Jurgen (`CLAUDE.md`).
   - **Een fout in de data** (verkeerde migratie van gegevens): terugzetten uit de back-up van vlak vóór de release (zie "Back-ups"). Dat is een noodprocedure, geen gewone terugdraaiing, omdat er gegevens verloren kunnen gaan die sindsdien zijn ingevoerd.

## Het kernprobleem: de goedkeuringspoort

### Wat we willen

De stap naar productie mag **enkel gebeuren als Jurgen dat wil**. Niet per ongeluk, niet door een agent die denkt dat de taak klaar is.

### Wat GitHub daarvoor biedt, en wat niet (opgezocht op 21/12/2026)

- GitHub heeft per "environment" **verplichte goedkeurders** (_required reviewers_): een run met productiegeheimen wacht dan tot iemand klikt. Maar: _"If you are on a GitHub Free, GitHub Pro, or GitHub Team plan, required reviewers are only available for public repositories."_ ([GitHub Docs, deployments en environments](https://docs.github.com/actions/reference/deployments-and-environments)). **Klantrepositories worden privé**, dus daar bestaat deze functie enkel met GitHub Enterprise Cloud.
- Environments, environment-geheimen en het beperken van deployments tot branches of tags zijn voor privérepositories wel beschikbaar met GitHub Pro of Team ([GitHub Docs, environments beheren](https://docs.github.com/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment)). Dat beperkt **welke code** de geheimen mag gebruiken (bv. enkel `main` of een tag), maar niet **wie** de workflow start.
- **Alle agents werken via het GitHub-account van Jurgen.** Een handmatige workflowstart of het aanmaken van een tag kan dus technisch ook door een agent gebeuren. Dat geldt ook voor een verplichte goedkeurder: een agent met Jurgens sleutel kan in principe ook "goedkeuren". Optie A lost dus het eigenlijke probleem **niet** op zolang de identiteit dezelfde blijft.
- De regels in `CLAUDE.md` ("Mergen naar `main` doet Jurgen altijd zelf", agents wijzigen geen dashboardinstellingen) zijn een **afspraak**, geen technische beveiliging. Ze werken zolang agents ze volgen, en een fout van een agent valt er niet mee uit te sluiten.

### De opties

| Optie                                                                             | Wat het is                                                                                                                                                                                                                                                                                                      | Voordelen                                                                                                                                | Nadelen en risico's                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. GitHub Enterprise Cloud**                                                    | Verplichte goedkeurders voor het environment `production`, ook in privérepositories.                                                                                                                                                                                                                            | Standaardfunctie van GitHub; goedkeuring en wie goedkeurde staan in het logboek.                                                         | Duurder en voor één persoon met een handvol klanten waarschijnlijk overkill (prijs niet opgezocht: na te kijken). Lost het "zelfde account"-probleem niet op: een agent met Jurgens account kan de goedkeuring ook geven. Het is bovendien onduidelijk of een run die door het account van de goedkeurder zelf gestart is, mag goedkeuren (na te kijken).                                                        |
| **B. Productiesleutels enkel in Vercel en Supabase, Jurgen klikt zelf in Vercel** | De productiegeheimen (databasestring, secret key) staan nooit in GitHub. De app gaat live door een klik van Jurgen in het Vercel-dashboard ("promote" of de productiedeployment aan het domein hangen). Agents hebben geen toegang tot Vercel of Supabase (bestaande regel: dashboardinstellingen doet Jurgen). | **Echt technisch**: wie niet in Vercel kan inloggen, kan de app niet live zetten. Geen extra kost. Past bij de huidige werkwijze.        | Dekt de **databasemigratie** niet vanzelf: die heeft de productiedatabasestring nodig. Draait ze in de Vercel-build, dan start ze zodra de productiebranch gebouwd wordt, nog vóór jouw klik, en een push van een agent volstaat. Een migratie vanaf Jurgens eigen computer is voor een niet-programmeur te foutgevoelig. Vraagt ook dat de proef bevestigt hoe Vercel "bouwen zonder live zetten" doet.         |
| **C. Apart GitHub-account (of beperkte token) voor Claude**                       | De agents werken met een eigen identiteit die geen productie-workflow, geen tag en geen dashboard kan starten. Productiestappen kan dan enkel Jurgens eigen account doen.                                                                                                                                       | Lost het kernprobleem **technisch** op voor alles in GitHub, en maakt ook auditen eenvoudiger (wie deed wat). Door Jurgen eerder gewild. | Door Jurgen uitgesteld (21/12/2026). Een medewerker met **schrijfrechten** kan op GitHub in de regel ook een workflow handmatig starten en tags maken; een echt beperkt account moet dus werken met een fork of een token zonder rechten op Actions (te verifiëren), wat meer opzet vraagt (CI voor fork-PR's, previews). Een betalend plan voor een extra account of organisatie kan nodig zijn (na te kijken). |
| **D. Combinatie (aanbevolen), gefaseerd**                                         | B voor de app, een workflow in het environment `production` voor de database met enkel Jurgen als starter (afspraak en beperkte token), en C zodra Jurgen dat kiest.                                                                                                                                            | Elke stap geeft meteen winst, en de kost start laag. Het restrisico wordt expliciet gemaakt in plaats van weggemoffeld.                  | Zolang C ontbreekt, blijft de **databasestap** op een afspraak steunen (zie "Restrisico"). Meer onderdelen om uit te leggen en te onderhouden.                                                                                                                                                                                                                                                                   |

### Beoordeling van optie B (haalbaarheid en risico's)

Haalbaar voor de **app**: Vercel kent een deployment die gebouwd is maar nog niet aan het productiedomein hangt, en een handmatige "promote"; _Instant Rollback_ gebruiken we al. Het scherm waar dat staat en of "niet automatisch live zetten" aan te zetten is op het Pro-plan, moet de proef-productie bevestigen (niet uitgeprobeerd). Een klik in Vercel is een **echte** poort: die vraagt Jurgens Vercel-login, en een agent heeft die niet.

Zwakker voor de **database**. Drie manieren om de productiemigratie te laten lopen zonder productiegeheimen in GitHub:

1. **In de Vercel-productiebuild** (`pnpm db:migrate` vóór `next build`, enkel voor productie). Eenvoudig, de databasestring staat al in Vercel. Maar de build start bij een push naar de productiebranch, dus de poort is dan niet Jurgens klik maar de push; een migratie draait vóór de rooktest en zonder back-up vooraf (Vercel kan geen back-up nemen). Door de regel "enkel toevoegend" is een te vroege migratie niet gevaarlijk voor de lopende app, maar het blijft een wijziging aan echte data zonder dat Jurgen het besloot.
2. **Lokaal door Jurgen**: databasestring op zijn eigen computer, één commando. Technisch een echte poort, maar niet uitlegbaar aan een niet-programmeur, foutgevoelig en moeilijk te controleren.
3. **Een GitHub-workflow met een geheim dat agents niet krijgen**: het geheim staat in het environment `production` en alleen code op `main` of op een tag mag het gebruiken. Een agent kan het geheim niet lezen, maar **wel de workflow starten** (zelfde account). Dat is het huidige patroon van `deploy-db.yml` (environment `test`, enkel vanaf `main`).

Conclusie: B is **een echte poort voor de livegang van de app**, niet voor de database. Voor de database is een workflow met enkel Jurgen als starter (variant 3) de enige weg die back-up, migratie, rooktest en stoppen bij falen in één gecontroleerde stap samenbrengt; de poort daarvan is zolang er één identiteit is, een afspraak.

### Aanbeveling (Jurgen beslist, #214): optie D, in twee stappen

**Stap 1, vóór de eerste klant** (kost: niets extra):

- App: productie gaat enkel live door een klik van Jurgen in Vercel (variant B). Productiesleutels bestaan enkel in Vercel, Supabase en het environment `production`.
- Database: een workflow `production` in het gelijknamige environment, beperkt tot `main` en tags, met back-up, migraties, rooktest en stoppen bij falen. Starten gebeurt enkel door Jurgen, in de GitHub-webpagina. Agents starten die workflow nooit; dat komt als expliciete regel in `CLAUDE.md` en de agentdefinities.
- Compenseren voor het ontbreken van een technische poort: (a) controleer of de token waarmee de agents werken beperkt kan worden (bv. geen recht om workflows te starten of tags te maken; **te verifiëren**: ik weet niet hoe de huidige sessie aan GitHub gekoppeld is); (b) laat Jurgen bij elke productierun een melding krijgen (e-mail van GitHub Actions, en de Vercel-melding bij een productiedeployment, na te kijken); (c) door de regel "enkel toevoegend" en de back-up vooraf kan een per ongeluk gestarte migratie geen data verwijderen of hernoemen.

**Stap 2, vóór meer dan de eerste klant of vóór gevoelige gegevens** (kost: opzet, mogelijk een plan):

- Optie C: een eigen identiteit voor Claude zonder recht op Actions, tags en instellingen, zodat Jurgens account het enige is dat productie kan starten. Daarna kan de klik in Vercel optioneel vervallen (dan loopt de productiestap in één keer).

**Waarom niet A:** de kost (niet opgezocht), de complexiteit, en het lost de gedeelde identiteit niet op; het levert vooral een mooi goedkeuringsscherm. **Waarom niet enkel B:** de database blijft dan open. **Waarom niet enkel C nu:** door Jurgen uitgesteld, en het vraagt meer opzet (CI voor fork-pull requests, previews) dan het proces zelf.

### Restrisico dat Jurgen moet aanvaarden bij D, stap 1

Een agent met Jurgens account kan technisch een productiemigratie starten. Gevolgen zijn beperkt tot: een back-up gevolgd door een enkel-toevoegende migratie en een rooktest, met een melding naar Jurgen. De app zelf gaat niet live zonder Jurgens Vercel-klik. Het risico wordt kleiner door de beperkte token en weg bij stap 2. Wil Jurgen dit niet aanvaarden, dan is stap 2 een voorwaarde vóór de eerste klant.

## Back-ups

Opgezocht op 21/12/2026; na te kijken bij aankoop:

- **Supabase Pro**: dagelijkse back-ups met **7 dagen** bewaring ([Supabase pricing](https://supabase.com/docs/pricing)). Worst case: tot een dag aan gegevens kwijt.
- **Point-in-Time Recovery (PITR)**: een add-on van **$100 per maand per 7 dagen bewaring**, per project, die minstens **Small compute** vraagt ([Supabase pricing](https://supabase.com/pricing.md)). Het herstelpunt kan dan op de minuut gekozen worden in plaats van op de dag.
- **Een eigen versleutelde kopie** (`pg_dump`) buiten Supabase, in EU-opslag, met een **geteste terugzetting**. Een back-up die nooit terugzet is geen back-up; de terugzetting wordt bij de opzet van elke klant en daarna elk kwartaal geoefend op een leeg project (frequentie is mijn voorstel). Reden voor een eigen kopie: de back-ups van Supabase staan bij dezelfde leverancier als de database (account geblokkeerd, project per ongeluk verwijderd), en ze zijn bij het verlaten van Supabase niet overdraagbaar. Of Supabase-back-ups ook bestanden uit Storage bevatten, is na te kijken zodra de app foto's krijgt (#59).

Aanbeveling per klantgrootte (Jurgen beslist, #216):

| Klant                                                                                         | Supabase Pro-back-ups | Eigen versleutelde kopie              | PITR                      |
| --------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------- | ------------------------- |
| **Klein** (enkele gebruikers, weinig invoer per dag, een dag werk herinvoeren kan)            | Ja                    | Dagelijks, bewaring minstens 30 dagen | Nee                       |
| **Middelgroot of kritisch** (veel invoer per dag; facturatie of planning hangt direct van af) | Ja                    | Dagelijks, bewaring minstens 30 dagen | **Ja** (kost doorrekenen) |

De eigen kopie wordt versleuteld vóór ze Supabase verlaat; de privésleutel bewaart Jurgen (niet in GitHub). Welke EU-opslag en waar het script draait, is een open keuze (#216). Een geplande GitHub-workflow met een alleen-lezen databaserol is de eenvoudigste weg; dan bestaat er in GitHub toch een geheim voor productie, wat dit voorstel beperkt tot die alleen-lezen rol.

## Kosten

Opgezocht op 21/12/2026. Alle bedragen zijn indicatief en **na te kijken bij aankoop**.

Bronnen: [Vercel Pro-plan](https://vercel.com/docs/plans/pro-plan) en [Supabase pricing](https://supabase.com/pricing.md).

| Post                                                  | Bedrag                                                                                                                | Vast voor Elmija | Per extra klant                                           |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------- |
| Vercel Pro                                            | $20 per maand per seat, inclusief $20 gebruikskrediet. Hobby is enkel niet-commercieel (ADR-0004).                    | $20 (1 seat)     | Geen extra seat; gebruik boven het krediet is variabel    |
| Supabase Pro                                          | $25 per maand per organisatie                                                                                         | $25              | Geen                                                      |
| Supabase compute per project                          | Micro $10 per maand per project; het eerste project is gedekt door het krediet van $10 (voorbeeld: 2 projecten = $35) | (eerste gedekt)  | **$10 per extra project** (productie en test samen $20)   |
| Supabase PITR (optioneel)                             | $100 per maand per project per 7 dagen bewaring; vraagt minstens Small compute (prijs van Small niet opgezocht)       | Nee              | Enkel voor klanten die het nodig hebben                   |
| GitHub Pro of Team (voor environments in privérepo's) | Prijs niet opgezocht: na te kijken                                                                                    | Na te kijken     | Nee, zolang de repositories onder hetzelfde account staan |
| Monitoring (uptime, fouten)                           | Niet opgezocht; sommige diensten hebben een gratis laag, een foutopvolgingsdienst is mogelijk een nieuwe dependency   | Na te kijken     | Na te kijken                                              |
| Opslag van de eigen back-upkopie                      | Niet opgezocht; klein (enkele megabytes tot gigabytes per klant)                                                      | Na te kijken     | Klein, na te kijken                                       |
| Domein van de klant                                   | Meestal door de klant betaald; Vercel rekent niets extra voor een eigen domein                                        | Nee              | Door de klant                                             |

Samengevat (zonder PITR, GitHub en monitoring): een vaste basis van circa **$45 per maand** (Vercel $20, Supabase Pro $25) en daarbovenop **circa $10 per maand per Supabase-project**. Een klant met een eigen testproject en productieproject kost zo circa $20 per maand aan compute; het eerste project van Elmija is gedekt door het krediet van $10. Dit wordt doorgerekend in de prijs per klant (ADR-0002, ADR-0004).

**Wie bezit de accounts?** Open keuze (#215), consistent met het ontwerp van de verwerkersovereenkomst (Elmija is verwerker, Supabase en Vercel zijn subverwerkers):

- **Elmija is eigenaar** van de projecten, in de organisatie van Elmija: de facturen gaan naar Elmija en worden doorgerekend; Elmija is verwerker en de leveranciers zijn subverwerkers. Eenvoudig te beheren, maar bij het einde van de samenwerking moet alles overgedragen worden.
- **De klant is eigenaar** (eigen Supabase- en Vercel-account, Elmija is uitgenodigd als beheerder): schone eigendom, makkelijke overdracht, maar meer opzet per klant, en de klant betaalt Supabase Pro zelf (circa $25 per maand in plaats van $10 extra voor Elmija) en een Vercel Pro-seat. Het ontwerp van de verwerkersovereenkomst moet dan aangepast worden.

De jurist (#206) kijkt dit mee na.

## Monitoring en rooktest

**Rooktest na elke deploy** (test en productie): een klein, automatisch script dat (1) de aanmeldpagina opent, (2) aanmeldt met een testaccount en (3) de takenlijst opent en nagaat dat ze laadt. Het bewijst dat app, database en Auth samenwerken. Faalt de rooktest, dan stopt het proces (productie) of wordt de merge als mislukt gemeld (test). In productie heeft de aanmeldtest een testaccount nodig in de database van de klant; dat is beslissing 5 (#218). Alternatief: enkel een controle zonder aanmelden en een handmatige aanmelding door Jurgen of de klant.

**Uptime-controle en foutmeldingen**: opties, geen keuze (#217):

- **Uptime**: een externe uptime-dienst die elke paar minuten de aanmeldpagina of een gezondheidscontrole opvraagt en een e-mail stuurt; of enkel Vercel-meldingen.
- **Foutmeldingen**: de logs van Vercel en Supabase (geen extra dienst, geen nieuwe subverwerker), of een foutopvolgingsdienst. Een foutopvolgingsdienst is een nieuwe leverancier (subverwerker, DPA), mogelijk een nieuwe dependency (goedkeuring van Jurgen), en kan persoonsgegevens meekrijgen: zoektermen staan in de URL (#48), dus meldingen moeten schoongemaakt worden.
- **Gezondheidscontrole** (een route die enkel "database bereikbaar" antwoordt, zonder gegevens): een kleine codewijziging, in het bouwplan.

## Geheimen per omgeving

- Elke omgeving heeft **eigen** geheimen: ontwikkeling (lokaal en CI: lokale, wegwerpsleutels), test (Vercel Preview/Production van het testproject en GitHub-environment `test`) en productie (Vercel Production van het klantproject en GitHub-environment `production`).
- **Productiegeheimen zijn nooit bruikbaar in pull-requestruns of door agents.** Concreet: (a) het environment `production` is beperkt tot `main` en tags (bestaand patroon van `test`); (b) pull-requestruns draaien enkel met lokale, wegwerpsleutels; (c) agents beheren, lezen of plakken geen productiegeheimen; Jurgen zet ze zelf (README: "behandel geheimen als een bankcode"); (d) productiegeheimen staan niet in `.env`-bestanden, niet in de repo en niet in chat.
- Een geheim dat toch zichtbaar werd (gelekt, in een log), wordt meteen geroteerd.
- De uitleg bij het aanmaken van de productie-environment komt in de skill `new-project-setup` (bestaande stappen voor `test` als model).

## De sjabloon-repository

**Wat erin zit:** de stack en de projectstructuur (Next.js, Drizzle, Tailwind, shadcn/ui, Vitest, Playwright), de CI-workflows (`.github/`), de controles (`.zap/`, `.gitleaks.toml`, `scripts/ci/`), `.claude/` (agents en skills), `CLAUDE.md`, `docs/tech-stack.md`, **de ADR's 0001 tot en met 0011 als basis**, de sjablonen en checklists (`docs/quality/templates/`, de skill `new-project-setup`) en de generieke onderdelen van de applicatie (aanmelden, gebruikersbeheer, auditlogboek, beveiligingsheaders). Wat klantspecifiek is (`docs/input`, `docs/analysis`, `docs/design`, de domeinlogica, de README-tekst over de klant), zit er niet in. Welk deel van de huidige app generiek is, is een open punt (#220).

**Hoe een klantrepo start:** een nieuwe repository vanuit de template-repository (GitHub-functie "Use this template"; privé), daarna de checklist in `new-project-setup` (GitHub-instellingen, Supabase, Vercel, eerste audit). De klantgegevens komen in de eigen `docs/` en de eigen omgevingsvariabelen; er worden geen geheimen of klantgegevens uit het sjabloon of het referentieproject overgenomen.

**Hoe verbeteringen naar bestaande klantrepo's gaan.** Een repository die uit een template gemaakt is, houdt **geen verbinding** met het sjabloon (geen gedeelde geschiedenis): verbeteringen moeten bewust doorgegeven worden. Opties:

| Optie                                                                            | Hoe                                                                                                                                                                                                                                                                                     | Voordelen                                                                                                  | Nadelen                                                                                                                                                                                              |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Periodieke pull requests met een lijst van sjabloonbestanden** (aanbevolen) | Het sjabloon heeft een manifest van bestanden die door het sjabloon beheerd worden (workflows, agents, skills, ADR's 0001+, configuratie). Een script of agent maakt per klantrepo een pull request met enkel het verschil, bij elke sjabloonrelease en direct bij een beveiligingsfix. | Elke klant krijgt het via de gewone review; klantspecifiek werk blijft onaangeroerd; geen eigen git-trucs. | Het manifest en het script moeten onderhouden worden; een klantaanpassing aan een sjabloonbestand geeft een conflict dat iemand moet beoordelen.                                                     |
| **2. Git-remote naar het sjabloon en samenvoegen**                               | `git merge` van het sjabloon in elke klantrepo.                                                                                                                                                                                                                                         | Geen eigen tooling.                                                                                        | Zonder gedeelde geschiedenis (template, geen fork) wordt dit rommelig (`--allow-unrelated-histories`); veel conflicten in documentatie; niet-programmeur-onvriendelijk.                              |
| **3. Hergebruikte workflows (reusable workflows) vanuit een centrale repo**      | CI-workflows leven op één plaats en worden door de klantrepo's aangeroepen op een vaste versie (SHA of tag).                                                                                                                                                                            | CI-verbeteringen volgen automatisch bij een versieverhoging.                                               | Raakt enkel `.github/`; centrale repo moet voor privé-klantrepo's toegankelijk zijn; een foute wijziging raakt alle klanten tegelijk, tenzij met vaste versies. Wijziging van CI vraagt goedkeuring. |
| **4. Een fork in plaats van een template**                                       | Elke klantrepo is een fork van het sjabloon.                                                                                                                                                                                                                                            | Verbindt de geschiedenis.                                                                                  | Klantrepo's worden publiek zichtbare forks of afhankelijk van plan en eigenaar; klantwerk en sjabloon lopen door elkaar; niet aanbevolen.                                                            |

**Aanbeveling (Jurgen beslist, #220):** optie 1, desnoods later aangevuld met optie 3 voor de CI. Elke sjabloonrelease krijgt een versie (`template-vX.Y.Z`), zodat per klantrepo duidelijk is op welke sjabloonversie ze staat. Beveiligingsfixes gaan meteen naar alle klantrepo's; andere verbeteringen bundelen, met een vaste ritmiek (bv. maandelijks).

## Overwogen alternatieven

- **Eén repo en één Vercel-project voor alle klanten (multi-tenant)**: goedkoper per klant, maar een fout raakt alle klanten, de gegevens zijn minder strikt gescheiden en dit botst met ADR-0002 (een eigen Supabase-project per klant) en met de beslissing van Jurgen (een repository per klant).
- **Productie rechtstreeks bij elke merge** (zoals de testomgeving nu): geen poort, geen back-up, geen versie. Voor echte klanten te riskant.
- **Rollback van de database via "down-migraties"**: moeilijk te testen en gevaarlijk bij echte data; voorwaarts en enkel toevoegend is veiliger.
- **Alles via Supabase Branching en de Supabase-integratie met GitHub**: botst met ADR-0002 (migraties via Drizzle in de repository, nooit via het dashboard) en met één plek voor schema en migraties.
- **Eigen servers of een eigen deploystraat**: zie ADR-0004.

## Gevolgen

- Positief: duidelijke stappen van test naar productie; een back-up vóór elke migratie; een veilige terugweg voor de app; geheimen strikt per omgeving; een herhaalbaar startpunt voor elke klant.
- Negatief en risico's:
  - **Geen technische poort voor de databasestap** zolang er één GitHub-identiteit is (zie "Restrisico"). Het kernprobleem is open tot Jurgen beslist (#214).
  - Vercel en Supabase zijn Amerikaanse bedrijven met data in Frankfurt (ADR-0004); monitoringdiensten zijn extra subverwerkers.
  - Extra kost per klant (circa $10 per project, meer met PITR), door te rekenen.
  - De proef-productie kan aantonen dat een aanname over Vercel (productiebranch, niet automatisch live zetten, stabiele testbranch) niet klopt; dan wordt dit voorstel bijgewerkt.
  - Het sjabloon en de klantrepo's lopen uit elkaar als de synchronisatie niet gedisciplineerd gebeurt.
  - Alle bedragen en planvoorwaarden zijn op 21/12/2026 opgezocht en veranderen; na te kijken bij aankoop.
- Wat agents hierdoor wel en niet mogen doen: **wel** het voorgestelde proces uitwerken in kleine pull requests (zie #222), na goedkeuring van Jurgen voor elke CI- of beveiligingswijziging; **niet** een productiemigratie, een productiedeploy of een tag voor een release starten; **niet** productiegeheimen lezen, plakken of in een PR-run bruikbaar maken; **niet** zelf een van de open opties kiezen; **niet** migraties schrijven die in één stap data verwijderen of hernoemen (expand/contract; goedkeuring van Jurgen blijft nodig).

## Open beslissingen

1. **Goedkeuringspoort** voor productie: A, B, C of D (aanbeveling: D, gefaseerd), en aanvaarding van het restrisico bij stap 1. (#214)
2. **Eigenaar van de accounts** (Supabase, Vercel, domein) per klant: Elmija of de klant. Consistent met het ontwerp van de verwerkersovereenkomst; mee te laten nakijken door de jurist. (#215)
3. **Back-upniveau** per klantgrootte, de drempel voor PITR, en waar de eigen versleutelde kopie bewaard wordt (EU-opslag). (#216)
4. **Monitoring**: een uptime-dienst en foutmeldingen, of voorlopig enkel de logs van Vercel en Supabase. (#217)
5. **Rooktestaccount in productie**: een apart testaccount in de database van de klant, of enkel een lichte controle met een handmatige aanmelding. (#218)
6. **Eigenaar van de klantrepositories** (persoonlijk account met GitHub Pro of een organisatie met Team) en de prijs daarvan. (#219)
7. **Sjabloon**: omvang (welke generieke onderdelen van het referentieproject) en synchronisatiemethode (aanbeveling: periodieke pull requests met een manifest). (#220)
8. **Supabase-testproject**: per klant (aanbevolen) of gedeeld. (#221)

## Gefaseerd bouwplan

Uitgewerkt in #222, in kleine pull requests (één onderwerp per pull request). Niets start vóór Jurgen deze ADR aanvaardt.

**Fase 1, proef-productie voor het testproject** (een wegwerpomgeving met een eigen Supabase- en Vercel-project, zonder echte data):

1. Rooktest-script met tests (aanmelden en takenlijst).
2. `deploy-db.yml` omvormen tot een workflow voor `test` en `production`, in de volgorde migraties, app, rooktest. (CI: goedkeuring.)
3. Release-workflow: versietag, release-note in gewone taal, productiestap met back-up, migraties, rooktest en stoppen bij falen. (CI: goedkeuring.)
4. Back-upworkflow met versleutelde kopie en geteste terugzetting.
5. Migratieregels (enkel toevoegend) in de reviewchecklist en de skill `security-review`.
6. README en skill `new-project-setup` bijwerken.
7. Droogoefening: een release, een terugdraaiing van de app, een terugzetting uit back-up. Korte rapportage.

**Fase 2, sjabloon en eerste klant:**

8. Sjabloonrepository met manifest, uit het referentieproject.
9. Synchronisatiescript of skill (pull request per klantrepo).
10. Monitoring volgens de keuze.
11. Apart Claude-account of beperkte token (optie C), vóór meer dan de eerste klant.
12. Checklist "klantproject opstarten" bijwerken met de eerste echte klant als proef.
