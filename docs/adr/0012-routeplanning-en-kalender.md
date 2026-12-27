# ADR-0012: Route- en verkeersdienst, kalendercomponent en automatische planning

- **Status**: Voorgesteld
- **Datum**: 2026-12-22
- **Beslist door**: Jurgen (nog niet beslist)
- **Issues**: epic #249 (bouwen), klantvragen #235
- **Bronnen**: `docs/analysis/taakplanning-kalender.md` (kalender 3.5, hoofdstuk 13 en 14),
  `docs/design/taakplanning-kalender.md` (ontwerp), `docs/research/2026-12-21-kalender-routeplanning-onderzoek.md`
  (vooronderzoek, verder "het vooronderzoek"; prijzen en voorwaarden geraadpleegd op 21/12/2026, niet opnieuw nagekeken)

## Samenvatting voor Jurgen

De kalenderplanning vraagt vier keuzes die een nieuwe leverancier, een nieuwe dependency of een structurele keuze
zijn. Er is niets gebouwd en niets gekozen. Hieronder staat per keuze mijn advies; de beslissing ligt bij jou.

| #   | Keuze                                  | Advies                                                                                                                                              | Kost per klant per maand (schatting)                                                                                                                                                                                                                                                                                                                 | Belangrijkste voorwaarde                                                                             |
| --- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| D1  | Route- en verkeersdienst               | **HERE** (adres naar plaats, en rijtijd per rit met verwachte file), met een eigen account per klant                                                | Kalender: waarschijnlijk **$0** (binnen het gratis volume)                                                                                                                                                                                                                                                                                           | HERE bevestigt schriftelijk verwerking in de EU, **of** jij aanvaardt hier een uitzondering op KB-01 |
| D2  | Kalendercomponent                      | **Zelf bouwen met `@dnd-kit/core`** (MIT, gratis)                                                                                                   | **$0**                                                                                                                                                                                                                                                                                                                                               | Goedkeuring van één nieuwe dependency                                                                |
| D3  | Optimalisatie (automatische planning)  | **HERE Tour Planning** achter een eigen tussenlaag, na een korte proef met geanonimiseerde gegevens. Terugvaloptie: een eigen planner in TypeScript | **ongeveer $8** (1 voorstel per werkdag) tot **ongeveer $56** (3 per werkdag), kleine klant. Wat de app hoogstens toelaat zonder maandbudget: ~$490 (K), ~$2.000 (G) met optie A; ~$1.200 (K), ~$4.800 (G) met terugvaloptie B; bij G plus ritten van Routing v8 boven het gratis volume (prijs nog na te vragen); zie "Kost in het slechtste geval" | Dezelfde als D1. De proef moet tonen dat het voorstel echt minder rijden geeft                       |
| D4  | Uitleg bij het voorstel (US-25, Could) | **Geen taalmodel (LLM).** Wil de klant US-25, dan een uitleg met vaste zinnen, opgebouwd uit de berekening                                          | **$0**                                                                                                                                                                                                                                                                                                                                               | Geen                                                                                                 |

De grootste open vraag is niet technisch: **geen enkele dienst met verwachte file is in het vooronderzoek bevestigd
als "verwerking enkel in de EU"**. HERE en TomTom zijn Nederlandse bedrijven met een verwerkersovereenkomst, maar
werken met subverwerkers en standaardcontractbepalingen buiten de EER. KB-01 eist verwerking en opslag in de EU, of een
beslissing van jou in een ADR. Dit ADR is die plaats: zie "Wat Jurgen moet beslissen".

## Context

### Wat er nodig is

Uit de analyse (kalender 3.5) en het ontwerp:

1. **Adres naar plaats op de kaart** (geocoderen) voor elke taak en voor het depot (US-01 AC-4, US-16).
2. **Rijtijd tussen twee plaatsen voor een toekomstig vertrekuur, met de verwachte file** (US-16 AC-1 en AC-2,
   US-24). Het geplande uur van een taak is het aankomstuur; het vertrek wordt teruggerekend (A25).
3. **Een kalender met slepen**: dagweergave met een kolom per technieker, weekweergave per technieker, blokken van
   reistijd plus duur, slepen per kwartier naar een ander uur, een andere dag of een andere technieker (US-15 tot
   US-20). Alles ook zonder slepen (KB-12, US-19 AC-6).
4. **Een automatische planning**: taken verdelen over techniekers en dagen, open taken toewijzen, volgorde met zo
   weinig mogelijk reistijd, vertrek en einde op het depot, verwachte file per rit, een einduur, vaste taken op hun
   plaats (US-22 tot US-24, US-26). Dat is een routeplanningsprobleem voor meerdere voertuigen met rijtijden die van
   het uur afhangen (hoofdstuk 14 van de analyse).
5. **Eventueel een uitleg in gewone taal** bij het voorstel (US-25, Could).

### Randvoorwaarden

- **KB-01**: adressen naar een dienst sturen is een doorgifte aan een nieuwe subverwerker: verwerkersovereenkomst,
  **verwerking en opslag in de EU**, opgenomen in de privacydocumentatie van de klant (#88) en akkoord van de klant
  (V42). Een dienst buiten de EU kan enkel na een beslissing van Jurgen in een ADR. Dezelfde eis geldt voor een
  AI-dienst.
- **KB-02**: naar de dienst gaat enkel een adres of een plaats en een vertrekuur. Nooit klantnaam, telefoon, e-mail,
  instructies, notities, taaknummer, id of naam van de technieker. Ook een reeks adressen met vertrekuren is de
  dagroute van één persoon (aandachtspunt).
- **KB-04**: plaatsen en reistijden niet langer bewaren dan nodig, en in de EU; ook de voorwaarden van de dienst tellen.
- **KB-09**: de sleutel van de dienst blijft op de server. **KB-10**: een storing blokkeert het plannen niet.
  **KB-11**: het aantal vragen aan de dienst blijft beperkt en voorspelbaar.
- `docs/tech-stack.md`: zo weinig mogelijk dependencies; een nieuwe dependency vraagt goedkeuring.
- **ADR-0002**: elke klant heeft een eigen Supabase-project; data lezen en schrijven via Drizzle, vanuit server-code.
- **ADR-0004**: Vercel, functies in `fra1`. Volgens het vooronderzoek (B.2, Vercel-documentatie van 16/12/2026, niet
  in ADR-0004) mag een functie standaard 300 seconden draaien, op Pro tot 800 seconden. C++- of Java-programma's
  (VROOM, jsprit) draaien er niet.
- **ADR-0009**: de CSP houdt `script-src 'self' 'unsafe-inline'`, `style-src 'unsafe-inline'` en `connect-src 'self'`.
  De browser praat dus nooit rechtstreeks met een externe dienst; inline `style`-attributen (positie van een blok)
  zijn toegelaten. Een kaart of script van een dienst in de browser is niet gevraagd en zou de CSP raken.
- **ADR-0007**: elke verplaatsing en elk aanvaard of verworpen voorstel komt in `audit_events` (zie het ontwerp).

### Schaal en uitgangspunten voor de kosten

Het vooronderzoek rekende met 20 techniekers en 100 taken per dag, met een thuisadres per technieker. Door het
antwoord op V26 vertrekt iedereen op **één depot**, en A12 gaat uit van minder dan 10 techniekers. Daarom twee
scenario's:

| Scenario      | Techniekers | Taken per werkdag | Werkdagen | Plaatsen per dag (taken + depot) |
| ------------- | ----------- | ----------------- | --------- | -------------------------------- |
| **K** (klein) | 5           | 25                | 21        | 26                               |
| **G** (groot) | 20          | 100               | 21        | 101                              |

- Prijzen uit het vooronderzoek, in USD zonder btw. De prijspagina van HERE is ongedateerd. **Alle bedragen zijn
  schattingen en moeten nagekeken worden** voor een klant ze te zien krijgt.
- Ik neem aan dat het gratis volume per account geldt en dat elke klant een eigen account heeft (zoals het eigen
  Supabase-project, ADR-0002). Of de voorwaarden van HERE dat toelaten voor commercieel gebruik, is niet nagekeken.
  Met één account voor alle klanten tellen de volumes op.
- De kalender vraagt een rijtijd per rit (vorige plaats naar volgende plaats), met cache (zie het ontwerp). Na een
  verplaatsing worden enkel de gewijzigde ritten opnieuw gevraagd.

## Keuze D1: route- en verkeersdienst

### Opties

| Optie                                           | Verwachte file op een toekomstig uur                    | EU en GDPR (vooronderzoek A.1)                                                                                                                                                                   | Bewaren van resultaten                                                 | Kost kalender (K / G)              | Opmerking                                                                          |
| ----------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------- |
| **A. HERE** (Geocoding, Routing v8, Matrix v8)  | Ja: live of historisch, afhankelijk van hoe ver vooruit | Nederlands bedrijf, DPA sinds 17/10/2024. HERE is **voor sommige gegevens verwerker, voor andere zelfstandig verantwoordelijke**. Gegevens "kunnen in een ander land verwerkt worden", met SCC's | Niet nagekeken; "Permanent Geocoding" zit niet in het gratis basisplan | $0 / $0 (binnen het gratis volume) | Matrix telt goedkoop (5 × het grootste aantal punten)                              |
| B. TomTom                                       | Ja: `departAt` in de toekomst, historisch verkeer       | Nederlands bedrijf, verwerker; subverwerkers AWS, Azure, Scalyr met SCC's buiten de EER                                                                                                          | Voorwaarden niet kunnen nalezen                                        | Prijs per 1.000 niet gevonden      | Waypoint Optimization stopt op 31/05/2027, dus geen eigen planner van TomTom       |
| C. Google (Routes API)                          | Ja (verkeersmodel staat als experimenteel)              | VS; de gevonden voorwaarden behandelen Google als zelfstandig verantwoordelijke                                                                                                                  | Coördinaten hoogstens 30 dagen                                         | Hoog bij een matrix met verkeer    | Botst met KB-01; 10 tot 50 keer duurder voor een matrix                            |
| D. Mapbox                                       | Gedeeltelijk, in bèta                                   | VS, niet onderzocht                                                                                                                                                                              | Tijdelijk geocoderen: bewaren verboden                                 | Niet berekend                      | Bèta, VS                                                                           |
| E. OSRM of Valhalla, zelf gehost in de EU       | **Nee**                                                 | Volledig in eigen hand                                                                                                                                                                           | Geen beperking                                                         | $0 API, wel een eigen server       | Voldoet niet aan US-24 en de file in US-16; een server buiten Vercel om te beheren |
| F. Vlaamse Geolocation Service (enkel adressen) | n.v.t. (geen rijtijden)                                 | Overheidsdienst; voorwaarden, dekking (ook Brussel en Wallonië?) en bewaarrecht niet bekend                                                                                                      | Niet bekend                                                            | Niet bekend                        | Enkel als aanvulling voor het geocoderen, naast A of B                             |

**Schatting HERE voor de kalender** (Routing v8 en Geocoding):

- Rijtijden: K ongeveer 30 ritten per dag (25 taken plus 5 ritten terug), met herberekeningen na slepen en de
  controle van een voorstel ongeveer 1.900 per maand; G ongeveer 7.600. Het gratis volume voor auto-routing is
  30.000 per maand (vooronderzoek A.2): **$0**.
- Adressen: K ongeveer 525 nieuwe per maand, G ongeveer 2.100; gratis tot 30.000: **$0**. Mogen we de plaatsen niet
  bewaren, dan wordt elk adres bij het openen van de kalender opnieuw gevraagd: K ongeveer 5.000, G ongeveer 21.000 per
  maand, nog altijd binnen het gratis volume.

### Hoe de dienst gebruikt wordt (voor elke optie gelijk)

- Enkel vanuit server-code, met een sleutel in een server-only omgevingsvariabele (`ROUTING_API_KEY`, nooit
  `NEXT_PUBLIC_`), per klant (KB-09). De browser praat nooit met de dienst; `connect-src 'self'` blijft.
- **Sleutel niet in de URL, als het kan (na te kijken bij HERE).** HERE gebruikt vaak `apiKey` in de querystring; zo'n
  URL kan in logs van tussenliggende systemen of in een foutmelding van `fetch` terechtkomen. Voorkeur: OAuth 2.0 met
  een kortlevend token in de header `Authorization: Bearer …` (server-side opgehaald, enkel in het geheugen). Bij HERE
  vraagt dat een **access key ID en een access key secret** in plaats van één API-sleutel: twee server-only
  omgevingsvariabelen (`ROUTING_ACCESS_KEY_ID`, `ROUTING_ACCESS_KEY_SECRET`). Kan dat
  niet voor een dienst, dan logt de adapter nooit een URL, querystring of fout-object van `fetch`, enkel een vaste
  foutcode, en bewijst een unit test (time-out, HTTP-fout) dat geen logregel de sleutel of `apiKey=` bevat.
- Een eigen tussenlaag `src/lib/routing/` met twee functies: `geocode(adres)` en `travelTime(van, naar, vertrekuur)`.
  De rest van de app kent de leverancier niet. Een andere leverancier is dan een nieuwe adapter, geen herbouw.
- Verzoeken bevatten enkel straat, huisnummer, postcode, gemeente en land, of twee plaatsen en een vertrekuur
  (KB-02). Een unit test controleert de opbouw van elk verzoek tegen een lijst toegelaten velden.
- Time-out van 5 seconden per verzoek; bij een fout of time-out "reistijd onbekend" (KB-10). Logregels bevatten enkel
  het soort fout, nooit een adres of plaats.
- Het aankomstuur is gepland, het vertrek wordt teruggerekend (A25). Biedt de dienst een optie "aankomen om", dan is
  dat één verzoek; anders twee (eerst schatten, dan opnieuw met het berekende vertrek). Na te kijken in de proef.

## Keuze D2: kalendercomponent

**Status van D2: Beslist** door Jurgen op 22/12/2026 (#267): eigen bouw met `@dnd-kit/core` (optie B), gebouwd in BT-K06.
De goedkeuring geldt enkel voor dat pakket en de hulppakketten die het nodig heeft. D1, D3 en D4 zijn nog open.

| Optie                                           | Licentie en kost                                                                                                                        | Wat we zelf bouwen                                                                            | Toetsenbord en schermlezer                                            | CSP (ADR-0009)                                                                                    | Risico's                                                                                                                                                   |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. FullCalendar Premium v7                      | Commercieel: vanaf **$480** (1 tot 10 ontwikkelaars), jaarlijkse verlenging. Of één licentie meerdere klantprojecten dekt: na te vragen | Blokken met reistijd en duur (eigen weergave), waarschuwingen, de lijst niet-ingepland        | Weergaven slagen voor axe; slepen met het toetsenbord niet beschreven | Waarschijnlijk in orde (v7 bundelt geen eigen CSS meer), niet getest                              | Twee dependencies (plus `temporal-polyfill`); licentie per project onduidelijk; shadcn-thema bestaat, maar eigen weergave blijft nodig                     |
| **B. Zelf bouwen met `@dnd-kit/core`** (advies) | MIT, **$0**                                                                                                                             | Raster met kolommen, blokken, snappen per kwartier, weekweergave                              | **Toetsenbordsensor en meldingen voor schermlezers ingebouwd**        | Geen `eval` of externe scripts gevonden; posities met inline `style`, toegelaten door `style-src` | Meer eigen code. De nieuwere `@dnd-kit/react` is nog vóór 1.0; we kiezen de stabiele `@dnd-kit/core` (versie en onderhoud na te kijken bij de goedkeuring) |
| C. Zelf bouwen zonder dependency                | $0                                                                                                                                      | Alles, ook slepen met muis en aanraken (pointer events), snappen, meldingen voor schermlezers | Zelf te bouwen; zonder dat enkel via het formulier (US-19 AC-6)       | Geen probleem                                                                                     | Meeste eigen code; toegankelijkheid van het slepen zelf is ons werk                                                                                        |
| D. Andere bibliotheken                          | react-big-calendar (MIT), Schedule-X v4, Bryntum, DayPilot Lite, MUI X Scheduler                                                        | n.v.t.                                                                                        | Wisselend                                                             | Wisselend                                                                                         | Vooronderzoek C.2: veel verouderde dependencies, slepen betalend, dure licentie, verplichte vermelding of bèta                                             |

**Waarom ik afwijk van het vooronderzoek** (dat een proef met FullCalendar aanraadde): wat we nodig hebben is smal
(kolommen per technieker, een week per technieker, snappen per kwartier) en de eigenlijke weergave (reistijdstuk,
duur, waarschuwingen, slotje "vast", statuslabel in tekst) moeten we in beide gevallen zelf maken. Met `@dnd-kit/core`
blijft het één kleine, gratis pakketfamilie, in shadcn/ui-stijl, goed te testen met Testing Library, zonder licentie
die per klant kan tellen. Let op: `@dnd-kit/core` brengt ook `@dnd-kit/accessibility`, `@dnd-kit/utilities` en `tslib`
mee (te bevestigen met `pnpm why` bij de goedkeuring); de goedkeuring geldt voor dat geheel. Optie C is een goede terugval als je geen enkele dependency wilt: slepen wordt dan iets minder
toegankelijk, maar alles kan via het formulier.

## Keuze D3: optimalisatie (automatische planning)

| Optie                                                  | Kwaliteit                                                                                      | Verkeer per tijdstip                                    | Kost per klant per maand (K / G)                                                                                            | EU en GDPR                                                                                                                         | Op Vercel                                                          | Eigen code en onderhoud                                                                                                                                                  |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **A. HERE Tour Planning** (advies, na een proef)       | Hoog (volgens de leverancier; niet gemeten)                                                    | Ja: live of historisch                                  | 1 voorstel per werkdag: **~$8 / ~$80**. 3 per werkdag: **~$56 / ~$275**                                                     | Als D1-A. HERE krijgt de volledige dagroutes (voertuigen met een anoniem nummer): de herleidbaarheid van KB-02 is hier het grootst | Ja; synchroon tot 240 s rekentijd, dus begrensd of asynchroon      | Weinig: één adapter die ons model vertaalt naar het verzoek en terug                                                                                                     |
| B. Eigen planner in TypeScript met een matrix van HERE | Redelijk tot goed (invoegen en verbeteren, bv. 2-opt); zonder garantie, meetbaar met testcases | Zelf te bepalen: één matrix per tijdvak (bv. 4 per dag) | 1 tijdvak: **~$1 / ~$45**. 4 tijdvakken: **~$46 / ~$220** (per voorstel per werkdag; meer voorstellen kosten evenveel meer) | Als D1-A. HERE krijgt enkel een verzameling plaatsen per tijdvak, niet wie welke rit rijdt: minder herleidbaar                     | Ja, rekent naar verwachting in seconden                            | Veel: meerdere dagen, techniekers, open taken, einduur, vaste taken, rijtijd die van het uur afhangt. Kans op subtiele fouten; een stevige set testgevallen is verplicht |
| C. Google Route Optimization                           | Zeer hoog                                                                                      | `considerRoadTraffic`, niet precies beschreven          | ~$33 (vooronderzoek, schaal G)                                                                                              | VS, geen regionale endpoints, geen SLA, rol van Google onder de GDPR                                                               | Ja                                                                 | Weinig                                                                                                                                                                   |
| D. VROOM, jsprit of OR-Tools, zelf gehost              | Hoog tot zeer hoog                                                                             | VROOM: één matrix; de rest zelf te modelleren           | $0 aan licentie, plus een eigen server en de matrixkost van B                                                               | Eigen server in de EU                                                                                                              | **Nee**: een aparte server (C++, Java) of een tweede taal (Python) | Een extra server om te beheren en te beveiligen; niet geschikt voor een eenmansbedrijf                                                                                   |
| E. Een taalmodel (LLM) laat optimaliseren              | Niet aantoonbaar goed, telkens anders                                                          | Niet controleerbaar                                     | Niet onderzocht                                                                                                             | Nieuwe subverwerker                                                                                                                | Ja                                                                 | Niet testbaar met vaste voorbeelden; botst met "testbaar en herhaalbaar" (hoofdstuk 14). **Niet voorgesteld**                                                            |

Uitleg bij de bedragen (vooronderzoek, prijzen van 21/12/2026):

- **Tour Planning** telt elke verwerkte plaats (start, taak, einde): 500 gratis, daarna $33 per 1.000. K: 25 taken
  plus 2 × 5 depotplaatsen = 35 per dag, × 21 = 735 per maand, dus (735 − 500) × $0,033 ≈ **$8**. Drie voorstellen per
  werkdag: 2.205 per maand ≈ **$56**. G: 140 per dag ≈ **$80** (vooronderzoek), drie per dag ≈ **$275**.
- **Matrix**: bij 5 of meer punten aan beide kanten telt een matrix als 5 × het grootste aantal punten; 2.500 gratis,
  daarna $5,50 per 1.000. K: 26 plaatsen = 130 per matrix. Eén tijdvak per werkdag: 2.730 per maand ≈ **$1**; vier
  tijdvakken: 10.920 ≈ **$46**. G: 505 per matrix, ≈ **$45** en ≈ **$220**.
- In beide gevallen worden daarna enkel de gekozen ritten nog eens op het exacte vertrekuur gevraagd (Routing v8,
  gratis volume), zodat de kalender en de vergelijking "nu en met dit voorstel" met dezelfde bron rekenen.

**Kost in het slechtste geval (KB-11).** De bedragen hierboven gaan uit van normaal gebruik. Wat de grenzen toelaten,
is veel meer. Bij Tour Planning telt een voorstel van 7 dagen 7 × 35 = 245 plaatsen (K) of 7 × 140 = 980 (G):

| Grens in de app                         | Dienst                                 | K (klein), per maand                                           | G (groot), per maand                                                         |
| --------------------------------------- | -------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 20 voorstellen per dag, elk van 7 dagen | Tour Planning (optie A)                | **~$3.400**                                                    | **~$13.600**                                                                 |
| 3 voorstellen per dag, elk van 7 dagen  | Tour Planning (optie A)                | ~$490                                                          | ~$2.000                                                                      |
| 3 voorstellen per dag, elk van 7 dagen  | Matrix, 4 tijdvakken (terugvaloptie B) | ~$1.200                                                        | ~$4.800                                                                      |
| 20 voorstellen per dag, elk van 7 dagen | Matrix, 4 tijdvakken (terugvaloptie B) | ~$8.100                                                        | ~$32.400                                                                     |
| 3 voorstellen per dag, elk van 7 dagen  | Routing v8 (ritten nu en met voorstel) | $0 (~26.500 ritten, binnen 30.000 gratis)                      | boven het gratis volume (~106.000 ritten); **prijs per 1.000 niet gevonden** |
| 20 voorstellen per dag, elk van 7 dagen | Routing v8 (ritten nu en met voorstel) | boven het gratis volume (~176.000 ritten); prijs niet gevonden | ver boven het gratis volume (~706.000 ritten)                                |
| 3 per dag, plus een maandbudget         | alle diensten samen                    | hoogstens het budget                                           | hoogstens het budget                                                         |

Berekening (21 werkdagen, prijzen uit het vooronderzoek):

- Tour Planning: K bij 20 per dag 245 × 20 × 21 = 102.900 plaatsen, min 500 gratis, × $0,033 ≈ $3.400; G 980 × 20 × 21
  = 411.600, ≈ $13.600.
- Matrix (optie B): een voorstel van 7 dagen heeft 176 plaatsen (K) of 701 (G); per tijdvak 5 × 176 = 880 of 5 × 701 =
  3.505 transacties, × 4 tijdvakken, min 2.500 gratis, × $0,0055.
- Routing v8: per voorstel de ritten nu en met voorstel, ongeveer 2 × 7 × 30 = 420 (K) of 2 × 7 × 120 = 1.680 (G).

Een grens per dag alleen begrenst de kost dus niet genoeg. **Voorstel**: hoogstens 3 voorstellen per dag **en** een
maandbudget per klant van ongeveer **2× het verwachte gebruik van die klant** (bv. ~$110 voor klant K bij 3 voorstellen
per werkdag, ~$160 voor klant G bij 1 voorstel per werkdag). De app houdt het verbruik zelf bij (geteld aantal verwerkte
plaatsen, matrixtransacties en ritten boven het gratis volume per kalendermaand, omgerekend met de prijzen als
constanten) en telt **vóór elke aanvraag de geschatte kost van die aanvraag** mee (aantal plaatsen en ritten van het
gevraagde voorstel). Zou het budget daarmee overschreden worden, dan weigert B10 met "Het budget voor automatisch
plannen is deze maand op. Neem contact op met Jurgen.", en de kalender blijft werken. Daarnaast een budgetwaarschuwing
in het account van de dienst. De grenzen en het bedrag kiest Jurgen (keuze K-K7 in het ontwerp).

**Waarom optie A, met een proef.** Voor een eenmansbedrijf met AI-agents als ontwikkelaars weegt de hoeveelheid eigen
rekencode zwaar: de automatische planning moet tegelijk techniekers, dagen, open taken, een einduur, vaste taken en
een rijtijd die van het uur afhangt aankunnen. Voor een kleine klant is Tour Planning bovendien niet duurder dan een
eigen planner met vier tijdvakken. De kwaliteit is niet gemeten; daarom eerst een **proef van één of twee dagen**:
een week met verzonnen (of geanonimiseerde) taken in de Kempen, en meten (1) of het voorstel minder rijden geeft dan
een gewone planning, (2) hoe lang het rekenen duurt: op schaal G de rekentijd van de planner binnen 60 seconden en de
ritten nu en met voorstel binnen 40 seconden, met de verzoeklimieten van HERE (het tijdsbudget van het ontwerp,
hoofdstuk 6.3), (3) of de verzoeken enkel de toegelaten velden bevatten. Valt de
proef tegen, dan optie B, zonder dat de schermen veranderen: de tussenlaag `src/lib/planning/planner.ts` verbergt welke
optie gebruikt wordt.

**Hoe dan ook** (beide opties) bewaakt de app zelf de regels die de analyse vraagt: vaste en opgepikte taken blijven
staan, nooit naar een uitgeschakelde technieker, enkel binnen de gekozen periode en techniekers, niet later terug dan
het einduur, en de totale reistijd van de taken die nu al ingepland zijn mag niet stijgen (US-22 AC-1). Een voorstel
dat die regels breekt, wordt niet getoond. Dat staat in pure functies met unit tests, los van de leverancier.

## Keuze D4: uitleg bij het voorstel (US-25, Could)

| Optie                                                               | Wat                                                                                                                                           | GDPR                                                                   | Kost            | Risico                                                                                                |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------- |
| A. Geen uitleg                                                      | US-25 niet bouwen                                                                                                                             | Niets                                                                  | $0              | Kantoor vertrouwt het voorstel misschien minder; de vergelijking nu en voorstel blijft                |
| **B. Vaste zinnen uit de berekening** (advies als US-25 gewenst is) | Bv. "Taak #1066 in Retie staat vóór Oud-Turnhout: zo rijdt Kevin 20 minuten minder." Opgebouwd uit taaknummers, gemeenten, uren en reistijden | Geen nieuwe subverwerker; enkel gegevens die we al hebben (US-25 AC-2) | $0              | Minder vloeiend dan een taalmodel; beperkt tot een paar soorten zinnen                                |
| C. Een taalmodel (LLM)                                              | De berekening wordt in tekst omgezet door een AI-dienst                                                                                       | Nieuwe subverwerker; KB-01 eist verwerking in de EU; V43 aan de klant  | Niet onderzocht | Een nieuwe dependency of API-sleutel per klant; de tekst kan iets beweren wat de berekening niet zegt |

Advies: optie A tot de klant om een uitleg vraagt (US-25 is Could), daarna optie B. Een taalmodel is voor deze
toepassing niet nodig, en ook niet om te optimaliseren (keuze D3, optie E).

## Beslissing (voorstel)

Voorgesteld, nog niet beslist:

1. **D1**: HERE als route- en verkeersdienst (geocoderen en rijtijd per rit), via een eigen tussenlaag, **op
   voorwaarde dat** (a) HERE schriftelijk bevestigt dat de gegevens van deze diensten in de EU verwerkt en opgeslagen
   worden, of jij in dit ADR een uitzondering op KB-01 aanvaardt; (b) de verwerkersovereenkomst getekend is en in de
   privacydocumentatie van de klant staat (#88); (c) de klant akkoord gaat (V42); (d) de voorwaarden over het bewaren
   van plaatsen en rijtijden nagekeken zijn (bepaalt de cache, zie het ontwerp). Eén account en één sleutel per klant;
   de klant betaalt het gebruik (of jij rekent het door).
2. **D2**: de kalender zelf bouwen met `@dnd-kit/core` (nieuwe dependency).
3. **D3**: HERE Tour Planning achter `src/lib/planning/planner.ts`, na een geslaagde proef; anders een eigen planner
   in TypeScript met een matrix van HERE.
4. **D4**: geen taalmodel. US-25 voorlopig niet bouwen; komt het er toch, dan met vaste zinnen.

Na je beslissing worden `docs/tech-stack.md` (nieuwe lagen "Route- en verkeersdienst", "Kalender" en "Automatische
planning") en dit ADR bijgewerkt. De sleutels komen in `.env.example` (zonder waarde) en in de README-checklist voor
een nieuw project: bij OAuth `ROUTING_ACCESS_KEY_ID` en `ROUTING_ACCESS_KEY_SECRET` (aan te maken in het HERE-account
van de klant, per omgeving, en beperkt tot de gebruikte diensten als HERE dat toelaat), anders `ROUTING_API_KEY`.

## Overwogen alternatieven

- **TomTom (D1-B)**: technisch gelijkwaardig, maar de prijs per 1.000 matrixtransacties en de voorwaarden over bewaren
  waren niet te vinden, en de eigen planner van TomTom stopt in mei 2027. Een goed tweede adres om de EU-vraag te
  stellen.
- **Google (D1-C, D3-C)**: Amerikaanse leverancier en rol onder de GDPR; voor een matrix met verkeer veel duurder.
- **Zelf gehoste routering zonder verkeer (D1-E)**: voldoet niet aan US-24.
- **FullCalendar Premium (D2-A)**: zie de motivatie bij D2. Goede keuze als je liever minder eigen kalendercode hebt
  en de licentie per project bevestigd is.
- **VROOM, jsprit, OR-Tools (D3-D)**: vragen een extra server of een tweede programmeertaal.
- **Een taalmodel (D3-E, D4-C)**: niet herhaalbaar of controleerbaar voor het rekenen; voor de uitleg niet nodig.

## Gevolgen

- **Positief**: kantoor krijgt realistische rijtijden met verwachte file, en een voorstel met minder rijden, zonder een
  eigen server. De leverancier zit achter een tussenlaag en is te vervangen. De kalender blijft in shadcn/ui-stijl.
- **Negatief en risico's**:
  - Een nieuwe subverwerker per klant, met een nieuwe sleutel per klant en een kost per gebruik.
  - De EU-eis van KB-01 is voor HERE niet bevestigd (zie hierboven). Zonder bevestiging of uitzondering kan stap 2 van
    de bouw (reistijd) niet live bij een klant.
  - HERE is voor sommige gegevens zelfstandig verantwoordelijke; wat dat voor onze verzoeken betekent, is niet
    nagekeken.
  - Prijzen zijn ongedateerd en kunnen veranderen; de gratis volumes per account zijn een aanname.
  - Tour Planning: de kwaliteit is niet gemeten (daarom de proef), en de dienst ziet de volledige dagroutes.
  - `@dnd-kit/core` is een dependency die we moeten bijhouden (Dependabot).
- **Wat agents hierdoor wel en niet mogen doen**:
  - Zolang dit ADR "Voorgesteld" is: geen dependency toevoegen, geen account of sleutel aanmaken, geen verzoek naar een
    externe dienst in code. Stap 1 van de bouw (kalender en slepen, BT-K01 tot BT-K07) hangt enkel af van D2.
  - Na de beslissing: de dienst enkel vanuit server-code aanroepen, via `src/lib/routing/` en
    `src/lib/planning/planner.ts`; nooit vanuit de browser; nooit een veld buiten de toegelaten lijst; geen kaart of
    script van de dienst in de browser zonder nieuwe beslissing (CSP, ADR-0009).

## Beveiliging en kwaliteit

- **Wat wordt beschermd, en tegen wie?** Adressen van klanten en de dagroutes van techniekers, tegen doorgifte buiten
  wat nodig is (een externe dienst, een AI-dienst) en tegen misbruik van de sleutel (kosten, gegevens).
- **Wat beschermt de beslissing niet?** De dienst ziet adressen en vertrekuren; uit een reeks verzoeken van één dag
  kan hij een dagroute samenstellen, ook zonder naam of id (KB-02). Bij Tour Planning krijgt hij die routes zelfs
  rechtstreeks. Het ontwerp beperkt dat (geen id's, cache, verzoeken van alle techniekers van een dag door elkaar),
  maar sluit het niet uit.
- **Autorisatie**: enkel backoffice (en zaakvoerder, A15) kan iets laten berekenen; gecontroleerd in elke Server
  Action met `requireRole("backoffice")` en in de matrix-tests (`server-actions-matrix.test.ts`). Een technieker kan
  langs geen enkele weg een berekening uitlokken (KB-06).
- **Gegevens**: plaatsen van adressen op de taak en het depot (bewaard zolang de taak bestaat, of korter als de
  voorwaarden dat vragen); reistijden in een cache zonder koppeling met taak of technieker, gewist na hoogstens 30
  dagen en zodra de dag voorbij is; planningsvoorstellen 30 dagen. Alles in de eigen Supabase-database van de klant
  (Frankfurt), RLS aan zonder policies (ADR-0002).
- **Lekken**: geen adres, plaats of antwoord van de dienst in logregels, URL's of foutmeldingen voor de gebruiker; de
  sleutel nooit in de browser, in een `NEXT_PUBLIC_`-variabele, in logs of in de repository (gitleaks).
- **Misbruik en kost (KB-11)**: geen verzoek bij elke muisbeweging; hoogstens één voorstel tegelijk, hoogstens 3 per
  dag, een maximale periode van 7 dagen en een maandbudget in de app (zie "Kost in het slechtste geval"); daarnaast een
  budgetwaarschuwing in het account van de dienst (in te stellen door Jurgen).
- **Instellingen buiten de repository**: account en sleutel per klant, budgetwaarschuwing en, als de dienst het
  toelaat, de sleutel beperken tot de gebruikte API's. Komt in de README-checklist (skill `new-project-setup`).
- **Bewijs**: unit tests op de opbouw van elk verzoek (toegelaten velden, KB-02), op time-out en storing ("reistijd
  onbekend", KB-10), op de regels van het voorstel (US-22) met vaste voorbeelden; een test dat geen client-bundel
  `ROUTING_API_KEY` bevat; e2e met een nep-dienst (geen echte verzoeken in CI). De proef bij D3 levert de meting van de
  kwaliteit.
- **Restrisico en opvolging**: EU-verwerking (vraag aan HERE), bewaarrecht (vraag aan HERE), licentie per project
  (enkel bij D2-A). Elk punt wordt een issue met label `beslissing` of `actie: Jurgen`.
- **Herzien wanneer**: de prijzen of voorwaarden van de dienst veranderen, de klant groeit voorbij scenario G, of de
  security-auditor bevindingen heeft (KB-15: na de bouw volgt een beveiligingsaudit).

## Wat Jurgen moet beslissen of navragen

1. D1 tot D4 kiezen (of een ander advies vragen).
2. Bij HERE (of TomTom) navragen: verwerking en opslag in de EU, rol als verwerker of verantwoordelijke voor onze
   verzoeken, bewaren van plaatsen en rijtijden (en hoe lang), gratis volume per account bij commercieel gebruik.
   **Geen bevestiging?** Dan beslissen of je een uitzondering op KB-01 aanvaardt, met de reden erbij in dit ADR.
3. Wie betaalt: elke klant een eigen account (advies, zoals Supabase), of één account van jou met doorrekening.
4. De klant laten akkoord gaan met de doorgifte van adressen (V42) en een budget afspreken (V41).
5. Alleen bij D2-A: bij FullCalendar navragen of één licentie meerdere klantprojecten dekt.
6. De grenzen op de kost kiezen: voorstellen per dag, en het maandbudget per klant (zie "Kost in het slechtste geval").
7. Bij HERE navragen of OAuth met een token in de header kan voor Geocoding, Routing en Tour Planning, zodat de sleutel
   niet in de URL staat; dat werkt met een access key ID en een access key secret per account (hoe lang een token
   geldt en of het paar per dienst te beperken is, ook navragen). Ook navragen: de prijs van Routing v8 boven het
   gratis volume.
