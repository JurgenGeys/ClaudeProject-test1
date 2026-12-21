# Functionele analyse: Taakplanning

|               |                                                                                                                                                                                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp** | taakplanning                                                                                                                                                                                                                                                                            |
| **Status**    | Versie 3.2: wijziging "facturatie", met de beslissingen van Jurgen over V60 (optie B), V61 (exportbestand) en V64 (21 % btw). Versie 2 blijft geldig. Het deel facturatie heeft **geen blokkerende vragen meer** en is klaar voor ontwerp, met aannames die nog bevestigd moeten worden |
| **Bronnen**   | Eerste gesprek, 23/11/2026 (`docs/input/taakplanning/2026-11-23-eerste-gesprek.txt`); tweede gesprek, 23/11/2026 (antwoorden van de klant, doorgegeven door Jurgen); wijziging 3, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-facturatie.txt`, letterlijk van Jurgen)     |
| **Datum**     | 21/12/2026 (versie 2: 23/11/2026)                                                                                                                                                                                                                                                       |

## Wijzigingslog

Dit document is een levende specificatie: elke wijziging komt hieronder, en gewijzigde of vervallen
onderdelen blijven zichtbaar met een markering (_gewijzigd in versie 3_, _vervallen in versie 3_).

| Versie | Datum      | Bron                                                                                | Wat is er veranderd                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------ | ---------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | 23/11/2026 | Eerste gesprek                                                                      | Eerste analyse: US-01 tot US-10, A1 tot A11, V1 tot V19.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2      | 23/11/2026 | Tweede gesprek                                                                      | Oppikken, uren corrigeren, export en status Gefactureerd: US-11 tot US-14, A12 tot A22, V20 tot V24.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 3      | 21/12/2026 | Wijziging 3 (Jurgen, 21/12/2026: `2026-12-21-wijziging-facturatie.txt`, letterlijk) | **Facturatie**: materialen registreren bij het afmelden, een prijsberekening in de backend, en dagelijks automatisch facturen opmaken op basis van gepresteerde tijd en materialen. Nieuwe user stories **US-60 tot US-75**, aannames **A60 tot A77**, open vragen **V60 tot V86**. Gewijzigd: US-05, US-12, US-13, US-14, hoofdstuk 5, 6, 8, 9, 10. Nieuw: Bijlage A (kwaliteits- en beveiligingseisen) en Bijlage B (aandachtspunten voor ontwerp).                                                                                                                                                                                                                                                                                                                                                    |
| 3.1    | 21/12/2026 | Beslissing Jurgen, 21/12/2026 16:16, commentaar op issue #241                       | **V60 beantwoord: optie B.** "Ons systeem moet alle factuurdata aanleveren (uitgevoerde werken, tijd, kosten) maar niet de facturatie zelf afhandelen." Daardoor: optie A **vervallen**; **US-68, US-69, US-70, US-73 vervallen**; **V62 vervallen**; **US-71 wordt Must** (doorgeven aan het boekhoudpakket). Nieuw: US-76 (antwoord van het pakket verwerken), A78 tot A80, V87 tot V89. V63 niet meer blokkerend; V75 en V82 vervallen; vooronderzoek (Peppol, 6 %-tarief, verlegging) bij V64 opgenomen als te bevestigen door de boekhouder. A77 vervallen. Aangepast: samenvatting, begrippen, hoofdstuk 5 (proces en diagrammen), 6 (rechten), 7 (US-12, US-14, US-61, US-65 tot US-67, US-71, US-72, US-74), 8, 9, 10, 11 (A67, A68, A69, A77), 12 (V63, V64 met vooronderzoek), Bijlage A en B. |
| 3.2    | 21/12/2026 | Beslissing Jurgen, 21/12/2026 16:29, commentaar op issue #241                       | **V61 beantwoord: exportbestand**, geen rechtstreekse koppeling (koppeling naar "Niet in scope / later"). Aanleveren = het bestand downloaden; Gefactureerd = handmatige bevestiging (geen terugmelding uit het pakket). **V64 beantwoord: één btw-tarief van 21 %**; geen verlegging en geen 6 % in deze versie. Nieuw: A81 (generiek CSV-formaat, vast te leggen door de designer), A82 (één btw-tarief), V90 (welk pakket en welk bestandsformaat; niet blokkerend). Gewijzigd: US-62, US-63, US-65, US-66, US-71, US-72, US-74, US-76, status "Geweigerd" vervallen, hoofdstuk 5, 6, 8, 9, 10, A62, A68, A69, A71, A78, A79, V87, V88, Bijlage A en B. **Geen blokkerende vragen meer.**                                                                                                             |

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
> Voor versie 3 (facturatie) heeft Jurgen de belangrijkste scopevraag beantwoord (V60, 21/12/2026): de toepassing
> **levert alle factuurdata aan** (uitgevoerde werken, tijd, kosten), maar **factureert niet zelf**. Het boekhoudpakket
> van de klant maakt, nummert en verstuurt de factuur (optie B). Op 21/12/2026 (16:29) besliste Jurgen ook dat de
> voorstellen als **exportbestand** aangeleverd worden, zonder rechtstreekse koppeling (V61), en dat de toepassing
> **één btw-tarief van 21 %** gebruikt (V64). Er zijn **geen blokkerende vragen meer**. Welk pakket de klant gebruikt en
> welk bestandsformaat het inleest, blijft open (V90); tot dan legt de designer een generiek CSV-formaat vast (A81).
> De wettelijke regels (btw, e-facturatie, bewaring) zijn in dit document **niet ingevuld**: wat het vooronderzoek
> vond, staat bij V64 als niet bevestigd.

---

## 1. Samenvatting

Het bedrijf doet nazicht en onderhoud van aircos en gaf opdrachten via papieren bonnen door, wat te traag werkte (tweede gesprek, 23/11/2026). Versie 2 vervangt de bon: de backoffice plant en wijst taken toe, de technieker pikt op en meldt af met uren en notities, en de backoffice exporteert de uren om zelf te factureren (eerste en tweede gesprek). Versie 3 vraagt dat er op basis van de gepresteerde tijd en de gebruikte materialen **automatisch en dagelijks facturen opgemaakt** worden, met een prijsberekening in de toepassing (wijziging 3, Jurgen, 21/12/2026). Jurgen besliste dat de toepassing alle factuurdata aanlevert maar de facturatie niet zelf afhandelt: het boekhoudpakket van de klant maakt, nummert en verstuurt de factuur, ook via Peppol (V60, optie B, 21/12/2026). De toepassing registreert materialen bij het afmelden, berekent prijzen met één btw-tarief van 21 % (V64), zet elke dag nakijkbare **factuurvoorstellen** klaar en levert de goedgekeurde voorstellen aan als **exportbestand** voor het pakket, waarna de backoffice handmatig bevestigt dat ze gefactureerd zijn (V61); welk pakket en welk bestandsformaat precies, is nog te bevestigen (V90).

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
- **Factuurvoorstel** (onze term): de gegevens van een factuur (klant, uitgevoerde werken, tijd, materialen, prijzen, btw) die de toepassing klaarzet en doorgeeft, en die in het boekhoudpakket van de klant tot een echte factuur gemaakt worden (V60, optie B). Zo lang de backoffice het nog nakijkt, heet het een **conceptvoorstel**.
- **Exportbestand voor het pakket** (onze term, versie 3.2): het bestand met goedgekeurde voorstellen dat de backoffice downloadt en in het boekhoudpakket inleest (V61). Dit is een ander bestand dan de CSV-export van de taken (US-13).
- **Boekhoudpakket** (onze term): het boekhoud- of facturatieprogramma van de klant of zijn boekhouder. Dat maakt, nummert, verstuurt en bewaart de facturen (V60, V61).
- ~~**Conceptfactuur**, **Definitieve factuur**~~ _Vervallen in versie 3.1_ (V60, optie B): de toepassing maakt geen echte facturen en kent geen factuurnummers toe.
- **Creditnota**: een document dat een (deel van een) factuur ongedaan maakt. _Versie 3.1_: wordt gemaakt in het boekhoudpakket, niet in de toepassing.
- **Peppol**: een Europees netwerk om facturen gestructureerd (als gegevensbestand, niet als pdf) van boekhoudprogramma naar boekhoudprogramma te sturen. _Versie 3.1_: het versturen via Peppol gebeurt door het boekhoudpakket (V63).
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
een prijsberekening nodig in de backend." De rest van dit proces is een voorstel (A60 tot A80).

**Scopebeslissing (V60, beantwoord).** Jurgen koos op 21/12/2026 voor **optie B** (commentaar op issue #241):
"Ons systeem moet alle factuurdata aanleveren (uitgevoerde werken, tijd, kosten) maar niet de facturatie zelf afhandelen."

De toepassing:

- **doet wel**: materialen registreren, prijzen berekenen, elke dag **factuurvoorstellen** klaarzetten, die laten nakijken
  en goedkeuren, en ze **aanleveren aan het boekhoudpakket** van de klant als **exportbestand** dat de backoffice
  downloadt en in het pakket inleest (V61, beslist 21/12/2026 16:29; een rechtstreekse koppeling is "later", hoofdstuk 10);
- **doet niet**: factuurnummers toekennen, wettelijke vermeldingen invullen, pdf-facturen maken, facturen versturen
  (per mail of via Peppol), creditnota's maken, facturen wettelijk bewaren. Dat doet het **boekhoudpakket**.

_Vervallen in versie 3.1_ (21/12/2026, reden: keuze voor optie B): **optie A** ("de toepassing is de bron van de factuur")
en de vergelijkingstabel tussen beide opties. De stories die enkel bij optie A hoorden (US-68, US-69, US-70, US-73)
zijn vervallen; zie hoofdstuk 7.

| #   | Stap                                                                                                                                                      | Wie                      | Bron                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------- |
| 1   | Technieker meldt af met gewerkte uren, notities en de **gebruikte materialen** (wat, hoeveel, eenheid)                                                    | Technieker               | Wijziging 3; A63             |
| 2   | Backoffice kijkt uren en materialen na en corrigeert zo nodig                                                                                             | Backoffice-medewerker    | US-12, US-61; A64            |
| 3   | Elke dag, op een vast moment, maakt de toepassing **conceptvoorstellen** van de afgewerkte taken die nog in geen voorstel staan                           | Toepassing (automatisch) | Wijziging 3; tijdstip: A66   |
| 4   | De toepassing berekent per lijn de prijs: uren maal uurtarief, materialen maal prijs, plus **21 % btw** (V64)                                             | Toepassing (automatisch) | Wijziging 3; regels: V65–V73 |
| 5   | Backoffice kijkt de conceptvoorstellen na, past ze zo nodig aan en keurt goed                                                                             | Backoffice-medewerker    | A67                          |
| 6   | Backoffice **downloadt het exportbestand** met de goedgekeurde voorstellen; die krijgen daardoor status **Aangeleverd**                                   | Backoffice-medewerker    | V61 (beslist); A81           |
| 7   | Backoffice (of boekhouder) leest het bestand in het pakket in; het pakket maakt, nummert en verstuurt de factuur (ook via Peppol als dat moet)            | Backoffice, pakket       | V60; V63; V90                |
| 8   | Backoffice **bevestigt handmatig** dat de voorstellen in het pakket gefactureerd zijn; lukte het inlezen niet, dan zet ze het voorstel terug naar concept | Backoffice-medewerker    | US-76; A78, A79              |
| 9   | Bij bevestiging krijgen de taken van het voorstel status **Gefactureerd**                                                                                 | Toepassing               | A69                          |

_Gewijzigd in versie 3.2_: een automatische bevestiging of weigering door het pakket is **vervallen**: er is geen
koppeling en dus geen terugmelding (V61, beslist door Jurgen op 21/12/2026 16:29).

```mermaid
sequenceDiagram
    actor Te as Technieker
    participant T as Toepassing
    actor B as Backoffice-medewerker
    participant P as Boekhoudpakket

    Te->>T: Afmelden: uren, notities, materialen
    B->>T: Uren en materialen nakijken (zo nodig corrigeren)
    Note over T: Elke dag op een vast moment (A66)
    T->>T: Prijzen berekenen (21 % btw), conceptvoorstellen maken
    T-->>B: "Er staan 4 factuurvoorstellen klaar"
    B->>T: Voorstellen nakijken, aanpassen, goedkeuren
    B->>T: Exportbestand downloaden
    T-->>B: Bestand met de goedgekeurde voorstellen (status "Aangeleverd")
    B->>P: Bestand inlezen in het pakket
    Note over P: Pakket maakt, nummert en verstuurt de factuur (ook Peppol)
    alt Inlezen gelukt
        B->>T: Handmatig bevestigen "Gefactureerd in het pakket" (eventueel met factuurnummer)
        T->>T: Taken op "Gefactureerd"
    else Inlezen mislukt of voorstel afgekeurd in het pakket
        B->>T: Voorstel terug naar concept, met reden
        B->>T: Aanpassen, opnieuw goedkeuren en opnieuw exporteren
    end
```

### Status van een factuurvoorstel (voorstel, A68)

_Gewijzigd in versie 3.1_: de factuurstatussen van optie A (Definitief, Verzonden, Gecrediteerd) zijn **vervallen**.
_Gewijzigd in versie 3.2_: de status **Geweigerd** is **vervallen** (er komt geen antwoord van het pakket); de backoffice zet
een voorstel dat niet ingelezen kon worden zelf terug naar Concept.

| Status            | Betekenis                                                                                                                                       | Wie zet deze status                |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| **Concept**       | Automatisch klaargezet of aangepast; kan gewijzigd of verwijderd worden                                                                         | Toepassing (dagelijks), backoffice |
| **Goedgekeurd**   | Nagekeken en goedgekeurd; klaar om te exporteren; kan niet meer gewijzigd worden (enkel teruggezet naar Concept zolang het niet aangeleverd is) | Backoffice                         |
| **Aangeleverd**   | Opgenomen in een gedownload exportbestand; wacht op de handmatige bevestiging                                                                   | Toepassing (bij het downloaden)    |
| **Gefactureerd**  | De backoffice bevestigde handmatig dat het in het pakket gefactureerd is                                                                        | Backoffice                         |
| ~~**Geweigerd**~~ | _Vervallen in 3.2_                                                                                                                              | —                                  |

```mermaid
flowchart LR
    C[Concept] -->|backoffice keurt goed| G[Goedgekeurd]
    C -->|backoffice verwijdert<br/>of niet factureren| X[Weg]
    G -->|terug naar concept,<br/>zolang niet aangeleverd| C
    G -->|exportbestand downloaden| A[Aangeleverd]
    A -->|backoffice bevestigt<br/>handmatig| F[Gefactureerd]
    A -->|inlezen mislukt:<br/>backoffice zet terug, met reden| C
    F -->|creditnota in het pakket,<br/>backoffice zet terug V89| C
```

**Wat als de factuur in het pakket anders is dan het voorstel?** Het boekhoudpakket is de bron van de echte factuur.
Wijzigt iemand daar een bedrag of een lijn, of past de boekhouder het btw-tarief aan, dan weet de toepassing dat niet en
past ze niets aan (A79). _Gewijzigd in 3.2_: het tonen van een verschil in totaal is vervallen, want er komt niets terug
uit het pakket. Bij de handmatige bevestiging kan de backoffice het factuurnummer invullen.

### Wat verandert er aan de taakstatus Gefactureerd (A69)

- **Vandaag** zet de backoffice de status zelf, en kan ze die ongedaan maken (US-14).
- **Versie 3.2**: een taak wordt **Gefactureerd** als de backoffice het voorstel waarin ze staat **handmatig bevestigt**
  (US-76). Zolang ze in een voorstel staat (Concept, Goedgekeurd, Aangeleverd), blijft ze **Afgewerkt**, maar is ze
  "in een voorstel", zodat ze niet twee keer aangeleverd wordt. Wordt de factuur in het pakket gecrediteerd, dan zet de
  backoffice de taak handmatig terug (V89). Zie US-14 (gewijzigd) en US-76.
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

### Rechten voor de facturatie (versie 3.2, voorstel: A67, A72; te bevestigen: V81)

_Gewijzigd in versie 3_: de rijen "Gewerkte uren wijzigen na afmelding", "Afgewerkte taken exporteren" en
"Taak markeren als gefactureerd" hierboven gelden zoals aangepast in US-12, US-13 en US-14.
_Gewijzigd in versie 3.1_ (optie B): de rijen over definitieve facturen, factuurnummers, creditnota's, versturen en
bedrijfsgegevens zijn **vervallen**; dat gebeurt in het boekhoudpakket, met de rechten van dat pakket.

| Actie                                                                                     | Backoffice-medewerker (en zaakvoerder)                                         | Technieker                         | Toepassing (automatisch)                                  |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------- | --------------------------------------------------------- |
| Materialen invullen bij het afmelden                                                      | Nee (zoals afmelden, V10)                                                      | Ja, enkel bij eigen opgepikte taak | —                                                         |
| Materialen corrigeren na afmelding                                                        | Ja, zolang de taak niet in een goedgekeurd of aangeleverd voorstel staat (A64) | Nee                                | —                                                         |
| Eigen ingevulde materialen (aantallen) zien                                               | Ja                                                                             | Ja, enkel lezen                    | —                                                         |
| **Prijzen, tarieven en bedragen zien**                                                    | Ja                                                                             | **Nee** (A72)                      | —                                                         |
| Uurtarieven en materiaallijst beheren                                                     | Ja (V81: enkel de zaakvoerder?)                                                | Nee                                | —                                                         |
| Facturatiegegevens van klanten beheren                                                    | Ja                                                                             | Nee                                | —                                                         |
| Conceptvoorstellen maken                                                                  | Ja (opnieuw laten berekenen)                                                   | Nee                                | Ja, dagelijks                                             |
| Conceptvoorstel aanpassen of verwijderen                                                  | Ja                                                                             | Nee                                | —                                                         |
| Voorstel goedkeuren                                                                       | Ja (V81: enkel de zaakvoerder?)                                                | Nee                                | **Nee**, nooit zelf (A67)                                 |
| Exportbestand voor het pakket downloaden (aanleveren)                                     | Ja (_gewijzigd in 3.2_: enkel via het exportbestand)                           | Nee                                | **Nee** (_gewijzigd in 3.2_: geen automatisch aanleveren) |
| Aangeleverd voorstel wijzigen                                                             | **Nee**; enkel na terugzetten naar concept, met reden (US-76)                  | Nee                                | Nee                                                       |
| Voorstel handmatig als gefactureerd bevestigen, of terugzetten                            | Ja, met reden bij terugzetten (US-76)                                          | Nee                                | Nee (_gewijzigd in 3.2_: geen antwoord van het pakket)    |
| ~~Factuur definitief maken, nummeren, versturen, crediteren; bedrijfsgegevens instellen~~ | _Vervallen in versie 3.1_: in het boekhoudpakket                               | —                                  | —                                                         |

**Vervanging bij afwezigheid voor de facturatie.** Is wie goedkeurt afwezig, dan blijven de conceptvoorstellen
gewoon staan tot iemand met dezelfde rechten ze nakijkt. Er gaat niets automatisch weg (A67). Bij A15 (zaakvoerder
en backoffice hebben dezelfde rechten) kan de ene de andere vervangen. Mag enkel de zaakvoerder goedkeuren (V81),
dan is er niemand die vervangt: dat moet de klant dan zelf regelen.

---

## 7. User stories

Prioriteit: **Must** = nodig in de eerste versie, **Should** = liefst in de eerste versie,
**Could** = later, als er vraag naar is.

De nummering van versie 1 blijft behouden. De nieuwe stories uit het tweede gesprek hebben
nummer US-11 tot US-14. Volgorde in de flow: US-01, US-02, US-03, **US-11**, US-05, US-06, **US-12**, **US-13**, **US-14**.

**Versie 3 (facturatie)**: nieuwe stories **US-60 tot US-76** (US-15 tot US-26 en US-40 en hoger zijn in gebruik
op andere branches). Gewijzigd: **US-05**, **US-12**, **US-13**, **US-14**.
**Versie 3.1** (V60 beantwoord: optie B, 21/12/2026): **vervallen** US-68, US-69, US-70, US-73; **gewijzigd** US-12, US-14,
US-61, US-65, US-66, US-67, US-71 (wordt Must), US-72, US-74; **nieuw** US-76.
**Versie 3.2** (V61: exportbestand; V64: 21 % btw; 21/12/2026 16:29): **gewijzigd** US-14, US-62, US-63, US-65, US-66,
US-67, US-71, US-72, US-74, US-75, US-76. Geen nieuwe of vervallen stories.
Volgorde in de flow: US-05 + **US-60**, **US-61**, US-12, **US-66**, **US-63**, **US-67**, **US-71**, **US-76**.
Voorwaarden vooraf: **US-62**, **US-65**.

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

- **US-12 AC-4** _(gewijzigd in 3.1)_ **Gegeven** een afgewerkte taak die in een **conceptvoorstel** staat
  **Wanneer** ik de uren corrigeer
  **Dan** wordt de lijn met de uren in het conceptvoorstel opnieuw berekend, en zie ik in het voorstel dat de uren gewijzigd zijn.
- **US-12 AC-5** _(gewijzigd in 3.1)_ **Gegeven** een taak in een **goedgekeurd, aangeleverd of gefactureerd** voorstel
  **Wanneer** ik de uren probeer te wijzigen
  **Dan** kan dat niet, en krijg ik de uitleg dat een fout op de factuur in het boekhoudpakket rechtgezet wordt (bv. met een creditnota), of dat een goedgekeurd voorstel eerst terug naar concept moet.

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
materialen of bedragen bij moeten, is open (V84). _Versie 3.1_: omdat het boekhoudpakket factureert (optie B), kan een
**exportbestand van de goedgekeurde voorstellen** de manier zijn om ze aan te leveren als er geen rechtstreekse
koppeling mogelijk is. Dat is een ander bestand dan deze export, in het formaat dat het pakket kan inlezen (US-71, V61).
_Versie 3.2_: beslist (V61): de voorstellen worden aangeleverd met dat aparte exportbestand (US-71, A81).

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

_Gewijzigd in versie 3.2_ (A69, A75, A78, V84): de status Gefactureerd volgt uit een **handmatige bevestiging** door de
backoffice (US-76); een automatische bevestiging door het pakket is vervallen (V61: geen koppeling). AC-1 tot
AC-3 (zelf markeren en ongedaan maken) blijven bestaan voor taken die **buiten** de toepassing gefactureerd zijn, bv. in
een overgangsperiode (V84). Voor taken in een voorstel gebeurt markeren en terugzetten via het voorstel (US-76).

- **US-14 AC-4** _(gewijzigd in 3.2)_ **Gegeven** een taak in een voorstel dat de backoffice als gefactureerd bevestigde
  **Wanneer** ik de taak open
  **Dan** zie ik status "Gefactureerd", het factuurnummer (als de backoffice het invulde) en een link naar het voorstel.
- **US-14 AC-5** _(gewijzigd in 3.1)_ **Gegeven** een gefactureerde taak waarvan de factuur in het pakket gecrediteerd werd
  **Wanneer** ik het voorstel terugzet met een reden (US-76 AC-5)
  **Dan** staat de taak terug op "Afgewerkt" en kan ze opnieuw in een voorstel komen. Een losse knop "Markering ongedaan maken" is er voor zulke taken niet.
- **US-14 AC-6** _(gewijzigd in 3.2)_ **Gegeven** een taak die in een voorstel staat (Concept, Goedgekeurd of Aangeleverd)
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt die taak niet in een tweede voorstel.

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
- **US-61 AC-2** _(gewijzigd in 3.1)_ **Gegeven** een afgewerkte taak die niet in een goedgekeurd, aangeleverd of gefactureerd voorstel staat
  **Wanneer** ik een materiaal toevoeg, een aantal wijzig of een materiaal schrap, een reden invul en bewaar
  **Dan** wordt de wijziging bewaard, blijft zichtbaar wat de technieker oorspronkelijk invulde, met wie en wanneer er gecorrigeerd werd.
- **US-61 AC-3** _(gewijzigd in 3.1)_ **Gegeven** een "ander materiaal" zonder prijs
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt de taak wel in een conceptvoorstel, maar kan dat voorstel niet goedgekeurd worden tot de prijs ingevuld is ("Vul de prijs in voor: koperen bocht 1/4").
- **US-61 AC-4** _(gewijzigd in 3.1)_ **Gegeven** een taak in een goedgekeurd, aangeleverd of gefactureerd voorstel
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
  **Dan** verschijnt het niet meer in de keuzelijst van de technieker, maar blijft het zichtbaar op oude taken en voorstellen.
- **US-62 AC-4** _(gewijzigd in 3.1)_ **Gegeven** ik wijzig een prijs of tarief
  **Wanneer** ik bewaar
  **Dan** veranderen goedgekeurde, aangeleverde en gefactureerde voorstellen niet, en wordt de wijziging vastgelegd met oude en nieuwe waarde, wie en wanneer (US-74).
- **US-62 AC-5** _(gewijzigd in 3.1)_ **Gegeven** er staan conceptvoorstellen klaar
  **Wanneer** ik een prijs wijzig
  **Dan** krijg ik de vraag of de bestaande conceptvoorstellen herberekend moeten worden (A65).
- **US-62 AC-7** _(nieuw in 3.1, gewijzigd in 3.2)_ **Gegeven** het boekhoudpakket werkt met eigen artikelcodes (V90)
  **Wanneer** ik een materiaal of het uurtarief beheer
  **Dan** kan ik de bijbehorende code van het pakket invullen, zodat die in het exportbestand komt. (Btw-codes vervallen: er is één tarief, A82.)
- **US-62 AC-6** **Gegeven** ik ben technieker
  **Wanneer** ik de tarieven of de prijzen van de materiaallijst probeer te openen
  **Dan** kan dat niet.

### US-63 Prijs van een afgewerkte taak berekenen (Must) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** dat de toepassing per afgewerkte taak automatisch de prijs berekent **zodat** ik die niet zelf moet uitrekenen.
Bron: wijziging 3 ("Daarvoor is dus ook een prijsberekening nodig in de backend"). Rekenregels: voorlopig A65; te bevestigen in V65 tot V73. Btw: **één tarief van 21 %** (V64, beslist door Jurgen op 21/12/2026 16:29; A82).

_Gewijzigd in versie 3.2_: AC-2 en AC-3 (btw-keuze per taak of klant) zijn vervangen door één vast tarief.

- **US-63 AC-1** **Gegeven** een afgewerkte taak met 1u30 gewerkt (na correctie), een uurtarief van € 60,00 en 2 stuks van een materiaal van € 12,50
  **Wanneer** de prijs berekend wordt
  **Dan** zijn er twee lijnen: "Arbeid 1,5 uur × € 60,00 = € 90,00" en "Materiaal 2 stuks × € 12,50 = € 25,00", samen € 115,00 exclusief btw. _(Bedragen zijn een rekenvoorbeeld, geen tarief van de klant.)_
- **US-63 AC-2** _(gewijzigd in 3.2)_ **Gegeven** het voorbeeld van AC-1 (€ 115,00 exclusief btw)
  **Wanneer** de btw berekend wordt
  **Dan** rekent de toepassing **21 %** btw: € 24,15 btw, € 139,15 inclusief btw. Elke lijn en elke klant krijgt hetzelfde tarief.
- **US-63 AC-3** _(gewijzigd in 3.2)_ **Gegeven** een klant waarvoor in werkelijkheid een ander tarief of verlegging geldt
  **Wanneer** het voorstel gemaakt wordt
  **Dan** rekent de toepassing toch 21 %; het tarief wordt in het boekhoudpakket aangepast (A82). De toepassing biedt geen keuze voor 6 % of verlegging.
- **US-63 AC-4** **Gegeven** bedragen met centen
  **Wanneer** er gerekend wordt
  **Dan** wordt elk bedrag op de cent juist berekend en volgens een vaste, beschreven afrondingsregel afgerond (voorstel: A82, Bijlage A), zodat dezelfde taak altijd hetzelfde bedrag geeft.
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
- **US-64 AC-2** **Gegeven** een conceptvoorstel
  **Wanneer** ik een korting toevoeg (bedrag of percentage, V71)
  **Dan** staat de korting als aparte lijn in het voorstel en wordt de 21 % btw op het bedrag na korting berekend (te bevestigen door de boekhouder).

### US-65 Facturatiegegevens van de klant (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Als** backoffice-medewerker **wil ik** bij een klant de gegevens bijhouden die het boekhoudpakket nodig heeft om te factureren **zodat** het voorstel juist is en in het pakket bij de juiste klant terechtkomt.
Bron: volgt uit wijziging 3. _Gewijzigd in 3.1_: welke gegevens nodig zijn, bepaalt vooral het pakket (V61, V83); V62 is vervallen. Voorlopig: A76.

_Versie 3.1_: AC-3 (facturatie-e-mailadres) is **vervallen** als het pakket dat adres al kent (versturen gebeurt in het pakket, US-70 vervallen); te bevestigen in V83. Erbij komt AC-6.

- **US-65 AC-1** **Gegeven** een klant
  **Wanneer** ik de klant bewerk
  **Dan** kan ik aanduiden of het een **particulier** of een **onderneming** is, en bij een onderneming het ondernemingsnummer (btw-nummer) invullen.
- **US-65 AC-2** **Gegeven** een klant waarbij het facturatieadres verschilt van het werkadres (bv. eigenaar en huurder, V74)
  **Wanneer** ik een apart facturatieadres invul
  **Dan** komt dat adres in het voorstel en blijft het werkadres bij de taak.
- ~~**US-65 AC-3** facturatie-e-mailadres om de factuur te versturen~~ _Vervallen in 3.1_ (versturen gebeurt in het pakket).
- **US-65 AC-4** **Gegeven** een onderneming
  **Wanneer** ik een ondernemingsnummer invul in een verkeerde vorm
  **Dan** krijg ik een melding en wordt er niets bewaard.
- **US-65 AC-5** **Gegeven** een klant zonder de verplichte facturatiegegevens
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt zijn taak in een conceptvoorstel met de melding welk gegeven ontbreekt, en kan het voorstel niet goedgekeurd worden.
- **US-65 AC-6** _(nieuw in 3.1)_ **Gegeven** een klant die ook in het boekhoudpakket bestaat
  **Wanneer** ik de klant bewerk
  **Dan** kan ik het klantnummer van het pakket invullen (V83), zodat het in het exportbestand komt en het voorstel bij de juiste klant in het pakket terechtkomt. _(Gewijzigd in 3.2: niet via een koppeling.)_
- _Versie 3.2_: een **btw-keuze per klant** is er niet (één tarief van 21 %, A82). Of het pakket weet dat een klant een onderneming is, volgt uit soort klant en ondernemingsnummer (AC-1).

### US-66 Dagelijks automatisch factuurvoorstellen opmaken (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Als** backoffice-medewerker **wil ik** dat de toepassing elke dag automatisch factuurvoorstellen opmaakt van de afgewerkte taken **zodat** er snel en zonder overtypen gefactureerd wordt.
Bron: wijziging 3 ("automatisch, dagelijks, facturen opgemaakt"); _gewijzigd in 3.1_: de toepassing maakt **voorstellen**, het pakket de factuur (V60, optie B). Tijdstip: A66, V80. Bundeling: A70, V74. Concept eerst: A67.

- **US-66 AC-1** **Gegeven** er zijn vandaag drie taken afgemeld die nog in geen voorstel staan
  **Wanneer** de dagelijkse facturatie loopt (A66)
  **Dan** staan er drie **conceptvoorstellen** klaar (één per taak, A70), elk met de berekende prijs (US-63).
- **US-66 AC-2** **Gegeven** de dagelijkse facturatie liep gisteren niet (bv. storing)
  **Wanneer** ze vandaag loopt
  **Dan** worden ook de taken van gisteren meegenomen, en geen enkele taak komt in twee voorstellen.
- **US-66 AC-3** **Gegeven** de dagelijkse facturatie loopt twee keer op dezelfde dag (bv. herstart)
  **Wanneer** ze klaar is
  **Dan** zijn er geen dubbele voorstellen.
- **US-66 AC-4** **Gegeven** de dagelijkse facturatie is gelopen
  **Wanneer** ik mij aanmeld als backoffice-medewerker
  **Dan** zie ik hoeveel voorstellen er klaarstaan, hoeveel ervan een probleem hebben (bv. ontbrekende prijs of klantgegeven) en hoeveel aangeleverd zijn maar nog niet bevestigd (US-76). _(Gewijzigd in 3.2.)_
- **US-66 AC-5** _(gewijzigd in 3.1)_ **Gegeven** een conceptvoorstel
  **Wanneer** de dagelijkse facturatie klaar is
  **Dan** is er **niets** aan het boekhoudpakket aangeleverd (A67).
- **US-66 AC-6** **Gegeven** de dagelijkse facturatie loopt vast of mislukt
  **Wanneer** ik mij aanmeld
  **Dan** zie ik dat ze niet gelukt is en kan ik ze opnieuw starten; Jurgen krijgt een melding (A66).
- **US-66 AC-7** **Gegeven** een taak die afgemeld werd ná het tijdstip van de dagelijkse facturatie
  **Wanneer** de facturatie de volgende dag loopt
  **Dan** komt de taak dan in een conceptvoorstel.

### US-67 Factuurvoorstel nakijken, aanpassen en goedkeuren (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Als** backoffice-medewerker (of zaakvoerder) **wil ik** de conceptvoorstellen nakijken, aanpassen en goedkeuren **zodat** er geen fout naar het boekhoudpakket en de klant gaat.
Bron: volgt uit wijziging 3; goedkeuring vóór aanleveren: A67. Wie goedkeurt: V81.

- **US-67 AC-1** **Gegeven** er staan conceptvoorstellen klaar
  **Wanneer** ik het overzicht "Te factureren" open
  **Dan** zie ik per voorstel de klant, de taak (taaknummer, datum, soort werk), het totaal exclusief en inclusief btw, en eventuele problemen.
- **US-67 AC-2** **Gegeven** een conceptvoorstel
  **Wanneer** ik een lijn toevoeg, wijzig of schrap (bv. een verplaatsing of een vergeten werk) en bewaar
  **Dan** worden de totalen en de btw opnieuw berekend.
- **US-67 AC-3** _(gewijzigd in 3.1)_ **Gegeven** een conceptvoorstel zonder problemen
  **Wanneer** ik "Goedkeuren" kies en bevestig
  **Dan** krijgt het status "Goedgekeurd" en is het klaar om aan te leveren aan het pakket (US-71). Het krijgt **geen** factuurnummer.
- **US-67 AC-4** _(gewijzigd in 3.2)_ **Gegeven** een conceptvoorstel met een probleem (ontbrekende prijs of klantgegeven)
  **Wanneer** ik "Goedkeuren" kies
  **Dan** kan dat niet, en zie ik wat ik eerst moet invullen.
- **US-67 AC-5** **Gegeven** een conceptvoorstel dat niet gefactureerd mag worden (bv. garantie, gratis nazicht)
  **Wanneer** ik "Voorstel verwijderen" kies en een reden invul
  **Dan** verdwijnt het voorstel, staat de taak terug als "te factureren" of, als ik "Niet factureren" kies, als afgesloten zonder factuur (V78).
- **US-67 AC-6** _(gewijzigd in 3.1)_ **Gegeven** meerdere conceptvoorstellen zonder problemen
  **Wanneer** ik er meerdere aanvink en "Goedkeuren" kies
  **Dan** worden ze allemaal goedgekeurd.
- **US-67 AC-7** _(nieuw in 3.1)_ **Gegeven** een goedgekeurd voorstel dat nog niet aangeleverd is
  **Wanneer** ik "Terug naar concept" kies
  **Dan** kan ik het weer aanpassen.

### ~~US-68 Definitieve factuur met doorlopend nummer~~ _Vervallen in versie 3.1_

_Vervallen op 21/12/2026._ Reden: Jurgen koos voor optie B (V60, issue #241); het boekhoudpakket kent de
factuurnummers toe. De acceptatiecriteria US-68 AC-1 tot AC-7 vervallen mee. Wat blijft: een goedgekeurd of
aangeleverd voorstel is niet meer te wijzigen (US-67, US-76), en klantgegevens worden in het voorstel vastgezet op het moment van goedkeuren (A80).

### ~~US-69 Creditnota maken~~ _Vervallen in versie 3.1_

_Vervallen op 21/12/2026._ Reden: optie B (V60); creditnota's worden in het boekhoudpakket gemaakt. Wat de
toepassing doet als een factuur in het pakket gecrediteerd wordt, staat in US-76 AC-5 (V89).

### ~~US-70 Factuur versturen naar de klant~~ _Vervallen in versie 3.1_

_Vervallen op 21/12/2026._ Reden: optie B (V60); het boekhoudpakket verstuurt de facturen, per mail of via Peppol (V63).

### US-71 Factuurvoorstellen aanleveren als exportbestand (Must) _nieuw in versie 3, gewijzigd in 3.1 en 3.2_

**Als** backoffice-medewerker **wil ik** de goedgekeurde factuurvoorstellen downloaden als één bestand dat ik in het boekhoudpakket kan inlezen **zodat** het pakket de factuur maakt zonder dat iets twee keer ingegeven moet worden.
Bron: V60 (Jurgen, 21/12/2026: "Ons systeem moet alle factuurdata aanleveren (uitgevoerde werken, tijd, kosten)"); **V61** (Jurgen, 21/12/2026 16:29: exportbestand, geen rechtstreekse koppeling). Formaat: A81, V90.
_Gewijzigd in 3.1_: de criteria voor optie A (vroegere AC-1) zijn **vervallen**. _Gewijzigd in 3.2_: aanleveren gebeurt **enkel via het exportbestand**; AC-3 en AC-4 (koppeling) zijn **vervallen**, AC-2 en AC-5 samengevoegd.

- ~~**US-71 AC-1** (optie A) facturen en creditnota's doorgeven aan de boekhouder~~ _Vervallen in 3.1._
- **US-71 AC-2** _(gewijzigd in 3.2)_ **Gegeven** er zijn goedgekeurde voorstellen die nog niet aangeleverd zijn
  **Wanneer** ik "Exportbestand voor het boekhoudpakket downloaden" kies
  **Dan** krijg ik één bestand met die voorstellen, met alle factuurdata: klant (met klantnummer in het pakket als dat er is, en ondernemingsnummer bij een onderneming), uitgevoerde werken, tijd, materialen, eenheidsprijzen, 21 % btw, totalen, en het taaknummer waarop elk voorstel gebaseerd is; en krijgen die voorstellen status "Aangeleverd" met datum en wie downloadde.
- ~~**US-71 AC-3** factuurnummer terug uit het pakket~~ _Vervallen in 3.2_ (geen koppeling); de backoffice kan het factuurnummer invullen bij de handmatige bevestiging (US-76 AC-2).
- ~~**US-71 AC-4** aanleveren mislukt, pakket onbereikbaar~~ _Vervallen in 3.2_ (geen koppeling); lukt het inlezen in het pakket niet, zie US-76 AC-3.
- **US-71 AC-5** _(gewijzigd in 3.2)_ **Gegeven** het exportbestand
  **Wanneer** ik het open of in het pakket inlees
  **Dan** heeft het het formaat dat de designer vastlegt (voorlopig een generiek CSV-bestand, A81): één regel per factuurlijn, met kolommen die de klant en het voorstel herkenbaar maken, bedragen met decimale komma, en het opent ook in Excel.
- **US-71 AC-6** _(gewijzigd in 3.2)_ **Gegeven** een voorstel dat al aangeleverd is
  **Wanneer** ik opnieuw een exportbestand download
  **Dan** zit het er niet nog eens in. Ik kan wel een eerder bestand **opnieuw downloaden** (bv. als het inlezen mislukte), en dat bestand bevat dan exact dezelfde voorstellen.
- **US-71 AC-7** _(nieuw in 3.2)_ **Gegeven** er zijn geen goedgekeurde, nog niet aangeleverde voorstellen
  **Wanneer** ik het exportbestand wil downloaden
  **Dan** krijg ik de melding dat er niets aan te leveren is.
- **US-71 AC-8** _(nieuw in 3.2)_ **Gegeven** ik ben technieker
  **Wanneer** ik het exportbestand probeer te downloaden
  **Dan** kan dat niet.

### US-72 Factuurvoorstellen raadplegen (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Als** backoffice-medewerker **wil ik** alle factuurvoorstellen kunnen terugvinden **zodat** ik een vraag van een klant of de boekhouder kan beantwoorden en weet wat al gefactureerd is.
Bron: volgt uit wijziging 3. _Gewijzigd in 3.1_: de echte facturen en creditnota's staan in het pakket; de toepassing toont de voorstellen.

- **US-72 AC-1** _(gewijzigd in 3.2)_ **Gegeven** het overzicht van de voorstellen
  **Wanneer** ik filter op periode, klant of status (Concept, Goedgekeurd, Aangeleverd, Gefactureerd)
  **Dan** zie ik de voorstellen met datum, klant, totaal, status en, als de backoffice het invulde, het factuurnummer.
- **US-72 AC-2** _(gewijzigd in 3.2)_ **Gegeven** een voorstel
  **Wanneer** ik het open
  **Dan** zie ik de lijnen, de taken waarop het gebaseerd is (met link) en de geschiedenis: gemaakt, aangepast, goedgekeurd, in welk exportbestand aangeleverd, bevestigd, teruggezet (met reden), telkens met wie en wanneer.
- **US-72 AC-3** **Gegeven** een klant
  **Wanneer** ik de klant open
  **Dan** zie ik ook zijn voorstellen.

### ~~US-73 Gegevens van het eigen bedrijf instellen~~ _Vervallen in versie 3.1_

_Vervallen op 21/12/2026._ Reden: optie B (V60); de gegevens van het eigen bedrijf (afzender, wettelijke vermeldingen)
staan in het boekhoudpakket.

### US-74 Spoor van facturatiehandelingen en prijswijzigingen (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Als** zaakvoerder **wil ik** dat elke belangrijke handeling op prijzen en factuurvoorstellen vastgelegd wordt **zodat** ik achteraf kan nagaan wie wat deed, bv. bij een vraag van de klant, de boekhouder of een controle.
Bron: volgt uit wijziging 3 en ADR-0007 (auditlogboek); details in Bijlage A.

- **US-74 AC-1** _(gewijzigd in 3.2)_ **Gegeven** iemand maakt, wijzigt of verwijdert een voorstel, keurt het goed, zet het terug, downloadt een exportbestand of bevestigt een voorstel handmatig
  **Wanneer** de handeling gelukt is
  **Dan** is vastgelegd wie, wanneer, welk voorstel (of welk exportbestand) en welke handeling.
- **US-74 AC-2** _(gewijzigd in 3.1)_ **Gegeven** iemand wijzigt een uurtarief of een materiaalprijs
  **Wanneer** de wijziging bewaard is
  **Dan** zijn de oude en de nieuwe waarde terug te vinden, met wie en wanneer.
- **US-74 AC-3** **Gegeven** de dagelijkse facturatie loopt
  **Wanneer** ze klaar is (of mislukt)
  **Dan** is vastgelegd wanneer ze liep, hoeveel voorstellen ze maakte en of er een fout was.

### US-75 Betalingen opvolgen (Could) _nieuw in versie 3; in 3.1 buiten scope_

_Versie 3.1_: met optie B gebeurt het opvolgen van betalingen in het boekhoudpakket. Deze story staat **buiten scope**
(hoofdstuk 10) en blijft enkel staan als idee, bv. om de betaalstatus uit het pakket te tonen (V79).

**Als** zaakvoerder **wil ik** in de toepassing zien welke facturen betaald zijn **zodat** ik weet wie ik moet herinneren.
Bron: niet in de input (A73, V79).

- **US-75 AC-1** _(gewijzigd in 3.1)_ **Gegeven** het pakket geeft de betaalstatus terug (als de koppeling dat toelaat)
  **Wanneer** ik een gefactureerd voorstel open
  **Dan** zie ik of de factuur betaald is.

_Versie 3.2_: zonder koppeling (V61) kan de toepassing de betaalstatus niet krijgen; deze story kan pas samen met een latere koppeling.

### US-76 Aangeleverde voorstellen handmatig bevestigen of terugzetten (Must) _nieuw in versie 3.1, gewijzigd in 3.2_

**Als** backoffice-medewerker **wil ik** aangeleverde voorstellen handmatig als gefactureerd bevestigen, of terugzetten als het inlezen in het pakket niet lukte **zodat** de status Gefactureerd in de toepassing klopt met wat er in het pakket gebeurd is.
Bron: V60 (optie B) en **V61** (Jurgen, 21/12/2026 16:29: exportbestand, dus **geen terugmelding** uit het pakket). Gedrag: A78, A79; V89.
_Gewijzigd in 3.2_: alles wat van een antwoord van het pakket afhing (AC-1 automatische bevestiging, AC-4 verschil in totaal) is **vervallen**; AC-3 wordt een handmatige terugzetting.

- ~~**US-76 AC-1** het pakket bevestigt via de koppeling~~ _Vervallen in 3.2_ (geen koppeling).
- **US-76 AC-2** _(gewijzigd in 3.2)_ **Gegeven** een of meer aangeleverde voorstellen
  **Wanneer** ik ze aanvink, "Gefactureerd in het pakket" kies en bevestig (per voorstel eventueel met het factuurnummer uit het pakket)
  **Dan** krijgen die voorstellen en hun taken status "Gefactureerd", met wie en wanneer.
- **US-76 AC-3** _(gewijzigd in 3.2)_ **Gegeven** een aangeleverd voorstel dat het pakket niet kon inlezen, of dat in het pakket niet gefactureerd mocht worden
  **Wanneer** ik "Terug naar concept" kies en een reden invul
  **Dan** staat het voorstel terug op "Concept" en kan ik het aanpassen, opnieuw goedkeuren en opnieuw exporteren; de taken blijven "Afgewerkt".
- ~~**US-76 AC-4** het pakket geeft een ander totaal terug~~ _Vervallen in 3.2_ (geen terugmelding). Een factuur die in het pakket anders is dan het voorstel, wordt in de toepassing niet aangepast (A79).
- **US-76 AC-5** **Gegeven** een gefactureerd voorstel waarvan de factuur in het pakket gecrediteerd werd
  **Wanneer** ik "Terugzetten" kies en een reden invul
  **Dan** staan de taken terug op "Afgewerkt" en kunnen ze opnieuw in een voorstel komen; in de geschiedenis van het voorstel blijft zichtbaar dat het gefactureerd en daarna teruggezet werd, met wie, wanneer en waarom (V89).
- **US-76 AC-6** _(gewijzigd in 3.2)_ **Gegeven** een aangeleverd voorstel dat na een aantal dagen (grens: V87) nog niet bevestigd is
  **Wanneer** ik het overzicht bekijk
  **Dan** zie ik het als "wacht op bevestiging" zodat ik het kan nagaan in het pakket.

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

| Veld                            | Toelichting                                                                      | Bron            |
| ------------------------------- | -------------------------------------------------------------------------------- | --------------- |
| Soort klant                     | Particulier of onderneming                                                       | A76; V2         |
| Ondernemingsnummer (btw-nummer) | Enkel bij een onderneming                                                        | A76; V83        |
| ~~Btw-keuze~~                   | _Vervallen in 3.2_: één tarief van 21 % voor iedereen                            | V64; A82        |
| Facturatieadres                 | Enkel als het verschilt van het klantadres                                       | A76; V74        |
| Klantnummer in het pakket       | _Nieuw in 3.1_: zodat het voorstel bij de juiste klant in het pakket terechtkomt | US-65 AC-6; V83 |
| ~~Facturatie-e-mailadres~~      | _Vervallen in 3.1_: versturen gebeurt in het pakket (tenzij V83 anders zegt)     | V75             |
| ~~Gegevens voor e-facturatie~~  | _Vervallen in 3.1_: Peppol-gegevens beheert het pakket                           | V63             |
| Afgesproken tarief, korting     | Enkel als US-64 gebouwd wordt                                                    | V71, V72        |

### Materiaal (materiaallijst, versie 3)

| Veld                         | Toelichting                                                   | Bron             |
| ---------------------------- | ------------------------------------------------------------- | ---------------- |
| Omschrijving                 | Bv. "Filter binnenunit"                                       | Wijziging 3; A63 |
| Eenheid                      | Bv. stuk, meter, kilogram                                     | A63; V70         |
| Verkoopprijs per eenheid     | Exclusief btw, in euro                                        | A65; V70, V73    |
| ~~Btw-tarief per materiaal~~ | _Vervallen in 3.2_: één tarief van 21 %                       | V64; A82         |
| Actief ja/nee                | Uitgeschakeld materiaal verschijnt niet meer in de keuzelijst | US-62            |
| Artikelcode in het pakket    | _Nieuw in 3.1_: enkel als het pakket met eigen codes werkt    | US-62 AC-7; V90  |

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

### Factuurvoorstel (versie 3.1)

_Gewijzigd in versie 3.1_ (V60, optie B): de entiteit "Factuur (en creditnota)" is vervangen door **Factuurvoorstel**.
Factuurnummer (eigen nummering), factuurdatum, gegevens van het eigen bedrijf, creditnota en verwijzing naar een
oorspronkelijke factuur zijn **vervallen**: die horen bij de factuur in het boekhoudpakket.

| Veld                                                     | Toelichting                                                                                                | Bron         |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------ |
| Status                                                   | Concept, Goedgekeurd, Aangeleverd, Gefactureerd (hoofdstuk 5; _Geweigerd vervallen in 3.2_)                | A68          |
| Klant en klantgegevens in het voorstel                   | Een **kopie** van de facturatiegegevens op het moment van goedkeuren                                       | A80          |
| Totaal exclusief btw, btw (21 %), totaal inclusief btw   | Berekend uit de lijnen, in eurocent (ter controle; het pakket berekent de echte factuur)                   | US-63; A82   |
| ~~Btw-keuze en btw-vermelding~~                          | _Vervallen in 3.2_: één tarief van 21 %, geen verlegging                                                   | V64; A82     |
| Exportbestand, aangeleverd op, aangeleverd door          | _Gewijzigd in 3.2_: in welk gedownload exportbestand het voorstel zat, wanneer en door wie                 | US-71        |
| Factuurnummer in het pakket                              | _Gewijzigd in 3.2_: niet verplicht, door de backoffice ingevuld bij de handmatige bevestiging              | US-76 AC-2   |
| Reden                                                    | Bij een verwijderd voorstel, "niet factureren", of terugzetten (inlezen mislukt, creditnota in het pakket) | US-67, US-76 |
| Gemaakt, goedgekeurd, aangeleverd, bevestigd, teruggezet | Telkens wie en wanneer                                                                                     | US-72, US-74 |

### Exportbestand voor het pakket (nieuw in versie 3.2)

| Veld                           | Toelichting                                                                      | Bron       |
| ------------------------------ | -------------------------------------------------------------------------------- | ---------- |
| Gedownload op, gedownload door | Wanneer en door wie                                                              | US-71 AC-2 |
| Voorstellen                    | Welke voorstellen erin zaten; zo kan hetzelfde bestand opnieuw gedownload worden | US-71 AC-6 |
| Formaat                        | Voorlopig het generieke CSV-formaat dat de designer vastlegt                     | A81; V90   |

### Factuurlijn (lijn van een factuurvoorstel)

| Veld            | Toelichting                                                                  |
| --------------- | ---------------------------------------------------------------------------- |
| Soort lijn      | Arbeid, materiaal, of een lijn die de backoffice toevoegt (bv. verplaatsing) |
| Omschrijving    | Bv. "Onderhoud airco, taak #1042 — 1,5 uur"                                  |
| Aantal, eenheid | Uren of hoeveelheid materiaal                                                |
| Eenheidsprijs   | Exclusief btw, een kopie op het moment van berekenen                         |
| Btw-tarief      | _Gewijzigd in 3.2_: altijd 21 % (V64, A82)                                   |
| Lijnbedrag      | Aantal × eenheidsprijs, in eurocent (afronding: Bijlage A)                   |
| Taak            | Op welke taak de lijn gebaseerd is                                           |

### ~~Gegevens van het eigen bedrijf~~ _Vervallen in versie 3.1_

Vervallen op 21/12/2026 (optie B, V60): de afzendergegevens en de nummering staan in het boekhoudpakket (US-73 vervallen).
_Versie 3.2_: er is geen verbinding met het pakket in te stellen (geen koppeling, V61).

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
- _Versie 3.1_: een **factuurvoorstel** hoort bij precies één **klant** en heeft één of meer **factuurlijnen**.
- _Versie 3.1_: een **taak** staat in hoogstens één lopend of gefactureerd **factuurvoorstel**. Wordt het voorstel teruggezet (creditnota in het pakket, US-76 AC-5), dan kan ze in een nieuw voorstel. Bij bundeling (V74) kan één voorstel meerdere taken bevatten.
- _Versie 3.1_: een gefactureerd voorstel verwijst naar hoogstens één factuur(nummer) in het **boekhoudpakket** (_3.2_: handmatig ingevuld).
- _Versie 3.2_: een **exportbestand** bevat één of meer **factuurvoorstellen**; een voorstel zit in hoogstens één exportbestand, tenzij het teruggezet en opnieuw goedgekeurd werd.
- ~~Een **creditnota** verwijst naar precies één **factuur**.~~ _Vervallen in 3.1_ (creditnota's in het pakket).

### Persoonsgegevens en GDPR

- Klantgegevens (naam, adres, telefoon, e-mail) zijn **persoonsgegevens** als het om particulieren gaat. We bewaren enkel wat nodig is om de taak uit te voeren en te factureren.
- Gegevens van techniekers zijn ook persoonsgegevens: naam, e-mail, gewerkte uren en de tijdstippen van oppikken en afmelden. Die tijdstippen tonen wanneer iemand vertrekt en klaar is. De klant moet de techniekers informeren dat dit geregistreerd wordt en waarvoor (facturatie, tweede gesprek; zie V14).
- Omdat de uren voor de facturatie dienen, moeten afgewerkte taken waarschijnlijk minstens zo lang bewaard worden als de boekhouding vraagt. De klant beslist de bewaartermijn (V15).
- Data wordt in de EU bewaard (volgens de technologiekeuzes van het project).

**Aanvulling versie 3 (facturatie):**

_Versie 3.1_ (optie B): de echte facturen staan in het boekhoudpakket. De toepassing **levert persoons- en
ondernemingsgegevens aan** een ander systeem: dat moet in de privacydocumentatie staan (welke gegevens, naar welk pakket,
waar dat pakket de gegevens bewaart; issue #88). _Versie 3.2_: dat gebeurt via een gedownload bestand. Zo'n bestand staat
daarna op de computer van wie het downloadde; de klant moet weten dat het persoonsgegevens bevat en het na het inlezen opruimen. De wettelijke bewaring van facturen ligt bij het pakket; de toepassing
bewaart de voorstellen en hun geschiedenis (bewaartermijn: V77). De punten hieronder gelden voor wat in het voorstel staat.

- Een factuur aan een **particulier** bevat persoonsgegevens (naam, adres, eventueel e-mail). Grondslag is
  vermoedelijk de uitvoering van de overeenkomst en de wettelijke verplichting om facturen te bewaren; dat is onze
  lezing en geen juridisch advies (bevestigen bij de klant of zijn adviseur, samen met de privacydocumentatie, issue #88).
- Een factuur aan een **onderneming** bevat ondernemingsgegevens (naam, ondernemingsnummer). Bij een eenmanszaak
  zijn dat ook persoonsgegevens.
- Op een factuur komt **niet meer dan nodig**: geen telefoonnummer of interne opmerkingen van de klant (bv. "sleutel
  bij de buren"), geen notities van de technieker, tenzij de klant dat uitdrukkelijk wil (V74).
- **Bewaarplicht**: facturen moeten wettelijk een bepaalde tijd bewaard worden. Hoe lang, en in welke vorm, zoekt de
  onderzoeker uit en bevestigt de boekhouder (V77). Gevolg: een klant die vraagt om gewist te worden (P8 in het ontwerp),
  kan van facturen **niet** gewist worden zolang de bewaarplicht loopt. _Versie 3.1_: dat geldt in het pakket; of de
  voorstellen in de toepassing even lang bewaard moeten worden, is deel van V77.
- **Na de bewaartermijn**: wat met oude facturen, taken en klantgegevens gebeurt (wissen, anonimiseren), beslist de klant (V15, V77).
- Prijzen en bedragen zijn geen persoonsgegevens, maar wel **bedrijfsgevoelig**: de technieker ziet ze niet (A72).
- Het auditlogboek (ADR-0007) bewaart 12 maanden en geen vrije tekst. De geschiedenis van een voorstel (wie keurde
  goed, wie bevestigde of zette terug) moet mogelijk langer bewaard worden. Zie Bijlage A en B.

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

_Gewijzigd in versie 3_: A18 ("geen koppeling") geldt niet meer voor de facturatie.
_Gewijzigd in versie 3.1_ (V60, optie B): de kolom "optie A" is **vervallen**. De toepassing levert factuurdata aan
het boekhoudpakket; het pakket factureert.
_Gewijzigd in versie 3.2_ (V61, beslist door Jurgen op 21/12/2026 16:29): **geen rechtstreekse koppeling** in deze versie.
De toepassing levert een **exportbestand** dat de backoffice downloadt en in het pakket inleest. Er komt niets terug uit het
pakket; de backoffice bevestigt handmatig (US-76). Een koppeling is "later" (hoofdstuk 10).

| Tool                                                                   | Richting                        | Wat                                                                                                                       | Bron / vraag    |
| ---------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Boekhoudpakket van de klant (of van de boekhouder)                     | Toepassing → bestand → pakket   | Goedgekeurde factuurvoorstellen als exportbestand (voorlopig generiek CSV, A81); de backoffice leest het in               | US-71; V61; V90 |
| ~~Boekhoudpakket → toepassing~~                                        | —                               | _Vervallen in 3.2_: geen bevestiging, weigering of betaalstatus uit het pakket; de backoffice bevestigt handmatig (US-76) | V61             |
| Peppol                                                                 | Pakket → klant                  | **Niet in de toepassing.** Het pakket verstuurt (ook via Peppol, als dat moet)                                            | V63             |
| E-mail naar de klant                                                   | —                               | **Niet in de toepassing.** Het pakket verstuurt                                                                           | V75             |
| Klantenlijst uit het boekhoudpakket                                    | Bestand → toepassing (eenmalig) | Bestaande klanten met facturatiegegevens en klantnummer overnemen (_3.2_: eenmalig via een bestand, geen vaste koppeling) | V16, V83        |
| Materiaal- of prijslijst (Excel, leverancier, artikels van het pakket) | Bestand → toepassing (eenmalig) | Startlijst van materialen en prijzen, eventueel met artikelcodes van het pakket                                           | V70, V90        |

---

## 10. Niet in scope (eerste versie)

Voorstel; de klant kan items naar voren halen.

**Vandaag (versie 2)** factureert de klant zelf, in een eigen programma. De toepassing levert enkel de uren via
een CSV-export en een status Gefactureerd die de backoffice zelf zet. Met versie 3 komt het **aanleveren van
factuurdata** in scope (wijziging 3); met versie 3.1 is beslist dat de toepassing **niet zelf factureert** (V60, optie B).
Wat hieronder doorstreept staat, is daardoor gewijzigd.

- Rechtstreekse koppeling met boekhouding, facturatie, loonadministratie of agenda. _Gewijzigd in versie 3.2_: het aanleveren van factuurvoorstellen aan het boekhoudpakket als **exportbestand** is in scope (US-71); een **rechtstreekse koppeling** met het pakket blijft **buiten scope** (later, V61). Loonadministratie en agenda blijven buiten scope.
- ~~Facturen of offertes opmaken in de toepassing.~~ _Gewijzigd in versie 3.1_: **factuurvoorstellen** zijn in scope. **Echte facturen** (nummering, wettelijke vermeldingen, pdf, versturen per mail of Peppol, creditnota's, wettelijke bewaring) blijven **buiten scope**: dat doet het boekhoudpakket (V60). **Offertes** blijven buiten scope.
- Verplaatsingstijd of kilometers registreren (A16; V9). _Versie 3_: verplaatsing aanrekenen is een open vraag (V67); tot dan kan de backoffice een lijn toevoegen aan een conceptvoorstel (US-67 AC-2).
- Gegevens over airco-toestellen per klant, wettelijke attesten of logboeken (V19).
- Terugkerende taken, bv. automatisch jaarlijks onderhoud plannen. Is voor een aircobedrijf mogelijk interessant voor een volgende versie.
- ~~Materiaal- of voorraadbeheer (gebruikte onderdelen, koelmiddel).~~ _Gewijzigd in versie 3_: gebruikte materialen **registreren** is in scope (US-60). **Voorraadbeheer** (wat er in de bestelwagen of het magazijn ligt, bestellen bij leveranciers, aankoopprijzen) blijft buiten scope.

Nieuw buiten scope met versie 3 en 3.1 (voorstel, A62, A73; beslissing V60):

- **Factuurnummering, pdf-facturen, versturen (mail, Peppol), creditnota's en de gegevens van het eigen bedrijf** in de toepassing (vervallen stories US-68, US-69, US-70, US-73). Dat gebeurt in het boekhoudpakket.
- **Wijzigingen in het pakket terugschrijven** naar taken of voorstellen (A79).
- **Betalingen opvolgen**, herinneringen en aanmaningen (US-75): gebeurt in het pakket (V79).

Later (beslist door Jurgen op 21/12/2026 16:29, V61 en V64):

- **Rechtstreekse koppeling met het boekhoudpakket**: voorstellen automatisch in het pakket zetten, en bevestiging,
  factuurnummer, weigering of betaalstatus automatisch terugkrijgen. In deze versie: exportbestand en handmatige bevestiging.
- **Andere btw-tarieven en verlegging**: de toepassing rekent altijd **21 %**. Geen 6 %-tarief en geen verlegging
  (medecontractant). Geldt voor een factuur een ander tarief, dan wordt dat **in het boekhoudpakket aangepast**, of het komt
  later als aparte wijziging.
- **Automatisch aanleveren zonder goedkeuring**: elk voorstel wordt eerst door een mens nagekeken (A67).
- **Klantspecifieke tarieven, kortingen, toeslagen en forfaits** (US-64, Could), tenzij V65 tot V72 anders beslissen.
- **Voorschotfacturen, abonnementen of onderhoudscontracten** met vaste prijs.
- **Voorstellen in een andere munt dan euro.**
- **Aankoopfacturen** (van leveranciers) en de rest van de boekhouding: dat blijft bij de boekhouder of het pakket.
- **Een betaalknop of online betalen.**

Blijft buiten scope uit versie 2:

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

| #   | Status na wijziging 3 (21/12/2026)                                                                                                                                                                             |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A16 | **Blijft** voor de registratie (de uren zijn de tijd bij de klant). Of de verplaatsing **aangerekend** wordt, is nu een rekenregel: V67. Tot dan geen verplaatsingskost (A65).                                 |
| A17 | **Blijft** (invullen per kwartier). Of er bij het factureren afgerond wordt, hangt af van klantvraag #53 en V69.                                                                                               |
| A18 | **Vervallen voor de facturatie**: de toepassing levert factuurvoorstellen aan de boekhouding (V60). _3.2_: via een exportbestand, nog steeds zonder rechtstreekse koppeling (V61). De taakexport blijft (A75). |
| A19 | **Uitgebreid**: corrigeren kan zolang de taak niet in een goedgekeurd, aangeleverd of gefactureerd voorstel staat (US-12 AC-4, AC-5, gewijzigd in 3.1), en geldt ook voor materialen (A64).                    |
| A20 | **Gewijzigd**: Gefactureerd wordt automatisch gezet door de facturatie (A69).                                                                                                                                  |

### Nieuwe aannames in versie 3 (facturatie)

Bescheiden keuzes zodat de analyse leesbaar en klein blijft. Niets hiervan staat in de input; alles moet bevestigd worden.

| #   | Aanname                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Te bevestigen via |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| A60 | Het factureren is vandaag handwerk in een eigen programma, per periode: de uren komen uit de CSV-export; prijzen, materialen en btw worden daar toegevoegd.                                                                                                                                                                                                                                                                                                                                                                                            | V61               |
| A61 | Gebruikte materialen staan vandaag hoogstens in de vrije notities van de afmelding (of op papier).                                                                                                                                                                                                                                                                                                                                                                                                                                                     | V61, V85          |
| A62 | **Kleinste eerste stap**: materialen registreren, prijzen berekenen, elke dag factuurvoorstellen klaarzetten en goedkeuren (US-60 tot US-63, US-65 tot US-67), en aanleveren aan het pakket (US-71, US-76). _Gewijzigd in 3.1_: "definitief maken en versturen" is vervallen (V60 beantwoord: optie B). _Gewijzigd in 3.2_: aanleveren gebeurt met een exportbestand en een handmatige bevestiging (V61 beantwoord).                                                                                                                                   | —                 |
| A63 | De technieker kiest materialen uit een **materiaallijst** die de backoffice beheert, met een aantal; de eenheid komt uit de lijst. Staat het er niet in, dan vult hij "ander materiaal" in (omschrijving, aantal, eenheid) en vult de backoffice de prijs in. Materialen zijn niet verplicht.                                                                                                                                                                                                                                                          | V70, V85          |
| A64 | De backoffice kan materialen corrigeren (met reden) zolang de taak niet in een goedgekeurd, aangeleverd of gefactureerd voorstel staat (_gewijzigd in 3.1_); wat de technieker invulde blijft zichtbaar (zoals A19 voor uren).                                                                                                                                                                                                                                                                                                                         | V21               |
| A65 | **Eenvoudigste prijsregels**: één uurtarief exclusief btw voor alle werk; de uren zoals ingevuld of gecorrigeerd, zonder afronding; geen verplaatsing, minimum, forfait, toeslag, korting of klantspecifiek tarief; per materiaal één verkoopprijs exclusief btw (geen marge op aankoopprijs). Prijzen worden vastgezet op het moment dat een conceptvoorstel gemaakt wordt; na een prijswijziging kan de backoffice de conceptvoorstellen laten herberekenen.                                                                                         | V65–V73           |
| A66 | De dagelijkse facturatie loopt **één keer per dag, na de werkdag** (uur: V80), ook in het weekend, voor alle afgewerkte taken die nog in geen voorstel staan, ook oudere die gemist werden. Mislukt ze, dan ziet de backoffice dat en krijgt Jurgen een melding.                                                                                                                                                                                                                                                                                       | V80               |
| A67 | **Alles start als concept**: de toepassing levert niets aan het pakket zonder dat iemand goedkeurt (_gewijzigd in 3.1_: "verstuurt of nummert" vervalt, dat doet het pakket). De backoffice-medewerker en de zaakvoerder mogen beiden goedkeuren (zoals A15).                                                                                                                                                                                                                                                                                          | V81               |
| A68 | _Gewijzigd in 3.2_: een factuurvoorstel heeft de statussen Concept, Goedgekeurd, Aangeleverd (in een gedownload exportbestand) en Gefactureerd (hoofdstuk 5). ~~Geweigerd~~ vervallen in 3.2 (geen antwoord van het pakket). ~~Statussen Definitief, Verzonden, Gecrediteerd; nummer bij goedkeuring; volledige creditnota~~ vervallen in 3.1 (optie B).                                                                                                                                                                                               | —                 |
| A69 | _Gewijzigd in 3.2_: een taak wordt **Gefactureerd** als de backoffice handmatig bevestigt dat het voorstel in het pakket gefactureerd is (US-76). Een creditnota in het pakket zet de taak niet vanzelf terug: de backoffice zet het voorstel terug (V89).                                                                                                                                                                                                                                                                                             | V84, V89          |
| A70 | **Eén factuurvoorstel per taak**. Bundelen per klant per dag of per periode is een open vraag (V74).                                                                                                                                                                                                                                                                                                                                                                                                                                                   | V74               |
| A71 | ~~Btw-keuze per klant of taak uit een lijst van de boekhouder.~~ _Vervallen in 3.2_: V64 is beantwoord (één tarief van 21 %); zie A82.                                                                                                                                                                                                                                                                                                                                                                                                                 | —                 |
| A72 | De **technieker ziet geen prijzen of bedragen**, enkel wat hij zelf invulde (uren, materialen en aantallen).                                                                                                                                                                                                                                                                                                                                                                                                                                           | V81               |
| A73 | **Betalingen opvolgen** zit niet in deze versie; met optie B gebeurt dat in het pakket.                                                                                                                                                                                                                                                                                                                                                                                                                                                                | V79               |
| A74 | Alle bedragen worden exact in **eurocent** berekend en bewaard, zonder tussentijdse afronding buiten de vaste afrondingsregel (Bijlage A, A82).                                                                                                                                                                                                                                                                                                                                                                                                        | —                 |
| A75 | De **CSV-export blijft** bestaan, ongewijzigd, als overzicht en terugvaloptie. Zelf markeren als gefactureerd blijft enkel voor taken die buiten de toepassing gefactureerd zijn (overgangsperiode).                                                                                                                                                                                                                                                                                                                                                   | V84               |
| A76 | Bij een klant komen erbij: soort klant (particulier of onderneming), ondernemingsnummer, apart facturatieadres en (_nieuw in 3.1_) het klantnummer in het pakket. _Gewijzigd in 3.1_: facturatie-e-mailadres vervalt (het pakket verstuurt). _Gewijzigd in 3.2_: btw-keuze vervalt (A82).                                                                                                                                                                                                                                                              | V74, V83          |
| A77 | ~~Er is één set bedrijfsgegevens (afzender) per installatie.~~ _Vervallen in 3.1_ (optie B): de bedrijfsgegevens staan in het pakket.                                                                                                                                                                                                                                                                                                                                                                                                                  | —                 |
| A78 | _Gewijzigd in 3.2_: de status **Gefactureerd** volgt **enkel** uit een **handmatige bevestiging** door de backoffice (er komt niets terug uit het pakket, V61). Downloaden (Aangeleverd) alleen is nog geen Gefactureerd.                                                                                                                                                                                                                                                                                                                              | V87               |
| A79 | _Gewijzigd in 3.2_: het pakket is de bron van de echte factuur. Lukt het inlezen niet, of mag een voorstel in het pakket niet gefactureerd worden, dan zet de backoffice het terug naar concept, met reden. **Wijzigt** iemand de factuur in het pakket (ook het btw-tarief), dan weet de toepassing dat niet en past ze niets aan.                                                                                                                                                                                                                    | V88               |
| A80 | _Nieuw in 3.1_: de klantgegevens en prijzen in een voorstel worden **vastgezet bij goedkeuren**; latere wijzigingen aan de klant of de prijslijst veranderen een goedgekeurd of aangeleverd voorstel niet.                                                                                                                                                                                                                                                                                                                                             | —                 |
| A81 | _Nieuw in 3.2_: zolang niet gekend is welk pakket de klant gebruikt en wat het kan inlezen (V90), levert de toepassing een **generiek CSV-bestand**, waarvan de **designer het formaat vastlegt**: één regel per factuurlijn, met voorstel, klant (naam, adres, ondernemingsnummer, klantnummer in het pakket), datum, taaknummer, omschrijving, aantal, eenheid, eenheidsprijs, 21 % btw en bedragen; puntkomma, UTF-8, decimale komma, zoals de bestaande taakexport (ontwerp B4). Kan het pakket dit niet inlezen, dan wordt het formaat aangepast. | V90               |
| A82 | _Nieuw in 3.2_ (op basis van de beslissing over V64): de toepassing rekent **altijd 21 % btw**, op elke lijn en voor elke klant. De btw wordt berekend per voorstel op het totaal exclusief btw en afgerond op de cent (voorstel van ons; te bevestigen door de boekhouder, niet blokkerend). Is een ander tarief of verlegging nodig, dan past de backoffice of de boekhouder dat aan **in het pakket**.                                                                                                                                              | —                 |

---

## 12. Open vragen voor de klant

**Versie 2**: er zijn **geen blokkerende vragen meer**. De vragen die vroeger blokkerend waren, zijn vervangen door
een aanname (zie de kolom "Aanname"). Het ontwerp kon starten. Jurgen bevestigt deze vragen later
met de klant; als een antwoord afwijkt van de aanname, wordt het ontwerp bijgestuurd.

**Versie 3 (facturatie)**: zie "Open vragen over de facturatie" onderaan. **V60, V61 en V64 zijn beantwoord**
(21/12/2026) en **V62 is vervallen**. Er zijn **geen blokkerende vragen meer**: de designer kan het deel facturatie
ontwerpen. V90 (welk pakket, welk bestandsformaat) is nodig vóór de klant het exportbestand echt gebruikt, niet voor het ontwerp (A81).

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
_Versie 3.2_: er is **geen enkele (B)-vraag meer open**; V60, V61 en V64 zijn beantwoord.
Vragen met **(O)** moet de **onderzoeker** uitzoeken (wettelijke regels); de klant of zijn boekhouder bevestigt.
De andere vragen hebben een voorlopige aanname en zijn niet blokkerend.

**Beantwoord en vervallen (versie 3.1)**

- ~~**V60** Wie maakt de echte factuur: de toepassing (optie A) of het boekhoudpakket op basis van een voorstel (optie B)?~~
  **Beantwoord** door Jurgen op 21/12/2026 16:16 (commentaar op issue #241): **optie B**. "Ons systeem moet alle
  factuurdata aanleveren (uitgevoerde werken, tijd, kosten) maar niet de facturatie zelf afhandelen."
- ~~**V62** Welke vermeldingen, nummering en factuurdatum gelden voor uw facturen?~~ **Vervallen** op 21/12/2026: door
  optie B regelt het boekhoudpakket nummering en wettelijke vermeldingen. Het deel "eerst nakijken vóór het vertrekt" blijft
  als aanname A67 (nakijken vóór aanleveren).

**Beantwoord (versie 3.2)**

- ~~**V61** Met welk programma werkt u, en kan het voorstellen inlezen via een koppeling of een bestand?~~
  **Beantwoord** door Jurgen op 21/12/2026 16:29 (commentaar op issue #241): **voorlopig met een bestand**. De toepassing
  levert de factuurvoorstellen als **exportbestand**, zonder rechtstreekse koppeling. Aanleveren = het bestand downloaden;
  Gefactureerd = handmatige bevestiging (er komt niets terug uit het pakket). Een koppeling staat bij "later" (hoofdstuk 10).
  **Blijft open**: welk pakket de klant gebruikt en welk bestandsformaat het kan inlezen, zie **V90**.
- ~~**V64** Welke btw-tarieven en -regelingen gebruikt u?~~ **Beantwoord** door Jurgen op 21/12/2026 16:29: **21 % btw**.
  De toepassing gebruikt **één tarief van 21 %**; **geen verlegging en geen 6 %** in deze versie. Geldt voor een factuur een
  ander tarief, dan wordt dat **in het boekhoudpakket aangepast**, of het komt later als aparte wijziging (A82, hoofdstuk 10).

  _Wat het vooronderzoek vond (21/12/2026). **Niet bevestigd: te bevestigen door de boekhouder van de klant.** Geen regel in deze analyse steunt hierop:_

  - Belgische B2B-facturen moeten sinds 1/1/2026 via Peppol verstuurd worden. Met optie B doet het boekhoudpakket dat (zie ook V63).
  - Het 6 %-tarief geldt in 2026 tot 2030 voor **warmtepompen**, ook in woningen jonger dan 10 jaar (circulaire 2026/C/19). Een **airco die enkel koelt** valt daar buiten. Plaatst of onderhoudt het bedrijf warmtepompen, dan kan dit later een reden zijn om een tweede tarief toe te voegen (nu: aanpassen in het pakket).
  - Of de **verlegging** (medecontractant) van toepassing is, hangt af van de **klant**: of die een periodieke btw-aangifte indient. In deze versie: aanpassen in het pakket.

**Over het pakket en het bestand (nieuw in versie 3.2)**

- **V90 (niet blokkerend voor het ontwerp)** Welk boekhoud- of facturatieprogramma gebruikt u (of uw boekhouder), en welk
  bestand kan het **inlezen** om facturen of factuurvoorstellen te maken (bv. CSV, Excel, een eigen importformaat; met
  welke kolommen)? Werkt het met eigen klantnummers of artikelcodes die in het bestand moeten staan? Kunt u ons een
  voorbeeldbestand of de handleiding van die import bezorgen?
  _Niet blokkerend_: tot het antwoord er is, legt de designer een **generiek CSV-formaat** vast (aanname A81). Het antwoord
  is wel nodig **vóór de klant het bestand echt gebruikt**; kan het pakket het generieke formaat niet inlezen, dan wordt het
  formaat aangepast (een kleine wijziging aan het exportbestand, niet aan de schermen). _(Vervangt het open deel van V61 en vroeger V12.)_

**Niet meer blokkerend (versie 3.1)**

**V63 (O)** **E-facturatie via Peppol.** _Gewijzigd in 3.1_: het versturen via Peppol doet het boekhoudpakket, niet de toepassing; daarom niet meer blokkerend. Wel nog te weten: factureert u aan ondernemingen, aan particulieren of aan beide (vroeger V2)? Verstuurt uw boekhoudprogramma al via Peppol? Zie het vooronderzoek bij V64.

**Over het boekhoudpakket (nieuw in versie 3.1)**

- **V87** _Gewijzigd in 3.2_ (er komt niets terug uit het pakket, V61): hoeveel dagen duurt het normaal tussen het downloaden van het bestand en het factureren in het pakket (om een voorstel als "wacht op bevestiging" te tonen, US-76 AC-6)? Wilt u bij de bevestiging het factuurnummer uit het pakket invullen, of is dat niet nodig? _(Klantnummers en artikelcodes: zie V90. Aanname A78: de backoffice bevestigt handmatig.)_
- **V88** Als u of uw boekhouder een factuur in het boekhoudprogramma nog aanpast (bv. een lijn toevoegt, een korting geeft of het btw-tarief wijzigt): is het goed dat de toepassing dat niet weet? _(Aanname A79: de toepassing past niets aan. Gewijzigd in 3.2: het tonen van een verschil vervalt, want er komt niets terug.)_
- **V89** Als een factuur in het boekhoudprogramma gecrediteerd wordt: moet het werk opnieuw gefactureerd kunnen worden vanuit de toepassing? Wie zet de taak dan terug? _(Aanname A69: de backoffice zet het voorstel handmatig terug, met reden.)_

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
- ~~**V75** Hoe krijgt uw klant de factuur, van welk e-mailadres?~~ _Vervallen in 3.1_: het boekhoudpakket verstuurt.
- **V76** _Gewijzigd in 3.1_: maakt uw boekhouder de facturen, of u zelf in het programma? Als de boekhouder: hoe wil hij de voorstellen krijgen? _(Hangt samen met V61.)_
- **V77 (O)** Hoe lang moet u facturen wettelijk bewaren, en in welke vorm? _Gewijzigd in 3.1_: de facturen bewaart het pakket; voor de toepassing de vraag hoe lang taken, voorstellen en klantgegevens bewaard moeten worden, en wat er daarna mee gebeurt. _(Vroeger V15.)_
- **V78** _Gewijzigd in 3.1_: hoe gaat u om met werk dat niet gefactureerd wordt (garantie, gratis nazicht)? (Creditnota's maakt het pakket; zie V89.)
- **V79** Wilt u in de toepassing zien welke facturen betaald zijn, of volstaat uw boekhoudprogramma? _(Aanname A73: niet in de toepassing.)_
- **V80** Op welk uur moet de toepassing de factuurvoorstellen van de dag klaarzetten? Ook in het weekend?
- **V81** Wie mag prijzen en tarieven wijzigen, en wie mag voorstellen goedkeuren en aanleveren: u en de backoffice-medewerker, of enkel u? Mogen de techniekers prijzen of bedragen zien? Wie keurt goed als u allebei afwezig bent? _(Aanname A67, A72.)_
- ~~**V82** Wat is het nummer van uw laatste factuur?~~ _Vervallen in 3.1_: het pakket nummert. Blijft: wanneer wilt u starten met voorstellen uit de toepassing (bv. bij het begin van een maand)?
- **V83** Welke klantgegevens heeft u vandaag al voor de facturatie (ondernemingsnummer, facturatieadres, e-mail, klantnummer)? Staan die in uw boekhoudprogramma, en moeten we ze overnemen, zodat een klant in beide programma's dezelfde is? _(Vroeger V16.)_
- **V84** Als de facturatie werkt: wilt u de CSV-export en de knop "Markeer als gefactureerd" nog houden? Moeten er materialen of bedragen bij in de export? _(Aanname A75.)_

**Over de techniekers en de gsm**

- **V85** Hoe noteren de techniekers nu welk materiaal ze gebruikt hebben? Kennen ze de namen van de onderdelen goed genoeg om ze in een lijst op te zoeken? Hoeveel verschillende materialen zijn er ongeveer?
- **V86** Om de prijsberekening te testen: kunt u voor drie tot vijf echte taken van de laatste maanden laten zien wat er gefactureerd is (uren, materialen, prijzen, btw, totaal)? Die gebruiken we als controle.

---

## Bijlage A: Kwaliteits- en beveiligingseisen voor de facturatie (versie 3)

Functionele eisen, nog geen technische keuzes. Bron: volgt uit wijziging 3 en de regels van het project
(`docs/tech-stack.md`, ADR-0007).

_Gewijzigd in versie 3.1_ (optie B): eisen over factuurnummering, definitieve facturen, creditnota's en pdf's zijn
**vervallen**; die horen bij het boekhoudpakket. Erbij komen eisen voor het aanleveren.
_Gewijzigd in versie 3.2_ (V61: exportbestand; V64: 21 %): eisen over een antwoord van het pakket zijn **vervallen**.

**Rechten**

- Prijzen, tarieven, bedragen en voorstellen zijn enkel zichtbaar voor de backoffice en de zaakvoerder (A72, V81). De technieker
  ziet ze nergens, ook niet in een lijst, een melding, een bestand of de broncode van een pagina.
- Elke handeling op prijzen en voorstellen controleert de rol op de server, en wordt getest (zoals de bestaande acties).
- De dagelijkse facturatie draait zonder gebruiker. Ze mag enkel conceptvoorstellen maken; ze kan niets goedkeuren of
  aanleveren (A67).
- Het exportbestand kan enkel de backoffice downloaden; de controle gebeurt op de server, zoals bij de taakexport (ontwerp B4).
- ~~Een antwoord van het pakket wordt enkel aanvaard als het echt van het pakket komt.~~ _Vervallen in 3.2_: er komt geen antwoord.

**Spoor (auditlog)**

- Vast te leggen, met wie, wanneer en welk object (US-74): voorstel gemaakt (automatisch of manueel), gewijzigd,
  verwijderd, goedgekeurd, teruggezet naar concept, exportbestand gedownload (welke voorstellen), handmatig bevestigd,
  teruggezet (inlezen mislukt, creditnota); materialen gecorrigeerd; uurtarief of materiaalprijs gewijzigd (oude en nieuwe
  waarde); dagelijkse facturatie gelopen of mislukt.
- Het bestaande auditlogboek (ADR-0007) bewaart 12 maanden, zonder oude en nieuwe waarden en zonder vrije tekst. Voor
  prijzen en voorstellen is mogelijk meer nodig (oude en nieuwe prijs, reden van terugzetten, langere bewaring). Dat is
  een aandachtspunt voor het ontwerp (Bijlage B), geen keuze. ADR-0007 logt de taakexport al (`tasks_exported`); het
  exportbestand voor het pakket hoort daar evengoed bij.

**Onveranderlijkheid**

- Een **goedgekeurd** voorstel kan niet gewijzigd worden (enkel terug naar concept zolang het niet aangeleverd is); een
  **aangeleverd** of **gefactureerd** voorstel kan door niemand gewijzigd worden, ook niet door de toepassing zelf. Enkel
  een terugzetting met reden (US-76 AC-3, AC-5) opent het opnieuw, en dat blijft zichtbaar in de geschiedenis.
- Wat in een goedgekeurd voorstel staat (klantgegevens, prijzen, btw), is een **kopie** op het moment van goedkeuren (A80).
- ~~Nummering doorlopend en zonder gaten~~ _Vervallen in 3.1_: het pakket nummert.

**Aanleveren via het exportbestand** _(gewijzigd in 3.2)_

- Geen enkel voorstel komt in twee verschillende exportbestanden, ook niet als twee mensen tegelijk downloaden (US-71 AC-6).
- Een eerder bestand opnieuw downloaden geeft exact hetzelfde bestand; er gaat geen voorstel verloren als een download mislukt.
- Wat in het bestand staat, is exact wat goedgekeurd werd.
- Het bestand is veilig om in Excel te openen: geen formule-injectie, zoals bij de taakexport (ontwerp B4).

**Nauwkeurigheid**

- Bedragen in **eurocent** (gehele getallen), nooit met kommagetallen die afrondingsfouten geven (A74). Uren staan al als
  minuten (ontwerp, hoofdstuk 6).
- Eén beschreven afrondingsregel, op één plaats. _Versie 3.2_: 21 % btw, berekend per voorstel op het totaal exclusief btw
  en afgerond op de cent (A82). Het totaal van het voorstel is altijd gelijk aan de som van wat in het voorstel staat. Rekent
  het pakket anders af, dan kan het totaal in het pakket enkele centen verschillen; dat merkt de toepassing niet (geen terugmelding).
- Aantallen van materialen met decimalen (bv. 1,5 meter) worden exact berekend.
- Datums en "de dag van" volgen de Belgische tijd, zoals de export (ontwerp B4).

**Persoons- en ondernemingsgegevens**

- Enkel wat in het voorstel nodig is (hoofdstuk 8, "Persoonsgegevens en GDPR"), in de EU bewaard.
- Een exportbestand voor het pakket wordt niet in een openbare link of in de URL gezet, is enkel beschikbaar voor de
  backoffice, en wordt niet langer bewaard dan nodig.
- Gegevens gaan enkel naar het pakket van de klant zelf. Waar dat pakket de gegevens bewaart (EU of niet), hoort in de
  privacydocumentatie (#88).
- Bewaring volgens de termijn uit V77; daarna wissen of anonimiseren volgens de keuze van de klant.

**Betrouwbaarheid van de dagelijkse facturatie**

- Ze mag twee keer lopen of een dag overslaan zonder dubbele of ontbrekende voorstellen (US-66 AC-2, AC-3).
- Een mislukking is zichtbaar voor de backoffice en meldt zich bij Jurgen (A66).

**Testbaarheid**

- De rekenregels worden beschreven als tabellen met voorbeelden (invoer en verwacht bedrag), op basis van echte
  facturen van de klant (V86). Elk voorbeeld wordt een test, en waar mogelijk wordt het resultaat vergeleken met wat het
  pakket berekent.
- Onveranderlijkheid, rechten (technieker ziet geen bedragen, kan het bestand niet downloaden), de dagelijkse run (opnieuw
  lopen, dag overslaan), dubbel aanleveren, opnieuw downloaden, handmatig bevestigen en terugzetten krijgen een eigen test.
- Het exportbestand wordt getest op formaat (kolommen, decimale komma, tekens), en zodra V90 beantwoord is ook door het in
  te lezen in een testadministratie van het pakket, nooit in de echte boekhouding van de klant.

**Na de bouw**

- Facturatie is een **grote wijziging**: volgens `CLAUDE.md` is daarna een beveiligingsaudit door de security-auditor nodig.

---

## Bijlage B: Aandachtspunten voor het ontwerp (versie 3)

Dit zijn **geen keuzes**. Het zijn punten die de designer (en waar nodig Jurgen, via een ADR) moet afwegen. Wat een
nieuwe dependency, een nieuwe leverancier of een afwijking van een ADR vraagt, heeft eerst de goedkeuring van Jurgen nodig (`CLAUDE.md`).

_Gewijzigd in versie 3.1_ (V60: optie B). **Geen factuurnummering, pdf-facturen of Peppol in de toepassing**: de
vroegere punten 3 (pdf-generatie) en 4 (nummering zonder gaten) zijn **vervallen**, en punt 1 is herschreven.

1. **Exportbestand voor het boekhoudpakket** _(herschreven in 3.1, beslist in 3.2)_. Jurgen besliste (V61, 21/12/2026 16:29):
   een **exportbestand**, geen rechtstreekse koppeling. Af te wegen in het ontwerp:
   - het **formaat** van het generieke CSV-bestand vastleggen (A81): kolommen, één regel per factuurlijn, hoe een voorstel
     en een klant herkenbaar zijn, scheidingsteken, decimale komma, tekenset; liefst in de lijn van de bestaande taakexport
     (ontwerp B4, K3), zodat er geen nieuwe dependency nodig is;
   - het formaat later aanpasbaar houden als het pakket van de klant iets anders vraagt (V90), en voor een andere klant van
     Elmija met een ander pakket: liefst één vorm van "voorstel" in de toepassing, met per pakket een aparte vertaling naar een bestand;
   - welk scherm het bestand aanbiedt, hoe een eerder bestand opnieuw te downloaden is, en waar de handmatige bevestiging gebeurt;
   - ~~rechtstreekse koppeling, antwoord van het pakket, controle van de afzender~~ _Vervallen in 3.2_: later (hoofdstuk 10).
     Komt de koppeling er toch, dan is dat een nieuwe leverancier of afhankelijkheid: verwerkersovereenkomst, kost,
     testomgeving, waarschijnlijk een nieuwe ADR en de goedkeuring van Jurgen.
2. **Dagelijkse taak.** Er is vandaag geen geplande taak in de toepassing. Mogelijkheden zijn bv. een geplande functie bij de
   hosting (Vercel, ADR-0004: geen Vercel-specifieke pakketten zonder goedkeuring) of een geplande taak in de database
   (Supabase; ADR-0007 noemt `pg_cron` als latere mogelijkheid). Aandacht voor: opnieuw kunnen lopen zonder dubbels, een
   gemiste dag, de Belgische tijd (zomer- en wintertijd), en een melding bij een mislukking.
3. ~~**Pdf-generatie.**~~ _Vervallen in 3.1_: het pakket maakt de factuur.
4. ~~**Nummering zonder gaten bij gelijktijdigheid.**~~ _Vervallen in 3.1_: het pakket nummert. Wel blijft: twee mensen die
   tegelijk goedkeuren of aanleveren, of de dagelijkse run die tegelijk loopt, mogen geen dubbel voorstel of dubbele aanlevering geven.
5. **Onveranderlijkheid in de database** _(gewijzigd in 3.1: voor goedgekeurde, aangeleverde en gefactureerde voorstellen)_.
   Naar het voorbeeld van de trigger op het auditlogboek (ADR-0007), met dezelfde eerlijke beperking (wie databasetoegang heeft,
   kan ze omzeilen).
6. **Auditlogboek en bewaring.** De bewaring van 12 maanden en de regels "geen oude en nieuwe waarden, geen vrije tekst" uit
   ADR-0007 passen mogelijk niet voor prijsgeschiedenis en redenen van terugzetten. Een andere aanpak is een **afwijking van
   ADR-0007** of een nieuwe ADR, en vraagt goedkeuring van Jurgen.
7. **Gegevensmodel** _(gewijzigd in 3.2)_. Wat de toepassing bewaart: het voorstel, de lijnen, de geschiedenis, de
   exportbestanden (welke voorstellen erin zaten), het handmatig ingevulde factuurnummer, en de klantnummers en artikelcodes
   van het pakket. Hoe klanten in beide systemen dezelfde blijven: eenmalig overnemen uit een bestand (V83).
8. **Impact op wat al gebouwd is.** De status Gefactureerd, de acties "Markeer als gefactureerd" en "Markering ongedaan maken"
   (B1, B3), de export (B4), de urencorrectie (B3) en het afmeldscherm (T3) veranderen. _Versie 3.2_: Gefactureerd volgt nu uit
   een handmatige bevestiging van het voorstel (US-14, US-76); "ongedaan maken" gebeurt via het voorstel. Het nieuwe
   exportbestand staat naast de bestaande taakexport (B4), en kan dezelfde CSV-opbouw hergebruiken.
9. **Afmelden op de gsm.** Materialen toevoegen moet snel blijven met één hand en zonder in te zoomen; de toepassing werkt niet
   offline (V17). Ingevulde materialen mogen niet verloren gaan bij een slechte verbinding.
10. **Nieuwe dependencies en diensten** _(gewijzigd in 3.2)_: met een generiek CSV-bestand is waarschijnlijk **geen** nieuwe
    dependency nodig (de taakexport gebruikt er ook geen, ontwerp K3). Vraagt het pakket later een ander formaat (bv. Excel of
    XML), dan kan dat wel een dependency vragen, met goedkeuring van Jurgen. Pdf, e-mail naar klanten, Peppol en een API van
    het pakket zijn niet nodig.
11. **Configuratie per klant** _(gewijzigd in 3.2)_. Tarieven en eventueel het bestandsformaat zijn per installatie
    verschillend (eigen Supabase-project per klant). Het btw-tarief is vast 21 % (A82), liefst op één plaats in de code, zodat
    een latere wijziging klein blijft. Er zijn geen sleutels voor het pakket nodig (geen koppeling).
12. **Wat als het inlezen mislukt of de factuur in het pakket anders is** _(gewijzigd in 3.2)_. Het ontwerp moet tonen:
    voorstellen die lang op bevestiging wachten (US-76 AC-6), het handmatig bevestigen (AC-2, ook voor meerdere tegelijk),
    het terugzetten met reden (AC-3, AC-5), en het opnieuw downloaden van een eerder bestand (US-71 AC-6). Weigeringen en een
    verschil in totaal uit het pakket zijn **vervallen** (geen terugmelding).
