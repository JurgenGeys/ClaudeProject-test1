# Projectregels

Dit project bouwt maatsoftware voor kleine KMO's (0–20 werknemers).
Lees bij elke taak ook de technologiekeuzes:

@docs/tech-stack.md

## Werkwijze

- Werk op een eigen branch, nooit rechtstreeks op `main`. Lever op via een pull request.
- Houd wijzigingen klein en afgebakend: één onderwerp per pull request.
- Schrijf tests bij elke functionele wijziging.
- Een taak is pas klaar als lint, typecheck en tests slagen
  (`pnpm lint`, `pnpm typecheck`, `pnpm test`). Vermeld het resultaat in je eindrapport.
- Twijfel je over een vereiste of ontbreekt er iets (toegang, secret, info)?
  Stop en stel een vraag. Gok niet, en vervang niets door een mock of workaround.

## Triage van een wijziging

Vóór een taak start, bepaalt de agent of het een **grote** of een **kleine** wijziging is, en zet het resultaat
(met de reden in één zin) in het issue. Dit geldt voor de eerste versie én voor elke latere wijziging.

- **Groot** (de volledige weg hieronder: analyse, eventueel huisstijl, ontwerp met prototype, goedkeuring, bouwen):
  een nieuwe functie; een nieuwe rol of nieuwe rechten; een wijziging aan het datamodel; alles wat de klant of
  gebruiker ziet en dat anders gaat werken.
- **Klein** (rechtstreeks naar de developer, met tests): een bugfix zonder gedragswijziging, een technische
  verbetering, het bijwerken van afhankelijkheden, een tekstcorrectie.
- **Twijfel?** Dan beslist Jurgen: het issue krijgt het label `beslissing` en de agent wacht. Een grote wijziging
  als klein behandelen is erger dan omgekeerd.
- Blijkt een kleine wijziging tijdens het bouwen toch het gedrag te veranderen, stop dan, werk de triage in het
  issue bij en volg de grote weg.

## Levende specificatie

`docs/analysis/<onderwerp>.md` en `docs/design/<onderwerp>.md` beschrijven **hoe de app werkt, of na de goedgekeurde
wijziging zal werken (gemarkeerd als Gepland)**. Een grote wijziging krijgt een **eigen epic-bestand**
`docs/analysis/<onderwerp>-<epic>.md` (en `docs/design/<onderwerp>-<epic>.md`), zodat Jurgen en de klant alles van die
wijziging samen kunnen lezen (beslist door Jurgen, 21/12/2026):

- Het epic-bestand begint met een **leeswijzer**: een samenvatting in gewone taal en een tabel met alle stories van de
  epic. Daarna volgen proces, rechten, stories, gegevens, koppelingen, niet in scope, aannames, open vragen en
  aandachtspunten voor die wijziging. Het verwijst naar de basisanalyse en naar het epic-issue (labels `bouwtaak` en `prio:`); het
  basisdocument heeft bovenaan een lijst **Epics** met links.
- Een gewijzigd of nieuw criterium van een **bestaande** story staat in het basisdocument bij zijn story
  (een nieuw criterium met `(Gepland #<epic-issue>)`; een gewijzigd criterium behoudt zijn id zonder markering, zie
  `analyst.md`); het epic-bestand noemt die wijzigingen in een tabel onder de kop "Wijzigingen aan bestaande
  stories". Elk id staat zo op één plaats.
- Het **epic-issue** krijgt een leesbaar overzicht: link naar het epic-bestand, samenvatting en de lijst met stories.

Verder geldt voor alle analysebestanden:

- De **analist** voegt nieuwe stories toe, wijzigt bestaande en laat vervallen stories staan met de status
  "Vervallen" en de datum. Nummers (US-xx en AC-n) worden **nooit hergebruikt**. Bovenaan staat een
  **wijzigingslog** (versie, datum, issue, samenvatting).
- De **designer** werkt ontwerp, mockups en traceerbaarheid bij, met dezelfde versie en datum.
- **Gepland**: wat goedgekeurd is maar nog niet gebouwd, markeert de analist met een issue: per story
  `**Status:** Gepland (issue #nn).` direct onder de kop, of per criterium `- **US-01 AC-6 (Gepland #nn):** ...`.
  Geplande criteria worden door het script getoond maar niet gecontroleerd. De **developer verwijdert de markering in de
  bouw-PR, samen met de tests**; een test die een nog geplande criterium noemt, laat het script falen ("verwijder
  (Gepland)"). Wat niet gemarkeerd is, wordt gecontroleerd: een nieuw Must-criterium zonder test en zonder Gepland
  laat de eerste CI-controle falen. Een issue-verwijzing bij Gepland is verplicht. De **reviewer** controleert beide
  kanten (analyse-PR: nieuwe criteria staan op Gepland met issue; bouw-PR: markering weg, tests aanwezig).
- Elk acceptatiecriterium heeft een **id** (`US-06 AC-2`). Een test die een criterium afdekt, noemt dat id in zijn
  naam (`test("US-06 AC-2: ...")`, of in het `describe`). Het script `scripts/ci/check-ac-coverage.mts` (stap in de
  CI-job "Lint, typecheck, unit tests, audit") faalt als een **Must**-criterium geen test heeft; Should en Could worden
  gerapporteerd. Een bekend gat staat in `scripts/ci/ac-coverage-baseline.json`, met per regel een issue; de lijst
  kan enkel krimpen. Een nieuw gat in de baseline zetten vraagt een issue en de goedkeuring van Jurgen. Het script
  dwingt het formaat zelf af: iets wat op een criterium lijkt maar niet past, laat de controle falen.

**Open analyse-PR's**: een analyse die al in een open pull request staat (bv. een nieuw onderwerp), neemt na de merge van
de PR die het script invoert het formaat over: id's per criterium, de prioriteit tussen haakjes in de kop, en
`**Status:** Gepland (issue #nn).` zolang het niet gebouwd is. Anders laat de eerste CI-controle de PR falen. Die
PR's hoeven niet te wachten: werk ze bij met `git merge origin/main` en pas het formaat toe.

## Rollen en volgorde

Werk wordt door gespecialiseerde agents (`.claude/agents/`) in deze volgorde gedaan:

1. **analyst**: ruwe input (`docs/input/`) → functionele analyse (`docs/analysis/`); bij een wijziging werkt hij de bestaande analyse bij
2. _Jurgen keurt de analyse goed en beantwoordt open vragen (met de klant)_
3. **designer, huisstijl**: een klein designsysteem (kleuren, lettertype, logo, icoon, e-mailsjablonen)
   in `docs/design/huisstijl.md`, op basis van wat de klant aanleverde; de hoofdsessie zet het om in een
   **Claude Design System** (zie Huisstijl en prototype in Claude Design)
4. _Jurgen en de klant keuren de huisstijl goed, aan de hand van dat Design System_
5. **designer, ontwerp**: analyse → ontwerp (`docs/design/`) met eenvoudige HTML-schermschetsen als werkspecificatie;
   de hoofdsessie maakt er een **klikbaar klantprototype in een Claude Design-canvas** van, in die huisstijl
6. _Jurgen keurt het ontwerp goed, nadat de klant het prototype kon bekijken_
7. **developer**: bouwt per bouwtaak uit het ontwerp, met tests; huisstijl enkel via de tokens
8. **tester**: test vanuit de gebruiker en vult tests aan
9. **reviewer**: beoordeelt de pull request; Jurgen merget

Daarnaast is er de **security-auditor**: een onafhankelijke beveiligingsaudit (OWASP ASVS 4.0.3 niveau 2),
verplicht vóór de eerste klantlevering, na grote wijzigingen en periodiek. Hij lost zelf niets op.

Sla geen stap over. Begint een taak zonder goedgekeurde analyse, huisstijl of ontwerp, meld dat eerst.
Uitzondering huisstijl: heeft een bestaand project nog geen goedgekeurde huisstijl (zoals de testapp nu, tot #227),
dan geldt de huidige stijl (het standaard shadcn-thema) en blokkeert dat geen werk.

## Huisstijl en prototype in Claude Design

Beslist door Jurgen (22/12/2026): de klant krijgt realistische, klikbare schermen, zoals vroeger een Figma-prototype.

- **Huisstijl → Claude Design System.** De hoofdsessie zet `docs/design/huisstijl.md` om in een Design System-artefact
  "Huisstijl <klant>" (kleuren, tekststijlen, afstanden, afrondingen, toon, logo). Jurgen en de klant keuren de huisstijl
  daarin goed. Wijzigt de huisstijl, dan worden beide samen bijgewerkt; de tokens in de code (`src/app/globals.css`)
  volgen `docs/design/huisstijl.md`.
- **Elk scherm → Claude Design-canvas, één per epic** (bij de eerste versie: één per hoofdflow). Alle schermen, ook
  de webschermen voor kantoor: gsm-schermen voor de technieker als artboards van 390 × 844, webschermen als
  volledige pagina's van 1440 breed (de pagina groeit in hoogte mee met de inhoud). Schermen zijn met links verbonden tot een flow die je met "Afspelen"
  doorklikt. Het canvas gebruikt het Design System van de klant. Enkel verzonnen gegevens.
- De **designer** levert de specificatie (`docs/design/<onderwerp>-<epic>.md`) en de HTML-schermschetsen in de
  repository; die blijven de werkspecificatie voor developer en tester. Het Design System en het canvas maakt en
  bijwerkt **altijd de hoofdsessie zelf**, nooit een hulpagent: een hulpagent moet Jurgen voor elk artefact om
  toestemming vragen (beslist door Jurgen, 22/12/2026). De hoofdsessie zet de link in het ontwerp en de PR.
- De **reviewer** controleert dat `docs/design/huisstijl.md`, de tokens in `src/app/globals.css` en het Design System
  dezelfde waarden hebben.
- Na elke wijziging aan het ontwerp wordt het canvas mee bijgewerkt, vóór Jurgen het ontwerp goedkeurt.

## Prototype delen met de klant

- Design System en canvas zijn **privé-artefacten**: alleen Jurgen ziet ze, tot hij ze zelf deelt.
- **Jurgen beslist** of hij de link met de klant deelt. Claude deelt zelf niets.
- Feedback van de klant wordt telkens een issue met het label `klantvraag`.
- Het ontwerp is pas **goedgekeurd** als die `klantvraag`-issues beantwoord zijn (en de antwoorden in het ontwerp
  verwerkt zijn).
- **Geen publieke hosting** (geen GitHub Pages of andere openbare site) zonder beslissing van Jurgen. De mockups bevatten
  verzonnen gegevens, maar blijven bij een klantproject toch privé tot Jurgen anders beslist.

## Wat eerst goedkeuring van Jurgen vraagt

- Een nieuwe dependency toevoegen.
- Een keuze maken die in `docs/tech-stack.md` als **Open** staat.
- Afwijken van een beslissing in `docs/adr/`.
- CI-configuratie of beveiligingsinstellingen wijzigen.
- Databasemigraties die data verwijderen of hernoemen.
- Mergen naar `main` (dat doet Jurgen altijd zelf).

## Kwaliteitspoorten

Vóór een pull request klaar is:

- Lint, typecheck en tests slagen, en de zes controles die `main` verplicht stelt, zijn groen op de pull
  request: "Lint, typecheck, unit tests, audit", "End-to-end tests", "Security scan (Semgrep)",
  "Secret scan (gitleaks)", "Database tests" en "OWASP ZAP passive scan" (die slaat zichzelf over bij enkel
  documentatie).
- Elk acceptatiecriterium van een Must-story heeft een test met zijn id in de naam (`scripts/ci/check-ac-coverage.mts`,
  onderdeel van de eerste controle); bij een grote wijziging is de specificatie (analyse, ontwerp en wijzigingslog) bijgewerkt.
- Er is een review door de **reviewer**, met de beveiligingschecklist (skill `security-review`).
- Elk open punt is een issue (zie Backlog); geen merge door een agent.
- Elk werk van een agent aan deze pull request heeft een blok "⏱ Tijdsregistratie", behalve de lopende review (zie
  Tijdsregistratie).

Vóór een eerste klantlevering ook:

- Een **beveiligingsaudit** door de **security-auditor**, met alle Kritieke en Hoge bevindingen opgelost of door Jurgen aanvaard.
- Een **kwaliteitsrapport** met bewijs per punt (skill `quality-report`).
- De instellingen van een nieuw project nagelopen (skill `new-project-setup`).

Sjablonen staan in `docs/quality/templates/`; de details staan in de skills onder `.claude/skills/`.

## Tijdsregistratie

Beslist door Jurgen (25/12/2026, #346). Tijd en verbruik worden per klant volledig bijgehouden, want ze zijn de basis
voor de facturatie. Niets hangt af van het geheugen van één sessie.

- **Bron is GitHub.** Zodra een agent klaar is, zet de hoofdsessie meteen een commentaar met een blok
  "⏱ Tijdsregistratie" op de pull request van dat werk (of op het issue als er geen pull request is). Dat gebeurt
  vóór de hoofdsessie iets anders met het resultaat doet. Ook werk van de hoofdsessie zelf krijgt een blok, met een
  geschatte duur en "Geschat: ja".
- **Eén blok per commentaar**, als gewone tekst (geen codeblok), tussen "🤖 Claude:" en de voetregel. De regel
  "⏱ Tijdsregistratie" mag overal in het commentaar staan; daarna volgt één regel per veld, met deze namen en in deze
  volgorde. Laat leeg wat niet bekend is. Tijden in Europe/Brussels; getallen zonder scheiding van duizendtallen en
  met een punt als decimaalteken (bv. `40.9`, `160540`).

  ```
  ⏱ Tijdsregistratie
  - Klant: <exact zoals in de spreadsheet, bv. "Testklant (airco)", of "Elmija proces" voor intern werk>
  - Aanrekenen: ja | nee
  - Wijziging: <omschrijving met issue- en PR-nummers>
  - Fase: Vooronderzoek | Analyse | Ontwerp | Bouw | Review | Test | Coördinatie
  - Wie: <agenttype, of "Claude hoofdsessie">
  - Datum: <JJJJ-MM-DD>
  - Start: <UU:MM>
  - Einde: <UU:MM>
  - Duur (min): <getal>
  - Geschat: ja | nee
  - Tokens: <getal>
  - Acties: <getal>
  - Vervangt: <link naar een eerder blok dat dit blok corrigeert, anders leeg>
  - Opmerking: <bv. "tokens cumulatief">
  ```

- **Corrigeren**: een blok wordt nooit bewerkt of gewist. Een correctie is een nieuw blok met "Vervangt:" en de link
  naar het oude commentaar.
- Vóór een pull request klaar is, heeft elk werk van een agent eraan een blok. Uitzondering: de lopende review zelf
  (het blok van de reviewer komt na zijn rapport). De **reviewer** meldt een ontbrekend blok als **Blokkerend**.
- Een **dagelijkse geplande taak** (19:54) zet de blokken van die dag in de spreadsheet "Tijd- en verbruiksregistratie
  Elmija" (een blok met "Vervangt:" markeert de oude rij als vervangen), maakt een lege rij voor de minuten van Jurgen
  per klant waaraan die dag gewerkt is, en meldt een gemergede pull request zonder blok als issue met het label
  `opvolgpunt` (een agent vult het blok dan achteraf aan).
- De **minuten van Jurgen** vult Jurgen zelf in; agents schatten ze niet. Dat staat bij "Terugkerend" in de lijst
  "📋 Mijn acties (Jurgen)", niet als dagelijkse actie in "▶ NU DOEN".

## Conventies

- Code, namen, commentaar en commitberichten in het Engels; commits volgens Conventional Commits.
- Teksten die eindgebruikers zien in het Nederlands.
- Nooit secrets in code of in de repository. Gebruik environment variables; `.env`-bestanden worden nooit gecommit.

## Beslissingen

Architectuurbeslissingen staan in `docs/adr/`. Vereist een taak een nieuwe structurele
keuze, stel dan een nieuwe ADR voor (volgens `docs/adr/template.md`) in plaats van zelf te beslissen.

## Backlog

De volledige backlog staat als GitHub Issues in de repository, op het projectbord van Jurgen.
Niets wat nog moet gebeuren, blijft enkel in een chat, een PR-beschrijving of een review staan.

- Labels: `bouwtaak` (bouwtaak uit het ontwerp), `opvolgpunt` (uit een review of tijdens het bouwen,
  niet in deze PR opgelost), `beslissing` (open keuze voor Jurgen), `klantvraag` (navragen bij de klant),
  `later` (bewust niet in deze versie), `actie: Jurgen` (alleen Jurgen kan het; zie Acties voor Jurgen). Bouwtaken krijgen ook `prio: must`, `prio: should` of `prio: could`.
- Een nieuw opvolgpunt, een nieuwe open beslissing of een nieuwe klantvraag wordt meteen een issue.
- Een pull request verwijst naar zijn issue met `Closes #<nummer>` in de beschrijving.
- Beslist Jurgen iets, dan komt de beslissing als commentaar op het issue en wordt het issue gesloten
  (of omgezet in een bouwtaak).

## Acties voor Jurgen

Alles wat enkel Jurgen kan doen (een beslissing, een instelling in een dashboard, een handmatige test,
een vraag aan de klant of een jurist), staat op één plaats, gescheiden van het werk van de agents.

- Zo'n issue krijgt het label `actie: Jurgen`. Werk dat een agent kan doen, krijgt dat label nooit.
- Het vastgepinde issue "📋 Mijn acties (Jurgen)" is **de enige lijst**, strikt op dringendheid (beslist door Jurgen,
  23/12 en 28/12/2026). Bovenaan staat "▶ NU DOEN" met enkel wat nu moet (mergen in volgorde, een handeling direct na een
  merge), elk punt op één korte regel die begint met de handeling in het vet en het issue (bv. "**Merge #278**").
  Daaronder volgen de beslissingen en vragen, één doorlopende nummering, het dringendste eerst (eerst wat lopend
  bouwwerk blokkeert, dan wat vóór de eerste klantlevering nodig is, dan "wanneer het past").
- **Elk punt is zelfstandig leesbaar**, zodat Jurgen geen issue hoeft te openen: een korte vraag in gewone taal met het
  issue erbij, één tot drie zinnen uitleg (waarom, wat het blokkeert, "Nodig vóór"), de opties als **a.**, **b.**, …
  en **Advies:** met één zin waarom. Een handeling krijgt de stappen en "**Klaar als:**". Een vraag aan de klant krijgt
  de vraag zoals Jurgen ze stelt en wat er nu geldt. Geen interne codes zonder uitleg, geen verwijzing naar vragen die
  enkel in een issue staan.
- Jurgen antwoordt in de chat met nummer en keuze (bv. "3: a", of "5.2: a" voor een deelvraag). De nummers zijn altijd die
  van de lijst; Claude herhaalt bij het noteren het issue ter controle ("3 (#241): a genoteerd"). Wat beantwoord of gedaan
  is, verdwijnt **in dezelfde stap** uit de lijst (de nummering schuift dan op); de beslissing komt als commentaar op het
  issue en het issue wordt bijgewerkt of gesloten. Een beslissingsissue met veel historie krijgt een opruimcommentaar dat
  de lijst de plaats is waar het nog open is.
- Codes als V70, A85 of K-O1 mogen enkel als verwijzing tussen haakjes; de vraag zelf is zonder die code begrijpelijk.
  Heeft Claude geen onderbouwd advies, dan staat er "Advies: geen; jouw keuze". Onderaan staat een blok **Terugkerend**
  (dagelijkse, wekelijkse en maandelijkse handelingen), buiten de nummering.
- Ook in de chat staat wat Jurgen moet doen apart en in volgorde, en nooit verstopt in een lopende tekst; verwijst een
  punt naar de lijst, dan met het nummer uit de lijst.
- In de chat eindigt een bericht met een blok **Jouw acties** (met de link) als die lijst veranderde. Moet Jurgen nu iets
  doen, dan staat dat altijd apart en genummerd in het bericht, ook als de lijst niet veranderde.
- Alles wat Claude of een agent op GitHub schrijft, gebeurt via het account van Jurgen. Daarom begint elk
  commentaar en elke issuebeschrijving van een agent met `🤖 Claude:` en eindigt met de vaste voetregel
  "🤖 Generated with Claude Code". Een beslissing van Jurgen wordt genoteerd als
  "**Beslissing Jurgen (datum), genoteerd door Claude:** …".
