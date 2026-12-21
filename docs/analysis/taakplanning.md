# Functionele analyse: Taakplanning

|               |                                                                                                                                                                                                                                                                                     |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp** | taakplanning                                                                                                                                                                                                                                                                        |
| **Status**    | Versie 3: wijziging "facturatie" toegevoegd. Versie 2 blijft geldig voor ontwerp en bouw; het deel facturatie (versie 3) is **niet klaar voor ontwerp** zolang de blokkerende vragen V60 tot V64 open staan                                                                         |
| **Bronnen**   | Eerste gesprek, 23/11/2026 (`docs/input/taakplanning/2026-11-23-eerste-gesprek.txt`); tweede gesprek, 23/11/2026 (antwoorden van de klant, doorgegeven door Jurgen); wijziging 3, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-facturatie.txt`, letterlijk van Jurgen) |
| **Datum**     | 21/12/2026 (versie 2: 23/11/2026)                                                                                                                                                                                                                                                   |

## Wijzigingslog

Dit document is een levende specificatie: elke wijziging komt hieronder, en gewijzigde of vervallen
onderdelen blijven zichtbaar met een markering (_gewijzigd in versie 3_, _vervallen in versie 3_).

| Versie | Datum      | Bron                                                                                | Wat is er veranderd                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------ | ---------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | 23/11/2026 | Eerste gesprek                                                                      | Eerste analyse: US-01 tot US-10, A1 tot A11, V1 tot V19.                                                                                                                                                                                                                                                                                                                                                                                              |
| 2      | 23/11/2026 | Tweede gesprek                                                                      | Oppikken, uren corrigeren, export en status Gefactureerd: US-11 tot US-14, A12 tot A22, V20 tot V24.                                                                                                                                                                                                                                                                                                                                                  |
| 3      | 21/12/2026 | Wijziging 3 (Jurgen, 21/12/2026: `2026-12-21-wijziging-facturatie.txt`, letterlijk) | **Facturatie**: materialen registreren bij het afmelden, een prijsberekening in de backend, en dagelijks automatisch facturen opmaken op basis van gepresteerde tijd en materialen. Nieuwe user stories **US-60 tot US-75**, aannames **A60 tot A77**, open vragen **V60 tot V86**. Gewijzigd: US-05, US-12, US-13, US-14, hoofdstuk 5, 6, 8, 9, 10. Nieuw: Bijlage A (kwaliteits- en beveiligingseisen) en Bijlage B (aandachtspunten voor ontwerp). |

**Nummering.** Parallelle wijzigingen op andere branches gebruiken US-15 tot US-26 en US-40 en hoger.
Om botsingen te vermijden start deze wijziging bij **US-60**, **A60** en **V60**. De nummers van
versie 1 en 2 blijven ongewijzigd, zodat bestaande verwijzingen (ontwerp, bouwtaken, issues) kloppen.
Acceptatiecriteria van nieuwe en gewijzigde stories hebben een id (**US-xx AC-n**). Bij de stories
van versie 2 die niet gewijzigd zijn, telt AC-n in de volgorde waarin de criteria staan.

**Letterlijke input van wijziging 3** (Jurgen, 21/12/2026):

> "Wijziging 3: op basis van gepresteerde tijd en eventuele bijkomende materialen (vermeld in de afgewerkte taak) moet er automatisch, dagelijks, facturen opgemaakt worden. Daarvoor is dus ook een prijsberekening nodig in de backend."

Dat is alles wat over de facturatie gezegd is. Tarieven, btw, nummering, goedkeuring, verzending,
koppelingen en bewaring staan dus **niet** in de input. Ze staan in dit document als aanname of open vraag.

> **Lees dit eerst.** De input voor deze analyse komt uit twee korte gesprekken en één korte wijzigingsvraag.
> Alles wat niet letterlijk door de klant of Jurgen gezegd is, staat in dit document als **aanname**
> (hoofdstuk 11) of als **open vraag** (hoofdstuk 12), nooit als feit.
> Voor versie 2 (planning, oppikken, afmelden, export) zijn er **geen blokkerende vragen**: die zijn vervangen
> door bescheiden aannames (A12 tot A22). Die moeten nog wel bij de klant bevestigd worden.
> Voor versie 3 (facturatie) zijn er **wel blokkerende vragen** (V60 tot V64). De belangrijkste is of de
> toepassing zelf de factuur maakt, of enkel een voorstel dat in het boekhoudpakket van de klant gefactureerd wordt (V60).
> Facturatie raakt aan wettelijke regels (btw, nummering, e-facturatie, bewaring). Die regels zijn in dit
> document **niet ingevuld**: ze worden uitgezocht (onderzoeker) en bevestigd door de boekhouder van de klant.

---

## 1. Samenvatting

Het bedrijf doet nazicht en onderhoud van aircos en gaf opdrachten via papieren bonnen door, wat te traag werkte (tweede gesprek, 23/11/2026). Versie 2 vervangt de bon: de backoffice plant en wijst taken toe, de technieker pikt op en meldt af met uren en notities, en de backoffice exporteert de uren om zelf te factureren (eerste en tweede gesprek). Versie 3 vraagt dat er op basis van de gepresteerde tijd en de gebruikte materialen **automatisch en dagelijks facturen opgemaakt** worden, met een prijsberekening in de toepassing (wijziging 3, Jurgen, 21/12/2026). Eerst moet beslist worden of de toepassing zelf de factuur maakt, of enkel een factuurvoorstel dat in het boekhoudpakket van de klant gefactureerd wordt (V60); daarnaast moeten de tarieven, de btw-regels en de Belgische e-facturatieverplichting uitgezocht worden. We stellen een kleine eerste stap voor die in beide gevallen nodig is: materialen registreren bij het afmelden, prijzen berekenen en elke dag nakijkbare **conceptfacturen** klaarzetten, zonder dat er iets zonder goedkeuring de deur uitgaat.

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
- **Afmelden** (onze term): de technieker geeft aan dat de taak gedaan is, met gewerkte uren en notities (eerste gesprek). _Gewijzigd in versie 3_: ook met de gebruikte materialen (wijziging 3).

Begrippen die er met versie 3 bijkomen (wijziging 3, 21/12/2026; de uitleg is van ons, niet van de klant):

- **Gepresteerde tijd**: de gewerkte uren die de technieker bij het afmelden invult, na een eventuele correctie door de backoffice (US-05, US-12). Of de verplaatsing meetelt, is open (A16, V67).
- **Materialen** ("bijkomende materialen", woord van Jurgen): wat bij de klant gebruikt of geplaatst wordt en aangerekend wordt, bv. een filter of een onderdeel. Wat er precies onder valt (ook koelmiddel? klein verbruiksmateriaal?), is open (V70).
- **Prijsberekening**: de toepassing rekent uit wat een afgewerkte taak kost voor de klant (uren maal tarief, plus materialen, plus btw). De rekenregels zijn nog niet gekend (V65 tot V73).
- **Conceptfactuur** (onze term): een factuur die de toepassing klaarzet, die nog nagekeken en aangepast kan worden, en nog geen nummer heeft.
- **Definitieve factuur** (onze term): een goedgekeurde factuur met een factuurnummer. Die kan niet meer gewijzigd worden; een fout wordt rechtgezet met een creditnota.
- **Factuurvoorstel** (onze term): de gegevens van een factuur die in een ander programma (het boekhoudpakket van de klant) tot een echte factuur gemaakt worden (optie B van V60).
- **Creditnota**: een document dat een (deel van een) factuur ongedaan maakt.
- **Peppol**: een Europees netwerk om facturen gestructureerd (als gegevensbestand, niet als pdf) van boekhoudprogramma naar boekhoudprogramma te sturen. Wat de Belgische verplichting precies inhoudt, wordt uitgezocht (V63).
- **Medecontractant / btw-verlegging**: een regeling waarbij bij bepaalde werken voor btw-plichtige klanten de klant de btw zelf aangeeft in plaats van de factuur met btw te belasten. Of en wanneer dit voor dit bedrijf geldt, bepaalt de boekhouder (V64).

### Huidige tools

- **Papieren bonnen** (tweede gesprek, 23/11/2026), vervangen door versie 2 van deze toepassing.
- **Deze toepassing, versie 2**: afgewerkte taken met uren, een CSV-export die in Excel opent, en een status Gefactureerd die de backoffice zelf zet (ontwerp, `docs/design/taakplanning.md`, B4 en B1).
- **Boekhoud- of facturatieprogramma**: de klant factureert vandaag zelf, in een eigen programma. Welk programma, en of de klant of een boekhouder de boekhouding doet, is niet gekend (V12, V61).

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

### Facturatie vandaag, met versie 2 van de toepassing (vertrekpunt voor versie 3)

Bron: ontwerp `docs/design/taakplanning.md` (B1, B3, B4) en de analyse versie 2 (US-13, US-14).
Hoe de klant in zijn eigen programma factureert (prijzen, btw, nummering, verzending), is niet beschreven (V61).

| #   | Stap                                                                                                           | Wie                   | Bron                     |
| --- | -------------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------ |
| 1   | Technieker meldt af met gewerkte uren en notities. **Materialen worden niet apart geregistreerd**              | Technieker            | US-05; wijziging 3       |
| 2   | Backoffice kijkt de uren na en corrigeert zo nodig                                                             | Backoffice-medewerker | US-12                    |
| 3   | Backoffice downloadt de afgewerkte taken van een periode als CSV (uren als decimaal getal, zonder prijzen)     | Backoffice-medewerker | US-13; ontwerp B4        |
| 4   | Backoffice maakt de facturen in het eigen programma: prijzen, materialen en btw komen van buiten de toepassing | Backoffice-medewerker | Tweede gesprek; A18; V61 |
| 5   | Backoffice markeert de taken als gefactureerd (kan ongedaan gemaakt worden)                                    | Backoffice-medewerker | US-14; ontwerp B1, B3    |

```mermaid
flowchart LR
    A[Technieker meldt af<br/>uren en notities] --> B[Backoffice kijkt uren na]
    B --> C[CSV-export per periode]
    C --> D[Factureren in eigen programma<br/>prijzen, materialen, btw: buiten de app]
    D --> E[Taken markeren als<br/>Gefactureerd]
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

### Knelpunten bij de facturatie (versie 3)

Wijziging 3 noemt geen knelpunt, enkel het gewenste resultaat ("automatisch, dagelijks, facturen opmaken").
Wat volgt, leiden wij af uit het proces hierboven. Te bevestigen bij de klant (V61):

- Het factureren is handwerk: de uren uit de CSV worden overgenomen in een ander programma, en daar worden prijzen, materialen en btw toegevoegd (A60).
- De gebruikte materialen staan hoogstens in de vrije notities van de afmelding. Ze kunnen vergeten worden bij het factureren, of verkeerd overgenomen (A61).
- Er wordt per periode gefactureerd, niet elke dag. Dat vertraagt de facturatie en dus ook de betaling (A60).
- De markering Gefactureerd is los van de echte factuur: ze kan vergeten of ongedaan gemaakt worden, en er is in de toepassing geen verband tussen een taak en het factuurnummer.
- Er is een vraag van de klant over het **afronden van de uren** (klantvraag, issue #53, nog open). Ook dat gebeurt vandaag buiten de toepassing.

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

_Gewijzigd in versie 3_: stap 6 (afmelden) krijgt materialen, en stap 8 (export en zelf markeren) wordt
vervangen door de dagelijkse facturatie hieronder. De betekenis van **Gefactureerd** verandert (zie onder).

### Gewenst proces versie 3: facturatie

Bron: wijziging 3 (Jurgen, 21/12/2026): "op basis van gepresteerde tijd en eventuele bijkomende materialen
(vermeld in de afgewerkte taak) moet er automatisch, dagelijks, facturen opgemaakt worden. Daarvoor is dus ook
een prijsberekening nodig in de backend." De rest van dit proces is een voorstel (A60 tot A75).

**De belangrijkste scopevraag (V60).** Er zijn twee manieren, die we hier neutraal naast elkaar leggen.
Welke het wordt, bepaalt een groot deel van de user stories, de koppelingen en de wettelijke verantwoordelijkheid.

| Aspect                                   | **Optie A: de toepassing is de bron van de factuur**                                                                  | **Optie B: de toepassing maakt een factuurvoorstel; het boekhoudpakket factureert**                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Wat de toepassing maakt                  | Conceptfactuur, definitieve factuur met nummer, pdf, creditnota                                                       | Een voorstel met klant, lijnen, aantallen, prijzen en btw-keuze, dat doorgegeven wordt                       |
| Factuurnummer en wettelijke vermeldingen | In de toepassing                                                                                                      | In het boekhoudpakket                                                                                        |
| Verzending naar de klant (mail, Peppol)  | Door de toepassing, of via een externe dienst                                                                         | Door het boekhoudpakket                                                                                      |
| Creditnota                               | In de toepassing                                                                                                      | In het boekhoudpakket                                                                                        |
| Bewaring van de factuur                  | In de toepassing (bewaarplicht, V77)                                                                                  | In het boekhoudpakket; de toepassing bewaart het voorstel en het verband met de taak                         |
| Koppeling nodig                          | Naar de boekhouding (doorgeven van verkoopfacturen), en voor Peppol een toegangspunt                                  | Naar het boekhoudpakket (voorstel erin zetten, en liefst het factuurnummer terugkrijgen)                     |
| Afhankelijk van                          | Juiste invulling van alle wettelijke regels in eigen software                                                         | Welk boekhoudpakket de klant heeft en of het een koppeling toelaat (V61)                                     |
| Voordelen                                | Alles op één plaats; geen afhankelijkheid van één pakket                                                              | Wettelijke regels en Peppol liggen bij een pakket dat daarvoor gemaakt is; boekhouder werkt zoals gewoonlijk |
| Nadelen                                  | Meer werk en meer verantwoordelijkheid (btw, nummering, e-facturatie, bewaring); vraagt waarschijnlijk extra diensten | Werkt enkel met een pakket dat een koppeling toelaat; twee plaatsen om te kijken; minder controle            |

Beide opties delen dezelfde eerste stap, en die stellen we voor als **kleinste eerste versie van wijziging 3**
(A62): materialen registreren bij het afmelden (US-60), prijzen berekenen (US-62, US-63) en elke dag
**conceptfacturen** of voorstellen klaarzetten die de backoffice nakijkt (US-66, US-67). Wat daarna gebeurt
(definitief maken in de toepassing of doorgeven aan het pakket), hangt af van V60.

| #   | Stap                                                                                                                        | Wie                      | Bron                         |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------- |
| 1   | Technieker meldt af met gewerkte uren, notities en de **gebruikte materialen** (wat, hoeveel, eenheid)                      | Technieker               | Wijziging 3; A63             |
| 2   | Backoffice kijkt uren en materialen na en corrigeert zo nodig                                                               | Backoffice-medewerker    | US-12; A64                   |
| 3   | Elke dag, op een vast moment, maakt de toepassing **conceptfacturen** van de afgewerkte, nog niet gefactureerde taken       | Toepassing (automatisch) | Wijziging 3; tijdstip: A66   |
| 4   | De toepassing berekent per lijn de prijs: uren maal uurtarief, materialen maal prijs, btw                                   | Toepassing (automatisch) | Wijziging 3; regels: V65–V73 |
| 5   | Backoffice kijkt de concepten na, past ze zo nodig aan en keurt goed                                                        | Backoffice-medewerker    | A67                          |
| 6A  | _Optie A_: de goedgekeurde factuur krijgt een nummer, wordt definitief en wordt verstuurd en doorgegeven aan de boekhouding | Toepassing / backoffice  | V60, V62, V63, V76           |
| 6B  | _Optie B_: het goedgekeurde voorstel gaat naar het boekhoudpakket, dat de factuur maakt en verstuurt                        | Toepassing / pakket      | V60, V61                     |
| 7   | De taken op die factuur krijgen status **Gefactureerd**, met een verwijzing naar de factuur                                 | Toepassing (automatisch) | A69                          |

```mermaid
sequenceDiagram
    actor Te as Technieker
    participant T as Toepassing
    actor B as Backoffice-medewerker
    participant P as Boekhoudpakket of boekhouder

    Te->>T: Afmelden: uren, notities, materialen
    B->>T: Uren en materialen nakijken (zo nodig corrigeren)
    Note over T: Elke dag op een vast moment (A66)
    T->>T: Prijzen berekenen en conceptfacturen maken
    T-->>B: "Er staan 4 conceptfacturen klaar"
    B->>T: Concepten nakijken, aanpassen, goedkeuren
    alt Optie A: toepassing is de bron
        T->>T: Factuurnummer toekennen, definitief maken
        T-->>B: Pdf / gestructureerde factuur
        T->>P: Verkoopfacturen doorgeven (manier: V76)
        Note over T,P: Verzenden naar de klant: mail of Peppol (V63, V75)
    else Optie B: toepassing maakt een voorstel
        T->>P: Factuurvoorstel doorgeven (koppeling of bestand, V61)
        P-->>T: Factuurnummer terug (indien mogelijk)
        Note over P: Pakket maakt, nummert en verstuurt de factuur
    end
    T->>T: Taken op status "Gefactureerd"
```

### Status van een factuur (voorstel, A68)

Enkel van toepassing bij optie A. Bij optie B heeft het voorstel enkel "Concept", "Goedgekeurd" en "Doorgegeven".

| Status           | Betekenis                                                                                | Wie zet deze status                |
| ---------------- | ---------------------------------------------------------------------------------------- | ---------------------------------- |
| **Concept**      | Automatisch klaargezet of aangepast; nog geen nummer; kan gewijzigd of verwijderd worden | Toepassing (dagelijks), backoffice |
| **Definitief**   | Goedgekeurd, met factuurnummer; kan niet meer gewijzigd of verwijderd worden             | Backoffice (goedkeuren)            |
| **Verzonden**    | Naar de klant gestuurd (manier: V75)                                                     | Toepassing of backoffice           |
| **Gecrediteerd** | Volledig rechtgezet met een creditnota                                                   | Backoffice                         |

```mermaid
flowchart LR
    C[Concept] -->|backoffice keurt goed| D[Definitief<br/>met nummer]
    C -->|backoffice verwijdert concept<br/>taak terug te factureren| X[Weg]
    D -->|versturen| V[Verzonden]
    D -->|creditnota| G[Gecrediteerd]
    V -->|creditnota| G
```

### Wat verandert er aan de taakstatus Gefactureerd (A69)

- **Vandaag** zet de backoffice de status zelf, en kan ze die ongedaan maken (US-14).
- **Voorstel versie 3**: een taak wordt **Gefactureerd** zodra ze op een definitieve factuur staat (optie A) of zodra
  het goedgekeurde voorstel doorgegeven is (optie B). Op een conceptfactuur blijft ze **Afgewerkt**, maar is ze wel
  "in een concept" zodat ze niet twee keer gefactureerd wordt. Ongedaan maken kan enkel via een creditnota (optie A)
  of in het pakket (optie B). Zie US-14 (gewijzigd).
- De technieker blijft voor Gefactureerd "Afgewerkt" zien (ontwerp, T1).

---

## 6. Rollen en rechten

Voorstel voor de eerste versie (A5, A15). Nog te bevestigen door de klant (V6, V7).

| Actie                                                 | Backoffice-medewerker (en zaakvoerder) | Technieker                      |
| ----------------------------------------------------- | -------------------------------------- | ------------------------------- |
| Taak aanmaken, wijzigen, toewijzen, opnieuw toewijzen | Ja, zolang de taak niet afgewerkt is   | Nee                             |
| Opgepikte taak terugzetten naar Toegewezen            | Ja                                     | Nee                             |
| Alle taken zien                                       | Ja                                     | Nee                             |
| Eigen toegewezen taken zien                           | n.v.t.                                 | Ja                              |
| Taken van andere techniekers zien                     | Ja                                     | Nee (V7)                        |
| Taak oppikken                                         | Nee                                    | Ja, enkel eigen taken           |
| Taak afmelden (uren, notities)                        | Nee (V10)                              | Ja, enkel eigen opgepikte taken |
| Gewerkte uren wijzigen na afmelding                   | Ja, tot de taak gefactureerd is (A19)  | Nee                             |
| Afgewerkte taken exporteren                           | Ja                                     | Nee                             |
| Taak markeren als gefactureerd                        | Ja                                     | Nee                             |
| Klanten beheren                                       | Ja                                     | Nee                             |
| Gebruikers (techniekers) beheren                      | Ja (A15)                               | Nee                             |

**Vervanging bij afwezigheid** (A15):

- Als de backoffice-medewerker afwezig is, neemt de zaakvoerder over. Die heeft dezelfde rechten.
- Als een technieker ziek is, wijst de backoffice zijn taken toe aan een andere technieker (US-04).

### Rechten voor de facturatie (versie 3, voorstel: A67, A72; te bevestigen: V81)

_Gewijzigd in versie 3_: de rijen "Gewerkte uren wijzigen na afmelding", "Afgewerkte taken exporteren" en
"Taak markeren als gefactureerd" hierboven gelden zoals aangepast in US-12, US-13 en US-14.

| Actie                                                             | Backoffice-medewerker (en zaakvoerder)                 | Technieker                         | Toepassing (automatisch)  |
| ----------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------- | ------------------------- |
| Materialen invullen bij het afmelden                              | Nee (zoals afmelden, V10)                              | Ja, enkel bij eigen opgepikte taak | —                         |
| Materialen corrigeren na afmelding                                | Ja, tot de taak op een definitieve factuur staat (A64) | Nee                                | —                         |
| Eigen ingevulde materialen (aantallen) zien                       | Ja                                                     | Ja, enkel lezen                    | —                         |
| **Prijzen, tarieven en bedragen zien**                            | Ja                                                     | **Nee** (A72)                      | —                         |
| Uurtarieven en materiaallijst beheren                             | Ja (V81: enkel de zaakvoerder?)                        | Nee                                | —                         |
| Facturatiegegevens van klanten beheren                            | Ja                                                     | Nee                                | —                         |
| Conceptfacturen maken                                             | Ja (opnieuw laten berekenen)                           | Nee                                | Ja, dagelijks             |
| Conceptfactuur aanpassen of verwijderen                           | Ja                                                     | Nee                                | —                         |
| Factuur goedkeuren (definitief maken, nummer toekennen)           | Ja (V81: enkel de zaakvoerder?)                        | Nee                                | **Nee**, nooit zelf (A67) |
| Definitieve factuur wijzigen of verwijderen                       | **Nee**, voor niemand; enkel een creditnota (US-69)    | Nee                                | Nee                       |
| Creditnota maken                                                  | Ja (V81)                                               | Nee                                | Nee                       |
| Facturen versturen, doorgeven aan de boekhouding                  | Ja                                                     | Nee                                | Na goedkeuring (V62)      |
| Gegevens van het eigen bedrijf (afzender op de factuur) instellen | Ja (V81)                                               | Nee                                | —                         |

**Vervanging bij afwezigheid voor de facturatie.** Is wie goedkeurt afwezig, dan blijven de conceptfacturen
gewoon staan tot iemand met dezelfde rechten ze nakijkt. Er gaat niets automatisch weg (A67). Bij A15 (zaakvoerder
en backoffice hebben dezelfde rechten) kan de ene de andere vervangen. Mag enkel de zaakvoerder goedkeuren (V81),
dan is er niemand die vervangt: dat moet de klant dan zelf regelen.

---

## 7. User stories

Prioriteit: **Must** = nodig in de eerste versie, **Should** = liefst in de eerste versie,
**Could** = later, als er vraag naar is.

De nummering van versie 1 blijft behouden. De nieuwe stories uit het tweede gesprek hebben
nummer US-11 tot US-14. Volgorde in de flow: US-01, US-02, US-03, **US-11**, US-05, US-06, **US-12**, **US-13**, **US-14**.

**Versie 3 (facturatie)**: nieuwe stories **US-60 tot US-75** (US-15 tot US-26 en US-40 en hoger zijn in gebruik
op andere branches). Gewijzigd: **US-05**, **US-12**, **US-13**, **US-14**. Volgorde in de flow: US-05 + **US-60**,
**US-61**, US-12, **US-66**, **US-63**, **US-67**, dan **US-68** tot **US-71** (optie A) of **US-71** (optie B).
Voorwaarden vooraf: **US-62**, **US-65**, **US-73**.
Een prioriteit met "(optie A)" geldt enkel als de toepassing de bron van de factuur wordt (V60); bij optie B vervalt
die story of wordt ze kleiner, zoals erbij staat.

### US-01 Taak aanmaken (Must)

**Als** backoffice-medewerker **wil ik** een taak aanmaken met klant, locatie, instructies, datum en startuur **zodat** de technieker weet wat er waar en wanneer moet gebeuren.
Bron: eerste gesprek, 23/11/2026; "in uren gepland": tweede gesprek, 23/11/2026; verplichte velden: A14.

- **Gegeven** ik ben aangemeld als backoffice-medewerker
  **Wanneer** ik een nieuwe taak aanmaak met klant, locatie, instructies, datum en startuur, en bewaar
  **Dan** staat de taak in het takenoverzicht met status "Open".
- **Gegeven** ik maak een nieuwe taak aan
  **Wanneer** ik bewaar terwijl klant, locatie, instructies, datum of startuur ontbreekt
  **Dan** krijg ik een melding welk veld ontbreekt en wordt de taak niet bewaard.
- **Gegeven** ik maak een nieuwe taak aan
  **Wanneer** ik een geschatte duur in uren invul (niet verplicht)
  **Dan** wordt die duur bij de taak getoond.

### US-02 Taak toewijzen aan een technieker (Must)

**Als** backoffice-medewerker **wil ik** een taak aan één technieker toewijzen **zodat** duidelijk is wie ze uitvoert.
Bron: eerste gesprek, 23/11/2026; één technieker per taak, geen teams: tweede gesprek, 23/11/2026.

- **Gegeven** een taak met status "Open"
  **Wanneer** ik een technieker kies en bewaar
  **Dan** krijgt de taak status "Toegewezen" en verschijnt ze in de takenlijst van die technieker.
- **Gegeven** ik wijs een taak toe
  **Wanneer** ik de lijst met techniekers open
  **Dan** zie ik enkel actieve techniekers, en kan ik precies één technieker kiezen.

### US-03 Mijn taken bekijken (Must)

**Als** technieker **wil ik** op mijn gsm een lijst van mijn taken zien **zodat** ik weet wat ik moet doen.
Bron: eerste gesprek, 23/11/2026; gsm-gebruik: A4.

- **Gegeven** ik ben aangemeld als technieker en er zijn drie taken aan mij toegewezen
  **Wanneer** ik "Mijn taken" open
  **Dan** zie ik die drie taken, gesorteerd op datum en startuur, en geen taken van andere techniekers.
- **Gegeven** ik heb afgewerkte en niet-afgewerkte taken
  **Wanneer** ik "Mijn taken" open
  **Dan** zie ik standaard enkel de taken met status "Toegewezen" of "Opgepikt".
- **Gegeven** ik open een taak
  **Wanneer** het detail verschijnt
  **Dan** zie ik de instructies, de locatie, de klantgegevens, de datum en het startuur.
- **Gegeven** ik gebruik een gsm
  **Wanneer** ik de lijst en het detail bekijk
  **Dan** is alles leesbaar en bruikbaar zonder in te zoomen.

### US-04 Toewijzing wijzigen of taak terugzetten (Should)

**Als** backoffice-medewerker **wil ik** een taak aan een andere technieker toewijzen of een opgepikte taak terugzetten **zodat** ik kan bijsturen bij ziekte, drukte of als de klant niet thuis is.
Bron: A7 (afwezigheid) en A21 (uitzonderingen).

- **Gegeven** een taak met status "Toegewezen" aan technieker A
  **Wanneer** ik ze toewijs aan technieker B
  **Dan** verdwijnt de taak uit de lijst van A en verschijnt ze in de lijst van B.
- **Gegeven** een taak met status "Opgepikt"
  **Wanneer** ik "Terugzetten" kies
  **Dan** krijgt de taak opnieuw status "Toegewezen" en kan ik eventueel een andere technieker en een nieuwe datum kiezen.
- **Gegeven** een taak met status "Afgewerkt" of "Gefactureerd"
  **Wanneer** ik de toewijzing probeer te wijzigen
  **Dan** kan dat niet.

### US-05 Taak afmelden (Must)

**Als** technieker **wil ik** een opgepikte taak afmelden met de gewerkte uren en eventuele notities **zodat** de backoffice weet dat het werk gedaan is en het kan factureren.
Bron: eerste gesprek, 23/11/2026; uren en facturatie: tweede gesprek, 23/11/2026; vorm van de uren: A17; zonder verplaatsing: A16.

_Gewijzigd t.o.v. versie 1:_ afmelden kan enkel na het oppikken. Afmelden betekent altijd "gedaan", want een taak raakt in één keer af (tweede gesprek). De uren worden ingevuld per kwartier.

- **Gegeven** een taak met status "Opgepikt" die aan mij is toegewezen
  **Wanneer** ik "Afmelden" kies, de gewerkte uren invul (bv. 1u30) en bevestig
  **Dan** krijgt de taak status "Afgewerkt", met de ingevulde uren en het tijdstip van afmelding.
- **Gegeven** ik meld een taak af
  **Wanneer** ik geen gewerkte uren invul, of nul
  **Dan** krijg ik een melding dat de gewerkte uren verplicht zijn.
- **Gegeven** ik vul de gewerkte uren in
  **Wanneer** ik een duur kies
  **Dan** kan ik enkel kiezen per kwartier (0u15, 0u30, ...), en staat erbij dat de verplaatsing niet meetelt.
- **Gegeven** ik meld een taak af
  **Wanneer** ik een notitie invul
  **Dan** wordt die notitie bij de taak bewaard; een notitie is niet verplicht.
- **Gegeven** een taak die ik al afgemeld heb
  **Wanneer** ik ze opnieuw open
  **Dan** kan ik de uren en notities lezen, maar niet meer wijzigen.
- **Gegeven** een taak met status "Toegewezen" (nog niet opgepikt), of een taak van een andere technieker
  **Wanneer** ik die probeer af te melden
  **Dan** kan dat niet.

_Gewijzigd in versie 3_ (wijziging 3, 21/12/2026): bij het afmelden vult de technieker ook de gebruikte
materialen in. Dat staat in **US-60**. De criteria hierboven (AC-1 tot AC-6) blijven gelden. De zin "de uren
worden gebruikt om te factureren" betekent nu: de uren gaan naar de prijsberekening (US-63).

- **US-05 AC-7** (nieuw) **Gegeven** ik meld een taak af
  **Wanneer** het afmeldscherm verschijnt
  **Dan** zie ik naast uren en notities een deel "Materialen" (US-60), en zie ik nergens prijzen of bedragen.

### US-06 Takenoverzicht en opvolging (Must)

**Als** backoffice-medewerker **wil ik** een overzicht van alle taken met hun status, technieker, uren en notities **zodat** ik zie wat gepland is, wie onderweg is en wat gefactureerd kan worden.
Bron: eerste gesprek, 23/11/2026 ("De backoffice medewerker moet dat dan kunnen zien"); "Opgepikt": tweede gesprek.

- **Gegeven** er zijn taken met verschillende statussen
  **Wanneer** ik het takenoverzicht open
  **Dan** zie ik per taak de klant, de datum en het startuur, de technieker en de status.
- **Gegeven** een taak met status "Opgepikt"
  **Wanneer** ik ze in het overzicht bekijk
  **Dan** zie ik sinds wanneer ze opgepikt is.
- **Gegeven** het takenoverzicht
  **Wanneer** ik filter op status, technieker of periode
  **Dan** zie ik enkel de taken die aan de filter voldoen.
- **Gegeven** een afgewerkte taak
  **Wanneer** ik ze open
  **Dan** zie ik de gewerkte uren, de notities, wie afmeldde, wanneer de taak opgepikt en afgemeld werd, en of de uren gecorrigeerd zijn.

### US-07 Klanten bijhouden (Should)

**Als** backoffice-medewerker **wil ik** een klant één keer invoeren en bij volgende taken terug kiezen **zodat** ik de klantgegevens niet telkens opnieuw moet typen.
Bron: A3 (een klant komt bij meerdere taken terug, bv. voor jaarlijks onderhoud). Of vrije tekst bij de taak volstaat: V11.

- **Gegeven** een klant die al bestaat
  **Wanneer** ik een nieuwe taak aanmaak
  **Dan** kan ik de klant zoeken op naam en kiezen, en worden adres en contactgegevens ingevuld.
- **Gegeven** een taak voor een klant
  **Wanneer** de werklocatie verschilt van het klantadres
  **Dan** kan ik voor deze taak een andere locatie invullen.

### US-08 Techniekers beheren (Must)

**Als** backoffice-medewerker (of zaakvoerder) **wil ik** techniekers toevoegen en uitschakelen **zodat** enkel wie bij het bedrijf werkt toegang heeft.
Bron: A15; nodig om taken te kunnen toewijzen.

- **Gegeven** een nieuwe technieker
  **Wanneer** ik naam en e-mailadres invul en bewaar
  **Dan** krijgt die persoon een uitnodiging om zich aan te melden.
- **Gegeven** een technieker die vertrekt
  **Wanneer** ik die uitschakel
  **Dan** kan die zich niet meer aanmelden, maar blijven zijn afgewerkte taken en uren zichtbaar.
- **Gegeven** een technieker met taken op "Toegewezen" of "Opgepikt"
  **Wanneer** ik die uitschakel
  **Dan** krijg ik een melding dat die taken eerst opnieuw toegewezen moeten worden.

### US-09 Locatie openen in navigatie (Could)

**Als** technieker **wil ik** vanuit de taak het adres openen in mijn navigatie-app **zodat** ik het niet moet overtypen.
Bron: A4. Ligt in het verlengde van "eerst er naartoe rijden" (tweede gesprek).

- **Gegeven** een taak met een adres
  **Wanneer** ik op het adres tik
  **Dan** opent het adres in de kaarten-app van mijn gsm.

### US-10 Foto's bij afmelding (Could)

**Als** technieker **wil ik** een foto toevoegen bij mijn afmelding **zodat** de backoffice ziet wat er gedaan of vastgesteld is.
Bron: niet gevraagd; enkel als de klant dit wil (V13).

- **Gegeven** ik meld een taak af
  **Wanneer** ik een foto neem of kies
  **Dan** wordt die foto bij de afmelding bewaard en kan de backoffice ze bekijken.

### US-11 Taak oppikken (Must) _nieuw_

**Als** technieker **wil ik** aangeven dat ik aan een taak begin **zodat** de backoffice weet dat ik onderweg of bezig ben.
Bron: tweede gesprek, 23/11/2026 ("aangeven dat die technieker er aan gaat starten; eerst er naartoe rijden en dan het werk uitvoeren").

- **Gegeven** een taak met status "Toegewezen" die aan mij is toegewezen
  **Wanneer** ik "Oppikken" kies
  **Dan** krijgt de taak status "Opgepikt" en wordt het tijdstip bewaard.
- **Gegeven** een taak met status "Opgepikt"
  **Wanneer** ik de taak open
  **Dan** zie ik de knop "Afmelden" in plaats van "Oppikken".
- **Gegeven** een taak van een andere technieker
  **Wanneer** ik die probeer op te pikken
  **Dan** kan dat niet.
- **Gegeven** ik heb per ongeluk de verkeerde taak opgepikt
  **Wanneer** ik dat merk
  **Dan** vraag ik de backoffice om ze terug te zetten (US-04). De technieker kan het oppikken niet zelf ongedaan maken (A21).

### US-12 Gewerkte uren corrigeren (Must) _nieuw_

**Als** backoffice-medewerker **wil ik** de gewerkte uren van een afgewerkte taak corrigeren **zodat** er geen verkeerde uren gefactureerd worden.
Bron: uren worden gefactureerd (tweede gesprek, 23/11/2026); wie mag corrigeren: A19.

- **Gegeven** een taak met status "Afgewerkt"
  **Wanneer** ik de gewerkte uren wijzig, een reden invul en bewaar
  **Dan** worden de nieuwe uren gebruikt voor overzicht en export, en blijven de oorspronkelijke uren van de technieker zichtbaar, met wie en wanneer er gecorrigeerd werd.
- **Gegeven** ik corrigeer de uren
  **Wanneer** ik geen reden invul
  **Dan** krijg ik een melding dat de reden verplicht is.
- **Gegeven** een taak met status "Gefactureerd"
  **Wanneer** ik de uren probeer te wijzigen
  **Dan** kan dat niet.

_Gewijzigd in versie 3_: een correctie verandert nu ook een bedrag. AC-3 blijft. Erbij komen (A64, A65):

- **US-12 AC-4** **Gegeven** een afgewerkte taak die op een **conceptfactuur** staat
  **Wanneer** ik de uren corrigeer
  **Dan** wordt de lijn met de uren op het concept opnieuw berekend, en zie ik op het concept dat de uren gewijzigd zijn.
- **US-12 AC-5** **Gegeven** een taak die op een **definitieve factuur** staat (optie A) of in een doorgegeven voorstel (optie B)
  **Wanneer** ik de uren probeer te wijzigen
  **Dan** kan dat niet, en krijg ik de uitleg dat een fout enkel met een creditnota (optie A) of in het boekhoudpakket (optie B) rechtgezet kan worden.

### US-13 Afgewerkte taken exporteren voor facturatie (Must) _nieuw_

**Als** backoffice-medewerker **wil ik** de afgewerkte taken van een periode exporteren naar Excel **zodat** ik ze kan factureren in ons facturatieprogramma.
Bron: uren worden gefactureerd (tweede gesprek, 23/11/2026); export in plaats van koppeling: A18.

- **Gegeven** er zijn afgewerkte taken in november
  **Wanneer** ik de export kies voor de periode 01/11 tot 30/11, met status "Afgewerkt"
  **Dan** krijg ik een bestand dat opent in Excel, met per taak: klant, adres, datum, technieker, omschrijving, gewerkte uren (na correctie) en notities.
- **Gegeven** een export
  **Wanneer** ik het bestand open
  **Dan** staan de uren als getal (bv. 1,5 voor 1u30), zodat ik ermee kan rekenen.
- **Gegeven** een periode zonder afgewerkte taken
  **Wanneer** ik exporteer
  **Dan** krijg ik een melding dat er niets te exporteren is.

_Gewijzigd in versie 3_ (prioriteit wordt **Should**, was Must): zodra de facturatie in gebruik is, is de export
niet meer de manier om te factureren. Voorstel (A75, V84): de export **blijft bestaan** als overzicht en als
terugvaloptie (bv. als de dagelijkse facturatie een dag niet werkt), met dezelfde kolommen als vandaag. Of er
materialen of bedragen bij moeten, is open (V84). Bij optie B kan de export de manier zijn om het voorstel door te
geven, als er geen rechtstreekse koppeling mogelijk is (US-71).

### US-14 Taken markeren als gefactureerd (Should) _nieuw_

**Als** backoffice-medewerker **wil ik** afgewerkte taken markeren als gefactureerd **zodat** ik niets dubbel of niet factureer.
Bron: A20; volgt uit het gebruik van de uren voor de facturatie (tweede gesprek).

- **Gegeven** een lijst met taken op "Afgewerkt"
  **Wanneer** ik er een of meerdere aanvink en "Markeer als gefactureerd" kies
  **Dan** krijgen die taken status "Gefactureerd", met datum en wie het deed.
- **Gegeven** ik filter het overzicht op "Afgewerkt"
  **Wanneer** ik het bekijk
  **Dan** zie ik enkel taken die nog niet gefactureerd zijn.
- **Gegeven** een taak die per vergissing op "Gefactureerd" staat
  **Wanneer** ik "Markering ongedaan maken" kies
  **Dan** staat de taak terug op "Afgewerkt".

_Gewijzigd in versie 3_ (A69, A75, V84): de status Gefactureerd wordt **automatisch** gezet als de taak op een
definitieve factuur staat (optie A) of in een doorgegeven voorstel (optie B). AC-1 tot AC-3 (zelf markeren en
ongedaan maken) blijven enkel bestaan voor taken die **buiten** de toepassing gefactureerd zijn, bv. in een
overgangsperiode. Of dat nodig is, beslist de klant (V84); anders vervallen AC-1 en AC-3.

- **US-14 AC-4** **Gegeven** een taak die op een definitieve factuur staat
  **Wanneer** ik de taak open
  **Dan** zie ik status "Gefactureerd" met het factuurnummer en een link naar de factuur.
- **US-14 AC-5** **Gegeven** een taak die op een definitieve factuur staat
  **Wanneer** ik "Markering ongedaan maken" zoek
  **Dan** is die knop er niet; enkel een creditnota (US-69) zet de taak terug op "Afgewerkt".
- **US-14 AC-6** **Gegeven** een taak die op een conceptfactuur staat
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt die taak niet op een tweede concept.

### US-60 Materialen registreren bij het afmelden (Must) _nieuw in versie 3_

**Als** technieker **wil ik** bij het afmelden invullen welke materialen ik gebruikt heb, hoeveel en in welke eenheid **zodat** ze correct aangerekend worden en niet vergeten worden.
Bron: wijziging 3, 21/12/2026 ("eventuele bijkomende materialen (vermeld in de afgewerkte taak)"). Vorm: A63. Vandaag bestaat dit niet (US-05, ontwerp T3).

- **US-60 AC-1** **Gegeven** ik meld een opgepikte taak af
  **Wanneer** ik "Materiaal toevoegen" kies, een materiaal uit de lijst zoek en kies, en een aantal invul
  **Dan** staat het materiaal met aantal en eenheid (bv. "2 stuks", "1,5 meter") in de afmelding.
- **US-60 AC-2** **Gegeven** het materiaal staat niet in de lijst
  **Wanneer** ik "Ander materiaal" kies
  **Dan** kan ik een korte omschrijving, een aantal en een eenheid invullen; de backoffice vult de prijs later in (US-61).
- **US-60 AC-3** **Gegeven** ik heb geen materiaal gebruikt
  **Wanneer** ik afmeld zonder materialen
  **Dan** lukt dat; materialen zijn niet verplicht ("eventuele", wijziging 3).
- **US-60 AC-4** **Gegeven** ik vul een aantal in
  **Wanneer** het aantal nul, negatief of onrealistisch hoog is (grens: V70)
  **Dan** krijg ik een melding en wordt er niets bewaard.
- **US-60 AC-5** **Gegeven** ik ben technieker
  **Wanneer** ik materialen kies of mijn afgewerkte taak bekijk
  **Dan** zie ik geen prijzen of bedragen (A72).
- **US-60 AC-6** **Gegeven** ik gebruik een gsm
  **Wanneer** ik materialen toevoeg
  **Dan** kan ik zoeken in de lijst met enkele letters en het aantal kiezen met grote knoppen, zonder in te zoomen.
- **US-60 AC-7** **Gegeven** een afgemelde taak
  **Wanneer** ik ze opnieuw open
  **Dan** zie ik de materialen die ik invulde, enkel lezen (zoals de uren, US-05).

### US-61 Materialen nakijken en corrigeren (Must) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** de materialen van een afgewerkte taak nakijken en corrigeren **zodat** er geen verkeerd of vergeten materiaal gefactureerd wordt.
Bron: volgt uit wijziging 3 en het patroon van US-12; A64.

- **US-61 AC-1** **Gegeven** een afgewerkte taak met materialen
  **Wanneer** ik de taak open
  **Dan** zie ik per materiaal de omschrijving, het aantal, de eenheid, de prijs en het bedrag.
- **US-61 AC-2** **Gegeven** een afgewerkte taak die nog niet op een definitieve factuur staat
  **Wanneer** ik een materiaal toevoeg, een aantal wijzig of een materiaal schrap, een reden invul en bewaar
  **Dan** wordt de wijziging bewaard, blijft zichtbaar wat de technieker oorspronkelijk invulde, met wie en wanneer er gecorrigeerd werd.
- **US-61 AC-3** **Gegeven** een "ander materiaal" zonder prijs
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt de taak wel op een concept, maar kan dat concept niet goedgekeurd worden tot de prijs ingevuld is ("Vul de prijs in voor: koperen bocht 1/4").
- **US-61 AC-4** **Gegeven** een taak die op een definitieve factuur staat
  **Wanneer** ik de materialen probeer te wijzigen
  **Dan** kan dat niet (zie US-12 AC-5).

### US-62 Uurtarieven en materiaallijst beheren (Must) _nieuw in versie 3_

**Als** backoffice-medewerker (of zaakvoerder) **wil ik** de uurtarieven en de materiaallijst met prijzen beheren **zodat** de toepassing de juiste prijzen berekent.
Bron: wijziging 3 ("prijsberekening"). Welke tarieven er zijn en wie ze beheert: V65 tot V73, V81. Voorlopig: A65.

- **US-62 AC-1** **Gegeven** ik ben aangemeld als backoffice-medewerker
  **Wanneer** ik het uurtarief invul (bedrag in euro, exclusief btw) en bewaar
  **Dan** gebruikt de toepassing dat tarief voor alle **nieuwe** prijsberekeningen vanaf dat moment.
- **US-62 AC-2** **Gegeven** een materiaallijst
  **Wanneer** ik een materiaal toevoeg met omschrijving, eenheid en verkoopprijs per eenheid (exclusief btw)
  **Dan** kan de technieker het kiezen bij het afmelden (US-60).
- **US-62 AC-3** **Gegeven** een materiaal dat niet meer gebruikt wordt
  **Wanneer** ik het uitschakel
  **Dan** verschijnt het niet meer in de keuzelijst van de technieker, maar blijft het zichtbaar op oude taken en facturen.
- **US-62 AC-4** **Gegeven** ik wijzig een prijs of tarief
  **Wanneer** ik bewaar
  **Dan** veranderen definitieve facturen niet, en wordt de wijziging vastgelegd met oude en nieuwe waarde, wie en wanneer (US-74).
- **US-62 AC-5** **Gegeven** er staan conceptfacturen klaar
  **Wanneer** ik een prijs wijzig
  **Dan** krijg ik de vraag of de bestaande concepten herberekend moeten worden (A65).
- **US-62 AC-6** **Gegeven** ik ben technieker
  **Wanneer** ik de tarieven of de prijzen van de materiaallijst probeer te openen
  **Dan** kan dat niet.

### US-63 Prijs van een afgewerkte taak berekenen (Must) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** dat de toepassing per afgewerkte taak automatisch de prijs berekent **zodat** ik die niet zelf moet uitrekenen.
Bron: wijziging 3 ("Daarvoor is dus ook een prijsberekening nodig in de backend"). Rekenregels: voorlopig A65 en A71; te bevestigen in V64 tot V73.

- **US-63 AC-1** **Gegeven** een afgewerkte taak met 1u30 gewerkt (na correctie), een uurtarief van € 60,00 en 2 stuks van een materiaal van € 12,50
  **Wanneer** de prijs berekend wordt
  **Dan** zijn er twee lijnen: "Arbeid 1,5 uur × € 60,00 = € 90,00" en "Materiaal 2 stuks × € 12,50 = € 25,00", samen € 115,00 exclusief btw. _(Bedragen zijn een rekenvoorbeeld, geen tarief van de klant.)_
- **US-63 AC-2** **Gegeven** een berekende prijs
  **Wanneer** de btw berekend wordt
  **Dan** gebruikt de toepassing de btw-keuze van de taak of de klant (A71), en staat het btw-bedrag per tarief apart.
- **US-63 AC-3** **Gegeven** een taak of klant zonder btw-keuze
  **Wanneer** de prijs berekend wordt
  **Dan** wordt de btw niet geraden; het concept toont "Kies het btw-tarief" en kan niet goedgekeurd worden.
- **US-63 AC-4** **Gegeven** bedragen met centen
  **Wanneer** er gerekend wordt
  **Dan** wordt elk bedrag op de cent juist berekend en volgens een vaste, beschreven afrondingsregel afgerond (welke regel: V64, Bijlage A), zodat dezelfde taak altijd hetzelfde bedrag geeft.
- **US-63 AC-5** **Gegeven** de uren
  **Wanneer** de prijs berekend wordt
  **Dan** worden de uren gebruikt zoals ingevuld of gecorrigeerd, zonder afronding, tot klantvraag #53 en V69 beantwoord zijn.
- **US-63 AC-6** **Gegeven** een verplaatsing
  **Wanneer** de prijs berekend wordt
  **Dan** wordt er geen verplaatsing aangerekend (A16), tenzij V67 anders beslist.

### US-64 Klantspecifieke tarieven en kortingen (Could) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** voor een klant een ander tarief of een korting instellen **zodat** afspraken met vaste klanten automatisch toegepast worden.
Bron: niet in de input; enkel als de klant dit nodig heeft (V71, V72). Niet in de kleinste eerste versie (A65).

- **US-64 AC-1** **Gegeven** een klant met een afgesproken uurtarief
  **Wanneer** de prijs van zijn taak berekend wordt
  **Dan** gebruikt de toepassing het tarief van de klant in plaats van het gewone tarief.
- **US-64 AC-2** **Gegeven** een conceptfactuur
  **Wanneer** ik een korting toevoeg (bedrag of percentage, V71)
  **Dan** staat de korting als aparte lijn op de factuur en wordt de btw op het bedrag na korting berekend (te bevestigen door de boekhouder, V64).

### US-65 Facturatiegegevens van de klant (Must) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** bij een klant de gegevens bijhouden die op een factuur nodig zijn **zodat** de factuur juist en volledig is.
Bron: volgt uit wijziging 3. Welke gegevens wettelijk nodig zijn: V62 (onderzoeker en boekhouder). Voorlopig: A76.

- **US-65 AC-1** **Gegeven** een klant
  **Wanneer** ik de klant bewerk
  **Dan** kan ik aanduiden of het een **particulier** of een **onderneming** is, en bij een onderneming het ondernemingsnummer (btw-nummer) invullen.
- **US-65 AC-2** **Gegeven** een klant waarbij het facturatieadres verschilt van het werkadres (bv. eigenaar en huurder, V74)
  **Wanneer** ik een apart facturatieadres invul
  **Dan** komt dat adres op de factuur en blijft het werkadres bij de taak.
- **US-65 AC-3** **Gegeven** een klant
  **Wanneer** ik een facturatie-e-mailadres invul
  **Dan** wordt dat adres gebruikt om de factuur te versturen (US-70).
- **US-65 AC-4** **Gegeven** een onderneming
  **Wanneer** ik een ondernemingsnummer invul in een verkeerde vorm
  **Dan** krijg ik een melding en wordt er niets bewaard.
- **US-65 AC-5** **Gegeven** een klant zonder de verplichte facturatiegegevens
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt zijn taak op een concept met de melding welk gegeven ontbreekt, en kan het concept niet goedgekeurd worden.

### US-66 Dagelijks automatisch conceptfacturen opmaken (Must) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** dat de toepassing elke dag automatisch facturen opmaakt van de afgewerkte taken **zodat** er snel en zonder overtypen gefactureerd wordt.
Bron: wijziging 3 ("automatisch, dagelijks, facturen opgemaakt"). Tijdstip: A66, V80. Bundeling: A70, V74. Concept eerst: A67.

- **US-66 AC-1** **Gegeven** er zijn vandaag drie taken afgemeld die nog op geen factuur staan
  **Wanneer** de dagelijkse facturatie loopt (A66)
  **Dan** staan er drie **conceptfacturen** klaar (één per taak, A70), elk met de berekende prijs (US-63).
- **US-66 AC-2** **Gegeven** de dagelijkse facturatie liep gisteren niet (bv. storing)
  **Wanneer** ze vandaag loopt
  **Dan** worden ook de taken van gisteren meegenomen, en geen enkele taak komt twee keer op een factuur.
- **US-66 AC-3** **Gegeven** de dagelijkse facturatie loopt twee keer op dezelfde dag (bv. herstart)
  **Wanneer** ze klaar is
  **Dan** zijn er geen dubbele concepten.
- **US-66 AC-4** **Gegeven** de dagelijkse facturatie is gelopen
  **Wanneer** ik mij aanmeld als backoffice-medewerker
  **Dan** zie ik hoeveel conceptfacturen er klaarstaan en hoeveel ervan een probleem hebben (bv. ontbrekende prijs of btw-keuze).
- **US-66 AC-5** **Gegeven** een conceptfactuur
  **Wanneer** de dagelijkse facturatie klaar is
  **Dan** is er **niets** naar de klant of naar het boekhoudpakket verstuurd en heeft het concept nog geen factuurnummer (A67).
- **US-66 AC-6** **Gegeven** de dagelijkse facturatie loopt vast of mislukt
  **Wanneer** ik mij aanmeld
  **Dan** zie ik dat ze niet gelukt is en kan ik ze opnieuw starten; Jurgen krijgt een melding (A66).
- **US-66 AC-7** **Gegeven** een taak die afgemeld werd ná het tijdstip van de dagelijkse facturatie
  **Wanneer** de facturatie de volgende dag loopt
  **Dan** komt de taak dan op een concept.

### US-67 Conceptfactuur nakijken, aanpassen en goedkeuren (Must) _nieuw in versie 3_

**Als** backoffice-medewerker (of zaakvoerder) **wil ik** de conceptfacturen nakijken, aanpassen en goedkeuren **zodat** er geen fout naar de klant gaat.
Bron: volgt uit wijziging 3; goedkeuring vóór verzending: A67, V62. Wie goedkeurt: V81.

- **US-67 AC-1** **Gegeven** er staan conceptfacturen klaar
  **Wanneer** ik het overzicht "Te factureren" open
  **Dan** zie ik per concept de klant, de taak (taaknummer, datum, soort werk), het totaal exclusief en inclusief btw, en eventuele problemen.
- **US-67 AC-2** **Gegeven** een concept
  **Wanneer** ik een lijn toevoeg, wijzig of schrap (bv. een verplaatsing of een vergeten werk) en bewaar
  **Dan** worden de totalen en de btw opnieuw berekend.
- **US-67 AC-3** **Gegeven** een concept zonder problemen
  **Wanneer** ik "Goedkeuren" kies en bevestig
  **Dan** wordt het concept definitief (optie A, US-68) of doorgegeven (optie B, US-71).
- **US-67 AC-4** **Gegeven** een concept met een probleem (ontbrekende prijs, btw-keuze of klantgegeven)
  **Wanneer** ik "Goedkeuren" kies
  **Dan** kan dat niet, en zie ik wat ik eerst moet invullen.
- **US-67 AC-5** **Gegeven** een concept dat niet gefactureerd mag worden (bv. garantie, gratis nazicht)
  **Wanneer** ik "Concept verwijderen" kies en een reden invul
  **Dan** verdwijnt het concept, staat de taak terug als "te factureren" of, als ik "Niet factureren" kies, als afgesloten zonder factuur (V78).
- **US-67 AC-6** **Gegeven** meerdere concepten zonder problemen
  **Wanneer** ik er meerdere aanvink en "Goedkeuren" kies
  **Dan** worden ze allemaal goedgekeurd, elk met een eigen nummer (optie A).

### US-68 Definitieve factuur met doorlopend nummer (Must, optie A) _nieuw in versie 3_

**Als** zaakvoerder **wil ik** dat elke goedgekeurde factuur een doorlopend nummer krijgt en daarna niet meer te wijzigen is **zodat** mijn facturatie wettelijk in orde is.
Bron: volgt uit wijziging 3; de wettelijke regels (vorm van het nummer, vermeldingen) zoekt de onderzoeker uit (V62). Bij optie B vervalt deze story: het boekhoudpakket nummert.

- **US-68 AC-1** **Gegeven** de laatste definitieve factuur heeft nummer N
  **Wanneer** ik een concept goedkeur
  **Dan** krijgt die factuur nummer N+1 in dezelfde reeks, met de factuurdatum van de goedkeuring (V62).
- **US-68 AC-2** **Gegeven** twee mensen keuren op hetzelfde moment een concept goed
  **Wanneer** beide goedkeuringen bewaard worden
  **Dan** krijgen ze elk een ander, opeenvolgend nummer, zonder gat en zonder dubbel nummer.
- **US-68 AC-3** **Gegeven** een conceptfactuur die verwijderd wordt
  **Wanneer** ik de nummering bekijk
  **Dan** is er geen gat, want een concept heeft nog geen nummer (A68).
- **US-68 AC-4** **Gegeven** een definitieve factuur
  **Wanneer** iemand (ook de backoffice of de toepassing zelf) probeert een lijn, bedrag, klantgegeven of datum te wijzigen of de factuur te verwijderen
  **Dan** kan dat niet.
- **US-68 AC-5** **Gegeven** een definitieve factuur
  **Wanneer** ik ze open
  **Dan** zie ik de factuur met alle wettelijk verplichte vermeldingen (lijst: V62) en kan ik een pdf downloaden.
- **US-68 AC-6** **Gegeven** de klant gebruikte vóór de toepassing al een nummerreeks
  **Wanneer** de facturatie in gebruik genomen wordt
  **Dan** start de toepassing op het nummer dat de klant opgeeft (V82).
- **US-68 AC-7** **Gegeven** een klantgegeven (bv. adres) wijzigt na het definitief maken
  **Wanneer** ik de oude factuur open
  **Dan** staan de gegevens erop zoals ze waren op het moment van definitief maken.

### US-69 Creditnota maken (Must, optie A) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** een fout op een definitieve factuur rechtzetten met een creditnota **zodat** de klant en de boekhouding een juist beeld hebben.
Bron: volgt uit de onveranderlijkheid van een definitieve factuur (US-68). Volledig of gedeeltelijk: V78. Bij optie B vervalt deze story.

- **US-69 AC-1** **Gegeven** een definitieve factuur
  **Wanneer** ik "Creditnota maken" kies, een reden invul en bevestig
  **Dan** ontstaat een creditnota voor het volledige bedrag (A68), met een eigen nummer volgens de regels van V62, die verwijst naar de oorspronkelijke factuur, en krijgt de factuur status "Gecrediteerd".
- **US-69 AC-2** **Gegeven** een gecrediteerde factuur
  **Wanneer** de creditnota definitief is
  **Dan** staan de taken van die factuur terug op "Afgewerkt" en kan ik er een nieuw concept van maken.
- **US-69 AC-3** **Gegeven** een creditnota
  **Wanneer** ze definitief is
  **Dan** kan ze niet meer gewijzigd of verwijderd worden, en wordt ze verstuurd en doorgegeven zoals een factuur.

### US-70 Factuur versturen naar de klant (Should, optie A) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** een definitieve factuur naar de klant sturen vanuit de toepassing **zodat** ik ze niet apart moet mailen.
Bron: volgt uit wijziging 3. Kanaal: V63 (Peppol) en V75 (mail, papier). Bij optie B vervalt deze story: het pakket verstuurt.

- **US-70 AC-1** **Gegeven** een definitieve factuur voor een klant met facturatie-e-mailadres
  **Wanneer** ik "Versturen" kies
  **Dan** krijgt de klant een mail met de factuur als pdf, en krijgt de factuur status "Verzonden" met datum.
- **US-70 AC-2** **Gegeven** een klant voor wie een gestructureerde e-factuur verplicht is (V63)
  **Wanneer** ik de factuur verstuur
  **Dan** wordt ze verstuurd op de manier die daarvoor vereist is (uit te zoeken, V63), en niet enkel als pdf per mail.
- **US-70 AC-3** **Gegeven** een klant zonder e-mailadres
  **Wanneer** ik de factuur wil versturen
  **Dan** kan ik de pdf downloaden om af te drukken, en duid ik zelf aan dat ze verzonden is.
- **US-70 AC-4** **Gegeven** het versturen mislukt
  **Wanneer** ik de factuur bekijk
  **Dan** zie ik dat ze niet verzonden is en kan ik het opnieuw proberen; de factuur zelf blijft ongewijzigd.

### US-71 Facturen of voorstellen doorgeven aan de boekhouding (Must) _nieuw in versie 3_

**Als** zaakvoerder **wil ik** dat de facturen (optie A) of de factuurvoorstellen (optie B) bij de boekhouding of in het boekhoudpakket terechtkomen **zodat** niets twee keer ingegeven moet worden.
Bron: volgt uit wijziging 3; programma en manier: V61, V76. Kleinste versie: een export per periode (A75).

- **US-71 AC-1** _(optie A)_ **Gegeven** definitieve facturen en creditnota's van een periode
  **Wanneer** ik "Doorgeven aan de boekhouding" kies
  **Dan** krijgt de boekhouder ze in de vorm die hij vraagt (V76), en zie ik per factuur dat ze doorgegeven is.
- **US-71 AC-2** _(optie B)_ **Gegeven** een goedgekeurd voorstel
  **Wanneer** het doorgegeven wordt aan het boekhoudpakket (koppeling of bestand, V61)
  **Dan** staat het als factuur of concept in het pakket, en zie ik in de toepassing dat het doorgegeven is.
- **US-71 AC-3** _(optie B)_ **Gegeven** het pakket geeft een factuurnummer terug (als de koppeling dat toelaat)
  **Wanneer** ik de taak open
  **Dan** zie ik dat factuurnummer.
- **US-71 AC-4** **Gegeven** het doorgeven mislukt
  **Wanneer** ik het overzicht bekijk
  **Dan** zie ik wat niet doorgegeven is en kan ik het opnieuw proberen, zonder dat iets dubbel doorgegeven wordt.

### US-72 Facturen raadplegen (Must) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** alle facturen en creditnota's kunnen terugvinden **zodat** ik een vraag van een klant of de boekhouder kan beantwoorden.
Bron: volgt uit wijziging 3; bewaring: V77.

- **US-72 AC-1** **Gegeven** het facturenoverzicht
  **Wanneer** ik filter op periode, klant of status (Concept, Definitief, Verzonden, Gecrediteerd)
  **Dan** zie ik de facturen met nummer, datum, klant, totaal en status.
- **US-72 AC-2** **Gegeven** een factuur
  **Wanneer** ik ze open
  **Dan** zie ik de lijnen, de taken waarop ze gebaseerd is (met link) en de geschiedenis: gemaakt, goedgekeurd, verzonden, doorgegeven, gecrediteerd, telkens met wie en wanneer.
- **US-72 AC-3** **Gegeven** een klant
  **Wanneer** ik de klant open
  **Dan** zie ik ook zijn facturen.

### US-73 Gegevens van het eigen bedrijf instellen (Must, optie A) _nieuw in versie 3_

**Als** zaakvoerder **wil ik** de gegevens van mijn bedrijf instellen die op elke factuur komen **zodat** de factuur volledig is.
Bron: volgt uit wijziging 3; welke gegevens: V62. Bij optie B vervalt deze story (het pakket kent die gegevens).

- **US-73 AC-1** **Gegeven** de facturatie wordt in gebruik genomen
  **Wanneer** de bedrijfsgegevens die op een factuur moeten staan (bv. naam, adres en ondernemingsnummer; de volledige lijst volgt uit V62) niet ingevuld zijn
  **Dan** kan er geen enkele factuur goedgekeurd worden.
- **US-73 AC-2** **Gegeven** ik wijzig een bedrijfsgegeven
  **Wanneer** ik bewaar
  **Dan** veranderen bestaande definitieve facturen niet; enkel nieuwe facturen krijgen het nieuwe gegeven.

### US-74 Spoor van facturatiehandelingen en prijswijzigingen (Must) _nieuw in versie 3_

**Als** zaakvoerder **wil ik** dat elke belangrijke handeling op prijzen en facturen vastgelegd wordt **zodat** ik achteraf kan nagaan wie wat deed, bv. bij een vraag van de klant, de boekhouder of een controle.
Bron: volgt uit wijziging 3 en ADR-0007 (auditlogboek); details in Bijlage A.

- **US-74 AC-1** **Gegeven** iemand maakt, wijzigt of verwijdert een concept, keurt een factuur goed, verstuurt ze, geeft ze door of maakt een creditnota
  **Wanneer** de handeling gelukt is
  **Dan** is vastgelegd wie, wanneer, welke factuur en welke handeling.
- **US-74 AC-2** **Gegeven** iemand wijzigt een uurtarief, een materiaalprijs of de bedrijfsgegevens
  **Wanneer** de wijziging bewaard is
  **Dan** zijn de oude en de nieuwe waarde terug te vinden, met wie en wanneer.
- **US-74 AC-3** **Gegeven** de dagelijkse facturatie loopt
  **Wanneer** ze klaar is (of mislukt)
  **Dan** is vastgelegd wanneer ze liep, hoeveel concepten ze maakte en of er een fout was.

### US-75 Betalingen opvolgen (Could) _nieuw in versie 3, niet in de eerste stap_

**Als** zaakvoerder **wil ik** zien welke facturen betaald zijn **zodat** ik weet wie ik moet herinneren.
Bron: niet in de input. Voorlopig niet in scope (A73, V79). Bij optie B gebeurt dit in het boekhoudpakket.

- **US-75 AC-1** **Gegeven** een verzonden factuur
  **Wanneer** ik ze als betaald aanduid
  **Dan** staat ze als betaald, met datum.
- **US-75 AC-2** **Gegeven** het facturenoverzicht
  **Wanneer** ik filter op "Niet betaald, vervallen"
  **Dan** zie ik de facturen waarvan de vervaldag voorbij is.

---

## 8. Gegevens

Functionele beschrijving, geen databaseontwerp.

### Taak

| Veld                               | Toelichting                                         | Bron                                              |
| ---------------------------------- | --------------------------------------------------- | ------------------------------------------------- |
| Omschrijving / instructies         | Wat er gedaan moet worden (bv. nazicht, onderhoud)  | Eerste gesprek; soort werk: tweede gesprek        |
| Locatie                            | Adres waar het werk gebeurt                         | Eerste gesprek                                    |
| Klant                              | Voor wie het werk is                                | Eerste gesprek                                    |
| Geplande datum en startuur         | Wanneer de taak moet gebeuren; verplicht            | "in uren gepland", tweede gesprek; invulling: A22 |
| Geschatte duur                     | In uren; niet verplicht                             | A22                                               |
| Toegewezen technieker              | Precies één technieker                              | Eerste en tweede gesprek ("geen teams")           |
| Status                             | Open, Toegewezen, Opgepikt, Afgewerkt, Gefactureerd | Opgepikt: tweede gesprek; Gefactureerd: A20       |
| Opgepikt op                        | Tijdstip van oppikken (automatisch)                 | Tweede gesprek; tijdstip bewaren: A16             |
| Gefactureerd op, gefactureerd door | Bij status Gefactureerd                             | A20                                               |
| Aangemaakt door, aangemaakt op     | Voor opvolging                                      | Aanname                                           |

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

_Gewijzigd in versie 3_ (US-65, A76), extra velden voor de facturatie:

| Veld                            | Toelichting                                                                          | Bron     |
| ------------------------------- | ------------------------------------------------------------------------------------ | -------- |
| Soort klant                     | Particulier of onderneming                                                           | A76; V2  |
| Ondernemingsnummer (btw-nummer) | Enkel bij een onderneming                                                            | A76; V62 |
| Btw-keuze                       | Welk btw-tarief of welke regeling standaard geldt (lijst bepaald door de boekhouder) | A71; V64 |
| Facturatieadres                 | Enkel als het verschilt van het klantadres                                           | A76; V74 |
| Facturatie-e-mailadres          | Voor het versturen van facturen                                                      | A76; V75 |
| Gegevens voor e-facturatie      | Wat nodig is om via Peppol te versturen (uit te zoeken)                              | V63      |
| Afgesproken tarief, korting     | Enkel als US-64 gebouwd wordt                                                        | V71, V72 |

### Materiaal (materiaallijst, versie 3)

| Veld                              | Toelichting                                                        | Bron             |
| --------------------------------- | ------------------------------------------------------------------ | ---------------- |
| Omschrijving                      | Bv. "Filter binnenunit"                                            | Wijziging 3; A63 |
| Eenheid                           | Bv. stuk, meter, kilogram                                          | A63; V70         |
| Verkoopprijs per eenheid          | Exclusief btw, in euro                                             | A65; V70, V73    |
| Btw-tarief (indien per materiaal) | Enkel als de boekhouder zegt dat dit per materiaal kan verschillen | V64              |
| Actief ja/nee                     | Uitgeschakeld materiaal verschijnt niet meer in de keuzelijst      | US-62            |

Aankoopprijs en marge zitten niet in de kleinste versie (A65, V70).

### Materiaallijn (hoort bij één afmelding, versie 3)

| Veld                                          | Toelichting                                                                      | Bron             |
| --------------------------------------------- | -------------------------------------------------------------------------------- | ---------------- |
| Materiaal uit de lijst, of vrije omschrijving | "Ander materiaal" als het niet in de lijst staat                                 | Wijziging 3; A63 |
| Aantal en eenheid                             | Bv. 2 stuks; aantal met decimalen mogelijk (bv. 1,5 meter)                       | A63, V70         |
| Ingevuld door, ingevuld op                    | De technieker, bij het afmelden                                                  | US-60            |
| Gecorrigeerd door, gecorrigeerd op, reden     | Bij een correctie door de backoffice; de oorspronkelijke waarde blijft zichtbaar | US-61; A64       |

### Tarief (versie 3)

| Veld                    | Toelichting                                                                                | Bron             |
| ----------------------- | ------------------------------------------------------------------------------------------ | ---------------- |
| Uurtarief               | Exclusief btw. Voorlopig één tarief voor alle werk (A65)                                   | Wijziging 3; V65 |
| Geldig vanaf            | Zodat een prijswijziging oude berekeningen niet verandert                                  | US-62 AC-4       |
| Mogelijke uitbreidingen | Per soort werk, per technieker, toeslag avond of weekend, verplaatsing, minimum of forfait | V65–V68          |

### Factuur (en creditnota, versie 3)

Bij optie B (V60) heet dit een **factuurvoorstel**, zonder nummer, pdf of verzending.

| Veld                                                       | Toelichting                                                                                         | Bron             |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------- |
| Soort                                                      | Factuur of creditnota                                                                               | US-69            |
| Status                                                     | Concept, Definitief, Verzonden, Gecrediteerd (optie A); Concept, Goedgekeurd, Doorgegeven (optie B) | A68              |
| Factuurnummer                                              | Enkel bij Definitief; doorlopend, zonder gaten (regels: V62)                                        | US-68; A68       |
| Factuurdatum                                               | De dag van goedkeuring (V62)                                                                        | US-68            |
| Klantgegevens op de factuur                                | Een **kopie** van de facturatiegegevens van de klant op het moment van definitief maken             | US-68 AC-7       |
| Gegevens van het eigen bedrijf                             | Een kopie op het moment van definitief maken                                                        | US-73            |
| Totaal exclusief btw, btw per tarief, totaal inclusief btw | Berekend uit de lijnen, in eurocent                                                                 | US-63; Bijlage A |
| Btw-vermelding                                             | Bv. een vermelding bij verlegging (tekst: V64)                                                      | V64              |
| Verwijzing naar de oorspronkelijke factuur                 | Enkel bij een creditnota                                                                            | US-69            |
| Reden                                                      | Bij een creditnota of een verwijderd concept                                                        | US-67, US-69     |
| Gemaakt, goedgekeurd, verzonden, doorgegeven               | Telkens wie en wanneer                                                                              | US-72, US-74     |
| Vervaldag, betaald op                                      | Enkel als US-75 gebouwd wordt                                                                       | V79              |

### Factuurlijn

| Veld            | Toelichting                                                                  |
| --------------- | ---------------------------------------------------------------------------- |
| Soort lijn      | Arbeid, materiaal, of een lijn die de backoffice toevoegt (bv. verplaatsing) |
| Omschrijving    | Bv. "Onderhoud airco, taak #1042 — 1,5 uur"                                  |
| Aantal, eenheid | Uren of hoeveelheid materiaal                                                |
| Eenheidsprijs   | Exclusief btw, een kopie op het moment van berekenen                         |
| Btw-tarief      | Per lijn (V64)                                                               |
| Lijnbedrag      | Aantal × eenheidsprijs, in eurocent (afronding: Bijlage A)                   |
| Taak            | Op welke taak de lijn gebaseerd is                                           |

### Gegevens van het eigen bedrijf (versie 3, optie A)

Naam, adres, ondernemingsnummer en de andere gegevens die wettelijk op een factuur moeten (V62), plus de
startwaarde van de nummering (V82). Eén set per installatie: elke klant van Elmija heeft een eigen omgeving
(tech-stack: een eigen Supabase-project per klant).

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
- _Versie 3_: een **afmelding** heeft nul of meer **materiaallijnen**; een materiaallijn verwijst naar hoogstens één **materiaal** uit de lijst (of heeft een vrije omschrijving).
- _Versie 3_: een **factuur** hoort bij precies één **klant** en heeft één of meer **factuurlijnen**.
- _Versie 3_: een **taak** staat op hoogstens één niet-gecrediteerde **factuur** (concept of definitief). Na een creditnota kan ze op een nieuwe factuur. Bij bundeling (V74) kan één factuur meerdere taken bevatten.
- _Versie 3_: een **creditnota** verwijst naar precies één **factuur**.

### Persoonsgegevens en GDPR

- Klantgegevens (naam, adres, telefoon, e-mail) zijn **persoonsgegevens** als het om particulieren gaat. We bewaren enkel wat nodig is om de taak uit te voeren en te factureren.
- Gegevens van techniekers zijn ook persoonsgegevens: naam, e-mail, gewerkte uren en de tijdstippen van oppikken en afmelden. Die tijdstippen tonen wanneer iemand vertrekt en klaar is. De klant moet de techniekers informeren dat dit geregistreerd wordt en waarvoor (facturatie, tweede gesprek; zie V14).
- Omdat de uren voor de facturatie dienen, moeten afgewerkte taken waarschijnlijk minstens zo lang bewaard worden als de boekhouding vraagt. De klant beslist de bewaartermijn (V15).
- Data wordt in de EU bewaard (volgens de technologiekeuzes van het project).

**Aanvulling versie 3 (facturatie):**

- Een factuur aan een **particulier** bevat persoonsgegevens (naam, adres, eventueel e-mail). Grondslag is
  vermoedelijk de uitvoering van de overeenkomst en de wettelijke verplichting om facturen te bewaren; dat is onze
  lezing en geen juridisch advies (bevestigen bij de klant of zijn adviseur, samen met de privacydocumentatie, issue #88).
- Een factuur aan een **onderneming** bevat ondernemingsgegevens (naam, ondernemingsnummer). Bij een eenmanszaak
  zijn dat ook persoonsgegevens.
- Op een factuur komt **niet meer dan nodig**: geen telefoonnummer of interne opmerkingen van de klant (bv. "sleutel
  bij de buren"), geen notities van de technieker, tenzij de klant dat uitdrukkelijk wil (V74).
- **Bewaarplicht**: facturen moeten wettelijk een bepaalde tijd bewaard worden. Hoe lang, en in welke vorm, zoekt de
  onderzoeker uit en bevestigt de boekhouder (V77). Gevolg: een klant die vraagt om gewist te worden (P8 in het ontwerp),
  kan van definitieve facturen **niet** gewist worden zolang de bewaarplicht loopt. Dat moet in de privacydocumentatie staan.
- **Na de bewaartermijn**: wat met oude facturen, taken en klantgegevens gebeurt (wissen, anonimiseren), beslist de klant (V15, V77).
- Prijzen en bedragen zijn geen persoonsgegevens, maar wel **bedrijfsgevoelig**: de technieker ziet ze niet (A72).
- Het auditlogboek (ADR-0007) bewaart 12 maanden en geen vrije tekst. De geschiedenis van een factuur (wie keurde
  goed, wie crediteerde) moet mogelijk **zo lang als de factuur** bewaard worden. Zie Bijlage A en B.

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

### Koppelingen voor de facturatie (versie 3)

_Gewijzigd in versie 3_: A18 ("geen koppeling") geldt niet meer voor de facturatie. Welke koppeling nodig is, hangt af
van V60 (optie A of B) en van het programma van de klant (V61). **Niets hiervan is gekozen**; zie Bijlage B.

| Tool                                              | Richting                                    | Optie A (toepassing is de bron)                                               | Optie B (voorstel naar het pakket)                            | Bron / vraag |
| ------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------ |
| Boekhoudpakket van de klant of boekhouder         | Toepassing → boekhouding                    | Verkoopfacturen en creditnota's doorgeven (export, mail of koppeling, V76)    | Factuurvoorstellen erin zetten (koppeling of importbestand)   | V61, V76     |
| Boekhoudpakket                                    | Boekhouding → toepassing                    | Niet nodig (tenzij betalingen opvolgen, US-75)                                | Factuurnummer terugkrijgen, als het pakket dat toelaat        | V61, V79     |
| Peppol (via een toegangspunt, een externe dienst) | Toepassing → klant (onderneming)            | Nodig als de e-facturatieverplichting geldt (V63)                             | Gebeurt door het pakket, als het pakket dat ondersteunt       | V63          |
| E-mail                                            | Toepassing → klant                          | Factuur als pdf (US-70); vraagt een eigen mailafzender (ontwerp K6, nog open) | Niet nodig                                                    | V75          |
| Klantenlijst uit het boekhoudpakket               | Boekhouding → toepassing (eenmalig of vast) | Bestaande klanten met facturatiegegevens overnemen                            | Klanten moeten in beide systemen hetzelfde zijn (klantnummer) | V16, V83     |
| Materiaal- of prijslijst (Excel, leverancier)     | Bestand → toepassing (eenmalig)             | Startlijst van materialen en prijzen                                          | Idem, of de artikels van het pakket gebruiken                 | V70          |

---

## 10. Niet in scope (eerste versie)

Voorstel; de klant kan items naar voren halen.

**Vandaag (versie 2)** factureert de klant zelf, in een eigen programma. De toepassing levert enkel de uren via
een CSV-export en een status Gefactureerd die de backoffice zelf zet. Met versie 3 komt de facturatie **wel** in
scope (wijziging 3). Wat hieronder doorstreept staat, is daardoor gewijzigd.

- ~~Rechtstreekse koppeling met boekhouding, facturatie, loonadministratie of agenda (wel een export naar Excel).~~ _Gewijzigd in versie 3_: een koppeling met de boekhouding of het boekhoudpakket kan nodig zijn (hoofdstuk 9, V60, V61). Loonadministratie en agenda blijven buiten scope.
- ~~Facturen of offertes opmaken in de toepassing.~~ _Gewijzigd in versie 3_: facturen (of factuurvoorstellen, V60) zijn in scope. **Offertes** blijven buiten scope.
- Verplaatsingstijd of kilometers registreren (A16; V9). _Versie 3_: verplaatsing aanrekenen is een open vraag (V67); tot dan kan de backoffice een lijn toevoegen op een concept (US-67 AC-2).
- Gegevens over airco-toestellen per klant, wettelijke attesten of logboeken (V19).
- Terugkerende taken, bv. automatisch jaarlijks onderhoud plannen. Is voor een aircobedrijf mogelijk interessant voor een volgende versie.
- ~~Materiaal- of voorraadbeheer (gebruikte onderdelen, koelmiddel).~~ _Gewijzigd in versie 3_: gebruikte materialen **registreren** is in scope (US-60). **Voorraadbeheer** (wat er in de bestelwagen of het magazijn ligt, bestellen bij leveranciers, aankoopprijzen) blijft buiten scope.

Nieuw buiten scope met versie 3 (voorstel, A62, A73):

- **Betalingen opvolgen**, herinneringen en aanmaningen (US-75, Could; V79).
- **Automatisch versturen zonder goedkeuring**: elke factuur wordt eerst door een mens nagekeken (A67, V62).
- **Gedeeltelijke creditnota's**: in de kleinste versie enkel een volledige creditnota, gevolgd door een nieuwe factuur (A68, V78).
- **Klantspecifieke tarieven, kortingen, toeslagen en forfaits** (US-64, Could), tenzij V65 tot V72 anders beslissen.
- **Voorschotfacturen, abonnementen of onderhoudscontracten** met vaste prijs.
- **Facturen in een andere munt dan euro of in een andere taal dan Nederlands.**
- **Aankoopfacturen** (van leveranciers) en de rest van de boekhouding: dat blijft bij de boekhouder of het pakket.
- **Een betaalknop of online betalen** op de factuur.
- Handtekening van de klant bij afmelding.
- Kalenderweergave met slepen, routeplanning.
- Werken zonder internetverbinding (offline).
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

### Wat versie 3 verandert aan de bestaande aannames

| #   | Status na wijziging 3 (21/12/2026)                                                                                                                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A16 | **Blijft** voor de registratie (de uren zijn de tijd bij de klant). Of de verplaatsing **aangerekend** wordt, is nu een rekenregel: V67. Tot dan geen verplaatsingskost (A65). |
| A17 | **Blijft** (invullen per kwartier). Of er bij het factureren afgerond wordt, hangt af van klantvraag #53 en V69.                                                               |
| A18 | **Vervallen voor de facturatie**: er komt facturatie in de toepassing, met een koppeling of een uitwisseling met de boekhouding (V60, V61). De export blijft (A75).            |
| A19 | **Uitgebreid**: corrigeren kan tot de taak op een definitieve factuur staat (US-12 AC-4, AC-5), en geldt ook voor materialen (A64).                                            |
| A20 | **Gewijzigd**: Gefactureerd wordt automatisch gezet door de facturatie (A69).                                                                                                  |

### Nieuwe aannames in versie 3 (facturatie)

Bescheiden keuzes zodat de analyse leesbaar en klein blijft. Niets hiervan staat in de input; alles moet bevestigd worden.

| #   | Aanname                                                                                                                                                                                                                                                                                                                                                                                                                                       | Te bevestigen via |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| A60 | Het factureren is vandaag handwerk in een eigen programma, per periode: de uren komen uit de CSV-export; prijzen, materialen en btw worden daar toegevoegd.                                                                                                                                                                                                                                                                                   | V61               |
| A61 | Gebruikte materialen staan vandaag hoogstens in de vrije notities van de afmelding (of op papier).                                                                                                                                                                                                                                                                                                                                            | V61, V85          |
| A62 | **Kleinste eerste stap**: materialen registreren, prijzen berekenen en elke dag conceptfacturen of -voorstellen klaarzetten (US-60 tot US-63, US-65 tot US-67). Definitief maken, versturen en doorgeven volgen zodra V60 beslist is.                                                                                                                                                                                                         | V60               |
| A63 | De technieker kiest materialen uit een **materiaallijst** die de backoffice beheert, met een aantal; de eenheid komt uit de lijst. Staat het er niet in, dan vult hij "ander materiaal" in (omschrijving, aantal, eenheid) en vult de backoffice de prijs in. Materialen zijn niet verplicht.                                                                                                                                                 | V70, V85          |
| A64 | De backoffice kan materialen corrigeren (met reden) tot de taak op een definitieve factuur staat; wat de technieker invulde blijft zichtbaar (zoals A19 voor uren).                                                                                                                                                                                                                                                                           | V21               |
| A65 | **Eenvoudigste prijsregels**: één uurtarief exclusief btw voor alle werk; de uren zoals ingevuld of gecorrigeerd, zonder afronding; geen verplaatsing, minimum, forfait, toeslag, korting of klantspecifiek tarief; per materiaal één verkoopprijs exclusief btw (geen marge op aankoopprijs). Prijzen worden vastgezet op het moment dat een concept gemaakt wordt; na een prijswijziging kan de backoffice de concepten laten herberekenen. | V65–V73           |
| A66 | De dagelijkse facturatie loopt **één keer per dag, na de werkdag** (uur: V80), ook in het weekend, voor alle afgewerkte taken die nog op geen factuur staan, ook oudere die gemist werden. Mislukt ze, dan ziet de backoffice dat en krijgt Jurgen een melding.                                                                                                                                                                               | V80               |
| A67 | **Alles start als concept**: de toepassing verstuurt of nummert niets zonder dat iemand goedkeurt. De backoffice-medewerker en de zaakvoerder mogen beiden goedkeuren (zoals A15).                                                                                                                                                                                                                                                            | V62, V81          |
| A68 | Een factuur heeft de statussen Concept, Definitief, Verzonden, Gecrediteerd (optie A). Het **nummer wordt pas bij goedkeuring** toegekend, zodat een verwijderd concept geen gat geeft. Een creditnota crediteert in de eerste versie altijd de **volledige** factuur.                                                                                                                                                                        | V62, V78          |
| A69 | Een taak wordt automatisch **Gefactureerd** zodra ze op een definitieve factuur staat (A) of het voorstel doorgegeven is (B). Een creditnota zet ze terug op Afgewerkt.                                                                                                                                                                                                                                                                       | V84               |
| A70 | **Eén conceptfactuur per taak**. Bundelen per klant per dag of per periode is een open vraag (V74).                                                                                                                                                                                                                                                                                                                                           | V74               |
| A71 | De toepassing **kiest het btw-tarief of de btw-regeling niet zelf**. Per klant (en eventueel per taak) kiest de backoffice uit een vaste lijst die de boekhouder bevestigt. Zonder keuze kan een concept niet goedgekeurd worden.                                                                                                                                                                                                             | V64               |
| A72 | De **technieker ziet geen prijzen of bedragen**, enkel wat hij zelf invulde (uren, materialen en aantallen).                                                                                                                                                                                                                                                                                                                                  | V81               |
| A73 | **Betalingen opvolgen** zit niet in deze versie.                                                                                                                                                                                                                                                                                                                                                                                              | V79               |
| A74 | Alle bedragen worden exact in **eurocent** berekend en bewaard, zonder tussentijdse afronding buiten de vaste afrondingsregel (Bijlage A). Hoe de btw afgerond wordt (per lijn of op het totaal), bevestigt de boekhouder.                                                                                                                                                                                                                    | V64               |
| A75 | De **CSV-export blijft** bestaan, ongewijzigd, als overzicht en terugvaloptie. Zelf markeren als gefactureerd blijft enkel voor taken die buiten de toepassing gefactureerd zijn (overgangsperiode).                                                                                                                                                                                                                                          | V84               |
| A76 | Bij een klant komen erbij: soort klant (particulier of onderneming), ondernemingsnummer, btw-keuze, apart facturatieadres en facturatie-e-mailadres.                                                                                                                                                                                                                                                                                          | V62, V74, V83     |
| A77 | Er is één set bedrijfsgegevens (afzender) per installatie; elke klant van Elmija heeft een eigen omgeving.                                                                                                                                                                                                                                                                                                                                    | V62               |

---

## 12. Open vragen voor de klant

**Versie 2**: er zijn **geen blokkerende vragen meer**. De vragen die vroeger blokkerend waren, zijn vervangen door
een aanname (zie de kolom "Aanname"). Het ontwerp kon starten. Jurgen bevestigt deze vragen later
met de klant; als een antwoord afwijkt van de aanname, wordt het ontwerp bijgestuurd.

**Versie 3 (facturatie)**: zie "Open vragen over de facturatie" onderaan. **V60 tot V64 zijn blokkerend**:
de designer kan het deel facturatie pas ontwerpen als die beantwoord zijn.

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

_Versie 3_: V2 (particulieren of bedrijven), V12 (boekhoudprogramma), V15 (bewaartermijn), V16 (klantenlijst overnemen)
en V20 (afronding, ook klantvraag #53) worden met de facturatie **belangrijker**. Ze zijn hieronder opgenomen in V61, V63,
V69, V77 en V83.

### Open vragen over de facturatie (versie 3, 21/12/2026)

Vragen met **(B)** zijn **blokkerend**: zonder antwoord kan de designer het deel facturatie niet ontwerpen.
Vragen met **(O)** moet de **onderzoeker** uitzoeken (wettelijke regels); de klant of zijn boekhouder bevestigt.
De andere vragen hebben een voorlopige aanname en zijn niet blokkerend.

**Eerst te beantwoorden (blokkerend)**

**V60 (B)** _De belangrijkste vraag._ Wie maakt de echte factuur?

- **Optie A**: de toepassing maakt zelf de factuur, met nummer, pdf en creditnota, en verstuurt ze; de boekhouder krijgt een kopie.
- **Optie B**: de toepassing maakt elke dag een factuurvoorstel (klant, werk, uren, materialen, prijzen), en uw boekhoudprogramma maakt daar de echte factuur van, nummert ze en verstuurt ze.

Beide kunnen. Het verschil zit in wie verantwoordelijk is voor de wettelijke regels, en in welke koppeling nodig is (zie hoofdstuk 5). Wat heeft uw voorkeur? Bespreek het gerust met uw boekhouder.

**V61 (B)** Met welk boekhoud- of facturatieprogramma werkt u vandaag (naam en versie), en wie gebruikt het: u, de backoffice of uw boekhouder? Hoe maakt u nu een factuur, van de CSV-export tot de verzending? Kunt u ons twee of drie echte facturen tonen (klantgegevens gerust onleesbaar gemaakt)? _(Vroeger V12.)_

**V62 (B, O)** Welke regels gelden voor uw facturen: welke vermeldingen moeten erop staan, hoe moet de nummering verlopen (één reeks, per jaar, een aparte reeks voor creditnota's), welke factuurdatum? En wil u elke factuur **eerst nakijken** vóór ze vertrekt, of mag de toepassing ze ooit automatisch versturen? _(Aanname A67: altijd eerst nakijken.)_

**V63 (B, O)** **E-facturatie via Peppol.** Er is in België een verplichting om facturen tussen Belgische btw-plichtige ondernemingen als gestructureerde e-factuur (via het Peppol-netwerk) te versturen. Wat dat precies inhoudt (vanaf wanneer, voor wie, uitzonderingen, ontvangen en versturen), zoekt de onderzoeker uit; daar vullen we in deze analyse niets voor in. Aan u de vragen: factureert u aan ondernemingen, aan particulieren of aan beide (vroeger V2)? Bent u al aangesloten op Peppol, bv. via uw boekhoudprogramma?

**V64 (B, O)** **Btw.** Welke btw-tarieven en -regelingen gebruikt u vandaag? Wij kennen de regels niet voor uw situatie en vullen niets in. Aandachtspunten om met uw boekhouder te bekijken (zoals Jurgen ze aanbracht; de voorwaarden zijn niet nagegaan):

- het verlaagde tarief (6 %) naast het gewone tarief (21 %) bij renovatie van een woning ouder dan 10 jaar: geldt dat voor uw werk (onderhoud, nazicht, herstelling), en wat moet de klant daarvoor verklaren?
- de regeling medecontractant (btw-verlegging) bij werken in onroerende staat voor btw-plichtige klanten: geldt dat voor aircowerken, en welke vermelding moet er dan op de factuur?
- kan het tarief per lijn verschillen (arbeid en materiaal), en moet de btw per lijn of op het totaal afgerond worden?

**Over de prijzen** _(Aanname A65: één uurtarief, geen extra regels.)_

- **V65** Rekent u één uurtarief voor al het werk, of een ander tarief per soort werk (nazicht, onderhoud, herstelling) of per technieker?
- **V66** Rekent u meer aan 's avonds, in het weekend, op feestdagen of bij dringend werk? Zo ja, hoeveel en vanaf welk uur?
- **V67** Rekent u de verplaatsing aan? Als vast bedrag per bezoek, per kilometer, per zone, of op basis van de tijd? _(Aanname A16: de toepassing registreert enkel de tijd bij de klant.)_
- **V68** Is er een minimum (bv. altijd minstens één uur), een vaste prijs voor bepaald werk (bv. een standaardonderhoud), of een startbedrag per bezoek?
- **V69** Hoe rondt u de uren af op de factuur: per kwartier, per half uur, per uur, en naar boven of naar het dichtstbijzijnde? _(Zie ook klantvraag #53 en vroeger V20. Aanname: niet afronden.)_
- **V70** Welke materialen rekent u aan (onderdelen, filters, koelmiddel, klein materiaal)? Heeft u al een lijst met prijzen (Excel, prijslijst van uw leverancier)? Rekent u een vaste verkoopprijs, of de aankoopprijs plus een marge? In welke eenheden (stuk, meter, kilogram)? Wie houdt de prijzen bij? Wat is een redelijk maximum per lijn (om tikfouten op te vangen)?
- **V71** Geeft u soms kortingen? Als bedrag of als percentage, op de hele factuur of op een lijn?
- **V72** Heeft u klanten met andere afspraken, bv. een vast tarief of een onderhoudscontract?
- **V73** Staan uw prijzen vandaag inclusief of exclusief btw (bv. voor particulieren)?

**Over de facturen**

- **V74** Wilt u één factuur per taak, of alle taken van een klant per dag of per maand samen op één factuur? Gaat de factuur soms naar iemand anders dan de klant waar gewerkt wordt (eigenaar, syndicus, hoofdkantoor)? Wat moet er op de factuur staan over het werk: enkel "onderhoud airco", of ook de notities van de technieker? _(Aanname A70: één factuur per taak.)_
- **V75** Hoe krijgt uw klant de factuur: per mail als pdf, via Peppol, op papier? Van welk e-mailadres moet de mail komen?
- **V76** Hoe moeten de facturen bij uw boekhouder komen: via uw boekhoudprogramma, als bestand, per mail, via een platform dat hij gebruikt?
- **V77 (O)** Hoe lang moet u facturen wettelijk bewaren, en in welke vorm? Wat gebeurt er na die termijn met oude facturen, taken en klantgegevens? _(Vroeger V15; de onderzoeker zoekt de termijn uit.)_
- **V78** Hoe zet u vandaag een fout op een factuur recht? Volstaat het om de hele factuur te crediteren en een nieuwe te maken? En hoe gaat u om met werk dat niet gefactureerd wordt (garantie, gratis nazicht)?
- **V79** Wilt u in de toepassing opvolgen welke facturen betaald zijn, of doet u dat in uw boekhoudprogramma? _(Aanname A73: niet in de toepassing.)_
- **V80** Op welk uur moet de toepassing de facturen van de dag klaarzetten? Ook in het weekend?
- **V81** Wie mag prijzen en tarieven wijzigen, en wie mag facturen goedkeuren en crediteren: u en de backoffice-medewerker, of enkel u? Mogen de techniekers prijzen of bedragen zien? Wie keurt goed als u allebei afwezig bent? _(Aanname A67, A72.)_
- **V82** Wat is het nummer van uw laatste factuur, en moet de toepassing die reeks verderzetten? Wanneer wilt u starten met factureren in de toepassing (bv. bij het begin van een maand of jaar)?
- **V83** Welke klantgegevens heeft u vandaag al voor de facturatie (ondernemingsnummer, facturatieadres, e-mail)? Staan die in uw boekhoudprogramma, en moeten we ze overnemen? _(Vroeger V16.)_
- **V84** Als de facturatie werkt: wilt u de CSV-export en de knop "Markeer als gefactureerd" nog houden? Moeten er materialen of bedragen bij in de export? _(Aanname A75.)_

**Over de techniekers en de gsm**

- **V85** Hoe noteren de techniekers nu welk materiaal ze gebruikt hebben? Kennen ze de namen van de onderdelen goed genoeg om ze in een lijst op te zoeken? Hoeveel verschillende materialen zijn er ongeveer?
- **V86** Om de prijsberekening te testen: kunt u voor drie tot vijf echte taken van de laatste maanden laten zien wat er gefactureerd is (uren, materialen, prijzen, btw, totaal)? Die gebruiken we als controle.

---

## Bijlage A: Kwaliteits- en beveiligingseisen voor de facturatie (versie 3)

Functionele eisen, nog geen technische keuzes. Bron: volgt uit wijziging 3 en de regels van het project
(`docs/tech-stack.md`, ADR-0007).

**Rechten**

- Prijzen, tarieven, bedragen en facturen zijn enkel zichtbaar voor de backoffice en de zaakvoerder (A72, V81). De technieker
  ziet ze nergens, ook niet in een lijst, een melding, een bestand of de broncode van een pagina.
- Elke handeling op prijzen en facturen controleert de rol op de server, en wordt getest (zoals de bestaande acties).
- De dagelijkse facturatie draait zonder gebruiker. Ze mag enkel concepten maken; ze kan niets goedkeuren, nummeren,
  versturen of crediteren (A67).

**Spoor (auditlog)**

- Vast te leggen, met wie, wanneer en welk object (US-74): concept gemaakt (automatisch of manueel), concept gewijzigd,
  concept verwijderd, factuur goedgekeurd (met nummer), verzonden, doorgegeven aan de boekhouding, creditnota gemaakt,
  materialen gecorrigeerd, uurtarief of materiaalprijs gewijzigd (oude en nieuwe waarde), bedrijfsgegevens gewijzigd,
  dagelijkse facturatie gelopen of mislukt.
- Het bestaande auditlogboek (ADR-0007) bewaart 12 maanden, zonder oude en nieuwe waarden en zonder vrije tekst. Voor
  facturen en prijzen is mogelijk meer nodig (oude en nieuwe prijs, bewaring zo lang als de factuur). Dat is een
  aandachtspunt voor het ontwerp (Bijlage B), geen keuze.

**Onveranderlijkheid**

- Een definitieve factuur en een definitieve creditnota kunnen door niemand gewijzigd of verwijderd worden, ook niet
  door de toepassing zelf of door een fout in de code. Dit moet getest worden zoals het auditlogboek (ADR-0007).
- Alles wat op een definitieve factuur staat (klantgegevens, bedrijfsgegevens, prijzen, btw), is een **kopie** op het moment
  van goedkeuring. Latere wijzigingen aan de klant, de prijslijst of de bedrijfsgegevens veranderen ze niet.
- Nummering: doorlopend, zonder gaten en zonder dubbele nummers, ook als twee mensen tegelijk goedkeuren of de
  dagelijkse facturatie tegelijk loopt (US-68 AC-2).

**Nauwkeurigheid**

- Bedragen in **eurocent** (gehele getallen), nooit met kommagetallen die afrondingsfouten geven (A74). Uren staan al als
  minuten (ontwerp, hoofdstuk 6).
- Eén beschreven afrondingsregel, op één plaats: per lijn of op het totaal, en hoe de btw afgerond wordt (V64). Het totaal
  op de factuur is altijd gelijk aan de som van wat op de factuur staat.
- Aantallen van materialen met decimalen (bv. 1,5 meter) worden exact berekend.
- Datums en "de dag van" volgen de Belgische tijd, zoals de export (ontwerp B4).

**Persoons- en ondernemingsgegevens**

- Enkel wat op de factuur nodig is (hoofdstuk 8, "Persoonsgegevens en GDPR"), in de EU bewaard.
- Een pdf of bestand met facturen wordt niet in een openbare link of in de URL gezet, en is enkel beschikbaar voor wie
  de factuur mag zien.
- Bewaring volgens de wettelijke termijn (V77); daarna wissen of anonimiseren volgens de keuze van de klant.

**Betrouwbaarheid van de dagelijkse facturatie**

- Ze mag twee keer lopen of een dag overslaan zonder dubbele of ontbrekende concepten (US-66 AC-2, AC-3).
- Een mislukking is zichtbaar voor de backoffice en meldt zich bij Jurgen (A66).

**Testbaarheid**

- De rekenregels worden beschreven als tabellen met voorbeelden (invoer en verwacht bedrag), op basis van echte
  facturen van de klant (V86). Elk voorbeeld wordt een test.
- Nummering bij gelijktijdigheid, onveranderlijkheid, rechten (technieker ziet geen bedragen) en de dagelijkse run
  (opnieuw lopen, dag overslaan) krijgen elk een eigen test.
- Verzending en koppelingen worden getest tegen een testomgeving van de betrokken dienst, nooit tegen echte klanten.

**Na de bouw**

- Facturatie is een **grote wijziging**: volgens `CLAUDE.md` is daarna een beveiligingsaudit door de security-auditor nodig.

---

## Bijlage B: Aandachtspunten voor het ontwerp (versie 3)

Dit zijn **geen keuzes**. Het zijn punten die de designer (en waar nodig Jurgen, via een ADR) moet afwegen. Wat een
nieuwe dependency, een nieuwe leverancier of een afwijking van een ADR vraagt, heeft eerst de goedkeuring van Jurgen nodig (`CLAUDE.md`).

1. **Bouwen of koppelen.** Facturen (nummering, pdf, Peppol) zelf bouwen, of koppelen met een bestaand boekhoud- of
   facturatiepakket of met een Peppol-toegangspunt (een externe dienst). Volgt uit V60, V61 en V63. Een externe dienst is een
   nieuwe leverancier: verwerkersovereenkomst, data in de EU, kost per klant, testomgeving, en waarschijnlijk een nieuwe ADR.
2. **Dagelijkse taak.** Er is vandaag geen geplande taak in de toepassing. Mogelijkheden zijn bv. een geplande functie bij de
   hosting (Vercel, ADR-0004: geen Vercel-specifieke pakketten zonder goedkeuring) of een geplande taak in de database
   (Supabase; ADR-0007 noemt `pg_cron` als latere mogelijkheid). Aandacht voor: opnieuw kunnen lopen zonder dubbels, een
   gemiste dag, de Belgische tijd (zomer- en wintertijd), en een melding bij een mislukking.
3. **Pdf-generatie.** Een factuur als pdf vraagt waarschijnlijk een nieuwe dependency of dienst. Ook: hoe de pdf bewaard wordt
   (Supabase Storage is beslist voor bestanden), en dat een pdf na goedkeuring niet meer verandert.
4. **Nummering zonder gaten bij gelijktijdigheid.** Twee goedkeuringen tegelijk, of een goedkeuring tijdens de dagelijkse run,
   mogen geen gat of dubbel nummer geven. Een gewone teller in de database kan gaten geven bij een afgebroken transactie; dat
   moet bewust ontworpen en getest worden.
5. **Onveranderlijkheid in de database.** Naar het voorbeeld van de trigger op het auditlogboek (ADR-0007), met dezelfde eerlijke
   beperking (wie databasetoegang heeft, kan ze omzeilen).
6. **Auditlogboek en bewaring.** De bewaring van 12 maanden en de regels "geen oude en nieuwe waarden, geen vrije tekst" uit
   ADR-0007 passen mogelijk niet voor factuur- en prijsgeschiedenis. Een andere aanpak is een **afwijking van ADR-0007** of een
   nieuwe ADR, en vraagt goedkeuring van Jurgen.
7. **Gegevensmodel bij optie B.** Wat de toepassing bewaart als het pakket de echte factuur maakt (voorstel, verband met het
   factuurnummer), en hoe klanten in beide systemen hetzelfde blijven.
8. **Impact op wat al gebouwd is.** De status Gefactureerd, de acties "Markeer als gefactureerd" en "Markering ongedaan maken"
   (B1, B3), de export (B4), de urencorrectie (B3) en het afmeldscherm (T3) veranderen. Vooral het ongedaan maken van
   Gefactureerd botst met een definitieve factuur (US-14 gewijzigd).
9. **Afmelden op de gsm.** Materialen toevoegen moet snel blijven met één hand en zonder in te zoomen; de toepassing werkt niet
   offline (V17). Ingevulde materialen mogen niet verloren gaan bij een slechte verbinding.
10. **Nieuwe dependencies en diensten** (pdf, e-mail met eigen afzender: ontwerp K6 nog open, Peppol, koppeling met een
    pakket) vragen elk de goedkeuring van Jurgen.
11. **Configuratie per klant.** Bedrijfsgegevens, tarieven en nummering zijn per installatie verschillend (eigen Supabase-project
    per klant); sleutels voor externe diensten horen in omgevingsvariabelen, nooit in de code.
