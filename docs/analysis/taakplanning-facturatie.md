# Epic: Dagelijkse factuurvoorstellen met prijsberekening (wijziging 3)

|                  |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp**    | taakplanning, wijziging 3: facturatie                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **Status**       | Facturatie 3.15: datamodel van de voorstellen gebouwd (#372). 3.14: materialen bij het afmelden gebouwd (#371). 3.13: klantantwoorden van 28/12 en 30/12/2026 (issue #241) en de beslissing over het facturatieadres (#401) verwerkt (#404). De meeste aannames zijn nu door de klant bevestigd. Geen blokkerende vragen                                                                                                                                                           |
| **Bronnen**      | Wijziging 3, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-facturatie.txt`, letterlijk van Jurgen); antwoorden van Jurgen op V60, V61 en V64 (`docs/input/taakplanning/2026-12-21-antwoorden-facturatie.txt`, letterlijk); vooronderzoek facturatie (`docs/research/2026-12-21-facturatie-onderzoek.md`); antwoorden van de klant op issue #241 (28/12 en 30/12/2026) en beslissing van Jurgen op #401 (30/12/2026), samengevat doorgegeven door de hoofdsessie (#404) |
| **Klantvragen**  | Issue #241                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Bouwen**       | Issue #251                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Basisanalyse** | [taakplanning.md](taakplanning.md): context, huidig proces, versie 1 en 2 en de bestaande stories US-01 tot US-14                                                                                                                                                                                                                                                                                                                                                                  |
| **Datum**        | 31/12/2026 (facturatie 3.15); 30/12/2026 (facturatie 3.14); 30/12/2026 (facturatie 3.13); 28/12/2026 (facturatie 3.12); 28/12/2026 (facturatie 3.11); 25/12/2026 (facturatie 3.8); 21/12/2026                                                                                                                                                                                                                                                                                      |

Dit bestand bevat alles wat enkel over de facturatie gaat. De hoofdstuknummers zijn dezelfde als in de basisanalyse,
zodat verwijzingen als "hoofdstuk 5" kloppen. De bestaande stories die de facturatie wijzigt (US-05, US-12, US-13,
US-14) blijven in de basisanalyse staan; wat er aan veranderde, staat onder "Wijzigingen aan bestaande stories".

## Leeswijzer

### Wat krijgt de klant?

Na een afgewerkte taak vult de technieker bij het afmelden ook in welke materialen hij gebruikte, door ze in een lijst te kiezen. De toepassing rekent dan zelf uit wat de taak kost: de gewerkte uren maal het uurtarief, plus de materialen, plus **21 % btw** (één tarief, beslist door Jurgen). Die bedragen worden enkel op de server berekend, en de technieker ziet nooit prijzen. Elke dag, na de werkdag, zet de toepassing voor elke afgewerkte taak vanaf de startdatum van de facturatie een **factuurvoorstel** klaar. De backoffice kijkt die voorstellen na, past ze zo nodig aan en keurt ze goed; er gaat nooit iets weg zonder dat een mens het goedkeurt. Jurgen koos **optie B** (V60): de toepassing levert alle factuurdata aan, maar maakt, nummert en verstuurt de echte factuur niet; dat doet het boekhoudpakket van de klant. De goedgekeurde voorstellen worden aangeleverd als **exportbestand** (voorlopig een gewoon CSV-bestand) dat de backoffice downloadt en in het pakket inleest; er is geen rechtstreekse koppeling (V61). Daarna bevestigt de backoffice met de hand dat het voorstel gefactureerd is, en krijgen de taken de status Gefactureerd. Lukt het inlezen niet, of wordt een factuur later volledig gecrediteerd, dan zet de backoffice het voorstel terug of duidt het aan als gecrediteerd; werk dat niet gefactureerd wordt (bv. garantie) krijgt de status Niet factureren. _Facturatie 3.13_: de klant bevestigde op 30/12/2026 (issue #241) dat het algemene CSV-bestand met een voorstelnummer op elke regel goed is, dat hij de facturen **zelf** in zijn programma maakt (niet de boekhouder) en dat het programma ze verstuurt, dat altijd 21 % btw gerekend wordt (kantoor past het tarief zo nodig aan in het programma), en dat voorstellen 7 jaar bewaard worden. Op 28/12/2026 bevestigde hij ook: de factuur gaat altijd naar de klant van de taak (eventueel op een apart facturatieadres van die klant), één voorstel per taak, geen notities van de technieker op de factuur, de voorstellen worden gemaakt om 20:00 (winter) of 21:00 (zomer), ook in het weekend, na 7 kalenderdagen staat een aangeleverd voorstel op "wacht op bevestiging", de uren worden niet afgerond, de grenzen op prijzen en aantallen zijn goed, en zaakvoerder en kantoormedewerker mogen allebei prijzen wijzigen en goedkeuren (zijn ze allebei afwezig, dan wachten de voorstellen). Nog open (niet blokkerend): de andere prijsregels (V65 tot V68, V71 tot V73), welke materialen en prijslijst er zijn (V70), of klantgegevens overgenomen moeten worden (V83), en de startdatum (V92).

### Alle stories van dit epic

| Story                                                                                                                | Titel                                                        | Prioriteit | Status                           |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------- | -------------------------------- |
| [US-60](#us-60-materialen-registreren-bij-het-afmelden-must-nieuw-in-versie-3)                                       | Materialen registreren bij het afmelden                      | Must       | Deels gebouwd (#371)             |
| [US-61](#us-61-materialen-nakijken-en-corrigeren-must-nieuw-in-versie-3)                                             | Materialen nakijken en corrigeren                            | Must       | Gepland (issue #251)             |
| [US-62](#us-62-uurtarieven-en-materiaallijst-beheren-must-nieuw-in-versie-3)                                         | Uurtarieven en materiaallijst beheren                        | Must       | Deels gebouwd (#368, #369)       |
| [US-63](#us-63-prijs-van-een-afgewerkte-taak-berekenen-must-nieuw-in-versie-3)                                       | Prijs van een afgewerkte taak berekenen                      | Must       | Deels gebouwd (#367)             |
| [US-64](#us-64-klantspecifieke-tarieven-en-kortingen-could-nieuw-in-versie-3)                                        | Klantspecifieke tarieven en kortingen                        | Could      | Later (niet in de eerste versie) |
| [US-65](#us-65-facturatiegegevens-van-de-klant-must-nieuw-in-versie-3-gewijzigd-in-31)                               | Facturatiegegevens van de klant                              | Must       | Deels gebouwd (#370)             |
| [US-66](#us-66-dagelijks-automatisch-factuurvoorstellen-opmaken-must-nieuw-in-versie-3-gewijzigd-in-31)              | Dagelijks automatisch factuurvoorstellen opmaken             | Must       | Gepland (issue #251)             |
| [US-67](#us-67-factuurvoorstel-nakijken-aanpassen-en-goedkeuren-must-nieuw-in-versie-3-gewijzigd-in-31-en-33)        | Factuurvoorstel nakijken, aanpassen en goedkeuren            | Must       | Gepland (issue #251)             |
| [US-68](#us-68-definitieve-factuur-met-doorlopend-nummer-must-vervallen-in-versie-31)                                | Definitieve factuur met doorlopend nummer                    | Must       | Vervallen (issue #241)           |
| [US-69](#us-69-creditnota-maken-must-vervallen-in-versie-31)                                                         | Creditnota maken                                             | Must       | Vervallen (issue #241)           |
| [US-70](#us-70-factuur-versturen-naar-de-klant-should-vervallen-in-versie-31)                                        | Factuur versturen naar de klant                              | Should     | Vervallen (issue #241)           |
| [US-71](#us-71-factuurvoorstellen-aanleveren-als-exportbestand-must-nieuw-in-versie-3-gewijzigd-in-31-32-en-33)      | Factuurvoorstellen aanleveren als exportbestand              | Must       | Gepland (issue #251)             |
| [US-72](#us-72-factuurvoorstellen-raadplegen-must-nieuw-in-versie-3-gewijzigd-in-31)                                 | Factuurvoorstellen raadplegen                                | Must       | Gepland (issue #251)             |
| [US-73](#us-73-gegevens-van-het-eigen-bedrijf-instellen-must-vervallen-in-versie-31)                                 | Gegevens van het eigen bedrijf instellen                     | Must       | Vervallen (issue #241)           |
| [US-74](#us-74-spoor-van-facturatiehandelingen-en-prijswijzigingen-must-nieuw-in-versie-3-gewijzigd-in-31-en-33)     | Spoor van facturatiehandelingen en prijswijzigingen          | Must       | Deels gebouwd (#369, #372)       |
| [US-75](#us-75-betalingen-opvolgen-could-nieuw-in-versie-3-in-31-buiten-scope-in-33-enkel-verduidelijkt)             | Betalingen opvolgen                                          | Could      | Later (niet in de eerste versie) |
| [US-76](#us-76-aangeleverde-voorstellen-handmatig-bevestigen-of-terugzetten-must-nieuw-in-versie-31-gewijzigd-in-32) | Aangeleverde voorstellen handmatig bevestigen of terugzetten | Must       | Gepland (issue #251)             |

De bestaande stories US-05, US-12, US-13 en US-14 staan in de basisanalyse; zie hieronder wat er veranderde.

---

## Wijzigingslog

Dit is het log van wijziging 3 (facturatie 3.0 tot 3.15). Het log van het hele document staat in [taakplanning.md](taakplanning.md). De versies hebben de prefix "facturatie", omdat de kalender- en de offline-epic dezelfde nummers 3, 3.1 enzovoort gebruiken.

| Versie | Datum | Bron | Wat is er veranderd |
| facturatie 3.0 | 21/12/2026 | Wijziging 3 (Jurgen, 21/12/2026: `2026-12-21-wijziging-facturatie.txt`, letterlijk) | **Facturatie**: materialen registreren bij het afmelden, een prijsberekening in de backend, en dagelijks automatisch facturen opmaken op basis van gepresteerde tijd en materialen. Nieuwe user stories **US-60 tot US-75**, aannames **A60 tot A77**, open vragen **V60 tot V86**. Gewijzigd: US-05, US-12, US-13, US-14, hoofdstuk 5, 6, 8, 9, 10. Nieuw: Bijlage A (kwaliteits- en beveiligingseisen) en Bijlage B (aandachtspunten voor ontwerp). |
| facturatie 3.1 | 21/12/2026 | Beslissing Jurgen, 21/12/2026 16:16, comment op issue #241 | **V60 beantwoord: optie B.** Letterlijk: "je suggestie is correct; ons systeem moet alle factuurdata aanleveren (uitgevoerde werken, tijd, kosten) maar niet de facturatie zelf afhandelen." Daardoor: optie A **vervallen**; **US-68, US-69, US-70, US-73 vervallen**; **V62 vervallen**; **US-71 wordt Must** (doorgeven aan het boekhoudpakket). Nieuw: US-76 (antwoord van het pakket verwerken), A78 tot A80, V87 tot V89. V63 niet meer blokkerend; V75 en V82 vervallen; vooronderzoek (Peppol, 6 %-tarief, verlegging) bij V64 opgenomen als te bevestigen door de boekhouder. A77 vervallen. Aangepast: samenvatting, begrippen, hoofdstuk 5 (proces en diagrammen), 6 (rechten), 7 (US-12, US-14, US-61, US-65 tot US-67, US-71, US-72, US-74), 8, 9, 10, 11 (A67, A68, A69, A77), 12 (V63, V64 met vooronderzoek), Bijlage A en B. |
| facturatie 3.2 | 21/12/2026 | Beslissingen Jurgen over V61 en V64, 21/12/2026 16:29, comments op issue #241 | **V61 beantwoord: exportbestand**, geen rechtstreekse koppeling (koppeling naar "Niet in scope / later"). Aanleveren = het bestand downloaden; Gefactureerd = handmatige bevestiging (geen terugmelding uit het pakket). **V64 beantwoord: één btw-tarief van 21 %**; geen verlegging en geen 6 % in deze versie. Nieuw: A81 (generiek CSV-formaat, vast te leggen door de designer), A82 (één btw-tarief), V90 (welk pakket en welk bestandsformaat; niet blokkerend). Gewijzigd: US-14, US-62, US-63, US-65, US-66, US-67, US-71, US-72, US-74, US-75, US-76, A76 (aangevuld in 3.3), status "Geweigerd" vervallen, hoofdstuk 5, 6, 8, 9, 10, A62, A68, A69, A71, A78, A79, V87, V88, Bijlage A en B. **Geen blokkerende vragen meer.** Bron van de antwoorden: `2026-12-21-antwoorden-facturatie.txt`. |
| facturatie 3.3 | 21/12/2026 | Review van PR #242 (niet goedgekeurd); `2026-12-21-antwoorden-facturatie.txt`; vooronderzoek B4, B6 | **Correcties na review.** (B1) Elk voorstel krijgt een vast **voorstelnummer en versie** in het exportbestand; een oud bestand opnieuw downloaden laat voorstellen weg die intussen teruggezet, vervangen of afgesloten zijn, met een waarschuwing (A83). (B2) Eén model voor een creditnota: eindstatus **Gecrediteerd**, de taken komen vrij voor een nieuw voorstel (geen terugweg Gefactureerd → Concept meer). (B3) "Prijsberekening in de backend" letterlijk als eis: bedragen enkel op de server, de browser stuurt nooit bedragen; grenzen op handmatige prijzen en aantallen (A85). Verder: afrondingsregel half-up per lijn en op de btw, met rekenvoorbeeld; geen btw per lijn in het CSV-bestand (A84); geschiedenis van voorstellen en prijzen als gewone gegevens, 7 jaar bewaren als aanname (A86), auditlogboek ongewijzigd volgens ADR-0007; materiaalprijzen met "geldig vanaf"; één moment waarop prijzen vastgezet worden (A65, A80); startdatum voor de facturatie (A87, V92); US-14 AC-7 (geen handmatig markeren van een taak in een voorstel); nieuwe status **Niet factureren**; 6 %-risico voor renovatie bij particulieren (V91); CSV-injectie en de door de technieker getypte omschrijving; 404 voor de technieker (ADR-0010); beveiligde start van de dagelijkse run; klanten- en materiaallijst overnemen niet in scope (A88); melding aan Jurgen per e-mail (A89); Geannuleerde taken worden nooit gefactureerd. Gewijzigd: US-12, US-14, US-60, US-61, US-62 (criteria in volgorde), US-63, US-65, US-66, US-67, US-71, US-72, US-74, US-75, US-76, A20, A62, A65, A68, A69, A76, A79, A80, A81, A82, V87, V89. Nieuw: A83 tot A90, V91, V92. **Geen blokkerende vragen.** |
| facturatie 3.4 | 21/12/2026 | Herreview van v3.3 (commit 222322c); `docs/research/2026-12-21-facturatie-onderzoek.md` (B6) | **"Toch factureren" rechtgezet**: het oude voorstel krijgt de nieuwe eindstatus **Vervangen**, die niet meer meetelt (A90, US-14 AC-6, US-66 AC-8, US-67 AC-10, relatie in hoofdstuk 8, statustabel en diagram). **Gecrediteerd** enkel bij een volledige creditnota; een gedeeltelijke correctie gebeurt in het pakket (A79, begrippen). **Eén regel voor prijzen**: € 0,00 mag (bv. gratis onderdeel bij garantie), negatief enkel op een kortingslijn (A85, US-61 AC-5, US-62 AC-8, US-67 AC-8, bijlage A, gegevens). Versie stijgt op één moment: bij terugzetten (begrippen). US-14 AC-7 sluit ook "Niet factureren" uit. Startdatum is configuratie per installatie door Elmija (rechtentabel, A87). A84: exact rekenen in gehele centen of als exact decimaal getal. V64 en V91: vooronderzoek over warmtepompen en renovatie precies herschreven. Bronnen en tijdstippen (16:16 voor V60, 16:29 voor V61 en V64) gelijkgetrokken. |
| facturatie 3.5 | 21/12/2026 | Herreview van v3.4 | **Vervangen** toegevoegd aan A68, het filter van US-72 AC-1, US-74 AC-1 (gelogd bij "Toch factureren") en de rechtentabel (rij "Toch factureren"). US-14 AC-5: "volledig gecrediteerd". **Nog geen prijs ≠ € 0,00**: een lege prijs blokkeert het goedkeuren, € 0,00 niet (materiaallijn, factuurlijn, US-61 AC-3). **Uurtarief € 0,00** mag, met een waarschuwing bij bewaren (nieuw A91, US-62 AC-9, tarieftabel). |
| facturatie 3.6 | 21/12/2026 | Issue #251; formaat van `scripts/ci/ac-coverage.mts` (#234, #237) | **Omgezet naar het formaat van de AC-controle.** Alleen de vorm veranderde, de inhoud niet. Criteria hebben het id in de vorm `**US-xx AC-n:**`; de ids van US-01 tot US-14 zijn die van versie 2.1. US-60 tot US-76 staan op Gepland (issue #251); de nieuwe criteria van de gebouwde stories (US-05 AC-7, US-12 AC-4 tot AC-6, US-14 AC-4 tot AC-8) op `(Gepland #251)`. US-68, US-69, US-70 en US-73 staan als Vervallen sinds 21/12/2026 (issue #241) en de vervallen criteria hebben die datum. US-13 heeft in de kop nu de prioriteit Should die de tekst al noemde. |
| facturatie 3.6.1 | 21/12/2026 | PR #242, commit 7b0c2e7 | **Correctie.** US-64 (klantspecifieke tarieven en kortingen) en US-75 (betalingen opvolgen) staan niet meer op Gepland: ze zitten niet in de eerste versie (Could). Hun criteria worden gerapporteerd maar niet gecontroleerd door de test. |
| facturatie 3.7 | 21/12/2026 | PR #242 | **Afgesplitst van `taakplanning.md`** tot een eigen epic-bestand, zodat alle stories van deze wijziging samen te lezen zijn. Alleen de plaats veranderde: de tekst die enkel over de facturatie gaat, is letterlijk verplaatst; de basisanalyse verwijst ernaar. Nieuw: de leeswijzer en de sectie "Wijzigingen aan bestaande stories". |
| facturatie 3.8 | 25/12/2026 | #270 (beslissing: #266) | **Materialen offline.** Aandachtspunt 9 bijgewerkt: materialen kunnen ook zonder verbinding ingegeven worden (details en criteria in het offline-epic, versie offline 3.12). Geen criterium van de facturatie gewijzigd. |
| facturatie 3.9 | 27/12/2026 | #367 (BT-F01) | **Rekenregels gebouwd.** US-63 AC-1, AC-2 en AC-4 tot AC-6 staan niet meer op Gepland; AC-3 blijft Gepland tot het bewijs in de run en F4 (#387): ze zijn bewezen als pure berekening met unit tests; er is nog geen scherm of voorstel dat ze gebruikt. US-63 AC-7 en AC-8 blijven op Gepland (issue #251). |
| facturatie 3.10 | 27/12/2026 | #368 (BT-F02) | **Prijslijst in de database en de facturatiegroep gebouwd.** US-62 AC-6 staat niet meer op Gepland; de andere criteria van US-62 kregen elk hun eigen markering (#251). US-67 AC-11 (er is nog geen voorstel om te openen) en US-63 AC-8 (de opzoekregel is gebouwd en getest, maar er komt nog geen prijs in een concept) blijven op Gepland. |
| facturatie 3.11 | 28/12/2026 | #369 (BT-F03) | **Scherm Prijzen gebouwd.** US-62 AC-8 en AC-9 en US-74 AC-2 staan niet meer op Gepland; US-74 AC-1, AC-3 en AC-4 kregen elk hun eigen markering (#251). US-62 AC-1 tot AC-5 en AC-7 blijven op Gepland: het beheer van tarief, materialen en artikelcode werkt, maar wat de prijzen doen (voorstellen, keuzelijst bij het afmelden, herberekenen, exportbestand) volgt met BT-F05, BT-F07, BT-F09 en BT-F12. |
| facturatie 3.12 | 28/12/2026 | #370 (BT-F04) | **Facturatiegegevens van de klant gebouwd.** US-65 AC-1 en AC-4 staan niet meer op Gepland. AC-2, AC-5 en AC-6 blijven op Gepland (issue #251): het facturatieadres en het klantnummer worden bewaard, maar wat ze in een voorstel en het exportbestand doen volgt met BT-F07, BT-F10 en BT-F12. |
| facturatie 3.13 | 30/12/2026 | #404 (klantantwoorden #241, beslissing #401, K-O9 uit #363) | **Klantantwoorden en beslissingen verwerkt.** (1) Facturatiegegevens (#241, 28/12): soort klant, volledig adres, ondernemingsnummer bij een onderneming, klantnummer in het programma niet verplicht; de factuur gaat **enkel naar de klant van de taak** (V74, deel ontvanger, beantwoord). **Gewijzigd** (id behouden, alle drie nog Gepland): **US-65 AC-2** (voorbeeld "eigenaar en huurder" vervangen; de factuur gaat altijd naar de klant van de taak), **US-65 AC-5** (de verplichte gegevens staan er nu uitdrukkelijk in), **US-65 AC-6** (klantnummer niet verplicht, blokkeert niets). (2) **Nieuw US-65 AC-7 (Gepland #251)**: is het vakje "apart facturatieadres" aangevinkt, dan zijn straat, postcode en gemeente alle drie verplicht; geen hulptekst (beslissing Jurgen, #401, 30/12). (3) Door de klant bevestigd op 30/12/2026 (#241): A69, A75, A79, A81, A82, A83, A84, A86; beantwoord: V63, V77, V84, V88, V89, V90, V91. (4) **V76 beantwoord** (#241, 30/12): de klant maakt de facturen zelf in het programma, niet de boekhouder (to-be stap 7). (5) K-O9 (#363, 30/12): hoort bij het offline-epic; enkel genoteerd in Bijlage B punt 9 als aandachtspunt voor offline fase 2. (6) **Klantantwoorden van 28/12/2026** (#241, 15:04, 15:32 en 15:41): bevestigd A17, A63, A66, A67, A70, A72, A76, A78, A85, A90 en A65 deels (geen afronding); beantwoord V69, V74, V78, V80, V81, V87 en V70 deels (eenheden en grenzen); rechtentabel en vervanging bij afwezigheid bijgewerkt. **Gewijzigd** (id behouden): **US-76 AC-6** (grens nu 7 kalenderdagen in plaats van "V87"; Gepland), **US-60 AC-4** (bron: grenzen bevestigd; Gepland), **US-63 AC-5** (enkel de bron: "tot V69 beantwoord" weg; gebouwd, gedrag ongewijzigd). (7) Afleidingen gemarkeerd als _Aanname_: bij V63 (particulieren en ondernemingen), bij US-65 AC-7 (zonder vinkje geen facturatieadres bewaard), bij V69 (klantvraag #53 beantwoord). Geen story nieuw of vervallen. |
| facturatie 3.14 | 30/12/2026 | #371 (BT-F05) | **Materialen bij het afmelden gebouwd.** US-05 AC-7, US-60 AC-1 en AC-3 tot AC-7 en US-62 AC-2 staan niet meer op Gepland. US-60 AC-2 blijft op Gepland (issue #251): "Ander materiaal" kan ingevuld en bewaard worden, de rest volgt met BT-F07 (in het voorstel), BT-F09 (de backoffice vult de prijs in) en BT-F12 (in het exportbestand); de markering vervalt in BT-F12 (#414). Beslissing van Jurgen op #409 (keuze b): de zoeklijst toont hoogstens 20 materialen en meldt dat er meer zijn. |
| facturatie 3.15 | 31/12/2026 | #372 (bouw BT-F06) | Datamodel van de factuurvoorstellen, de statusovergangen en de leesfuncties gebouwd (migratie `0017_invoice_proposals`); er is nog geen scherm of run. **US-74 AC-4** is bewezen met een databasetest: de markering Gepland is weg. US-14 AC-6 en US-74 AC-1 blijven Gepland: de database kan het, maar de run en de handelingen komen later (BT-F07 en volgende). |

---

## Wijzigingen aan bestaande stories

Deze stories staan in [taakplanning.md](taakplanning.md). De nieuwe en gewijzigde criteria staan ook daar, bij hun story, op Gepland (issue #251) tot ze gebouwd zijn.

| Story en criterium                          | Wat verandert                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Waarom                                                                                    |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| US-05 AC-7 (nieuw)                          | Bij het afmelden ziet de technieker naast uren en notities een deel "Materialen" (US-60), en nergens prijzen of bedragen.                                                                                                                                                                                                                                                                                                                                                                                                                | De technieker vult de materialen in, maar de prijzen zijn niet voor hem (A72).            |
| US-05 AC-1 tot AC-6                         | Ongewijzigd. De zin "de uren worden gebruikt om te factureren" betekent nu dat de uren naar de prijsberekening gaan (US-63).                                                                                                                                                                                                                                                                                                                                                                                                             | Het afmelden zelf verandert niet.                                                         |
| US-12 AC-4 (nieuw, gewijzigd in 3.1)        | Corrigeert de backoffice de uren van een taak in een conceptvoorstel, dan wordt de lijn met de uren opnieuw berekend en is in het voorstel zichtbaar dat de uren gewijzigd zijn.                                                                                                                                                                                                                                                                                                                                                         | Een correctie van de uren verandert nu ook een bedrag.                                    |
| US-12 AC-5 (nieuw, gewijzigd in 3.3)        | Bij een taak in een goedgekeurd, aangeleverd of gefactureerd voorstel kunnen de uren niet gewijzigd worden. De uitleg zegt dat een goedgekeurd voorstel eerst terug naar concept moet, of dat een fout op een gefactureerde factuur in het pakket met een creditnota rechtgezet wordt, waarna het voorstel als Gecrediteerd aangeduid wordt en de taak weer gecorrigeerd kan worden (US-76 AC-5).                                                                                                                                        | Een goedgekeurd of aangeleverd voorstel mag niet meer veranderen.                         |
| US-12 AC-6 (nieuw in 3.3)                   | Het formulier stuurt enkel de nieuwe uren en de reden; bedragen worden op de server opnieuw berekend.                                                                                                                                                                                                                                                                                                                                                                                                                                    | Prijsberekening in de backend (bijlage A).                                                |
| US-12 AC-1 tot AC-3                         | Ongewijzigd, ook "een taak met status Gefactureerd kan niet gewijzigd worden".                                                                                                                                                                                                                                                                                                                                                                                                                                                           |                                                                                           |
| US-13, prioriteit                           | Wordt **Should** (was Must in versie 2). De criteria AC-1 tot AC-3 zijn ongewijzigd. De taakexport blijft bestaan als overzicht en terugvaloptie, met dezelfde kolommen als vandaag (A75, V84). Het exportbestand van de goedgekeurde voorstellen (US-71) is een ander bestand.                                                                                                                                                                                                                                                          | Zodra de facturatie in gebruik is, is de taakexport niet meer de manier om te factureren. |
| US-14 AC-1 tot AC-3                         | Blijven bestaan voor taken die buiten de toepassing gefactureerd zijn, bv. van vóór de startdatum of in een overgangsperiode.                                                                                                                                                                                                                                                                                                                                                                                                            | De klant factureert die taken nog zoals vandaag.                                          |
| US-14 AC-4 (nieuw, gewijzigd in 3.2)        | Een taak in een voorstel dat de backoffice als gefactureerd bevestigde, toont status Gefactureerd, het factuurnummer (als dat is ingevuld) en een link naar het voorstel.                                                                                                                                                                                                                                                                                                                                                                | Gefactureerd volgt nu uit een handmatige bevestiging van het voorstel (US-76).            |
| US-14 AC-5 (nieuw, gewijzigd in 3.5)        | Wordt de factuur in het pakket volledig gecrediteerd en duidt de backoffice het voorstel als Gecrediteerd aan, dan staat de taak terug op Afgewerkt en kan ze in een nieuw voorstel komen. Er is geen losse knop "Markering ongedaan maken" voor zulke taken.                                                                                                                                                                                                                                                                            | Eén model voor een creditnota.                                                            |
| US-14 AC-6 (nieuw, gewijzigd in 3.4)        | Een taak die in een voorstel zit dat meetelt, komt niet in een tweede voorstel; zit ze enkel nog in voorstellen met Gecrediteerd of Vervangen, dan wel in een nieuw voorstel.                                                                                                                                                                                                                                                                                                                                                            | Niets dubbel factureren.                                                                  |
| US-14 AC-7 (nieuw in 3.3, gewijzigd in 3.4) | Een taak in een voorstel met Concept, Goedgekeurd, Aangeleverd of Niet factureren kan niet met AC-1 als gefactureerd gemarkeerd worden, ook niet via een rechtstreeks verzoek aan de server.                                                                                                                                                                                                                                                                                                                                             | Een taak wordt via haar voorstel gefactureerd, niet met de hand.                          |
| US-14 AC-8 (nieuw in 3.3)                   | Een geannuleerde taak komt nooit in een voorstel en kan niet als gefactureerd gemarkeerd worden.                                                                                                                                                                                                                                                                                                                                                                                                                                         | Geannuleerd werk wordt nooit gefactureerd.                                                |
| Overige                                     | US-01 tot US-04 en US-06 tot US-11 zijn niet gewijzigd. Het begrip Afmelden omvat nu ook de materialen, en de taakstatus Gefactureerd betekent nu dat de backoffice bevestigde dat het voorstel in het pakket gefactureerd is (hoofdstuk 5). In de rechtentabel van de basisanalyse gelden de rijen "Gewerkte uren wijzigen", "Afgewerkte taken exporteren" en "Taak markeren als gefactureerd" zoals aangepast in US-12, US-13 en US-14; de nieuwe rechten staan in hoofdstuk 6. De aannames A16 tot A20 zijn aangepast (hoofdstuk 11). | Gevolg van de facturatie.                                                                 |

---

## 3. Huidig proces (as-is): facturatie

### Facturatie vandaag, met versie 2 van de toepassing (vertrekpunt voor versie 3)

Bron: ontwerp `docs/design/taakplanning.md` (B1, B3, B4) en de analyse versie 2 (US-13, US-14).
Hoe de klant in zijn eigen programma factureert (prijzen, btw, nummering, verzending), is niet beschreven (V90).

| #   | Stap                                                                                                           | Wie                   | Bron                          |
| --- | -------------------------------------------------------------------------------------------------------------- | --------------------- | ----------------------------- |
| 1   | Technieker meldt af met gewerkte uren en notities. **Materialen worden niet apart geregistreerd**              | Technieker            | US-05; wijziging 3            |
| 2   | Backoffice kijkt de uren na en corrigeert zo nodig                                                             | Backoffice-medewerker | US-12                         |
| 3   | Backoffice downloadt de afgewerkte taken van een periode als CSV (uren als decimaal getal, zonder prijzen)     | Backoffice-medewerker | US-13; ontwerp B4             |
| 4   | Backoffice maakt de facturen in het eigen programma: prijzen, materialen en btw komen van buiten de toepassing | Backoffice-medewerker | Tweede gesprek; A18; V76; V90 |
| 5   | Backoffice markeert de taken als gefactureerd (kan ongedaan gemaakt worden)                                    | Backoffice-medewerker | US-14; ontwerp B1, B3         |

```mermaid
flowchart LR
    A[Technieker meldt af<br/>uren en notities] --> B[Backoffice kijkt uren na]
    B --> C[CSV-export per periode]
    C --> D[Factureren in eigen programma<br/>prijzen, materialen, btw: buiten de app]
    D --> E[Taken markeren als<br/>Gefactureerd]
```

---

## 4. Knelpunten: facturatie

### Knelpunten bij de facturatie (versie 3)

Wijziging 3 noemt geen knelpunt, enkel het gewenste resultaat ("automatisch, dagelijks, facturen opmaken").
Wat volgt, leiden wij af uit het proces hierboven. Te bevestigen bij de klant (V90):

- Het factureren is handwerk: de uren uit de CSV worden overgenomen in een ander programma, en daar worden prijzen, materialen en btw toegevoegd (A60).
- De gebruikte materialen staan hoogstens in de vrije notities van de afmelding. Ze kunnen vergeten worden bij het factureren, of verkeerd overgenomen (A61).
- Er wordt per periode gefactureerd, niet elke dag. Dat vertraagt de facturatie en dus ook de betaling (A60).
- De markering Gefactureerd is los van de echte factuur: ze kan vergeten of ongedaan gemaakt worden, en er is in de toepassing geen verband tussen een taak en het factuurnummer.
- Er is een vraag van de klant over het **afronden van de uren** (klantvraag, issue #53, nog open). Ook dat gebeurt vandaag buiten de toepassing. _3.13_: de klant antwoordde op 28/12/2026 (issue #241, V69) dat de uren niet afgerond worden.

---

## 5. Gewenst proces (to-be): facturatie

_Gewijzigd in versie 3_: stap 6 (afmelden) krijgt materialen, en stap 8 (export en zelf markeren) wordt
vervangen door de dagelijkse facturatie hieronder. De betekenis van **Gefactureerd** verandert (zie onder).

### Gewenst proces versie 3: facturatie

Bron: wijziging 3 (Jurgen, 21/12/2026): "op basis van gepresteerde tijd en eventuele bijkomende materialen
(vermeld in de afgewerkte taak) moet er automatisch, dagelijks, facturen opgemaakt worden. Daarvoor is dus ook
een prijsberekening nodig in de backend." De rest van dit proces is een voorstel (A60 tot A90).

**Scopebeslissing (V60, beantwoord).** Jurgen koos op 21/12/2026 om 16:16 voor **optie B** (`2026-12-21-antwoorden-facturatie.txt`; comment op issue #241):
"je suggestie is correct; ons systeem moet alle factuurdata aanleveren (uitgevoerde werken, tijd, kosten) maar niet de facturatie zelf afhandelen."
Voor V61 antwoordde hij om 16:29 "Werk voorlopig met een bestand", voor V64 om 16:29 "21% BTW" (zelfde bestand; comments op issue #241).

De toepassing:

- **doet wel**: materialen registreren, prijzen berekenen, elke dag **factuurvoorstellen** klaarzetten, die laten nakijken
  en goedkeuren, en ze **aanleveren aan het boekhoudpakket** van de klant als **exportbestand** dat de backoffice
  downloadt en in het pakket inleest (V61, beslist 21/12/2026 16:29; een rechtstreekse koppeling is "later", hoofdstuk 10);
- **doet niet**: factuurnummers toekennen, wettelijke vermeldingen invullen, pdf-facturen maken, facturen versturen
  (per mail of via Peppol), creditnota's maken, facturen wettelijk bewaren. Dat doet het **boekhoudpakket**.

_Vervallen in versie 3.1_ (21/12/2026, reden: keuze voor optie B): **optie A** ("de toepassing is de bron van de factuur")
en de vergelijkingstabel tussen beide opties. De stories die enkel bij optie A hoorden (US-68, US-69, US-70, US-73)
zijn vervallen; zie hoofdstuk 7.

| #   | Stap                                                                                                                                                                                                                                          | Wie                      | Bron                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------- |
| 1   | Technieker meldt af met gewerkte uren, notities en de **gebruikte materialen** (wat, hoeveel, eenheid)                                                                                                                                        | Technieker               | Wijziging 3; A63                               |
| 2   | Backoffice kijkt uren en materialen na en corrigeert zo nodig                                                                                                                                                                                 | Backoffice-medewerker    | US-12, US-61; A64                              |
| 3   | Elke dag, op een vast moment, maakt de toepassing **conceptvoorstellen** van de afgewerkte taken die na de startdatum afgemeld zijn en nog in geen lopend, gefactureerd of "niet factureren"-voorstel staan                                   | Toepassing (automatisch) | Wijziging 3; tijdstip: A66; startdatum: A87    |
| 4   | De toepassing berekent **op de server** per lijn de prijs (uren maal uurtarief, materialen maal prijs, met de prijzen die golden op de dag van het werk), en daarop **21 % btw** (V64, A65, A84)                                              | Toepassing (automatisch) | Wijziging 3 ("in de backend"); regels: V65–V73 |
| 5   | Backoffice kijkt de conceptvoorstellen na, past ze zo nodig aan en keurt goed                                                                                                                                                                 | Backoffice-medewerker    | A67                                            |
| 6   | Backoffice **downloadt het exportbestand** met de goedgekeurde voorstellen; die krijgen daardoor status **Aangeleverd**                                                                                                                       | Backoffice-medewerker    | V61 (beslist); A81                             |
| 7   | Backoffice leest het bestand in het pakket in; het pakket maakt, nummert en verstuurt de factuur (ook via Peppol als dat moet). _Facturatie 3.13_: de klant maakt de facturen **zelf** in het programma, niet de boekhouder (V76, 30/12/2026) | Backoffice, pakket       | V60; V63; V76; V90                             |
| 8   | Backoffice **bevestigt handmatig** dat de voorstellen in het pakket gefactureerd zijn; lukte het inlezen niet, dan zet ze het voorstel terug naar concept                                                                                     | Backoffice-medewerker    | US-76; A78, A79                                |
| 9   | Bij bevestiging krijgen de taken van het voorstel status **Gefactureerd**                                                                                                                                                                     | Toepassing               | A69                                            |
| 10  | Wordt de factuur later in het pakket gecrediteerd, dan duidt de backoffice het voorstel aan als **Gecrediteerd** (eindstatus); de taken komen vrij voor een nieuw voorstel                                                                    | Backoffice-medewerker    | US-76 AC-5; V89                                |

_Taken met status **Geannuleerd** (ontwerp, P2) komen nooit in een voorstel en worden nooit gefactureerd._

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
    T->>T: Op de server: prijzen berekenen (21 % btw), conceptvoorstellen maken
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
        B->>T: Aanpassen, opnieuw goedkeuren (nieuwe versie) en opnieuw exporteren
    end
    opt Later: factuur gecrediteerd in het pakket
        B->>T: Voorstel aanduiden als "Gecrediteerd", met reden
        T->>T: Taken terug "te factureren"; volgende dagelijkse run maakt een nieuw voorstel
    end
```

### Status van een factuurvoorstel (voorstel, A68)

_Gewijzigd in versie 3.1_: de factuurstatussen van optie A (Definitief, Verzonden) zijn **vervallen**.
_Gewijzigd in versie 3.2_: de status **Geweigerd** is **vervallen** (er komt geen antwoord van het pakket); de backoffice zet
een voorstel dat niet ingelezen kon worden zelf terug naar Concept.
_Gewijzigd in versie 3.3_ (review #242): **één model voor een creditnota**: het voorstel krijgt de eindstatus
**Gecrediteerd** en blijft afgesloten; de terugweg Gefactureerd → Concept is **vervallen**. Nieuw: de eindstatus
**Niet factureren**. Elk voorstel heeft een vast **voorstelnummer** en een **versie** (A83).
_Gewijzigd in versie 3.4_ (herreview): nieuwe eindstatus **Vervangen** na "Toch factureren"; Gecrediteerd enkel bij een
**volledige** creditnota.

| Status              | Betekenis                                                                                                                                                                                                                                 | Wie zet deze status                | Eindstatus?                                                                             |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------- |
| **Concept**         | Automatisch klaargezet of aangepast; prijzen worden herberekend bij elke wijziging (A65); kan gewijzigd of verwijderd worden                                                                                                              | Toepassing (dagelijks), backoffice | Nee                                                                                     |
| **Goedgekeurd**     | Nagekeken en goedgekeurd; prijzen vastgezet (A80); klaar om te exporteren; kan niet meer gewijzigd worden (enkel teruggezet naar Concept zolang het niet aangeleverd is)                                                                  | Backoffice                         | Nee                                                                                     |
| **Aangeleverd**     | Opgenomen in een gedownload exportbestand, met voorstelnummer en versie; wacht op de handmatige bevestiging                                                                                                                               | Toepassing (bij het downloaden)    | Nee                                                                                     |
| **Gefactureerd**    | De backoffice bevestigde handmatig dat het in het pakket gefactureerd is. Een **gedeeltelijke** correctie in het pakket verandert niets aan deze status (A79)                                                                             | Backoffice                         | Nee (enkel nog naar Gecrediteerd)                                                       |
| **Gecrediteerd**    | _Nieuw in 3.3, verduidelijkt in 3.4_: de factuur is in het pakket **volledig** gecrediteerd. Het voorstel blijft afgesloten en ongewijzigd; de taken komen vrij voor een **nieuw** voorstel (nieuw voorstelnummer)                        | Backoffice, met reden              | **Ja**                                                                                  |
| **Niet factureren** | _Nieuw in 3.3_: de backoffice besliste dat dit werk niet gefactureerd wordt (bv. garantie, gratis nazicht). Zolang het voorstel deze status heeft, komt de taak **niet** automatisch opnieuw in een voorstel                              | Backoffice, met reden              | **Ja**, tenzij de backoffice "Toch factureren" kiest; dan wordt het **Vervangen** (A90) |
| **Vervangen**       | _Nieuw in 3.4_: de backoffice koos "Toch factureren" bij een voorstel met Niet factureren. Het voorstel blijft afgesloten en ongewijzigd, **telt niet meer mee**, en de taak komt vrij voor een **nieuw** voorstel (nieuw voorstelnummer) | Backoffice, met reden              | **Ja**                                                                                  |
| ~~**Geweigerd**~~   | _Vervallen in 3.2_                                                                                                                                                                                                                        | —                                  | —                                                                                       |

**Welke voorstellen tellen mee** (_nieuw in 3.4_). Een taak "zit in een voorstel" zolang dat voorstel de status Concept,
Goedgekeurd, Aangeleverd, Gefactureerd of Niet factureren heeft. Voorstellen met **Gecrediteerd** of **Vervangen** tellen
**niet** mee: de taak is dan weer vrij voor een nieuw voorstel.

```mermaid
flowchart LR
    C[Concept] -->|backoffice keurt goed| G[Goedgekeurd]
    C -->|backoffice verwijdert:<br/>taak terug te factureren| X[Weg]
    C -->|niet factureren, met reden| N[Niet factureren]
    N -->|toch factureren, met reden| V[Vervangen<br/>eindstatus]
    G -->|terug naar concept,<br/>zolang niet aangeleverd| C
    G -->|exportbestand downloaden| A[Aangeleverd]
    A -->|backoffice bevestigt<br/>handmatig| F[Gefactureerd]
    A -->|inlezen mislukt: terugzetten,<br/>met reden, versie +1| C
    F -->|volledige creditnota<br/>in het pakket, met reden| K[Gecrediteerd<br/>eindstatus]
```

Na **Gecrediteerd** of **Vervangen** komt de taak terug als "te factureren" en maakt de volgende dagelijkse run een
**nieuw** voorstel, met een nieuw voorstelnummer. Het oude voorstel blijft zoals het was.

**Wat als de factuur in het pakket anders is dan het voorstel?** Het boekhoudpakket is de bron van de echte factuur.
Wijzigt iemand daar een bedrag of een lijn, of past de boekhouder het btw-tarief aan, dan weet de toepassing dat niet en
past ze niets aan (A79). _Gewijzigd in 3.2_: het tonen van een verschil in totaal is vervallen, want er komt niets terug
uit het pakket. Bij de handmatige bevestiging kan de backoffice het factuurnummer invullen.

### Wat verandert er aan de taakstatus Gefactureerd (A69)

- **Vandaag** zet de backoffice de status zelf, en kan ze die ongedaan maken (US-14).
- **Versie 3.3**: een taak wordt **Gefactureerd** als de backoffice het voorstel waarin ze staat **handmatig bevestigt**
  (US-76). Zolang ze in een lopend voorstel staat (Concept, Goedgekeurd, Aangeleverd), blijft ze **Afgewerkt**, maar is ze
  "in een voorstel": ze komt niet in een tweede voorstel en kan niet met US-14 handmatig op Gefactureerd gezet worden
  (US-14 AC-7). Staat ze in een voorstel met **Niet factureren**, dan blijft ze Afgewerkt maar komt ze niet meer
  automatisch in een voorstel, tot de backoffice "Toch factureren" kiest; dan wordt dat voorstel **Vervangen** (A90).
  Wordt de factuur in het pakket **volledig** gecrediteerd, dan krijgt het voorstel de eindstatus **Gecrediteerd** en staat
  de taak terug op Afgewerkt, klaar voor een nieuw voorstel (US-76 AC-5). Een gedeeltelijke correctie gebeurt enkel in het
  pakket (A79). Zie US-14 en US-76.
- Taken die vóór de **startdatum** van de facturatie afgemeld zijn, komen nooit in een voorstel (A87); die factureert de
  klant zoals vandaag (US-13, US-14).
- De technieker blijft voor Gefactureerd "Afgewerkt" zien (ontwerp, T1).

---

## 6. Rollen en rechten: facturatie

### Rechten voor de facturatie (versie 3.3, voorstel: A67, A72; te bevestigen: V81)

_Versie 3.13_: **bevestigd door de klant, 28/12/2026** (issue #241, V81): de zaakvoerder en de kantoormedewerker
(backoffice-medewerker) mogen allebei prijzen wijzigen en voorstellen goedkeuren; de technieker ziet geen prijzen (A67, A72).

_Gewijzigd in versie 3_: de rijen "Gewerkte uren wijzigen na afmelding", "Afgewerkte taken exporteren" en
"Taak markeren als gefactureerd" hierboven gelden zoals aangepast in US-12, US-13 en US-14.
_Gewijzigd in versie 3.1_ (optie B): de rijen over definitieve facturen, factuurnummers, creditnota's, versturen en
bedrijfsgegevens zijn **vervallen**; dat gebeurt in het boekhoudpakket, met de rechten van dat pakket.

| Actie                                                                                        | Backoffice-medewerker (en zaakvoerder)                                         | Technieker                         | Toepassing (automatisch)                                                                           |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------- |
| Materialen invullen bij het afmelden                                                         | Nee (zoals afmelden, V10)                                                      | Ja, enkel bij eigen opgepikte taak | —                                                                                                  |
| Materialen corrigeren na afmelding                                                           | Ja, zolang de taak niet in een goedgekeurd of aangeleverd voorstel staat (A64) | Nee                                | —                                                                                                  |
| Eigen ingevulde materialen (aantallen) zien                                                  | Ja                                                                             | Ja, enkel lezen                    | —                                                                                                  |
| **Prijzen, tarieven en bedragen zien**                                                       | Ja                                                                             | **Nee** (A72)                      | —                                                                                                  |
| Uurtarieven en materiaallijst beheren                                                        | Ja, beiden (V81, bevestigd 28/12/2026)                                         | Nee                                | —                                                                                                  |
| Facturatiegegevens van klanten beheren                                                       | Ja                                                                             | Nee                                | —                                                                                                  |
| Conceptvoorstellen maken                                                                     | Ja (opnieuw laten berekenen)                                                   | Nee                                | Ja, dagelijks                                                                                      |
| Conceptvoorstel aanpassen of verwijderen                                                     | Ja                                                                             | Nee                                | —                                                                                                  |
| Voorstel goedkeuren                                                                          | Ja, beiden (V81, bevestigd 28/12/2026)                                         | Nee                                | **Nee**, nooit zelf (A67)                                                                          |
| Exportbestand voor het pakket downloaden (aanleveren)                                        | Ja (_gewijzigd in 3.2_: enkel via het exportbestand)                           | Nee                                | **Nee** (_gewijzigd in 3.2_: geen automatisch aanleveren)                                          |
| Aangeleverd voorstel wijzigen                                                                | **Nee**; enkel na terugzetten naar concept, met reden (US-76)                  | Nee                                | Nee                                                                                                |
| Voorstel handmatig als gefactureerd bevestigen, of terugzetten                               | Ja, met reden bij terugzetten (US-76)                                          | Nee                                | Nee (_gewijzigd in 3.2_: geen antwoord van het pakket)                                             |
| Voorstel aanduiden als Gecrediteerd of Niet factureren (_nieuw in 3.3_)                      | Ja, met reden (US-67 AC-5, US-76 AC-5)                                         | Nee                                | Nee                                                                                                |
| "Toch factureren" bij een voorstel met Niet factureren; het wordt Vervangen (_nieuw in 3.5_) | Ja, met reden (US-67 AC-10, A90)                                               | Nee                                | Nee                                                                                                |
| Startdatum van de facturatie (_nieuw in 3.3, gewijzigd in 3.4_)                              | Nee                                                                            | Nee                                | — (_geen rol_: configuratie per installatie, ingesteld door Elmija bij de ingebruikname; A87, V92) |
| De dagelijkse run starten (_nieuw in 3.3_)                                                   | Enkel opnieuw starten na een mislukking (US-66 AC-6)                           | Nee                                | Ja, de geplande start; **nooit anoniem** (Bijlage A)                                               |
| ~~Factuur definitief maken, nummeren, versturen, crediteren; bedrijfsgegevens instellen~~    | _Vervallen in versie 3.1_: in het boekhoudpakket                               | —                                  | —                                                                                                  |

**Technieker en de facturatieschermen** (_nieuw in 3.3_, review #242; volgens ADR-0010). Opent een technieker
"Te factureren", een voorstel, de tarieven, de materiaalprijzen of het exportbestand via een rechtstreekse URL, dan krijgt
hij de gewone **"niet gevonden"-pagina (HTTP 404)**, dezelfde als voor een pagina die niet bestaat. Zo verraadt de
toepassing niet dat het voorstel bestaat. Een niet aangemelde bezoeker gaat naar de aanmeldpagina, zoals vandaag.

**Vervanging bij afwezigheid voor de facturatie.** Is wie goedkeurt afwezig, dan blijven de conceptvoorstellen
gewoon staan tot iemand met dezelfde rechten ze nakijkt. Er gaat niets automatisch weg (A67). Bij A15 (zaakvoerder
en backoffice hebben dezelfde rechten) kan de ene de andere vervangen. Mag enkel de zaakvoerder goedkeuren (V81),
dan is er niemand die vervangt: dat moet de klant dan zelf regelen.
_Versie 3.13_: **bevestigd door de klant, 28/12/2026** (issue #241, V81): beiden mogen goedkeuren en vervangen elkaar; zijn
ze allebei afwezig, dan wachten de voorstellen tot een van beiden terug is.

---

## 7. User stories (US-60 tot US-76)

**Versie 3 (facturatie)**: nieuwe stories **US-60 tot US-76** (US-15 tot US-26 en US-40 en hoger zijn in gebruik
op andere branches). Gewijzigd: **US-05**, **US-12**, **US-13**, **US-14**.
**Versie 3.1** (V60 beantwoord: optie B, 21/12/2026): **vervallen** US-68, US-69, US-70, US-73; **gewijzigd** US-12, US-14,
US-61, US-65, US-66, US-67, US-71 (wordt Must), US-72, US-74; **nieuw** US-76.
**Versie 3.2** (V61: exportbestand; V64: 21 % btw; 21/12/2026 16:29): **gewijzigd** US-14, US-62, US-63, US-65, US-66,
US-67, US-71, US-72, US-74, US-75, US-76. Geen nieuwe of vervallen stories.
**Versie 3.3** (review #242): **gewijzigd** US-12, US-14, US-60, US-61, US-62, US-63, US-65, US-66, US-67, US-71, US-72,
US-74, US-75, US-76. Geen nieuwe of vervallen stories.
Volgorde in de flow: US-05 + **US-60**, **US-61**, US-12, **US-66**, **US-63**, **US-67**, **US-71**, **US-76**.
Voorwaarden vooraf: **US-62**, **US-65**.

### US-60 Materialen registreren bij het afmelden (Must) _nieuw in versie 3_

**Als** technieker **wil ik** bij het afmelden invullen welke materialen ik gebruikt heb, hoeveel en in welke eenheid **zodat** ze correct aangerekend worden en niet vergeten worden.
Bron: wijziging 3, 21/12/2026 ("eventuele bijkomende materialen (vermeld in de afgewerkte taak)"). Vorm: A63. Vandaag bestaat dit niet (US-05, ontwerp T3).

- **US-60 AC-1:** **Gegeven** ik meld een opgepikte taak af
  **Wanneer** ik "Materiaal toevoegen" kies, een materiaal uit de lijst zoek en kies, en een aantal invul
  **Dan** staat het materiaal met aantal en eenheid (bv. "2 stuks", "1,5 meter") in de afmelding.
- **US-60 AC-2 (Gepland #251):** _(gewijzigd in 3.3)_ **Gegeven** het materiaal staat niet in de lijst
  **Wanneer** ik "Ander materiaal" kies
  **Dan** kan ik een korte omschrijving (hoogstens 200 tekens, A85), een aantal en een eenheid invullen; de backoffice vult de prijs later in (US-61). De omschrijving is **door de technieker getypte tekst** en komt in het voorstel en het exportbestand; ze wordt daarom behandeld als onbetrouwbare invoer (Bijlage A, "Exportbestand en CSV-injectie"). _(BT-F05 bouwde het invullen en bewaren. Het voorstel volgt met BT-F07, de prijs met BT-F09 en het exportbestand met BT-F12; daar vervalt de markering.)_
- **US-60 AC-3:** **Gegeven** ik heb geen materiaal gebruikt
  **Wanneer** ik afmeld zonder materialen
  **Dan** lukt dat; materialen zijn niet verplicht ("eventuele", wijziging 3).
- **US-60 AC-4:** **Gegeven** ik vul een aantal in
  **Wanneer** het aantal nul, negatief, hoger dan 999,99 of met meer dan 2 decimalen is (grenzen: A85, bevestigd door de klant op 28/12/2026, V70)
  **Dan** krijg ik een melding en wordt er niets bewaard; ook de server controleert dit.
- **US-60 AC-5:** **Gegeven** ik ben technieker
  **Wanneer** ik materialen kies of mijn afgewerkte taak bekijk
  **Dan** zie ik geen prijzen of bedragen (A72).
- **US-60 AC-6:** **Gegeven** ik gebruik een gsm
  **Wanneer** ik materialen toevoeg
  **Dan** kan ik zoeken in de lijst met enkele letters en het aantal kiezen met grote knoppen, zonder in te zoomen.
- **US-60 AC-7:** **Gegeven** een afgemelde taak
  **Wanneer** ik ze opnieuw open
  **Dan** zie ik de materialen die ik invulde, enkel lezen (zoals de uren, US-05).

### US-61 Materialen nakijken en corrigeren (Must) _nieuw in versie 3_

**Status:** Gepland (issue #251).

**Als** backoffice-medewerker **wil ik** de materialen van een afgewerkte taak nakijken en corrigeren **zodat** er geen verkeerd of vergeten materiaal gefactureerd wordt.
Bron: volgt uit wijziging 3 en het patroon van US-12; A64.

- **US-61 AC-1:** **Gegeven** een afgewerkte taak met materialen
  **Wanneer** ik de taak open
  **Dan** zie ik per materiaal de omschrijving, het aantal, de eenheid, de prijs en het bedrag.
- **US-61 AC-2:** _(gewijzigd in 3.1)_ **Gegeven** een afgewerkte taak die niet in een goedgekeurd, aangeleverd of gefactureerd voorstel staat
  **Wanneer** ik een materiaal toevoeg, een aantal wijzig of een materiaal schrap, een reden invul en bewaar
  **Dan** wordt de wijziging bewaard, blijft zichtbaar wat de technieker oorspronkelijk invulde, met wie en wanneer er gecorrigeerd werd.
- **US-61 AC-3:** _(gewijzigd in 3.1)_ **Gegeven** een "ander materiaal" zonder prijs
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt de taak wel in een conceptvoorstel, maar kan dat voorstel niet goedgekeurd worden tot de prijs ingevuld is ("Vul de prijs in voor: koperen bocht 1/4"). Een ingevulde prijs van € 0,00 telt als ingevuld en blokkeert niets (A91). _(Verduidelijkt in 3.5.)_
- **US-61 AC-4:** _(gewijzigd in 3.1)_ **Gegeven** een taak in een goedgekeurd, aangeleverd of gefactureerd voorstel
  **Wanneer** ik de materialen probeer te wijzigen
  **Dan** kan dat niet (zie US-12 AC-5).
- **US-61 AC-5:** _(nieuw in 3.3)_ **Gegeven** ik vul een prijs in voor "ander materiaal" of corrigeer een aantal
  **Wanneer** de prijs negatief is, hoger dan € 10 000,00 per eenheid, of meer dan 2 decimalen heeft, of het aantal buiten de grenzen van US-60 AC-4 valt (A85)
  **Dan** krijg ik een melding en wordt er niets bewaard; de server controleert dezelfde grenzen. Een prijs van **€ 0,00 mag** (bv. een gratis onderdeel bij garantie). _(Gewijzigd in 3.4.)_

### US-62 Uurtarieven en materiaallijst beheren (Must) _nieuw in versie 3_

**Als** backoffice-medewerker (of zaakvoerder) **wil ik** de uurtarieven en de materiaallijst met prijzen beheren **zodat** de toepassing de juiste prijzen berekent.
Bron: wijziging 3 ("prijsberekening"). Welke tarieven er zijn en wie ze beheert: V65 tot V73, V81. Voorlopig: A65.

_Gewijzigd in versie 3.3_: prijzen krijgen een datum **"geldig vanaf"** (ook materiaalprijzen), elke prijsversie wordt
bewaard (A86), conceptvoorstellen worden automatisch herberekend (A65), en er zijn grenzen op bedragen (A85).

- **US-62 AC-1 (Gepland #251):** _(gewijzigd in 3.3)_ **Gegeven** ik ben aangemeld als backoffice-medewerker
  **Wanneer** ik het uurtarief invul (bedrag in euro, exclusief btw) met een datum "geldig vanaf" en bewaar
  **Dan** gebruikt de toepassing dat tarief voor taken die op of na die datum afgemeld zijn (A65).
- **US-62 AC-2:** _(gewijzigd in 3.3)_ **Gegeven** een materiaallijst
  **Wanneer** ik een materiaal toevoeg met omschrijving, eenheid en verkoopprijs per eenheid (exclusief btw) met een datum "geldig vanaf"
  **Dan** kan de technieker het kiezen bij het afmelden (US-60).
- **US-62 AC-3 (Gepland #251):** **Gegeven** een materiaal dat niet meer gebruikt wordt
  **Wanneer** ik het uitschakel
  **Dan** verschijnt het niet meer in de keuzelijst van de technieker, maar blijft het zichtbaar op oude taken en voorstellen.
- **US-62 AC-4 (Gepland #251):** _(gewijzigd in 3.3)_ **Gegeven** ik wijzig een prijs of tarief
  **Wanneer** ik bewaar
  **Dan** wordt een **nieuwe prijsversie** bewaard met "geldig vanaf", wie en wanneer; de vorige versie blijft bewaard (A86). Goedgekeurde, aangeleverde, gefactureerde en afgesloten voorstellen veranderen niet.
- **US-62 AC-5 (Gepland #251):** _(gewijzigd in 3.3)_ **Gegeven** er staan conceptvoorstellen klaar voor taken die op of na de nieuwe "geldig vanaf"-datum afgemeld zijn
  **Wanneer** ik de prijs bewaar
  **Dan** worden die conceptvoorstellen automatisch herberekend, en zie ik hoeveel concepten aangepast werden. Een prijs die de backoffice in een concept met de hand aanpaste (US-67 AC-2), blijft staan.
- **US-62 AC-6:** **Gegeven** ik ben technieker
  **Wanneer** ik de tarieven of de prijzen van de materiaallijst probeer te openen
  **Dan** kan dat niet (zie hoofdstuk 6: gewone 404).
- **US-62 AC-7 (Gepland #251):** _(nieuw in 3.1, gewijzigd in 3.2)_ **Gegeven** het boekhoudpakket werkt met eigen artikelcodes (V90)
  **Wanneer** ik een materiaal of het uurtarief beheer
  **Dan** kan ik de bijbehorende code van het pakket invullen, zodat die in het exportbestand komt. (Btw-codes vervallen: er is één tarief, A82.)
- **US-62 AC-8:** _(nieuw in 3.3)_ **Gegeven** ik vul een uurtarief of materiaalprijs in
  **Wanneer** de prijs negatief is, hoger dan € 10 000,00, of meer dan 2 decimalen heeft (A85)
  **Dan** krijg ik een melding en wordt er niets bewaard; de server controleert dezelfde grenzen. Een prijs van **€ 0,00 mag** (bv. een gratis onderdeel bij garantie). _(Gewijzigd in 3.4: € 0,00 was eerst verboden.)_
- **US-62 AC-9:** _(nieuw in 3.5)_ **Gegeven** ik bewaar een **uurtarief** van € 0,00
  **Wanneer** ik op bewaren klik
  **Dan** krijg ik eerst de waarschuwing "Een uurtarief van € 0,00 betekent dat alle arbeid gratis aangerekend wordt. Toch bewaren?"; pas na bevestigen wordt het tarief bewaard (A91). Een materiaalprijs van € 0,00 geeft geen waarschuwing.

### US-63 Prijs van een afgewerkte taak berekenen (Must) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** dat de toepassing per afgewerkte taak automatisch de prijs berekent **zodat** ik die niet zelf moet uitrekenen.
Bron: wijziging 3 ("Daarvoor is dus ook een prijsberekening nodig in de backend"). Rekenregels: voorlopig A65; te bevestigen in V65 tot V73. Btw: **één tarief van 21 %** (V64, beslist door Jurgen op 21/12/2026 16:29; A82).

_Gewijzigd in versie 3.2_: AC-2 en AC-3 (btw-keuze per taak of klant) zijn vervangen door één vast tarief.
_Gewijzigd in versie 3.3_ (review #242): de berekening gebeurt **enkel op de server** (AC-7), met een vaste afrondingsregel
(A84, AC-4) en de prijzen die golden op de dag van het werk (A65, AC-8).

- **US-63 AC-1:** **Gegeven** een afgewerkte taak met 1u30 gewerkt (na correctie), een uurtarief van € 60,00 en 2 stuks van een materiaal van € 12,50
  **Wanneer** de prijs berekend wordt
  **Dan** zijn er twee lijnen: "Arbeid 1,5 uur × € 60,00 = € 90,00" en "Materiaal 2 stuks × € 12,50 = € 25,00", samen € 115,00 exclusief btw. _(Bedragen zijn een rekenvoorbeeld, geen tarief van de klant.)_
- **US-63 AC-2:** _(gewijzigd in 3.2)_ **Gegeven** het voorbeeld van AC-1 (€ 115,00 exclusief btw)
  **Wanneer** de btw berekend wordt
  **Dan** rekent de toepassing **21 %** btw: € 24,15 btw, € 139,15 inclusief btw. Elke lijn en elke klant krijgt hetzelfde tarief.
- **US-63 AC-3 (Gepland #251):** _(gewijzigd in 3.2)_ **Gegeven** een klant waarvoor in werkelijkheid een ander tarief of verlegging geldt
  **Wanneer** het voorstel gemaakt wordt
  **Dan** rekent de toepassing toch 21 %; het tarief wordt in het boekhoudpakket aangepast (A82). De toepassing biedt geen keuze voor 6 % of verlegging.
- **US-63 AC-4:** _(gewijzigd in 3.3)_ **Gegeven** een taak met 0u15 gewerkt aan een uurtarief van € 55,55 en 1,5 meter materiaal aan € 12,33 per meter
  **Wanneer** de prijs berekend wordt (afrondingsregel A84: elk lijnbedrag op de cent, halve cent naar boven; btw op het totaal van de lijnen, op de cent, halve cent naar boven)
  **Dan** is de lijn arbeid 0,25 × € 55,55 = € 13,8875, afgerond **€ 13,89**; de lijn materiaal 1,5 × € 12,33 = € 18,495, afgerond **€ 18,50**; het totaal exclusief btw **€ 32,39**; de btw 21 % × € 32,39 = € 6,8019, afgerond **€ 6,80**; het totaal inclusief btw **€ 39,19**. Dezelfde taak geeft altijd hetzelfde bedrag. _(Rekenvoorbeeld, geen tarief van de klant.)_
- **US-63 AC-5:** **Gegeven** de uren
  **Wanneer** de prijs berekend wordt
  **Dan** worden de uren gebruikt zoals ingevuld of gecorrigeerd, zonder afronding. _(Gewijzigd in 3.13, enkel de bron: de klant bevestigde op 28/12/2026 dat de uren niet afgerond worden, V69; eerder stond hier "tot klantvraag #53 en V69 beantwoord zijn". Het gedrag is hetzelfde.)_
- **US-63 AC-6:** **Gegeven** een verplaatsing
  **Wanneer** de prijs berekend wordt
  **Dan** wordt er geen verplaatsing aangerekend (A16), tenzij V67 anders beslist.
- **US-63 AC-7 (Gepland #251):** _(nieuw in 3.3)_ **Gegeven** een scherm waarop een voorstel, een prijs of een aantal bewaard wordt
  **Wanneer** het formulier naar de server gaat
  **Dan** stuurt het enkel invoer (aantallen, eenheidsprijzen, omschrijvingen, reden), **nooit** lijnbedragen, btw of totalen. Stuurt een verzoek toch zulke waarden mee, dan negeert de server ze en berekent hij alles zelf; een test bewijst dat.
- **US-63 AC-8 (Gepland #251):** _(nieuw in 3.3)_ **Gegeven** een uurtarief van € 60,00 geldig vanaf 01/01 en € 65,00 geldig vanaf 01/03, en een taak afgemeld op 28/02 die op 02/03 in een concept komt
  **Wanneer** de prijs berekend wordt
  **Dan** gebruikt de toepassing € 60,00: de prijs die gold op de **dag van het werk** (dag van afmelden), niet die van de dag van berekenen (A65).

### US-64 Klantspecifieke tarieven en kortingen (Could) _nieuw in versie 3_

**Als** backoffice-medewerker **wil ik** voor een klant een ander tarief of een korting instellen **zodat** afspraken met vaste klanten automatisch toegepast worden.
Bron: niet in de input; enkel als de klant dit nodig heeft (V71, V72). Niet in de kleinste eerste versie (A65).

- **US-64 AC-1:** **Gegeven** een klant met een afgesproken uurtarief
  **Wanneer** de prijs van zijn taak berekend wordt
  **Dan** gebruikt de toepassing het tarief van de klant in plaats van het gewone tarief.
- **US-64 AC-2:** **Gegeven** een conceptvoorstel
  **Wanneer** ik een korting toevoeg (bedrag of percentage, V71)
  **Dan** staat de korting als aparte lijn in het voorstel en wordt de 21 % btw op het bedrag na korting berekend (te bevestigen door de boekhouder).

### US-65 Facturatiegegevens van de klant (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Als** backoffice-medewerker **wil ik** bij een klant de gegevens bijhouden die het boekhoudpakket nodig heeft om te factureren **zodat** het voorstel juist is en in het pakket bij de juiste klant terechtkomt.
Bron: volgt uit wijziging 3. _Gewijzigd in 3.1_: welke gegevens nodig zijn, bepaalt vooral het pakket (V90, V83); V62 is vervallen. Voorlopig: A76. _Versie 3.13_: welke gegevens nodig zijn, bevestigde de klant op 28/12/2026 (issue #241): soort klant, volledig adres, ondernemingsnummer bij een onderneming, en een klantnummer in het programma dat niet verplicht is. Het apart facturatieadres volgt de beslissing van Jurgen in #401 (30/12/2026).

_Versie 3.1, verduidelijkt in 3.3_: AC-3 (facturatie-e-mailadres) is **vervallen**, omdat het pakket de factuur verstuurt (US-70 vervallen). Moet het e-mailadres toch in het exportbestand staan, dan volgt dat uit V83. Erbij komt AC-6.

- **US-65 AC-1:** **Gegeven** een klant
  **Wanneer** ik de klant bewerk
  **Dan** kan ik aanduiden of het een **particulier** of een **onderneming** is, en bij een onderneming het ondernemingsnummer (btw-nummer) invullen.
- **US-65 AC-2 (Gepland #251):** _(gewijzigd in 3.13)_ **Gegeven** een klant die zijn facturen op een ander adres wil krijgen dan zijn klantadres (bv. het adres van zijn zetel)
  **Wanneer** ik een apart facturatieadres invul
  **Dan** komt dat adres in het voorstel en blijft het werkadres bij de taak. Het voorstel is altijd voor de **klant van de taak**: een andere ontvanger (bv. een eigenaar of syndicus) is niet mogelijk (V74, klant, 28/12/2026).
- **US-65 AC-3 (Vervallen 21/12/2026):** ~~facturatie-e-mailadres om de factuur te versturen~~ _Vervallen in 3.1_ (versturen gebeurt in het pakket).
- **US-65 AC-4:** **Gegeven** een onderneming
  **Wanneer** ik een ondernemingsnummer invul in een verkeerde vorm
  **Dan** krijg ik een melding en wordt er niets bewaard.
- **US-65 AC-5 (Gepland #251):** _(gewijzigd in 3.13)_ **Gegeven** een klant zonder soort klant, zonder volledig adres (straat en nummer, postcode en gemeente van het facturatieadres, of anders van het klantadres), of, bij een onderneming, zonder ondernemingsnummer
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt zijn taak in een conceptvoorstel met de melding welk gegeven ontbreekt, en kan het voorstel niet goedgekeurd worden. Een ontbrekend klantnummer in het programma is geen probleem (AC-6). _(Verplichte gegevens volgens de klant, 28/12/2026, issue #241.)_
- **US-65 AC-6 (Gepland #251):** _(nieuw in 3.1, gewijzigd in 3.13)_ **Gegeven** een klant die ook in het boekhoudpakket bestaat
  **Wanneer** ik de klant bewerk
  **Dan** kan ik het klantnummer van het pakket invullen (V83), zodat het in het exportbestand komt en het voorstel bij de juiste klant in het pakket terechtkomt. Het klantnummer is **niet verplicht**: zonder klantnummer kan de klant bewaard en het voorstel goedgekeurd worden (klant, 28/12/2026). _(Gewijzigd in 3.2: niet via een koppeling.)_
- **US-65 AC-7 (Gepland #251):** _(nieuw in 3.13)_ **Gegeven** ik bewerk een klant en vink het vakje voor een apart facturatieadres aan
  **Wanneer** ik bewaar zonder straat en nummer, postcode of gemeente van het facturatieadres in te vullen
  **Dan** krijg ik bij elk ontbrekend veld een melding en wordt er niets bewaard; de server controleert hetzelfde. Bij het vakje staat geen hulptekst. _(Beslissing Jurgen, 30/12/2026, issue #401.)_ _Aanname_ (uit de gebouwde toepassing, niet uit #401): is het vakje niet aangevinkt, dan wordt er geen facturatieadres bewaard.
- _Versie 3.2_: een **btw-keuze per klant** is er niet (één tarief van 21 %, A82). Of het pakket weet dat een klant een onderneming is, volgt uit soort klant en ondernemingsnummer (AC-1).

### US-66 Dagelijks automatisch factuurvoorstellen opmaken (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Status:** Gepland (issue #251).

**Als** backoffice-medewerker **wil ik** dat de toepassing elke dag automatisch factuurvoorstellen opmaakt van de afgewerkte taken **zodat** er snel en zonder overtypen gefactureerd wordt.
Bron: wijziging 3 ("automatisch, dagelijks, facturen opgemaakt"); _gewijzigd in 3.1_: de toepassing maakt **voorstellen**, het pakket de factuur (V60, optie B). Tijdstip: A66, V80. Bundeling: A70, V74. Concept eerst: A67.

- **US-66 AC-1:** _(gewijzigd in 3.3)_ **Gegeven** er zijn vandaag drie taken afgemeld (na de startdatum, A87) die nog in geen voorstel staan
  **Wanneer** de dagelijkse facturatie loopt (A66)
  **Dan** staan er drie **conceptvoorstellen** klaar (één per taak, A70), elk met een eigen **voorstelnummer**, versie 1, en de berekende prijs (US-63).
- **US-66 AC-8:** _(nieuw in 3.3, gewijzigd in 3.4)_ **Gegeven** een taak die vóór de startdatum van de facturatie afgemeld werd, een geannuleerde taak, of een taak in een voorstel dat nog de status "Niet factureren" heeft (niet: een voorstel dat na "Toch factureren" **Vervangen** is)
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt die taak in geen enkel voorstel.
- **US-66 AC-10:** _(nieuw in 3.4)_ **Gegeven** een taak waarvan het enige voorstel na "Toch factureren" de status Vervangen heeft, of na een volledige creditnota de status Gecrediteerd
  **Wanneer** de dagelijkse facturatie loopt
  **Dan** komt de taak in een nieuw conceptvoorstel.
- **US-66 AC-9:** _(nieuw in 3.3)_ **Gegeven** de dagelijkse run wordt gestart door iets anders dan de geplande start of een aangemelde backoffice-gebruiker (bv. een anonieme oproep van het startadres, of een oproep zonder het juiste geheim)
  **Wanneer** die oproep binnenkomt
  **Dan** start de run niet, wordt er niets gemaakt, en wordt de weigering vastgelegd (Bijlage A, "Dagelijkse run").
- **US-66 AC-2:** **Gegeven** de dagelijkse facturatie liep gisteren niet (bv. storing)
  **Wanneer** ze vandaag loopt
  **Dan** worden ook de taken van gisteren meegenomen, en geen enkele taak komt in twee voorstellen.
- **US-66 AC-3:** **Gegeven** de dagelijkse facturatie loopt twee keer op dezelfde dag (bv. herstart)
  **Wanneer** ze klaar is
  **Dan** zijn er geen dubbele voorstellen.
- **US-66 AC-4:** **Gegeven** de dagelijkse facturatie is gelopen
  **Wanneer** ik mij aanmeld als backoffice-medewerker
  **Dan** zie ik hoeveel voorstellen er klaarstaan, hoeveel ervan een probleem hebben (bv. ontbrekende prijs of klantgegeven) en hoeveel aangeleverd zijn maar nog niet bevestigd (US-76). _(Gewijzigd in 3.2.)_
- **US-66 AC-5:** _(gewijzigd in 3.1)_ **Gegeven** een conceptvoorstel
  **Wanneer** de dagelijkse facturatie klaar is
  **Dan** is er **niets** aan het boekhoudpakket aangeleverd (A67).
- **US-66 AC-6:** **Gegeven** de dagelijkse facturatie loopt vast of mislukt
  **Wanneer** ik mij aanmeld
  **Dan** zie ik dat ze niet gelukt is en kan ik ze opnieuw starten; Jurgen krijgt een melding per e-mail (A66, A89).
- **US-66 AC-7:** **Gegeven** een taak die afgemeld werd ná het tijdstip van de dagelijkse facturatie
  **Wanneer** de facturatie de volgende dag loopt
  **Dan** komt de taak dan in een conceptvoorstel.

### US-67 Factuurvoorstel nakijken, aanpassen en goedkeuren (Must) _nieuw in versie 3, gewijzigd in 3.1 en 3.3_

**Status:** Gepland (issue #251).

**Als** backoffice-medewerker (of zaakvoerder) **wil ik** de conceptvoorstellen nakijken, aanpassen en goedkeuren **zodat** er geen fout naar het boekhoudpakket en de klant gaat.
Bron: volgt uit wijziging 3; goedkeuring vóór aanleveren: A67. Wie goedkeurt: V81.

- **US-67 AC-1:** **Gegeven** er staan conceptvoorstellen klaar
  **Wanneer** ik het overzicht "Te factureren" open
  **Dan** zie ik per voorstel de klant, de taak (taaknummer, datum, soort werk), het totaal exclusief en inclusief btw, en eventuele problemen.
- **US-67 AC-2:** _(gewijzigd in 3.3)_ **Gegeven** een conceptvoorstel
  **Wanneer** ik een lijn toevoeg, wijzig of schrap (bv. een verplaatsing of een vergeten werk) en bewaar
  **Dan** berekent de **server** de lijnbedragen, de btw en de totalen opnieuw (US-63 AC-7); het formulier stuurt enkel omschrijving, aantal, eenheid en eenheidsprijs.
- **US-67 AC-8:** _(nieuw in 3.3, gewijzigd in 3.4)_ **Gegeven** ik vul in een concept een eenheidsprijs of aantal in
  **Wanneer** de eenheidsprijs negatief is (behalve op een lijn die uitdrukkelijk als **korting** aangeduid is, US-64), hoger dan € 10 000,00, of meer dan 2 decimalen heeft, of het aantal 0, negatief of hoger dan 999,99 is (A85)
  **Dan** krijg ik een melding en wordt er niets bewaard; de server controleert dezelfde grenzen. Een eenheidsprijs van **€ 0,00 mag** (bv. een gratis onderdeel bij garantie). Een kortingslijn kan het totaal nooit onder € 0,00 brengen.
- **US-67 AC-3:** _(gewijzigd in 3.1)_ **Gegeven** een conceptvoorstel zonder problemen
  **Wanneer** ik "Goedkeuren" kies en bevestig
  **Dan** krijgt het status "Goedgekeurd" en is het klaar om aan te leveren aan het pakket (US-71). Het krijgt **geen** factuurnummer.
- **US-67 AC-4:** _(gewijzigd in 3.2)_ **Gegeven** een conceptvoorstel met een probleem (ontbrekende prijs of klantgegeven)
  **Wanneer** ik "Goedkeuren" kies
  **Dan** kan dat niet, en zie ik wat ik eerst moet invullen.
- **US-67 AC-5:** _(gewijzigd in 3.3)_ **Gegeven** een conceptvoorstel dat niet gefactureerd mag worden (bv. garantie, gratis nazicht)
  **Wanneer** ik "Niet factureren" kies en een reden invul
  **Dan** krijgt het voorstel de eindstatus **Niet factureren**, blijft het met de reden zichtbaar, en komt de taak **niet** automatisch opnieuw in een voorstel (V78, A90).
- **US-67 AC-9:** _(nieuw in 3.3)_ **Gegeven** een conceptvoorstel dat per vergissing gemaakt is
  **Wanneer** ik "Voorstel verwijderen" kies en een reden invul
  **Dan** verdwijnt het concept en staat de taak terug als "te factureren"; de volgende dagelijkse run maakt een nieuw voorstel. Het voorstelnummer wordt niet hergebruikt.
- **US-67 AC-10:** _(nieuw in 3.3, gewijzigd in 3.4)_ **Gegeven** een voorstel met status Niet factureren
  **Wanneer** ik "Toch factureren" kies en een reden invul
  **Dan** krijgt dat voorstel de eindstatus **Vervangen**: het blijft afgesloten en ongewijzigd en telt niet meer mee. De taak komt terug als "te factureren", en de volgende dagelijkse run maakt een **nieuw** voorstel met een nieuw voorstelnummer (A90).
- **US-67 AC-6:** _(gewijzigd in 3.1)_ **Gegeven** meerdere conceptvoorstellen zonder problemen
  **Wanneer** ik er meerdere aanvink en "Goedkeuren" kies
  **Dan** worden ze allemaal goedgekeurd.
- **US-67 AC-7:** _(nieuw in 3.1)_ **Gegeven** een goedgekeurd voorstel dat nog niet aangeleverd is
  **Wanneer** ik "Terug naar concept" kies
  **Dan** kan ik het weer aanpassen. Het voorstel houdt hetzelfde nummer en dezelfde versie, want het zat nog in geen bestand (A83).
- **US-67 AC-11:** _(nieuw in 3.3)_ **Gegeven** ik ben technieker
  **Wanneer** ik "Te factureren" of een voorstel open via een rechtstreekse URL
  **Dan** krijg ik de gewone "niet gevonden"-pagina (HTTP 404, ADR-0010), dezelfde als voor een onbestaande pagina.

### US-68 ~~Definitieve factuur met doorlopend nummer~~ (Must) _Vervallen in versie 3.1_

**Status:** Vervallen sinds 21/12/2026 (issue #241).

_Vervallen op 21/12/2026._ Reden: Jurgen koos voor optie B (V60, issue #241); het boekhoudpakket kent de
factuurnummers toe. De acceptatiecriteria US-68 AC-1 tot AC-7 vervallen mee. Wat blijft: een goedgekeurd of
aangeleverd voorstel is niet meer te wijzigen (US-67, US-76), en klantgegevens worden in het voorstel vastgezet op het moment van goedkeuren (A80).

### US-69 ~~Creditnota maken~~ (Must) _Vervallen in versie 3.1_

**Status:** Vervallen sinds 21/12/2026 (issue #241).

_Vervallen op 21/12/2026._ Reden: optie B (V60); creditnota's worden in het boekhoudpakket gemaakt. Wat de
toepassing doet als een factuur in het pakket gecrediteerd wordt, staat in US-76 AC-5 (V89).

### US-70 ~~Factuur versturen naar de klant~~ (Should) _Vervallen in versie 3.1_

**Status:** Vervallen sinds 21/12/2026 (issue #241).

_Vervallen op 21/12/2026._ Reden: optie B (V60); het boekhoudpakket verstuurt de facturen, per mail of via Peppol (V63).

### US-71 Factuurvoorstellen aanleveren als exportbestand (Must) _nieuw in versie 3, gewijzigd in 3.1, 3.2 en 3.3_

**Status:** Gepland (issue #251).

**Als** backoffice-medewerker **wil ik** de goedgekeurde factuurvoorstellen downloaden als één bestand dat ik in het boekhoudpakket kan inlezen **zodat** het pakket de factuur maakt zonder dat iets twee keer ingegeven moet worden.
Bron: V60 (Jurgen: "ons systeem moet alle factuurdata aanleveren (uitgevoerde werken, tijd, kosten)"); **V61** (Jurgen: "Werk voorlopig met een bestand"); beide in `2026-12-21-antwoorden-facturatie.txt`. Formaat: A81, V90. Dubbel factureren vermijden: A83.
_Gewijzigd in 3.1_: de criteria voor optie A (vroegere AC-1) zijn **vervallen**. _Gewijzigd in 3.2_: aanleveren gebeurt **enkel via het exportbestand**; AC-3 en AC-4 (koppeling) zijn **vervallen**; AC-2 beschrijft de inhoud van het bestand en AC-5 het formaat. _Gewijzigd in 3.3_ (review #242, B1): voorstelnummer en versie in het bestand; opnieuw downloaden laat voorstellen weg die niet meer aangeleverd zijn (AC-6, AC-9, AC-10); btw niet per lijn (AC-5).

- **US-71 AC-1 (Vervallen 21/12/2026):** ~~(optie A) facturen en creditnota's doorgeven aan de boekhouder~~ _Vervallen in 3.1._
- **US-71 AC-2:** _(gewijzigd in 3.2)_ **Gegeven** er zijn goedgekeurde voorstellen die nog niet aangeleverd zijn
  **Wanneer** ik "Exportbestand voor het boekhoudpakket downloaden" kies
  **Dan** krijg ik één bestand met die voorstellen, met alle factuurdata: **voorstelnummer en versie** (bv. `V-1042-2`), klant (met klantnummer in het pakket als dat er is, en ondernemingsnummer bij een onderneming), uitgevoerde werken, tijd, materialen, eenheidsprijzen, lijnbedragen exclusief btw, het btw-percentage (21 %), en het taaknummer waarop elk voorstel gebaseerd is; en krijgen die voorstellen status "Aangeleverd" met datum en wie downloadde. _(Gewijzigd in 3.3.)_
- **US-71 AC-3 (Vervallen 21/12/2026):** ~~factuurnummer terug uit het pakket~~ _Vervallen in 3.2_ (geen koppeling); de backoffice kan het factuurnummer invullen bij de handmatige bevestiging (US-76 AC-2).
- **US-71 AC-4 (Vervallen 21/12/2026):** ~~aanleveren mislukt, pakket onbereikbaar~~ _Vervallen in 3.2_ (geen koppeling); lukt het inlezen in het pakket niet, zie US-76 AC-3.
- **US-71 AC-5:** _(gewijzigd in 3.3)_ **Gegeven** het exportbestand
  **Wanneer** ik het open of in het pakket inlees
  **Dan** heeft het het formaat dat de designer vastlegt (voorlopig een generiek CSV-bestand, A81): één regel per factuurlijn, met op elke regel het voorstelnummer en de versie, bedragen als getal met decimale komma, het lijnbedrag **zonder btw** en het btw-percentage; het bevat **geen btw-bedrag per lijn**, want het pakket rekent de btw (A84). Het opent ook in Excel.
- **US-71 AC-6:** _(gewijzigd in 3.3)_ **Gegeven** een voorstel dat al aangeleverd is
  **Wanneer** ik een **nieuw** exportbestand download
  **Dan** zit het er niet nog eens in.
- **US-71 AC-9:** _(nieuw in 3.3)_ **Gegeven** een eerder bestand met de voorstellen V-1042-1, V-1043-1 en V-1044-1, waarvan V-1043 intussen teruggezet en als versie 2 opnieuw goedgekeurd is, en V-1044 intussen gefactureerd is
  **Wanneer** ik dat eerdere bestand **opnieuw download**
  **Dan** bevat het enkel V-1042-1 (nog Aangeleverd, zelfde versie), en zie ik de waarschuwing "2 voorstellen zijn weggelaten omdat ze intussen teruggezet of afgesloten zijn of een nieuwere versie hebben: V-1043-1 (nu versie 2), V-1044-1 (gefactureerd)." Het bestand bevat nooit een voorstel dat niet meer de status Aangeleverd met die versie heeft (A83).
- **US-71 AC-10:** _(nieuw in 3.3)_ **Gegeven** een voorstel dat teruggezet en opnieuw goedgekeurd werd
  **Wanneer** het in een nieuw bestand komt
  **Dan** heeft het **hetzelfde voorstelnummer en een hogere versie** (bv. V-1043-2), zodat het pakket of de boekhouder ziet dat het de vervanging is van V-1043-1 en geen nieuwe factuur.
- **US-71 AC-11:** _(nieuw in 3.3)_ **Gegeven** tekst in het bestand die begint met `=`, `+`, `-`, `@`, een tab of een regelterugloop (bv. een omschrijving "ander materiaal" die de technieker typte)
  **Wanneer** het bestand gemaakt wordt
  **Dan** krijgt die **tekstcel** een `'` vooraan, zoals bij de taakexport (ontwerp B4). **Getallen** (aantallen, prijzen, bedragen, percentages) worden apart gecontroleerd en als getal geschreven, zonder voorvoegsel, zodat het pakket ze als getal inleest.
- **US-71 AC-7:** _(nieuw in 3.2)_ **Gegeven** er zijn geen goedgekeurde, nog niet aangeleverde voorstellen
  **Wanneer** ik het exportbestand wil downloaden
  **Dan** krijg ik de melding dat er niets aan te leveren is.
- **US-71 AC-8:** _(nieuw in 3.2, gewijzigd in 3.3)_ **Gegeven** ik ben technieker
  **Wanneer** ik het exportbestand probeer te downloaden, ook via een rechtstreekse URL
  **Dan** kan dat niet: ik krijg de gewone "niet gevonden"-pagina (HTTP 404, ADR-0010) en nooit een bestand.

### US-72 Factuurvoorstellen raadplegen (Must) _nieuw in versie 3, gewijzigd in 3.1_

**Status:** Gepland (issue #251).

**Als** backoffice-medewerker **wil ik** alle factuurvoorstellen kunnen terugvinden **zodat** ik een vraag van een klant of de boekhouder kan beantwoorden en weet wat al gefactureerd is.
Bron: volgt uit wijziging 3. _Gewijzigd in 3.1_: de echte facturen en creditnota's staan in het pakket; de toepassing toont de voorstellen.

- **US-72 AC-1:** _(gewijzigd in 3.3)_ **Gegeven** het overzicht van de voorstellen
  **Wanneer** ik filter op periode, klant of status (Concept, Goedgekeurd, Aangeleverd, Gefactureerd, Gecrediteerd, Niet factureren, Vervangen) _(Vervangen toegevoegd in 3.5)_
  **Dan** zie ik de voorstellen met voorstelnummer en versie, datum, klant, totaal, status en, als de backoffice het invulde, het factuurnummer.
- **US-72 AC-2:** _(gewijzigd in 3.3)_ **Gegeven** een voorstel
  **Wanneer** ik het open
  **Dan** zie ik de lijnen, de taken waarop het gebaseerd is (met link), **elke vroegere versie** met haar lijnen en bedragen (A86), en de geschiedenis: gemaakt, aangepast, goedgekeurd, in welk exportbestand aangeleverd, bevestigd, teruggezet, gecrediteerd of niet gefactureerd (met reden), telkens met wie en wanneer.
- **US-72 AC-3:** **Gegeven** een klant
  **Wanneer** ik de klant open
  **Dan** zie ik ook zijn voorstellen.

### US-73 ~~Gegevens van het eigen bedrijf instellen~~ (Must) _Vervallen in versie 3.1_

**Status:** Vervallen sinds 21/12/2026 (issue #241).

_Vervallen op 21/12/2026._ Reden: optie B (V60); de gegevens van het eigen bedrijf (afzender, wettelijke vermeldingen)
staan in het boekhoudpakket.

### US-74 Spoor van facturatiehandelingen en prijswijzigingen (Must) _nieuw in versie 3, gewijzigd in 3.1 en 3.3_

**Als** zaakvoerder **wil ik** dat elke belangrijke handeling op prijzen en factuurvoorstellen vastgelegd wordt **zodat** ik achteraf kan nagaan wie wat deed, bv. bij een vraag van de klant, de boekhouder of een controle.
Bron: volgt uit wijziging 3 en ADR-0007 (auditlogboek); details in Bijlage A.
_Gewijzigd in 3.3_ (review #242): er zijn **twee sporen**. (1) De **geschiedenis van voorstellen en prijzen** zit in de
gewone gegevens (elke versie van een voorstel, elke prijsversie met "geldig vanaf", elke statuswijziging met wie, wanneer
en reden) en wordt bewaard volgens V77: 7 jaar (A86; bevestigd door de klant, 30/12/2026). (2) Het **auditlogboek** blijft precies zoals ADR-0007
voorschrijft (vaste gebeurtenissen, id's, geen oude en nieuwe waarden, geen vrije tekst, 12 maanden). Er is dus **geen
afwijking van ADR-0007** nodig.

- **US-74 AC-1 (Gepland #251):** _(gewijzigd in 3.3)_ **Gegeven** iemand maakt, wijzigt of verwijdert een voorstel, keurt het goed, zet het terug, downloadt een exportbestand, bevestigt een voorstel handmatig, duidt het aan als Gecrediteerd of Niet factureren, of kiest "Toch factureren" (het voorstel wordt Vervangen) _(Toch factureren toegevoegd in 3.5)_
  **Wanneer** de handeling gelukt is
  **Dan** staat ze in de **geschiedenis van het voorstel** (wie, wanneer, welke handeling, reden, versie), en schrijft de toepassing in het **auditlogboek** een gebeurtenis met enkel id's, zonder bedragen of vrije tekst (ADR-0007).
- **US-74 AC-2:** _(gewijzigd in 3.3)_ **Gegeven** iemand wijzigt een uurtarief of een materiaalprijs
  **Wanneer** de wijziging bewaard is
  **Dan** zijn de oude en de nieuwe prijs terug te vinden als **prijsversies** in de gegevens (met "geldig vanaf", wie en wanneer); het auditlogboek noteert enkel dat de prijs gewijzigd werd, zonder waarden.
- **US-74 AC-3 (Gepland #251):** **Gegeven** de dagelijkse facturatie loopt
  **Wanneer** ze klaar is (of mislukt)
  **Dan** is vastgelegd wanneer ze liep, hoeveel voorstellen ze maakte en of er een fout was.
- **US-74 AC-4:** _(nieuw in 3.3)_ **Gegeven** een voorstel of prijsversie van 6 jaar oud
  **Wanneer** de opschoning van het auditlogboek loopt (12 maanden, ADR-0007)
  **Dan** blijft de geschiedenis van het voorstel en de prijs bewaard; enkel het auditlogboek wordt opgeschoond.

### US-75 Betalingen opvolgen (Could) _nieuw in versie 3; in 3.1 buiten scope; in 3.3 enkel verduidelijkt_

_Versie 3.1_: met optie B gebeurt het opvolgen van betalingen in het boekhoudpakket. Deze story staat **buiten scope**
(hoofdstuk 10) en blijft enkel staan als idee, bv. om de betaalstatus uit het pakket te tonen (V79).

**Als** zaakvoerder **wil ik** in de toepassing zien welke facturen betaald zijn **zodat** ik weet wie ik moet herinneren.
Bron: niet in de input (A73, V79).

- **US-75 AC-1:** _(gewijzigd in 3.1)_ **Gegeven** het pakket geeft de betaalstatus terug (als de koppeling dat toelaat)
  **Wanneer** ik een gefactureerd voorstel open
  **Dan** zie ik of de factuur betaald is.

_Versie 3.2_: zonder koppeling (V61) kan de toepassing de betaalstatus niet krijgen; deze story kan pas samen met een latere koppeling.
_Versie 3.3_: blijft buiten scope; geen criteria toegevoegd. Een gecrediteerd voorstel toont nooit een betaalstatus.

### US-76 Aangeleverde voorstellen handmatig bevestigen of terugzetten (Must) _nieuw in versie 3.1, gewijzigd in 3.2_

**Status:** Gepland (issue #251).

**Als** backoffice-medewerker **wil ik** aangeleverde voorstellen handmatig als gefactureerd bevestigen, of terugzetten als het inlezen in het pakket niet lukte **zodat** de status Gefactureerd in de toepassing klopt met wat er in het pakket gebeurd is.
Bron: V60 (optie B) en **V61** (Jurgen, 21/12/2026 16:29: exportbestand, dus **geen terugmelding** uit het pakket). Gedrag: A78, A79; V89.
_Gewijzigd in 3.2_: alles wat van een antwoord van het pakket afhing (AC-1 automatische bevestiging, AC-4 verschil in totaal) is **vervallen**; AC-3 wordt een handmatige terugzetting.
_Gewijzigd in 3.3_ (review #242, B2): bij een creditnota krijgt het voorstel de eindstatus **Gecrediteerd** (AC-5); terugzetten verhoogt de versie (AC-3).

- **US-76 AC-1 (Vervallen 21/12/2026):** ~~het pakket bevestigt via de koppeling~~ _Vervallen in 3.2_ (geen koppeling).
- **US-76 AC-2:** _(gewijzigd in 3.2)_ **Gegeven** een of meer aangeleverde voorstellen
  **Wanneer** ik ze aanvink, "Gefactureerd in het pakket" kies en bevestig (per voorstel eventueel met het factuurnummer uit het pakket)
  **Dan** krijgen die voorstellen en hun taken status "Gefactureerd", met wie en wanneer.
- **US-76 AC-3:** _(gewijzigd in 3.2)_ **Gegeven** een aangeleverd voorstel dat het pakket niet kon inlezen, of dat in het pakket niet gefactureerd mocht worden
  **Wanneer** ik "Terug naar concept" kies en een reden invul
  **Dan** staat het voorstel terug op "Concept", met hetzelfde voorstelnummer en een **hogere versie** (bv. V-1043-2, A83); ik kan het aanpassen, opnieuw goedkeuren en opnieuw exporteren; de taken blijven "Afgewerkt". De vorige versie blijft bewaard en zichtbaar (A86).
- **US-76 AC-4 (Vervallen 21/12/2026):** ~~het pakket geeft een ander totaal terug~~ _Vervallen in 3.2_ (geen terugmelding). Een factuur die in het pakket anders is dan het voorstel, wordt in de toepassing niet aangepast (A79).
- **US-76 AC-5:** _(gewijzigd in 3.4)_ **Gegeven** een gefactureerd voorstel waarvan de factuur in het pakket **volledig** gecrediteerd werd (een gedeeltelijke creditnota of correctie gebeurt enkel in het pakket; het voorstel blijft dan Gefactureerd, A79)
  **Wanneer** ik "Gecrediteerd in het pakket" kies en een reden invul (eventueel met het nummer van de creditnota)
  **Dan** krijgt het voorstel de **eindstatus Gecrediteerd**: het blijft afgesloten en ongewijzigd, met wie, wanneer en waarom. De taken staan terug op "Afgewerkt" en komen bij de volgende dagelijkse run in een **nieuw** voorstel met een nieuw voorstelnummer (V89).
- **US-76 AC-7:** _(nieuw in 3.3, gewijzigd in 3.4)_ **Gegeven** een voorstel met status Gecrediteerd, Vervangen of Niet factureren
  **Wanneer** ik het probeer te wijzigen, terug te zetten, opnieuw te exporteren of te bevestigen
  **Dan** kan dat niet; ook de server weigert het. De enige uitzondering is "Toch factureren" bij Niet factureren (US-67 AC-10).
- **US-76 AC-8:** _(nieuw in 3.3)_ **Gegeven** een voorstel met status Concept of Goedgekeurd
  **Wanneer** ik "Gefactureerd in het pakket" of "Gecrediteerd in het pakket" probeer te kiezen
  **Dan** kan dat niet: bevestigen kan enkel bij Aangeleverd, crediteren enkel bij Gefactureerd.
- **US-76 AC-6:** _(gewijzigd in 3.2 en 3.13)_ **Gegeven** een aangeleverd voorstel dat **7 kalenderdagen** na het downloaden nog niet bevestigd is (V87, klant, 28/12/2026)
  **Wanneer** ik het overzicht bekijk
  **Dan** zie ik het als "wacht op bevestiging" zodat ik het kan nagaan in het pakket.

---

## 8. Gegevens: facturatie

### Taak: aanvulling voor de facturatie

_Versie 3.3_: het ontwerp kent ook de status **Geannuleerd** (ontwerp, P2). Een geannuleerde taak wordt **nooit**
gefactureerd en komt nooit in een voorstel (US-14 AC-8, US-66 AC-8). Of een taak in een voorstel zit, volgt uit het
voorstel (hieronder), niet uit een extra taakstatus.

### Klant: extra velden voor de facturatie

_Gewijzigd in versie 3_ (US-65, A76), extra velden voor de facturatie:

| Veld                            | Toelichting                                                                                                                                                                                             | Bron                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Soort klant                     | Particulier of onderneming; verplicht voor een voorstel (_3.13_)                                                                                                                                        | A76; V2; klant 28/12/2026         |
| Adres (volledig)                | _3.13_: straat en nummer, postcode en gemeente; verplicht voor een voorstel (het facturatieadres als dat er is, anders het klantadres)                                                                  | US-65 AC-5; klant 28/12/2026      |
| Ondernemingsnummer (btw-nummer) | Enkel bij een onderneming; dan verplicht voor een voorstel (_3.13_)                                                                                                                                     | A76; V83; klant 28/12/2026        |
| ~~Btw-keuze~~                   | _Vervallen in 3.2_: één tarief van 21 % voor iedereen                                                                                                                                                   | V64; A82                          |
| Facturatieadres                 | Enkel als het verschilt van het klantadres, van **dezelfde klant** (de factuur gaat altijd naar de klant van de taak, V74). _3.13_: vakje aangevinkt = straat, postcode en gemeente alle drie verplicht | A76; V74; US-65 AC-7; #401        |
| Klantnummer in het pakket       | _Nieuw in 3.1_: zodat het voorstel bij de juiste klant in het pakket terechtkomt. _3.13_: **niet verplicht**                                                                                            | US-65 AC-6; V83; klant 28/12/2026 |
| ~~Facturatie-e-mailadres~~      | _Vervallen in 3.1_: versturen gebeurt in het pakket (tenzij V83 anders zegt)                                                                                                                            | V75                               |
| ~~Gegevens voor e-facturatie~~  | _Vervallen in 3.1_: Peppol-gegevens beheert het pakket                                                                                                                                                  | V63                               |
| Afgesproken tarief, korting     | Enkel als US-64 gebouwd wordt                                                                                                                                                                           | V71, V72                          |

### Materiaal (materiaallijst, versie 3)

| Veld                         | Toelichting                                                                                                          | Bron             |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Omschrijving                 | Bv. "Filter binnenunit"                                                                                              | Wijziging 3; A63 |
| Eenheid                      | Bv. stuk, meter, kilogram                                                                                            | A63; V70         |
| Verkoopprijs per eenheid     | Exclusief btw, in euro; hoogstens 2 decimalen, van € 0,00 tot € 10 000,00 (€ 0,00 mag, bv. gratis bij garantie; A85) | A65; V70, V73    |
| Geldig vanaf                 | _Nieuw in 3.3_: elke prijsversie heeft een datum vanaf wanneer ze geldt; vorige versies blijven bewaard (A86)        | US-62 AC-2, AC-4 |
| ~~Btw-tarief per materiaal~~ | _Vervallen in 3.2_: één tarief van 21 %                                                                              | V64; A82         |
| Actief ja/nee                | Uitgeschakeld materiaal verschijnt niet meer in de keuzelijst                                                        | US-62            |
| Artikelcode in het pakket    | _Nieuw in 3.1_: enkel als het pakket met eigen codes werkt                                                           | US-62 AC-7; V90  |

Aankoopprijs en marge zitten niet in de kleinste versie (A65, V70).

### Materiaallijn (hoort bij één afmelding, versie 3)

| Veld                                          | Toelichting                                                                                                                                                                                                        | Bron                  |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| Materiaal uit de lijst, of vrije omschrijving | "Ander materiaal" als het niet in de lijst staat; de omschrijving is **door de technieker getypt** (hoogstens 200 tekens), dus onbetrouwbare invoer                                                                | Wijziging 3; A63; A85 |
| Aantal en eenheid                             | Bv. 2 stuks; aantal groter dan 0, hoogstens 999,99, hoogstens 2 decimalen (bv. 1,5 meter)                                                                                                                          | A63, A85, V70         |
| Ingevuld door, ingevuld op                    | De technieker, bij het afmelden                                                                                                                                                                                    | US-60                 |
| Gecorrigeerd door, gecorrigeerd op, reden     | Bij een correctie door de backoffice; de oorspronkelijke waarde blijft zichtbaar                                                                                                                                   | US-61; A64            |
| Prijs (enkel bij "ander materiaal")           | _Nieuw in 3.5_: **leeg = nog geen prijs**. Dat is iets anders dan **€ 0,00** (een bewust gratis onderdeel). Zolang de prijs leeg is, kan het voorstel niet goedgekeurd worden (US-61 AC-3); € 0,00 blokkeert niets | US-61 AC-3, AC-5; A85 |

### Tarief (versie 3)

| Veld                    | Toelichting                                                                                                                                               | Bron             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Uurtarief               | Exclusief btw. Voorlopig één tarief voor alle werk (A65); grenzen zoals materiaalprijzen (A85); € 0,00 mag, met een waarschuwing bij bewaren (A91, _3.5_) | Wijziging 3; V65 |
| Geldig vanaf            | Het tarief geldt voor taken afgemeld op of na die dag; elke versie blijft bewaard (A86)                                                                   | US-62 AC-1, AC-4 |
| Mogelijke uitbreidingen | Per soort werk, per technieker, toeslag avond of weekend, verplaatsing, minimum of forfait                                                                | V65–V68          |

### Factuurvoorstel (versie 3.1)

_Gewijzigd in versie 3.1_ (V60, optie B): de entiteit "Factuur (en creditnota)" is vervangen door **Factuurvoorstel**.
Factuurnummer (eigen nummering), factuurdatum, gegevens van het eigen bedrijf, creditnota en verwijzing naar een
oorspronkelijke factuur zijn **vervallen**: die horen bij de factuur in het boekhoudpakket.

| Veld                                                   | Toelichting                                                                                                                                                                                                                                                                       | Bron              |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Voorstelnummer                                         | _Nieuw in 3.3_: vast en uniek, wordt nooit hergebruikt (bv. V-1042)                                                                                                                                                                                                               | A83               |
| Versie                                                 | _Nieuw in 3.3_: begint bij 1, gaat omhoog bij elke terugzetting na aanleveren (bv. V-1042-2); elke versie wordt bewaard met haar lijnen en bedragen                                                                                                                               | A83, A86          |
| Status                                                 | Concept, Goedgekeurd, Aangeleverd, Gefactureerd, **Gecrediteerd**, **Niet factureren**, **Vervangen** (hoofdstuk 5; _Geweigerd vervallen in 3.2; Gecrediteerd en Niet factureren nieuw in 3.3; Vervangen nieuw in 3.4_)                                                           | A68, A90          |
| Klant en klantgegevens in het voorstel                 | Een **kopie** van de facturatiegegevens op het moment van goedkeuren                                                                                                                                                                                                              | A80               |
| Totaal exclusief btw, btw (21 %), totaal inclusief btw | **Op de server** berekend uit de lijnen, in eurocent, afronding volgens A84 (ter controle; het pakket berekent de echte factuur)                                                                                                                                                  | US-63; A82, A84   |
| ~~Btw-keuze en btw-vermelding~~                        | _Vervallen in 3.2_: één tarief van 21 %, geen verlegging                                                                                                                                                                                                                          | V64; A82          |
| Exportbestand, aangeleverd op, aangeleverd door        | _Gewijzigd in 3.2_: in welk gedownload exportbestand het voorstel zat, wanneer en door wie                                                                                                                                                                                        | US-71             |
| Factuurnummer in het pakket                            | _Gewijzigd in 3.2_: niet verplicht, door de backoffice ingevuld bij de handmatige bevestiging                                                                                                                                                                                     | US-76 AC-2        |
| Reden                                                  | Bij een verwijderd voorstel, Niet factureren, Toch factureren (Vervangen), terugzetten (inlezen mislukt) of Gecrediteerd                                                                                                                                                          | US-67, US-76      |
| Nummer van de creditnota in het pakket                 | _Nieuw in 3.3_: niet verplicht, bij Gecrediteerd                                                                                                                                                                                                                                  | US-76 AC-5        |
| Geschiedenis                                           | _Gewijzigd in 3.4_: gemaakt, aangepast, goedgekeurd, aangeleverd, bevestigd, teruggezet, gecrediteerd, niet gefactureerd, vervangen; telkens wie, wanneer, versie en reden. Bewaard als **gewone gegevens**, volgens V77 (7 jaar, A86, bevestigd 30/12), los van het auditlogboek | US-72, US-74; A86 |

### Exportbestand voor het pakket (nieuw in versie 3.2)

| Veld                           | Toelichting                                                                                                                                                  | Bron       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| Gedownload op, gedownload door | Wanneer en door wie                                                                                                                                          | US-71 AC-2 |
| Voorstellen                    | Welke voorstellen (nummer en versie) erin zaten; bij opnieuw downloaden worden de voorstellen weggelaten die niet meer Aangeleverd met die versie zijn (A83) | US-71 AC-9 |
| Formaat                        | Voorlopig het generieke CSV-formaat dat de designer vastlegt                                                                                                 | A81; V90   |

### Factuurlijn (lijn van een factuurvoorstel)

| Veld            | Toelichting                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Soort lijn      | Arbeid, materiaal, korting (enkel als US-64 gebouwd wordt), of een lijn die de backoffice toevoegt (bv. verplaatsing)                                                                                                                                                                                                                                                                                                                                                |
| Omschrijving    | Bv. "Onderhoud airco, taak #1042 — 1,5 uur"                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Aantal, eenheid | Uren of hoeveelheid materiaal; grenzen: A85                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Eenheidsprijs   | _Gewijzigd in 3.3_: exclusief btw; de prijs die gold op de **dag van het werk** (afmelden). Herberekend zolang het voorstel Concept is, **vastgezet bij goedkeuren** (A65, A80). Een met de hand aangepaste prijs blijft staan en is als zodanig gemarkeerd. Grenzen: A85. _Versie 3.5_: de eenheidsprijs kan **leeg** zijn ("nog geen prijs", bv. ander materiaal zonder prijs); dat blokkeert het goedkeuren. **€ 0,00** is een ingevulde prijs en blokkeert niets |
| Btw-tarief      | _Gewijzigd in 3.2_: altijd 21 % (V64, A82)                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Lijnbedrag      | _Gewijzigd in 3.3_: aantal × eenheidsprijs, **op de server** berekend en op de cent afgerond, halve cent naar boven (A84)                                                                                                                                                                                                                                                                                                                                            |
| Taak            | Op welke taak de lijn gebaseerd is                                                                                                                                                                                                                                                                                                                                                                                                                                   |

### ~~Gegevens van het eigen bedrijf~~ _Vervallen in versie 3.1_

Vervallen op 21/12/2026 (optie B, V60): de afzendergegevens en de nummering staan in het boekhoudpakket (US-73 vervallen).
_Versie 3.2_: er is geen verbinding met het pakket in te stellen (geen koppeling, V61).

### Relaties: facturatie

- _Versie 3_: een **afmelding** heeft nul of meer **materiaallijnen**; een materiaallijn verwijst naar hoogstens één **materiaal** uit de lijst (of heeft een vrije omschrijving).
- _Versie 3.1_: een **factuurvoorstel** hoort bij precies één **klant** en heeft één of meer **factuurlijnen**.
- _Gewijzigd in 3.4_: een **taak** staat op elk moment in hoogstens één factuurvoorstel **dat meetelt** (Concept, Goedgekeurd, Aangeleverd, Gefactureerd of Niet factureren). Daarnaast kan ze in nul of meer voorstellen met **Gecrediteerd** of **Vervangen** staan; die tellen niet mee. Na Gecrediteerd (US-76 AC-5) of Vervangen (US-67 AC-10) komt ze in een **nieuw** voorstel. Bij bundeling (V74) kan één voorstel meerdere taken bevatten. _3.13_: de klant koos één voorstel per taak (V74, 28/12/2026); bundeling is er dus niet.
- _Gewijzigd in 3.3_: een voorstel met status Gefactureerd of Gecrediteerd heeft **hoogstens één factuurnummer** uit het pakket (handmatig ingevuld, niet verplicht); een gecrediteerd voorstel heeft daarnaast hoogstens één creditnotanummer. Een nieuw voorstel na een creditnota krijgt een nieuw factuurnummer in het pakket.
- _Gewijzigd in 3.3_: een **voorstel** heeft één of meer **versies**; elke versie wordt bewaard (A86). Een **exportbestand** bevat één of meer voorstelversies; een voorstelversie zit in hoogstens één exportbestand. Na terugzetten komt een **nieuwe versie** in een nieuw bestand (A83).
- _Nieuw in 3.3_: een **materiaal** en het **uurtarief** hebben één of meer **prijsversies**, elk met "geldig vanaf" (A86).
- ~~Een **creditnota** verwijst naar precies één **factuur**.~~ _Vervallen in 3.1_ (creditnota's in het pakket).

### Persoonsgegevens en GDPR: aanvulling voor de facturatie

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
  bij de buren"), geen notities van de technieker, tenzij de klant dat uitdrukkelijk wil (V74). _3.13_: de klant bevestigde
  op 28/12/2026 dat er geen notities van de technieker op de factuur komen.
- _Facturatie 3.13_: de gegevens gaan enkel over de **klant van de taak** (V74, klant, 28/12/2026); er komen geen
  persoonsgegevens van een derde ontvanger (eigenaar, syndicus) in de toepassing.
- **Bewaarplicht**: facturen moeten wettelijk een bepaalde tijd bewaard worden. _Facturatie 3.13_: de klant bevestigde op
  30/12/2026 een bewaartermijn van **7 jaar** (V77, A86). Gevolg: een klant die vraagt om gewist te worden (P8 in het ontwerp),
  kan van facturen **niet** gewist worden zolang de bewaarplicht loopt. _Versie 3.1_: dat geldt in het pakket; of de
  voorstellen in de toepassing even lang bewaard moeten worden, is deel van V77.
- **Na de bewaartermijn**: wat met oude facturen, taken en klantgegevens gebeurt (wissen, anonimiseren), beslist de klant (V15, V77).
- Prijzen en bedragen zijn geen persoonsgegevens, maar wel **bedrijfsgevoelig**: de technieker ziet ze niet (A72).
- _Gewijzigd in 3.3_: de **geschiedenis van voorstellen en prijzen** wordt als gewone gegevens bewaard, volgens V77,
  **7 jaar** (A86, op basis van het vooronderzoek, punt B4; bevestigd door de klant, 30/12/2026). Het auditlogboek blijft zoals
  ADR-0007 (12 maanden, geen vrije tekst); daarvoor is geen afwijking nodig. Zie Bijlage A en B.
- _Nieuw in 3.3_: de omschrijving van "ander materiaal" is tekst die de technieker typt. Daar kunnen per ongeluk
  persoonsgegevens in staan (bv. een naam); ze komt in het voorstel en het exportbestand. De technieker krijgt daarom een
  korte hulptekst ("Enkel het materiaal, geen namen"), en de backoffice ziet de tekst bij het nakijken (US-67).

---

## 9. Koppelingen: facturatie

### Koppelingen voor de facturatie (versie 3)

_Gewijzigd in versie 3_: A18 ("geen koppeling") geldt niet meer voor de facturatie.
_Gewijzigd in versie 3.1_ (V60, optie B): de kolom "optie A" is **vervallen**. De toepassing levert factuurdata aan
het boekhoudpakket; het pakket factureert.
_Gewijzigd in versie 3.2_ (V61, beslist door Jurgen op 21/12/2026 16:29): **geen rechtstreekse koppeling** in deze versie.
De toepassing levert een **exportbestand** dat de backoffice downloadt en in het pakket inleest. Er komt niets terug uit het
pakket; de backoffice bevestigt handmatig (US-76). Een koppeling is "later" (hoofdstuk 10).

| Tool                                                                   | Richting                        | Wat                                                                                                                          | Bron / vraag    |
| ---------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Boekhoudpakket van de klant (of van de boekhouder)                     | Toepassing → bestand → pakket   | Goedgekeurde factuurvoorstellen als exportbestand (voorlopig generiek CSV, A81); de backoffice leest het in                  | US-71; V61; V90 |
| ~~Boekhoudpakket → toepassing~~                                        | —                               | _Vervallen in 3.2_: geen bevestiging, weigering of betaalstatus uit het pakket; de backoffice bevestigt handmatig (US-76)    | V61             |
| Peppol                                                                 | Pakket → klant                  | **Niet in de toepassing.** Het pakket verstuurt (ook via Peppol, als dat moet)                                               | V63             |
| E-mail naar de klant                                                   | —                               | **Niet in de toepassing.** Het pakket verstuurt                                                                              | V75             |
| Klantenlijst uit het boekhoudpakket                                    | Bestand → toepassing (eenmalig) | **Niet in scope** (_3.3_, A88): de backoffice voert klanten en klantnummers met de hand in; een eenmalige overname kan later | V16, V83        |
| Materiaal- of prijslijst (Excel, leverancier, artikels van het pakket) | Bestand → toepassing (eenmalig) | **Niet in scope** (_3.3_, A88): de backoffice voert de materiaallijst met de hand in; een eenmalige overname kan later       | V70, V90        |
| E-mail naar Jurgen                                                     | Toepassing → Jurgen             | _Nieuw in 3.3_: melding als de dagelijkse run mislukt, via de bestaande mailprovider (A89, issue #49)                        | US-66 AC-6      |

---

## 10. Niet in scope: facturatie

Nieuw buiten scope met versie 3 en 3.1 (voorstel, A62, A73; beslissing V60):

- **Factuurnummering, pdf-facturen, versturen (mail, Peppol), creditnota's en de gegevens van het eigen bedrijf** in de toepassing (vervallen stories US-68, US-69, US-70, US-73). Dat gebeurt in het boekhoudpakket.
- **Wijzigingen in het pakket terugschrijven** naar taken of voorstellen (A79).
- **Betalingen opvolgen**, herinneringen en aanmaningen (US-75): gebeurt in het pakket (V79).
- **Automatisch aanleveren zonder goedkeuring**: elk voorstel wordt eerst door een mens nagekeken (A67).
- **Klantspecifieke tarieven, kortingen, toeslagen en forfaits** (US-64, Could), tenzij V65 tot V72 anders beslissen.
- **Voorschotfacturen, abonnementen of onderhoudscontracten** met vaste prijs.
- **Voorstellen in een andere munt dan euro.**
- **Aankoopfacturen** (van leveranciers) en de rest van de boekhouding: dat blijft bij de boekhouder of het pakket.
- **Een betaalknop of online betalen.**
- _Nieuw in 3.3_: **De bestaande klantenlijst en een materiaal- of prijslijst overnemen** (uit het boekhoudpakket, Excel
  of van een leverancier). Dat zit niet in deze versie: de backoffice voert klanten (met klantnummer in het pakket) en
  materialen met de hand in, in de bestaande schermen (A88). Een eenmalige overname kan later als aparte opdracht (V16, V83, V70).
- _Nieuw in 3.3_: **Afgewerkte taken van vóór de startdatum** van de facturatie (A87): die factureert de klant zoals vandaag,
  met de taakexport en "Markeer als gefactureerd" (US-13, US-14).

Later (beslist door Jurgen op 21/12/2026 16:29, V61 en V64; bron `2026-12-21-antwoorden-facturatie.txt`):

- **Rechtstreekse koppeling met het boekhoudpakket**: voorstellen automatisch in het pakket zetten, en bevestiging,
  factuurnummer, weigering of betaalstatus automatisch terugkrijgen. In deze versie: exportbestand en handmatige bevestiging.
- **Andere btw-tarieven en verlegging**: de toepassing rekent altijd **21 %**. Geen 6 %-tarief en geen verlegging
  (medecontractant). Geldt voor een factuur een ander tarief, dan wordt dat **in het boekhoudpakket aangepast**, of het komt
  later als aparte wijziging. Zie het risico bij V64 en V91.

---

## 11. Aannames: facturatie

### Wat versie 3 verandert aan de bestaande aannames

| #   | Status na wijziging 3 (21/12/2026)                                                                                                                                                                                                                                                                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A16 | **Blijft** voor de registratie (de uren zijn de tijd bij de klant). Of de verplaatsing **aangerekend** wordt, is nu een rekenregel: V67. Tot dan geen verplaatsingskost (A65).                                                                                                                                                                                                                           |
| A17 | **Blijft** (invullen per kwartier). Of er bij het factureren afgerond wordt, hangt af van klantvraag #53 en V69. _3.13_: **bevestigd door de klant, 28/12/2026** (issue #241, V69): de uren worden niet afgerond.                                                                                                                                                                                        |
| A18 | **Vervallen voor de facturatie**: de toepassing levert factuurvoorstellen aan de boekhouding (V60). _3.2_: via een exportbestand, nog steeds zonder rechtstreekse koppeling (V61). De taakexport blijft (A75).                                                                                                                                                                                           |
| A19 | **Uitgebreid**: corrigeren kan zolang de taak niet in een goedgekeurd, aangeleverd of gefactureerd voorstel staat (US-12 AC-4, AC-5, gewijzigd in 3.1), en geldt ook voor materialen (A64).                                                                                                                                                                                                              |
| A20 | _Gewijzigd in 3.3_: de status **Gefactureerd** zet de backoffice **zelf**, op twee manieren: (1) via de handmatige bevestiging van een aangeleverd voorstel (US-76, A69, A78); (2) met "Markeer als gefactureerd" (US-14 AC-1) enkel voor taken die **niet** in een voorstel zitten, bv. van vóór de startdatum (A87; US-14 AC-7). Er is geen automatische bevestiging. Daarna zijn de uren vergrendeld. |

### Nieuwe aannames in versie 3 (facturatie)

Bescheiden keuzes zodat de analyse leesbaar en klein blijft. Niets hiervan staat in de input; alles moet bevestigd worden.
_Facturatie 3.13_: door de klant bevestigd zijn **A69, A75, A79, A81, A82, A83, A84 en A86** (30/12/2026) en **A17, A63, A66,
A67, A70, A72, A76, A78, A85 en A90** (28/12/2026; A78 ook 30/12), en **A65 deels** (geen afronding van de uren), telkens op
issue #241; dat staat bij de aanname zelf. De andere aannames blijven te bevestigen.

| #   | Aanname                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Te bevestigen via     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| A60 | Het factureren is vandaag handwerk in een eigen programma, per periode: de uren komen uit de CSV-export; prijzen, materialen en btw worden daar toegevoegd.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | V90                   |
| A61 | Gebruikte materialen staan vandaag hoogstens in de vrije notities van de afmelding (of op papier).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | V85                   |
| A62 | **Kleinste eerste stap**: materialen registreren, prijzen berekenen, elke dag factuurvoorstellen klaarzetten en goedkeuren (US-60 tot US-63, US-65 tot US-67), en aanleveren aan het pakket (US-71, US-76). _Gewijzigd in 3.1_: "definitief maken en versturen" is vervallen (V60 beantwoord: optie B). _Gewijzigd in 3.2_: aanleveren gebeurt met een exportbestand en een handmatige bevestiging (V61 beantwoord).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | —                     |
| A63 | De technieker kiest materialen uit een **materiaallijst** die de backoffice beheert, met een aantal; de eenheid komt uit de lijst. Staat het er niet in, dan vult hij "ander materiaal" in (omschrijving, aantal, eenheid) en vult de backoffice de prijs in. Materialen zijn niet verplicht. **Bevestigd door de klant, 28/12/2026** (issue #241): de eenheid van een materiaal mag vast liggen; stuk, meter en kilogram (plus uur voor arbeid) volstaan; hoogstens 30 materialen per afmelding is goed; bij ander materiaal vult kantoor de prijs later in het factuurvoorstel in.                                                                                                                                                                                                                                                                                                                                                                                                                                         | V70, V85              |
| A64 | De backoffice kan materialen corrigeren (met reden) zolang de taak niet in een goedgekeurd, aangeleverd of gefactureerd voorstel staat (_gewijzigd in 3.1_); wat de technieker invulde blijft zichtbaar (zoals A19 voor uren).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | V21                   |
| A65 | **Eenvoudigste prijsregels**: één uurtarief exclusief btw voor alle werk; de uren zoals ingevuld of gecorrigeerd, zonder afronding; geen verplaatsing, minimum, forfait, toeslag, korting of klantspecifiek tarief; per materiaal één verkoopprijs exclusief btw (geen marge op aankoopprijs). _Gewijzigd in 3.3_, **één moment voor prijzen**: de prijs die geldt, is die met de laatste "geldig vanaf" op of vóór de **dag van het werk** (dag van afmelden). Ze wordt opgehaald bij het **maken van het concept**, **opnieuw berekend** zolang het voorstel Concept is (bij een correctie van uren of materialen, of een nieuwe prijsversie voor die dag), en **vastgezet bij goedkeuren** (A80). Een prijs die de backoffice in een concept met de hand aanpaste, wordt niet overschreven. **Deels bevestigd door de klant, 28/12/2026** (issue #241, V69): de uren worden niet afgerond; ze blijven zoals de technieker ze per kwartier invult. De andere prijsregels (V65 tot V68, V71 tot V73) blijven te bevestigen. | V65–V73               |
| A66 | De dagelijkse facturatie loopt **één keer per dag, na de werkdag** (uur: V80), ook in het weekend, voor alle afgewerkte taken (na de startdatum, A87) die nog in geen voorstel staan, ook oudere die gemist werden. Mislukt ze, dan ziet de backoffice dat en krijgt Jurgen een melding per e-mail (A89). **Bevestigd door de klant, 28/12/2026** (issue #241, V80): de voorstellen worden gemaakt om 20:00 (winter) of 21:00 (zomer), ook in het weekend.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | V80                   |
| A67 | **Alles start als concept**: de toepassing levert niets aan het pakket zonder dat iemand goedkeurt (_gewijzigd in 3.1_: "verstuurt of nummert" vervalt, dat doet het pakket). De backoffice-medewerker en de zaakvoerder mogen beiden goedkeuren (zoals A15). **Bevestigd door de klant, 28/12/2026** (issue #241, V81): prijzen wijzigen en voorstellen goedkeuren mogen de zaakvoerder en de kantoormedewerker allebei; zijn ze allebei afwezig, dan wachten de voorstellen tot een van beiden terug is.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | V81                   |
| A68 | _Gewijzigd in 3.5_: een factuurvoorstel heeft de statussen Concept, Goedgekeurd, Aangeleverd (in een gedownload exportbestand), Gefactureerd en **Niet factureren**, en de eindstatussen **Gecrediteerd** en **Vervangen** (na "Toch factureren", A90); Gecrediteerd en Vervangen tellen niet meer mee (hoofdstuk 5). ~~Geweigerd~~ vervallen in 3.2 (geen antwoord van het pakket). ~~Statussen Definitief, Verzonden; nummer bij goedkeuring; volledige creditnota in de toepassing~~ vervallen in 3.1 (optie B).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | V89                   |
| A69 | _Gewijzigd in 3.3_: een taak wordt **Gefactureerd** als de backoffice handmatig bevestigt dat het voorstel in het pakket gefactureerd is (US-76). Een creditnota in het pakket zet de taak niet vanzelf terug: de backoffice duidt het voorstel aan als **Gecrediteerd** (eindstatus), waarna de taak terug Afgewerkt is en in een **nieuw** voorstel komt (US-76 AC-5, V89). **Bevestigd door de klant, 30/12/2026** (issue #241): de huidige werking van "Gecrediteerd" blijft.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | V84, V89 (beantwoord) |
| A70 | **Eén factuurvoorstel per taak**. Bundelen per klant per dag of per periode is een open vraag (V74). **Bevestigd door de klant, 28/12/2026** (issue #241, V74): één voorstel per taak; er komen geen notities van de technieker op de factuur.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | V74                   |
| A71 | ~~Btw-keuze per klant of taak uit een lijst van de boekhouder.~~ _Vervallen in 3.2_: V64 is beantwoord (één tarief van 21 %); zie A82.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | —                     |
| A72 | De **technieker ziet geen prijzen of bedragen**, enkel wat hij zelf invulde (uren, materialen en aantallen). **Bevestigd door de klant, 28/12/2026** (issue #241, antwoord bij A67, A72 en V81).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | V81                   |
| A73 | **Betalingen opvolgen** zit niet in deze versie; met optie B gebeurt dat in het pakket.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | V79                   |
| A74 | Alle bedragen worden exact in **eurocent** berekend en bewaard, zonder tussentijdse afronding buiten de vaste afrondingsregel van A84.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | —                     |
| A75 | De **CSV-export blijft** bestaan, ongewijzigd, als overzicht en terugvaloptie. Zelf markeren als gefactureerd blijft enkel voor taken die buiten de toepassing gefactureerd zijn (overgangsperiode). **Bevestigd door de klant, 30/12/2026** (issue #241, V84 beantwoord): de bestaande export en de knop "Markeer als gefactureerd" blijven.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | V84                   |
| A76 | Bij een klant komen erbij: soort klant (particulier of onderneming), ondernemingsnummer, apart facturatieadres en (_nieuw in 3.1_) het klantnummer in het pakket. _Gewijzigd in 3.1_: facturatie-e-mailadres vervalt (het pakket verstuurt). _Gewijzigd in 3.2_: btw-keuze vervalt (A82). _Gewijzigd in 3.3_: de klantgegevens worden met de hand ingevoerd, niet overgenomen uit het pakket (A88). **Bevestigd door de klant, 28/12/2026** (issue #241): soort klant, volledig adres, ondernemingsnummer bij een onderneming en een klantnummer in het programma dat niet verplicht is; de factuur gaat enkel naar de klant van de taak, eventueel op een apart facturatieadres van die klant (US-65).                                                                                                                                                                                                                                                                                                                      | V74, V83              |
| A77 | ~~Er is één set bedrijfsgegevens (afzender) per installatie.~~ _Vervallen in 3.1_ (optie B): de bedrijfsgegevens staan in het pakket.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | —                     |
| A78 | _Gewijzigd in 3.2_: de status **Gefactureerd** volgt **enkel** uit een **handmatige bevestiging** door de backoffice (er komt niets terug uit het pakket, V61). Downloaden (Aangeleverd) alleen is nog geen Gefactureerd. **Bevestigd door de klant, 28/12/2026** (issue #241, V87): na 7 kalenderdagen toont de toepassing een aangeleverd voorstel als "wacht op bevestiging"; het factuurnummer mag bij de bevestiging ingevuld worden, maar is niet verplicht (30/12/2026).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | V87                   |
| A79 | _Gewijzigd in 3.4_: het pakket is de bron van de echte factuur. Lukt het inlezen niet, of mag een voorstel in het pakket niet gefactureerd worden, dan zet de backoffice het terug naar concept, met reden (versie +1, A83). Wordt een gefactureerde factuur **volledig** gecrediteerd, dan duidt ze het voorstel aan als Gecrediteerd (A69). Een **gedeeltelijke** creditnota of correctie gebeurt **enkel in het pakket**; het voorstel blijft dan Gefactureerd. **Wijzigt** iemand de factuur in het pakket (ook het btw-tarief), dan weet de toepassing dat niet en past ze niets aan. **Bevestigd door de klant, 30/12/2026** (issue #241, V88 beantwoord): de app hoeft niet te weten dat een factuur achteraf aangepast is.                                                                                                                                                                                                                                                                                           | V88                   |
| A80 | _Gewijzigd in 3.3_: de klantgegevens en prijzen in een voorstel worden **vastgezet bij goedkeuren** (het enige vaste moment, zie A65); latere wijzigingen aan de klant of de prijslijst veranderen een goedgekeurd, aangeleverd, gefactureerd of afgesloten voorstel niet. Wordt een aangeleverd voorstel teruggezet, dan worden de prijzen in de nieuwe versie opnieuw opgehaald voor de dag van het werk.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | —                     |
| A81 | _Nieuw in 3.2, gewijzigd in 3.3_: zolang niet gekend is welk pakket de klant gebruikt en wat het kan inlezen (V90), levert de toepassing een **generiek CSV-bestand**, waarvan de **designer het formaat vastlegt**: één regel per factuurlijn, met voorstelnummer en versie, klant (naam, adres, ondernemingsnummer, klantnummer in het pakket), datum van het werk, taaknummer, omschrijving, aantal, eenheid, eenheidsprijs, lijnbedrag zonder btw en btw-percentage (21 %), maar **geen btw-bedrag per lijn** (A84); puntkomma, UTF-8, decimale komma, zoals de bestaande taakexport (ontwerp B4). Kan het pakket dit niet inlezen, dan wordt het formaat aangepast. **Bevestigd door de klant, 30/12/2026** (issue #241, V90 beantwoord): een algemeen CSV-bestand met een voorstelnummer op elke regel is goed.                                                                                                                                                                                                        | V90                   |
| A82 | _Nieuw in 3.2, gewijzigd in 3.3_ (op basis van de beslissing over V64, "21% BTW"): de toepassing rekent **altijd 21 % btw**, op elke lijn en voor elke klant. Is een ander tarief of verlegging nodig, dan past de backoffice of de boekhouder dat aan **in het pakket**. Hoe er afgerond wordt, staat in A84. **Bevestigd door de klant, 30/12/2026** (issue #241, V91 beantwoord): altijd 21 %; kantoor past het tarief zo nodig aan in het programma.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | V91                   |
| A83 | _Nieuw in 3.3_ (review #242, B1): **geen dubbele aanlevering**. Elk voorstel krijgt een vast, uniek **voorstelnummer** dat nooit hergebruikt wordt, en een **versie** die begint bij 1 en met 1 stijgt telkens als een aangeleverd voorstel teruggezet wordt. Op elke regel van het exportbestand staat voorstelnummer en versie (bv. `V-1042-2`), zodat het pakket of de boekhouder een dubbele import herkent. Een nieuw bestand bevat enkel goedgekeurde, nog niet aangeleverde voorstelversies. Een **oud bestand opnieuw downloaden** kan, maar bevat enkel de voorstelversies die nog Aangeleverd zijn met **dezelfde versie**; de andere worden weggelaten met een waarschuwing die ze opsomt (US-71 AC-6, AC-9, AC-10). **Bevestigd door de klant, 30/12/2026** (issue #241, V90): een voorstelnummer op elke regel is goed.                                                                                                                                                                                         | V90                   |
| A84 | _Nieuw in 3.3, aangevuld in 3.4_ (review #242): **exact rekenen en afronden**. Bedragen worden **exact** gerekend, in **gehele centen** of als **exact decimaal getal**, nooit met kommagetallen (zwevendekommagetallen) die afrondingsfouten geven (A74). Lijnbedrag = aantal × eenheidsprijs, afgerond op de cent, waarbij een halve cent naar boven gaat (half-up). Btw = 21 % van de **som van de lijnbedragen** van het voorstel, ook op de cent afgerond, half-up. Totaal inclusief btw = som van de lijnbedragen + btw. Het **exportbestand bevat geen btw-bedrag per lijn**, enkel het lijnbedrag zonder btw en het btw-percentage; het pakket rekent de btw zelf. Rekenvoorbeeld: US-63 AC-4. **Bevestigd door de klant, 30/12/2026** (issue #241): de afronding blijft.                                                                                                                                                                                                                                            | V91                   |
| A85 | _Nieuw in 3.3, gewijzigd in 3.4_ (review #242, B3; herreview): **grenzen op invoer**, overal op de server gecontroleerd. **Eén regel voor prijzen** (eenheidsprijs en uurtarief): van **€ 0,00** tot € 10 000,00, hoogstens 2 decimalen. € 0,00 mag, bv. een gratis onderdeel bij garantie. **Negatief** mag **enkel** op een lijn die uitdrukkelijk als korting aangeduid is (US-64), en een korting brengt het totaal nooit onder € 0,00. Aantal (materiaal of toegevoegde lijn): groter dan 0, hoogstens 999,99, hoogstens 2 decimalen. Uren: zoals vandaag per kwartier, hoogstens 16u00 (ontwerp K8). Omschrijving van "ander materiaal" of een toegevoegde lijn: hoogstens 200 tekens. **Bevestigd door de klant, 28/12/2026** (issue #241, V70): prijs hoogstens € 10 000 per eenheid, aantal hoogstens 999,99, omschrijving van ander materiaal hoogstens 200 tekens.                                                                                                                                                | V70                   |
| A86 | _Nieuw in 3.3_ (review #242): **geschiedenis als gewone gegevens**. Elke versie van een voorstel (met lijnen en bedragen), elke statuswijziging (wie, wanneer, reden) en elke prijsversie (uurtarief en materiaal, met "geldig vanaf") wordt bewaard als gewone gegevens in de toepassing, niet in het auditlogboek. Bewaartermijn volgens V77: **7 jaar** (vooronderzoek, punt B4; **bevestigd door de klant, 30/12/2026**, issue #241, V77 beantwoord). Het auditlogboek blijft zoals ADR-0007 (12 maanden, enkel id's, geen vrije tekst); er is geen afwijking van die ADR nodig.                                                                                                                                                                                                                                                                                                                                                                                                                                         | V77                   |
| A87 | _Nieuw in 3.3_ (review #242): **startdatum**. Enkel taken die **op of na** een vaste startdatum afgemeld zijn, komen in voorstellen. Oudere afgewerkte taken factureert de klant zoals vandaag (US-13, US-14). _Gewijzigd in 3.4_: de startdatum is een **configuratie per installatie**, die **Elmija** instelt bij de ingebruikname; het is geen recht van een rol in de toepassing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | V92                   |
| A88 | _Nieuw in 3.3_: de bestaande **klantenlijst** en een **materiaal- of prijslijst overnemen** zit niet in deze versie; de backoffice voert ze met de hand in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | V16, V70, V83         |
| A89 | _Nieuw in 3.3_: de melding aan Jurgen bij een mislukte dagelijkse run gaat per **e-mail via de bestaande mailprovider** (issue #49).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | —                     |
| A90 | _Nieuw in 3.3, gewijzigd in 3.4_ (herreview): **Niet factureren** is een status van het voorstel, met verplichte reden. Zolang het voorstel die status heeft, telt het mee en komt de taak niet automatisch opnieuw in een voorstel. Met "Toch factureren" (reden verplicht) krijgt dat voorstel de **eindstatus Vervangen**: het blijft afgesloten en ongewijzigd, telt **niet meer mee**, en de taak komt terug als "te factureren" voor een nieuw voorstel met een nieuw voorstelnummer (US-67 AC-10, US-66 AC-10). **Bevestigd door de klant, 28/12/2026** (issue #241, V78): "Niet factureren" met een reden, en "Toch factureren" geeft een nieuw voorstel.                                                                                                                                                                                                                                                                                                                                                            | V78                   |
| A91 | _Nieuw in 3.5_ (herreview v3.4): een **uurtarief van € 0,00** mag, maar bij het bewaren krijgt de backoffice eerst een **waarschuwing** die bevestigd moet worden (US-62 AC-9), omdat dan alle arbeid gratis aangerekend wordt. Een materiaalprijs van € 0,00 geeft geen waarschuwing (bv. gratis onderdeel bij garantie). "Nog geen prijs" (leeg) is iets anders dan € 0,00: enkel een lege prijs blokkeert het goedkeuren (US-61 AC-3).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | V65                   |

---

## 12. Open vragen voor de klant: facturatie

**Versie 3 (facturatie)**: zie "Open vragen over de facturatie" onderaan. **V60, V61 en V64 zijn beantwoord**
(21/12/2026) en **V62 is vervallen**. Er zijn **geen blokkerende vragen meer**: de designer kan het deel facturatie
ontwerpen. V90 (welk pakket, welk bestandsformaat) is nodig vóór de klant het exportbestand echt gebruikt, niet voor het ontwerp (A81). _Versie 3.13_: V90 is beantwoord (het algemene CSV-bestand is goed).
_Versie 3.3_: ook na de review van PR #242 zijn er **geen blokkerende vragen**. Nieuw zijn V91 (6 % bij renovatie, voor de
boekhouder) en V92 (startdatum, voor Jurgen); beide zijn niet blokkerend.
_Versie 3.13_ (30/12/2026, #404): de klant beantwoordde op issue #241 (28/12 en 30/12/2026) **V63, V69, V74, V76, V77, V78,
V80, V81, V84, V87, V88, V89, V90 en V91**, en een deel van **V70** (eenheden en grenzen) en **V83** (welke gegevens). Ze staan
onder "Beantwoord (versie 3.13)"; wat van V70 en V83 nog open is, staat op de oude plaats.

_Versie 3_: V2 (particulieren of bedrijven), V12 (boekhoudprogramma), V15 (bewaartermijn), V16 (klantenlijst overnemen)
en V20 (afronding, ook klantvraag #53) worden met de facturatie **belangrijker**. Ze zijn hieronder opgenomen in V90
(vroeger V61), V63, V69, V77 en V83.

### Open vragen over de facturatie (versie 3, 21/12/2026)

Vragen met **(B)** zijn **blokkerend**: zonder antwoord kan de designer het deel facturatie niet ontwerpen.
_Versie 3.2_: er is **geen enkele (B)-vraag meer open**; V60, V61 en V64 zijn beantwoord.
Vragen met **(O)** moet de **onderzoeker** uitzoeken (wettelijke regels); de klant of zijn boekhouder bevestigt.
De andere vragen hebben een voorlopige aanname en zijn niet blokkerend.

**Beantwoord en vervallen (versie 3.1)**

- ~~**V60** Wie maakt de echte factuur: de toepassing (optie A) of het boekhoudpakket op basis van een voorstel (optie B)?~~
  **Beantwoord** door Jurgen op 21/12/2026 16:16 (`2026-12-21-antwoorden-facturatie.txt`; comment op issue #241): **optie B**.
  Letterlijk: "je suggestie is correct; ons systeem moet alle factuurdata aanleveren (uitgevoerde werken, tijd, kosten)
  maar niet de facturatie zelf afhandelen."
- ~~**V62** Welke vermeldingen, nummering en factuurdatum gelden voor uw facturen?~~ **Vervallen** op 21/12/2026: door
  optie B regelt het boekhoudpakket nummering en wettelijke vermeldingen. Het deel "eerst nakijken vóór het vertrekt" blijft
  als aanname A67 (nakijken vóór aanleveren).

**Beantwoord (versie 3.2)**

- ~~**V61** Met welk programma werkt u, en kan het voorstellen inlezen via een koppeling of een bestand?~~
  **Beantwoord** door Jurgen op 21/12/2026 16:29 (`2026-12-21-antwoorden-facturatie.txt`; comment op issue #241). Letterlijk:
  "Werk voorlopig met een bestand". De toepassing
  levert de factuurvoorstellen als **exportbestand**, zonder rechtstreekse koppeling. Aanleveren = het bestand downloaden;
  Gefactureerd = handmatige bevestiging (er komt niets terug uit het pakket). Een koppeling staat bij "later" (hoofdstuk 10).
  **Blijft open**: welk pakket de klant gebruikt en welk bestandsformaat het kan inlezen, zie **V90**.
- ~~**V64** Welke btw-tarieven en -regelingen gebruikt u?~~ **Beantwoord** door Jurgen op 21/12/2026 16:29
  (`2026-12-21-antwoorden-facturatie.txt`; comment op issue #241). Letterlijk: "21% BTW". De vraag in dat bestand luidt "de boekhouder moet de
  btw-tarieven bevestigen"; die bevestiging blijft dus nodig (V91).
  De toepassing gebruikt **één tarief van 21 %**; **geen verlegging en geen 6 %** in deze versie. Geldt voor een factuur een
  ander tarief, dan wordt dat **in het boekhoudpakket aangepast**, of het komt later als aparte wijziging (A82, hoofdstuk 10).

  _Wat het vooronderzoek vond (`docs/research/2026-12-21-facturatie-onderzoek.md`, punt B6 en samenvatting). **Niet bevestigd: te bevestigen door de boekhouder van de klant.** Geen regel in deze analyse steunt hierop. Herschreven in 3.4 om precies het vooronderzoek te volgen:_

  - Belgische btw-plichtige ondernemingen moeten hun facturen aan andere Belgische ondernemingen sinds 1 januari 2026 als gestructureerde e-factuur via Peppol versturen. Met optie B doet het boekhoudpakket dat (zie ook V63).
  - **Renovatie van een privéwoning van minstens 10 jaar oud**: 6 %, als een vakman plaatst, gefactureerd aan de eindverbruiker, en de woning na de werken hoofdzakelijk privé gebruikt wordt. Volgens de bron in het vooronderzoek komt de installatie van airco in aanmerking, maar warmtepompen die uitsluitend koelen niet. Of **onderhoud of herstelling** van airco hieronder valt, laat het vooronderzoek open: dat moet de boekhouder bevestigen.
  - **Warmtepompen** (ook lucht-lucht die ook koelt, zolang de verwarmingsfunctie niet definitief uitgeschakeld kan worden): tijdelijk 6 % voor **levering met plaatsing** in woningen **jonger dan 10 jaar**, opeisbaar van 1/1/2026 tot en met 31/12/2030, voor een eindverbruiker, woning hoofdzakelijk privé (circulaire 2026/C/19). **Uitgesloten**: hybride warmtepompen, toestellen die alleen koelen, toestellen enkel voor een zwembad. **Onderhoud en herstelling vallen er niet onder.**
  - Of de **verlegging** (medecontractant) van toepassing is, hangt af van de **klant**: of die een periodieke btw-aangifte indient. In deze versie: aanpassen in het pakket.
  - Voor 6 % moet er een vaste verklaring op de factuur staan (volgens het vooronderzoek); dat regelt het pakket.

  Voor een aircobedrijf dat bij particulieren werkt, kan vooral het renovatietarief **veel voorstellen** raken: dan moet de
  backoffice of de boekhouder het tarief in het pakket telkens aanpassen. Zie V91.

  **Risico (versie 3.3).** Jurgens beslissing voor 21 % blijft staan. Geldt het 6 %-tarief voor een groot deel van de
  particuliere klanten, dan wordt "aanpassen in het pakket" veel handwerk, met kans op vergissingen (te veel btw
  aangerekend). Dat kan de reden zijn om later een tweede tarief in de toepassing toe te voegen (hoofdstuk 10, "Later").
  _Versie 3.13_: de klant bevestigde op 30/12/2026 dat het altijd 21 % blijft en dat kantoor het tarief zo nodig aanpast in
  het programma (V91). Het risico blijft bestaan, maar de klant aanvaardt die werkwijze.

**Beantwoord (versie 3.13; antwoorden van de klant op issue #241, 28/12 en 30/12/2026)**

- ~~**V90 (niet blokkerend voor het ontwerp)** Welk boekhoud- of facturatieprogramma gebruikt u (of uw boekhouder), en welk
  bestand kan het **inlezen** om facturen of factuurvoorstellen te maken (bv. CSV, Excel, een eigen importformaat; met
  welke kolommen)? Werkt het met eigen klantnummers of artikelcodes die in het bestand moeten staan? Kunt u ons een
  voorbeeldbestand of de handleiding van die import bezorgen?~~
  _Niet blokkerend_: tot het antwoord er is, legt de designer een **generiek CSV-formaat** vast (aanname A81). Het antwoord
  is wel nodig **vóór de klant het bestand echt gebruikt**; kan het pakket het generieke formaat niet inlezen, dan wordt het
  formaat aangepast (een kleine wijziging aan het exportbestand, niet aan de schermen). _(Vervangt het open deel van V61 en vroeger V12.)_
  _Versie 3.3_: ~~kan het pakket bij het inlezen een **dubbele import herkennen** aan het voorstelnummer en de versie (A83), of
  moet de boekhouder dat zelf controleren?~~
  **Beantwoord** door de klant op 30/12/2026 (issue #241): een **algemeen CSV-bestand met een voorstelnummer op elke regel
  is goed** (A81 en A83 bevestigd). Welk programma de klant gebruikt, staat niet in het antwoord. _Aanname:_ dat is voor deze
  versie niet nodig zolang het algemene bestand volstaat; het bestand wordt wel één keer proefgelezen in een testadministratie
  (Bijlage A, Testbaarheid).
- ~~**V91 (O, voor de boekhouder)** Volgens het vooronderzoek kan 6 % btw gelden voor renovatie van privéwoningen van minstens
  10 jaar oud (ook voor de installatie van airco), en voor de levering met plaatsing van warmtepompen in woningen jonger dan
  10 jaar (zie V64). Valt ook onderhoud of herstelling van airco onder het renovatietarief? Hoe vaak komt dat voor bij uw
  klanten (bv. welk deel van de facturen)? Volstaat het
  dat u of de boekhouder het tarief in het boekhoudprogramma aanpast, of wordt dat te veel werk? Is de afrondingsregel van A84
  (per lijn op de cent, btw op het totaal) goed? _(Beslissing Jurgen: één tarief van 21 % in de toepassing, A82.)_~~
  **Beantwoord** door de klant op 30/12/2026 (issue #241): **altijd 21 % btw**; kantoor past het tarief zo nodig aan in het
  programma (A82 bevestigd). **De afronding blijft** (A84 bevestigd).
- ~~**V63 (O)** **E-facturatie via Peppol.** Factureert u aan ondernemingen, aan particulieren of aan beide? Verstuurt uw
  boekhoudprogramma al via Peppol?~~ **Beantwoord** door de klant op 30/12/2026 (issue #241): **het programma regelt het
  versturen**. _Aanname:_ de klant factureert zowel aan particulieren als aan ondernemingen, omdat hij beide soorten klant
  wil kunnen aanduiden (US-65 AC-1); dat zei hij niet letterlijk.
- ~~**V76** Maakt uw boekhouder de facturen, of u zelf in het programma? Als de boekhouder: hoe wil hij de voorstellen
  krijgen?~~ **Beantwoord** door de klant (#241, 30/12/2026): de klant maakt de facturen **zelf** in het
  programma, niet de boekhouder (hoofdstuk 5, stap 7).
- ~~**V77 (O)** Hoe lang moet u facturen wettelijk bewaren, en in welke vorm? Hoe lang moeten taken, voorstellen en
  klantgegevens bewaard worden, en wat gebeurt er daarna mee?~~ **Beantwoord** door de klant op 30/12/2026 (issue #241):
  **7 jaar bewaren** (A86 bevestigd). Wat er na 7 jaar gebeurt (wissen of anonimiseren, V15), blijft een keuze van de klant
  bij de ingebruikname van de opschoning (Bijlage B, punt 6).
- ~~**V84** Als de facturatie werkt: wilt u de CSV-export en de knop "Markeer als gefactureerd" nog houden? Moeten er
  materialen of bedragen bij in de export?~~ **Beantwoord** door de klant op 30/12/2026 (issue #241): **de bestaande export en
  de knop "Markeer als gefactureerd" blijven** (A75 bevestigd). _Aanname:_ "de bestaande export" betekent dat er geen
  materialen of bedragen bij komen; de taakexport blijft zoals ze is.
- ~~**V88** Als u of uw boekhouder een factuur in het boekhoudprogramma nog aanpast: is het goed dat de toepassing dat niet
  weet?~~ **Beantwoord** door de klant op 30/12/2026 (issue #241): **de app hoeft niet te weten** dat een factuur achteraf
  aangepast is (A79 bevestigd).
- ~~**V89** Als een factuur in het boekhoudprogramma gecrediteerd wordt: moet het werk opnieuw gefactureerd kunnen worden
  vanuit de toepassing?~~ **Beantwoord** door de klant op 30/12/2026 (issue #241): **de huidige werking van "Gecrediteerd"
  blijft** (A69 bevestigd; US-76 AC-5).
- ~~**V74** Wilt u één factuur per taak, of alle taken van een klant per dag of per maand samen op één factuur? Gaat de
  factuur soms naar iemand anders dan de klant waar gewerkt wordt (eigenaar, syndicus, hoofdkantoor)? Wat moet er op de
  factuur staan over het werk: enkel "onderhoud airco", of ook de notities van de technieker?~~ **Beantwoord** door de klant
  op 28/12/2026 (issue #241, 15:32 en 15:41): **één voorstel per taak** (A70 bevestigd); de factuur gaat **enkel naar de klant
  van de taak**, niet naar een eigenaar of syndicus; er komen **geen notities van de technieker** op de factuur. Een apart
  facturatieadres van dezelfde klant blijft mogelijk (US-65 AC-2, AC-7).
- ~~**V69** Hoe rondt u de uren af op de factuur?~~ **Beantwoord** door de klant op 28/12/2026 (issue #241, 15:04): de uren
  worden **niet afgerond**; ze blijven zoals de technieker ze per kwartier invult (US-63 AC-5; A17 en A65 op dit punt
  bevestigd). _Aanname:_ daarmee is ook klantvraag #53 beantwoord; dat issue kan gesloten worden.
- **V70, deel eenheden en grenzen** ~~In welke eenheden (stuk, meter, kilogram)? Wat is een redelijk maximum per lijn?~~
  **Beantwoord** door de klant op 28/12/2026 (issue #241, 15:04): de eenheid van een materiaal mag vast liggen; stuk, meter en
  kilogram, plus uur voor arbeid, volstaan; hoogstens 30 materialen per afmelding is goed; prijs hoogstens € 10 000 per
  eenheid, aantal hoogstens 999,99, omschrijving van ander materiaal hoogstens 200 tekens (A63 en A85 bevestigd); bij ander
  materiaal vult kantoor de prijs later in het factuurvoorstel in.
- ~~**V78** Hoe gaat u om met werk dat niet gefactureerd wordt (garantie, gratis nazicht)?~~ **Beantwoord** door de klant op
  28/12/2026 (issue #241, 15:32): "Niet factureren" met een reden, en "Toch factureren" geeft een nieuw voorstel (A90 bevestigd).
- ~~**V80** Op welk uur moet de toepassing de factuurvoorstellen van de dag klaarzetten? Ook in het weekend?~~ **Beantwoord**
  door de klant op 28/12/2026 (issue #241, 15:32): om **20:00 (winter) of 21:00 (zomer)**, ook in het weekend (A66 bevestigd).
- ~~**V81** Wie mag prijzen en tarieven wijzigen, en wie mag voorstellen goedkeuren en aanleveren? Mogen de techniekers prijzen
  of bedragen zien? Wie keurt goed als u allebei afwezig bent?~~ **Beantwoord** door de klant op 28/12/2026 (issue #241, 15:32
  en 15:41): prijzen wijzigen en voorstellen goedkeuren mogen de **zaakvoerder en de kantoormedewerker allebei** (A67 en A72
  bevestigd); zijn ze allebei afwezig, dan **wachten de voorstellen** tot een van beiden terug is.
- **V83, deel gegevens** ~~Welke klantgegevens heeft u vandaag al voor de facturatie?~~ **Beantwoord** door de klant op
  28/12/2026 (issue #241): soort klant (particulier of onderneming), volledig adres, ondernemingsnummer bij een onderneming,
  en een klantnummer in het boekhoudprogramma dat **niet verplicht** is (A76 bevestigd; US-65 AC-5, AC-6).
- ~~**V87** Hoeveel dagen duurt het normaal tussen het downloaden van het bestand en het factureren in het pakket? Wilt u bij
  de bevestiging het factuurnummer uit het pakket invullen, of is dat niet nodig?~~ **Beantwoord** door de klant op 28/12/2026
  (issue #241, 15:32): na **7 kalenderdagen** "wacht op bevestiging" (US-76 AC-6); en op 30/12/2026: het factuurnummer **mag
  ingevuld worden, maar is niet verplicht** (zoals US-76 AC-2 al zegt; A78 bevestigd).

**Over het pakket en het bestand (nieuw in versie 3.2)**

- _V90 is beantwoord in versie 3.13 (zie hierboven)._

**Nieuw in versie 3.3 (niet blokkerend)**

- _V91 is beantwoord in versie 3.13 (zie hierboven)._
- **V92 (voor Jurgen, bij de ingebruikname)** Vanaf welke **afmelddatum** moeten taken in factuurvoorstellen komen? Taken die
  eerder afgemeld zijn, factureert de klant zoals vandaag. _(Aanname A87: een vaste startdatum, als configuratie per installatie ingesteld door Elmija.)_

**Niet meer blokkerend (versie 3.1)**

~~**V63 (O)** **E-facturatie via Peppol.** _Gewijzigd in 3.1_: het versturen via Peppol doet het boekhoudpakket, niet de toepassing; daarom niet meer blokkerend. Wel nog te weten: factureert u aan ondernemingen, aan particulieren of aan beide (vroeger V2)? Verstuurt uw boekhoudprogramma al via Peppol? Zie het vooronderzoek bij V64.~~ _Beantwoord in versie 3.13 (zie "Beantwoord (versie 3.13)")._

**Over het boekhoudpakket (nieuw in versie 3.1)**

- ~~**V87** _Gewijzigd in 3.2_ (er komt niets terug uit het pakket, V61): hoeveel dagen duurt het normaal tussen het downloaden van het bestand en het factureren in het pakket (om een voorstel als "wacht op bevestiging" te tonen, US-76 AC-6)? Wilt u bij de bevestiging het factuurnummer uit het pakket invullen, of is dat niet nodig? _(Klantnummers en artikelcodes: zie V90. Aanname A78: de backoffice bevestigt handmatig.)_~~ _Beantwoord in versie 3.13: 7 kalenderdagen; factuurnummer mag, niet verplicht._
- ~~**V88** Als u of uw boekhouder een factuur in het boekhoudprogramma nog aanpast (bv. een lijn toevoegt, een korting geeft of het btw-tarief wijzigt): is het goed dat de toepassing dat niet weet? _(Aanname A79: de toepassing past niets aan. Gewijzigd in 3.2: het tonen van een verschil vervalt, want er komt niets terug.)_~~ _Beantwoord in versie 3.13._
- ~~**V89** Als een factuur in het boekhoudprogramma gecrediteerd wordt: moet het werk opnieuw gefactureerd kunnen worden vanuit de toepassing? _(Gewijzigd in 3.3, aanname A69: de backoffice duidt het voorstel aan als **Gecrediteerd**, met reden; de taak komt in een nieuw voorstel. Wordt er na een creditnota nooit opnieuw gefactureerd, dan kiest de backoffice voor het nieuwe voorstel "Niet factureren".)_~~ _Beantwoord in versie 3.13._

**Over de prijzen** _(Aanname A65: één uurtarief, geen extra regels.)_

- **V65** Rekent u één uurtarief voor al het werk, of een ander tarief per soort werk (nazicht, onderhoud, herstelling) of per technieker?
- **V66** Rekent u meer aan 's avonds, in het weekend, op feestdagen of bij dringend werk? Zo ja, hoeveel en vanaf welk uur?
- **V67** Rekent u de verplaatsing aan? Als vast bedrag per bezoek, per kilometer, per zone, of op basis van de tijd? _(Aanname A16: de toepassing registreert enkel de tijd bij de klant.)_
- **V68** Is er een minimum (bv. altijd minstens één uur), een vaste prijs voor bepaald werk (bv. een standaardonderhoud), of een startbedrag per bezoek?
- ~~**V69** Hoe rondt u de uren af op de factuur: per kwartier, per half uur, per uur, en naar boven of naar het dichtstbijzijnde? _(Zie ook klantvraag #53 en vroeger V20. Aanname: niet afronden.)_~~ _Beantwoord in versie 3.13: niet afronden._
- **V70** Welke materialen rekent u aan (onderdelen, filters, koelmiddel, klein materiaal)? Heeft u al een lijst met prijzen (Excel, prijslijst van uw leverancier)? Rekent u een vaste verkoopprijs, of de aankoopprijs plus een marge? ~~In welke eenheden (stuk, meter, kilogram)?~~ Wie houdt de prijzen bij? ~~Wat is een redelijk maximum per lijn (om tikfouten op te vangen)?~~ _(Aanname A85: hoogstens € 10 000,00 per eenheid en een aantal van hoogstens 999,99. Deel eenheden en grenzen beantwoord in versie 3.13.)_ **Nog open**: welke materialen, bestaande prijslijst, vaste prijs of marge, wie de prijzen bijhoudt.
- **V71** Geeft u soms kortingen? Als bedrag of als percentage, op de hele factuur of op een lijn?
- **V72** Heeft u klanten met andere afspraken, bv. een vast tarief of een onderhoudscontract?
- **V73** Staan uw prijzen vandaag inclusief of exclusief btw (bv. voor particulieren)?

**Over de facturen**

- ~~**V74** Wilt u één factuur per taak, of alle taken van een klant per dag of per maand samen op één factuur? Gaat de factuur soms naar iemand anders dan de klant waar gewerkt wordt (eigenaar, syndicus, hoofdkantoor)? Wat moet er op de factuur staan over het werk: enkel "onderhoud airco", of ook de notities van de technieker? _(Aanname A70: één factuur per taak.)_~~ _Beantwoord in versie 3.13: één voorstel per taak, enkel de klant van de taak, geen notities van de technieker._
- ~~**V75** Hoe krijgt uw klant de factuur, van welk e-mailadres?~~ _Vervallen in 3.1_: het boekhoudpakket verstuurt.
- ~~**V76** _Gewijzigd in 3.1_: maakt uw boekhouder de facturen, of u zelf in het programma? Als de boekhouder: hoe wil hij de voorstellen krijgen? _(Hangt samen met V61.)_~~ _Beantwoord in versie 3.13: de klant zelf._
- ~~**V77 (O)** Hoe lang moet u facturen wettelijk bewaren, en in welke vorm? _Gewijzigd in 3.1_: de facturen bewaart het pakket; voor de toepassing de vraag hoe lang taken, voorstellen en klantgegevens bewaard moeten worden, en wat er daarna mee gebeurt. _(Vroeger V15. Aanname A86, versie 3.3: 7 jaar, volgens het vooronderzoek punt B4; te bevestigen door de boekhouder.)_~~ _Beantwoord in versie 3.13: 7 jaar._
- ~~**V78** _Gewijzigd in 3.1_: hoe gaat u om met werk dat niet gefactureerd wordt (garantie, gratis nazicht)? (Creditnota's maakt het pakket; zie V89.) _(Aanname A90, versie 3.3: status "Niet factureren" met reden.)_~~ _Beantwoord in versie 3.13: A90 bevestigd._
- **V79** Wilt u in de toepassing zien welke facturen betaald zijn, of volstaat uw boekhoudprogramma? _(Aanname A73: niet in de toepassing.)_
- ~~**V80** Op welk uur moet de toepassing de factuurvoorstellen van de dag klaarzetten? Ook in het weekend?~~ _Beantwoord in versie 3.13: 20:00 (winter) of 21:00 (zomer), ook in het weekend._
- ~~**V81** Wie mag prijzen en tarieven wijzigen, en wie mag voorstellen goedkeuren en aanleveren: u en de backoffice-medewerker, of enkel u? Mogen de techniekers prijzen of bedragen zien? Wie keurt goed als u allebei afwezig bent? _(Aanname A67, A72.)_~~ _Beantwoord in versie 3.13: zaakvoerder en kantoormedewerker allebei; bij afwezigheid van beiden wachten de voorstellen._
- ~~**V82** Wat is het nummer van uw laatste factuur?~~ _Vervallen in 3.1_: het pakket nummert. Blijft: wanneer wilt u starten met voorstellen uit de toepassing (bv. bij het begin van een maand)?
- **V83** ~~Welke klantgegevens heeft u vandaag al voor de facturatie (ondernemingsnummer, facturatieadres, e-mail, klantnummer)?~~ Staan die in uw boekhoudprogramma, en moeten we ze overnemen, zodat een klant in beide programma's dezelfde is? _(Vroeger V16. Aanname A88, versie 3.3: niet overnemen in deze versie; de backoffice voert ze met de hand in. Deel gegevens beantwoord in versie 3.13.)_ **Nog open**: overnemen of niet.
- ~~**V84** Als de facturatie werkt: wilt u de CSV-export en de knop "Markeer als gefactureerd" nog houden? Moeten er materialen of bedragen bij in de export? _(Aanname A75.)_~~ _Beantwoord in versie 3.13: beide blijven._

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
_Gewijzigd in versie 3.3_ (review #242): nieuw zijn "Prijsberekening in de backend", "Grenzen op invoer", "Exportbestand en
CSV-injectie" en "Dagelijkse run"; "Spoor", "Onveranderlijkheid", "Aanleveren" en "Nauwkeurigheid" zijn aangepast.

**Prijsberekening in de backend** _(nieuw in 3.3)_

Bron: wijziging 3, letterlijk: "Daarvoor is dus ook een prijsberekening nodig in de backend."

- Alle **lijnbedragen, btw en totalen** worden **enkel op de server** berekend, op één plaats in de code (US-63).
- De browser stuurt **nooit** lijnbedragen, btw of totalen mee; enkel invoer (aantallen, eenheidsprijzen, omschrijvingen,
  uren, reden). Stuurt een verzoek toch zulke waarden mee, dan worden ze genegeerd (US-63 AC-7). Een test bewijst dat.
- Wat op het scherm staat, komt van de server; een berekening in de browser is hoogstens een voorbeeld en wordt nooit bewaard.

**Grenzen op invoer** _(nieuw in 3.3)_

- Alle grenzen van A85 worden op de **server** gecontroleerd (Zod, zoals elders in het project), ook als het formulier ze al
  controleert: eenheidsprijs en uurtarief van € 0,00 tot € 10 000,00 met hoogstens 2 decimalen (€ 0,00 mag, bv. gratis bij
  garantie); negatief enkel op een kortingslijn, en nooit een totaal onder € 0,00; aantallen groter dan 0, hoogstens 999,99, hoogstens 2 decimalen;
  omschrijvingen hoogstens 200 tekens (US-60 AC-4, US-61 AC-5, US-62 AC-8, US-67 AC-8).

**Rechten**

- Prijzen, tarieven, bedragen en voorstellen zijn enkel zichtbaar voor de backoffice en de zaakvoerder (A72, V81). De technieker
  ziet ze nergens, ook niet in een lijst, een melding, een bestand of de broncode van een pagina.
- Elke handeling op prijzen en voorstellen controleert de rol op de server, en wordt getest (zoals de bestaande acties).
- De dagelijkse facturatie draait zonder gebruiker. Ze mag enkel conceptvoorstellen maken; ze kan niets goedkeuren of
  aanleveren (A67).
- Het exportbestand kan enkel de backoffice downloaden; de controle gebeurt op de server, zoals bij de taakexport (ontwerp B4).
- ~~Een antwoord van het pakket wordt enkel aanvaard als het echt van het pakket komt.~~ _Vervallen in 3.2_: er komt geen antwoord.
- _Nieuw in 3.3_: opent een technieker een facturatiescherm, een voorstel of het exportbestand via een rechtstreekse URL, dan
  krijgt hij de gewone **"niet gevonden"-pagina (HTTP 404)**, zoals ADR-0010 voorschrijft; nooit gegevens, nooit een bestand,
  en geen verschil tussen "bestaat niet" en "mag je niet zien" (US-67 AC-11, US-71 AC-8).

**Dagelijkse run** _(nieuw in 3.3)_

- De dagelijkse run kan enkel gestart worden door de **geplande start** of door een aangemelde **backoffice-gebruiker**
  (opnieuw starten na een mislukking, US-66 AC-6). Een **anonieme start is niet mogelijk**.
- De geplande start bewijst zich met een **geheim dat enkel op de server** staat (omgevingsvariabele, nooit in de code, nooit in
  de browser, nooit in een `NEXT_PUBLIC_`-variabele; tech-stack). Een oproep zonder of met een fout geheim start niets en wordt
  vastgelegd (US-66 AC-9).
- Twee runs tegelijk (gepland en met de hand) geven geen dubbele voorstellen (US-66 AC-3).

**Spoor: geschiedenis en auditlogboek** _(gewijzigd in 3.3)_

- **Geschiedenis als gewone gegevens** (A86): elke versie van een voorstel met lijnen en bedragen, elke statuswijziging (wie,
  wanneer, reden), elk gedownload exportbestand (welke voorstelversies), en elke prijsversie (uurtarief en materiaal, met
  "geldig vanaf", wie en wanneer). Bewaard volgens V77: 7 jaar (bevestigd door de klant, 30/12/2026). Zo zijn oude en nieuwe prijzen en de redenen van
  terugzetten terug te vinden, zonder het auditlogboek daarvoor te gebruiken (US-72 AC-2, US-74).
- **Auditlogboek precies zoals ADR-0007**: vaste gebeurtenissen met id's, zonder bedragen, oude of nieuwe waarden of vrije
  tekst, 12 maanden bewaard. Gebeurtenissen voor: voorstel gemaakt, gewijzigd, verwijderd, goedgekeurd, teruggezet,
  bevestigd, gecrediteerd, niet gefactureerd; exportbestand gedownload (zoals `tasks_exported`); prijs gewijzigd; dagelijkse
  run gelopen, mislukt of geweigerd. Er is **geen afwijking van ADR-0007** nodig.

**Onveranderlijkheid**

- Een **goedgekeurd** voorstel kan niet gewijzigd worden (enkel terug naar concept zolang het niet aangeleverd is); een
  **aangeleverd** of **gefactureerd** voorstel kan door niemand gewijzigd worden, ook niet door de toepassing zelf.
  _Gewijzigd in 3.3_: enkel een terugzetting met reden van een aangeleverd voorstel (US-76 AC-3) maakt een **nieuwe versie**;
  de vorige versie blijft ongewijzigd bewaard. Een gefactureerd voorstel kan enkel nog naar **Gecrediteerd** (US-76 AC-5).
- **Gecrediteerd** en **Vervangen** zijn eindstatussen: niets aan zo'n voorstel kan nog wijzigen, en ze tellen niet meer mee
  (US-76 AC-7). Aan een voorstel met **Niet factureren** kan ook niets wijzigen; enkel "Toch factureren" maakt er Vervangen
  van (A90). _(Gewijzigd in 3.4.)_
- Wat in een goedgekeurd voorstel staat (klantgegevens, prijzen, btw), is een **kopie** op het moment van goedkeuren (A80).
- ~~Nummering doorlopend en zonder gaten~~ _Vervallen in 3.1_: het pakket nummert. Een **voorstelnummer** wordt wel nooit
  hergebruikt (A83).

**Aanleveren via het exportbestand** _(gewijzigd in 3.3)_

- Geen enkele voorstelversie komt in twee verschillende nieuwe exportbestanden, ook niet als twee mensen tegelijk downloaden (US-71 AC-6).
- Elke regel van het bestand bevat **voorstelnummer en versie**, zodat een dubbele import herkenbaar is (A83, US-71 AC-10).
- Een **eerder bestand opnieuw downloaden** bevat enkel de voorstelversies die nog Aangeleverd zijn met dezelfde versie; de
  andere worden weggelaten, met een waarschuwing die ze opsomt (US-71 AC-9). Zo kan opnieuw downloaden nooit leiden tot het
  opnieuw factureren van een voorstel dat intussen teruggezet, vervangen, gefactureerd of afgesloten is.
- Wat in het bestand staat, is exact wat goedgekeurd werd.

**Exportbestand en CSV-injectie** _(nieuw in 3.3)_

- **Tekstcellen** die beginnen met `=`, `+`, `-`, `@`, een tab of een regelterugloop krijgen een `'` vooraan, zoals bij de
  taakexport (ontwerp B4). Dat voorvoegsel geldt **enkel voor tekst**.
- **Getallen** (aantallen, prijzen, lijnbedragen, btw-percentage) worden apart gecontroleerd (A85) en **als getal** geschreven,
  zonder voorvoegsel, zodat het pakket ze als getal inleest. Een negatief getal (kortingslijn) blijft dus een getal.
- De omschrijving van **"ander materiaal"** wordt **door de technieker getypt** op zijn gsm, en een toegevoegde lijn door de
  backoffice. Dat is onbetrouwbare invoer en een **risico**: ze wordt op de server gevalideerd (lengte, geen besturingstekens),
  in het scherm veilig getoond (geen HTML) en in het bestand behandeld als tekstcel met de regel hierboven (US-60 AC-2,
  US-71 AC-11). Een test met een omschrijving als `=HYPERLINK(...)` bewijst het.

**Nauwkeurigheid**

- Bedragen in **eurocent** (gehele getallen), nooit met kommagetallen die afrondingsfouten geven (A74). Uren staan al als
  minuten (ontwerp, hoofdstuk 6).
- _Gewijzigd in 3.3_: de afrondingsregel staat in **A84** (half-up per lijn; btw 21 % op het totaal, half-up), op één plaats in
  de code, met het rekenvoorbeeld van US-63 AC-4 als test. Het totaal van het voorstel is altijd gelijk aan de som van wat in
  het voorstel staat. Rekent het pakket anders af, dan kan het totaal in het pakket enkele centen verschillen; dat merkt de
  toepassing niet (geen terugmelding). Daarom bevat het bestand geen btw-bedrag per lijn (A84).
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
- Een mislukking is zichtbaar voor de backoffice en meldt zich bij Jurgen per e-mail (A66, A89).

**Testbaarheid**

- De rekenregels worden beschreven als tabellen met voorbeelden (invoer en verwacht bedrag), op basis van echte
  facturen van de klant (V86). Elk voorbeeld wordt een test, en waar mogelijk wordt het resultaat vergeleken met wat het
  pakket berekent.
- Onveranderlijkheid, rechten (technieker ziet geen bedragen, krijgt een 404, kan het bestand niet downloaden), de dagelijkse
  run (opnieuw lopen, dag overslaan, anonieme of foute start geweigerd), dubbel aanleveren, opnieuw downloaden van een oud
  bestand (met weggelaten voorstellen), handmatig bevestigen, terugzetten (versie +1), Gecrediteerd, Niet factureren en Vervangen (die niet meer meetelt), prijzen van € 0,00, de
  startdatum, de grenzen op invoer, het negeren van bedragen uit de browser, en CSV-injectie krijgen elk een eigen test.
- Het rekenvoorbeeld van US-63 AC-4 (€ 13,89 + € 18,50 = € 32,39; btw € 6,80; totaal € 39,19) en dat van US-63 AC-2 zijn vaste tests.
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
   gemiste dag, de Belgische tijd (zomer- en wintertijd), en een melding bij een mislukking. _Nieuw in 3.3_: de start moet
   beschermd zijn (geen anonieme start, geheim enkel op de server; Bijlage A, "Dagelijkse run").
3. ~~**Pdf-generatie.**~~ _Vervallen in 3.1_: het pakket maakt de factuur.
4. ~~**Nummering zonder gaten bij gelijktijdigheid.**~~ _Vervallen in 3.1_: het pakket nummert. Wel blijft: twee mensen die
   tegelijk goedkeuren of aanleveren, of de dagelijkse run die tegelijk loopt, mogen geen dubbel voorstel of dubbele aanlevering geven.
5. **Onveranderlijkheid in de database** _(gewijzigd in 3.1: voor goedgekeurde, aangeleverde en gefactureerde voorstellen)_.
   Naar het voorbeeld van de trigger op het auditlogboek (ADR-0007), met dezelfde eerlijke beperking (wie databasetoegang heeft,
   kan ze omzeilen).
6. **Auditlogboek en bewaring** _(gewijzigd in 3.3)_. De geschiedenis van voorstellen en prijzen wordt als **gewone gegevens**
   bewaard (versies, prijsversies met "geldig vanaf", statuswijzigingen met reden), volgens V77: 7 jaar (A86, bevestigd door de klant op 30/12/2026). Het
   auditlogboek blijft zoals ADR-0007 (12 maanden, enkel id's). Er is dus **geen afwijking van ADR-0007** nodig. Aandacht: de
   opschoning van het auditlogboek mag de geschiedenis niet raken (US-74 AC-4), en voor de 7 jaar is een eigen, later
   opschoonmoment nodig.
7. **Gegevensmodel** _(gewijzigd in 3.3)_. Wat de toepassing bewaart: het voorstel met vast **voorstelnummer** en **versies**
   (elke versie met haar lijnen en bedragen), de geschiedenis, de exportbestanden (welke voorstelversies erin zaten), het
   handmatig ingevulde factuur- en creditnotanummer, de prijsversies met "geldig vanaf", de startdatum (A87), en de
   klantnummers en artikelcodes van het pakket. Klanten en materialen worden met de hand ingevoerd (A88).
8. **Impact op wat al gebouwd is.** De status Gefactureerd, de acties "Markeer als gefactureerd" en "Markering ongedaan maken"
   (B1, B3), de export (B4), de urencorrectie (B3) en het afmeldscherm (T3) veranderen. _Versie 3.2_: Gefactureerd volgt nu uit
   een handmatige bevestiging van het voorstel (US-14, US-76); "ongedaan maken" gebeurt via het voorstel. Het nieuwe
   exportbestand staat naast de bestaande taakexport (B4), en kan dezelfde CSV-opbouw hergebruiken (let op: het voorvoegsel
   tegen injectie enkel voor tekstcellen, getallen als getal; Bijlage A). _Versie 3.3_: "Markeer als gefactureerd" moet taken
   in een voorstel weigeren (US-14 AC-7).
9. **Afmelden op de gsm.** Materialen toevoegen moet snel blijven met één hand en zonder in te zoomen. Ingevulde materialen
   mogen niet verloren gaan bij een slechte verbinding. _Facturatie 3.8_ (beslissing van Jurgen in #266, verwerkt via #270):
   materialen kunnen ook **zonder verbinding** ingegeven worden, in dezelfde afmelding als uren en notities; een offline
   afmelding met een intussen uitgeschakeld materiaal wordt als geheel geweigerd, en voor de prijs telt de dag op de gsm als
   de klokcontrole slaagt (zie [taakplanning-offline.md](taakplanning-offline.md), US-44 AC-9 en AC-10, US-46 AC-12, US-47 AC-5
   en AC-6). De vroegere zin "de toepassing werkt niet offline (V17)" vervalt.
   _Facturatie 3.13_, **aandachtspunt voor offline fase 2** (beslissing K-O9 van Jurgen, 30/12/2026, #363; de criteria staan in
   het offline-epic en worden daar bijgewerkt, niet hier): neemt kantoor een geweigerde offline afmelding met een intussen
   uitgeschakeld materiaal over, dan kiest kantoor **per materiaal** "Overnemen als ander materiaal" (de standaard, **zonder
   prijs**) of "Niet overnemen" (kantoor voegt daarna zelf een vervanging toe). Gevolg voor de facturatie, zonder nieuw
   criterium: een overgenomen "ander materiaal" zonder prijs blokkeert het goedkeuren tot kantoor de prijs in het voorstel
   invult, zoals elk ander materiaal zonder prijs (US-61 AC-3, A91). Een prijs van € 0,00 telt als ingevuld.
10. **Nieuwe dependencies en diensten** _(gewijzigd in 3.2)_: met een generiek CSV-bestand is waarschijnlijk **geen** nieuwe
    dependency nodig (de taakexport gebruikt er ook geen, ontwerp K3). Vraagt het pakket later een ander formaat (bv. Excel of
    XML), dan kan dat wel een dependency vragen, met goedkeuring van Jurgen. Pdf, e-mail naar klanten, Peppol en een API van
    het pakket zijn niet nodig. _Nieuw in 3.3_: de **melding aan Jurgen** bij een mislukte run gaat per e-mail via de
    **bestaande mailprovider** (issue #49, A89); daar is geen nieuwe dienst voor nodig.
11. **Configuratie per klant** _(gewijzigd in 3.2)_. Tarieven en eventueel het bestandsformaat zijn per installatie
    verschillend (eigen Supabase-project per klant). Het btw-tarief is vast 21 % (A82), liefst op één plaats in de code, zodat
    een latere wijziging klein blijft. Er zijn geen sleutels voor het pakket nodig (geen koppeling). _Nieuw in 3.3_: de
    startdatum (A87) en het geheim voor de geplande start (Bijlage A) zijn ook per installatie.
12. **Wat als het inlezen mislukt of de factuur in het pakket anders is** _(gewijzigd in 3.3)_. Het ontwerp moet tonen:
    voorstellen die lang op bevestiging wachten (US-76 AC-6), het handmatig bevestigen (AC-2, ook voor meerdere tegelijk),
    het terugzetten met reden en een nieuwe versie (AC-3), het aanduiden als Gecrediteerd (AC-5), Niet factureren en
    Toch factureren met de status Vervangen (US-67 AC-5, AC-10), en het opnieuw downloaden van een eerder bestand met de waarschuwing over
    weggelaten voorstellen (US-71 AC-9). Weigeringen en een verschil in totaal uit het pakket zijn **vervallen** (geen terugmelding).
