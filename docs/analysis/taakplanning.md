# Functionele analyse: Taakplanning

|               |                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Onderwerp** | taakplanning                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Status**    | Versie 3.4: uitbreiding "planning op een kalender", met de antwoorden van Jurgen (ook op V28 en V49) en de opmerkingen van beide reviews van PR #236 verwerkt. **Ter goedkeuring door Jurgen.** Te bevestigen, maar niet blokkerend voor het ontwerp: A25 (via V47 en V48), A30 (via V50), A38 (via V51), A41, A42 en A43. A31 en A39 steunen nu op de antwoorden op V34, V49 en V28. A40 heeft geen aparte vraag: het volgt rechtstreeks uit het antwoord op V26. |
| **Bronnen**   | eerste gesprek, 23/11/2026 (`docs/input/taakplanning/2026-11-23-eerste-gesprek.txt`); tweede gesprek, 23/11/2026 (antwoorden van de klant, doorgegeven door Jurgen); wijzigingsvraag van Jurgen, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-kalenderplanning.txt`); antwoorden van Jurgen op V25, V26, V29, V32, V33 en V34, 21/12/2026 (`docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`, ook op issue #235)                   |
| **Datum**     | 21/12/2026 (versie 2: 23/11/2026)                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Wijzigingslog

| Versie | Datum      | Issue               | Samenvatting                                                                                                                                                                                                                                                             |
| ------ | ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1      | 23/11/2026 | -                   | Eerste analyse (eerste gesprek): US-01 tot US-10.                                                                                                                                                                                                                        |
| 2      | 23/11/2026 | -                   | Tweede gesprek: nieuwe stories US-11 tot US-14, aannames A12 tot A22, vervallen blokkerende vragen.                                                                                                                                                                      |
| 2.1    | 21/12/2026 | #230                | Elk acceptatiecriterium kreeg een id (US-xx AC-n) zodat tests ernaar kunnen verwijzen. De inhoud van de criteria is niet gewijzigd. Geen story is vervallen of nieuw.                                                                                                    |
| 3      | 21/12/2026 | #235 (bouwen: #249) | Wijzigingsvraag van Jurgen: planning op een kalender, slepen en automatische planning. Nieuwe stories US-15 tot US-26, gewijzigd US-01, US-04 en US-06, aannames A23 tot A37, open vragen V25 tot V46, hoofdstukken 13 en 14. Alles nieuw staat op Gepland (issue #249). |
| 3.1    | 21/12/2026 | #235                | Antwoorden van Jurgen op V25, V26, V29, V32, V33 en V34: nieuwe story US-27; US-01 AC-3 gewijzigd, AC-5 vervallen, AC-6 nieuw; US-15 AC-3 vervallen; US-20 wordt Must; aannames A38 tot A40, vragen V47 tot V51.                                                         |
| 3.2    | 21/12/2026 | #235                | Review van PR #236: één model voor uur en reistijd (aankomstuur, A25); nieuw US-22 AC-7; US-21 wordt Should; KB-01, KB-02 en bronnen rechtgezet.                                                                                                                         |
| 3.3    | 21/12/2026 | #235                | Antwoorden van Jurgen op V28 en V49: US-26 wordt Could; nieuw US-22 AC-8; A31 en A39 herschreven.                                                                                                                                                                        |
| 3.4    | 21/12/2026 | #235                | Herreview van PR #236: gewijzigd US-21 AC-2, US-22 AC-3, AC-4 en AC-7, US-23 AC-2; nieuwe aanname A43; KB-02 toetsbaar.                                                                                                                                                  |

De volledige beschrijving van de versies 3 tot en met 3.4 (wat er per versie veranderde en waarom) staat hieronder; de
versies 1 en 2 staan alleen in de tabel.

### Details bij versie 3 tot en met 3.4

- **Versie 3.4, 21/12/2026**. Bron: herreview van PR #236 (goedgekeurd, kleine punten). Samenvatting:
  - US-22 AC-3 en het stroomschema van deel 3: vastgezette taken enkel "als US-26 gebouwd is" (US-26 is Could).
  - US-22 AC-4: een technieker vertrekt "ten vroegste op zijn startuur" op het depot.
  - US-22 AC-7: een toegewezen taak die niet in de periode past, blijft op haar plaats en staat als "niet ingepland"
    (nieuwe aanname A43).
  - US-23 AC-2: het auditlogboek volgens ADR-0007 geldt altijd, los van US-21. US-21 AC-2: ook open taken die via een
    aanvaard voorstel toegewezen worden.
  - KB-02 toetsbaar: geen id of naam van de technieker naar de externe dienst. De herleidbaarheid van de dagroute is
    een aandachtspunt in hoofdstuk 14.
  - "Afgeleid uit V28, A39" bij tijdvensters (gegevens en "Niet in scope").
  - Versies in de koppen van US-15, US-16, US-18, US-21, US-22 en US-23 rechtgezet.
- **Versie 3.3, 21/12/2026**. Bron: antwoorden van Jurgen op V28 en V49, 21/12/2026 16:30
  (`docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`, ook op issue #235). Samenvatting:
  - **V28 "Nee"**: er zijn geen vaste afspraken met klanten die de planning niet mag verschuiven. US-26 (vastzetten)
    gaat van Should naar **Could** en is enkel nog een gemak voor kantoor; de opmerking "te heroverwegen als Must" is
    weg. A39 herschreven; tijdvensters zijn niet nodig (afgeleid). Aangepast: gegevens, "Niet in scope", stap 3,
    hoofdstuk 14.
  - **V49 "Ja"**: de automatische planning mag ook taken toewijzen die nog aan niemand toegewezen zijn. Nieuw: US-22
    AC-8. Aangepast: A31, to-be deel 3, rechten, "Niet in scope" (punt weggehaald), hoofdstuk 14.
  - V28 en V49 staan als beantwoord in hoofdstuk 12.
- **Versie 3.2, 21/12/2026**. Bron: review van PR #236 (één blokkerend punt). Samenvatting:
  - **Eén model voor uur en reistijd** (blokkerend punt): kantoor plant het **aankomstuur** bij de klant; de rit wordt
    gerekend met vertrek = aankomstuur min reistijd, met de file van dat vertrekmoment; een rit mag nooit vóór het
    startuur op het depot beginnen (anders de waarschuwing van US-18 AC-3); de automatische planning stelt
    aankomsturen voor. Aangepast: A25, US-15 AC-2, US-16 AC-1 en AC-2, US-18 AC-3, US-15 AC-7 (voorbeeld). V47 en V48
    blijven bevestigingsvragen.
  - US-23 AC-2: bij aanvaarden veranderen ook technieker en dag. US-22 AC-7 nieuw: kantoor kiest het einduur.
  - KB-01: verwerking in de EU is een eis, zonder uitzondering tenzij Jurgen anders beslist met een ADR. KB-02 en
    V14: een reeks adressen met vertrekuren is de dagroute van een technieker. Depotadres genuanceerd.
  - Bronnen rechtgezet: US-20 (slepen naar een andere technieker) steunt op V25, niet op V34 (A41); US-21 (auditlog)
    steunt op ADR-0007 en wordt **Should**; afwijkend startuur per dag (US-27 AC-2) is aanname A42. Antwoorden
    verwijzen naar het nieuwe inputbestand.
  - Kleine rechtzettingen: A37 (enkel het einduur kiest kantoor), A14 en V24 als achterhaald gemarkeerd, letterlijk
    citaat "voorzien duur", P5 statusgeschiedenis "weggelaten", verwijzing V49 in US-27 en de volgorde van de criteria
    bij US-16 en US-22 (zonder hernummeren).

- **Versie 3.1, 21/12/2026**. Bron: antwoorden van Jurgen op de zes blokkerende vragen
  (`docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`, ook op issue #235).
  Samenvatting:
  - **V25**: alle drie de functies zijn gewenst, de volgorde is niet belangrijk. Alle drie zijn nu **Must**; het
    stappenvoorstel blijft enkel als bouwvolgorde. US-20 wordt Must.
  - **V26**: een technieker vertrekt en eindigt altijd op het **depot/kantoor** (één locatie). Geen vertrekpunt per
    technieker meer, geen thuisadres. Aangepast: A26, US-16, rechten, gegevens, KB-03 (vervallen), V37, V42.
  - **V29**: het startuur is het **vertrek van de technieker op het depot**. Interpretatie (aanname A25, te bevestigen
    via V47): het geplande uur van een taak is de aankomst bij de klant, afgeleid uit het vertrek plus de reistijden.
    Aangepast: US-15, US-16, US-18, A25, A37; nieuwe story US-27 (vertrekuur per technieker per dag).
  - **V32**: de geschatte duur is aanpasbaar, **standaard 45 minuten**. Er bestaat geen taak meer zonder duur.
    Aangepast: US-01 (AC-3 gewijzigd, AC-5 vervallen, AC-6 nieuw), US-15 (AC-3 vervallen), US-22 (AC-2 gewijzigd), A27.
  - **V33**: de **kantoormedewerker** start "automatisch plannen". A30 (eerst een voorstel, kantoor aanvaardt) blijft een
    aanname.
  - **V34**: de automatische planning mag taken naar **een andere technieker of een andere dag** verschuiven.
    Aangepast: US-20 (Must), US-22 (AC-4 gewijzigd, AC-6 nieuw), US-23, A31, "Niet in scope", hoofdstuk 14.
  - Nieuwe aannames A38 tot A40, nieuwe open vragen V47 tot V51. Een story of criterium dat vervalt, behoudt zijn nummer.
- **Versie 3, 21/12/2026**. Bron: wijzigingsvraag van Jurgen, 21/12/2026 (letterlijk in
  `docs/input/taakplanning/2026-12-21-wijziging-kalenderplanning.txt`). Samenvatting:
  - Nieuw, in drie delen: (1) een **kalender** met de planning per technieker, waarin elke taak een blok is van
    geschatte duur plus reistijd; (2) taken **verslepen** om te herplannen; (3) een **automatische planning** die per
    technieker zo weinig mogelijk reistijd zoekt, rekening houdend met de verwachte file op het moment van de ritten.
  - Nieuwe user stories US-15 tot US-26. Gewijzigd: US-01, US-04, US-06. Vervallen: geen.
  - Elk acceptatiecriterium heeft nu een id (US-xx AC-n), ook bij de bestaande stories. De inhoud van de bestaande
    criteria is niet veranderd, tenzij bij een story "Gewijzigd" staat.
  - Nieuwe aannames A23 tot A37, nieuwe open vragen V25 tot V46, nieuwe hoofdstukken 13 (kwaliteits- en
    beveiligingseisen) en 14 (aandachtspunten voor ontwerp). "Kalenderweergave met slepen, routeplanning" is niet
    meer "niet in scope".
  - De open vragen van versie 2 staan nu als lijst met hun vaste nummer (V1, V3, ...), zonder inhoudelijke wijziging.

> **Lees dit eerst.**
>
> - Alles wat niet letterlijk in de input staat, staat in dit document als **aanname** (hoofdstuk 11) of als
>   **open vraag** (hoofdstuk 12), nooit als feit.
> - **De wijziging van versie 3 komt van Jurgen, niet rechtstreeks van de klant.** Jurgen bevestigde op 21/12/2026
>   dat alle drie de functies gewenst zijn (V25).
> - De zes blokkerende vragen van versie 3 (V25, V26, V29, V32, V33, V34) zijn beantwoord door Jurgen op 21/12/2026
>   (`docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`). Er zijn **geen blokkerende vragen meer** voor het ontwerp. De vragen V47 tot V51 vragen enkel een
>   bevestiging van hoe we de antwoorden lezen, of gaan over details.
> - Dit document gebruikt de statussen van de analyse. Het ontwerp voegde de status **Geannuleerd** toe (voorstel P2,
>   goedgekeurd door Jurgen op 24/11/2026, `docs/design/taakplanning.md`). Geannuleerde taken staan niet op de kalender.

---

## 1. Samenvatting

Het bedrijf doet nazicht en onderhoud van aircos en geeft opdrachten vandaag via papieren bonnen door aan de techniekers. Dat werkt te traag (tweede gesprek, 23/11/2026). De klant wil een toepassing waarin de backoffice-medewerker taken inplant met instructies, locatie en klantinformatie, en elke taak toewijst aan één technieker (eerste gesprek, 23/11/2026). De technieker laat weten wanneer hij vertrekt ("oppikken") en meldt de taak af met de gewerkte uren en notities. De backoffice ziet dat en gebruikt de uren om te factureren (tweede gesprek). We stellen een kleine eerste versie voor die de papieren bon vervangt en een export van de gewerkte uren voor de facturatie geeft, zonder koppeling met andere software.

**Uitbreiding van versie 3** (wijzigingsvraag van Jurgen, 21/12/2026; antwoorden 21/12/2026): de backoffice plant de taken op een kalender per technieker, waarin elke taak zo lang is als de geschatte duur (standaard 45 minuten) plus de rijtijd ernaartoe. Elke technieker vertrekt en eindigt op het depot. Taken worden verplaatst door ze te verslepen, ook naar een andere technieker. Een automatische functie stelt een planning voor met zo weinig mogelijk reistijd, rekening houdend met de verwachte file, en mag taken daarvoor ook naar een andere technieker of dag verschuiven. Alle drie de delen zijn nodig; we stellen voor ze in die volgorde te bouwen: eerst de kalender met slepen, dan de reistijd, dan de automatische planning (zie hoofdstuk 5).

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

Bij versie 3: de **kantoormedewerker** (backoffice) start "automatisch plannen" (antwoord op V33, 21/12/2026). Dat
de zaakvoerder dezelfde rechten heeft, volgt uit A15. Dat ook de kalender en het slepen voor hen zijn, blijft een
aanname (A24).

### Begrippen van de klant

- **Nazicht**: een controle van een airco-installatie bij de klant (tweede gesprek). Of er een wettelijk verplicht nazicht bij is (met attest of logboek), is niet gekend (V19).
- **Onderhoud**: periodiek onderhoud van een airco (tweede gesprek).
- **Papieren bon**: het papieren formulier waarmee vandaag een opdracht wordt doorgegeven en/of teruggemeld (tweede gesprek). We hebben nog geen voorbeeld gezien (V3).
- **Taak**: een opdracht die bij een klant uitgevoerd moet worden, met instructies, locatie en klantinformatie (eerste gesprek). Een taak is klein genoeg om in één keer af te werken (tweede gesprek).
- **Inplannen**: een taak aanmaken en in de tijd zetten. De klant plant "in uren" (tweede gesprek). Wij lezen dat als een datum met een startuur (A22).
- **Oppikken**: de technieker geeft aan dat hij aan de taak begint: hij rijdt eerst naar de klant en voert dan het werk uit (tweede gesprek, 23/11/2026).
- **Afmelden** (onze term): de technieker geeft aan dat de taak gedaan is, met gewerkte uren en notities (eerste gesprek).

Nieuw in versie 3 (wijzigingsvraag van Jurgen, 21/12/2026):

- **Voorziene duur**: hoe lang een taak ongeveer duurt. In de toepassing heet dat "geschatte duur". Sinds 21/12/2026:
  aanpasbaar, standaard 45 minuten (antwoord op V32).
- **Depot/kantoor**: de ene plaats waar elke technieker 's morgens vertrekt en 's avonds eindigt (antwoord op V26,
  21/12/2026).
- **Startuur van de technieker**: het uur waarop de technieker op het depot vertrekt (antwoord op V29, 21/12/2026).
  Niet te verwarren met het geplande uur van een taak, dat de aankomst bij de klant is (A25).
- **Reistijd** (in de wijzigingsvraag: "de tijd die nodig is om er naartoe te rijden"): de berekende rijtijd naar een
  taak. Het is een schatting, geen gemeten tijd (A33).
- **Herplannen / her-prioritiseren**: een taak naar een ander moment verplaatsen, of de volgorde van de taken van een
  technieker veranderen. Of "her-prioritiseren" ook een dringendheid van een taak betekent, is niet gekend (V30).
- **"Auto"-functie** (onze term: **automatische planning**): de toepassing zet de taken van een technieker zelf in een
  volgorde met zo weinig mogelijk reistijd. Jurgen noemt "mbv een AI agent?" als mogelijke manier; dat is een vraag over
  de aanpak, geen vereiste (zie hoofdstuk 14).
- **Verwachte file**: de drukte op de weg die voor het tijdstip van een rit voorspeld wordt.

### Huidige tools

- **Papieren bonnen** (tweede gesprek, 23/11/2026).
- Er zijn geen andere tools genoemd. Het boekhoud- of facturatieprogramma is niet gekend (V12).
- Hoe de planning vandaag gemaakt wordt (agenda, papier, in het hoofd) en wie de volgorde van de ritten bepaalt, is
  niet gekend (V45).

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

**Planning vandaag (versie 3).** De toepassing van versie 2 laat de backoffice een datum, startuur en technieker per
taak invullen in een formulier, en toont de taken in een lijst (US-01, US-06). Er is geen kalender en geen reistijd.
Hoe de klant vandaag (op papier) de volgorde van de ritten kiest, weten we niet (V45).

---

## 4. Knelpunten

Genoemd door de klant:

- **De papieren bonnen werken te traag** (tweede gesprek, 23/11/2026).

Mogelijke knelpunten die hieruit volgen, nog te bevestigen bij de klant (V4):

- De backoffice weet pas dat een taak gedaan is als de bon terug op kantoor is. Daardoor kan ook de facturatie pas laat gebeuren.
- De backoffice weet niet wie onderweg is of aan een taak bezig is.
- De uren van de bon moeten overgetypt worden om te factureren. Daarbij kunnen fouten gebeuren, of een bon kan zoekraken (dan wordt het werk niet gefactureerd).
- Een handgeschreven bon kan slecht leesbaar of onvolledig zijn.

Bij versie 3: de wijzigingsvraag noemt geen knelpunt, wel een doel ("zo weinig mogelijk reistijd"). Wat daaruit
mogelijk volgt, nog te bevestigen bij de klant (V25, V45):

- In een lijst is moeilijk te zien of de dag van een technieker vol zit, of taken overlappen, en hoeveel tijd er in
  de auto gaat.
- Een taak verplaatsen vraagt nu het formulier openen en datum, uur of technieker opnieuw invullen.
- Een goede volgorde van de ritten kiezen, met de file erbij, kost tijd en ervaring. Rijtijd is tijd die de technieker
  niet bij de klant werkt, en wordt volgens A16 niet gefactureerd.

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

Het ontwerp voegde de status **Geannuleerd** toe (vanuit Open of Toegewezen; P2, goedgekeurd door Jurgen op 24/11/2026).

### Uitbreiding versie 3: planning op een kalender

Bron: wijzigingsvraag van Jurgen, 21/12/2026. De statussen veranderen niet. De drie delen kunnen apart gebouwd worden.

**Deel 1: kalender per technieker.** De backoffice opent naast de lijst (US-06) een kalender. Elke taak staat als een
blok op zijn datum en gepland uur: het **aankomstuur bij de klant**, dat kantoor zelf plant (A25). Het blok bestaat uit
twee stukken: de **reistijd** ernaartoe, vlak vóór het aankomstuur, en de **geschatte duur** van de taak, standaard 45
minuten (US-15, US-16). Een technieker kan op het depot ten vroegste vertrekken op zijn startuur (US-27); een rit die
vroeger zou moeten vertrekken, geeft een waarschuwing (US-18). De dag eindigt met de rit terug naar het depot. Taken
zonder technieker staan in een lijst naast de kalender (US-17).

**Deel 2: verslepen.** De backoffice sleept een blok naar een ander uur of een andere dag (US-19), en eventueel naar
een andere technieker (US-20). De toepassing past datum, gepland uur en technieker aan, berekent de reistijd opnieuw en
noteert wie wat verplaatste (US-21). Het blijven dezelfde regels als bij het formulier: een opgepikte, afgewerkte of
gefactureerde taak versleep je niet (A29).

**Deel 3: automatische planning.** De kantoormedewerker kiest een periode (een of meer dagen) en een of meer
techniekers en vraagt een voorstel (antwoord op V33). De toepassing verdeelt de taken over de techniekers en dagen en
zoekt per technieker per dag een volgorde met zo weinig mogelijk reistijd, vanaf het depot en terug, met de verwachte
file op het moment van elke rit (US-22, US-24). Ze mag taken daarvoor naar een andere technieker of dag verschuiven
(antwoord op V34), en mag ook taken die nog aan niemand zijn toegewezen aan een technieker geven (antwoord op V49).
De kantoormedewerker bekijkt het voorstel naast de huidige planning, met de reistijd voor en na, en
aanvaardt of verwerpt het (US-23, A30). Pas na aanvaarden verandert de planning.

```mermaid
sequenceDiagram
    actor B as Backoffice-medewerker
    participant T as Toepassing
    participant R as Route- en verkeersdienst (extern)
    actor Te as Technieker

    B->>T: Kalender openen (dag of week, per technieker)
    T->>R: Reistijd vragen tussen opeenvolgende adressen, op het tijdstip van de rit
    R-->>T: Reistijden
    T-->>B: Blokken: reistijd + geschatte duur
    B->>T: Taak verslepen naar ander uur, dag of technieker
    T->>T: Regels controleren (status, actieve technieker, intussen gewijzigd?)
    T->>R: Reistijden van de betrokken dag(en) opnieuw vragen
    T-->>B: Kalender bijgewerkt, eventueel waarschuwing overlap
    Note over T: Herplanning in het auditlogboek (wie, wanneer, welke taak)
    T-->>Te: Nieuwe tijd zichtbaar in "Mijn taken" (geen melding, A36)
```

```mermaid
flowchart TD
    S[Kantoormedewerker kiest periode<br/>en technieker of techniekers] --> V{Alle taken hebben<br/>een gevonden adres?}
    V -->|nee| L[Toepassing toont welke taken<br/>niet meegenomen worden en waarom]
    V -->|ja| C
    L --> C[Toepassing berekent voorstel:<br/>technieker, dag en volgorde per taak,<br/>vanaf en terug naar het depot,<br/>met verwachte file per rit]
    C --> P[Voorstel naast huidige planning,<br/>met totale reistijd voor en na]
    P --> D{Backoffice beslist}
    D -->|aanvaarden| A[Planning aangepast,<br/>vastgelegd in auditlogboek]
    D -->|verwerpen| N[Niets verandert]
    A --> K[Opgepikte en afgewerkte taken bleven op hun plaats,<br/>vastgezette ook als US-26 gebouwd is]
```

**Bouwvolgorde** (voorstel; alle drie de delen zijn Must, de volgorde is voor de klant niet belangrijk, antwoord op
V25, 21/12/2026). Elke stap is apart bruikbaar en apart te testen:

- **Stap 1**: deel 1 en 2 zonder externe dienst: kalender met blokken van de geschatte duur, slepen binnen en tussen
  techniekers. Geen nieuwe leverancier, geen doorgifte van adressen.
- **Stap 2**: reistijd in de blokken, vanaf en terug naar het depot, met een externe route-/verkeersdienst (US-16). Hier
  begint de doorgifte van adressen (hoofdstuk 13).
- **Stap 3**: de automatische planning met verwachte file (US-22 tot US-26). De vraag over werkuren (V27) is best
  beantwoord voor deze stap gebouwd wordt. Vaste afspraken met klanten zijn er niet (V28).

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

**Nieuw in versie 3** (antwoord op V33, 21/12/2026: de kantoormedewerker start de automatische planning; de rest
volgt A15 en A24, en V39 voor de technieker):

- **Kalender bekijken** (alle techniekers): backoffice en zaakvoerder ja; technieker nee. Hij ziet zijn taken zoals nu
  in "Mijn taken", met de nieuwe tijden. Of hij een eigen dagplanning met reistijd moet zien: V39.
- **Taak verslepen** (ander uur, dag of technieker): backoffice en zaakvoerder, met dezelfde regels als "Taak wijzigen,
  toewijzen" hierboven. Technieker nee.
- **Automatische planning vragen, voorstel aanvaarden of verwerpen**: de kantoormedewerker (antwoord op V33), en de
  zaakvoerder met dezelfde rechten (A15). Technieker nee. Een aanvaard voorstel mag ook **open taken toewijzen** aan
  een technieker (antwoord op V49). Dat is hetzelfde recht als "Taak toewijzen" hierboven: het gebeurt enkel door wie
  het voorstel aanvaardt, en altijd aan een actieve technieker.
- **Taak vastzetten** (niet laten verschuiven door de automatische planning, US-26, Could): backoffice en zaakvoerder.
- **Adres van het depot instellen** (één adres voor het bedrijf, A40) en het **startuur van een technieker** (US-27):
  backoffice en zaakvoerder.
- **Werkuren en eventuele vaardigheden van een technieker instellen** (alleen als de klant die nodig vindt, V27, V31):
  backoffice en zaakvoerder.
- **Zien wie een taak verplaatste**: vastgelegd in het auditlogboek (ADR-0007). Dat is in deze versie enkel via de
  database te lezen, niet op een scherm (V44).

**Vervanging bij afwezigheid** (A15):

- Als de backoffice-medewerker afwezig is, neemt de zaakvoerder over. Die heeft dezelfde rechten.
- Als een technieker ziek is, wijst de backoffice zijn taken toe aan een andere technieker (US-04). Met versie 3 kan dat
  ook door de blokken naar een collega te slepen (US-20) of de automatische planning opnieuw te vragen; of de zieke
  technieker dan uit het voorstel blijft, hangt af van V27 (afwezigheden).

---

## 7. User stories

Prioriteit: **Must** = nodig in de eerste versie (bij versie 3: nodig om te leveren wat gevraagd is), **Should** =
liefst erbij, **Could** = later, als er vraag naar is. Elk acceptatiecriterium heeft een id (US-xx AC-n).

De nummering van versie 1 blijft behouden. De nieuwe stories uit het tweede gesprek hebben
nummer US-11 tot US-14. Volgorde in de flow: US-01, US-02, US-03, **US-11**, US-05, US-06, **US-12**, **US-13**, **US-14**.

Nieuw in versie 3: US-15 tot US-26, in drie delen (zie het einde van dit hoofdstuk). Gewijzigd: US-01, US-04, US-06.
Vervallen: geen. Nummers worden nooit hergebruikt.

Versie 3.1 (antwoorden van Jurgen, 21/12/2026): nieuw US-27. Gewijzigd: US-01, US-15, US-16, US-18, US-20 (nu Must),
US-22, US-23. Vervallen criteria: US-01 AC-5, US-15 AC-3. Vervallen stories: geen.

Versie 3.2 (review van PR #236): gewijzigd US-15, US-16, US-18, US-19 (verduidelijking), US-20 (bron), US-21 (nu
Should), US-22, US-23, US-27. Nieuw criterium: US-22 AC-7. Vervallen: geen.

Versie 3.3 (antwoorden op V28 en V49): nieuw criterium US-22 AC-8; US-26 van Should naar Could. Vervallen: geen.

Versie 3.4 (herreview van PR #236): gewijzigd US-21 AC-2, US-22 AC-3, AC-4 en AC-7, US-23 AC-2. Vervallen: geen.

**Woordgebruik in deel 1 tot 3.** Het "startuur" van een **taak** (veld in het formulier) is het geplande
**aankomstuur bij de klant**. Het "startuur" van een **technieker** is het vroegste vertrek op het depot (A25, US-27).

### US-01 Taak aanmaken (Must) _gewijzigd in versie 3 en 3.1_

**Als** backoffice-medewerker **wil ik** een taak aanmaken met klant, locatie, instructies, datum en startuur **zodat** de technieker weet wat er waar en wanneer moet gebeuren.
Bron: eerste gesprek, 23/11/2026; "in uren gepland": tweede gesprek, 23/11/2026; verplichte velden: A14; geschatte duur standaard 45 minuten: antwoord op V32, 21/12/2026.

_Gewijzigd in versie 3 (21/12/2026):_ AC-4 en AC-5 zijn nieuw. **Wat**: de toepassing controleert of het adres op een
kaart te vinden is, en wijst erop dat een taak zonder geschatte duur niet goed op de kalender en niet in de
automatische planning komt. **Waarom**: de reistijd (US-16) en de automatische planning (US-22) hebben een gevonden
adres en een duur nodig (wijzigingsvraag van Jurgen, 21/12/2026). AC-4 hoort bij stap 2 (reistijd).

_Gewijzigd in versie 3.1 (21/12/2026):_ AC-3 gewijzigd, AC-5 vervallen, AC-6 nieuw. **Wat**: de geschatte duur staat
standaard op 45 minuten en is aanpasbaar; er bestaat geen taak meer zonder duur. **Waarom**: antwoord van Jurgen op V32.
Het startuur in het formulier is het geplande uur van aankomst bij de klant (A25, V47); of kantoor dat uur nog zelf
moet invullen, is V48.

- **US-01 AC-1:** **Gegeven** ik ben aangemeld als backoffice-medewerker
  **Wanneer** ik een nieuwe taak aanmaak met klant, locatie, instructies, datum en startuur, en bewaar
  **Dan** staat de taak in het takenoverzicht met status "Open".
- **US-01 AC-2:** **Gegeven** ik maak een nieuwe taak aan
  **Wanneer** ik bewaar terwijl klant, locatie, instructies, datum of startuur ontbreekt
  **Dan** krijg ik een melding welk veld ontbreekt en wordt de taak niet bewaard.
- **US-01 AC-3:** _(gewijzigd in 3.1)_ **Gegeven** ik maak een nieuwe taak aan
  **Wanneer** ik de geschatte duur aanpas (bv. naar 1u30) en bewaar
  **Dan** wordt die duur bij de taak bewaard en getoond.
- **US-01 AC-4 (Gepland #249):** _(nieuw)_ **Gegeven** ik bewaar een taak met een adres dat de toepassing niet op de kaart kan vinden
  **Wanneer** de taak bewaard wordt
  **Dan** wordt de taak toch bewaard, en zie ik de melding dat de reistijd voor dit adres niet berekend kan worden,
  met de vraag het adres na te kijken (A35).
- **US-01 AC-5 (Vervallen 21/12/2026):** _(vervallen in 3.1)_ ging over een taak zonder geschatte duur. Die bestaat niet meer (antwoord op V32).
- **US-01 AC-6 (Gepland #249):** _(nieuw in 3.1)_ **Gegeven** ik maak een nieuwe taak aan
  **Wanneer** het formulier opent
  **Dan** staat de geschatte duur al op 0u45, kan ik die per kwartier aanpassen, en kan ik ze niet leeg laten (A27).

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

### US-04 Toewijzing wijzigen of taak terugzetten (Should) _gewijzigd in versie 3_

**Als** backoffice-medewerker **wil ik** een taak aan een andere technieker toewijzen of een opgepikte taak terugzetten **zodat** ik kan bijsturen bij ziekte, drukte of als de klant niet thuis is.
Bron: A7 (afwezigheid) en A21 (uitzonderingen).

_Gewijzigd in versie 3 (21/12/2026):_ AC-4 is nieuw. **Wat**: een opgepikte taak kan niet versleept worden; terugzetten
blijft de enige weg. **Waarom**: met slepen (US-19, US-20) komt er een tweede manier om toe te wijzen; de regels moeten
voor beide manieren gelijk zijn (A29).

- **US-04 AC-1:** **Gegeven** een taak met status "Toegewezen" aan technieker A
  **Wanneer** ik ze toewijs aan technieker B
  **Dan** verdwijnt de taak uit de lijst van A en verschijnt ze in de lijst van B.
- **US-04 AC-2:** **Gegeven** een taak met status "Opgepikt"
  **Wanneer** ik "Terugzetten" kies
  **Dan** krijgt de taak opnieuw status "Toegewezen" en kan ik eventueel een andere technieker en een nieuwe datum kiezen.
- **US-04 AC-3:** **Gegeven** een taak met status "Afgewerkt" of "Gefactureerd"
  **Wanneer** ik de toewijzing probeer te wijzigen
  **Dan** kan dat niet.
- **US-04 AC-4 (Gepland #249):** _(nieuw)_ **Gegeven** een taak met status "Opgepikt" op de kalender
  **Wanneer** ik het blok probeer te verslepen
  **Dan** blijft het blok staan, en zie ik de uitleg dat ik de taak eerst moet terugzetten.

### US-05 Taak afmelden (Must)

**Als** technieker **wil ik** een opgepikte taak afmelden met de gewerkte uren en eventuele notities **zodat** de backoffice weet dat het werk gedaan is en het kan factureren.
Bron: eerste gesprek, 23/11/2026; uren en facturatie: tweede gesprek, 23/11/2026; vorm van de uren: A17; zonder verplaatsing: A16.

_Gewijzigd t.o.v. versie 1:_ afmelden kan enkel na het oppikken. Afmelden betekent altijd "gedaan", want een taak raakt in één keer af (tweede gesprek). De uren worden ingevuld per kwartier.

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

### US-06 Takenoverzicht en opvolging (Must) _gewijzigd in versie 3_

**Als** backoffice-medewerker **wil ik** een overzicht van alle taken met hun status, technieker, uren en notities **zodat** ik zie wat gepland is, wie onderweg is en wat gefactureerd kan worden.
Bron: eerste gesprek, 23/11/2026 ("De backoffice medewerker moet dat dan kunnen zien"); "Opgepikt": tweede gesprek.

_Gewijzigd in versie 3 (21/12/2026):_ AC-5 is nieuw. **Wat**: vanuit het overzicht kan de backoffice wisselen naar de
kalender (US-15). **Waarom**: de wijzigingsvraag vraagt een visuele planning; de lijst blijft bestaan voor filteren,
facturatie en export (A24).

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
- **US-06 AC-5 (Gepland #249):** _(nieuw)_ **Gegeven** ik ben in het takenoverzicht
  **Wanneer** ik "Kalender" kies
  **Dan** zie ik dezelfde taken op de kalender (US-15), en kom ik met "Lijst" terug in het overzicht.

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

### US-11 Taak oppikken (Must)

**Als** technieker **wil ik** aangeven dat ik aan een taak begin **zodat** de backoffice weet dat ik onderweg of bezig ben.
Bron: tweede gesprek, 23/11/2026 ("aangeven dat die technieker er aan gaat starten; eerst er naartoe rijden en dan het werk uitvoeren").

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

### US-12 Gewerkte uren corrigeren (Must)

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

### US-13 Afgewerkte taken exporteren voor facturatie (Must)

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

### US-14 Taken markeren als gefactureerd (Should)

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

### Deel 1 (versie 3): kalender per technieker

### US-15 Planning per technieker op een kalender bekijken (Must) _nieuw in versie 3, gewijzigd in 3.1 en 3.2_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** de taken per technieker op een kalender zien, als blokken zo lang als de geschatte duur plus de reistijd **zodat** ik in één oogopslag zie wie wanneer waar is en of de dag vol zit.
Bron: wijzigingsvraag van Jurgen, 21/12/2026 ("taken visueel kunnen plannen op een kalender ... volgens de voorzien duur van de taak inclusief de tijd die nodig is om er naartoe te rijden"). Dag- en weekweergave: A28. Depot en startuur: antwoorden op V26 en V29, 21/12/2026.

_Gewijzigd in versie 3.1:_ AC-3 vervallen (er is geen taak meer zonder duur, V32), AC-7 nieuw (vertrek en terugkeer op
het depot, V26 en V29).

_Gewijzigd in versie 3.2 (review):_ AC-2 en AC-7 volgen nu één model (A25): het uur van een taak is het aankomstuur
bij de klant; de rit ernaartoe staat vlak vóór dat uur; het startuur van de technieker op het depot is de vroegste
vertrektijd van zijn eerste rit.

- **US-15 AC-1:** **Gegeven** technieker Kevin heeft dinsdag een toegewezen taak om 10:00 met een geschatte duur van 1u30
  **Wanneer** ik de kalender van dinsdag open
  **Dan** zie ik in de rij of kolom van Kevin een blok dat start om 10:00 en eindigt om 11:30, met taaknummer,
  klantnaam, gemeente, soort werk en status.
- **US-15 AC-2:** _(gewijzigd in 3.2)_ **Gegeven** de rit naar die taak duurt 25 minuten bij een vertrek om 09:35 (US-16)
  **Wanneer** ik het blok bekijk
  **Dan** staat vóór het aankomstuur een apart, anders getekend stuk van 25 minuten met "reistijd", zodat het blok van
  09:35 tot 11:30 loopt en het werk bij de klant om 10:00 start (A25).
- **US-15 AC-3 (Vervallen 21/12/2026):** _(vervallen in 3.1)_ ging over een taak zonder geschatte duur. Die bestaat niet meer (V32, A27, A38).
- **US-15 AC-4:** **Gegeven** taken met status Toegewezen, Opgepikt, Afgewerkt, Gefactureerd en Geannuleerd
  **Wanneer** ik de kalender bekijk
  **Dan** zie ik alle taken behalve de geannuleerde, elk met zijn statuslabel in tekst (niet enkel met kleur).
- **US-15 AC-5:** **Gegeven** de kalender
  **Wanneer** ik wissel tussen dag en week, naar de vorige of volgende periode ga, of filter op technieker
  **Dan** past de kalender zich aan, en een uitgeschakelde technieker staat er enkel als hij in die periode taken heeft.
- **US-15 AC-6:** **Gegeven** ik klik op een blok
  **Wanneer** het detail opent
  **Dan** kom ik in de bestaande taakpagina, met dezelfde acties als vanuit de lijst.
- **US-15 AC-7:** _(nieuw in 3.1, gewijzigd in 3.2)_ **Gegeven** het startuur van Kevin op dinsdag is 07:30 en zijn
  eerste taak is om 10:00, met 25 minuten rijden vanaf het depot
  **Wanneer** ik de kalender van dinsdag bekijk
  **Dan** zie ik bij 07:30 "startuur depot", vertrekt zijn eerste rit om 09:35 vanaf het depot, en eindigt zijn dag
  na de laatste taak met de rit terug naar het depot en het verwachte uur van aankomst op het depot (A25, A26).

### US-16 Reistijd naar elke taak berekenen en tonen (Must) _nieuw in versie 3, gewijzigd in 3.1 en 3.2_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** dat de toepassing de rijtijd naar elke taak berekent, met de verwachte drukte op dat moment **zodat** ik realistisch plan en niet zelf rijtijden moet schatten.
Bron: wijzigingsvraag van Jurgen, 21/12/2026 ("inclusief de tijd die nodig is om er naartoe te rijden"; "verwachte file op het moment van de ritten"). Vertrek en einde op het depot: antwoord op V26, 21/12/2026. Hoort bij stap 2.

_Gewijzigd in versie 3.1:_ AC-2 gewijzigd en AC-6 nieuw. **Wat**: de eerste rit vertrekt altijd op het depot, en de
dag eindigt met de rit terug naar het depot; er is geen vertrekpunt per technieker. **Waarom**: antwoord op V26.

_Gewijzigd in versie 3.2 (review):_ AC-1 en AC-2 gewijzigd. **Wat**: de rit wordt gerekend vanaf het vertrekmoment
dat nodig is om op het geplande uur aan te komen (aankomstuur min reistijd), met de verwachte file van dat
vertrekmoment. **Waarom**: in 3.1 gaven AC-1 en AC-2 een ander vertrekmoment dan US-15; nu volgen ze één model (A25).

- **US-16 AC-1:** _(gewijzigd in 3.2)_ **Gegeven** Kevin heeft dinsdag eerst een taak in Turnhout tot 11:30 en daarna
  een taak in Geel met aankomst om 13:00
  **Wanneer** de kalender de reistijd berekent
  **Dan** is de reistijd van de taak in Geel de rijtijd van het adres in Turnhout naar het adres in Geel, met de
  verwachte file voor het vertrekmoment dat nodig is om om 13:00 aan te komen (bv. 25 minuten, vertrek 12:35). De tijd
  tussen 11:30 en 12:35 is vrij; vertrekt de rit vóór 11:30, dan volgt de waarschuwing van US-18 AC-1.
- **US-16 AC-2:** _(gewijzigd in 3.1 en 3.2)_ **Gegeven** het startuur van Kevin op het depot is 07:30 en zijn eerste taak
  is om 10:00
  **Wanneer** de kalender de reistijd berekent
  **Dan** is de reistijd de rijtijd van het depot naar die taak, met de verwachte file voor het vertrekmoment dat nodig
  is om om 10:00 aan te komen (bv. 25 minuten, vertrek 09:35). Dat vertrekmoment ligt nooit vóór het startuur; anders
  volgt de waarschuwing van US-18 AC-3 (A25, A26).
- **US-16 AC-3:** **Gegeven** een adres dat niet op de kaart gevonden wordt, of de route-/verkeersdienst is niet bereikbaar
  **Wanneer** de kalender de reistijd zou tonen
  **Dan** staat er "reistijd onbekend" en blijft de kalender verder bruikbaar (A35).
- **US-16 AC-4:** **Gegeven** een reistijd
  **Wanneer** ik met de muis over het reistijdstuk ga of het aanklik
  **Dan** zie ik dat het een schatting is, van welk adres naar welk adres, en voor welk vertrekuur.
- **US-16 AC-5:** **Gegeven** de berekende reistijd
  **Wanneer** de technieker de taak afmeldt
  **Dan** telt die reistijd niet mee in de gewerkte uren en komt ze niet in de export voor de facturatie (A16, A32).
- **US-16 AC-6:** _(nieuw in 3.1)_ **Gegeven** het adres van het depot is nog niet ingesteld
  **Wanneer** de kalender de reistijd van de eerste en de laatste rit zou tonen
  **Dan** staat er "reistijd onbekend: adres van het depot ontbreekt", met een link naar de instelling (A40).

### US-17 Niet-ingeplande taken naast de kalender (Should) _nieuw in versie 3_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** naast de kalender de taken zien die nog geen technieker hebben **zodat** ik ze op de kalender kan slepen.
Bron: afgeleid van "taken visueel kunnen plannen" (wijzigingsvraag, 21/12/2026); A28.

- **US-17 AC-1:** **Gegeven** er zijn taken met status "Open"
  **Wanneer** ik de kalender open
  **Dan** staan die taken in een lijst naast de kalender, met taaknummer, klant, gemeente, soort werk, geschatte duur
  en geplande datum.
- **US-17 AC-2:** **Gegeven** een taak uit die lijst
  **Wanneer** ik ze op een technieker en een tijdstip sleep
  **Dan** krijgt de taak die technieker, die datum en dat startuur, en status "Toegewezen" (zoals US-02).

### US-18 Overlap en een te volle dag zien (Should) _nieuw in versie 3, gewijzigd in 3.1 en 3.2_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** een waarschuwing zien als taken van een technieker elkaar overlappen, inclusief reistijd **zodat** ik geen onmogelijke planning doorgeef.
Bron: afgeleid uit de blokken met reistijd (wijzigingsvraag, 21/12/2026); A28. Werkuren: V27.

_Gewijzigd in versie 3.1:_ AC-3 nieuw. **Waarom**: de dag start met het vertrek op het depot (antwoord op V29), dus een
taak kan niet vroeger beginnen dan vertrek plus reistijd.

- **US-18 AC-1:** **Gegeven** Kevin heeft een taak tot 11:30 en de volgende start om 11:45, met 25 minuten reistijd
  **Wanneer** ik de kalender bekijk
  **Dan** zijn beide blokken gemarkeerd met "overlapt: 10 minuten te weinig tijd", in tekst en niet enkel met kleur.
- **US-18 AC-2:** **Gegeven** een overlap
  **Wanneer** ik toch zo plan
  **Dan** mag dat: de waarschuwing blokkeert niets (A28).
- **US-18 AC-3:** _(nieuw in 3.1)_ **Gegeven** het startuur van Kevin op het depot is 07:30 en de rit naar zijn eerste
  taak duurt 40 minuten
  **Wanneer** ik die taak om 08:00 plan (de rit zou dan om 07:20 moeten vertrekken, vóór het startuur)
  **Dan** is het blok gemarkeerd met "niet haalbaar: vroegste aankomst 08:10" (A25).

### US-27 Startuur van een technieker op het depot (Must) _nieuw in versie 3.1, gewijzigd in 3.2_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** per technieker het uur instellen vanaf wanneer hij op het depot kan vertrekken **zodat** de kalender en de automatische planning weten wanneer zijn dag ten vroegste begint.
Bron: antwoord van Jurgen op V29, 21/12/2026 ("Startuur voor de technieker is het vertrek op depot/kantoor",
`docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`); V26 (depot). Een afwijkend startuur per dag
(AC-2) is aanname A42. Werkuren: A37, V27; interpretatie te bevestigen: V47.

_Gewijzigd in versie 3.2 (review):_ AC-1 volgt het model van A25 (het startuur is de vroegste vertrektijd); AC-2 is
gekoppeld aan aanname A42.

- **US-27 AC-1:** _(gewijzigd in 3.2)_ **Gegeven** een technieker
  **Wanneer** ik zijn standaard startuur instel (bv. 07:30)
  **Dan** staat bij elke werkdag van die technieker op de kalender "startuur depot 07:30", en vertrekt geen enkele rit
  van die dag eerder.
- **US-27 AC-2:** _(aanname A42, te bevestigen)_ **Gegeven** Kevin vertrekt donderdag uitzonderlijk om 09:00
  **Wanneer** ik voor die dag een ander startuur instel
  **Dan** geldt 09:00 enkel voor donderdag, en worden de vroegste aankomsttijden van die dag opnieuw gecontroleerd.
- **US-27 AC-3:** **Gegeven** het startuur van een dag wijzigt
  **Wanneer** er al taken op die dag gepland zijn
  **Dan** blijven hun geplande uren staan, en zie ik een waarschuwing als een taak daardoor niet meer haalbaar is
  (US-18 AC-3).

### Deel 2 (versie 3): verslepen om te herplannen

### US-19 Taak verslepen naar een ander moment (Must) _nieuw in versie 3_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** een taak op de kalender naar een ander uur of een andere dag slepen **zodat** ik snel kan herplannen of de volgorde van de dag kan veranderen.
Bron: wijzigingsvraag van Jurgen, 21/12/2026 ("taken over de kalender kunnen verslepen om te herplannen/her-prioritiseren"). Regels: A28, A29.

- **US-19 AC-1:** **Gegeven** een taak met status "Toegewezen" op dinsdag om 10:00
  **Wanneer** ik het blok naar dinsdag 14:00 sleep
  **Dan** heeft de taak als startuur 14:00 (het aankomstuur bij de klant, A25), staat het blok daar, en worden de
  reistijden van de taken van die dag opnieuw berekend.
- **US-19 AC-2:** **Gegeven** ik sleep een blok
  **Wanneer** ik het loslaat
  **Dan** valt het startuur op een kwartier (bv. 14:00, 14:15), zoals bij het formulier.
- **US-19 AC-3:** **Gegeven** een taak met status "Opgepikt", "Afgewerkt", "Gefactureerd" of "Geannuleerd"
  **Wanneer** ik het blok probeer te slepen
  **Dan** kan dat niet, en zie ik waarom (A29).
- **US-19 AC-4:** **Gegeven** een collega wijzigde de taak terwijl ik de kalender open had
  **Wanneer** ik ze versleep
  **Dan** wordt mijn verplaatsing niet bewaard en zie ik "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw."
- **US-19 AC-5:** **Gegeven** ik heb een taak versleept
  **Wanneer** ik "Ongedaan maken" kies in de bevestiging
  **Dan** staat de taak terug op het vorige moment (A28).
- **US-19 AC-6:** **Gegeven** ik kan of wil niet slepen (toetsenbord, schermlezer, gsm)
  **Wanneer** ik de taak open
  **Dan** kan ik datum, startuur en technieker ook via het bestaande formulier wijzigen, met hetzelfde resultaat.
- **US-19 AC-7:** **Gegeven** ik verplaats een taak van de technieker
  **Wanneer** hij daarna "Mijn taken" opent
  **Dan** ziet hij de nieuwe datum en het nieuwe startuur. Hij krijgt geen melding (A36, V36).

### US-20 Taak naar een andere technieker slepen (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** een taak naar de rij of kolom van een andere technieker slepen **zodat** ik bij ziekte of drukte snel werk kan verschuiven.
Bron: wijzigingsvraag van Jurgen, 21/12/2026 ("taken over de kalender kunnen verslepen om te herplannen"); antwoord op
V25 ("Ik wil alle features"). Dat slepen ook naar een andere technieker mag, staat niet letterlijk in de input: aanname
A41. Het antwoord op V34 ging over de automatische planning, niet over slepen.

_Gewijzigd in versie 3.1:_ prioriteit van Should naar **Must**. _Rechtgezet in 3.2 (review):_ de Must steunt op V25 en
aanname A41, niet op V34. De criteria blijven gelijk.

- **US-20 AC-1:** **Gegeven** een taak met status "Toegewezen" aan Kevin
  **Wanneer** ik ze naar de rij van Sarah sleep
  **Dan** is de taak toegewezen aan Sarah, verdwijnt ze uit "Mijn taken" van Kevin en verschijnt ze bij Sarah (zoals US-04 AC-1).
- **US-20 AC-2:** **Gegeven** een uitgeschakelde technieker op de kalender
  **Wanneer** ik een taak naar hem sleep
  **Dan** kan dat niet (zoals US-02 AC-2).
- **US-20 AC-3:** **Gegeven** een taak die naar een andere technieker gaat
  **Wanneer** de verplaatsing bewaard is
  **Dan** worden de reistijden van de dag bij beide techniekers opnieuw berekend.

### US-21 Herplanning wordt vastgelegd (Should) _nieuw in versie 3, gewijzigd in 3.2 en 3.4_

**Status:** Gepland (issue #249).

**Als** zaakvoerder **wil ik** dat elke verplaatsing van een taak vastgelegd wordt met wie, wanneer en wat **zodat** we achteraf kunnen nagaan waarom een afspraak veranderde.
Bron: ADR-0007 (auditlogboek, beslist door Jurgen op 16/12/2026: elke wijziging van een taak komt in het logboek); A34.
De klant vroeg dit niet zelf.

_Gewijzigd in versie 3.2 (review):_ prioriteit van Must naar **Should**, omdat er in `docs/input` geen bron voor is. Het
gewone vastleggen van taakwijzigingen (ADR-0007) geldt hoe dan ook; deze story voegt vooral AC-2 toe (een aanvaard
voorstel als één herkenbare gebeurtenis).

- **US-21 AC-1:** **Gegeven** ik versleep een taak naar een ander moment of een andere technieker
  **Wanneer** de verplaatsing bewaard is
  **Dan** staat in het auditlogboek wie het deed, wanneer, welke taak, en welke velden veranderden (datum, startuur,
  technieker), zonder adressen, namen of vrije tekst (ADR-0007).
- **US-21 AC-2:** _(gewijzigd in 3.4)_ **Gegeven** ik aanvaard een automatisch voorstel (US-23)
  **Wanneer** de planning aangepast is
  **Dan** staat in het auditlogboek dat de wijziging uit een aanvaard voorstel komt, wie het aanvaardde, wanneer, en
  welke taken verplaatst werden en welke open taken daarbij aan een technieker toegewezen werden (US-22 AC-8).
- **US-21 AC-3:** **Gegeven** een verplaatsing mislukt (bv. "intussen gewijzigd")
  **Wanneer** er niets bewaard wordt
  **Dan** staat er ook geen herplanning in het auditlogboek.

### Deel 3 (versie 3): automatische planning

### US-22 Automatisch planningsvoorstel (Must) _nieuw in versie 3, gewijzigd in 3.1, 3.2, 3.3 en 3.4_

**Status:** Gepland (issue #249).

**Als** kantoormedewerker **wil ik** voor een periode een voorstel vragen dat de taken over de techniekers en dagen verdeelt en per technieker per dag in een volgorde zet met zo weinig mogelijk reistijd **zodat** de techniekers minder rijden en meer bij klanten zijn.
Bron: wijzigingsvraag van Jurgen, 21/12/2026 ("een 'auto' functie ... die taken automatisch optimaal inplant per technieker rekening houdend met de reistijd ... zo weinig mogelijk reistijd"). Wie start: kantoormedewerker (antwoord op V33). Verschuiven naar andere technieker of dag mag (antwoord op V34). Hoort bij stap 3.

_Gewijzigd in versie 3.1:_ AC-2 en AC-4 gewijzigd, AC-6 nieuw. **Wat**: elke taak heeft een duur, dus enkel een niet
gevonden adres houdt een taak buiten het voorstel; het voorstel mag taken naar een andere technieker of dag
verschuiven; ritten starten en eindigen op het depot. **Waarom**: antwoorden op V26, V32 en V34.

_Gewijzigd in versie 3.2 (review):_ AC-1 spreekt van aankomsturen (A25); AC-7 nieuw (kantoor kiest het einduur, A37).
AC-5 staat nu vóór AC-6, zonder hernummeren.

_Gewijzigd in versie 3.3:_ AC-8 nieuw: het voorstel mag ook taken toewijzen die nog aan niemand toegewezen zijn.
**Waarom**: antwoord op V49 ("Ja", 21/12/2026 16:30, `docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`).

- **US-22 AC-1:** _(gewijzigd in 3.2)_ **Gegeven** Kevin heeft dinsdag vier toegewezen taken met adres en geschatte duur
  **Wanneer** ik "Automatisch plannen" kies voor dinsdag en Kevin
  **Dan** krijg ik een voorstel met een volgorde en een aankomstuur per taak, waarin de totale reistijd van Kevin die
  dag niet groter is dan in de huidige planning.
- **US-22 AC-2:** _(gewijzigd in 3.1)_ **Gegeven** taken met een adres dat niet gevonden wordt
  **Wanneer** ik een voorstel vraag
  **Dan** blijven die taken op hun plaats, en zegt het voorstel welke taken niet meegenomen zijn en waarom.
- **US-22 AC-3:** _(gewijzigd in 3.4)_ **Gegeven** een taak met status "Opgepikt", "Afgewerkt" of "Gefactureerd", of een
  vastgezette taak (als US-26 gebouwd is)
  **Wanneer** ik een voorstel vraag
  **Dan** blijft die taak op haar plaats, en houdt het voorstel er wel rekening mee (de technieker is daar op dat moment).
- **US-22 AC-4:** _(gewijzigd in 3.1 en 3.4)_ **Gegeven** een voorstel
  **Wanneer** het klaar is
  **Dan** vertrekt elke technieker ten vroegste op zijn startuur op het depot (US-27), eindigt zijn dag met de rit terug naar het
  depot, en blijven alle taken binnen de werkuren van de technieker (zodra die gekend zijn, V27, A37).
- **US-22 AC-5:** **Gegeven** het berekenen duurt even
  **Wanneer** ik wacht
  **Dan** zie ik dat het voorstel berekend wordt, en kan ik intussen de kalender gewoon bekijken.
- **US-22 AC-6:** _(nieuw in 3.1)_ **Gegeven** ik vraag een voorstel voor dinsdag en woensdag, voor Kevin en Sarah
  **Wanneer** een taak van Kevin op dinsdag minder rijden geeft bij Sarah op woensdag
  **Dan** mag het voorstel die taak naar Sarah op woensdag verschuiven, binnen de gekozen periode en techniekers, en
  nooit naar een uitgeschakelde technieker (A31).
- **US-22 AC-7:** _(nieuw in 3.2)_ **Gegeven** ik vraag een voorstel en kies dat de techniekers uiterlijk om 17:00 terug
  op het depot moeten zijn
  **Wanneer** het voorstel klaar is
  **Dan** komt geen enkele technieker in het voorstel na 17:00 terug op het depot, en zegt het voorstel welke taken
  daardoor niet ingepland konden worden (A37). _(Aangevuld in 3.4, aanname A43:)_ een toegewezen taak die niet in de
  periode past, blijft op haar huidige plaats (technieker, dag en uur) en staat in het voorstel als "niet ingepland";
  een open taak blijft Open.
- **US-22 AC-8:** _(nieuw in 3.3)_ **Gegeven** er is een taak met status "Open" (nog aan niemand toegewezen) met een
  datum in de gekozen periode
  **Wanneer** ik een voorstel vraag
  **Dan** mag het voorstel die taak aan een van de gekozen, actieve techniekers geven, met een dag en een aankomstuur;
  in het voorstel staat ze als "nu: niet toegewezen", en na aanvaarden (US-23) krijgt ze status "Toegewezen" en
  verschijnt ze in "Mijn taken" van die technieker (antwoord op V49, A31).

### US-23 Voorstel bekijken en aanvaarden of verwerpen (Must) _nieuw in versie 3, gewijzigd in 3.1, 3.2 en 3.4_

**Status:** Gepland (issue #249).

**Als** kantoormedewerker **wil ik** het voorstel eerst naast de huidige planning zien en het dan aanvaarden of verwerpen **zodat** er niets verandert zonder dat ik het goedkeur.
Bron: kantoormedewerker start de planning (antwoord op V33, 21/12/2026); dat het eerst een voorstel is dat kantoor
aanvaardt, blijft een aanname (A30), te bevestigen door Jurgen.

_Gewijzigd in versie 3.1:_ AC-1 toont ook technieker en dag, omdat het voorstel die mag veranderen (antwoord op V34).
_Gewijzigd in versie 3.2 (review):_ AC-2: bij aanvaarden veranderen ook technieker en dag.

- **US-23 AC-1:** _(gewijzigd in 3.1)_ **Gegeven** een voorstel voor Kevin en Sarah op dinsdag en woensdag
  **Wanneer** ik het bekijk
  **Dan** zie ik per taak de huidige en de voorgestelde technieker, dag en gepland uur, met de verschoven taken
  duidelijk aangeduid, en de totale reistijd nu en volgens het voorstel (bv. "4u10 nu, 2u55 met dit voorstel").
- **US-23 AC-2:** _(gewijzigd in 3.2 en 3.4)_ **Gegeven** het voorstel
  **Wanneer** ik "Aanvaarden" kies
  **Dan** krijgen de taken de voorgestelde technieker, dag en aankomstuur, verschijnen verschoven taken bij de nieuwe
  technieker in "Mijn taken", en staat elke gewijzigde taak in het auditlogboek volgens ADR-0007. Dat geldt altijd,
  ook als US-21 (Should) niet gebouwd is; US-21 AC-2 voegt daar enkel de herkenbare gebeurtenis "aanvaard voorstel" aan
  toe.
- **US-23 AC-3:** **Gegeven** het voorstel
  **Wanneer** ik "Verwerpen" kies of het venster sluit
  **Dan** verandert er niets aan de planning.
- **US-23 AC-4:** **Gegeven** een taak in het voorstel werd intussen gewijzigd of opgepikt
  **Wanneer** ik "Aanvaarden" kies
  **Dan** wordt het voorstel niet toegepast, en zie ik welke taak intussen veranderde, met de vraag een nieuw voorstel
  te maken.

### US-24 Verwachte file op het moment van de rit (Must) _nieuw in versie 3_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** dat het voorstel rekent met de verwachte drukte op het tijdstip van elke rit **zodat** de planning ook in de spits klopt.
Bron: wijzigingsvraag van Jurgen, 21/12/2026 ("Hij moet ook rekening houden met de verwachte file op het moment van de ritten").

- **US-24 AC-1:** **Gegeven** een rit van Turnhout naar Antwerpen die om 08:00 langer duurt dan om 10:00
  **Wanneer** het voorstel die rit plant
  **Dan** rekent het met de verwachte rijtijd voor het geplande vertrekuur, niet met één vaste rijtijd.
- **US-24 AC-2:** **Gegeven** een voorstel
  **Wanneer** ik een reistijd bekijk
  **Dan** zie ik dat het om een verwachting gaat voor dat tijdstip, en niet om de file van dit moment.
- **US-24 AC-3:** **Gegeven** een dag waarvoor de dienst (nog) geen verwachting kan geven (bv. ver in de toekomst)
  **Wanneer** ik een voorstel vraag
  **Dan** rekent het met de gewone rijtijd, en zegt het voorstel dat er zonder file-verwachting gerekend is (V38).

### US-25 Uitleg bij het voorstel in gewone taal (Could) _nieuw in versie 3_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** een korte uitleg bij het voorstel **zodat** ik begrijp waarom de volgorde zo is en het voorstel kan vertrouwen.
Bron: wijzigingsvraag van Jurgen ("mbv een AI agent?"); zie hoofdstuk 14 over de rol van AI. Niet nodig om deel 3 te leveren.

- **US-25 AC-1:** **Gegeven** een voorstel
  **Wanneer** ik "Waarom deze volgorde?" kies
  **Dan** zie ik een korte uitleg, bv. "De taak in Geel staat eerst omdat de rit naar Antwerpen na 9 uur 20 minuten
  korter is."
- **US-25 AC-2:** **Gegeven** de uitleg
  **Wanneer** ze gemaakt wordt
  **Dan** gebruikt ze enkel gemeenten, tijden en taaknummers, geen klantnamen, telefoonnummers, instructies of notities (hoofdstuk 13).

### US-26 Taak vastzetten (Could) _nieuw in versie 3, gewijzigd in 3.3_

**Status:** Gepland (issue #249).

**Als** backoffice-medewerker **wil ik** een taak vastzetten op haar dag, uur en technieker **zodat** de automatische planning ze laat staan als ik dat om een eigen reden wil.
Bron: afgeleid; de klant vroeg dit niet. Er zijn geen vaste afspraken met klanten die de planning niet mag verschuiven
(antwoord op V28, 21/12/2026 16:30, `docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`).

_Gewijzigd in versie 3.3:_ prioriteit van Should naar **Could**, en het doel is niet meer "een afspraak met de klant
beschermen" maar een gemak voor kantoor. **Waarom**: antwoord op V28. De criteria blijven gelijk (A39).

- **US-26 AC-1:** **Gegeven** een taak die ik vastzet
  **Wanneer** ik de kalender bekijk
  **Dan** heeft het blok een slotje met het woord "vast".
- **US-26 AC-2:** **Gegeven** een vastgezette taak
  **Wanneer** ik een automatisch voorstel vraag
  **Dan** blijft ze op haar uur, en plant het voorstel de andere taken eromheen.
- **US-26 AC-3:** **Gegeven** een vastgezette taak
  **Wanneer** ik ze zelf versleep
  **Dan** mag dat, met de vraag "Deze taak staat vast. Toch verplaatsen?".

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
| Geschatte duur                     | In uren; standaard 0u45                             | A22                                               |
| Toegewezen technieker              | Precies één technieker                              | Eerste en tweede gesprek ("geen teams")           |
| Status                             | Open, Toegewezen, Opgepikt, Afgewerkt, Gefactureerd | Opgepikt: tweede gesprek; Gefactureerd: A20       |
| Opgepikt op                        | Tijdstip van oppikken (automatisch)                 | Tweede gesprek; tijdstip bewaren: A16             |
| Gefactureerd op, gefactureerd door | Bij status Gefactureerd                             | A20                                               |
| Aangemaakt door, aangemaakt op     | Voor opvolging                                      | Aanname                                           |

Nieuw bij de taak in versie 3:

- **Plaats op de kaart** van de locatie (berekend uit het adres, niet door de gebruiker ingevuld), met de vermelding
  of het adres gevonden werd. Nodig voor de reistijd (US-16). Bron: wijzigingsvraag, 21/12/2026.
- **Vastgezet ja/nee** (US-26, Could).
- **Tijdvenster of vaste afspraak** (bv. "enkel voormiddag"): niet nodig, geen veld (afgeleid uit V28, A39).
- **Dringendheid of prioriteit**: enkel als "her-prioritiseren" dat betekent (V30). Nog geen veld.
- Datum, startuur en geschatte duur blijven de bestaande velden; slepen en het voorstel wijzigen die velden.
- Sinds versie 3.1: het **startuur** van een taak betekent het geplande uur van **aankomst bij de klant** (A25, V47), en
  de **geschatte duur** is altijd ingevuld, standaard 45 minuten (antwoord op V32). Bestaande taken zonder duur: A38.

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

Nieuw bij een technieker in versie 3.1:

- **Startuur**: het uur waarop hij op het depot vertrekt, standaard per technieker, met een afwijking per dag mogelijk
  (US-27; antwoord op V29; afwijking per dag: A42; werkuren: V27).

Alleen als de klant ze nodig vindt:

- **Werkuren en pauze**, en **afwezigheden** (verlof, ziekte), V27.
- **Vaardigheden of bevoegdheden** (welke soorten werk hij mag doen), V31.

Een vertrek- of eindpunt per technieker is **niet** nodig: iedereen vertrekt en eindigt op het depot (antwoord op V26,
21/12/2026).

### Nieuw in versie 3.1: depot

- **Adres van het depot/kantoor**: één adres voor het hele bedrijf, vertrek- en eindpunt van elke technieker (antwoord
  op V26). Ingesteld door backoffice of zaakvoerder (A40). Meestal een bedrijfsadres; is het ook het thuisadres van de
  zaakvoerder, dan is het een persoonsgegeven (KB-03).

### Nieuw in versie 3: planningsvoorstel

Een voorstel van de automatische planning (US-22, US-23):

- Voor welke periode (een of meer dagen) en welke techniekers, gevraagd door wie en wanneer.
- Per taak: huidige en voorgestelde technieker, dag en gepland uur, en of de taak meegenomen werd (met reden als dat
  niet zo is).
- Totale reistijd nu en volgens het voorstel, per technieker.
- Uitkomst: aanvaard (door wie, wanneer), verworpen, of vervallen (intussen gewijzigd).
- Of een verworpen of vervallen voorstel bewaard moet worden, is een keuze voor het ontwerp; functioneel is enkel
  nodig dat een aanvaard voorstel in het auditlogboek staat (US-21).

### Nieuw in versie 3: reistijd

Een berekende rijtijd tussen twee plaatsen, voor een vertrekuur: van waar, naar waar, vertrekuur, verwachte duur,
wanneer berekend. Het is een afgeleid gegeven: het kan altijd opnieuw berekend worden. Of en hoe lang het bewaard mag
worden, hangt ook af van de voorwaarden van de gekozen dienst (hoofdstuk 14).

### Relaties

- Een **klant** heeft nul of meer **taken**.
- Een **taak** hoort bij precies één **klant** en is toegewezen aan hoogstens één **technieker** (geen teams, tweede gesprek).
- Een **taak** heeft hoogstens één **afmelding** (in één keer af, tweede gesprek).
- Versie 3: een **planningsvoorstel** gaat over een of meer dagen en een of meer **techniekers**, en bevat een of meer
  **taken**. Een **reistijd** hoort bij twee opeenvolgende plaatsen in de dag van een technieker (het depot of een
  taak). Er is precies één **depot**.

### Persoonsgegevens en GDPR

- Klantgegevens (naam, adres, telefoon, e-mail) zijn **persoonsgegevens** als het om particulieren gaat. We bewaren enkel wat nodig is om de taak uit te voeren en te factureren.
- Gegevens van techniekers zijn ook persoonsgegevens: naam, e-mail, gewerkte uren en de tijdstippen van oppikken en afmelden. Die tijdstippen tonen wanneer iemand vertrekt en klaar is. De klant moet de techniekers informeren dat dit geregistreerd wordt en waarvoor (facturatie, tweede gesprek; zie V14).
- Omdat de uren voor de facturatie dienen, moeten afgewerkte taken waarschijnlijk minstens zo lang bewaard worden als de boekhouding vraagt. De klant beslist de bewaartermijn (V15).
- Data wordt in de EU bewaard (volgens de technologiekeuzes van het project).
- **Nieuw in versie 3**: de reistijd vraagt dat adressen van klanten (en het adres van het depot)
  naar een externe route-/verkeersdienst gaan. Dat is een **nieuwe doorgifte van persoonsgegevens aan een nieuwe
  subverwerker**. De eisen staan in hoofdstuk 13; de klant moet ermee akkoord gaan (V42).
- Een planning met reistijden toont waar een technieker op elk moment van de dag zou zijn. Ook dat moet in de
  informatie aan de techniekers staan (V14). De toepassing volgt techniekers **niet** live (A33). Thuisadressen van
  techniekers zijn niet nodig en worden niet bewaard (antwoord op V26).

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

Nieuw in versie 3 (wijzigingsvraag van Jurgen, 21/12/2026):

- **Route- en verkeersdienst** (extern, nog te kiezen, hoofdstuk 14). Nodig vanaf stap 2.
  - Toepassing → dienst: een adres (van een klant of van het depot) om het op de kaart te vinden; daarna paren van
    plaatsen met een vertrekuur. Geen klantnaam, telefoon, instructies, notities of taaknummer (hoofdstuk 13).
  - Dienst → toepassing: de plaats op de kaart van een adres, en de verwachte rijtijd voor een vertrekuur.
- **AI-dienst voor de uitleg** (US-25, Could): enkel als die story gekozen wordt. Toepassing → dienst: gemeenten,
  tijden, reistijden, taaknummers; dienst → toepassing: een korte tekst. Ook dat is een nieuwe subverwerker.
- **Agenda (Google, Outlook)**: blijft niet in scope. De kalender is een scherm in de toepassing, geen koppeling met
  een agenda.
- De bestaande knop "Open in kaarten" in de taak van de technieker (US-09) verandert niet. Die opent enkel de
  kaarten-app op de gsm; de toepassing stuurt daarbij zelf niets naar een dienst.

---

## 10. Niet in scope (eerste versie)

Voorstel; de klant kan items naar voren halen.

- Rechtstreekse koppeling met boekhouding, facturatie, loonadministratie of agenda (wel een export naar Excel).
- Facturen of offertes opmaken in de toepassing.
- Verplaatsingstijd of kilometers registreren (A16; V9). In versie 3 wordt de reistijd wel **berekend** om te plannen,
  maar niet geregistreerd als gewerkte tijd en niet gefactureerd (A32).
- Gegevens over airco-toestellen per klant, wettelijke attesten of logboeken (V19).
- Terugkerende taken, bv. automatisch jaarlijks onderhoud plannen. Is voor een aircobedrijf mogelijk interessant voor een volgende versie.
- Materiaal- of voorraadbeheer (gebruikte onderdelen, koelmiddel).
- Handtekening van de klant bij afmelding.
- Werken zonder internetverbinding (offline).
- Klanten die zelf taken aanvragen of de status opvolgen.
- Meldingen per sms of pushbericht.
- Foto's bij afmelding (US-10, Could).

_Uit deze lijst gehaald in versie 3:_ "Kalenderweergave met slepen, routeplanning". Dat zit nu in hoofdstuk 7 (US-15 tot
US-26).

_Uit deze lijst gehaald in versie 3.1:_ "Automatische planning over meerdere dagen of over techniekers heen". Dat valt
nu binnen scope (antwoord op V34, 21/12/2026; US-22 AC-6).

_Uit deze lijst gehaald in versie 3.3:_ "Open taken automatisch toewijzen in de automatische planning". Dat valt nu
binnen scope (antwoord op V49, 21/12/2026 16:30; US-22 AC-8).

Bewust niet in versie 3 (voorstel, tenzij de klant het anders wil):

- **Live volgen** waar een technieker is (GPS), of de werkelijke rijtijd meten. De reistijd is een berekening (A33).
- **Automatisch bijsturen tijdens de dag** bij file of vertraging. Het voorstel is een planning vooraf, op vraag.
- **De klant (eindklant) automatisch verwittigen** van een nieuw uur (A36, V36).
- **De technieker een melding sturen** bij herplanning (A36, V36).
- **Een kalender voor de technieker** op de gsm (V39). Hij behoudt "Mijn taken".
- **Een kaart** met de route van de dag. Niet gevraagd; enkel de reistijd in de blokken.
- **Vaardigheden en dringendheid** in de automatische planning, tot de klant zegt dat ze nodig zijn (V30, V31).
- **Tijdvensters of vaste afspraken met klanten**: niet nodig (afgeleid uit V28, A39).
- **Een scherm met de geschiedenis** van verplaatsingen. Het auditlogboek legt ze vast, maar is in deze versie enkel via
  de database te lezen (ADR-0007, V44).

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

> **Achterhaald sinds versie 3.1:** het deel van **A14** en **A22** dat zegt dat de geschatte duur niet verplicht is.
> De duur is nu altijd ingevuld, standaard 45 minuten (antwoord op V32, A27). Het startuur van een taak is het
> aankomstuur bij de klant (A25). Zie "Effect van versie 3 op bestaande aannames" hieronder.

### Aannames bij versie 3 (kalender, slepen, automatische planning)

Elk van deze aannames is een bescheiden keuze om het ontwerp te kunnen voorbereiden. Tussen haakjes: de vraag die ze
bevestigt of vervangt.

- **A23** De wijzigingsvraag van Jurgen (21/12/2026) beschrijft een behoefte van de klant, ook al komt ze niet
  rechtstreeks van de klant. **Bevestigd in 3.1**: alle drie de functies zijn gewenst (antwoord op V25, 21/12/2026).
- **A24** De kalender is voor de backoffice-medewerker en de zaakvoerder, op een laptop. De technieker blijft op zijn
  gsm "Mijn taken" gebruiken, zonder kalender. De lijst (US-06) blijft naast de kalender bestaan. (V39; dat de
  kantoormedewerker de automatische planning start, is beantwoord in V33)
- **A25** _(gewijzigd in 3.1 en 3.2, te bevestigen door Jurgen)_ Jurgen antwoordde: "Startuur voor de technieker is
  het vertrek op depot/kantoor" (V29). Onze lezing, één model voor alle stories:
  - Het **startuur van de technieker** (US-27) is het vroegste moment waarop hij op het depot vertrekt.
  - Het uur van een taak (in het formulier "startuur") is het **aankomstuur bij de klant**. Kantoor plant dat uur zelf
    (formulier of slepen, US-01, US-19); de automatische planning **stelt aankomsturen voor** (US-22).
  - De rit naar een taak wordt gerekend met **vertrek = aankomstuur min reistijd**, en de reistijd en de verwachte file
    horen bij dat vertrekmoment. Op de kalender staat de rit vlak vóór het aankomstuur (US-15 AC-2, US-16).
  - Dat vertrek ligt nooit vóór het startuur op het depot (eerste rit) of vóór het einde van de vorige taak (volgende
    ritten). Is dat toch zo, dan volgt een waarschuwing (US-18 AC-3 en AC-1), geen blokkering. Tijd tussen het einde
    van een taak en het vertrek naar de volgende is vrije tijd.
  - De rit terug naar het depot vertrekt aan het einde van de laatste taak.
  - (V47, V48)
- **A26** _(gewijzigd in 3.1)_ De reistijd van een taak is de rit vanaf de vorige taak van dezelfde technieker op
  dezelfde dag, of vanaf het **depot** voor de eerste taak. Na de laatste taak volgt de rit terug naar het depot; die
  staat op de kalender en telt mee in de automatische planning. Basis: antwoord op V26 (vertrek en einde op het depot).
  Welke ritten de klant precies wil zien: V37.
- **A27** _(gewijzigd in 3.1)_ De geschatte duur is **altijd ingevuld**: standaard 45 minuten, aanpasbaar per kwartier
  (antwoord op V32). Er is geen aparte standaardduur per soort werk. Bestaande taken zonder duur: A38.
- **A28** Slepen werkt in stappen van een kwartier, zoals het startuur in het formulier. Er is een dag- en een
  weekweergave. Overlap geeft een waarschuwing, geen blokkering. Een verplaatsing kan meteen ongedaan gemaakt worden.
- **A29** Enkel taken met status **Open** of **Toegewezen** kunnen versleept of door de automatische planning verschoven
  worden. Opgepikte, afgewerkte en gefactureerde taken staan op de kalender maar liggen vast; geannuleerde taken staan
  er niet op. Dat volgt de bestaande regels van US-04 en het ontwerp. (V35)
- **A30** _(blijft een aanname, te bevestigen door Jurgen)_ De automatische planning maakt een **voorstel**. Er
  verandert niets tot de kantoormedewerker het aanvaardt. Beantwoord is enkel dat de kantoormedewerker de planning
  start (V33). (V50)
- **A31** _(gewijzigd in 3.1 en 3.3)_ De automatische planning mag taken naar **een andere technieker of een andere
  dag** verschuiven (antwoord op V34), en mag ook taken met status **Open** aan een technieker toewijzen (antwoord op
  V49). Aanname: enkel binnen de periode en de techniekers die kantoor koos (een open taak telt mee als haar datum in
  die periode valt), en nooit naar een uitgeschakelde technieker.
- **A32** De berekende reistijd wordt niet gefactureerd en niet opgeteld bij de gewerkte uren. A16 blijft gelden. (V9, V37)
- **A33** Techniekers worden niet live gevolgd. De reistijd is een berekende verwachting, geen gemeten tijd.
- **A34** Een verplaatsing (slepen of een aanvaard voorstel) is een wijziging van de taak en wordt in het bestaande
  auditlogboek vastgelegd volgens ADR-0007: wie, wanneer, welke taak en welke velden, maar niet de oude en nieuwe
  waarden. "Wat was het vorige uur?" is dus niet terug te vinden in het logboek. (V44)
- **A35** Een adres dat niet gevonden wordt of een storing bij de externe dienst blokkeert niets: de taak wordt bewaard
  en de kalender en het slepen blijven werken, met "reistijd onbekend".
- **A36** Bij een herplanning krijgen de technieker en de eindklant **geen automatische melding**. De technieker ziet de
  nieuwe tijd in "Mijn taken"; voor een taak van vandaag belt kantoor hem, zoals nu. (V36)
- **A37** _(gewijzigd in 3.1 en 3.2)_ Het begin van de werkdag komt uit het **startuur van de technieker** (US-27);
  kantoor kiest dat niet opnieuw bij een voorstel. Zolang werkuren niet gekend zijn, kiest kantoor bij het vragen van
  een voorstel enkel het **einduur**: het uur waarop de techniekers uiterlijk terug op het depot moeten zijn (US-22
  AC-7). Er zijn geen pauzes in de berekening. (V27)
- **A38** _(nieuw in 3.1)_ Bestaande taken die al zonder geschatte duur bewaard werden, krijgen 45 minuten, zodat er
  nergens meer een taak zonder duur is. (V51)
- **A39** _(nieuw in 3.1, gewijzigd in 3.3)_ Er zijn geen vaste afspraken met klanten die de planning niet mag
  verschuiven (antwoord op V28: "Nee"). Daaruit leiden we af dat er ook geen tijdvensters (bv. "enkel voormiddag")
  nodig zijn. Vastzetten (US-26, Could) is enkel een gemak voor kantoor; zonder vastzetten mag het voorstel elke Open of
  Toegewezen taak verschuiven (V34).
- **A40** _(nieuw in 3.1)_ Er is één adres van het depot/kantoor voor het hele bedrijf, ingesteld door backoffice of
  zaakvoerder. Basis: antwoord op V26 ("depot/kantoor (dat is dezelfde locatie)"). Jurgen schreef "Je mag
  veronderstellen dat ..."; het blijft dus formeel een veronderstelling, maar zonder aparte vraag.
- **A41** _(nieuw in 3.2)_ Kantoor mag een taak ook met de hand naar een **andere technieker** slepen (US-20). De
  wijzigingsvraag spreekt van "verslepen om te herplannen", en Jurgen wil "alle features" (V25); dat het ook tussen
  techniekers mag, staat niet letterlijk in de input. Het antwoord op V34 ging over de automatische planning.
- **A42** _(nieuw in 3.2)_ Het startuur van een technieker kan voor één dag afwijken van zijn standaard startuur
  (US-27 AC-2), bv. bij een doktersafspraak. Niet gevraagd; te bevestigen samen met de werkuren (V27).
- **A43** _(nieuw in 3.4)_ Een toegewezen taak die de automatische planning niet in de gekozen periode krijgt (bv.
  door het einduur, US-22 AC-7), blijft op haar huidige plaats: dezelfde technieker, dag en uur. Ze staat in het
  voorstel als "niet ingepland". Een open taak die niet past, blijft Open. Voorstel van de review van PR #236, te
  bevestigen door Jurgen.

### Effect van versie 3 op bestaande aannames

- **A14** (geschatte duur niet verplicht): **gewijzigd in 3.1**. De duur is altijd ingevuld, standaard 45 minuten en
  aanpasbaar (antwoord op V32, A27). De andere verplichte velden blijven.
- **A16** (verplaatsing niet geregistreerd): blijft. De reistijd wordt berekend om te plannen, niet geregistreerd (A32).
- **A22** (datum en startuur): blijft, met de lezing van A25: het startuur van een taak is het geplande uur van
  aankomst bij de klant; het vertrek op het depot is het startuur van de technieker (V29, V47).

---

## 12. Open vragen voor de klant

Voor versie 2 waren er geen blokkerende vragen meer: de vragen die vroeger blokkerend waren, zijn vervangen door een
aanname (zie hoofdstuk 11). Jurgen bevestigt ze later met de klant.

Voor de uitbreiding van versie 3 (V25 tot V46) waren de vragen met **(nodig voor ontwerp)** blokkerend. Ze zijn op
21/12/2026 door Jurgen beantwoord (`docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`); zie de
lijst hieronder. Bij elke andere vraag staat tussen
haakjes de aanname die nu geldt.

### Beantwoord door Jurgen (21/12/2026)

Bron: `docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt` (letterlijk), ook op issue #235.

- **V25** Kalender, slepen en automatische planning gewenst? **Beantwoord**: alle drie; de volgorde is niet
  belangrijk. Alle drie Must; het stappenvoorstel blijft als bouwvolgorde.
- **V26** Waar vertrekt en eindigt een technieker? **Beantwoord**: op het depot/kantoor, één locatie voor iedereen.
  Geen thuisadres nodig.
- **V29** Is het startuur de aankomst bij de klant of het vertrek? **Beantwoord**: "het startuur van de technieker is
  het vertrek op het depot". Onze lezing (het uur van een taak is het aankomstuur dat kantoor plant; het vertrek wordt
  teruggerekend en ligt nooit vóór het startuur) is aanname A25, te bevestigen via V47.
- **V32** Geschatte duur verplicht, of een standaard? **Beantwoord**: aanpasbaar, standaard 45 minuten. Geen taak
  zonder duur.
- **V33** Wie mag automatisch plannen, en altijd eerst een voorstel? **Beantwoord**: de kantoormedewerker start
  "automatisch plannen". Dat het eerst een voorstel is dat kantoor aanvaardt, blijft aanname A30, te bevestigen via V50.
- **V34** Mag de planning taken naar een andere technieker of dag verschuiven? **Beantwoord**: ja.
- **V28** _(beantwoord om 16:30)_ Zijn er vaste afspraken met klanten die de planning niet mag verschuiven?
  **Beantwoord**: "Nee". Vastzetten (US-26) is niet meer nodig om afspraken te beschermen en wordt Could.
- **V49** _(beantwoord om 16:30)_ Mag de automatische planning taken toewijzen die nog aan niemand toegewezen zijn?
  **Beantwoord**: "Ja". Opgenomen in US-22 AC-8.

### Beantwoord in het tweede gesprek (23/11/2026)

| #   | Vraag (kort)                                                              | Antwoord                                                                                                                                     |
| --- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| V1  | Wat voor werk? Hoeveel gebruikers?                                        | **Deels**: nazicht en onderhoud van aircos. Het aantal gebruikers is nog open.                                                               |
| V3  | Hoe gebeurt het vandaag?                                                  | **Deels**: met papieren bonnen. Het voorbeeld van een bon ontbreekt nog (zie V3 hieronder).                                                  |
| V4  | Wat loopt er mis?                                                         | **Deels**: de papieren bonnen werken te traag.                                                                                               |
| V8  | Eén of meerdere techniekers per taak? Wat is "oppikken"?                  | **Beantwoord**: altijd één technieker, geen teams. Oppikken = aangeven dat hij gaat starten: eerst ernaartoe rijden, dan het werk uitvoeren. |
| V9  | Wat als een taak niet in één keer klaar raakt? Duur of begin- en einduur? | **Deels**: een taak raakt in één keer af; er wordt in uren gepland en geregistreerd. Verplaatsingstijd nog open.                             |
| V12 | Wat gebeurt er met de gewerkte tijd?                                      | **Deels**: de tijd wordt gebruikt voor de facturatie. Het facturatieprogramma is nog open.                                                   |

### Nog te bevestigen uit versie 1 en 2 (niet blokkerend)

**Over het bedrijf en vandaag**

- **V1** Met hoeveel mensen gaat u de toepassing gebruiken: hoeveel techniekers, en wie op kantoor? _(Aanname A12: één backoffice-medewerker, uzelf en minder dan 10 techniekers.)_
- **V2** Werken de techniekers bij particulieren, bij bedrijven, of bij beide?
- **V3** Kunt u ons een ingevulde papieren bon tonen (gerust met de klantgegevens onleesbaar gemaakt)? Wie vult wat in op de bon, en hoe komt die bij de technieker en terug op kantoor? _(Aanname A13.)_
- **V4** Wat is precies het trage aan de papieren bonnen: het doorgeven aan de technieker, het terugkrijgen op kantoor, of het overtypen voor de facturatie?

**Over de taak**

- **V5** Welke gegevens vult u verplicht in bij een taak? Wij stellen voor: klant, adres, instructies, datum en startuur. _(Aanname A14.)_
- **V6** Werkt u zelf ook in de toepassing, en neemt u over als de backoffice-medewerker afwezig is? Wie voegt nieuwe techniekers toe? _(Aanname A15: u en de backoffice-medewerker hebben dezelfde rechten.)_
- **V7** Mogen techniekers ook de taken van collega's zien, bijvoorbeeld om iets over te nemen?
- **V9** Rekent u de verplaatsing aan de klant aan? Zo ja: als vast bedrag, of op basis van de tijd? _(Aanname A16: de toepassing registreert enkel de tijd bij de klant, zonder verplaatsing.)_
- **V10** Mag de backoffice een taak afmelden namens een technieker, bijvoorbeeld als die belt? Moet een technieker een e-mail krijgen als er een nieuwe taak voor hem is?
- **V11** Welke klantgegevens heeft de technieker ter plaatse nodig? Wilt u een vaste klantenlijst bijhouden, of volstaat het om de gegevens telkens bij de taak te typen?

**Over de facturatie**

- **V12** Met welk boekhoud- of facturatieprogramma werkt u? Volstaat in het begin een Excel-lijst van de afgewerkte taken per periode, met de uren? _(Aanname A18.)_
- **V20** Factureert u per kwartier, per half uur of per uur? Is er een minimum (bv. altijd minstens 1 uur)? _(Aanname A17: invullen per kwartier, afronden doet u zelf bij het factureren.)_
- **V21** Mag de backoffice de uren van een technieker achteraf aanpassen, bijvoorbeeld bij een vergissing? Moet de technieker dat dan te zien krijgen? _(Aanname A19: enkel de backoffice en u, met een reden, en zolang er niet gefactureerd is.)_
- **V22** Wilt u in de toepassing kunnen aanduiden welke taken al gefactureerd zijn? _(Aanname A20.)_

**Over het oppikken en uitzonderingen**

- **V23** Wat gebeurt er als een technieker ter plaatse niet kan werken, bijvoorbeeld als de klant niet thuis is? Volstaat het dat hij naar kantoor belt en de backoffice de taak opnieuw inplant? _(Aanname A21.)_
- **V24** _(achterhaald sinds 3.1: het uur is beantwoord in V29 en A25, de duur in V32)_ Als u zegt "in uren gepland": bedoelt u het uur van de afspraak (bv. dinsdag om 14u), hoe lang de taak ongeveer duurt (bv. 2 uur), of beide? _(Aanname A22: datum en startuur verplicht, geschatte duur niet verplicht.)_

**Over airco's**

- **V19** Moet de technieker gegevens over het toestel noteren (merk, type, hoeveelheid koelmiddel), of moet u bij een nazicht een attest of een logboek invullen? Gebeurt dat vandaag op de papieren bon? _(Niet in de eerste versie, tenzij het nodig blijkt.)_

**Overige**

- **V13** Wil de technieker foto's kunnen toevoegen bij een afmelding? Is een handtekening van de klant nodig?
- **V14** Weten de techniekers dat hun gewerkte uren en het tijdstip van vertrekken en afmelden geregistreerd worden, en dat dit dient voor de facturatie? _(Bij versie 3 komt daar de planning bij: de reeks adressen met uren en reistijden vormt de dagroute van elke technieker, dus waar hij op elk moment van de dag zou zijn.)_
- **V15** Hoe lang wilt u afgewerkte taken en klantgegevens bijhouden? Voor facturatiegegevens geldt vaak een wettelijke bewaartermijn; wat zegt uw boekhouder?
- **V16** Is er een klantenlijst die we in het begin moeten overnemen? In welke vorm (Excel, boekhoudprogramma, ...)?
- **V17** Hebben alle techniekers een smartphone van het werk, en is er ter plaatse meestal internet (gsm-bereik), ook in technische ruimtes of kelders?
- **V18** Wanneer wilt u de eerste versie gebruiken, en is er een rustige periode om te starten?

_Vraag 8 is volledig beantwoord en staat daarom niet meer in deze lijst. De nummers van versie 1 blijven behouden, zodat eerdere verwijzingen kloppen._

### Nieuw bij versie 3: planning op een kalender

**Over de wens zelf**

- **V25** _(beantwoord 21/12/2026, zie hierboven)_ Wilt u de planning van uw techniekers op een kalender zien, taken
  kunnen verslepen, en de toepassing een volgorde laten voorstellen met zo weinig mogelijk rijden? Welk van de drie is
  voor u het belangrijkst?
- **V45** Hoe maakt u vandaag de planning: in een agenda, op papier, of in uw hoofd? Wie bepaalt in welke volgorde een
  technieker zijn klanten afrijdt: kantoor of de technieker zelf?
- **V46** Hoeveel tijd zit een technieker op een gewone dag ongeveer in de auto? En hoeveel taken doet hij gemiddeld per
  dag? _(Dat helpt inschatten wat de automatische planning u oplevert en wat ze kost.)_

**Over de werkdag van een technieker**

- **V26** _(beantwoord 21/12/2026, zie hierboven)_ Waar vertrekt een technieker 's morgens: thuis, aan het depot of op
  kantoor? En waar eindigt hij 's avonds? Is dat voor elke technieker hetzelfde?
- **V27** **(nodig voor de automatische planning)** Hebben de techniekers vaste werkuren en een vaste middagpauze? Hoe
  weet kantoor vandaag wie met verlof of ziek is? _(Aanname A37: kantoor kiest het begin- en einduur bij elk voorstel;
  geen pauzes.)_
- **V31** Kan elke technieker elke taak doen, of zijn er taken die enkel bepaalde techniekers mogen of kunnen doen
  (bijvoorbeeld door een attest of ervaring met een merk)? _(Nu: elke technieker kan elke taak.)_

**Over afspraken met klanten**

- **V28** _(beantwoord 21/12/2026 16:30: "Nee", zie hierboven)_ Spreekt u met klanten een vast uur af, of een periode
  zoals "enkel in de voormiddag" of "tussen 13 en 16 uur"? Mag de toepassing zo'n afspraak verschuiven als dat rijtijd
  spaart?
- **V29** _(beantwoord 21/12/2026, zie hierboven)_ Is het startuur van een taak het uur waarop de technieker bij de
  klant aankomt, of het uur waarop hij vertrekt?
- **V30** Wat bedoelt u met "her-prioritiseren": de volgorde van de dag veranderen, of zijn er ook dringende taken (bv.
  een airco die uitvalt tijdens een hittegolf) die voorgaan op andere? _(Nu: geen veld voor dringendheid.)_
- **V36** Als kantoor een taak naar een ander uur verplaatst: moet de technieker dan een melding krijgen? En moet de
  klant verwittigd worden, en door wie? _(Aanname A36: geen automatische meldingen; kantoor belt zelf.)_

**Over de duur en de reistijd**

- **V32** _(beantwoord 21/12/2026, zie hierboven)_ Weet kantoor bij het inplannen meestal hoe lang een taak ongeveer
  duurt? Mogen we de geschatte duur verplicht maken, of liever een vaste duur per soort werk?
- **V37** Wilt u op de kalender ook de rit van het depot naar de eerste klant en de rit terug naar het depot zien, of
  enkel de ritten tussen klanten? Moet de reistijd ooit gebruikt worden voor de facturatie of de lonen? _(Aanname A26 en
  A32: alle ritten, ook van en naar het depot; niet gefactureerd.)_
- **V38** Hoe ver vooruit plant u: de dag ervoor, een week, of maanden (bv. jaarlijks onderhoud)? _(De verwachte file is
  enkel voor de nabije toekomst nauwkeurig.)_
- **V40** Zijn de adressen van uw klanten meestal volledig (straat, nummer, postcode)? Zijn er werven of
  bedrijventerreinen zonder duidelijk adres?

**Over wie wat mag**

- **V33** _(beantwoord 21/12/2026, zie hierboven)_ Wie mag de automatische planning gebruiken? Wilt u het voorstel
  altijd eerst zien voor het doorgevoerd wordt?
- **V34** _(beantwoord 21/12/2026, zie hierboven)_ Mag de toepassing taken ook naar een andere technieker of een andere
  dag verschuiven? Mag kantoor een taak naar een andere technieker slepen?
- **V35** Een taak die een technieker al opgepikt heeft, ligt vast en kan niet versleept worden. Is dat goed? _(Aanname A29.)_
- **V39** Wil een technieker op zijn gsm zijn dagplanning zien met de rijtijden en wanneer hij moet vertrekken, of
  volstaat de lijst "Mijn taken" zoals nu? _(Aanname A24: de lijst volstaat.)_
- **V44** Wilt u in de taak zelf kunnen zien wie ze verplaatst heeft, wanneer, en van welk uur naar welk uur? _(Nu wordt
  wie en wanneer vastgelegd, maar niet het vorige uur, en het is niet op een scherm te zien; A34.)_

**Over kosten en persoonsgegevens**

- **V41** **(nodig voor stap 2 en 3)** Om rijtijden en file te berekenen gebruiken we een externe dienst. Die kost geld
  per berekening of per maand. Hoeveel mag dat u ongeveer per maand kosten? _(Jurgen zoekt eerst uit wat het kost, zie
  hoofdstuk 14.)_
- **V42** **(nodig voor stap 2 en 3)** Voor die berekening sturen we de adressen van uw klanten (zonder naam of
  telefoonnummer) en het adres van uw depot naar die externe dienst. Gaat u daarmee akkoord, en mag die dienst in de
  afspraken over persoonsgegevens met u opgenomen worden? _(Hoofdstuk 13.)_
- **V43** Mag de uitleg bij het voorstel (US-25) door een AI-dienst gemaakt worden, die dan gemeenten, uren en
  taaknummers krijgt (geen namen)? Of hebt u liever geen uitleg? _(Could, enkel als u dat wilt.)_

### Nieuw bij versie 3.1: bevestigen hoe we de antwoorden lezen

Geen van deze vragen blokkeert het ontwerp; de aanname tussen haakjes geldt tot er een antwoord is.

- **V47** **(te bevestigen door Jurgen)** U zei dat het startuur van de technieker het vertrek op het depot is. Klopt
  het dat het uur bij een taak het uur is waarop hij bij de klant aankomt, dat kantoor dat uur plant, en dat de
  toepassing terugrekent wanneer hij moet vertrekken (nooit vóór zijn startuur op het depot)? _(Aanname A25, sinds 3.2
  één model.)_
- **V48** Moet kantoor bij een nieuwe taak nog zelf een uur invullen, of volstaat een datum en berekent de planning het
  uur van aankomst? _(Nu: kantoor vult het uur in, zoals vandaag; de planning kan het daarna verschuiven.)_
- **V49** _(beantwoord 21/12/2026 16:30: "Ja", zie hierboven)_ Mag de automatische planning ook taken die nog aan
  niemand zijn toegewezen zelf aan een technieker geven?
- **V50** **(te bevestigen door Jurgen)** Klopt het dat de automatische planning eerst een voorstel toont, en dat er
  pas iets verandert als de kantoormedewerker het aanvaardt? _(Aanname A30.)_
- **V51** Taken die al bewaard zijn zonder geschatte duur: mogen die 45 minuten krijgen? _(Aanname A38.)_

---

## 13. Kwaliteits- en beveiligingseisen (nieuw in versie 3)

Deze eisen gelden voor de uitbreiding van versie 3, naast wat al geldt in `docs/tech-stack.md` en de ADR's. Ze zeggen
**wat** moet, niet **hoe**.

**Persoonsgegevens en de externe dienst (GDPR)**

- **KB-01** Adressen van klanten naar een route- of verkeersdienst sturen is een **doorgifte aan een nieuwe
  subverwerker**. Vóór dat in gebruik gaat bij een klant: een verwerkersovereenkomst met de dienst, **verwerking en
  opslag in de EU** (eis uit `docs/tech-stack.md` en ADR-0002), en de dienst opgenomen in de privacydocumentatie van de
  klant (issue #88) en in de afspraken met de klant (V42). Een dienst buiten de EU kan enkel na een beslissing van
  Jurgen, vastgelegd in een ADR. Dezelfde eis geldt voor een AI-dienst (US-25). _Gewijzigd in 3.2 (review):_ "of een
  geldig doorgiftemechanisme" geschrapt.
- **KB-02** **Dataminimalisatie**: naar de dienst gaat enkel wat nodig is om een plaats te vinden en een rijtijd te
  berekenen (adres of plaats op de kaart, vertrekuur). Nooit klantnaam, telefoon, e-mail, instructies, notities,
  taaknummer, **en geen id of naam van de technieker** (te toetsen: geen enkel verzoek aan de dienst bevat een van deze
  gegevens). _Aangevuld in 3.2, toetsbaar gemaakt in 3.4:_ ook zonder naam vormt een reeks adressen met vertrekuren van
  één dag de dagroute van één persoon, de technieker. De techniekers worden daarover geïnformeerd (V14). Hoe die
  dagroute zo weinig mogelijk herleidbaar wordt, is een aandachtspunt voor het ontwerp (hoofdstuk 14).
- **KB-03** _(vervallen in 3.1)_ Ging over een thuisadres van een technieker als vertrekpunt. Iedereen vertrekt en
  eindigt op het depot (antwoord op V26, 21/12/2026), dus er worden geen thuisadressen van techniekers bewaard of
  doorgegeven. _Genuanceerd in 3.2:_ het depot is meestal een bedrijfsadres, maar in een klein bedrijf kan het ook het
  thuisadres van de zaakvoerder zijn. Dan is het een persoonsgegeven en gelden KB-01 en KB-02 ook ervoor.
- **KB-04** Berekende plaatsen op de kaart en reistijden worden niet langer bewaard dan nodig, en in de EU
  (`docs/tech-stack.md`). De bewaartermijn volgt die van de taken (V15) of korter, en de voorwaarden van de dienst.
- **KB-05** Geen live locatie van techniekers (A33).

**Rechten en auditlog**

- **KB-06** Kalender, slepen, automatische planning en vastzetten zijn **enkel voor backoffice en zaakvoerder**. Dat
  wordt op de server gecontroleerd bij elke actie, niet alleen door knoppen te verbergen (ADR-0002, regel 3). Een
  technieker kan via geen enkele weg een taak verplaatsen of een voorstel vragen.
- **KB-07** Elke verplaatsing (slepen, formulier, aanvaard voorstel) en elk aanvaarden of verwerpen van een voorstel
  komt in het **auditlogboek**, volgens ADR-0007: wie, wanneer, welke taak, welke velden, zonder adressen, namen of vrije
  tekst (US-21).
- **KB-08** Slepen volgt **dezelfde regels** als het formulier: statussen, enkel actieve techniekers, en de controle
  "intussen gewijzigd" (US-19, ontwerp B2). Er komt geen tweede, soepelere weg om een taak te wijzigen.
- **KB-09** De sleutel of toegang van de externe dienst blijft **op de server**; de browser praat nooit rechtstreeks met
  de dienst en ziet de sleutel nooit (`docs/tech-stack.md`, "Geen secrets in code").

**Betrouwbaarheid, kost en gebruik**

- **KB-10** Een storing of traagheid van de externe dienst **blokkeert het plannen niet** (A35). Slepen en bewaren werken
  altijd; de reistijd verschijnt later of als "onbekend".
- **KB-11** Berekeningen kosten geld. Het aantal vragen aan de dienst blijft beperkt en voorspelbaar (geen nieuwe
  berekening bij elke muisbeweging), en een gebruiker of een fout kan geen onbeperkt aantal voorstellen of berekeningen
  uitlokken.
- **KB-12** **Toegankelijkheid**: alles wat met slepen kan, kan ook zonder slepen (toetsenbord, formulier), zie
  US-19 AC-6. Kleur is nooit de enige aanwijzing (reistijd, overlap, status, vast).
- **KB-13** **Gsm**: de kalender is voor de laptop (A24); op een gsm moet de backoffice minstens de planning van één
  technieker per dag kunnen lezen, en via het formulier kunnen herplannen.
- **KB-14** Alle tijden in Belgische tijd (Europe/Brussels), ook rond de overgang naar zomer- en wintertijd.
- **KB-15** Dit is een **grote wijziging**: na de bouw volgt een beveiligingsaudit door de security-auditor (CLAUDE.md).

---

## 14. Aandachtspunten voor ontwerp (nieuw in versie 3)

Dit zijn **geen beslissingen en geen technologiekeuzes**. Het zijn punten die de designer moet uitzoeken en als keuze aan
Jurgen voorleggen (een nieuwe dependency, een nieuwe leverancier of een structurele keuze vraagt zijn goedkeuring en
eventueel een ADR, volgens CLAUDE.md).

**Route- en verkeersdienst**

- Er zijn twee functies nodig: een adres omzetten naar een plaats op de kaart, en een rijtijd tussen plaatsen
  berekenen **voor een toekomstig vertrekuur** (verwachte file, niet de file van nu). Niet elke dienst biedt dat tweede.
- Te vergelijken: kost (per berekening, per maand, per klant, want elke klant heeft een eigen omgeving), verwerking en
  opslag in de EU, verwerkersovereenkomst, nauwkeurigheid van de voorspelde file in België, hoe ver vooruit de
  voorspelling gaat (V38), limieten op het aantal vragen, en of de voorwaarden toelaten de resultaten te bewaren.
- Het aantal rijtijden groeit snel met het aantal taken: om de beste volgorde te zoeken zijn rijtijden nodig tussen alle
  paren van taken van een dag, en met file ook per tijdstip. Bij A12 (minder dan 10 techniekers) en enkele taken per
  dag (V46) blijft dat klein, maar het bepaalt de kost. Bewaren van eerder berekende rijtijden kan helpen, als de
  voorwaarden het toelaten.
- Eventuele kaarten of scripts van een dienst in de browser raken de CSP (ADR-0009); een kaart is niet gevraagd.
- **Herleidbaarheid van de dagroute** (KB-02, nieuw in 3.4): ook zonder id of naam kan een reeks vragen met adressen en
  vertrekuren de dagroute van één technieker tonen. Uit te zoeken hoe de vragen aan de dienst zo gesteld worden dat de
  dienst die dagroute zo weinig mogelijk kan samenstellen (bv. adressen en paren van verschillende techniekers en dagen
  door elkaar, of eerder berekende rijtijden hergebruiken), en wat dat kost aan nauwkeurigheid en prijs.

**De automatische planning**

- Wat gevraagd wordt is een bekend probleem: routeplanning voor meerdere voertuigen, met één depot als vertrek- en
  eindpunt en met rijtijden die van het uur afhangen. Tijdvensters zijn niet nodig (V28, A39). Sinds 3.1 (V34) verdeelt
  de planning taken ook over techniekers en over meerdere dagen, en sinds 3.3 (V49) wijst ze ook open taken toe; dat
  maakt het probleem groter dan "de beste volgorde van één dag". Daar bestaan klassieke rekenmethodes voor, die voor
  deze kleine aantallen snel, herhaalbaar en testbaar zijn.
- Het voorstel mag taken naar een andere dag of technieker schuiven en open taken toewijzen. Uit te zoeken: hoe het
  voorstel verschoven en nieuw toegewezen taken duidelijk toont (US-23 AC-1), wat er gebeurt met open taken die niet
  meer in de periode passen (die blijven Open en staan in het voorstel als "niet ingepland"), en hoe vastzetten (US-26,
  Could) eruitziet als het gebouwd wordt.
- Toewijzen door een aanvaard voorstel is een gewone toewijzing: dezelfde regels (enkel actieve techniekers),
  dezelfde controle "intussen gewijzigd" en hetzelfde auditlogboek als bij het formulier (KB-07, KB-08).
- Jurgen vraagt "mbv een AI agent?". Een taalmodel is geen betrouwbare manier om de kortste volgorde te berekenen:
  het resultaat is niet altijd hetzelfde en moeilijk te controleren. Een taalmodel kan wel nuttig zijn om het voorstel
  in gewone taal uit te leggen (US-25), op basis van wat de berekening gaf. De designer zet beide opties met voor- en
  nadelen naast elkaar; Jurgen beslist.
- Rijtijd hangt af van het vertrekuur, en het vertrekuur hangt af van de volgorde. De berekening moet daarmee omgaan.
- Wat "optimaal" is, moet vastgelegd worden: de kleinste totale reistijd per technieker (wijzigingsvraag), binnen de
  werkuren, met vaste taken op hun plaats. Wat als niet alles in de gekozen periode past?
- Het voorstel moet uitlegbaar en controleerbaar zijn (reistijd voor en na, US-23) en testbaar met vaste voorbeelden.

**De kalender**

- Een kalender met slepen is waarschijnlijk een **nieuwe dependency** (of veel eigen code). Dat vraagt goedkeuring van
  Jurgen. Te vergelijken: toegankelijkheid (toetsenbord, schermlezer), werking op aanraakschermen, licentie en kost,
  onderhoud, grootte, en of het met de huidige stack en huisstijl werkt.
- Weergave: techniekers als rijen of kolommen, dag en week, de reistijd als apart deel van het blok, waarschuwing voor
  overlap, de lijst met niet-ingeplande taken.
- Wat gebeurt er als twee mensen tegelijk dezelfde taak verslepen, of de technieker oppikt terwijl kantoor sleept? De
  bestaande controle "intussen gewijzigd" moet ook hier werken.
- Het auditlogboek van ADR-0007 heeft een vaste lijst gebeurtenissen; voor een aanvaard of verworpen voorstel komen er
  gebeurtenissen bij, binnen de regels van die ADR. Wil de klant het vorige uur zien (V44), dan is dat een nieuwe
  beslissing (ADR-0007 bewaart geen oude waarden; de statusgeschiedenis uit P5 is in het ontwerp weggelaten).

**Performantie**

- De kalender moet snel openen, ook als de reistijden nog berekend worden: eerst de blokken, de reistijd daarna.
- Een voorstel mag even duren, maar hoe lang is aanvaardbaar? Lange berekeningen kunnen botsen met de tijdslimiet van
  de hosting (ADR-0004); dat moet het ontwerp nagaan.
- Na slepen enkel de betrokken dag(en) en techniekers opnieuw berekenen, niet de hele week.
