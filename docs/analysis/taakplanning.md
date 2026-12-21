# Functionele analyse: Taakplanning

|               |                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp** | taakplanning                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **Status**    | Versie 3.4: wijziging "offline raadplegen en handelen" ter goedkeuring door Jurgen; geen blokkerende vragen meer. Versie 2 (de basis van het huidige ontwerp en de gebouwde toepassing) blijft geldig.                                                                                                                                                                                                                                   |
| **Bronnen**   | Eerste gesprek, 23/11/2026 (`docs/input/taakplanning/2026-11-23-eerste-gesprek.txt`); tweede gesprek, 23/11/2026 (antwoorden van de klant, doorgegeven door Jurgen); wijziging offline, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-offline.txt`); antwoorden van Jurgen op de offline-vragen, 21/12/2026 16:25, 16:29 en 19:39 (`docs/input/taakplanning/2026-12-21-antwoorden-offline.txt`, verder "antwoorden offline") |
| **Datum**     | 21/12/2026 (versie 3.4; versie 2: 23/11/2026)                                                                                                                                                                                                                                                                                                                                                                                            |

## Wijzigingslog

Dit document is een levende specificatie: elke wijziging krijgt hier een regel, en wat verandert,
is in de hoofdstukken gemarkeerd met _nieuw in versie 3_, _gewijzigd in versie 3_ of _vervallen in versie 3_
(en voor de bijwerkingen van dezelfde dag met _nieuw in versie 3.1_, _3.2_, _3.3_ of _3.4_, en zo verder voor _gewijzigd_ en _vervallen_).

| Versie | Datum      | Wat veranderde                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Bron                                                                                                                            |
| ------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1      | 23/11/2026 | Eerste analyse: US-01 tot US-10, A1 tot A11, V1 tot V19                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Eerste gesprek, 23/11/2026                                                                                                      |
| 2      | 23/11/2026 | Oppikken, uren, facturatie: US-11 tot US-14, A12 tot A22, V20 tot V24                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Tweede gesprek, 23/11/2026                                                                                                      |
| 2.1    | 21/12/2026 | Elk acceptatiecriterium van US-01 tot US-14 kreeg een id (US-xx AC-n) zodat tests ernaar kunnen verwijzen (issue #230). De inhoud van de criteria is niet gewijzigd. Geen story is vervallen of nieuw.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 3      | 21/12/2026 | **Offline raadplegen door de technieker.** Nieuw: US-40 tot US-48, A40 tot A47, V40 tot V55, hoofdstuk 13 (kwaliteits- en beveiligingseisen) en hoofdstuk 14 (aandachtspunten voor ontwerp). Gewijzigd: samenvatting, begrippen, knelpunten, to-be, rollen, US-03, US-05, US-08, US-11, gegevens, niet in scope. Geen stories vervallen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Jurgen, chat van 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-offline.txt`)                                        |
| 3.1    | 21/12/2026 | **Antwoorden van Jurgen op V41, V42, V43, V44, V45, V46 en V49** (en deels V40). **Offline oppikken en afmelden valt nu in scope**: US-44, US-45, US-46 en US-47 worden **Must** (waren Should/Could en voorwaardelijk); nieuw **US-49** (zien wat nog niet doorgestuurd is, Must); US-48 wordt **Should** (iPhone). Gewijzigd: US-05, US-08 (AC-4, toelichting), US-11, US-40 (AC-1, AC-4; AC-3 vervallen), US-41 (AC-2), US-42 (nieuw AC-5), US-43 (AC-1, AC-2; nieuw AC-7, AC-8), US-44 (AC-1, AC-5; nieuw AC-8), US-45 (AC-1), US-46 (AC-1 verfijnd; nieuw AC-5, AC-6, AC-7), US-47 (nieuw AC-4), US-48 (AC-2; nieuw AC-3), verwijzingen naar US-49 in US-44 AC-1 en US-45 AC-1, A40, A41, A43, A44, A46, A47; vervallen: A45. Nieuw: A48 tot A54, KO-12, KO-13, V56 tot V59. Gewijzigd: KO-1, KO-2, KO-3, KO-4, KO-7, KO-9. Bijgewerkt: samenvatting, begrippen, context, knelpunten, to-be, rollen, gegevens, koppelingen, niet in scope, hoofdstuk 12, 13 en 14.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Antwoorden offline, 21/12/2026 16:25, en bevestiging V45 om 16:29 (`docs/input/taakplanning/2026-12-21-antwoorden-offline.txt`) |
| 3.2    | 21/12/2026 | **Na review van PR #239.** (1) Bronnen: Jurgens antwoorden letterlijk geciteerd uit het inputbestand; parafrases niet meer tussen aanhalingstekens; zinnen die Jurgen niet schreef, niet meer aan hem toegeschreven (US-46, US-49 nu "afgeleid", grond KO-7). (2) "Verwijderd" geschrapt: de toepassing kan een taak enkel annuleren (ontwerp, `cancelTask`, BT-12); V59 en A54 intern beantwoord. (3) Harde bovengrens voor nog niet doorgestuurde handelingen: hoogstens 7 dagen op het toestel, maximumleeftijd en replaybescherming op de server (A49 herschreven; US-43 AC-2, US-44 AC-8 gewijzigd; nieuw US-46 AC-8, AC-9; V51 beantwoord met aanname). (4) Uitgeschakeld account: één regel voorgesteld en V50 blokkerend gemaakt (US-08 AC-4, US-43 AC-3, US-46 AC-3 en A49 afgestemd). (5) Tijdstip van de gsm niet vertrouwd (A50, nieuw US-46 AC-10, KO-3 restrisico). (6) KO-5 en KO-12: technieker = gebruiker van de sessie, idempotentiesleutel per handeling. (7) KO-4, US-43 AC-6 en hoofdstuk 8 per account geformuleerd (V57). (8) Toetsbaar: US-42 AC-2 met grens "niet van vandaag" (AC-5 daarin opgenomen en vervallen), US-44 AC-8 met drempel 24 uur (A55, nieuw). (9) V52 en V53 gemotiveerd als niet blokkerend; V58 gesplitst in V58a (blokkerend) en V58b. (10) Klein: volgorde US-44 AC-8, status Geannuleerd en relatie geweigerde afmeldingen in hoofdstuk 8, A46 en V48 aangevuld (klant gewijzigd, teruggezet, oppikken), hoofdstuk 14 punt 1 voorwaardelijk. (11) Verder gewijzigd: US-44 AC-5 (uitleg bij "Toch uitloggen") en AC-7 (verwijzing naar US-46 AC-10), US-47 AC-2 (exportdatum volgens A50) en AC-4 (welke geweigerde afmeldingen), US-49 AC-6 (hoogstens 7 dagen) en nieuw US-49 AC-7. | Review van PR #239 (via coördinator, 21/12/2026); ontwerp `docs/design/taakplanning.md`; antwoorden offline                     |
| 3.3    | 21/12/2026 | **Na herreview van v3.2 (4cdb940).** (1) Terugzetten = van Opgepikt naar Toegewezen (ontwerp `resetTask`, A21): opgenomen in A46 (1) en (2), V48, KO-5 (nieuw punt e) en US-46 AC-2 en AC-6; voor dit geval zeggen ze nu hetzelfde: afmelding niet automatisch aanvaard, kantoor beslist. (2) Marge van 5 minuten voor de klok van de gsm: nieuwe aanname A56, verwerkt in A50, KO-5 en US-46 AC-10; nieuw US-46 AC-11 (afmelding na een oppikking die om het tijdstip geweigerd werd). (3) Klein: BT-12 wordt BT-14b in A54, V59 en US-46; US-49 AC-7 verwijst naar A55; bron van A55 is "afgeleid"; V57 en V58a zonder verwijzingen naar A48 en A52, met een uitleg in gewone taal; US-49 AC-6 en AC-7, US-47 AC-2 en AC-4 en US-44 AC-5 en AC-7 aangevuld in het log van 3.2.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Herreview van PR #239 (via coördinator, 21/12/2026); ontwerp `docs/design/taakplanning.md`                                      |
| 3.4    | 21/12/2026 | **Antwoorden van Jurgen op V48, V50, V57 en V58a: geen blokkerende vragen meer.** (1) V48 "Akkoord": A46 wordt een **beslissing**; US-46 (bron, AC-1, AC-2), US-47 AC-4, rollen (vervanging) en hoofdstuk 12 bijgewerkt. (2) V50 "Akkoord": de regel voor een uitgeschakeld account is **beslist**; US-08 AC-4, US-43 AC-3, US-46 AC-3, A43 en niet in scope bijgewerkt. (3) V57: **geen automatisch afmelden** na een tijd zonder gebruik; harde regel: aanmelden met een ander account kan enkel na uitloggen, en uitloggen wist alle lokale gegevens (Must-criterium in US-43 AC-7, herschreven); vergeten uit te loggen is een **aanvaard restrisico** (A51 herschreven, KO-4, US-43 AC-6, rollen, hoofdstuk 8, hoofdstuk 14 punt 12). (4) V58a: **geen app in de App Store of Play Store**; de webtoepassing op het beginscherm, op een iPhone **verplicht** om offline te werken. US-48 wordt **Must** (was Should; bron, AC-3 gewijzigd, nieuw AC-4); A47 bevestigd, A52 herschreven; KO-9, begrippen, niet in scope en hoofdstuk 14 (punt 1 en 13) bijgewerkt. Geen nieuwe nummers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Antwoorden offline, aanvulling 21/12/2026 19:39 (`docs/input/taakplanning/2026-12-21-antwoorden-offline.txt`)                   |
| 3.5    | 21/12/2026 | **Omgezet naar het formaat van de AC-controle (`scripts/ci/ac-coverage.mts`, issue #250).** Alleen de vorm veranderde, de inhoud niet. Criteria hebben het id in de vorm `**US-xx AC-n:**`; de ids van US-01 tot US-14 zijn die van versie 2.1. US-40 tot US-49 staan op Gepland (issue #250), US-08 AC-4 ook (`Gepland #250`). Vervallen: US-40 AC-3 en US-42 AC-5, met datum 21/12/2026 (ze vervielen inhoudelijk in versie 3.1 en 3.2). Geen enkel bestaand criterium kreeg een andere tekst.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Nummering in versie 3.** Een parallelle wijziging ("kalenderplanning", op een andere branch) voegt mogelijk ook
nieuwe stories, aannames en vragen toe. Om botsingen te vermijden beginnen de nieuwe nummers van deze wijziging
bij **US-40**, **A40** en **V40**. De nummers US-15 tot US-39, A23 tot A39 en V25 tot V39 zijn hier bewust niet gebruikt.
Wordt de kalenderplanning eerst samengevoegd, dan kan dit versienummer bij het samenvoegen 4 worden; de nummers van de stories blijven dan gelijk.
_Versie 3.1 tot 3.3_ gebruiken bovendien **US-49**, **A48 tot A56**, **KO-12 en KO-13** en **V56 tot V59** (V58 gesplitst in V58a en V58b). Bij het samenvoegen met andere branches
moeten ook deze nummers op botsingen gecontroleerd worden.

> **Lees dit eerst.** De input voor deze analyse komt uit twee korte gesprekken en één korte wijzigingsvraag van Jurgen.
> Alles wat niet letterlijk door de klant of door Jurgen gezegd is, staat in dit document als **aanname**
> (hoofdstuk 11) of als **open vraag** (hoofdstuk 12), nooit als feit.
> Voor versie 2 zijn er **geen blokkerende vragen** meer: die zijn vervangen door een bescheiden aanname
> (A12 tot A22), en het ontwerp en de bouw zijn daarop gebaseerd.
> **Ook voor de wijziging van versie 3 (offline) zijn er geen blokkerende vragen meer** (_gewijzigd in versie 3.4_).
> Jurgen beantwoordde ze op 21/12/2026 ("antwoorden offline"); de laatste vier (V48, V50, V57 en V58a) om 19:39.
> Wat nog open is in hoofdstuk 12, heeft een aanname waarmee de designer verder kan.

---

## 1. Samenvatting

Het bedrijf doet nazicht en onderhoud van aircos en gaf opdrachten via papieren bonnen door aan de techniekers, wat te traag werkte (tweede gesprek, 23/11/2026). De toepassing laat de backoffice taken inplannen en toewijzen aan één technieker, die de taak oppikt en afmeldt met gewerkte uren en notities; de backoffice gebruikt die uren om te factureren (eerste en tweede gesprek). De eerste versie vervangt de papieren bon en geeft een export van de gewerkte uren, zonder koppeling met andere software. _Nieuw in versie 3:_ de technieker moet zijn taken ook zonder internetverbinding kunnen raadplegen, met gegevens die op de gsm bewaard en bijgewerkt worden zodra er weer verbinding is (wijziging van Jurgen, 21/12/2026). _Gewijzigd in versie 3.1:_ zonder verbinding kan de technieker ook een taak **oppikken en afmelden**, wat de gsm later doorstuurt (de server beslist bij conflicten), en omdat offline werken tijdelijk is (bv. in een betonnen gebouw) bewaart de gsm enkel de taken van vandaag met de gegevens die nodig zijn om het werk uit te voeren (antwoorden offline, 21/12/2026, bij V41, V42 en V43).

---

## 2. Context

### Het bedrijf

- Een kleine KMO die **nazicht en onderhoud van aircos** doet bij klanten (tweede gesprek, 23/11/2026).
- Er is minstens één backoffice-medewerker, en er zijn techniekers die taken uitvoeren (eerste gesprek, 23/11/2026).
- Alle techniekers werken apart, er zijn geen teams (tweede gesprek, 23/11/2026).
- Het aantal techniekers en gebruikers is niet gekend. Zie aanname A12 en open vraag V1.

### Betrokken mensen en rollen

| Rol                             | Wat we weten                                                                                                                                               | Bron                                          |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| **Zaakvoerder / opdrachtgever** | Spreekt over "mijn backoffice medewerker"; is dus vermoedelijk de zaakvoerder. In het voorstel werkt die mee met dezelfde rechten als de backoffice (A15). | Eerste gesprek, 23/11/2026 (rol afgeleid, A1) |
| **Backoffice-medewerker**       | Plant taken in, wijst ze toe aan een technieker, bekijkt de afmeldingen en gebruikt de uren voor de facturatie.                                            | Eerste en tweede gesprek, 23/11/2026          |
| **Technieker**                  | Krijgt taken toegewezen, pikt een taak op (vertrekt ernaartoe), voert ze uit, meldt af met gewerkte uren en notities. Werkt alleen.                        | Eerste en tweede gesprek, 23/11/2026          |

### Begrippen van de klant

- **Nazicht**: een controle van een airco-installatie bij de klant (tweede gesprek). Of er een wettelijk verplicht nazicht bij is (met attest of logboek), is niet gekend (V19).
- **Onderhoud**: periodiek onderhoud van een airco (tweede gesprek).
- **Papieren bon**: het papieren formulier waarmee vandaag een opdracht wordt doorgegeven en/of teruggemeld (tweede gesprek). We hebben nog geen voorbeeld gezien (V3).
- **Taak**: een opdracht die bij een klant uitgevoerd moet worden, met instructies, locatie en klantinformatie (eerste gesprek). Een taak is klein genoeg om in één keer af te werken (tweede gesprek).
- **Inplannen**: een taak aanmaken en in de tijd zetten. De klant plant "in uren" (tweede gesprek). Wij lezen dat als een datum met een startuur (A22).
- **Oppikken**: de technieker geeft aan dat hij aan de taak begint: hij rijdt eerst naar de klant en voert dan het werk uit (tweede gesprek, 23/11/2026).
- **Afmelden** (onze term): de technieker geeft aan dat de taak gedaan is, met gewerkte uren en notities (eerste gesprek).
- **Offline** (_nieuw in versie 3_, woord van Jurgen, 21/12/2026): de gsm heeft geen bruikbare internetverbinding. _Gewijzigd in versie 3.1:_ Jurgen: "we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)" (antwoorden offline, bij V42) en "in principe is offline slechts kortstondig nodig" (bij V44). Hoe vaak het voorkomt, is niet gekend (V17, V40).
- **Raadplegen** (Jurgen, 21/12/2026): bekijken, zonder iets te wijzigen.
- **Synchroniseren** (Jurgen schrijft "syncroniseren", 21/12/2026): zodra er weer verbinding is, de gegevens op de gsm gelijk brengen met die van de toepassing. Voor het raadplegen betekent dat: de nieuwste stand van de eigen taken ophalen. _Gewijzigd in versie 3.1:_ het betekent ook dat offline gedane handelingen (oppikken, afmelden) **later doorgestuurd** worden (op de vraag "Alleen raadplegen, of ook oppikken en afmelden zonder verbinding (later doorsturen)?" antwoordde Jurgen "Ook oppikken en afmelden"; antwoorden offline, bij V41).
- **Nog niet doorgestuurd** / **wachtrij** (_nieuw in versie 3.1_, onze term): een oppik- of afmeldhandeling die de technieker offline deed en die de gsm nog naar de toepassing moet sturen.
- **App-versie** (Jurgen, 21/12/2026): Jurgen schrijft "de app-versie moet dus de data lokaal kunnen bewaren". Vandaag is de toepassing een website die de technieker opent in de browser van zijn gsm; er is geen aparte app uit de App Store of Play Store. Op V49 antwoordde Jurgen "De app zou beide moeten kunnen ondersteunen" (antwoorden offline). ~~Of hij daarmee een app uit een store of de toepassing in de browser bedoelt, is nog open (V58a).~~ _Gewijzigd in versie 3.4:_ op V58a antwoordde Jurgen "Geen echte app in de stores. Verplicht op beginscherm is ok." (antwoorden offline, 19:39). "De app" is dus de **webtoepassing, als icoon op het beginscherm** van de gsm gezet; op een iPhone is dat verplicht om offline te werken (US-48).

### Huidige tools

- **Papieren bonnen** (tweede gesprek, 23/11/2026).
- Er zijn geen andere tools genoemd. Het boekhoud- of facturatieprogramma is niet gekend (V12).
- _Nieuw in versie 3:_ de **eigen toepassing** (versie 2, gebouwd): de technieker gebruikt ze in de browser van zijn gsm en ze werkt vandaag **enkel met internet** (ontwerp `docs/design/taakplanning.md`, bij V17).
- _Gewijzigd in versie 3.1:_ de toepassing moet **zowel iPhone als Android** ondersteunen ("De app zou beide moeten kunnen ondersteunen", antwoorden offline, bij V49). Het kan gaan om een **eigen werkgsm, een privégsm of een gedeeld toestel** ("Al deze opties zijn mogelijk", bij V46). Welke browsers ze gebruiken, is niet gekend (V58b). _Versie 3.4:_ er komt geen app in de App Store of Play Store ("Geen echte app in de stores.", bij V58a).

---

## 3. Huidig proces (as-is)

Volgens de klant werkt het vandaag met papieren bonnen (tweede gesprek, 23/11/2026).
De details van de stappen (wie de bon invult, hoe hij bij de technieker komt en terug naar
kantoor gaat) zijn nog niet beschreven. Onderstaande stappen moeten nog bevestigd worden (V3).

| #   | Stap                                                                             | Wie                   | Bron                                                   |
| --- | -------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------ |
| 1   | Er komt een vraag voor nazicht of onderhoud binnen                               | Onbekend              | Afgeleid (A2)                                          |
| 2   | Taak voorbereiden op een papieren bon: wat, waar, welke klant, wanneer (in uren) | Backoffice-medewerker | Eerste en tweede gesprek                               |
| 3   | Bon doorgeven aan een technieker                                                 | Backoffice-medewerker | Eerste gesprek; manier van doorgeven onbekend          |
| 4   | Naar de klant rijden en het werk uitvoeren                                       | Technieker            | Tweede gesprek                                         |
| 5   | Gewerkte uren en opmerkingen noteren                                             | Technieker            | Eerste en tweede gesprek; vermoedelijk op de bon (A13) |
| 6   | Bon terug naar kantoor                                                           | Technieker            | Afgeleid (A13)                                         |
| 7   | Uren van de bon gebruiken om te factureren                                       | Backoffice-medewerker | Tweede gesprek                                         |

```mermaid
flowchart LR
    A[Vraag voor nazicht<br/>of onderhoud komt binnen] --> B[Backoffice vult<br/>papieren bon in]
    B --> C[Bon naar technieker<br/>manier onbekend]
    C --> D[Technieker rijdt naar klant<br/>en voert werk uit]
    D --> E[Technieker noteert uren<br/>en opmerkingen]
    E --> F[Bon terug naar kantoor<br/>wanneer onbekend]
    F --> G[Backoffice factureert<br/>op basis van de uren]
```

---

## 4. Knelpunten

Genoemd door de klant:

- **De papieren bonnen werken te traag** (tweede gesprek, 23/11/2026).

Mogelijke knelpunten die hieruit volgen, nog te bevestigen bij de klant (V4):

- De backoffice weet pas dat een taak gedaan is als de bon terug op kantoor is. Daardoor kan ook de facturatie pas laat gebeuren.
- De backoffice weet niet wie onderweg is of aan een taak bezig is.
- De uren van de bon moeten overgetypt worden om te factureren. Daarbij kunnen fouten gebeuren, of een bon kan zoekraken (dan wordt het werk niet gefactureerd).
- Een handgeschreven bon kan slecht leesbaar of onvolledig zijn.

_Nieuw in versie 3_ (wijziging van Jurgen, 21/12/2026):

- In de huidige toepassing kan de technieker **zonder internetverbinding zijn taken niet openen**: de toepassing werkt enkel met internet (ontwerp, bij V17). Hij ziet dan geen adres, telefoonnummer of instructies. Jurgen wil dat hij zijn taken ook offline kan raadplegen.
- ~~Waarom en waar de techniekers zonder verbinding zitten, staat niet in de input.~~ _Gewijzigd in versie 3.1:_ volgens Jurgen is de technieker **slechts tijdelijk** zonder verbinding, bijvoorbeeld in een betonnen gebouw (antwoorden offline, bij V42). Afgeleid: wie daar het werk uitvoert, kan in de huidige toepassing pas oppikken of afmelden als hij weer bereik heeft, en moet het tot dan onthouden.

---

## 5. Gewenst proces (to-be)

Voorstel voor de **eerste versie**, gebaseerd op het eerste en tweede gesprek:

| #   | Stap                                                                                                                           | Wie                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| 1   | Backoffice maakt een taak aan: klant, locatie, instructies, datum en startuur                                                  | Backoffice-medewerker |
| 2   | Backoffice wijst de taak toe aan één technieker                                                                                | Backoffice-medewerker |
| 3   | Technieker ziet zijn taken op zijn gsm (A4)                                                                                    | Technieker            |
| 4   | Technieker **pikt de taak op** wanneer hij vertrekt; de backoffice ziet dat hij onderweg of bezig is                           | Technieker            |
| 5   | Technieker rijdt naar de klant en voert het werk uit                                                                           | Technieker            |
| 6   | Technieker meldt af: gewerkte uren (zonder verplaatsing, A16) en notities                                                      | Technieker            |
| 7   | Backoffice kijkt de afgewerkte taken na en corrigeert zo nodig de uren                                                         | Backoffice-medewerker |
| 8   | Backoffice exporteert de afgewerkte taken per periode, factureert in het eigen programma en markeert de taken als gefactureerd | Backoffice-medewerker |

```mermaid
sequenceDiagram
    actor B as Backoffice-medewerker
    participant T as Toepassing
    actor Te as Technieker

    B->>T: Taak aanmaken (klant, locatie, instructies, datum en startuur)
    B->>T: Taak toewijzen aan technieker
    T-->>Te: Taak verschijnt in "Mijn taken"
    Te->>T: Taak oppikken (vertrekt naar klant)
    T-->>B: Taak staat op "Opgepikt", met tijdstip
    Note over Te: Rijdt naar de klant en voert het werk uit
    Te->>T: Afmelden: gewerkte uren en notities
    T-->>B: Taak staat op "Afgewerkt"
    B->>T: Uren nakijken, zo nodig corrigeren
    B->>T: Afgewerkte taken exporteren (periode)
    Note over B: Factureert in het eigen programma
    B->>T: Taken markeren als "Gefactureerd"
```

### Statussen van een taak

Het oppikken is een aparte stap (tweede gesprek). Daarom komt er een status **Opgepikt** tussen
Toegewezen en Afgewerkt. Omdat de uren gefactureerd worden, stellen we ook een status
**Gefactureerd** voor (A20). Daarna kunnen de uren niet meer gewijzigd worden.

| Status           | Betekenis                                        | Wie zet deze status       |
| ---------------- | ------------------------------------------------ | ------------------------- |
| **Open**         | Aangemaakt, nog geen technieker                  | Backoffice (bij aanmaken) |
| **Toegewezen**   | Toegewezen aan één technieker, nog niet gestart  | Backoffice                |
| **Opgepikt**     | De technieker is vertrokken of bezig             | Technieker                |
| **Afgewerkt**    | Afgemeld met gewerkte uren; nog te factureren    | Technieker                |
| **Gefactureerd** | De uren zijn gefactureerd; de taak is afgesloten | Backoffice                |

```mermaid
flowchart LR
    O[Open] -->|backoffice wijst toe| T[Toegewezen]
    T -->|technieker pikt op| P[Opgepikt]
    P -->|technieker meldt af| A[Afgewerkt]
    A -->|backoffice markeert| G[Gefactureerd]
    T -->|backoffice wijst andere technieker toe| T
    P -->|backoffice zet terug, bv. klant niet thuis| T
```

Er is geen status "Niet afgewerkt": volgens de klant raakt een taak in één keer af (tweede gesprek).
Lukt het toch eens niet, dan zet de backoffice de taak terug op Toegewezen (A21).

_Opmerking bij versie 3:_ het ontwerp voegde met Jurgens goedkeuring een zesde status **Geannuleerd** toe (ontwerp, voorstel P2).
Die status komt hieronder terug, omdat een annulering terwijl de technieker offline is een van de gevallen is waar de gsm verouderde gegevens toont.

### Offline raadplegen en handelen (_nieuw in versie 3, gewijzigd in versie 3.1_)

Bronnen: wijziging van Jurgen, 21/12/2026: "ik wil dat de technieker ook offline zijn taken kan raadplegen. De app-versie moet dus de data lokaal kunnen bewaren en syncroniseren wanneer er connectie is." Antwoorden van Jurgen, 21/12/2026 16:25 (antwoorden offline): "Ook oppikken en afmelden" (V41, op de vraag of dat zonder verbinding moet kunnen, met later doorsturen); "Enkel vandaag; we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)" (V42).

We onderscheiden twee dingen, die nu **allebei in scope** zijn:

- **(a) Offline raadplegen**: de technieker bekijkt zonder verbinding zijn taken van vandaag en hun details (US-40 tot US-43, Must).
- **(b) Offline handelen** (_gewijzigd in versie 3.1_): de technieker pikt zonder verbinding een taak op of meldt ze af met uren en notities; de gsm bewaart dat als "nog niet doorgestuurd" en stuurt het door zodra er verbinding is (US-44 tot US-47 en US-49, Must). ~~Voorstel voor de eerste stap: enkel (a) (A45).~~ _Vervallen in versie 3.1_ door het antwoord op V41.

| #   | Stap                                                                                                                                                                                                                                               | Wie                    | Bron                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------- |
| 1   | De technieker opent Mijn taken met verbinding; de gsm bewaart zijn taken van vandaag (en zijn opgepikte taken) met de gegevens die nodig zijn voor het werk                                                                                        | Technieker, toepassing | V42, V43 (antwoorden offline); A40, A41                 |
| 2   | Kantoor wijzigt, herplant, geeft een taak aan een collega, zet ze terug of annuleert ze; de gsm weet dat nog niet zolang hij offline is                                                                                                            | Backoffice             | Afgeleid (A42); annuleren: ontwerp (A54)                |
| 3   | Zonder verbinding opent de technieker Mijn taken en de details; hij ziet dat hij offline is en van wanneer de gegevens zijn                                                                                                                        | Technieker             | Wijziging 21/12; A42                                    |
| 4   | Zonder verbinding pikt hij een taak op of meldt ze af; de gsm bewaart dat en toont het als "nog niet doorgestuurd"                                                                                                                                 | Technieker             | V41 (antwoorden offline)                                |
| 5   | Zodra er verbinding is (en de toepassing open is, A52), stuurt de gsm de handelingen in volgorde door; **de server beslist** of ze nog passen (ook: niet ouder dan 7 dagen, niet van vóór een nieuwe aanmelding, niet al verwerkt, account actief) | Toepassing (server)    | V41 (antwoorden offline); regels: V48, A46, A49, KO-5   |
| 6   | Past een handeling niet meer (taak intussen aan een collega gegeven, teruggezet of geannuleerd), dan ziet de technieker dat, en ziet kantoor de ingevulde uren en notities                                                                         | Toepassing, backoffice | Afgeleid (KO-7); A46                                    |
| 7   | Daarna haalt de gsm de nieuwste stand op; taken die niet meer van hem zijn, verdwijnen van de gsm                                                                                                                                                  | Toepassing             | Wijziging 21/12 ("syncroniseren")                       |
| 8   | Bij uitloggen, een verlopen sessie of een uitgeschakeld account worden de bewaarde gegevens gewist; nog niet doorgestuurde handelingen nooit zonder dat de technieker ze gezien heeft, en hoogstens 7 dagen bewaard                                | Toepassing             | V44, V45 (antwoorden offline); A43, A48, A49; V50; GDPR |

```mermaid
sequenceDiagram
    actor Te as Technieker
    participant G as Gsm (bewaarde kopie)
    participant S as Toepassing (server)
    actor B as Backoffice

    Te->>S: Mijn taken openen (met verbinding)
    S-->>G: Taken van vandaag en nodige gegevens bewaren, met tijdstip
    Note over Te,G: Geen verbinding (bv. betonnen gebouw)
    B->>S: Taak herplannen, aan collega geven, terugzetten of annuleren
    Te->>G: Mijn taken en taakdetail openen
    G-->>Te: Laatst bewaarde stand + "Offline, bijgewerkt om 07:45"
    Te->>G: Oppikken, later afmelden met uren en notities
    G-->>Te: "Nog niet doorgestuurd (2)"
    Note over G,S: Verbinding terug, toepassing open
    G->>S: Handelingen in volgorde doorsturen
    S->>S: Controle: technieker = sessie, eigen taak, status, versie,<br/>account actief, leeftijd, niet al verwerkt, tijdstip plausibel
    alt Handeling past
        S-->>G: Aanvaard
        G-->>Te: "Doorgestuurd"
    else Handeling past niet (aan collega, teruggezet, geannuleerd)
        S-->>G: Geweigerd, met reden
        G-->>Te: "Niet aanvaard: bel kantoor" (uren blijven zichtbaar)
        S-->>B: Geweigerde afmelding met uren en notities zichtbaar
    end
    G->>S: Nieuwste stand vragen
    S-->>G: Bijgewerkte eigen taken van vandaag
```

**De server beslist** of een doorgestuurde handeling nog past; de gsm beslist nooit zelf (KO-5).

```mermaid
flowchart LR
    A[Technieker pikt op of meldt af<br/>zonder verbinding] --> B[Gsm bewaart:<br/>nog niet doorgestuurd]
    B -->|verbinding terug| C{Server controleert:<br/>eigen taak, status, versie,<br/>account actief, sessie geldig,<br/>leeftijd, replay, tijdstip}
    C -->|past, of enkel datum/adres/<br/>instructies/klant gewijzigd A46| D[Aanvaard, met tijdstip op gsm<br/>en tijdstip van ontvangst]
    C -->|aan collega gegeven, teruggezet<br/>of geannuleerd| E[Geweigerd volgens regel V48;<br/>uren en notities gaan niet stil verloren]
    C -->|account uitgeschakeld, te oud,<br/>vorige aanmelding, al verwerkt| H[Niet aanvaard, niets bewaard;<br/>gsm toont wat niet doorging V50, A49]
    D --> F[Kantoor ziet de taak als<br/>Opgepikt of Afgewerkt]
    E --> G[Technieker en kantoor zien<br/>wat er gebeurde; kantoor beslist]
```

---

## 6. Rollen en rechten

Voorstel voor de eerste versie (A5, A15). Nog te bevestigen door de klant (V6, V7).

| Actie                                                                                         | Backoffice-medewerker (en zaakvoerder)     | Technieker                                                                                                                                 |
| --------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Taak aanmaken, wijzigen, toewijzen, opnieuw toewijzen                                         | Ja, zolang de taak niet afgewerkt is       | Nee                                                                                                                                        |
| Opgepikte taak terugzetten naar Toegewezen                                                    | Ja                                         | Nee                                                                                                                                        |
| Alle taken zien                                                                               | Ja                                         | Nee                                                                                                                                        |
| Eigen toegewezen taken zien                                                                   | n.v.t.                                     | Ja                                                                                                                                         |
| Taken van andere techniekers zien                                                             | Ja                                         | Nee (V7)                                                                                                                                   |
| Taak oppikken                                                                                 | Nee                                        | Ja, enkel eigen taken                                                                                                                      |
| Taak afmelden (uren, notities)                                                                | Nee (V10)                                  | Ja, enkel eigen opgepikte taken                                                                                                            |
| Gewerkte uren wijzigen na afmelding                                                           | Ja, tot de taak gefactureerd is (A19)      | Nee                                                                                                                                        |
| Afgewerkte taken exporteren                                                                   | Ja                                         | Nee                                                                                                                                        |
| Taak markeren als gefactureerd                                                                | Ja                                         | Nee                                                                                                                                        |
| Klanten beheren                                                                               | Ja                                         | Nee                                                                                                                                        |
| Gebruikers (techniekers) beheren                                                              | Ja (A15)                                   | Nee                                                                                                                                        |
| _Nieuw in versie 3:_ eigen taken raadplegen zonder internetverbinding                         | Nee: de backoffice werkt online (A44)      | Ja, enkel de eigen taken van vandaag die op zijn gsm bewaard zijn (US-40, A40)                                                             |
| _Gewijzigd in versie 3.1:_ taak oppikken of afmelden zonder internetverbinding                | Nee                                        | Ja, enkel eigen taken, met dezelfde regels als online; de server beslist bij het doorsturen (US-44, US-45, US-46; V41, antwoorden offline) |
| _Nieuw in versie 3.1:_ eigen nog niet doorgestuurde handelingen zien                          | Nee: kantoor ziet ze pas na het doorsturen | Ja, enkel de eigen (US-49)                                                                                                                 |
| _Nieuw in versie 3.1:_ geweigerde offline handelingen (met uren en notities) zien en opvolgen | Ja (US-47 AC-4)                            | Enkel de eigen, lezen (US-44 AC-4)                                                                                                         |

**Rechten blijven op de server** (_nieuw in versie 3_): wat op de gsm bewaard staat, is een kopie om te lezen. Elke
handeling die de gsm doorstuurt, wordt door de server opnieuw gecontroleerd met dezelfde regels als online (rol,
eigen taak, status, account actief, sessie niet ouder dan 7 dagen volgens ADR-0008). _Versie 3.2:_ de technieker achter
een handeling is altijd de aangemelde gebruiker van de sessie die ze doorstuurt, nooit een waarde die de gsm meestuurt;
een handeling van een uitgeschakeld account wordt nooit aanvaard (V50). Zie hoofdstuk 13 (KO-5, KO-12).

**Vervanging bij afwezigheid** (A15):

- Als de backoffice-medewerker afwezig is, neemt de zaakvoerder over. Die heeft dezelfde rechten.
- Als een technieker ziek is, wijst de backoffice zijn taken toe aan een andere technieker (US-04).
- _Nieuw in versie 3:_ geeft de backoffice een taak aan een collega terwijl de eerste technieker offline is, dan ziet
  die eerste technieker de taak nog op zijn gsm tot zijn volgende synchronisatie, en de collega pas na zijn eigen
  synchronisatie (US-41). Wat er met zijn offline handelingen gebeurt, is beslist (A46, V48); of kantoor in zo'n geval ook moet bellen, is een vraag aan de klant (V55).
- _Nieuw in versie 3.1:_ heeft een technieker die ziek wordt of uitvalt nog **niet doorgestuurde handelingen** op zijn gsm,
  dan weet kantoor daar niets van tot die gsm weer verbinding heeft en de toepassing open is (A52). Geeft kantoor zijn
  taak intussen aan een collega, dan wordt zijn latere afmelding geweigerd en ziet kantoor de uren (US-46 AC-6). Een
  collega kan de handelingen niet doorsturen in zijn plaats (US-43 AC-7). Blijft de gsm langer dan 7 dagen offline, dan
  worden de handelingen niet meer aanvaard en moeten de uren manueel doorgegeven worden (A49).
- _Nieuw in versie 3.1, gewijzigd in versie 3.4:_ op een **gedeeld toestel** meldt elke technieker zich met zijn eigen account aan.
  Aanmelden met een ander account kan enkel na uitloggen, en uitloggen wist alle lokale gegevens (US-43 AC-7; V57: "Je kan
  niet in de app inloggen met een nieuwe account zonder dat de app eerst uitlogt."). Er komt geen automatisch afmelden na een
  tijd zonder gebruik. Vergeet iemand uit te loggen, dan werkt de volgende gebruiker onder het account van de vorige: een
  **aanvaard restrisico** (A51, KO-4).

---

## 7. User stories

Prioriteit: **Must** = nodig in de eerste versie, **Should** = liefst in de eerste versie,
**Could** = later, als er vraag naar is.

De nummering van versie 1 blijft behouden. De nieuwe stories uit het tweede gesprek hebben
nummer US-11 tot US-14. Volgorde in de flow: US-01, US-02, US-03, **US-11**, US-05, US-06, **US-12**, **US-13**, **US-14**.

_Versie 3:_ de stories voor offline werken hebben nummer **US-40 tot US-48**; versie 3.1 voegt **US-49** toe (zie de nummering in het wijzigingslog).
Een criterium dat in versie 3.1 vervalt, houdt zijn id (doorstreept), zodat verwijzingen blijven kloppen.
Acceptatiecriteria hebben een id (`US-xx AC-n`), voor US-01 tot US-14 sinds versie 2.1. Een criterium dat in versie 3
bij een oudere story bijkomt (US-08 AC-4), krijgt het volgende vrije nummer en staat op Gepland (issue #250) tot het gebouwd is;
de nieuwe stories US-40 tot US-49 staan op Gepland (issue #250). **Geen enkele story vervalt** in versie 3.

| Story | Wat in versie 3 (en 3.1)                                           | Prioriteit                                     |
| ----- | ------------------------------------------------------------------ | ---------------------------------------------- |
| US-03 | Gewijzigd: verwijzing naar offline raadplegen                      | Must (ongewijzigd)                             |
| US-05 | Gewijzigd (3.1): ook zonder verbinding, via US-44                  | Must (ongewijzigd)                             |
| US-08 | Gewijzigd: AC-4, bewaarde gegevens wissen bij uitschakelen         | Must (ongewijzigd)                             |
| US-11 | Gewijzigd (3.1): ook zonder verbinding, via US-45                  | Must (ongewijzigd)                             |
| US-40 | Nieuw: mijn taken van vandaag raadplegen zonder internetverbinding | Must                                           |
| US-41 | Nieuw: bewaarde gegevens bijwerken zodra er verbinding is          | Must                                           |
| US-42 | Nieuw: zien dat ik offline ben en hoe oud de gegevens zijn         | Must                                           |
| US-43 | Nieuw: bewaarde gegevens beperken en wissen                        | Must                                           |
| US-44 | Nieuw: taak afmelden zonder internetverbinding                     | **Must** (3.1; was Should, enkel als V41 = ja) |
| US-45 | Nieuw: taak oppikken zonder internetverbinding                     | **Must** (3.1; was Could, enkel als V41 = ja)  |
| US-46 | Nieuw: conflicten bij het doorsturen van offline handelingen       | **Must** (3.1; was Should)                     |
| US-47 | Nieuw: kantoor ziet wat offline gebeurde                           | **Must** (3.1; was Should)                     |
| US-48 | Nieuw: de toepassing als app op het beginscherm zetten             | **Must** (3.4; was Should in 3.1, Could in 3)  |
| US-49 | Nieuw in 3.1: zien wat nog niet doorgestuurd is                    | Must                                           |

### US-01 Taak aanmaken (Must)

**Als** backoffice-medewerker **wil ik** een taak aanmaken met klant, locatie, instructies, datum en startuur **zodat** de technieker weet wat er waar en wanneer moet gebeuren.
Bron: eerste gesprek, 23/11/2026; "in uren gepland": tweede gesprek, 23/11/2026; verplichte velden: A14.

- **US-01 AC-1:** **Gegeven** ik ben aangemeld als backoffice-medewerker
  **Wanneer** ik een nieuwe taak aanmaak met klant, locatie, instructies, datum en startuur, en bewaar
  **Dan** staat de taak in het takenoverzicht met status "Open".
- **US-01 AC-2:** **Gegeven** ik maak een nieuwe taak aan
  **Wanneer** ik bewaar terwijl klant, locatie, instructies, datum of startuur ontbreekt
  **Dan** krijg ik een melding welk veld ontbreekt en wordt de taak niet bewaard.
- **US-01 AC-3:** **Gegeven** ik maak een nieuwe taak aan
  **Wanneer** ik een geschatte duur in uren invul (niet verplicht)
  **Dan** wordt die duur bij de taak getoond.

### US-02 Taak toewijzen aan een technieker (Must)

**Als** backoffice-medewerker **wil ik** een taak aan één technieker toewijzen **zodat** duidelijk is wie ze uitvoert.
Bron: eerste gesprek, 23/11/2026; één technieker per taak, geen teams: tweede gesprek, 23/11/2026.

- **US-02 AC-1:** **Gegeven** een taak met status "Open"
  **Wanneer** ik een technieker kies en bewaar
  **Dan** krijgt de taak status "Toegewezen" en verschijnt ze in de takenlijst van die technieker.
- **US-02 AC-2:** **Gegeven** ik wijs een taak toe
  **Wanneer** ik de lijst met techniekers open
  **Dan** zie ik enkel actieve techniekers, en kan ik precies één technieker kiezen.

### US-03 Mijn taken bekijken (Must)

**Als** technieker **wil ik** op mijn gsm een lijst van mijn taken zien **zodat** ik weet wat ik moet doen.
Bron: eerste gesprek, 23/11/2026; gsm-gebruik: A4.

_Gewijzigd in versie 3:_ de criteria hieronder gelden **met** verbinding. Het raadplegen **zonder** verbinding staat in
US-40 tot US-43 (wijziging van Jurgen, 21/12/2026). De tekst van de criteria zelf verandert niet.

- **US-03 AC-1:** **Gegeven** ik ben aangemeld als technieker en er zijn drie taken aan mij toegewezen
  **Wanneer** ik "Mijn taken" open
  **Dan** zie ik die drie taken, gesorteerd op datum en startuur, en geen taken van andere techniekers.
- **US-03 AC-2:** **Gegeven** ik heb afgewerkte en niet-afgewerkte taken
  **Wanneer** ik "Mijn taken" open
  **Dan** zie ik standaard enkel de taken met status "Toegewezen" of "Opgepikt".
- **US-03 AC-3:** **Gegeven** ik open een taak
  **Wanneer** het detail verschijnt
  **Dan** zie ik de instructies, de locatie, de klantgegevens, de datum en het startuur.
- **US-03 AC-4:** **Gegeven** ik gebruik een gsm
  **Wanneer** ik de lijst en het detail bekijk
  **Dan** is alles leesbaar en bruikbaar zonder in te zoomen.

### US-04 Toewijzing wijzigen of taak terugzetten (Should)

**Als** backoffice-medewerker **wil ik** een taak aan een andere technieker toewijzen of een opgepikte taak terugzetten **zodat** ik kan bijsturen bij ziekte, drukte of als de klant niet thuis is.
Bron: A7 (afwezigheid) en A21 (uitzonderingen).

- **US-04 AC-1:** **Gegeven** een taak met status "Toegewezen" aan technieker A
  **Wanneer** ik ze toewijs aan technieker B
  **Dan** verdwijnt de taak uit de lijst van A en verschijnt ze in de lijst van B.
- **US-04 AC-2:** **Gegeven** een taak met status "Opgepikt"
  **Wanneer** ik "Terugzetten" kies
  **Dan** krijgt de taak opnieuw status "Toegewezen" en kan ik eventueel een andere technieker en een nieuwe datum kiezen.
- **US-04 AC-3:** **Gegeven** een taak met status "Afgewerkt" of "Gefactureerd"
  **Wanneer** ik de toewijzing probeer te wijzigen
  **Dan** kan dat niet.

### US-05 Taak afmelden (Must)

**Als** technieker **wil ik** een opgepikte taak afmelden met de gewerkte uren en eventuele notities **zodat** de backoffice weet dat het werk gedaan is en het kan factureren.
Bron: eerste gesprek, 23/11/2026; uren en facturatie: tweede gesprek, 23/11/2026; vorm van de uren: A17; zonder verplaatsing: A16.

_Gewijzigd t.o.v. versie 1:_ afmelden kan enkel na het oppikken. Afmelden betekent altijd "gedaan", want een taak raakt in één keer af (tweede gesprek). De uren worden ingevuld per kwartier.

_Gewijzigd in versie 3.1:_ afmelden kan ook **zonder verbinding** (Jurgen: "Ook oppikken en afmelden", antwoorden offline, bij V41). Hoe dat
werkt, staat in US-44 (Must). De criteria hieronder blijven gelden, online en offline; offline controleert de server ze
opnieuw bij het doorsturen (US-44 AC-3, US-46 AC-4).

- **US-05 AC-1:** **Gegeven** een taak met status "Opgepikt" die aan mij is toegewezen
  **Wanneer** ik "Afmelden" kies, de gewerkte uren invul (bv. 1u30) en bevestig
  **Dan** krijgt de taak status "Afgewerkt", met de ingevulde uren en het tijdstip van afmelding.
- **US-05 AC-2:** **Gegeven** ik meld een taak af
  **Wanneer** ik geen gewerkte uren invul, of nul
  **Dan** krijg ik een melding dat de gewerkte uren verplicht zijn.
- **US-05 AC-3:** **Gegeven** ik vul de gewerkte uren in
  **Wanneer** ik een duur kies
  **Dan** kan ik enkel kiezen per kwartier (0u15, 0u30, ...), en staat erbij dat de verplaatsing niet meetelt.
- **US-05 AC-4:** **Gegeven** ik meld een taak af
  **Wanneer** ik een notitie invul
  **Dan** wordt die notitie bij de taak bewaard; een notitie is niet verplicht.
- **US-05 AC-5:** **Gegeven** een taak die ik al afgemeld heb
  **Wanneer** ik ze opnieuw open
  **Dan** kan ik de uren en notities lezen, maar niet meer wijzigen.
- **US-05 AC-6:** **Gegeven** een taak met status "Toegewezen" (nog niet opgepikt), of een taak van een andere technieker
  **Wanneer** ik die probeer af te melden
  **Dan** kan dat niet.

### US-06 Takenoverzicht en opvolging (Must)

**Als** backoffice-medewerker **wil ik** een overzicht van alle taken met hun status, technieker, uren en notities **zodat** ik zie wat gepland is, wie onderweg is en wat gefactureerd kan worden.
Bron: eerste gesprek, 23/11/2026 ("De backoffice medewerker moet dat dan kunnen zien"); "Opgepikt": tweede gesprek.

- **US-06 AC-1:** **Gegeven** er zijn taken met verschillende statussen
  **Wanneer** ik het takenoverzicht open
  **Dan** zie ik per taak de klant, de datum en het startuur, de technieker en de status.
- **US-06 AC-2:** **Gegeven** een taak met status "Opgepikt"
  **Wanneer** ik ze in het overzicht bekijk
  **Dan** zie ik sinds wanneer ze opgepikt is.
- **US-06 AC-3:** **Gegeven** het takenoverzicht
  **Wanneer** ik filter op status, technieker of periode
  **Dan** zie ik enkel de taken die aan de filter voldoen.
- **US-06 AC-4:** **Gegeven** een afgewerkte taak
  **Wanneer** ik ze open
  **Dan** zie ik de gewerkte uren, de notities, wie afmeldde, wanneer de taak opgepikt en afgemeld werd, en of de uren gecorrigeerd zijn.

### US-07 Klanten bijhouden (Should)

**Als** backoffice-medewerker **wil ik** een klant één keer invoeren en bij volgende taken terug kiezen **zodat** ik de klantgegevens niet telkens opnieuw moet typen.
Bron: A3 (een klant komt bij meerdere taken terug, bv. voor jaarlijks onderhoud). Of vrije tekst bij de taak volstaat: V11.

- **US-07 AC-1:** **Gegeven** een klant die al bestaat
  **Wanneer** ik een nieuwe taak aanmaak
  **Dan** kan ik de klant zoeken op naam en kiezen, en worden adres en contactgegevens ingevuld.
- **US-07 AC-2:** **Gegeven** een taak voor een klant
  **Wanneer** de werklocatie verschilt van het klantadres
  **Dan** kan ik voor deze taak een andere locatie invullen.

### US-08 Techniekers beheren (Must)

**Als** backoffice-medewerker (of zaakvoerder) **wil ik** techniekers toevoegen en uitschakelen **zodat** enkel wie bij het bedrijf werkt toegang heeft.
Bron: A15; nodig om taken te kunnen toewijzen.

- **US-08 AC-1:** **Gegeven** een nieuwe technieker
  **Wanneer** ik naam en e-mailadres invul en bewaar
  **Dan** krijgt die persoon een uitnodiging om zich aan te melden.
- **US-08 AC-2:** **Gegeven** een technieker die vertrekt
  **Wanneer** ik die uitschakel
  **Dan** kan die zich niet meer aanmelden, maar blijven zijn afgewerkte taken en uren zichtbaar.
- **US-08 AC-3:** **Gegeven** een technieker met taken op "Toegewezen" of "Opgepikt"
  **Wanneer** ik die uitschakel
  **Dan** krijg ik een melding dat die taken eerst opnieuw toegewezen moeten worden.
- **US-08 AC-4 (Gepland #250):** _Nieuw in versie 3._
  **Gegeven** een technieker die taken op zijn gsm bewaard heeft (US-40)
  **Wanneer** ik die technieker uitschakel
  **Dan** worden de bewaarde gegevens op zijn gsm gewist zodra die gsm nog eens contact maakt met de toepassing, en kan hij ze vanaf dan ook offline niet meer openen.
  _Beperking:_ zolang de gsm offline blijft, kan de toepassing niets wissen. Hoe lang de gegevens dan hoogstens blijven staan, volgt uit A43 (V44, V50).
  ~~_Gewijzigd in versie 3.1:_ een afmelding met uren wordt als geweigerde afmelding aan kantoor getoond.~~ _Gewijzigd in versie 3.2_ (één regel; _beslist in versie 3.4:_ Jurgen antwoordde "Akkoord" op V50, antwoorden offline, 19:39):
  handelingen die deze technieker nog offline deed, worden bij het doorsturen **niet aanvaard en niet bewaard** op de server (KO-5); de gsm toont hem wat niet doorgestuurd werd (uren en notitie), zodat hij of kantoor het manueel kan doorgeven, en wist daarna alles (US-43 AC-3, US-46 AC-3). Omdat uitschakelen pas kan nadat zijn open taken opnieuw toegewezen zijn (AC-3 hierboven), gaat het om taken die intussen al bij een collega liggen.

### US-09 Locatie openen in navigatie (Could)

**Als** technieker **wil ik** vanuit de taak het adres openen in mijn navigatie-app **zodat** ik het niet moet overtypen.
Bron: A4. Ligt in het verlengde van "eerst er naartoe rijden" (tweede gesprek).

- **US-09 AC-1:** **Gegeven** een taak met een adres
  **Wanneer** ik op het adres tik
  **Dan** opent het adres in de kaarten-app van mijn gsm.

### US-10 Foto's bij afmelding (Could)

**Als** technieker **wil ik** een foto toevoegen bij mijn afmelding **zodat** de backoffice ziet wat er gedaan of vastgesteld is.
Bron: niet gevraagd; enkel als de klant dit wil (V13).

- **US-10 AC-1:** **Gegeven** ik meld een taak af
  **Wanneer** ik een foto neem of kies
  **Dan** wordt die foto bij de afmelding bewaard en kan de backoffice ze bekijken.

### US-11 Taak oppikken (Must) _nieuw_

**Als** technieker **wil ik** aangeven dat ik aan een taak begin **zodat** de backoffice weet dat ik onderweg of bezig ben.
Bron: tweede gesprek, 23/11/2026 ("aangeven dat die technieker er aan gaat starten; eerst er naartoe rijden en dan het werk uitvoeren").

_Gewijzigd in versie 3.1:_ oppikken kan ook **zonder verbinding** (Jurgen: "Ook oppikken en afmelden", antwoorden offline, bij V41). Hoe dat
werkt, staat in US-45 (Must). De criteria hieronder blijven gelden, online en offline.

- **US-11 AC-1:** **Gegeven** een taak met status "Toegewezen" die aan mij is toegewezen
  **Wanneer** ik "Oppikken" kies
  **Dan** krijgt de taak status "Opgepikt" en wordt het tijdstip bewaard.
- **US-11 AC-2:** **Gegeven** een taak met status "Opgepikt"
  **Wanneer** ik de taak open
  **Dan** zie ik de knop "Afmelden" in plaats van "Oppikken".
- **US-11 AC-3:** **Gegeven** een taak van een andere technieker
  **Wanneer** ik die probeer op te pikken
  **Dan** kan dat niet.
- **US-11 AC-4:** **Gegeven** ik heb per ongeluk de verkeerde taak opgepikt
  **Wanneer** ik dat merk
  **Dan** vraag ik de backoffice om ze terug te zetten (US-04). De technieker kan het oppikken niet zelf ongedaan maken (A21).

### US-12 Gewerkte uren corrigeren (Must) _nieuw_

**Als** backoffice-medewerker **wil ik** de gewerkte uren van een afgewerkte taak corrigeren **zodat** er geen verkeerde uren gefactureerd worden.
Bron: uren worden gefactureerd (tweede gesprek, 23/11/2026); wie mag corrigeren: A19.

- **US-12 AC-1:** **Gegeven** een taak met status "Afgewerkt"
  **Wanneer** ik de gewerkte uren wijzig, een reden invul en bewaar
  **Dan** worden de nieuwe uren gebruikt voor overzicht en export, en blijven de oorspronkelijke uren van de technieker zichtbaar, met wie en wanneer er gecorrigeerd werd.
- **US-12 AC-2:** **Gegeven** ik corrigeer de uren
  **Wanneer** ik geen reden invul
  **Dan** krijg ik een melding dat de reden verplicht is.
- **US-12 AC-3:** **Gegeven** een taak met status "Gefactureerd"
  **Wanneer** ik de uren probeer te wijzigen
  **Dan** kan dat niet.

### US-13 Afgewerkte taken exporteren voor facturatie (Must) _nieuw_

**Als** backoffice-medewerker **wil ik** de afgewerkte taken van een periode exporteren naar Excel **zodat** ik ze kan factureren in ons facturatieprogramma.
Bron: uren worden gefactureerd (tweede gesprek, 23/11/2026); export in plaats van koppeling: A18.

- **US-13 AC-1:** **Gegeven** er zijn afgewerkte taken in november
  **Wanneer** ik de export kies voor de periode 01/11 tot 30/11, met status "Afgewerkt"
  **Dan** krijg ik een bestand dat opent in Excel, met per taak: klant, adres, datum, technieker, omschrijving, gewerkte uren (na correctie) en notities.
- **US-13 AC-2:** **Gegeven** een export
  **Wanneer** ik het bestand open
  **Dan** staan de uren als getal (bv. 1,5 voor 1u30), zodat ik ermee kan rekenen.
- **US-13 AC-3:** **Gegeven** een periode zonder afgewerkte taken
  **Wanneer** ik exporteer
  **Dan** krijg ik een melding dat er niets te exporteren is.

### US-14 Taken markeren als gefactureerd (Should) _nieuw_

**Als** backoffice-medewerker **wil ik** afgewerkte taken markeren als gefactureerd **zodat** ik niets dubbel of niet factureer.
Bron: A20; volgt uit het gebruik van de uren voor de facturatie (tweede gesprek).

- **US-14 AC-1:** **Gegeven** een lijst met taken op "Afgewerkt"
  **Wanneer** ik er een of meerdere aanvink en "Markeer als gefactureerd" kies
  **Dan** krijgen die taken status "Gefactureerd", met datum en wie het deed.
- **US-14 AC-2:** **Gegeven** ik filter het overzicht op "Afgewerkt"
  **Wanneer** ik het bekijk
  **Dan** zie ik enkel taken die nog niet gefactureerd zijn.
- **US-14 AC-3:** **Gegeven** een taak die per vergissing op "Gefactureerd" staat
  **Wanneer** ik "Markering ongedaan maken" kies
  **Dan** staat de taak terug op "Afgewerkt".

### Offline (_nieuw in versie 3_)

Bron van het geheel: wijziging van Jurgen, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-offline.txt`).
US-40 tot US-43 horen bij **(a) offline raadplegen**. US-44 tot US-47 en US-49 horen bij **(b) offline handelen**
(_gewijzigd in versie 3.1_: gevraagd door Jurgen, antwoorden offline, bij V41). US-48 (de webtoepassing op het beginscherm)
is nodig om op een iPhone offline te werken (_gewijzigd in versie 3.4_, V58a).
De meldingen tussen aanhalingstekens zijn voorbeelden; de definitieve tekst kiest de designer.

### US-40 Mijn taken van vandaag raadplegen zonder internetverbinding (Must) _nieuw_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** mijn taken van vandaag en hun details ook zonder internetverbinding kunnen openen **zodat** ik weet wat ik waar en voor wie moet doen, ook als ik tijdelijk geen bereik heb (bv. in een betonnen gebouw).
Bron: wijziging 21/12/2026 ("offline zijn taken kan raadplegen", "data lokaal kunnen bewaren"). Welke taken: "Enkel vandaag" (Jurgen, antwoorden offline, bij V42), uitgewerkt in A40. Welke gegevens: "Alle gegevens die nodig zijn om het werk te kunnen uitvoeren" (Jurgen, antwoorden offline, bij V43), uitgewerkt in A41.

- **US-40 AC-1:** _(gewijzigd in versie 3.1)_
  **Gegeven** ik heb vandaag Mijn taken minstens één keer met verbinding geopend
  **Wanneer** ik zonder verbinding de toepassing op mijn gsm open
  **Dan** zie ik Mijn taken, tab "Te doen", met mijn taken met geplande datum vandaag (Toegewezen en Opgepikt) en mijn taken die al opgepikt zijn (A40), zoals ze waren bij de laatste synchronisatie, in dezelfde volgorde als online.
- **US-40 AC-2:**
  **Gegeven** ik ben offline en mijn taken zijn bewaard
  **Wanneer** ik een taak open
  **Dan** zie ik dezelfde gegevens als online in het taakdetail: taaknummer, status, klantnaam, soort werk, datum en startuur, geschatte duur, adres, telefoon, opmerkingen van de klant en de volledige instructies (A41).
- **US-40 AC-3 (Vervallen 21/12/2026):** ~~Offline zie ik dat oppikken en afmelden pas kan met verbinding.~~ _Vervallen in versie 3.1:_ oppikken en afmelden kunnen nu offline (V41, antwoorden offline); zie US-44 AC-1 en US-45 AC-1. Wat blijft: een knop die offline niet werkt, mislukt nooit stil (KO-8).
- **US-40 AC-4:** _(gewijzigd in versie 3.1)_
  **Gegeven** ik ben offline
  **Wanneer** ik iets open dat niet op mijn gsm bewaard is (bv. de tab "Afgewerkt", een taak voor morgen of later (A40), of een taak die na mijn laatste synchronisatie toegewezen werd)
  **Dan** zie ik een melding van de toepassing dat dit niet beschikbaar is zonder verbinding, en geen foutpagina van de browser.
- **US-40 AC-5:**
  **Gegeven** er is op deze gsm nog niets bewaard (bv. de eerste keer na aanmelden is de verbinding meteen weg)
  **Wanneer** ik offline Mijn taken open
  **Dan** zie ik dat er nog geen taken op dit toestel staan en dat ik de toepassing eens met verbinding moet openen.
- **US-40 AC-6:**
  **Gegeven** ik ben offline in een taakdetail
  **Wanneer** ik op het telefoonnummer of het adres tik
  **Dan** opent, zoals online, de bel-app of de kaarten-app van mijn gsm. Of de kaarten-app zonder internet werkt, hangt af van die app en valt buiten de toepassing.
- **US-40 AC-7:**
  **Gegeven** ik gebruik een gsm
  **Wanneer** ik offline de lijst en het detail bekijk
  **Dan** is alles even leesbaar en bruikbaar als online, zonder in te zoomen (zoals US-03).

### US-41 Bewaarde gegevens bijwerken zodra er verbinding is (Must) _nieuw_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** dat mijn gsm de bewaarde taken vanzelf bijwerkt zodra er weer verbinding is **zodat** ik offline zo weinig mogelijk met verouderde gegevens werk.
Bron: wijziging 21/12/2026 ("syncroniseren wanneer er connectie is").

- **US-41 AC-1:**
  **Gegeven** ik heb taken op mijn gsm bewaard en was offline
  **Wanneer** mijn gsm weer verbinding heeft terwijl de toepassing open is
  **Dan** worden de bewaarde gegevens automatisch bijgewerkt, zonder dat ik iets moet doen, en verandert het tijdstip van de laatste synchronisatie (US-42).
- **US-41 AC-2:** _(gewijzigd in versie 3.1 en 3.2)_
  **Gegeven** kantoor heeft intussen een van mijn taken aan een collega gegeven, teruggezet naar Open of geannuleerd
  **Wanneer** mijn gsm synchroniseert (en er voor die taak niets meer door te sturen is; anders eerst US-46)
  **Dan** verdwijnt die taak, met de klantgegevens erbij, van mijn gsm en uit mijn lijst, zoals online.
- **US-41 AC-3:**
  **Gegeven** kantoor heeft de datum, het startuur, het adres of de instructies van een van mijn taken gewijzigd
  **Wanneer** mijn gsm synchroniseert
  **Dan** zie ik de nieuwe gegevens. Of de toepassing ook moet aanduiden wát er veranderde, is een vraag aan de klant (V47).
- **US-41 AC-4:**
  **Gegeven** ik heb verbinding
  **Wanneer** ik Mijn taken of een taak open
  **Dan** zie ik de stand van de server, niet een oudere bewaarde kopie: met verbinding gaat de server altijd voor.
- **US-41 AC-5:**
  **Gegeven** de synchronisatie mislukt (bv. zwak bereik)
  **Wanneer** ik verder werk
  **Dan** blijven de vorige bewaarde gegevens bruikbaar, verandert het tijdstip van de laatste synchronisatie niet, en probeert de toepassing het later opnieuw.

### US-42 Zien dat ik offline ben en hoe oud de gegevens zijn (Must) _nieuw_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** zien dat ik offline werk en van wanneer de gegevens zijn **zodat** ik niet naar een afspraak rijd die kantoor intussen verplaatst of geannuleerd heeft zonder het te weten.
Bron: afgeleid uit de wijziging van 21/12/2026 (A42). Wat precies tonen en vanaf wanneer waarschuwen: V47.

- **US-42 AC-1:**
  **Gegeven** ik ben offline
  **Wanneer** ik Mijn taken of een taak bekijk
  **Dan** zie ik bovenaan, in tekst en niet enkel met een kleur of icoon, dat ik offline ben en wanneer de gegevens laatst bijgewerkt zijn (bv. "Offline · bijgewerkt vandaag om 07:45").
- **US-42 AC-2:** _(gewijzigd in versie 3.2)_
  **Gegeven** de laatste geslaagde synchronisatie was **niet vandaag**, dat wil zeggen vóór 00:00 van de huidige kalenderdag (bv. gisteravond om 21:10)
  **Wanneer** ik offline Mijn taken of een taak bekijk
  **Dan** zie ik een duidelijke waarschuwing dat dit de taken van die vorige dag zijn en de gegevens mogelijk niet meer kloppen (bv. "Deze gegevens zijn van gisteren 21:10. Maak verbinding of bel kantoor."), met het kantoornummer als dat ingesteld is (zoals in het ontwerp).
  Bron van de grens: "Enkel vandaag" (V42, antwoorden offline). Wil de klant een strengere grens (bv. ouder dan enkele uren), dan past V47 dit aan.
- **US-42 AC-3:**
  **Gegeven** ik ben offline
  **Wanneer** de verbinding terugkomt en de synchronisatie lukt
  **Dan** verdwijnt de offline-melding; een schermlezer leest de verandering voor zonder dat de focus verspringt.
- **US-42 AC-4:**
  **Gegeven** ik heb verbinding en de gegevens zijn bijgewerkt
  **Wanneer** ik Mijn taken bekijk
  **Dan** zie ik geen offline-melding.
- **US-42 AC-5 (Vervallen 21/12/2026):** ~~(nieuw in versie 3.1) Waarschuwing als de laatste synchronisatie niet van vandaag is.~~ _Vervallen in versie 3.2:_ opgenomen in US-42 AC-2, dat nu de grens "niet vandaag" voluit noemt.

### US-43 Bewaarde gegevens beperken en wissen (Must) _nieuw_

**Status:** Gepland (issue #250).

**Als** zaakvoerder **wil ik** dat klantgegevens niet langer en niet op meer toestellen staan dan nodig **zodat** een verloren, gestolen of gedeelde gsm zo weinig mogelijk klantgegevens prijsgeeft.
Bron: GDPR (hoofdstuk 8, "Persoonsgegevens en GDPR"; `docs/tech-stack.md`: "persoonsgegevens enkel opslaan als het nodig is"), maximale sessieduur van 7 dagen (ADR-0008). _Gewijzigd in versie 3.1:_ Jurgen, antwoorden offline: "7 dagen is ruim voldoende; in principe is offline slechts kortstondig nodig" (V44) en "Al deze opties zijn mogelijk" (V46, eigen werkgsm, privégsm of gedeelde toestellen). Bij V45 vroeg Claude om 16:29 of de interpretatie klopte: geen extra maatregelen of procedure bij een verloren gsm, alleen het wissen bij uitloggen komt erbij. Jurgen antwoordde "Klopt".

- **US-43 AC-1:** _(gewijzigd in versie 3.1)_
  **Gegeven** ik ben technieker en er zijn taken op mijn gsm bewaard
  **Wanneer** ik uitlog
  **Dan** worden alle bewaarde taak- en klantgegevens van dit toestel gewist, en ziet wie daarna de gsm gebruikt er niets meer van, ook offline niet. Staan er nog niet doorgestuurde handelingen op de gsm, dan geldt eerst US-44 AC-5 (A48).
- **US-43 AC-2:** _(gewijzigd in versie 3.1 en 3.2)_
  **Gegeven** mijn aanmelding is meer dan 7 dagen geleden (ADR-0008; V44)
  **Wanneer** ik de toepassing open, met of zonder verbinding
  **Dan** kan ik de bewaarde gegevens niet meer openen en moet ik opnieuw aanmelden; de bewaarde taak- en klantgegevens worden gewist. Staan er nog niet doorgestuurde handelingen op de gsm, dan worden die **niet meer doorgestuurd** (ook niet na opnieuw aanmelden): ik zie eenmalig een lijst met wat niet doorgestuurd werd (taak, soort, uren, notitie, tijdstip), met de raad dit aan kantoor door te geven, en na mijn bevestiging wordt ook die lijst gewist (A49). Niets blijft langer dan 7 dagen op het toestel.
- **US-43 AC-3:** _(gewijzigd in versie 3.2; beslist in versie 3.4: "Akkoord" op V50)_
  **Gegeven** mijn account is uitgeschakeld (US-08 AC-4)
  **Wanneer** mijn gsm nog eens contact maakt met de toepassing
  **Dan** aanvaardt de server geen enkele handeling van mij (KO-5); staan er nog niet doorgestuurde handelingen op de gsm, dan zie ik eenmalig wat niet doorgestuurd werd (uren en notitie), zodat ik of kantoor het manueel kan doorgeven; daarna worden alle bewaarde gegevens gewist en zie ik het aanmeldscherm met de gewone melding voor een uitgeschakeld account.
- **US-43 AC-4:**
  **Gegeven** een taak is niet meer aan mij toegewezen of is geannuleerd
  **Wanneer** mijn gsm synchroniseert
  **Dan** verdwijnen de klantgegevens van die taak van mijn gsm (zoals US-41 AC-2).
- **US-43 AC-5:**
  **Gegeven** de toepassing bewaart gegevens op mijn gsm
  **Wanneer** iemand nagaat wat er op het toestel staat
  **Dan** staat er enkel wat Mijn taken (tab "Te doen") en de taakdetails tonen (A40, A41): geen taken of uren van collega's, geen klantenlijst, geen exports en geen wachtwoord.
- **US-43 AC-6:** _(gewijzigd in versie 3.2: per account geformuleerd; gewijzigd in versie 3.4)_
  **Gegeven** technieker A is op een gsm uitgelogd, en technieker B meldt zich op dezelfde gsm aan
  **Wanneer** B Mijn taken opent, met of zonder verbinding
  **Dan** ziet B enkel de taken van zijn eigen account, en niets van het account van A.
  _Beperking (aanvaard restrisico, versie 3.4):_ zolang A aangemeld blijft, ziet wie de gsm vasthoudt de gegevens van A en kan hij onder het account van A werken. Er komt geen automatisch afmelden na een tijd zonder gebruik (V57, A51, KO-4).
- **US-43 AC-7:** _(nieuw in versie 3.1, herschreven in versie 3.4; Must)_
  **Gegeven** technieker A is aangemeld op een gsm, met of zonder nog niet doorgestuurde handelingen
  **Wanneer** iemand zich op die gsm met een ander account wil aanmelden (bv. technieker B op een gedeelde gsm)
  **Dan** kan dat enkel nadat A uitgelogd is: zolang A aangemeld is, biedt de toepassing geen aanmelden met een ander account aan. Uitloggen wist alle lokale gegevens van A (AC-1; staan er nog niet doorgestuurde handelingen, dan eerst de waarschuwing van US-44 AC-5). De handelingen van het account van A worden nooit onder het account van B doorgestuurd of aan B getoond.
  Bron: Jurgen, V57: "Je kan niet in de app inloggen met een nieuwe account zonder dat de app eerst uitlogt." (antwoorden offline, 19:39); V46; KO-4, KO-5.
- **US-43 AC-8:** _(nieuw in versie 3.1)_
  **Gegeven** een technieker gebruikt zijn privégsm (V46, antwoorden offline)
  **Wanneer** hij de toepassing gebruikt, met of zonder verbinding
  **Dan** bewaart de toepassing op die gsm niets meer dan op een werkgsm (AC-5), vraagt ze geen toegang tot andere gegevens van de gsm (contacten, foto's, locatie) voor het offline werken, en gelden dezelfde wisregels (AC-1 tot AC-4). Zie KO-13.

### US-44 Taak afmelden zonder internetverbinding (Must) _nieuw, gewijzigd in versie 3.1_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** een opgepikte taak ook zonder verbinding kunnen afmelden met uren en notities **zodat** ik dat niet moet onthouden tot ik weer bereik heb.
Bron: Jurgen, 21/12/2026 16:25 (antwoorden offline, bij V41): op de vraag "Alleen raadplegen, of ook oppikken en afmelden zonder verbinding (later doorsturen)?" antwoordde hij "Ook oppikken en afmelden". _Gewijzigd in versie 3.1:_ van Should (enkel als V41 = ja) naar **Must**.

- **US-44 AC-1:**
  **Gegeven** een taak met status "Opgepikt" die aan mij is toegewezen, en ik ben offline
  **Wanneer** ik afmeld met uren en notities en bevestig
  **Dan** bewaart de gsm de afmelding, staat de taak in mijn lijst in tekst als "Afgemeld, nog niet doorgestuurd", telt ze mee in het overzicht van US-49, en gaat de afmelding niet verloren als ik de toepassing sluit of de gsm herstart.
- **US-44 AC-2:**
  **Gegeven** een afmelding die nog niet doorgestuurd is
  **Wanneer** de verbinding terugkomt
  **Dan** wordt ze automatisch doorgestuurd; aanvaardt de server ze, dan krijgt de taak status "Afgewerkt" en zie ik dat de afmelding verstuurd is.
- **US-44 AC-3:**
  **Gegeven** ik meld offline af
  **Wanneer** ik de uren of notities invul
  **Dan** gelden dezelfde regels als online (per kwartier, minstens 0u15, hoogstens 16u00, notitie hoogstens 2000 tekens), en controleert de server ze bij het doorsturen opnieuw.
- **US-44 AC-4:**
  **Gegeven** de server weigert de afmelding bij het doorsturen (US-46)
  **Wanneer** ik de taak open
  **Dan** zie ik waarom, blijven mijn ingevulde uren en notities zichtbaar, en krijg ik de raad kantoor te bellen. Niets verdwijnt stil.
- **US-44 AC-5:** _(gewijzigd in versie 3.1)_
  **Gegeven** er staan nog niet doorgestuurde handelingen (oppikken of afmelden) op mijn gsm
  **Wanneer** ik wil uitloggen
  **Dan** probeert de toepassing ze eerst door te sturen. Lukt dat niet (geen verbinding), dan zie ik welke handelingen nog niet doorgestuurd zijn (taak, soort, uren, notitie) en kies ik: **"Aangemeld blijven"** (standaard; ze worden later doorgestuurd) of **"Toch uitloggen"**, met een tweede bevestiging dat die handelingen dan niet doorgestuurd worden en ik ze zelf aan kantoor moet doorgeven. Pas daarna wordt alles gewist (A48, V52). Niets verdwijnt dus zonder dat ik het gezien en bevestigd heb (KO-7). _"Aangemeld blijven" is een voorstel dat Jurgen moet bevestigen (V52), omdat V45 vastlegt dat uitloggen de lokale gegevens wist._
- **US-44 AC-6:**
  **Gegeven** een afmelding wordt door een zwakke verbinding twee keer doorgestuurd
  **Wanneer** de server ze ontvangt
  **Dan** is er maar één afmelding (zoals de bestaande "stille bevestiging" bij dubbel afmelden in het ontwerp).
- **US-44 AC-7:**
  **Gegeven** ik meld offline af
  **Wanneer** de afmelding later aanvaard wordt
  **Dan** worden zowel het tijdstip van afmelden op mijn gsm als het tijdstip van ontvangst door de server bewaard (US-47), na de controle van US-46 AC-10.
- **US-44 AC-8:** _(nieuw in versie 3.1, gewijzigd in versie 3.2)_
  **Gegeven** er staan nog niet doorgestuurde handelingen op mijn gsm en mijn aanmelding verloopt **binnen 24 uur** (7 dagen na het aanmelden, ADR-0008; drempel: A55)
  **Wanneer** ik de toepassing open of bekijk
  **Dan** zie ik bovenaan een waarschuwing met het tijdstip waarop de aanmelding verloopt (bv. "Je aanmelding verloopt morgen om 08:12. Maak vóór dan verbinding, anders worden 2 handelingen niet doorgestuurd."). Verloopt de aanmelding toch, dan geldt US-43 AC-2 (A49).

### US-45 Taak oppikken zonder internetverbinding (Must) _nieuw, gewijzigd in versie 3.1_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** een taak ook zonder verbinding kunnen oppikken **zodat** ik ze daarna ook offline kan afmelden.
Bron: Jurgen, 21/12/2026 16:25 (antwoorden offline, bij V41): "Ook oppikken en afmelden". _Gewijzigd in versie 3.1:_ van Could (enkel als V41 = ja) naar **Must**.

- **US-45 AC-1:**
  **Gegeven** een taak met status "Toegewezen" die aan mij is toegewezen, en ik ben offline
  **Wanneer** ik "Oppikken" kies en bevestig
  **Dan** staat de taak op mijn gsm als "Opgepikt, nog niet doorgestuurd", telt ze mee in het overzicht van US-49, en kan ik ze daarna ook offline afmelden (US-44).
- **US-45 AC-2:**
  **Gegeven** ik heb offline een taak opgepikt
  **Wanneer** kantoor de taak bekijkt voor mijn gsm gesynchroniseerd heeft
  **Dan** ziet kantoor de taak nog als "Toegewezen": kantoor weet dus niet dat ik onderweg ben.
- **US-45 AC-3:**
  **Gegeven** een offline oppikking en een offline afmelding van dezelfde taak
  **Wanneer** de gsm ze doorstuurt
  **Dan** gebeurt dat in de juiste volgorde (eerst oppikken, dan afmelden), elk met het tijdstip op de gsm.
- **US-45 AC-4:**
  **Gegeven** de server weigert de oppikking (US-46)
  **Wanneer** ik de taak open
  **Dan** zie ik waarom, en wordt een offline afmelding van die taak ook niet stil aanvaard of weggegooid (US-46).

### US-46 Conflicten bij het doorsturen van offline handelingen (Must) _nieuw, gewijzigd in versie 3.1_

**Status:** Gepland (issue #250).

**Als** technieker en als backoffice-medewerker **wil ik** dat de server beslist wat er gebeurt met een offline handeling die intussen niet meer past **zodat** er geen uren verloren gaan en niets stil overschreven wordt.
Bron: **afgeleid**, met KO-7 ("niets gaat stil verloren") als grond: nu oppikken en afmelden offline kunnen (V41, antwoorden offline), kan kantoor intussen dezelfde taak wijzigen. ~~Jurgen schreef zelf niets over conflicten. De regels zijn nog een vraag (V48, blokkerend).~~ _Beslist in versie 3.4:_ op de regel van A46 antwoordde Jurgen "Akkoord" (V48, antwoorden offline, 19:39). Een taak verwijderen kan in de toepassing niet; kantoor kan ze enkel annuleren (ontwerp `docs/design/taakplanning.md`, `cancelTask`, BT-14b; A54). Kantoor kan een opgepikte taak wel terugzetten naar Toegewezen (`resetTask`, bv. klant niet thuis, A21). _Gewijzigd in versie 3.1:_ van Should naar **Must**.

- **US-46 AC-1:** _(gewijzigd in versie 3.1 en 3.2)_
  **Gegeven** kantoor heeft een taak of haar klantgegevens gewijzigd, de taak teruggezet, aan een collega gegeven of geannuleerd terwijl ik ze offline oppikte of afmeldde
  **Wanneer** mijn gsm de handeling doorstuurt
  **Dan** beslist de server volgens de regel van A46 (beslist, V48; uitgewerkt per geval in AC-2, AC-5, AC-6 en AC-7). In elk geval gaan mijn ingevulde uren en notities niet stil verloren, en zie ik wat er met mijn handeling gebeurde.
- **US-46 AC-2:** _(gewijzigd in versie 3.2, 3.3 en 3.4)_
  **Gegeven** kantoor heeft enkel de datum, het startuur, het adres, de instructies of de klantgegevens (bv. telefoonnummer) gewijzigd, de taak is nog aan mij toegewezen, en bij een afmelding is de taak op de server nog **Opgepikt** (of wordt ze dat door mijn offline oppikking die net aanvaard werd)
  **Wanneer** mijn gsm een offline oppikking of afmelding doorstuurt
  **Dan** wordt de handeling aanvaard (A46 (1), beslist, V48), want het werk is gedaan of bezig; online geeft zo'n wijziging vandaag "Deze taak is intussen gewijzigd" (ontwerp, versiecontrole).
- **US-46 AC-3:** _(gewijzigd in versie 3.2; beslist in versie 3.4: "Akkoord" op V50)_
  **Gegeven** mijn account is intussen uitgeschakeld, of mijn sessie is ouder dan 7 dagen
  **Wanneer** mijn gsm een offline handeling doorstuurt
  **Dan** aanvaardt de server ze niet en bewaart hij er niets van (KO-5): ook geen geweigerde afmelding. Mijn gsm toont mij wat niet doorgestuurd werd (uren en notitie), zodat ik of kantoor het manueel kan doorgeven, en wist het daarna (US-43 AC-2, AC-3; A49).
- **US-46 AC-4:**
  **Gegeven** een doorgestuurde handeling
  **Wanneer** de server ze verwerkt
  **Dan** controleert hij dezelfde regels als online (rol, eigen taak, toegelaten statusovergang, actief account, geldige sessie, geldige invoer). Wat op de gsm staat, is nooit een beslissing.
- **US-46 AC-5:** _(nieuw in versie 3.1, gewijzigd in versie 3.2)_
  **Gegeven** kantoor heeft de taak aan een collega gegeven, teruggezet naar Open of geannuleerd terwijl ik ze offline oppikte
  **Wanneer** mijn gsm de oppikking doorstuurt
  **Dan** weigert de server ze (de taak is niet meer van mij of niet meer uit te voeren), zie ik bv. "Niet aanvaard: deze taak is intussen aan iemand anders gegeven. Bel kantoor." of "... is geannuleerd door kantoor.", en verdwijnt de taak daarna van mijn gsm (US-41 AC-2), tenzij ik ze ook al offline afmeldde (dan AC-6 of AC-7).
- **US-46 AC-6:** _(nieuw in versie 3.1, gewijzigd in versie 3.3)_
  **Gegeven** kantoor heeft de taak, terwijl ik ze offline afmeldde, aan een collega gegeven, teruggezet naar Open, of **teruggezet van Opgepikt naar Toegewezen** (bv. klant niet thuis; ook als de taak bij mij blijft, ontwerp `resetTask`, A21)
  **Wanneer** mijn gsm de afmelding doorstuurt
  **Dan** wordt de afmelding niet automatisch aanvaard (A46 (2), KO-5), want kantoor heeft intussen beslist dat het werk niet (zo) gebeurde; de server bewaart ze als **geweigerde afmelding** met mijn uren, notities en het tijdstip op mijn gsm, kantoor ziet ze bij de taak (US-47 AC-4) en beslist, en ik zie op mijn gsm dat ze niet aanvaard is, met mijn uren erbij, tot de volgende synchronisatie na de beslissing van kantoor.
- **US-46 AC-7:** _(nieuw in versie 3.1, gewijzigd in versie 3.2)_
  **Gegeven** kantoor heeft de taak geannuleerd terwijl ik ze offline oppikte en afmeldde (annuleren kan enkel zolang de taak op de server Open of Toegewezen staat, ontwerp `cancelTask`; dat is zo als mijn oppikking nog niet doorgestuurd is)
  **Wanneer** mijn gsm de handelingen doorstuurt
  **Dan** weigert de server ze; de afmelding met uren wordt, zoals in AC-6, als geweigerde afmelding bewaard en aan kantoor getoond, want er kan werk gedaan zijn dat gefactureerd moet worden.
- **US-46 AC-8:** _(nieuw in versie 3.2)_
  **Gegeven** een handeling die meer dan 7 dagen geleden op de gsm gedaan werd, of die gedaan werd vóór mijn huidige aanmelding (in een vorige sessie)
  **Wanneer** ze bij de server aankomt
  **Dan** aanvaardt de server ze niet en bewaart hij er niets van; de gsm toont wat niet doorgestuurd werd, zoals in US-43 AC-2 (A49).
- **US-46 AC-9:** _(nieuw in versie 3.2)_
  **Gegeven** een handeling die de server al verwerkt heeft (zelfde idempotentiesleutel, KO-12)
  **Wanneer** ze opnieuw aankomt (bv. na een onderbroken verbinding, of omdat iemand ze opnieuw afspeelt)
  **Dan** verandert er niets meer: de server geeft hetzelfde antwoord als de eerste keer en voert de handeling geen tweede keer uit (zoals US-44 AC-6).
- **US-46 AC-10:** _(nieuw in versie 3.2, gewijzigd in versie 3.3)_
  **Gegeven** een doorgestuurde handeling met het tijdstip dat mijn gsm opgaf
  **Wanneer** de server ze ontvangt
  **Dan** controleert hij, met een **marge van 5 minuten** voor een klok die wat voor- of achterloopt (A56), dat dit tijdstip niet later ligt dan het moment van ontvangst, niet vroeger dan mijn aanmelding, en bij een afmelding niet vroeger dan het oppikken. Klopt het niet, dan wordt de handeling niet automatisch aanvaard: een afmelding wordt als geweigerde afmelding aan kantoor getoond met de reden "tijdstip van de gsm onbetrouwbaar", een oppikking wordt geweigerd en ik zie waarom (A50).
- **US-46 AC-11:** _(nieuw in versie 3.3)_
  **Gegeven** mijn offline oppikking werd geweigerd omdat het tijdstip niet klopte (AC-10), en ik meldde dezelfde taak daarna ook offline af
  **Wanneer** de server de afmelding ontvangt
  **Dan** staat de taak op de server nog op Toegewezen, dus kan de afmelding niet aanvaard worden; ze wordt als geweigerde afmelding bewaard met de reden "oppikking niet aanvaard (tijdstip van de gsm onbetrouwbaar)", met mijn uren en notities, en kantoor beslist (US-47 AC-4). Mijn uren gaan dus niet verloren (KO-7), en ik zie op mijn gsm dat beide handelingen niet aanvaard zijn.

### US-47 Kantoor ziet wat offline gebeurde (Must) _nieuw, gewijzigd in versie 3.1_

**Status:** Gepland (issue #250).

**Als** backoffice-medewerker **wil ik** zien dat een taak offline opgepikt of afgemeld werd, en wanneer **zodat** ik de uren en de facturatie juist kan opvolgen.
Bron: afgeleid; uren dienen voor de facturatie (tweede gesprek, 23/11/2026). _Gewijzigd in versie 3.1:_ van Should naar **Must**, omdat offline handelen in scope is (V41, antwoorden offline) en kantoor de geweigerde afmeldingen moet zien (US-46).

- **US-47 AC-1:**
  **Gegeven** een taak die offline afgemeld werd
  **Wanneer** ik ze in het taakdetail open
  **Dan** zie ik in de tijdlijn dat de afmelding offline gebeurde, met het tijdstip op de gsm van de technieker en het tijdstip waarop de toepassing ze ontving.
- **US-47 AC-2:**
  **Gegeven** een taak die op 30/11 offline afgemeld werd en pas op 01/12 ontvangen
  **Wanneer** ik de afgewerkte taken van november exporteer
  **Dan** volgt de export de regel uit V53 (voorstel A50: de datum op de gsm, 30/11, als die de controle van US-46 AC-10 doorstond; de datum van ontvangst staat er ook bij).
- **US-47 AC-3:**
  **Gegeven** een offline handeling werd aanvaard of geweigerd
  **Wanneer** iemand achteraf het auditlogboek nakijkt (ADR-0007)
  **Dan** staat er een gebeurtenis met het tijdstip van ontvangst, met de aanduiding dat het om een offline handeling ging en het tijdstip dat de gsm opgaf, zonder extra persoonsgegevens.
- **US-47 AC-4:** _(nieuw in versie 3.1)_
  **Gegeven** een geweigerde offline afmelding (US-46 AC-6, AC-7 of AC-10; niet bij een uitgeschakeld account of een te oude handeling, US-46 AC-3 en AC-8)
  **Wanneer** ik het takenoverzicht of het taakdetail open
  **Dan** zie ik dat er een geweigerde afmelding is, van welke technieker, met zijn uren, notities en het tijdstip op zijn gsm, en kan ik ze verwerken: de uren overnemen bij de taak of ze afwijzen met een reden. Wat ik kies, staat in het auditlogboek. _(Versie 3.4: de regel ligt vast, kantoor beslist (A46, V48); hoe het verwerken er op het scherm uitziet, bepaalt het ontwerp, hoofdstuk 14 punt 5.)_

### US-48 De toepassing als app op het beginscherm zetten (Must) _nieuw, gewijzigd in versie 3.1 en 3.4_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** de toepassing als icoon op het beginscherm van mijn gsm zetten **zodat** ik ze snel open, ook zonder verbinding.
Bron: Jurgen spreekt van "de app-versie" (21/12/2026) en antwoordde op V49 "De app zou beide moeten kunnen ondersteunen" (antwoorden offline). _Gewijzigd in versie 3.1:_ van Could naar **Should**, omdat de toepassing ook iPhones moet ondersteunen (V49). Volgens het technisch vooronderzoek van 21/12/2026 kan Safari op een iPhone bewaarde gegevens wissen als de website een week niet gebruikt wordt, en is een app op het beginscherm de betrouwbaarste vorm (hoofdstuk 14, punt 1). _Gewijzigd in versie 3.4:_ op V58a antwoordde Jurgen "Geen echte app in de stores. Verplicht op beginscherm is ok." (antwoorden offline, 19:39). Het gaat dus om de **webtoepassing op het beginscherm**, niet om een app uit de App Store of Play Store. Omdat de plaatsing op het beginscherm op een iPhone nodig is om offline te werken, en offline werken Must is (US-40 tot US-47, US-49), wordt deze story **Must**. Op Android blijft het beginscherm aanbevolen, niet verplicht (A52).

- **US-48 AC-1:**
  **Gegeven** ik open de toepassing in de browser van mijn gsm
  **Wanneer** ik via de browser kies om ze op het beginscherm te zetten
  **Dan** staat er een icoon met de naam van de toepassing op mijn beginscherm, en opent de toepassing van daaruit zonder adresbalk.
- **US-48 AC-2:**
  **Gegeven** de toepassing staat op mijn beginscherm en ik ben offline
  **Wanneer** ik het icoon aantik
  **Dan** werkt het raadplegen zoals in US-40, en het oppikken en afmelden zoals in US-44 en US-45.
- **US-48 AC-3:** _(nieuw in versie 3.1, gewijzigd in versie 3.4)_
  **Gegeven** ik gebruik een iPhone en open de toepassing in Safari
  **Wanneer** de toepassing nog niet op mijn beginscherm staat
  **Dan** zie ik een korte uitleg dat ik ze op het beginscherm moet zetten om zonder verbinding te kunnen werken, hoe ik dat doe, en dat ik daarna in de app op het beginscherm opnieuw moet aanmelden (V58a).
- **US-48 AC-4:** _(nieuw in versie 3.4)_
  **Gegeven** ik gebruik een iPhone en werk in Safari, niet vanuit de app op het beginscherm
  **Wanneer** ik de toepassing gebruik
  **Dan** belooft de toepassing daar geen offline werken: met verbinding werkt ze zoals vandaag, en de uitleg van AC-3 blijft bereikbaar. Offline raadplegen, oppikken en afmelden (US-40, US-44, US-45) gelden op een iPhone vanuit de app op het beginscherm (V58a: "Verplicht op beginscherm is ok."; A52).

### US-49 Zien wat nog niet doorgestuurd is (Must) _nieuw in versie 3.1_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** altijd zien welke van mijn handelingen nog niet doorgestuurd zijn, en of ze aanvaard of geweigerd werden **zodat** ik weet of kantoor mijn oppikken en afmelden al heeft, en ik niet vergeet verbinding te maken.
Bron: **afgeleid**, met KO-7 ("niets gaat stil verloren") als grond: als handelingen later doorgestuurd worden (V41, antwoorden offline), moet de technieker kunnen zien wat nog niet bij kantoor is. Jurgen schreef dit niet zelf.

- **US-49 AC-1:**
  **Gegeven** ik heb offline twee handelingen gedaan
  **Wanneer** ik Mijn taken bekijk, met of zonder verbinding
  **Dan** zie ik bovenaan in tekst hoeveel handelingen nog niet doorgestuurd zijn (bv. "2 nog niet doorgestuurd"), en bij elke betrokken taak welke handeling het is.
- **US-49 AC-2:**
  **Gegeven** er staan handelingen klaar om door te sturen
  **Wanneer** ik de teller aantik
  **Dan** zie ik per handeling: de taak (klantnaam, datum), soort (oppikken of afmelden), bij afmelden de uren, het tijdstip waarop ik het deed, en de stand: "Wacht op verbinding", "Doorgestuurd" of "Niet aanvaard" met de reden.
- **US-49 AC-3:**
  **Gegeven** alle handelingen zijn aanvaard
  **Wanneer** ik Mijn taken bekijk
  **Dan** verdwijnt de teller, en zie ik eenmalig dat alles doorgestuurd is; een schermlezer leest dat voor zonder dat de focus verspringt (KO-8).
- **US-49 AC-4:**
  **Gegeven** ik heb verbinding en er staan handelingen klaar
  **Wanneer** het automatisch doorsturen mislukt (bv. zwak bereik)
  **Dan** blijven ze staan als "Wacht op verbinding", probeert de toepassing het later opnieuw, en kan ik zelf op "Nu doorsturen" tikken.
- **US-49 AC-5:**
  **Gegeven** ik gebruik een iPhone (A52)
  **Wanneer** er handelingen klaarstaan
  **Dan** zie ik bij de teller dat ze enkel doorgestuurd worden terwijl de toepassing open is (bv. "Open de app als je weer bereik hebt").
- **US-49 AC-6:**
  **Gegeven** een handeling werd niet aanvaard
  **Wanneer** ik ze bekijk
  **Dan** blijft ze zichtbaar met mijn ingevulde uren en notities tot kantoor ze verwerkt heeft (US-47 AC-4), maar hoogstens 7 dagen na het moment waarop ik ze deed (A49); ik kan ze niet zelf opnieuw indienen of wijzigen.
- **US-49 AC-7:** _(nieuw in versie 3.2)_
  **Gegeven** een handeling staat bijna 7 dagen op mijn gsm, of mijn aanmelding verloopt binnen 24 uur (A55)
  **Wanneer** ik het overzicht bekijk
  **Dan** zie ik bij die handeling tot wanneer ze nog doorgestuurd kan worden (zoals US-44 AC-8; drempel van 24 uur: A55).

---

## 8. Gegevens

Functionele beschrijving, geen databaseontwerp.

### Taak

| Veld                               | Toelichting                                                      | Bron                                                                                                        |
| ---------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Omschrijving / instructies         | Wat er gedaan moet worden (bv. nazicht, onderhoud)               | Eerste gesprek; soort werk: tweede gesprek                                                                  |
| Locatie                            | Adres waar het werk gebeurt                                      | Eerste gesprek                                                                                              |
| Klant                              | Voor wie het werk is                                             | Eerste gesprek                                                                                              |
| Geplande datum en startuur         | Wanneer de taak moet gebeuren; verplicht                         | "in uren gepland", tweede gesprek; invulling: A22                                                           |
| Geschatte duur                     | In uren; niet verplicht                                          | A22                                                                                                         |
| Toegewezen technieker              | Precies één technieker                                           | Eerste en tweede gesprek ("geen teams")                                                                     |
| Status                             | Open, Toegewezen, Opgepikt, Afgewerkt, Gefactureerd, Geannuleerd | Opgepikt: tweede gesprek; Gefactureerd: A20; Geannuleerd: ontwerp, voorstel P2 (_toegevoegd in versie 3.2_) |
| Opgepikt op                        | Tijdstip van oppikken (automatisch)                              | Tweede gesprek; tijdstip bewaren: A16                                                                       |
| Gefactureerd op, gefactureerd door | Bij status Gefactureerd                                          | A20                                                                                                         |
| Aangemaakt door, aangemaakt op     | Voor opvolging                                                   | Aanname                                                                                                     |

### Afmelding (hoort bij één taak)

| Veld                                                    | Toelichting                                                | Bron                                     |
| ------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------- |
| Gewerkte uren                                           | Duur in uren, per kwartier, zonder verplaatsing; verplicht | Eerste en tweede gesprek; vorm: A16, A17 |
| Notities                                                | Vrije tekst, niet verplicht                                | Eerste gesprek                           |
| Afgemeld door, afgemeld op                              | Wie en wanneer (automatisch)                               | Aanname                                  |
| Gecorrigeerde uren                                      | Enkel als de backoffice de uren aanpaste                   | A19                                      |
| Reden van correctie, gecorrigeerd door, gecorrigeerd op | Bij een correctie                                          | A19                                      |

Het veld "gedaan ja/nee" uit versie 1 is vervallen: afmelden betekent altijd dat de taak gedaan is,
want een taak raakt in één keer af (tweede gesprek).

### Klant

| Veld             | Toelichting                                               | Bron                                 |
| ---------------- | --------------------------------------------------------- | ------------------------------------ |
| Naam             | Persoon of bedrijf                                        | "klant informatie", eerste gesprek   |
| Adres            | Standaard werklocatie                                     | Aanname                              |
| Telefoon, e-mail | Om contact op te nemen, bv. als de technieker onderweg is | Aanname; welke gegevens precies: V11 |
| Opmerkingen      | Bv. "sleutel bij buren"                                   | Aanname                              |

Gegevens over de airco-toestellen zelf (merk, type, plaats) zitten niet in de eerste versie (V19).

### Gebruiker

| Veld              | Toelichting                                               |
| ----------------- | --------------------------------------------------------- |
| Naam, e-mailadres | Om aan te melden                                          |
| Rol               | Backoffice (ook voor de zaakvoerder, A15) of technieker   |
| Actief ja/nee     | Uitgeschakelde gebruikers kunnen zich niet meer aanmelden |

### Relaties

- Een **klant** heeft nul of meer **taken**.
- Een **taak** hoort bij precies één **klant** en is toegewezen aan hoogstens één **technieker** (geen teams, tweede gesprek).
- Een **taak** heeft hoogstens één **afmelding** (in één keer af, tweede gesprek).
- _Nieuw in versie 3.2:_ een **taak** heeft nul of meer **geweigerde afmeldingen** (US-46 AC-6, AC-7, AC-10); elke geweigerde afmelding hoort bij precies één taak en één technieker.
- Een taak wordt nooit verwijderd, enkel geannuleerd (ontwerp `docs/design/taakplanning.md`: "niets wordt in de eerste versie verwijderd").

### Bewaarde gegevens op de gsm (_nieuw in versie 3_)

Een kopie om te lezen, per gebruiker en per toestel. De gegevens op de server blijven de enige echte bron.

| Wat                                                                      | Toelichting                                                                                                                                                                                                                                                                                                                                                                                                                                            | Bron                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| Eigen taken van vandaag (_gewijzigd in versie 3.1_)                      | Taken van deze technieker met geplande datum vandaag (Toegewezen of Opgepikt), plus zijn taken die al opgepikt zijn; met de velden van het taakdetail                                                                                                                                                                                                                                                                                                  | V42 (antwoorden offline); A40, A41 |
| Klantgegevens bij die taken                                              | Naam, adres (werklocatie), telefoon, opmerkingen; enkel van klanten van die taken; geen historiek                                                                                                                                                                                                                                                                                                                                                      | V43 (antwoorden offline); A41      |
| Tijdstip van de laatste geslaagde synchronisatie                         | Om te tonen hoe oud de gegevens zijn                                                                                                                                                                                                                                                                                                                                                                                                                   | US-42                              |
| Van welk account de gegevens zijn                                        | Het aangemelde account; na uitloggen staan er geen gegevens van dat account meer (_gewijzigd in versie 3.2_)                                                                                                                                                                                                                                                                                                                                           | US-43 AC-1, AC-6                   |
| Wanneer de gegevens ten laatste vervallen                                | Volgt uit het aanmeldmoment (7 dagen, ADR-0008)                                                                                                                                                                                                                                                                                                                                                                                                        | A43                                |
| Nog niet doorgestuurde handelingen (_gewijzigd in versie 3.1_: in scope) | Soort (oppikken of afmelden), taak, uren, notities, tijdstip op de gsm, de versie van de taak die de technieker toen zag, een unieke sleutel (idempotentiesleutel, KO-12), de aanmelding waarin ze gedaan werd, en de stand (wacht, doorgestuurd, niet aanvaard met reden); altijd van één account; hoogstens 7 dagen bewaard (_gewijzigd in versie 3.2_, A49). Wie de handeling deed, bepaalt de server uit de sessie, niet uit deze gegevens (KO-5). | US-44, US-45, US-46, US-49         |

**Niet op de gsm**: taken van collega's, taken voor morgen of later, de tab "Afgewerkt" (A40), de klantenlijst, historiek van vorige bezoeken, exports, wachtwoorden.

_Gewijzigd in versie 3.1_ (offline handelen is in scope): de **taak** (oppikken) en de **afmelding** krijgen er velden bij:

| Veld                   | Toelichting                                                                            | Bron                   |
| ---------------------- | -------------------------------------------------------------------------------------- | ---------------------- |
| Offline gedaan ja/nee  | Of de handeling zonder verbinding gebeurde                                             | US-47                  |
| Tijdstip op de gsm     | Wanneer de technieker het deed, volgens de klok van zijn gsm (niet gegarandeerd juist) | US-44 AC-7, US-45 AC-3 |
| Tijdstip van ontvangst | Wanneer de toepassing het ontving (klok van de server)                                 | US-47                  |

### Geweigerde afmelding (_nieuw in versie 3.1_, hoort bij één taak)

Een offline afmelding die de server niet automatisch aanvaardde (US-46 AC-6, AC-7, AC-10). Ze wordt bewaard zodat er geen uren verloren gaan (KO-7).
_Versie 3.2:_ een handeling van een uitgeschakeld account, van een vorige aanmelding, ouder dan 7 dagen of al verwerkt, wordt **niet** als geweigerde afmelding bewaard (US-46 AC-3, AC-8, AC-9; V50).

| Veld                                   | Toelichting                                                               | Bron       |
| -------------------------------------- | ------------------------------------------------------------------------- | ---------- |
| Technieker                             | De aangemelde gebruiker van de sessie die de afmelding doorstuurde (KO-5) | US-46      |
| Gewerkte uren, notities                | Zoals ingevuld op de gsm                                                  | US-46 AC-6 |
| Tijdstip op de gsm, tijdstip ontvangst | Zie hierboven                                                             | US-47      |
| Reden van weigering                    | Bv. aan collega gegeven, teruggezet, geannuleerd, tijdstip onbetrouwbaar  | US-46      |
| Verwerkt door, verwerkt op, beslissing | Uren overgenomen of afgewezen, met reden (V48)                            | US-47 AC-4 |

### Persoonsgegevens op de gsm (_nieuw in versie 3_)

- Op de gsm staan voortaan **klantgegevens** (naam, adres, telefoon, opmerkingen zoals "sleutel bij de buren"). Bij particulieren zijn dat persoonsgegevens, en een opmerking als "sleutel bij de buren" is bij verlies van de gsm extra gevoelig.
- Daarom: zo weinig mogelijk bewaren (enkel de taken van vandaag en de gegevens die nodig zijn voor het werk, V42 en V43), zo kort mogelijk (hoogstens 7 dagen, V44; ook voor nog niet doorgestuurde handelingen, A49), wissen bij uitloggen (V45), verlopen sessie en uitgeschakeld account (US-43), en per account gescheiden (US-43 AC-6, AC-7).
- Een verloren of gestolen gsm met klantgegevens kan een **datalek** zijn dat de klant (verwerkingsverantwoordelijke) moet beoordelen. _Beslist in versie 3.1:_ Jurgen antwoordde op V45 "Gewoon dezelfde aanpak als voor offline toegevoegd werd". Op de vraag van Claude (16:29) of dat betekent "geen extra maatregelen of procedure bij een verloren gsm; alleen het wissen bij uitloggen komt erbij", antwoordde hij "Klopt" (antwoorden offline).
- _Nieuw in versie 3.1:_ **privégsm** (V46, antwoorden offline). Staan klantgegevens tijdelijk op de privégsm van een technieker, dan heeft de klant geen toestelbeheer over die gsm en kan hij ze niet op afstand wissen; enkel de wisregels van de toepassing (US-43) beperken het risico. De toepassing mag op een privégsm ook niets van de technieker zelf verzamelen buiten wat ze nu al registreert (US-43 AC-8). Dat de technieker met een privégsm tijdelijk klantgegevens op zijn toestel heeft, hoort in de privacydocumentatie (issue #88) en in de informatie aan de techniekers (zoals V14).
- _Nieuw in versie 3.1, gewijzigd in versie 3.2:_ **gedeelde toestellen** (V46, antwoorden offline). Na het uitloggen van een account zijn diens gegevens en nog niet doorgestuurde handelingen niet meer zichtbaar voor een ander account (US-43 AC-6, AC-7). Een ander account kan zich pas aanmelden na uitloggen, en uitloggen wist alle lokale gegevens (US-43 AC-7). Zolang een account aangemeld blijft, ziet wie de gsm vasthoudt wel diens taken; er komt geen automatisch afmelden (_gewijzigd in versie 3.4_, V57): een aanvaard restrisico (A51, KO-4).
- De bewaring op het toestel moet in de privacydocumentatie van de klant (issue #88) staan: welke gegevens, hoe lang, en hoe ze gewist worden.
- Bevat het toestel offline handelingen (US-44, US-45), dan zijn de tijdstippen van oppikken en afmelden persoonsgegevens van de technieker (zoals in versie 2, V14).

### Persoonsgegevens en GDPR

- Klantgegevens (naam, adres, telefoon, e-mail) zijn **persoonsgegevens** als het om particulieren gaat. We bewaren enkel wat nodig is om de taak uit te voeren en te factureren.
- Gegevens van techniekers zijn ook persoonsgegevens: naam, e-mail, gewerkte uren en de tijdstippen van oppikken en afmelden. Die tijdstippen tonen wanneer iemand vertrekt en klaar is. De klant moet de techniekers informeren dat dit geregistreerd wordt en waarvoor (facturatie, tweede gesprek; zie V14).
- Omdat de uren voor de facturatie dienen, moeten afgewerkte taken waarschijnlijk minstens zo lang bewaard worden als de boekhouding vraagt. De klant beslist de bewaartermijn (V15).
- Data wordt in de EU bewaard (volgens de technologiekeuzes van het project).

---

## 9. Koppelingen

In de gesprekken wordt **geen koppeling** gevraagd. Wel worden de uren gebruikt voor de facturatie
(tweede gesprek, 23/11/2026). Het facturatieprogramma is niet gekend (V12).

**Eerste versie** (A18): geen koppeling, wel een **export naar Excel** van de afgewerkte taken per periode (US-13).

| Tool                                     | Richting                | Eerste versie                                 | Later                                                        |
| ---------------------------------------- | ----------------------- | --------------------------------------------- | ------------------------------------------------------------ |
| Boekhoud- of facturatieprogramma         | Toepassing → facturatie | Export naar Excel, de backoffice neemt over   | Rechtstreekse koppeling, afhankelijk van het programma (V12) |
| Loonadministratie / sociaal secretariaat | Toepassing → lonen      | Niet                                          | Na te vragen                                                 |
| Agenda (Google, Outlook)                 | Toepassing → agenda     | Niet                                          | Na te vragen                                                 |
| E-mail                                   | Toepassing → technieker | Enkel de uitnodiging om aan te melden (US-08) | Melding bij een nieuwe taak (V10)                            |

_Versie 3:_ offline raadplegen voegt **geen koppeling met een andere tool** toe. De synchronisatie gebeurt enkel tussen
de gsm van de technieker en de eigen toepassing, in **twee richtingen** (_gewijzigd in versie 3.1_): toepassing → gsm
(taken van vandaag) en gsm → toepassing (offline oppikken en afmelden, US-44, US-45).

---

## 10. Niet in scope (eerste versie)

Voorstel; de klant kan items naar voren halen.

- Rechtstreekse koppeling met boekhouding, facturatie, loonadministratie of agenda (wel een export naar Excel).
- Facturen of offertes opmaken in de toepassing.
- Verplaatsingstijd of kilometers registreren (A16; V9).
- Gegevens over airco-toestellen per klant, wettelijke attesten of logboeken (V19).
- Terugkerende taken, bv. automatisch jaarlijks onderhoud plannen. Is voor een aircobedrijf mogelijk interessant voor een volgende versie.
- Materiaal- of voorraadbeheer (gebruikte onderdelen, koelmiddel).
- Handtekening van de klant bij afmelding.
- Kalenderweergave met slepen, routeplanning.
- ~~Werken zonder internetverbinding (offline).~~ _Gewijzigd in versie 3:_ het **offline raadplegen** van de eigen taken door de technieker valt nu **in scope** (US-40 tot US-43; wijziging van Jurgen, 21/12/2026; vroeger bewust uitgesteld, issue #60). _Gewijzigd in versie 3.1:_ ook offline **oppikken en afmelden**, met later doorsturen, valt **in scope** (US-44 tot US-47 en US-49, Must; Jurgen: "Ook oppikken en afmelden", antwoorden offline, bij V41). **Buiten scope blijven**:
  - ~~offline oppikken en afmelden~~ (_vervallen in versie 3.1_, nu in scope);
  - offline werken voor de **backoffice** (taken aanmaken, overzicht, uren corrigeren, geweigerde afmeldingen verwerken, export) (A44);
  - taken voor **morgen of later**, de tab **"Afgewerkt"**, historiek van vorige bezoeken, taken van collega's en de klantenlijst offline (V42, V43, antwoorden offline; A40);
  - offline werken langer dan **7 dagen** zonder verbinding, ook voor nog niet doorgestuurde handelingen (V44, antwoorden offline; A49);
  - handelingen aanvaarden van een **uitgeschakeld account** (beslist, V50: "Akkoord", antwoorden offline, 19:39);
  - **automatisch afmelden** na een tijd zonder gebruik (V57, A51; _nieuw in versie 3.4_);
  - andere handelingen offline dan oppikken en afmelden (bv. een taak teruggeven of iets aan een taak wijzigen: dat kan de technieker ook online niet);
  - automatisch samenvoegen bij een conflict: de server weigert, en kantoor beslist (US-46, A46);
  - **bijkomende maatregelen bij een verloren of gestolen gsm** (wissen op afstand, verplichte schermvergrendeling, toestelbeheer): beslist door Jurgen, antwoorden offline, 16:29 (V45);
  - **foto's** offline (US-10 blijft Could en is niet gebouwd);
  - **kaarten** offline: het adres opent de kaarten-app van de gsm; of die zonder internet werkt, valt buiten de toepassing;
  - **geen app in de App Store of de Play Store** (_beslist in versie 3.4_, V58a: "Geen echte app in de stores."; A47). US-48 gaat enkel over de webtoepassing als icoon op het beginscherm;
  - doorsturen op de achtergrond terwijl de toepassing gesloten is: op een iPhone gebeurt dat enkel als de toepassing open is (A52);
  - een melding (pushbericht) aan de technieker als kantoor een taak wijzigt terwijl hij offline is (zie ook "Meldingen per sms of pushbericht").
- Klanten die zelf taken aanvragen of de status opvolgen.
- Meldingen per sms of pushbericht.
- Foto's bij afmelding (US-10, Could).

---

## 11. Aannames

### Aannames uit versie 1

| #   | Aanname                                                   | Status na tweede gesprek                                                                   |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| A1  | De gesprekspartner is de zaakvoerder.                     | Blijft een aanname.                                                                        |
| A2  | Taken zijn werk bij klanten op locatie.                   | **Bevestigd**: nazicht en onderhoud van aircos, er wordt naartoe gereden (tweede gesprek). |
| A3  | Eenzelfde klant komt bij meerdere taken terug.            | Blijft een aanname. Wordt waarschijnlijker door het soort werk (onderhoud).                |
| A4  | Techniekers gebruiken de toepassing op hun gsm, onderweg. | Blijft een aanname (V17).                                                                  |
| A5  | Er zijn twee rollen: backoffice en technieker.            | Blijft een aanname; aangevuld door A15.                                                    |
| A6  | Drie statussen volstaan.                                  | **Vervangen**: vijf statussen, met Opgepikt (tweede gesprek) en Gefactureerd (A20).        |
| A7  | De backoffice moet een toewijzing kunnen wijzigen.        | Blijft een aanname.                                                                        |
| A8  | Eén taak, één technieker, één bezoek.                     | **Bevestigd**: geen teams, taak raakt in één keer af (tweede gesprek).                     |
| A9  | Gewerkte tijd als duur, niet als begin- en einduur.       | **Deels bevestigd**: "in uren geregistreerd" (tweede gesprek); uitgewerkt in A17.          |
| A10 | Geen bestaande gegevens over te zetten.                   | Blijft een aanname (V16).                                                                  |
| A11 | Klein aantal gebruikers.                                  | Uitgewerkt in A12.                                                                         |

### Nieuwe aannames (vervangen de vroegere blokkerende vragen)

| #   | Aanname (bescheiden keuze om het ontwerp te kunnen starten)                                                                                                                                                                                                                                | Vervangt vraag         | Nog te bevestigen via |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- | --------------------- |
| A12 | Er zijn **één backoffice-medewerker, de zaakvoerder en minder dan 10 techniekers**. Lijsten en overzichten moeten niet op honderden gebruikers voorzien zijn.                                                                                                                              | V1                     | V1                    |
| A13 | De papieren bon bevat wat in het eerste gesprek staat (instructies, locatie, klant) en wordt door de technieker aangevuld met uren en opmerkingen. De toepassing vervangt de bon volledig. Oude bonnen worden niet overgenomen.                                                            | V3, V4                 | V3, V16               |
| A14 | **Verplichte velden bij een taak**: klant (naam), locatie (adres), instructies, datum en startuur. Niet verplicht: geschatte duur, telefoon, e-mail, opmerkingen. Een technieker is verplicht voor de status Toegewezen.                                                                   | V5                     | V5                    |
| A15 | De **zaakvoerder heeft dezelfde rechten als de backoffice-medewerker** en vervangt die bij afwezigheid. Beiden kunnen techniekers toevoegen en uitschakelen. Er is geen aparte beheerdersrol.                                                                                              | V6                     | V6                    |
| A16 | De **gewerkte uren zijn de tijd bij de klant, zonder verplaatsing**. Verplaatsing wordt in de eerste versie niet geregistreerd of gefactureerd via de toepassing. De tijdstippen van oppikken en afmelden worden automatisch bewaard ter info, maar niet gebruikt om de uren te berekenen. | V9                     | V9                    |
| A17 | De technieker vult de gewerkte uren **zelf in als duur, per kwartier** (0u15, 0u30, ...). In de export staan de uren als decimaal getal (1u30 = 1,5).                                                                                                                                      | V9                     | V20                   |
| A18 | Er is **geen koppeling met een boekhoud- of facturatieprogramma**. De backoffice krijgt een export naar Excel van de afgewerkte taken per periode en factureert in het eigen programma.                                                                                                    | V12                    | V12                   |
| A19 | **Enkel de backoffice (en de zaakvoerder) mag de uren na afmelding corrigeren**, met een verplichte reden, zolang de taak niet gefactureerd is. De oorspronkelijke uren van de technieker blijven zichtbaar. De technieker kan na afmelden niets meer wijzigen.                            | Nieuw (facturatie)     | V21                   |
| A20 | Er is een status **Gefactureerd**, die de backoffice zelf zet. Daarna zijn de uren vergrendeld. Zo wordt er niets dubbel of niet gefactureerd.                                                                                                                                             | Nieuw (facturatie)     | V22                   |
| A21 | Er is **geen status "Niet afgewerkt"**. Lukt een taak uitzonderlijk niet (bv. klant niet thuis), dan belt de technieker naar kantoor en zet de backoffice de taak terug op Toegewezen. Oppikken is verplicht vóór afmelden, en een technieker kan het oppikken niet zelf ongedaan maken.   | V9 (deels), V8         | V23                   |
| A22 | "**In uren gepland**" betekent: een taak krijgt een datum en een startuur, en eventueel een geschatte duur in uren.                                                                                                                                                                        | Nieuw (tweede gesprek) | V24                   |

### Nieuwe aannames in versie 3 (offline)

A4 ("techniekers gebruiken de toepassing op hun gsm, onderweg") wordt door de wijziging van Jurgen waarschijnlijker,
maar blijft een aanname (V17).

| #   | Aanname (bescheiden keuze om de analyse rond te krijgen)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Nog te bevestigen via                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| A40 | _Gewijzigd in versie 3.1_ (Jurgen: "Enkel vandaag", antwoorden offline, bij V42). **Welke taken offline**: de eigen taken met geplande datum **vandaag** (status Toegewezen of Opgepikt), **plus** de eigen taken die al opgepikt zijn maar nog niet afgemeld, ook van een vorige dag, zodat de technieker die nog kan afmelden. "Vandaag" is de kalenderdag van de laatste synchronisatie. Taken voor morgen of later en de tab "Afgewerkt" zijn offline niet beschikbaar. _Vroeger: alle taken uit "Te doen", zonder datumgrens._                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | V56                                     |
| A41 | _Bevestigd in versie 3.1_ (Jurgen: "Alle gegevens die nodig zijn om het werk te kunnen uitvoeren", antwoorden offline, bij V43). **Welke gegevens offline**: de **minimale set die nodig is om het werk uit te voeren**, namelijk wat het taakdetail van de technieker vandaag toont (taaknummer, status, klantnaam, soort werk, datum en startuur, geschatte duur, adres, telefoon, opmerkingen, instructies), plus wat nodig is om offline op te pikken en af te melden (de versie van de taak). Geen historiek van vorige bezoeken: het taakdetail toont die vandaag ook niet, dus ze is niet nodig.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | (bevestigd)                             |
| A42 | Wie offline raadpleegt, moet **zien dat hij offline is en hoe oud de gegevens zijn**; anders rijdt hij mogelijk naar een afspraak die intussen verplaatst of geannuleerd is. Niet letterlijk gevraagd, wel nodig om het raadplegen veilig te maken.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | V47                                     |
| A43 | _Bevestigd in versie 3.1_ (Jurgen: "7 dagen is ruim voldoende; in principe is offline slechts kortstondig nodig", antwoorden offline, bij V44; wissen bij uitloggen: "Klopt" op de interpretatie van V45, 16:29). **Bewaartermijn op de gsm**: hoogstens zolang de aanmelding geldig is, dus ten laatste 7 dagen na het aanmelden (ADR-0008). Gewist bij uitloggen, bij een verlopen sessie, bij een uitgeschakeld account (bij het volgende contact) en per taak zodra die niet meer van de technieker is. Wat met nog niet doorgestuurde handelingen: A48, A49 (ook hoogstens 7 dagen). _Versie 3.4:_ ook het uitschakelen is bevestigd ("Akkoord" op V50, antwoorden offline, 19:39).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | (bevestigd, V50)                        |
| A44 | _Deels bevestigd in versie 3.1:_ Jurgen: "we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)" (antwoorden offline, bij V42). Enkel de **technieker** werkt offline. De backoffice werkt op kantoor, met verbinding.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | V40                                     |
| A45 | ~~**Eerste stap = enkel raadplegen.**~~ _Vervallen in versie 3.1:_ Jurgen wil ook offline oppikken en afmelden ("Ook oppikken en afmelden", antwoorden offline, bij V41).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | (vervallen)                             |
| A46 | **Beslissing** (_versie 3.4_: Jurgen antwoordde "Akkoord" op V48, antwoorden offline, 19:39). **Conflictregel bij offline oppikken en afmelden** (_gewijzigd in versie 3.1, 3.2 en 3.3_: geldt nu altijd, want US-44 en US-45 zijn Must). (1) Is de taak nog aan dezelfde technieker toegewezen, dan wordt een oppikking aanvaard; een afmelding wordt aanvaard als de taak op de server **nog Opgepikt** is (ook door een offline oppikking die net aanvaard werd), zelfs als kantoor intussen datum, startuur, adres, instructies of de klantgegevens wijzigde: het werk is gedaan of bezig. (2) Is ze aan een collega gegeven, teruggezet naar Open, of **teruggezet van Opgepikt naar Toegewezen** (bv. klant niet thuis; ook als de taak bij dezelfde technieker blijft, ontwerp `resetTask`, A21), dan wordt een afmelding **niet automatisch aanvaard**: ze wordt als geweigerde afmelding bewaard, kantoor ziet de ingevulde uren en **beslist** (US-46 AC-6, KO-5). Een oppikking wordt geweigerd als de taak bij een collega of op Open staat; staat ze na het terugzetten weer op Toegewezen bij dezelfde technieker, dan is een latere offline oppikking gewoon een nieuwe oppikking volgens (1). (3) Is ze geannuleerd (kan enkel zolang ze op de server nog niet opgepikt is, ontwerp `cancelTask`), idem als (2). Er wordt nooit automatisch samengevoegd of overschreven. Bovenop deze regel gelden altijd de controles van KO-5 en KO-12 (account actief, sessie, leeftijd, replay, tijdstip). | (beslist, V48)                          |
| A47 | _Gewijzigd in versie 3.1_ (Jurgen: "Al deze opties zijn mogelijk", antwoorden offline, bij V46; "De app zou beide moeten kunnen ondersteunen", bij V49). De toepassing moet veilig zijn op **gedeelde toestellen** en op **privégsm's**: wissen bij uitloggen, gegevens en nog niet doorgestuurde handelingen per account gescheiden, niets extra van de gsm gebruiken. _Bevestigd in versie 3.4_ (Jurgen: "Geen echte app in de stores. Verplicht op beginscherm is ok.", bij V58a, 19:39): de techniekers gebruiken de webtoepassing, in de browser of als icoon op het beginscherm; er komt geen app uit een store.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | (beantwoord, V58a)                      |
| A48 | _Nieuw in versie 3.1._ **Uitloggen met nog niet doorgestuurde handelingen**: de toepassing probeert eerst door te sturen; zonder verbinding toont ze wat nog niet doorgestuurd is (taak, soort, uren, notitie), en kiest de technieker "Aangemeld blijven" (standaard) of "Toch uitloggen" met een tweede bevestiging dat de handelingen niet doorgestuurd worden. Pas dan wordt alles gewist. Zo blijft het wissen bij uitloggen (V45) gelden, zonder dat uren stil verloren gaan (KO-7). "Aangemeld blijven" stelt het wissen uit: dat moet Jurgen bevestigen (V52).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | V52                                     |
| A49 | _Nieuw in versie 3.1, herschreven in versie 3.2._ **Harde bovengrens voor nog niet doorgestuurde handelingen.** (1) Een handeling blijft **hoogstens 7 dagen** op het toestel (zoals de gegevens, V44, KO-3); omdat de aanmelding ook hoogstens 7 dagen geldt (ADR-0008), betekent dat in de praktijk: hoogstens tot de aanmelding verloopt. (2) Een handeling hoort bij de **aanmelding waarin ze gedaan werd**. Na het verlopen van die aanmelding wordt ze niet meer doorgestuurd, ook niet na opnieuw aanmelden door dezelfde technieker; de server weigert een handeling van vóór de huidige aanmelding (US-46 AC-8). (3) De server weigert ook een handeling ouder dan 7 dagen en een handeling die hij al verwerkte (replay, US-46 AC-9). (4) Wordt een handeling zo niet meer doorgestuurd, dan ziet de technieker eenmalig wat niet doorging (uren, notitie), met de raad het aan kantoor door te geven, en daarna wordt het gewist (US-43 AC-2). Vooraf waarschuwt de toepassing (US-44 AC-8, A55). _Vroeger (3.1): handelingen bleven bewaard tot dezelfde technieker opnieuw aanmeldde._                                                                                                                                                                                                                                                                                                                                                                                                            | V51 (beantwoord met deze aanname)       |
| A50 | _Nieuw in versie 3.1, gewijzigd in versie 3.2 en 3.3._ **Datum voor de facturatie** bij een offline afmelding: de export filtert op de datum waarop de technieker afmeldde volgens zijn gsm, en toont ook de datum van ontvangst. Reden: het werk gebeurde op die dag. **De klok van de gsm wordt niet vertrouwd**: de server controleert bij ontvangst, met een marge van 5 minuten (A56), dat het tijdstip niet later ligt dan het moment van ontvangst, en niet vroeger dan het oppikken (bij een afmelding) of dan de aanmelding. Klopt dat niet, dan wordt de afmelding niet automatisch aanvaard (US-46 AC-10); werd de oppikking om die reden geweigerd, dan wordt ook de afmelding van die taak een geweigerde afmelding en beslist kantoor (US-46 AC-11). Kantoor ziet altijd beide tijdstippen (US-47 AC-1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | V53                                     |
| A51 | _Nieuw in versie 3.1, herschreven in versie 3.4_ (Jurgen, V57: "Je kan niet in de app inloggen met een nieuwe account zonder dat de app eerst uitlogt.", antwoorden offline, 19:39). **Gedeelde toestellen**: (1) er komt **geen automatisch afmelden** na een tijd zonder gebruik; (2) harde regel: **aanmelden met een ander account kan enkel na uitloggen**, en **uitloggen wist alle lokale gegevens** (US-43 AC-1, AC-7; bij nog niet doorgestuurde handelingen eerst de waarschuwing van US-44 AC-5). (3) **Aanvaard restrisico**: vergeet iemand uit te loggen, dan werkt de volgende gebruiker onder het account van de vorige (hij ziet diens taken en kan onder diens account oppikken en afmelden). Dat volgt uit de keuze van Jurgen om niet automatisch af te melden; over dit restrisico beslist Jurgen. Wie een gedeelde gsm doorgeeft, logt dus eerst uit: een afspraak binnen het bedrijf.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | (beslist, V57; restrisico: Jurgen)      |
| A52 | _Nieuw in versie 3.1._ **iPhone**: doorsturen en bijwerken gebeuren enkel terwijl de toepassing open is (volgens het technisch vooronderzoek van 21/12/2026 ondersteunt Safari geen synchronisatie op de achtergrond). De technieker moet de toepassing dus openen als hij weer bereik heeft. ~~Op een iPhone zet hij de toepassing best op het beginscherm.~~ _Gewijzigd in versie 3.4_ (Jurgen: "Verplicht op beginscherm is ok.", bij V58a, 19:39): op een iPhone is het **verplicht** de toepassing op het beginscherm te zetten en zich daar aan te melden om offline te werken (US-48 AC-3, AC-4). Onze lezing, nog aanname: met verbinding blijft de toepassing ook in Safari bruikbaar zoals vandaag; op Android is het beginscherm aanbevolen, niet verplicht. Of de toepassing in Safari zonder beginscherm toch een kopie voor offline bewaart, is een ontwerpkeuze (hoofdstuk 14, punt 1); voorstel: niet, zodat er geen tweede kopie met klantgegevens op de gsm staat.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | (beantwoord, V58a)                      |
| A53 | _Nieuw in versie 3.1._ **Privégsm**: de wisregels van de toepassing zijn de enige bescherming op een privégsm (er is geen toestelbeheer, en volgens V45 komen er geen bijkomende maatregelen). De klant informeert de techniekers dat er tijdelijk klantgegevens op hun gsm staan.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | V14, issue #88                          |
| A54 | _Nieuw in versie 3.1, gecorrigeerd in versie 3.2._ ~~Jurgen spreekt van een taak die "verwijderd" wordt.~~ Dat woord kwam niet van Jurgen maar uit een interne opdracht, en is overal geschrapt. **Intern beantwoord uit het ontwerp:** kantoor kan een taak niet verwijderen, enkel annuleren, en dat enkel zolang ze Open of Toegewezen is (`docs/design/taakplanning.md`: `cancelTask`, BT-14b; "niets wordt in de eerste versie verwijderd"). Offline geldt dus enkel het geval "geannuleerd" (US-46 AC-5, AC-7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | (beantwoord, ontwerp)                   |
| A55 | _Nieuw in versie 3.2._ **Drempel "aanmelding verloopt binnenkort"** (US-44 AC-8, US-49 AC-7): **24 uur** vóór het einde van de 7 dagen. Lang genoeg om binnen een werkdag verbinding te maken, kort genoeg om niet elke dag te waarschuwen. _Bron (versie 3.3): afgeleid_; niet gevraagd door Jurgen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Afgeleid; te bevestigen bij goedkeuring |
| A56 | _Nieuw in versie 3.3._ **Marge voor de klok van de gsm**: bij de controle van het tijdstip (US-46 AC-10, A50) aanvaardt de server een afwijking van **hoogstens 5 minuten**, omdat de klok van een gsm wat kan voor- of achterlopen. Een grotere afwijking geldt als onbetrouwbaar. Bron: afgeleid (review van PR #239).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Afgeleid; te bevestigen bij goedkeuring |

---

## 12. Open vragen voor de klant

Voor versie 2 zijn er **geen blokkerende vragen meer**. De vragen die vroeger blokkerend waren, zijn vervangen door
een aanname (zie de kolom "Aanname"). Jurgen bevestigt deze vragen later
met de klant; als een antwoord afwijkt van de aanname, wordt het ontwerp bijgestuurd.
Voor het offline-deel zijn er sinds versie 3.4 **ook geen blokkerende vragen meer**: Jurgen beantwoordde V48, V50, V57 en V58a op 21/12/2026 om 19:39 (zie "Offline" hieronder).

### Beantwoord in het tweede gesprek (23/11/2026)

| #   | Vraag (kort)                                                              | Antwoord                                                                                                                                     |
| --- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| V1  | Wat voor werk? Hoeveel gebruikers?                                        | **Deels**: nazicht en onderhoud van aircos. Het aantal gebruikers is nog open.                                                               |
| V3  | Hoe gebeurt het vandaag?                                                  | **Deels**: met papieren bonnen. Het voorbeeld van een bon ontbreekt nog (zie V3 hieronder).                                                  |
| V4  | Wat loopt er mis?                                                         | **Deels**: de papieren bonnen werken te traag.                                                                                               |
| V8  | Eén of meerdere techniekers per taak? Wat is "oppikken"?                  | **Beantwoord**: altijd één technieker, geen teams. Oppikken = aangeven dat hij gaat starten: eerst ernaartoe rijden, dan het werk uitvoeren. |
| V9  | Wat als een taak niet in één keer klaar raakt? Duur of begin- en einduur? | **Deels**: een taak raakt in één keer af; er wordt in uren gepland en geregistreerd. Verplaatsingstijd nog open.                             |
| V12 | Wat gebeurt er met de gewerkte tijd?                                      | **Deels**: de tijd wordt gebruikt voor de facturatie. Het facturatieprogramma is nog open.                                                   |

### Nog te bevestigen (niet blokkerend)

**Over het bedrijf en vandaag**

1. Met hoeveel mensen gaat u de toepassing gebruiken: hoeveel techniekers, en wie op kantoor? _(Aanname A12: één backoffice-medewerker, uzelf en minder dan 10 techniekers.)_
2. Werken de techniekers bij particulieren, bij bedrijven, of bij beide?
3. Kunt u ons een ingevulde papieren bon tonen (gerust met de klantgegevens onleesbaar gemaakt)? Wie vult wat in op de bon, en hoe komt die bij de technieker en terug op kantoor? _(Aanname A13.)_
4. Wat is precies het trage aan de papieren bonnen: het doorgeven aan de technieker, het terugkrijgen op kantoor, of het overtypen voor de facturatie?

**Over de taak** 5. Welke gegevens vult u verplicht in bij een taak? Wij stellen voor: klant, adres, instructies, datum en startuur. _(Aanname A14.)_ 6. Werkt u zelf ook in de toepassing, en neemt u over als de backoffice-medewerker afwezig is? Wie voegt nieuwe techniekers toe? _(Aanname A15: u en de backoffice-medewerker hebben dezelfde rechten.)_ 7. Mogen techniekers ook de taken van collega's zien, bijvoorbeeld om iets over te nemen? 9. Rekent u de verplaatsing aan de klant aan? Zo ja: als vast bedrag, of op basis van de tijd? _(Aanname A16: de toepassing registreert enkel de tijd bij de klant, zonder verplaatsing.)_ 10. Mag de backoffice een taak afmelden namens een technieker, bijvoorbeeld als die belt? Moet een technieker een e-mail krijgen als er een nieuwe taak voor hem is? 11. Welke klantgegevens heeft de technieker ter plaatse nodig? Wilt u een vaste klantenlijst bijhouden, of volstaat het om de gegevens telkens bij de taak te typen?

**Over de facturatie** 12. Met welk boekhoud- of facturatieprogramma werkt u? Volstaat in het begin een Excel-lijst van de afgewerkte taken per periode, met de uren? _(Aanname A18.)_ 20. Factureert u per kwartier, per half uur of per uur? Is er een minimum (bv. altijd minstens 1 uur)? _(Aanname A17: invullen per kwartier, afronden doet u zelf bij het factureren.)_ 21. Mag de backoffice de uren van een technieker achteraf aanpassen, bijvoorbeeld bij een vergissing? Moet de technieker dat dan te zien krijgen? _(Aanname A19: enkel de backoffice en u, met een reden, en zolang er niet gefactureerd is.)_ 22. Wilt u in de toepassing kunnen aanduiden welke taken al gefactureerd zijn? _(Aanname A20.)_

**Over het oppikken en uitzonderingen** 23. Wat gebeurt er als een technieker ter plaatse niet kan werken, bijvoorbeeld als de klant niet thuis is? Volstaat het dat hij naar kantoor belt en de backoffice de taak opnieuw inplant? _(Aanname A21.)_ 24. Als u zegt "in uren gepland": bedoelt u het uur van de afspraak (bv. dinsdag om 14u), hoe lang de taak ongeveer duurt (bv. 2 uur), of beide? _(Aanname A22: datum en startuur verplicht, geschatte duur niet verplicht.)_

**Over airco's** 19. Moet de technieker gegevens over het toestel noteren (merk, type, hoeveelheid koelmiddel), of moet u bij een nazicht een attest of een logboek invullen? Gebeurt dat vandaag op de papieren bon? _(Niet in de eerste versie, tenzij het nodig blijkt.)_

**Overige** 13. Wil de technieker foto's kunnen toevoegen bij een afmelding? Is een handtekening van de klant nodig? 14. Weten de techniekers dat hun gewerkte uren en het tijdstip van vertrekken en afmelden geregistreerd worden, en dat dit dient voor de facturatie? 15. Hoe lang wilt u afgewerkte taken en klantgegevens bijhouden? Voor facturatiegegevens geldt vaak een wettelijke bewaartermijn; wat zegt uw boekhouder? 16. Is er een klantenlijst die we in het begin moeten overnemen? In welke vorm (Excel, boekhoudprogramma, ...)? 17. Hebben alle techniekers een smartphone van het werk, en is er ter plaatse meestal internet (gsm-bereik), ook in technische ruimtes of kelders? 18. Wanneer wilt u de eerste versie gebruiken, en is er een rustige periode om te starten?

_Vraag 8 is volledig beantwoord en staat daarom niet meer in deze lijst. De nummers van versie 1 blijven behouden, zodat eerdere verwijzingen kloppen._

### Offline (_nieuw in versie 3_)

Vraag 17 (smartphone en bereik) hoort hier ook bij. **Blokkerend** betekent: de designer kan het offline-deel niet ontwerpen zonder antwoord.
Bij de niet-blokkerende vragen staat de aanname waarmee we verder kunnen.

#### Beantwoord door Jurgen op 21/12/2026 (_nieuw in versie 3.1, citaten letterlijk in versie 3.2_)

Bron: `docs/input/taakplanning/2026-12-21-antwoorden-offline.txt` (chat met Claude, 16:25 en 16:29; ook genoteerd op issue #238).
De kolom "Antwoord" citeert Jurgen letterlijk; wat erna komt, is onze lezing.

| #   | Vraag (kort)                                  | Antwoord van Jurgen (letterlijk) en onze lezing                                                                                                                                                                                                     | Verwerkt in                                                                         |
| --- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| V40 | Waar en hoe lang zonder verbinding?           | **Deels**, via V42 en V44: "we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)"; "in principe is offline slechts kortstondig nodig". Hoe vaak, en of de backoffice ooit offline werkt, blijft open.             | Begrippen, knelpunten, A44                                                          |
| V41 | Ook oppikken en afmelden zonder verbinding?   | "Ook oppikken en afmelden". De vraag luidde "Alleen raadplegen, of ook oppikken en afmelden zonder verbinding (later doorsturen)?"; wij lezen het antwoord dus als ja, met later doorsturen.                                                        | US-44 tot US-47, US-49 (Must); A45 vervallen                                        |
| V42 | Welke taken offline?                          | "Enkel vandaag; we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)"                                                                                                                                             | A40 (gewijzigd), US-40, US-42 AC-2; vervolgvraag V56                                |
| V43 | Welke gegevens offline?                       | "Alle gegevens die nodig zijn om het werk te kunnen uitvoeren". Onze lezing: de minimale set die daarvoor nodig is, geen historiek (het taakdetail toont die nu ook niet).                                                                          | A41 (bevestigd), KO-1                                                               |
| V44 | Hoe lang mogen de gegevens op de gsm blijven? | "7 dagen is ruim voldoende; in principe is offline slechts kortstondig nodig"                                                                                                                                                                       | A43 (bevestigd), A49, KO-3                                                          |
| V45 | Wat bij een verloren of gestolen gsm?         | **Beslist**: "Gewoon dezelfde aanpak als voor offline toegevoegd werd". Om 16:29 vroeg Claude: "Ik lees ... als: geen extra maatregelen of procedure bij een verloren gsm. Alleen het wissen bij uitloggen komt erbij. Klopt dat?" Jurgen: "Klopt". | Hoofdstuk 8, KO-2, KO-3, niet in scope                                              |
| V46 | Eigen gsm, privégsm of gedeeld toestel?       | "Al deze opties zijn mogelijk"                                                                                                                                                                                                                      | A47, A51, A53, US-43 AC-7 en AC-8, KO-4, KO-13; vervolgvraag V57 (beantwoord 19:39) |
| V49 | Welke gsm's? App op het beginscherm?          | **Deels**: "De app zou beide moeten kunnen ondersteunen". Onze lezing: iPhone en Android. Wat "de app" is en of het beginscherm nodig is: zie V58a (beantwoord 19:39).                                                                              | A52, US-48; vervolgvragen V58a (beantwoord), V58b                                   |

#### Beantwoord door Jurgen op 21/12/2026 om 19:39 (_nieuw in versie 3.4_)

Bron: `docs/input/taakplanning/2026-12-21-antwoorden-offline.txt`, sectie "Aanvulling 21/12/2026 19:39" (chat, letterlijk; de vraag
die Jurgen kreeg, is de korte samenvatting van Claude op issue #238). Deze vier vragen waren blokkerend; nu zijn ze beantwoord.

| #    | Vraag (kort)                                                        | Antwoord van Jurgen (letterlijk) en onze lezing                                                                                                                                                                                                                                                                                          | Verwerkt in                                                                               |
| ---- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| V48  | Conflict na offline oppikken of afmelden: is de regel van A46 goed? | **Beslist**: "Akkoord". A46 is een beslissing.                                                                                                                                                                                                                                                                                           | A46, US-46 (bron, AC-1, AC-2), US-47 AC-4, rollen                                         |
| V50  | Uitgeschakeld account met offline handelingen op de gsm?            | **Beslist**: "Akkoord". Niets aanvaarden, de gsm toont wat niet doorgestuurd werd, daarna alles wissen (hoogstens 7 dagen).                                                                                                                                                                                                              | US-08 AC-4, US-43 AC-3, US-46 AC-3, A43, niet in scope                                    |
| V57  | Gedeelde gsm: uitloggen bij doorgeven, of automatisch afmelden?     | **Beslist**: "Je kan niet in de app inloggen met een nieuwe account zonder dat de app eerst uitlogt." Onze lezing: geen automatisch afmelden na een tijd zonder gebruik; harde regel: aanmelden met een ander account kan enkel na uitloggen, en uitloggen wist alle lokale gegevens. Vergeten uit te loggen is een aanvaard restrisico. | A51, US-43 AC-6 en AC-7, KO-4, rollen, hoofdstuk 8, niet in scope, hoofdstuk 14 punt 12   |
| V58a | Echte app uit de stores, of de webtoepassing op het beginscherm?    | **Beslist**: "Geen echte app in de stores. Verplicht op beginscherm is ok." Onze lezing: de webtoepassing op het beginscherm; op een iPhone is die plaatsing verplicht om offline te werken.                                                                                                                                             | US-48 (nu Must, AC-3, nieuw AC-4), A47, A52, KO-9, begrippen, niet in scope, hoofdstuk 14 |

#### Intern beantwoord (_nieuw in versie 3.2_)

| #   | Vraag (kort)                                   | Antwoord                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Bron                                                                                                      |
| --- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| V59 | Kan kantoor een taak verwijderen?              | Nee. Kantoor kan een taak enkel annuleren, en enkel zolang ze Open of Toegewezen is. Het woord "verwijderd" kwam niet van Jurgen en is geschrapt (A54).                                                                                                                                                                                                                                                                                                                                                                                            | Ontwerp `docs/design/taakplanning.md`: `cancelTask`, BT-14b; "niets wordt in de eerste versie verwijderd" |
| V51 | Handelingen na het verlopen van de aanmelding? | Beantwoord met aanname A49: ze worden niet meer doorgestuurd, ook niet na opnieuw aanmelden; de technieker ziet wat niet doorging en geeft het manueel door. **Niet meer blokkerend**, omdat dit de strengste en veiligste regel is (geen data van een vorige sessie, geen replay, hoogstens 7 dagen op het toestel, KO-3, KO-5), omdat het volgens Jurgen zelden zal voorkomen ("in principe is offline slechts kortstondig nodig", V44), en omdat een soepeler regel later nog kan. Jurgen kan A49 bij de goedkeuring van de analyse bevestigen. | A49, A55; US-43 AC-2, US-44 AC-8, US-46 AC-8                                                              |

#### Nog open

**Wat moet er offline kunnen?**

40. _(Deels beantwoord, zie hierboven.)_ Hoe vaak zitten de techniekers zonder verbinding: een paar keer per week, of dagelijks? Werkt de backoffice ook soms zonder verbinding? _(Aanname A44: enkel de technieker.)_
41. _(Beantwoord, zie hierboven.)_
42. _(Beantwoord, zie hierboven; vervolgvraag V56.)_
43. _(Beantwoord, zie hierboven.)_

**Veiligheid en privacy op de gsm**

44. _(Beantwoord, zie hierboven.)_
45. _(Beantwoord en beslist, zie hierboven.)_
46. _(Beantwoord, zie hierboven; vervolgvraag V57.)_
47. Wat moet de technieker zien als de gegevens oud zijn: enkel het tijdstip van de laatste bijwerking, of ook een waarschuwing vanaf een bepaald moment (bv. als de gegevens niet van vandaag zijn)? Moet de toepassing ook tonen wát kantoor intussen veranderde (bv. "startuur gewijzigd")? _(Aanname A42: tijdstip en waarschuwing; de waarschuwing komt zodra de gegevens niet van vandaag zijn, US-42 AC-2.)_
48. _(Beantwoord en beslist op 21/12/2026 om 19:39: "Akkoord" met A46, zie hierboven. Was blokkerend.)_
49. _(Deels beantwoord, zie hierboven; vervolgvragen V58a en V58b.)_
50. _(Beantwoord en beslist op 21/12/2026 om 19:39: "Akkoord", zie hierboven. Was blokkerend.)_

51. _(Beantwoord met aanname A49, zie "Intern beantwoord" hierboven; niet meer blokkerend.)_
52. Wat als een technieker uitlogt terwijl er nog iets niet doorgestuurd is? _(Aanname A48: eerst proberen door te sturen; anders ziet hij wat nog niet doorgestuurd is en kiest hij "Aangemeld blijven" of "Toch uitloggen", met een tweede bevestiging.)_ **Niet blokkerend**: de schermen zijn met A48 te ontwerpen, en elke andere keuze (uitloggen verbieden of meteen wissen na de waarschuwing) gebruikt dezelfde schermen met een knop minder. **Jurgen moet wel bevestigen** dat "Aangemeld blijven" mag: het stelt het wissen bij uitloggen (V45) uit tot de handelingen doorgestuurd zijn.
53. Voor de facturatie: welke datum telt bij een taak die offline afgemeld werd en pas later doorgestuurd: de datum waarop de technieker afmeldde, of de datum waarop kantoor het ontving? _(Aanname A50: de datum van afmelden op de gsm, na controle door de server; kantoor ziet beide.)_ **Niet blokkerend**: beide datums worden toch bewaard (US-47 AC-1), dus de keuze verandert enkel de filter van de export, niet het ontwerp van de schermen of de gegevens.
54. Wil kantoor kunnen zien wanneer de gsm van een technieker voor het laatst bijgewerkt werd, om te weten of hij een wijziging al gezien heeft? _(Niet in de voorgestelde versie.)_
55. Als kantoor een taak herplant (ook via de nieuwe kalenderplanning) terwijl de technieker offline is, ziet hij het oude uur tot zijn gsm weer verbinding heeft. Belt kantoor dan zelf de technieker, zoals bij een dringende wijziging op papier? _(Geen aanname: graag uw werkwijze.)_

**Nieuw in versie 3.1** (vervolgvragen op de antwoorden offline van 21/12/2026)

56. "Enkel vandaag": moet een taak die de technieker al **opgepikt** heeft maar nog niet afgemeld, ook offline op zijn gsm blijven als ze van gisteren is (zodat hij ze nog kan afmelden)? En is het goed dat "vandaag" de dag is waarop de gsm laatst bijgewerkt werd, zodat hij 's ochtends eerst eens met verbinding moet openen om de taken van de nieuwe dag te krijgen? _(Aanname A40: ja op beide. Niet blokkerend.)_
57. _(Beantwoord en beslist op 21/12/2026 om 19:39, zie hierboven: geen automatisch afmelden; aanmelden met een ander account enkel na uitloggen; vergeten uit te loggen is een aanvaard restrisico (A51). Was blokkerend.)_

**V58a.** _(Beantwoord en beslist op 21/12/2026 om 19:39, zie hierboven: geen app in de stores; het beginscherm is op een iPhone verplicht om offline te werken (US-48, A52). Was blokkerend.)_

**V58b.** Welke browser gebruiken de Android-techniekers (Chrome, Samsung Internet, ...)? _(Niet blokkerend: dit bepaalt mee op welke toestellen we testen, niet het ontwerp. Aanname: Chrome.)_

59. _(Intern beantwoord uit het ontwerp, zie hierboven: een taak kan niet verwijderd worden, enkel geannuleerd.)_

---

## 13. Kwaliteits- en beveiligingseisen voor offline (_nieuw in versie 3_)

Functionele eisen, geen technische keuzes. Ze gelden voor US-40 tot US-49. Ze volgen uit `docs/tech-stack.md`
("persoonsgegevens enkel opslaan als het nodig is", "autorisatie in elke Server Action"), ADR-0002, ADR-0007 en ADR-0008.

| #     | Eis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Hoort bij           |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| KO-1  | **Minimaal bewaren.** Op de gsm staat enkel de minimale set die nodig is om het werk van vandaag uit te voeren (V42, V43, antwoorden offline; A40, A41). Geen gegevens van collega's, geen taken voor later, geen historiek, geen klantenlijst, geen exports, geen wachtwoord.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | US-43 AC-5          |
| KO-2  | **Versleuteld waar mogelijk.** De bewaarde gegevens zijn minstens beschermd door de versleuteling en de schermvergrendeling van de gsm zelf. _Versie 3.1:_ de toepassing stelt geen schermvergrendeling als voorwaarde en er komen geen bijkomende maatregelen (beslist door Jurgen, V45, antwoorden offline, bevestigd om 16:29). Eerlijk gezegd: een extra versleuteling door de toepassing, met een sleutel op hetzelfde toestel, beschermt weinig tegen iemand die de ontgrendelde gsm in handen heeft. Of en hoe het toch zinvol kan, onderzoekt het ontwerp.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | US-43               |
| KO-3  | **Wissen.** _Versie 3.1: uitloggen wist de lokale gegevens altijd volledig_ (V45: Jurgen antwoordde "Klopt" op de interpretatie "alleen het wissen bij uitloggen komt erbij", antwoorden offline, 16:29); bestaan er nog niet doorgestuurde handelingen, dan eerst de waarschuwing van US-44 AC-5 (A48). Verder wissen bij een sessie ouder dan 7 dagen (V44) (ADR-0008, ook offline: de gsm kent het aanmeldmoment), bij een uitgeschakeld account (bij het volgende contact, na het tonen van wat niet doorging, V50) en per taak die niet meer van de technieker is. _Versie 3.2:_ ook nog niet doorgestuurde handelingen staan **hoogstens 7 dagen** op het toestel (A49). Wissen gebeurt volledig, ook uit tussentijdse opslag van de browser. **Restrisico** (_versie 3.2_): offline bewaakt de gsm de 7 dagen met zijn eigen klok; een technieker die de klok van zijn gsm terugzet, kan de gegevens daar langer zien. De server aanvaardt zulke handelingen nooit (KO-5, US-46 AC-8, AC-10), maar kan het lezen op een offline toestel niet verhinderen.                                                                                                                                                                                                                                                                                                                                                                | US-43, US-08 AC-4   |
| KO-4  | **Gescheiden per account** (_gewijzigd in versie 3.2_). Op een gedeelde gsm (V46, antwoorden offline) horen de bewaarde gegevens en de nog niet doorgestuurde handelingen bij het account dat aangemeld is. Een ander account kan zich pas aanmelden nadat het vorige uitgelogd is, en ziet daarna niets van het vorige account; handelingen van het ene account worden nooit onder een ander account doorgestuurd (A47, US-43 AC-6, AC-7). _Versie 3.4_ (V57, beslist): uitloggen wist alle lokale gegevens, en er komt geen automatisch afmelden na een tijd zonder gebruik. **Aanvaard restrisico:** zolang een account aangemeld blijft, ziet wie de gsm vasthoudt de gegevens van dat account en kan hij eronder werken; vergeet iemand uit te loggen, dan werkt de volgende gebruiker onder het account van de vorige. Daarover beslist Jurgen (A51).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | US-43 AC-6          |
| KO-5  | **De server blijft beslissen.** Elke handeling die de gsm doorstuurt, loopt via de server (Server Action of route handler, nooit rechtstreeks naar de database), met dezelfde controles als online: aangemeld, rol, eigen taak, toegelaten overgang, actief account, sessie niet ouder dan 7 dagen, invoer gevalideerd met Zod. Row Level Security blijft het tweede vangnet. Een status die de gsm toont, is nooit een beslissing. _Versie 3.2:_ (a) **de technieker achter een doorgestuurde handeling is altijd de aangemelde gebruiker van de sessie**, nooit een waarde die in de wachtrij op de gsm staat; (b) van een **uitgeschakeld account** wordt niets aanvaard of bewaard (V50); (c) de server weigert een handeling **ouder dan 7 dagen**, een handeling **van vóór de huidige aanmelding** en een handeling **die al verwerkt is** (A49, US-46 AC-8, AC-9); (d) het tijdstip van de gsm wordt niet vertrouwd: het mag, met een marge van 5 minuten (A56), niet later zijn dan de ontvangst en niet vroeger dan de aanmelding of het oppikken (A50, US-46 AC-10, AC-11). _Versie 3.3:_ (e) een afmelding van een taak die kantoor intussen aan een collega gaf, terugzette naar Open of **terugzette van Opgepikt naar Toegewezen** (bv. klant niet thuis) of annuleerde, wordt **niet automatisch aanvaard**; ze wordt als geweigerde afmelding bewaard en kantoor beslist (A46 (2) en (3), US-46 AC-6 en AC-7). | US-46 AC-4          |
| KO-6  | **Auditlogboek** (ADR-0007). Een offline gedane handeling geeft een gebeurtenis met het tijdstip van ontvangst (klok van de database, zoals ADR-0007 vraagt), met de aanduiding "offline" en het tijdstip dat de gsm opgaf als aparte, niet vertrouwde waarde. Ook een geweigerde handeling wordt gelogd. Geen extra persoonsgegevens (geen uren-notities, geen adressen). Dit vraagt een aanvulling op ADR-0007.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | US-47 AC-3          |
| KO-7  | **Niets gaat stil verloren.** Uren en notities die de technieker invulde, verdwijnen nooit zonder dat hij het ziet en bevestigd heeft (_versie 3.1_: geldt nu altijd, want US-44 en US-45 zijn Must). Een geweigerde afmelding blijft bewaard tot kantoor ze verwerkt (US-46 AC-6, US-47 AC-4). Mag de server een handeling niet bewaren (uitgeschakeld account, te oud, vorige aanmelding), dan toont de gsm ze eerst aan de technieker vóór ze gewist wordt (US-43 AC-2, AC-3; KO-5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | US-44 AC-4, US-46   |
| KO-8  | **Toegankelijkheid**, op hetzelfde niveau als de bestaande schermen: de offline-status en de ouderdom van de gegevens staan in tekst (niet enkel kleur of icoon); een verandering wordt door een schermlezer voorgelezen zonder dat de focus verspringt; een knop die offline niet werkt, is herkenbaar uitgeschakeld en legt uit waarom; aantikbare zones blijven minstens even groot als nu.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | US-40, US-42        |
| KO-9  | **Gsm eerst.** Offline raadplegen en handelen werkt op **iPhone en Android** (V49: "De app zou beide moeten kunnen ondersteunen", antwoorden offline), met de browsers die de klant noemt (V58b); met verbinding verandert er niets aan snelheid of werking. Wat op een iPhone anders werkt (doorsturen enkel als de toepassing open is, beginscherm), wordt aan de technieker uitgelegd (A52, US-48 AC-3, US-49 AC-5). _Versie 3.4_ (V58a: "Geen echte app in de stores. Verplicht op beginscherm is ok."): het gaat altijd om de webtoepassing, niet om een app uit een store; op een iPhone werkt offline enkel vanuit de app op het beginscherm (US-48 AC-4), en dat wordt getest op een echt toestel.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | US-40, US-41        |
| KO-10 | **Privacydocumentatie** (issue #88): de bewaring op de gsm (welke gegevens, hoe lang, hoe gewist) wordt opgenomen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Hoofdstuk 8         |
| KO-11 | **Beveiligingsaudit.** Offline bewaren van klantgegevens is een grote wijziging; volgens `CLAUDE.md` volgt na de bouw een audit door de security-auditor.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Alle                |
| KO-12 | _Nieuw in versie 3.1._ **Betrouwbaar doorsturen.** Een niet doorgestuurde handeling overleeft het sluiten van de toepassing en het herstarten van de gsm; ze wordt in de volgorde van de technieker doorgestuurd (eerst oppikken, dan afmelden); twee keer doorsturen geeft maar één effect; de technieker ziet altijd wat nog niet doorgestuurd is. Lokaal bewaarde rechten of statussen worden bij het doorsturen nooit vertrouwd (KO-5). _Versie 3.2:_ **elke handeling krijgt een eigen idempotentiesleutel** (een unieke sleutel die bij elke nieuwe poging gelijk blijft), gebonden aan het account en de aanmelding; aan de hand daarvan herkent de server een handeling die hij al verwerkte. **De technieker achter de handeling is altijd de gebruiker van de sessie**, nooit een waarde uit de wachtrij. Een handeling blijft hoogstens 7 dagen in de wachtrij (A49).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | US-44, US-45, US-49 |
| KO-13 | _Nieuw in versie 3.1._ **Privégsm** (V46, antwoorden offline). Op een privégsm bewaart de toepassing niets meer dan op een werkgsm, gebruikt ze geen andere gegevens of functies van de gsm voor het offline werken (afgeleid uit "persoonsgegevens enkel opslaan als het nodig is", `docs/tech-stack.md`), en gelden dezelfde wisregels. De privacydocumentatie (issue #88, KO-10) vermeldt dat klantgegevens tijdelijk op privégsm's kunnen staan (A53).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | US-43 AC-8          |

---

## 14. Aandachtspunten voor ontwerp (_nieuw in versie 3_)

Dit zijn punten die de designer moet bekijken. **Het zijn geen keuzes**: een structurele keuze wordt een voorstel voor
een nieuwe ADR, en een nieuwe dependency of een wijziging aan de beveiligingsinstellingen vraagt de goedkeuring van Jurgen (`CLAUDE.md`).

1. **Installeerbare webtoepassing en lokale opslag.** Er is vandaag geen offline-mechanisme in de toepassing. Offline raadplegen in een webtoepassing vraagt
   doorgaans een service worker, een manifest (voor het icoon op het beginscherm, US-48) en opslag in de browser.
   Welke opslag, welke bibliotheek (of geen) en hoe dat zich verhoudt tot de regel "data lezen enkel via Drizzle, vanuit
   server-code" (ADR-0002) is een structurele keuze: een nieuwe ADR. _Versie 3.1:_ de techniekers gebruiken ook iPhones
   (V49). Volgens het technisch vooronderzoek van 21/12/2026 (buiten de repository; ter info, geen keuze) kan Safari
   bewaarde gegevens van een website wissen na ongeveer 7 dagen zonder gebruik, tellen apps op het beginscherm daarvoor
   apart, en ondersteunt Safari geen synchronisatie op de achtergrond. Daarom mag een niet doorgestuurde handeling nooit
   lang enkel op de gsm staan. _Versie 3.4:_ US-48 is nu Must: op een iPhone is het beginscherm verplicht om offline te werken (V58a, A52). Te testen op een echt toestel. Ook de vraag om "blijvende opslag" bij de browser hoort hierbij.
2. **Content-Security-Policy.** De CSP blijft zoals beslist (ADR-0009); ze bevat `connect-src 'self'`, dus synchroniseren
   met de eigen toepassing past daarbinnen. Na te gaan in `src/lib/security-headers.ts` of een service worker of manifest
   een extra richtlijn vraagt (bv. voor workers of het manifest). Elke wijziging aan de CSP vraagt de goedkeuring van Jurgen.
3. **`cacheComponents` en de statische schil** (ADR-0004, ADR-0009). De pagina-schil wordt vooraf gerenderd en de gegevens
   per verzoek. Kiest het ontwerp voor een service worker (of iets vergelijkbaars) die pagina's of antwoorden bewaart, dan mag die geen gegevens van de ene gebruiker aan de andere
   tonen, geen verouderde schil na een nieuwe release blijven tonen, en geen antwoorden van Server Actions bewaren.
   Offline kan de server de sessiecontrole van `getAuthState` (ADR-0008) niet doen: de gsm moet zelf de 7 dagen bewaken (KO-3).
4. **Uitschakelen en sessies offline.** Uitschakelen en het intrekken van een sessie werken pas bij het volgende contact
   met de server (ADR-0008, rest-risico). Het ontwerp beschrijft wat de gsm tot dan toont en wanneer hij zelf wist (A43, V50).
   _Versie 3.2:_ ook het scherm dat na een uitgeschakeld account of een verlopen aanmelding toont wat niet doorgestuurd werd (US-43 AC-2, AC-3),
   en de controles bij ontvangst (leeftijd, vorige aanmelding, replay, tijdstip, US-46 AC-8 tot AC-10; KO-5, KO-12).
5. **Conflictafhandeling** (_versie 3.1_: nu altijd nodig, US-44 tot US-47 zijn Must). Oppikken en afmelden gebruiken nu een versiecontrole: een gewijzigde taak geeft
   online "Deze taak is intussen gewijzigd". Een offline handeling met een oude versie zou zo altijd geweigerd worden;
   het ontwerp moet de regels uit V48 en A46 vertalen (welke wijziging is een conflict, welke niet). Verder: geen dubbele
   afmelding bij een tweede verzending (bestaande "stille bevestiging" en de unieke afmelding per taak), en de juiste volgorde van oppikken en afmelden.
   _Versie 3.1:_ nieuw is de **geweigerde afmelding** (hoofdstuk 8) die kantoor verwerkt (US-47 AC-4); het ontwerp bepaalt waar kantoor
   die ziet en hoe "uren overnemen" zich verhoudt tot de bestaande urencorrectie (US-12). Het vooronderzoek merkt op dat
   handelingen die pas na een nieuwe release doorgestuurd worden, niet op build-gebonden mechanismen mogen steunen; dat is een punt voor de ADR, geen keuze hier.
6. **Tijd.** ADR-0007 en de bestaande acties gebruiken de klok van de database. De klok van een gsm kan fout staan. Het ontwerp
   bepaalt hoe het tijdstip op de gsm bewaard en getoond wordt naast het tijdstip van ontvangst (US-47, V53), en wat dat
   betekent voor de export, die nu op de dag van afmelden filtert. _Versie 3.2:_ het tijdstip van de gsm wordt bij ontvangst gecontroleerd (A50, US-46 AC-10).
7. **Auditlogboek.** `pickUpTask` staat nu op de uitzonderingenlijst van het auditlogboek (ADR-0007). Offline oppikken
   komt er (US-45, Must sinds versie 3.1), dus dat moet herbekeken worden; ook het verwerken van een geweigerde afmelding wordt gelogd. Een nieuwe synchronisatie-actie of -route valt onder de bestaande guardtests
   (autorisatie en auditlogboek).
8. **Testbaarheid.** End-to-end tests met Playwright moeten offline kunnen gaan (de browser offline zetten), op de bestaande
   desktop- en gsm-projecten, met het offline-mechanisme dat het ontwerp kiest (bv. een service worker) actief in de test. Synchronisatie- en conflictregels horen in
   zuivere functies met unit tests; de controle bij het doorsturen in actie- en databasetests. Een test op een echte iPhone
   en Android-gsm (manueel, door Jurgen) is nodig, omdat de opslag per browser verschilt. De passieve ZAP-scan moet de nieuwe
   bestanden mee bekijken (bv. een service worker of manifest, als het ontwerp daarvoor kiest).
9. **Interactie met de parallelle wijziging "kalenderplanning".** Herplant kantoor een taak (bv. door ze in een kalender te
   verschuiven) terwijl de technieker offline is, dan toont zijn gsm het oude uur tot de volgende synchronisatie (US-41, US-42, V55).
   Hoe vaker er herpland wordt, hoe belangrijker de waarschuwing bij oude gegevens. Bij het samenvoegen van beide analyses:
   nummers controleren (deze wijziging gebruikt US-40 en hoger, A40 en hoger, V40 en hoger) en het versienummer afstemmen.
10. **Bestaande teksten.** Het ontwerp zegt nu bij V17 "offline werken zit niet in scope", en toont bij geen verbinding
    "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw." Beide moeten herbekeken worden voor de schermen van de technieker.
11. **Huisstijl.** Het icoon en de naam op het beginscherm (US-48) hangen af van de huisstijl (issue #227); tot die goedgekeurd is, geldt de huidige stijl.
12. **Uitloggen en gebruikerswissel** (_nieuw in versie 3.1_). Het ontwerp beschrijft de schermen van US-44 AC-5 (uitloggen met
    niet doorgestuurde handelingen) en US-43 AC-7 (andere gebruiker op een gedeelde gsm), en hoe het wissen volledig gebeurt,
    ook uit tussentijdse opslag van de browser (KO-3). _Versie 3.4_ (V57, beslist): geen automatisch afmelden; aanmelden met een ander
    account kan enkel na uitloggen (US-43 AC-7), dus er is geen scherm om van gebruiker te wisselen zonder uit te loggen.
13. **Kleiner beginnen kan nog** (_nieuw in versie 3.1, gewijzigd in versie 3.4_). Alle offline-stories zijn nu Must, ook US-48. Blijkt het
    geheel te groot voor één bouwronde, dan kan de designer voorstellen om eerst US-40 tot US-43 en US-48 (raadplegen, en op een iPhone
    het beginscherm dat daarvoor nodig is) op te leveren en daarna US-44 tot US-47 en US-49 (handelen), als twee aparte pull requests. Dat is een volgorde, geen kleinere scope; Jurgen beslist.
