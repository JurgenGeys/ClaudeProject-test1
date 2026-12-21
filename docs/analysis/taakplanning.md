# Functionele analyse: Taakplanning

|               |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp** | taakplanning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Status**    | Versie 3.6: wijziging "facturatie", met de beslissingen van Jurgen over V60 (optie B), V61 (exportbestand) en V64 (21 % btw), en verwerkt na de review van PR #242 en de herreviews van v3.3 en v3.4. Versie 2 blijft geldig. Het deel facturatie heeft **geen blokkerende vragen meer** en is klaar voor ontwerp, met aannames die nog bevestigd moeten worden. Versie 3.7: het deel facturatie staat sinds versie 3.7 in een eigen epic-bestand, [taakplanning-facturatie.md](taakplanning-facturatie.md)                                                                                                                                                          |
| **Bronnen**   | Eerste gesprek, 23/11/2026 (`docs/input/taakplanning/2026-11-23-eerste-gesprek.txt`); tweede gesprek, 23/11/2026 (antwoorden van de klant, doorgegeven door Jurgen); wijziging 3, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-facturatie.txt`, letterlijk van Jurgen); antwoorden van Jurgen op V60 (21/12/2026 16:16) en op V61 en V64 (21/12/2026 16:29) (`docs/input/taakplanning/2026-12-21-antwoorden-facturatie.txt`, letterlijk; ook als comments op issue #241); vooronderzoek facturatie, punten B4 en B6 (`docs/research/2026-12-21-facturatie-onderzoek.md`); review van PR #242 en de herreview van v3.3 (doorgegeven door de coördinator) |
| **Datum**     | 21/12/2026 (versie 2: 23/11/2026)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Epics**

- [Dagelijkse factuurvoorstellen met prijsberekening (wijziging 3)](taakplanning-facturatie.md): epic-issue [#251](https://github.com/JurgenGeys/ClaudeProject-test1/issues/251)

## Wijzigingslog

Dit document is een levende specificatie: elke wijziging komt hieronder, en gewijzigde of vervallen
onderdelen blijven zichtbaar met een markering (_gewijzigd in versie 3_, _vervallen in versie 3_).

| Versie | Datum      | Bron                                                                                                | Wat is er veranderd                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------ | ---------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1      | 23/11/2026 | Eerste gesprek                                                                                      | Eerste analyse: US-01 tot US-10, A1 tot A11, V1 tot V19.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2      | 23/11/2026 | Tweede gesprek                                                                                      | Oppikken, uren corrigeren, export en status Gefactureerd: US-11 tot US-14, A12 tot A22, V20 tot V24.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2.1    | 21/12/2026 | Issue #230                                                                                          | Elk acceptatiecriterium van US-01 tot US-14 kreeg een id (US-xx AC-n) zodat tests ernaar kunnen verwijzen. De inhoud van de criteria is niet gewijzigd. Geen story is vervallen of nieuw.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 3      | 21/12/2026 | Wijziging 3 (Jurgen, 21/12/2026: `2026-12-21-wijziging-facturatie.txt`, letterlijk)                 | **Facturatie**: materialen registreren bij het afmelden, een prijsberekening in de backend, en dagelijks automatisch facturen opmaken op basis van gepresteerde tijd en materialen. Nieuwe user stories **US-60 tot US-75**, aannames **A60 tot A77**, open vragen **V60 tot V86**. Gewijzigd: US-05, US-12, US-13, US-14, hoofdstuk 5, 6, 8, 9, 10. Nieuw: Bijlage A (kwaliteits- en beveiligingseisen) en Bijlage B (aandachtspunten voor ontwerp).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 3.1    | 21/12/2026 | Beslissing Jurgen, 21/12/2026 16:16, comment op issue #241                                          | **V60 beantwoord: optie B.** Letterlijk: "je suggestie is correct; ons systeem moet alle factuurdata aanleveren (uitgevoerde werken, tijd, kosten) maar niet de facturatie zelf afhandelen." Daardoor: optie A **vervallen**; **US-68, US-69, US-70, US-73 vervallen**; **V62 vervallen**; **US-71 wordt Must** (doorgeven aan het boekhoudpakket). Nieuw: US-76 (antwoord van het pakket verwerken), A78 tot A80, V87 tot V89. V63 niet meer blokkerend; V75 en V82 vervallen; vooronderzoek (Peppol, 6 %-tarief, verlegging) bij V64 opgenomen als te bevestigen door de boekhouder. A77 vervallen. Aangepast: samenvatting, begrippen, hoofdstuk 5 (proces en diagrammen), 6 (rechten), 7 (US-12, US-14, US-61, US-65 tot US-67, US-71, US-72, US-74), 8, 9, 10, 11 (A67, A68, A69, A77), 12 (V63, V64 met vooronderzoek), Bijlage A en B.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 3.2    | 21/12/2026 | Beslissingen Jurgen over V61 en V64, 21/12/2026 16:29, comments op issue #241                       | **V61 beantwoord: exportbestand**, geen rechtstreekse koppeling (koppeling naar "Niet in scope / later"). Aanleveren = het bestand downloaden; Gefactureerd = handmatige bevestiging (geen terugmelding uit het pakket). **V64 beantwoord: één btw-tarief van 21 %**; geen verlegging en geen 6 % in deze versie. Nieuw: A81 (generiek CSV-formaat, vast te leggen door de designer), A82 (één btw-tarief), V90 (welk pakket en welk bestandsformaat; niet blokkerend). Gewijzigd: US-14, US-62, US-63, US-65, US-66, US-67, US-71, US-72, US-74, US-75, US-76, A76 (aangevuld in 3.3), status "Geweigerd" vervallen, hoofdstuk 5, 6, 8, 9, 10, A62, A68, A69, A71, A78, A79, V87, V88, Bijlage A en B. **Geen blokkerende vragen meer.** Bron van de antwoorden: `2026-12-21-antwoorden-facturatie.txt`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 3.3    | 21/12/2026 | Review van PR #242 (niet goedgekeurd); `2026-12-21-antwoorden-facturatie.txt`; vooronderzoek B4, B6 | **Correcties na review.** (B1) Elk voorstel krijgt een vast **voorstelnummer en versie** in het exportbestand; een oud bestand opnieuw downloaden laat voorstellen weg die intussen teruggezet, vervangen of afgesloten zijn, met een waarschuwing (A83). (B2) Eén model voor een creditnota: eindstatus **Gecrediteerd**, de taken komen vrij voor een nieuw voorstel (geen terugweg Gefactureerd → Concept meer). (B3) "Prijsberekening in de backend" letterlijk als eis: bedragen enkel op de server, de browser stuurt nooit bedragen; grenzen op handmatige prijzen en aantallen (A85). Verder: afrondingsregel half-up per lijn en op de btw, met rekenvoorbeeld; geen btw per lijn in het CSV-bestand (A84); geschiedenis van voorstellen en prijzen als gewone gegevens, 7 jaar bewaren als aanname (A86), auditlogboek ongewijzigd volgens ADR-0007; materiaalprijzen met "geldig vanaf"; één moment waarop prijzen vastgezet worden (A65, A80); startdatum voor de facturatie (A87, V92); US-14 AC-7 (geen handmatig markeren van een taak in een voorstel); nieuwe status **Niet factureren**; 6 %-risico voor renovatie bij particulieren (V91); CSV-injectie en de door de technieker getypte omschrijving; 404 voor de technieker (ADR-0010); beveiligde start van de dagelijkse run; klanten- en materiaallijst overnemen niet in scope (A88); melding aan Jurgen per e-mail (A89); Geannuleerde taken worden nooit gefactureerd. Gewijzigd: US-12, US-14, US-60, US-61, US-62 (criteria in volgorde), US-63, US-65, US-66, US-67, US-71, US-72, US-74, US-75, US-76, A20, A62, A65, A68, A69, A76, A79, A80, A81, A82, V87, V89. Nieuw: A83 tot A90, V91, V92. **Geen blokkerende vragen.** |
| 3.4    | 21/12/2026 | Herreview van v3.3 (commit 222322c); `docs/research/2026-12-21-facturatie-onderzoek.md` (B6)        | **"Toch factureren" rechtgezet**: het oude voorstel krijgt de nieuwe eindstatus **Vervangen**, die niet meer meetelt (A90, US-14 AC-6, US-66 AC-8, US-67 AC-10, relatie in hoofdstuk 8, statustabel en diagram). **Gecrediteerd** enkel bij een volledige creditnota; een gedeeltelijke correctie gebeurt in het pakket (A79, begrippen). **Eén regel voor prijzen**: € 0,00 mag (bv. gratis onderdeel bij garantie), negatief enkel op een kortingslijn (A85, US-61 AC-5, US-62 AC-8, US-67 AC-8, bijlage A, gegevens). Versie stijgt op één moment: bij terugzetten (begrippen). US-14 AC-7 sluit ook "Niet factureren" uit. Startdatum is configuratie per installatie door Elmija (rechtentabel, A87). A84: exact rekenen in gehele centen of als exact decimaal getal. V64 en V91: vooronderzoek over warmtepompen en renovatie precies herschreven. Bronnen en tijdstippen (16:16 voor V60, 16:29 voor V61 en V64) gelijkgetrokken.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 3.5    | 21/12/2026 | Herreview van v3.4                                                                                  | **Vervangen** toegevoegd aan A68, het filter van US-72 AC-1, US-74 AC-1 (gelogd bij "Toch factureren") en de rechtentabel (rij "Toch factureren"). US-14 AC-5: "volledig gecrediteerd". **Nog geen prijs ≠ € 0,00**: een lege prijs blokkeert het goedkeuren, € 0,00 niet (materiaallijn, factuurlijn, US-61 AC-3). **Uurtarief € 0,00** mag, met een waarschuwing bij bewaren (nieuw A91, US-62 AC-9, tarieftabel).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 3.6    | 21/12/2026 | Issue #251; formaat van `scripts/ci/ac-coverage.mts` (#234, #237)                                   | **Omgezet naar het formaat van de AC-controle.** Alleen de vorm veranderde, de inhoud niet. Criteria hebben het id in de vorm `**US-xx AC-n:**`; de ids van US-01 tot US-14 zijn die van versie 2.1. US-60 tot US-76 staan op Gepland (issue #251); de nieuwe criteria van de gebouwde stories (US-05 AC-7, US-12 AC-4 tot AC-6, US-14 AC-4 tot AC-8) op `(Gepland #251)`. US-68, US-69, US-70 en US-73 staan als Vervallen sinds 21/12/2026 (issue #241) en de vervallen criteria hebben die datum. US-13 heeft in de kop nu de prioriteit Should die de tekst al noemde.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 3.7    | 21/12/2026 | PR #242                                                                                             | **Facturatie afgesplitst.** Alles wat enkel over wijziging 3 gaat is letterlijk verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md) (epic: Dagelijkse factuurvoorstellen met prijsberekening), zodat alle stories van die wijziging samen te lezen zijn; hier staan korte verwijzingen. De bestaande stories US-05, US-12, US-13 en US-14 blijven hier staan. Geen inhoud gewijzigd. US-64 en US-75 staan niet meer op Gepland (commit 7b0c2e7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Nummering.** Parallelle wijzigingen op andere branches gebruiken US-15 tot US-26 en US-40 en hoger.
Om botsingen te vermijden start deze wijziging bij **US-60**, **A60** en **V60**. De nummers van
versie 1 en 2 blijven ongewijzigd, zodat bestaande verwijzingen (ontwerp, bouwtaken, issues) kloppen.
Acceptatiecriteria van nieuwe en gewijzigde stories hebben een id (**US-xx AC-n**). De criteria van
US-01 tot US-14 hebben sinds versie 2.1 (issue #230) een id, in de volgorde waarin ze staan; nieuwe criteria bij die stories
(US-05 AC-7, US-12 AC-4 tot AC-6, US-14 AC-4 tot AC-8) staan op Gepland (issue #251) tot ze gebouwd zijn.
De nieuwe stories US-60 tot US-76 staan op Gepland (issue #251), behalve de vervallen US-68, US-69, US-70 en US-73.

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

Het bedrijf doet nazicht en onderhoud van aircos en gaf opdrachten via papieren bonnen door, wat te traag werkte (tweede gesprek, 23/11/2026). Versie 2 vervangt de bon: de backoffice plant en wijst taken toe, de technieker pikt op en meldt af met uren en notities, en de backoffice exporteert de uren om zelf te factureren (eerste en tweede gesprek). Versie 3 vraagt dat er op basis van de gepresteerde tijd en de gebruikte materialen **automatisch en dagelijks facturen opgemaakt** worden, met "een prijsberekening in de backend" (wijziging 3, Jurgen, 21/12/2026). Jurgen besliste dat de toepassing alle factuurdata aanlevert maar de facturatie niet zelf afhandelt: het boekhoudpakket van de klant maakt, nummert en verstuurt de factuur, ook via Peppol (V60, optie B, `2026-12-21-antwoorden-facturatie.txt`). De toepassing registreert materialen bij het afmelden, berekent prijzen met één btw-tarief van 21 % (V64), zet elke dag nakijkbare **factuurvoorstellen** klaar en levert de goedgekeurde voorstellen aan als **exportbestand** voor het pakket, waarna de backoffice handmatig bevestigt dat ze gefactureerd zijn (V61); welk pakket en welk bestandsformaat precies, is nog te bevestigen (V90).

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
- **Prijsberekening** ("een prijsberekening in de backend", woorden van Jurgen in wijziging 3): de toepassing rekent op de server uit wat een afgewerkte taak kost voor de klant (uren maal tarief, plus materialen, plus btw). De rekenregels zijn deels nog niet gekend (V65 tot V73); de btw is 21 % (V64).
- **Factuurvoorstel** (onze term): de gegevens van een factuur (klant, uitgevoerde werken, tijd, materialen, prijzen, btw) die de toepassing klaarzet en doorgeeft, en die in het boekhoudpakket van de klant tot een echte factuur gemaakt worden (V60, optie B). Zo lang de backoffice het nog nakijkt, heet het een **conceptvoorstel**.
- **Exportbestand voor het pakket** (onze term, versie 3.2): het bestand met goedgekeurde voorstellen dat de backoffice downloadt en in het boekhoudpakket inleest (V61). Dit is een ander bestand dan de CSV-export van de taken (US-13).
- **Voorstelnummer en versie** (onze term, versie 3.3): een vast, uniek kenmerk van een factuurvoorstel, bv. `V-1042-2`. Het nummer verandert nooit; de versie gaat met 1 omhoog op **één moment**: wanneer de backoffice een aangeleverd voorstel **terugzet** naar concept (US-76 AC-3). Terug naar concept vóór het aanleveren (US-67 AC-7) verandert de versie niet. Zo kan het pakket of de boekhouder een dubbele import herkennen (A83).
- **Boekhoudpakket** (onze term): het boekhoud- of facturatieprogramma van de klant of zijn boekhouder. Dat maakt, nummert, verstuurt en bewaart de facturen (V60, V61).
- ~~**Conceptfactuur**, **Definitieve factuur**~~ _Vervallen in versie 3.1_ (V60, optie B): de toepassing maakt geen echte facturen en kent geen factuurnummers toe.
- **Creditnota**: een document dat een factuur geheel of gedeeltelijk ongedaan maakt. _Versie 3.1_: wordt gemaakt in het boekhoudpakket, niet in de toepassing. _Versie 3.4_: enkel bij een **volledige** creditnota krijgt het voorstel in de toepassing de eindstatus **Gecrediteerd** (US-76 AC-5). Een **gedeeltelijke** correctie gebeurt enkel in het pakket; het voorstel blijft dan Gefactureerd (A79).
- **Peppol**: een Europees netwerk om facturen gestructureerd (als gegevensbestand, niet als pdf) van boekhoudprogramma naar boekhoudprogramma te sturen. _Versie 3.1_: het versturen via Peppol gebeurt door het boekhoudpakket (V63).
- **Medecontractant / btw-verlegging**: een regeling waarbij bij bepaalde werken voor btw-plichtige klanten de klant de btw zelf aangeeft in plaats van de factuur met btw te belasten. Of en wanneer dit voor dit bedrijf geldt, bepaalt de boekhouder (V64).

### Huidige tools

- **Papieren bonnen** (tweede gesprek, 23/11/2026), vervangen door versie 2 van deze toepassing.
- **Deze toepassing, versie 2**: afgewerkte taken met uren, een CSV-export die in Excel opent, en een status Gefactureerd die de backoffice zelf zet (ontwerp, `docs/design/taakplanning.md`, B4 en B1).
- **Boekhoud- of facturatieprogramma**: de klant factureert vandaag zelf, in een eigen programma. Welk programma, en of de klant of een boekhouder de boekhouding doet, is niet gekend (V90; vroeger V12 en V61).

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

### Facturatie vandaag (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "3. Huidig proces (as-is): facturatie". Daar staat: het huidige proces van de facturatie, met versie 2.

---

## 4. Knelpunten

Genoemd door de klant:

- **De papieren bonnen werken te traag** (tweede gesprek, 23/11/2026).

Mogelijke knelpunten die hieruit volgen, nog te bevestigen bij de klant (V4):

- De backoffice weet pas dat een taak gedaan is als de bon terug op kantoor is. Daardoor kan ook de facturatie pas laat gebeuren.
- De backoffice weet niet wie onderweg is of aan een taak bezig is.
- De uren van de bon moeten overgetypt worden om te factureren. Daarbij kunnen fouten gebeuren, of een bon kan zoekraken (dan wordt het werk niet gefactureerd).
- Een handgeschreven bon kan slecht leesbaar of onvolledig zijn.

### Knelpunten bij de facturatie (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "4. Knelpunten: facturatie". Daar staat: de knelpunten bij de facturatie.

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

### Gewenst proces en statussen van de facturatie (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "5. Gewenst proces (to-be): facturatie". Daar staat: het gewenste proces van de facturatie, de statussen van een factuurvoorstel en wat er verandert aan de taakstatus Gefactureerd.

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

### Rechten voor de facturatie (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "6. Rollen en rechten: facturatie". Daar staat: de rechten voor de facturatie.

---

## 7. User stories

Prioriteit: **Must** = nodig in de eerste versie, **Should** = liefst in de eerste versie,
**Could** = later, als er vraag naar is.

De nummering van versie 1 blijft behouden. De nieuwe stories uit het tweede gesprek hebben
nummer US-11 tot US-14. Volgorde in de flow: US-01, US-02, US-03, **US-11**, US-05, US-06, **US-12**, **US-13**, **US-14**.

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "7. User stories (US-60 tot US-76)". Daar staat: de stories US-60 tot US-76 van de facturatie, met de lijst van wijzigingen per versie en de flow.
> Wat wijziging 3 veranderde aan US-05, US-12, US-13 en US-14 (hieronder), staat onder "Wijzigingen aan bestaande stories".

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

_Gewijzigd in versie 3_ (wijziging 3, 21/12/2026): bij het afmelden vult de technieker ook de gebruikte
materialen in. Dat staat in **US-60**. De criteria hierboven (AC-1 tot AC-6) blijven gelden. De zin "de uren
worden gebruikt om te factureren" betekent nu: de uren gaan naar de prijsberekening (US-63).

- **US-05 AC-7 (Gepland #251):** (nieuw) **Gegeven** ik meld een taak af
  **Wanneer** het afmeldscherm verschijnt
  **Dan** zie ik naast uren en notities een deel "Materialen" (US-60), en zie ik nergens prijzen of bedragen.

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

_Gewijzigd in versie 3_: een correctie verandert nu ook een bedrag. AC-3 blijft. Erbij komen (A64, A65):

- **US-12 AC-4 (Gepland #251):** _(gewijzigd in 3.1)_ **Gegeven** een afgewerkte taak die in een **conceptvoorstel** staat
  **Wanneer** ik de uren corrigeer
  **Dan** wordt de lijn met de uren in het conceptvoorstel opnieuw berekend, en zie ik in het voorstel dat de uren gewijzigd zijn.
- **US-12 AC-5 (Gepland #251):** _(gewijzigd in 3.3)_ **Gegeven** een taak in een **goedgekeurd, aangeleverd of gefactureerd** voorstel
  **Wanneer** ik de uren probeer te wijzigen
  **Dan** kan dat niet, en krijg ik de uitleg dat een goedgekeurd voorstel eerst terug naar concept moet, of dat een fout op een gefactureerde factuur in het pakket rechtgezet wordt met een creditnota, waarna ik het voorstel als **Gecrediteerd** aanduid (US-76 AC-5) en de taak weer gecorrigeerd kan worden.
- **US-12 AC-6 (Gepland #251):** _(nieuw in 3.3)_ **Gegeven** ik corrigeer de uren
  **Wanneer** ik bewaar
  **Dan** stuurt het formulier enkel de nieuwe uren en de reden; bedragen worden op de server opnieuw berekend (Bijlage A, "Prijsberekening in de backend").

### US-13 Afgewerkte taken exporteren voor facturatie (Should) _nieuw_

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

- **US-14 AC-1:** **Gegeven** een lijst met taken op "Afgewerkt"
  **Wanneer** ik er een of meerdere aanvink en "Markeer als gefactureerd" kies
  **Dan** krijgen die taken status "Gefactureerd", met datum en wie het deed.
- **US-14 AC-2:** **Gegeven** ik filter het overzicht op "Afgewerkt"
  **Wanneer** ik het bekijk
  **Dan** zie ik enkel taken die nog niet gefactureerd zijn.
- **US-14 AC-3:** **Gegeven** een taak die per vergissing op "Gefactureerd" staat
  **Wanneer** ik "Markering ongedaan maken" kies
  **Dan** staat de taak terug op "Afgewerkt".

_Gewijzigd in versie 3.2_ (A69, A75, A78, V84): de status Gefactureerd volgt uit een **handmatige bevestiging** door de
backoffice (US-76); een automatische bevestiging door het pakket is vervallen (V61: geen koppeling). AC-1 tot
AC-3 (zelf markeren en ongedaan maken) blijven bestaan voor taken die **buiten** de toepassing gefactureerd zijn, bv. in
een overgangsperiode (V84). Voor taken in een voorstel gebeurt markeren en terugzetten via het voorstel (US-76).

- **US-14 AC-4 (Gepland #251):** _(gewijzigd in 3.2)_ **Gegeven** een taak in een voorstel dat de backoffice als gefactureerd bevestigde
  **Wanneer** ik de taak open
  **Dan** zie ik status "Gefactureerd", het factuurnummer (als de backoffice het invulde) en een link naar het voorstel.
- **US-14 AC-5 (Gepland #251):** _(gewijzigd in 3.5)_ **Gegeven** een gefactureerde taak waarvan de factuur in het pakket **volledig gecrediteerd** werd (een gedeeltelijke correctie gebeurt enkel in het pakket, A79)
  **Wanneer** ik het voorstel als **Gecrediteerd** aanduid met een reden (US-76 AC-5)
  **Dan** staat de taak terug op "Afgewerkt" en kan ze in een **nieuw** voorstel komen; het gecrediteerde voorstel blijft afgesloten. Een losse knop "Markering ongedaan maken" is er voor zulke taken niet.
- **US-14 AC-6 (Gepland #251):** _(gewijzigd in 3.4)_ **Gegeven** een taak die in een voorstel zit dat meetelt (Concept, Goedgekeurd, Aangeleverd, Gefactureerd of Niet factureren; hoofdstuk 5)
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt die taak niet in een tweede voorstel. Zit ze enkel nog in voorstellen met **Gecrediteerd** of **Vervangen**, dan komt ze wel in een nieuw voorstel.
- **US-14 AC-7 (Gepland #251):** _(nieuw in 3.3, gewijzigd in 3.4)_ **Gegeven** een afgewerkte taak die in een voorstel zit met status Concept, Goedgekeurd, Aangeleverd of **Niet factureren**
  **Wanneer** ik ze aanvink om met AC-1 "Markeer als gefactureerd" te kiezen
  **Dan** kan dat niet: de taak is niet aan te vinken, en de melding zegt "Deze taak zit in factuurvoorstel V-… en wordt via dat voorstel gefactureerd." (bij Niet factureren: "Deze taak is aangeduid als 'Niet factureren' in voorstel V-…."). Ook de server weigert het, als het verzoek toch binnenkomt.
- **US-14 AC-8 (Gepland #251):** _(nieuw in 3.3)_ **Gegeven** een taak met status **Geannuleerd**
  **Wanneer** de dagelijkse facturatie loopt of ik markeer als gefactureerd
  **Dan** komt de taak nooit in een voorstel en kan ze niet als gefactureerd gemarkeerd worden.

### Stories van de facturatie (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "7. User stories (US-60 tot US-76)". Daar staat: alle stories van de facturatie (US-60 tot US-76, met de vervallen US-68, US-69, US-70 en US-73).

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

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "8. Gegevens: facturatie". Daar staat: de aanvulling bij de taak (status Geannuleerd).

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

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "8. Gegevens: facturatie". Daar staat: de extra velden van de klant voor de facturatie.

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "8. Gegevens: facturatie". Daar staat: de gegevens Materiaal, Materiaallijn, Tarief, Factuurvoorstel, Exportbestand, Factuurlijn en de vervallen bedrijfsgegevens.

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
- _Facturatie (wijziging 3)_: de relaties tussen afmelding, materiaallijnen, factuurvoorstellen, versies en prijsversies staan in [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "8. Gegevens: facturatie".

### Persoonsgegevens en GDPR

- Klantgegevens (naam, adres, telefoon, e-mail) zijn **persoonsgegevens** als het om particulieren gaat. We bewaren enkel wat nodig is om de taak uit te voeren en te factureren.
- Gegevens van techniekers zijn ook persoonsgegevens: naam, e-mail, gewerkte uren en de tijdstippen van oppikken en afmelden. Die tijdstippen tonen wanneer iemand vertrekt en klaar is. De klant moet de techniekers informeren dat dit geregistreerd wordt en waarvoor (facturatie, tweede gesprek; zie V14).
- Omdat de uren voor de facturatie dienen, moeten afgewerkte taken waarschijnlijk minstens zo lang bewaard worden als de boekhouding vraagt. De klant beslist de bewaartermijn (V15).
- Data wordt in de EU bewaard (volgens de technologiekeuzes van het project).

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "8. Gegevens: facturatie". Daar staat: de aanvulling over persoonsgegevens en GDPR voor de facturatie.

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

### Koppelingen voor de facturatie (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "9. Koppelingen: facturatie". Daar staat: de koppelingen voor de facturatie (exportbestand, pakket, Peppol, e-mail).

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

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "10. Niet in scope: facturatie". Daar staat: wat bij de facturatie buiten scope valt of later komt.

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

### Aannames voor de facturatie (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "11. Aannames: facturatie". Daar staat: wat wijziging 3 verandert aan de aannames A16 tot A20, en de nieuwe aannames A60 tot A91.

---

## 12. Open vragen voor de klant

**Versie 2**: er zijn **geen blokkerende vragen meer**. De vragen die vroeger blokkerend waren, zijn vervangen door
een aanname (zie de kolom "Aanname"). Het ontwerp kon starten. Jurgen bevestigt deze vragen later
met de klant; als een antwoord afwijkt van de aanname, wordt het ontwerp bijgestuurd.

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "12. Open vragen voor de klant: facturatie". Daar staat: de stand van de open vragen over de facturatie (V60 tot V92).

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

### Open vragen over de facturatie (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "12. Open vragen voor de klant: facturatie". Daar staat: de open vragen V60 tot V92 over de facturatie, en de opmerking over V2, V12, V15, V16 en V20.

---

## Bijlagen A en B: facturatie (wijziging 3)

> **Facturatie (wijziging 3):** verplaatst naar [taakplanning-facturatie.md](taakplanning-facturatie.md), onder "Bijlage A en Bijlage B". Daar staat: bijlage A (kwaliteits- en beveiligingseisen) en bijlage B (aandachtspunten voor het ontwerp) van de facturatie.
