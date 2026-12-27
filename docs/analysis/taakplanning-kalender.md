# Epic: Kalenderplanning, slepen en automatische planning (wijziging 1)

|                  |                                                                                                                                                                                                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp**    | taakplanning, wijziging 1: kalenderplanning (epic)                                                                                                                                                                     |
| **Status**       | Wacht op goedkeuring door Jurgen via de merge van PR #236. Wat nog niet gebouwd is, staat op Gepland (issue #249).                                                                                                     |
| **Bronnen**      | `docs/input/taakplanning/2026-12-21-wijziging-kalenderplanning.txt` (wijzigingsvraag van Jurgen, 21/12/2026); `docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt` (antwoorden van Jurgen, 21/12/2026) |
| **Issues**       | Klantvragen: #235. Bouwen: #249                                                                                                                                                                                        |
| **Basisanalyse** | [`taakplanning.md`](taakplanning.md): de bestaande toepassing en de gewijzigde bestaande stories (US-01, US-04, US-06)                                                                                                 |
| **Versie**       | kalender 3.5 (inhoud 3.4), epic-bestand sinds 21/12/2026                                                                                                                                                               |

## Leeswijzer

**Wat de klant krijgt, in gewone taal.** De kantoormedewerker krijgt een kalender waarop de taken van elke technieker
als blokken staan. Elk blok is zo lang als de geschatte duur van de taak (standaard 45 minuten), met vlak ervoor de
rijtijd naar de klant. Elke technieker vertrekt 's morgens op het depot en komt er 's avonds terug; kantoor stelt per
technieker in vanaf hoe laat hij kan vertrekken. Een taak verplaats je door het blok te slepen naar een ander uur,
een andere dag of een andere technieker, met dezelfde regels als in het formulier, en de toepassing legt vast wie
wat verplaatste. Opgepikte, afgewerkte en gefactureerde taken liggen vast. Daarnaast is er een knop "Automatisch
plannen": de kantoormedewerker kiest een periode en techniekers, en de toepassing stelt voor hoe de taken verdeeld
en in welke volgorde gereden wordt, met zo weinig mogelijk reistijd en met de verwachte file. Er verandert niets tot
kantoor dat voorstel aanvaardt. De rijtijden komen van een externe route- en verkeersdienst; een storing daar blokkeert
het plannen niet. De techniekers blijven op hun gsm "Mijn taken" gebruiken, met de nieuwe tijden. Alles wordt in drie
stappen gebouwd: eerst kalender en slepen, dan de reistijd, dan de automatische planning.

**Alle stories van deze epic** (klik op een id om naar de story te gaan):

| Id                                                                                                            | Titel                                            | Prioriteit | Deel                          | Status        |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------- | ----------------------------- | ------------- |
| [US-15](#us-15-planning-per-technieker-op-een-kalender-bekijken-must-nieuw-in-versie-3-gewijzigd-in-31-en-32) | Planning per technieker op een kalender bekijken | Must       | Deel 1: kalender              | Deels gebouwd |
| [US-16](#us-16-reistijd-naar-elke-taak-berekenen-en-tonen-must-nieuw-in-versie-3-gewijzigd-in-31-en-32)       | Reistijd naar elke taak berekenen en tonen       | Must       | Deel 1: kalender              | Gepland       |
| [US-17](#us-17-niet-ingeplande-taken-naast-de-kalender-should-nieuw-in-versie-3)                              | Niet-ingeplande taken naast de kalender          | Should     | Deel 1: kalender              | Gebouwd       |
| [US-18](#us-18-overlap-en-een-te-volle-dag-zien-should-nieuw-in-versie-3-gewijzigd-in-31-en-32)               | Overlap en een te volle dag zien                 | Should     | Deel 1: kalender              | Gepland       |
| [US-27](#us-27-startuur-van-een-technieker-op-het-depot-must-nieuw-in-versie-31-gewijzigd-in-32)              | Startuur van een technieker op het depot         | Must       | Deel 1: kalender              | Gepland       |
| [US-19](#us-19-taak-verslepen-naar-een-ander-moment-must-nieuw-in-versie-3)                                   | Taak verslepen naar een ander moment             | Must       | Deel 2: slepen                | Deels gebouwd |
| [US-20](#us-20-taak-naar-een-andere-technieker-slepen-must-nieuw-in-versie-3-gewijzigd-in-31)                 | Taak naar een andere technieker slepen           | Must       | Deel 2: slepen                | Deels gebouwd |
| [US-21](#us-21-herplanning-wordt-vastgelegd-should-nieuw-in-versie-3-gewijzigd-in-32-en-34)                   | Herplanning wordt vastgelegd                     | Should     | Deel 2: slepen                | Deels gebouwd |
| [US-22](#us-22-automatisch-planningsvoorstel-must-nieuw-in-versie-3-gewijzigd-in-31-32-33-en-34)              | Automatisch planningsvoorstel                    | Must       | Deel 3: automatische planning | Gepland       |
| [US-23](#us-23-voorstel-bekijken-en-aanvaarden-of-verwerpen-must-nieuw-in-versie-3-gewijzigd-in-31-32-en-34)  | Voorstel bekijken en aanvaarden of verwerpen     | Must       | Deel 3: automatische planning | Gepland       |
| [US-24](#us-24-verwachte-file-op-het-moment-van-de-rit-must-nieuw-in-versie-3)                                | Verwachte file op het moment van de rit          | Must       | Deel 3: automatische planning | Gepland       |
| [US-25](#us-25-uitleg-bij-het-voorstel-in-gewone-taal-could-nieuw-in-versie-3)                                | Uitleg bij het voorstel in gewone taal           | Could      | Deel 3: automatische planning | Gepland       |
| [US-26](#us-26-taak-vastzetten-could-nieuw-in-versie-3-gewijzigd-in-33)                                       | Taak vastzetten                                  | Could      | Deel 3: automatische planning | Gepland       |

**Waar staat wat.** Een verwijzing naar een hoofdstuk zonder bestandsnaam (bv. "hoofdstuk 12" of "hoofdstuk 14")
gaat naar het onderdeel in dit bestand dat in de tabel hieronder bij dat nummer staat; hoofdstuk 13 en 14 hebben hier
hetzelfde nummer. Alleen een verwijzing met bestandsnaam (bv. "hoofdstuk 7 van [`taakplanning.md`](taakplanning.md)")
gaat naar de basisanalyse. De onderdelen van dit bestand:

| Onderdeel in dit bestand                                            | Stond in `taakplanning.md` bij |
| ------------------------------------------------------------------- | ------------------------------ |
| Wijzigingslog en details per versie                                 | Wijzigingslog                  |
| Samenvatting en lees dit eerst                                      | Lees dit eerst, hoofdstuk 1    |
| Context en begrippen, knelpunten                                    | Hoofdstuk 2 en 4               |
| Gewenst proces                                                      | Hoofdstuk 5                    |
| Rollen en rechten                                                   | Hoofdstuk 6                    |
| User stories (US-15 tot US-27) en wijzigingen aan bestaande stories | Hoofdstuk 7                    |
| Gegevens, koppelingen, niet in scope                                | Hoofdstuk 8, 9 en 10           |
| Aannames, open vragen                                               | Hoofdstuk 11 en 12             |
| Kwaliteits- en beveiligingseisen, aandachtspunten voor ontwerp      | Hoofdstuk 13 en 14             |

---

## Wijzigingslog (kalender 3.0–3.6)

| Versie       | Datum      | Issue               | Samenvatting                                                                                                                                                                                                                                            |
| ------------ | ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| kalender 3.0 | 21/12/2026 | #235 (bouwen: #249) | Eerste versie van de kalenderplanning: kalender, slepen en automatische planning (US-15 tot US-26).                                                                                                                                                     |
| kalender 3.1 | 21/12/2026 | #235                | Antwoorden op V25, V26, V29, V32, V33 en V34: depot en startuur (nieuwe US-27), standaardduur 45 minuten, alle drie de delen Must.                                                                                                                      |
| kalender 3.2 | 21/12/2026 | #235                | Eerste review van PR #236: één model voor uur en reistijd (A25), US-21 wordt Should, KB-01 en KB-02 aangescherpt.                                                                                                                                       |
| kalender 3.3 | 21/12/2026 | #235                | Antwoorden op V28 en V49: US-26 wordt Could, de automatische planning mag open taken toewijzen (US-22 AC-8).                                                                                                                                            |
| kalender 3.4 | 21/12/2026 | #235                | Herreview van PR #236: kleine punten bij US-21, US-22 en US-23, nieuwe aanname A43.                                                                                                                                                                     |
| kalender 3.5 | 21/12/2026 | #235                | Dit epic-bestand gemaakt: alles wat enkel de kalenderplanning betreft is ongewijzigd verplaatst uit `taakplanning.md`.                                                                                                                                  |
| kalender 3.6 | 23/12/2026 | #274                | BT-K04 gebouwd: US-15 AC-1, AC-4, AC-5, AC-6 en US-06 AC-5. De markering Gepland van US-15 staat nu per criterium; de tekst van de criteria is niet gewijzigd. US-27 blijft volledig Gepland: AC-1 is pas met reistijd te testen.                       |
| kalender 3.6 | 25/12/2026 | #275                | BT-K05 gebouwd: US-17 AC-1. De markering Gepland van US-17 staat nu enkel nog bij AC-2; de tekst van de criteria is niet gewijzigd.                                                                                                                     |
| kalender 3.6 | 25/12/2026 | #331                | Bij A42 (en AO-K5 van het ontwerp): een afwijkend startuur voor één dag mag tot 18:00, beslist door Jurgen; het standaard startuur blijft 05:00 tot 12:00.                                                                                              |
| kalender 3.6 | 25/12/2026 | #276                | BT-K06 gebouwd (slepen): US-17 AC-2, US-19 AC-2 tot AC-7, US-20 AC-1 en AC-2, US-21 AC-1 en AC-3, en US-04 AC-4. Nog Gepland: US-19 AC-1 en US-20 AC-3 (reistijd, BT-K09) en US-21 AC-2 (voorstel, BT-K14). De tekst van de criteria is niet gewijzigd. |

### Details bij kalender 3.0 tot en met 3.4

- **Kalender 3.4, 21/12/2026**. Bron: herreview van PR #236 (goedgekeurd, kleine punten). Samenvatting:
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
- **Kalender 3.3, 21/12/2026**. Bron: antwoorden van Jurgen op V28 en V49, 21/12/2026 16:30
  (`docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`, ook op issue #235). Samenvatting:
  - **V28 "Nee"**: er zijn geen vaste afspraken met klanten die de planning niet mag verschuiven. US-26 (vastzetten)
    gaat van Should naar **Could** en is enkel nog een gemak voor kantoor; de opmerking "te heroverwegen als Must" is
    weg. A39 herschreven; tijdvensters zijn niet nodig (afgeleid). Aangepast: gegevens, "Niet in scope", stap 3,
    hoofdstuk 14.
  - **V49 "Ja"**: de automatische planning mag ook taken toewijzen die nog aan niemand toegewezen zijn. Nieuw: US-22
    AC-8. Aangepast: A31, to-be deel 3, rechten, "Niet in scope" (punt weggehaald), hoofdstuk 14.
  - V28 en V49 staan als beantwoord in "Open vragen voor de klant" (dit bestand).
- **Kalender 3.2, 21/12/2026**. Bron: review van PR #236 (één blokkerend punt). Samenvatting:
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

- **Kalender 3.1, 21/12/2026**. Bron: antwoorden van Jurgen op de zes blokkerende vragen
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
- **Kalender 3.0, 21/12/2026**. Bron: wijzigingsvraag van Jurgen, 21/12/2026 (letterlijk in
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

Stand van het statusveld van de analyse bij kalender 3.4, voor de verplaatsing:

|            |                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status** | Kalender 3.4: uitbreiding "planning op een kalender", met de antwoorden van Jurgen (ook op V28 en V49) en de opmerkingen van beide reviews van PR #236 verwerkt. **Ter goedkeuring door Jurgen.** Te bevestigen, maar niet blokkerend voor het ontwerp: A25 (via V47 en V48), A30 (via V50), A38 (via V51), A41, A42 en A43. A31 en A39 steunen nu op de antwoorden op V34, V49 en V28. A40 heeft geen aparte vraag: het volgt rechtstreeks uit het antwoord op V26. |

---

## Samenvatting

> **Lees dit eerst.**
>
> - **De wijziging van versie 3 komt van Jurgen, niet rechtstreeks van de klant.** Jurgen bevestigde op 21/12/2026
>   dat alle drie de functies gewenst zijn (V25).
> - De zes blokkerende vragen van versie 3 (V25, V26, V29, V32, V33, V34) zijn beantwoord door Jurgen op 21/12/2026
>   (`docs/input/taakplanning/2026-12-21-antwoorden-kalenderplanning.txt`). Er zijn **geen blokkerende vragen meer** voor het ontwerp. De vragen V47 tot V51 vragen enkel een
>   bevestiging van hoe we de antwoorden lezen, of gaan over details.

**Uitbreiding van versie 3** (wijzigingsvraag van Jurgen, 21/12/2026; antwoorden 21/12/2026): de backoffice plant de taken op een kalender per technieker, waarin elke taak zo lang is als de geschatte duur (standaard 45 minuten) plus de rijtijd ernaartoe. Elke technieker vertrekt en eindigt op het depot. Taken worden verplaatst door ze te verslepen, ook naar een andere technieker. Een automatische functie stelt een planning voor met zo weinig mogelijk reistijd, rekening houdend met de verwachte file, en mag taken daarvoor ook naar een andere technieker of dag verschuiven. Alle drie de delen zijn nodig; we stellen voor ze in die volgorde te bouwen: eerst de kalender met slepen, dan de reistijd, dan de automatische planning (zie hoofdstuk 5).

## Context en begrippen

Bij versie 3: de **kantoormedewerker** (backoffice) start "automatisch plannen" (antwoord op V33, 21/12/2026). Dat
de zaakvoerder dezelfde rechten heeft, volgt uit A15. Dat ook de kalender en het slepen voor hen zijn, blijft een
aanname (A24).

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

## Knelpunten

Bij versie 3: de wijzigingsvraag noemt geen knelpunt, wel een doel ("zo weinig mogelijk reistijd"). Wat daaruit
mogelijk volgt, nog te bevestigen bij de klant (V25, V45):

- In een lijst is moeilijk te zien of de dag van een technieker vol zit, of taken overlappen, en hoeveel tijd er in
  de auto gaat.
- Een taak verplaatsen vraagt nu het formulier openen en datum, uur of technieker opnieuw invullen.
- Een goede volgorde van de ritten kiezen, met de file erbij, kost tijd en ervaring. Rijtijd is tijd die de technieker
  niet bij de klant werkt, en wordt volgens A16 niet gefactureerd.

## Gewenst proces (to-be)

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

## Rollen en rechten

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

## User stories

De stories staan in drie delen. Het formaat, de prioriteiten en de id's volgen hoofdstuk 7 van
[`taakplanning.md`](taakplanning.md); wat nog niet gebouwd is, staat op **Gepland (issue #249)**, per story of per criterium.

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

### Deel 1 (versie 3): kalender per technieker

### US-15 Planning per technieker op een kalender bekijken (Must) _nieuw in versie 3, gewijzigd in 3.1 en 3.2_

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
- **US-15 AC-2 (Gepland #249):** _(gewijzigd in 3.2)_ **Gegeven** de rit naar die taak duurt 25 minuten bij een vertrek om 09:35 (US-16)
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
- **US-15 AC-7 (Gepland #249):** _(nieuw in 3.1, gewijzigd in 3.2)_ **Gegeven** het startuur van Kevin op dinsdag is 07:30 en zijn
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

**Als** backoffice-medewerker **wil ik** een taak op de kalender naar een ander uur of een andere dag slepen **zodat** ik snel kan herplannen of de volgorde van de dag kan veranderen.
Bron: wijzigingsvraag van Jurgen, 21/12/2026 ("taken over de kalender kunnen verslepen om te herplannen/her-prioritiseren"). Regels: A28, A29.

- **US-19 AC-1 (Gepland #249):** **Gegeven** een taak met status "Toegewezen" op dinsdag om 10:00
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
- **US-20 AC-3 (Gepland #249):** **Gegeven** een taak die naar een andere technieker gaat
  **Wanneer** de verplaatsing bewaard is
  **Dan** worden de reistijden van de dag bij beide techniekers opnieuw berekend.

### US-21 Herplanning wordt vastgelegd (Should) _nieuw in versie 3, gewijzigd in 3.2 en 3.4_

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
- **US-21 AC-2 (Gepland #249):** _(gewijzigd in 3.4)_ **Gegeven** ik aanvaard een automatisch voorstel (US-23)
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

## Wijzigingen aan bestaande stories

De kalenderplanning verandert ook een paar stories die al bestonden. Die criteria **staan in `taakplanning.md`**, bij hun
story, ook de nieuwe (met `(Gepland #249)`). Zo staat elk id op één plaats; de volledige tekst staat daar. De tester en
de reviewer controleren deze criteria extra, omdat het script een tekstwijziging niet ziet.

| Id         | Wat verandert                                                                                                                                               | Waarom                                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| US-01 AC-3 | Gewijzigd in 3.1: de geschatte duur staat standaard op 45 minuten en is aanpasbaar. Geen Gepland-markering: bestaand criterium, de test moet meeveranderen. | Antwoord van Jurgen op V32.                                                                                                |
| US-01 AC-4 | Nieuw (Gepland #249): een taak met een adres dat niet op de kaart gevonden wordt, wordt toch bewaard, met een melding.                                      | Reistijd (US-16) en automatische planning (US-22) hebben een gevonden adres nodig, maar bewaren mag nooit blokkeren (A35). |
| US-01 AC-5 | Vervallen op 21/12/2026 (3.1): ging over een taak zonder geschatte duur.                                                                                    | Die bestaat niet meer (antwoord op V32). Het nummer wordt nooit hergebruikt.                                               |
| US-01 AC-6 | Nieuw in 3.1 (gebouwd in BT-K01, #271): het formulier opent met 0u45, per kwartier aanpasbaar, en de duur kan niet leeg blijven.                            | Antwoord op V32 en aanname A27.                                                                                            |
| US-04 AC-4 | Nieuw: een opgepikte taak kan niet versleept worden; terugzetten blijft de enige weg.                                                                       | Met slepen (US-19, US-20) komt er een tweede manier om te wijzigen; de regels zijn voor beide gelijk (A29).                |
| US-06 AC-5 | Nieuw (Gepland #249): vanuit het takenoverzicht wisselen naar de kalender (US-15) en terug naar de lijst.                                                   | De lijst blijft bestaan voor filteren, facturatie en export (A24).                                                         |

Verder zijn de aannames A14 en A22 (geschatte duur niet verplicht) achterhaald sinds 3.1; zie "Effect van versie 3 op
bestaande aannames" bij de aannames. Er is geen enkele bestaande story vervallen.

## Gegevens

Functionele beschrijving, geen databaseontwerp. Wat al bestond, staat in hoofdstuk 8 van
[`taakplanning.md`](taakplanning.md).

### Nieuw bij de taak

Nieuw bij de taak in versie 3:

- **Plaats op de kaart** van de locatie (berekend uit het adres, niet door de gebruiker ingevuld), met de vermelding
  of het adres gevonden werd. Nodig voor de reistijd (US-16). Bron: wijzigingsvraag, 21/12/2026.
- **Vastgezet ja/nee** (US-26, Could).
- **Tijdvenster of vaste afspraak** (bv. "enkel voormiddag"): niet nodig, geen veld (afgeleid uit V28, A39).
- **Dringendheid of prioriteit**: enkel als "her-prioritiseren" dat betekent (V30). Nog geen veld.
- Datum, startuur en geschatte duur blijven de bestaande velden; slepen en het voorstel wijzigen die velden.
- Sinds versie 3.1: het **startuur** van een taak betekent het geplande uur van **aankomst bij de klant** (A25, V47), en
  de **geschatte duur** is altijd ingevuld, standaard 45 minuten (antwoord op V32). Bestaande taken zonder duur: A38.

### Nieuw bij de technieker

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

### Nieuwe relaties

- Versie 3: een **planningsvoorstel** gaat over een of meer dagen en een of meer **techniekers**, en bevat een of meer
  **taken**. Een **reistijd** hoort bij twee opeenvolgende plaatsen in de dag van een technieker (het depot of een
  taak). Er is precies één **depot**.

### Persoonsgegevens en GDPR

- **Nieuw in versie 3**: de reistijd vraagt dat adressen van klanten (en het adres van het depot)
  naar een externe route-/verkeersdienst gaan. Dat is een **nieuwe doorgifte van persoonsgegevens aan een nieuwe
  subverwerker**. De eisen staan in hoofdstuk 13; de klant moet ermee akkoord gaan (V42).
- Een planning met reistijden toont waar een technieker op elk moment van de dag zou zijn. Ook dat moet in de
  informatie aan de techniekers staan (V14). De toepassing volgt techniekers **niet** live (A33). Thuisadressen van
  techniekers zijn niet nodig en worden niet bewaard (antwoord op V26).

## Koppelingen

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

## Niet in scope

_Uit deze lijst gehaald in versie 3:_ "Kalenderweergave met slepen, routeplanning". Dat zit nu in "User stories" (dit bestand; US-15 tot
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

## Aannames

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
  _Grens (beslist door Jurgen, 25/12/2026, #331):_ een afwijkend startuur voor één dag ligt tussen 05:00 en **18:00**.
  Het standaard startuur blijft tussen 05:00 en 12:00 (aanname AO-K5 van het ontwerp).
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

## Open vragen voor de klant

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
