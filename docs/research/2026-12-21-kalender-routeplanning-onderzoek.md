> Vooronderzoek voor de wijziging kalender, gemaakt door een onderzoeksagent op 21/12/2026. Ter info voor het ontwerp; prijzen en voorwaarden van externe diensten nog na te kijken.

# Vooronderzoek: kalender, routeplanning en automatische planning voor airco-techniekers

_Technisch vooronderzoek, geen code. Opgesteld op 21 december 2026._
_Alle bronnen zijn op 21 december 2026 geraadpleegd. Waar een bronpagina zelf een datum vermeldt, staat die erbij ("pagina bijgewerkt …"). Prijzen zijn in USD tenzij anders vermeld, zonder btw._

---

## Samenvatting in gewone taal

De functie bestaat uit drie delen, met elk een andere soort keuze:

| Onderdeel                        | Wat het doet                                                                                                        | Aanbeveling in één zin                                                                                                                                                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Reistijden en verkeer**     | Uitrekenen hoe lang een technieker van adres X naar adres Y rijdt, op een bepaald uur, met de verwachte drukte      | **HERE** (Matrix Routing v8 + Routing v8). Het is een Europese leverancier met voorspeld verkeer op een gekozen vertrektijd, en het telt grote matrices goedkoop. **TomTom** is het alternatief.                                                                                      |
| **B. Automatische planning**     | Taken zo over techniekers en uren verdelen dat er zo weinig mogelijk gereden wordt, binnen tijdvensters en werkuren | Begin met de beheerde dienst **HERE Tour Planning** (ongeveer $80 per maand per klant). Een eigen eenvoudige planner in TypeScript houden we achter de hand als terugvaloptie. Een AI-taalmodel laten we **niet** optimaliseren: het mag wel uitleggen en voorstellen.                |
| **C. Kalenderscherm met slepen** | Dag- en weekweergave per technieker, taken verslepen, ook naar een andere technieker                                | Bouw eerst een korte proefopstelling met **FullCalendar Premium v7** (vanaf $480 per jaar). Lukt dat niet met de strikte CSP, of past de licentie niet, dan bouwen we het **zelf met dnd-kit**. In beide gevallen komt er een knop "Verplaats naar…" voor wie niet kan of wil slepen. |

Er zijn drie grote risico's:

1. Mogen we de reistijden en coördinaten bewaren? Dat hangt af van de licentievoorwaarden van elke leverancier.
2. Elke kaartdienst krijgt klantadressen en is dus een **subverwerker** onder de GDPR.
3. De prijzen verschillen per leverancier sterk, tot een factor 50, afhankelijk van hoe ze een "matrix" tellen.

---

## Uitgangspunten voor de kostenschatting

Deze aannames gelden voor alle berekeningen hieronder:

- 20 techniekers × ongeveer 5 taken per dag = **100 taakadressen per dag**.
- Elke technieker heeft een eigen start- en eindpunt, bijvoorbeeld zijn thuisadres: **20 extra locaties**, dus **120 locaties** in totaal.
- Eén volledige herplanning per dag, op **21 werkdagen** per maand.
- Een volledige afstandsmatrix van 120 × 120 locaties telt **14.400 "elementen"** (elke combinatie van vertrekpunt en bestemming).
- Verkeer verschilt per uur. Daarom twee scenario's:
  - **S1**: één matrix per dag, berekend voor één vertrektijd (bijvoorbeeld 8u30).
  - **S2**: vier matrices per dag, voor vier tijdstippen (ochtendspits, voormiddag, middag, avondspits). Dat is nauwkeuriger.
- Het herberekenen na slepen gaat telkens maar over enkele ritten. Dat is te verwaarlozen tegenover de dagelijkse matrix.
- Adressen omzetten naar coördinaten (geocoderen): hooguit ongeveer 100 nieuwe adressen per dag, dus ongeveer 2.100 per maand. Bij vaste klanten worden dat er minder, als we coördinaten mogen bewaren (zie verder).

---

## A. Route-, reistijd- en verkeersdiensten

### A.1 Vergelijkingstabel

|                                                   | **Google Routes API** (Compute Route Matrix)                                                                                                                                                                                           | **TomTom** Matrix Routing v2                                                                                                                                 | **HERE** Matrix Routing v8                                                                                                                                                                  | **Mapbox** Matrix API                                                                                                                                          | **OpenRouteService / OSRM / Valhalla**                                                                                                       |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Voorspeld verkeer op een toekomstig tijdstip?** | Ja. Met `TRAFFIC_AWARE_OPTIMAL` en een `departureTime` combineert het model `BEST_GUESS` historisch en live verkeer. Er zijn ook `PESSIMISTIC` en `OPTIMISTIC`. Dit verkeersmodel staat als **experimenteel (pre-GA)** vermeld. [1]    | Ja. `departAt` mag een toekomstige tijd zijn. Standaard geldt `traffic=historical` (historische reistijden), `traffic=live` kan voor "nu". [2]               | Ja. Met een `departureTime` gebruikt de dienst "live of historische verkeersdata, afhankelijk van hoe ver in de toekomst". Er geldt maar één vertrektijd voor alle vertrekpunten samen. [3] | Gedeeltelijk. Het profiel `driving-traffic` met `depart_at` bestaat, maar is **bèta** en vraagt een aparte aanmelding. [4]                                     | **Nee**, geen verkeer. Valhalla kan voorspelde snelheden gebruiken als je die data zelf aanlevert, en OpenStreetMap heeft die data niet. [5] |
| **Maximale matrixgrootte**                        | 625 elementen per aanvraag, maar slechts **100** met `TRAFFIC_AWARE_OPTIMAL`. Daarbovenop een limiet van **3.000 elementen per minuut**. [6]                                                                                           | Synchroon tot 100×100. Tot 200×200 binnen 400×400 km. Grotere matrices enkel met een Enterprise-contract. [2]                                                | Geen limiet gevonden op de geraadpleegde pagina.                                                                                                                                            | 25 coördinaten per aanvraag, maar slechts **10 met `driving-traffic`**. Daarnaast 30 aanvragen per minuut. [4]                                                 | Afhankelijk van de eigen server. De publieke ORS-dienst heeft quota (niet geverifieerd: de pagina kon niet geladen worden).                  |
| **Hoe wordt geteld?**                             | Per element (vertrekpunt × bestemming). [6]                                                                                                                                                                                            | Zijn er langs beide kanten meer dan 5 punten, dan geldt **5 × het grootste aantal**. 120×120 telt dus als **600 transacties**. [7]                           | Zelfde regel als TomTom: **5 × het grootste aantal** als beide kanten 5 of meer punten hebben. [8]                                                                                          | Per element. [9]                                                                                                                                               | Gratis (eigen server)                                                                                                                        |
| **Prijs en gratis volume**                        | Matrix Pro (met verkeer): **$10 per 1.000** elementen in de eerste schijf, 5.000 gratis per maand. Essentials (zonder verkeer): $5 per 1.000, 10.000 gratis. Pagina bijgewerkt 15-12-2026. [10]                                        | 2.500 matrixtransacties gratis per maand. **De prijs per 1.000 staat niet op de publieke pagina.** [11]                                                      | 2.500 gratis per maand, daarna **$5,50 per 1.000** transacties. De pagina is ongedateerd. [8]                                                                                               | 100.000 elementen gratis per maand, daarna $2,00 per 1.000, aflopend tot $1,20. [9]                                                                            | Software gratis. Een eigen server kost een vast maandbedrag (niet onderzocht).                                                               |
| **Geocodering inbegrepen?**                       | Aparte API: $5 per 1.000, 10.000 gratis. [10]                                                                                                                                                                                          | Aparte API: 20.000 gratis per maand. [11]                                                                                                                    | Aparte API: 30.000 gratis per maand, daarna $0,83 per 1.000. **"Permanent Geocoding" (bewaren) zit niet in het Base Plan.** [8]                                                             | Aparte API. "Temporary": 100.000 gratis, maar resultaten **mogen niet bewaard** worden. "Permanent" (bewaren mag): $5 per 1.000, **zonder gratis volume**. [9] | ORS heeft geocodering, OSRM en Valhalla niet.                                                                                                |
| **Vestiging / EU**                                | Google (VS). Voor klanten in de EER gelden aparte EER-voorwaarden. [12]                                                                                                                                                                | TomTom International BV, Nederland. [11]                                                                                                                     | HERE (Nederlands bedrijf; niet apart geverifieerd). Gegevens "kunnen in een ander land verwerkt worden". [13]                                                                               | Mapbox (VS), niet verder onderzocht.                                                                                                                           | Eigen keuze, bv. een server in de EU.                                                                                                        |
| **Verwerkersovereenkomst (DPA)**                  | De gevonden (gearchiveerde) Maps-voorwaarden behandelen Google als **zelfstandige verwerkingsverantwoordelijke**, niet als verwerker. [14] De huidige versie is niet geverifieerd.                                                     | Ja. TomTom verwerkt "on behalf of Licensee" (dus als verwerker). Subverwerkers zijn onder meer AWS, Microsoft Azure en Scalyr, met SCC's buiten de EER. [15] | Ja, DPA geldig sinds 17-10-2024. HERE is **voor sommige gegevens verwerker en voor andere zelfstandig verantwoordelijke**. Er gelden SCC's. [13]                                            | Niet onderzocht.                                                                                                                                               | Niet nodig bij eigen hosting.                                                                                                                |
| **Server-side gebruik**                           | Ja (REST)                                                                                                                                                                                                                              | Ja (REST)                                                                                                                                                    | Ja (REST)                                                                                                                                                                                   | Ja (REST)                                                                                                                                                      | Ja                                                                                                                                           |
| **Mag het resultaat bewaard worden?**             | EER-voorwaarden: coördinaten uit de Routes API mogen **maximaal 30 dagen** in een cache. Coördinaten uit Geocoding ook 30 dagen. Langer mag enkel per eindgebruiker afgeschermd en "niet als vervanging van een nieuwe aanvraag". [12] | Niet kunnen verifiëren: de pagina met de voorwaarden bevatte de tekst niet.                                                                                  | Niet geverifieerd. Het ontbreken van "Permanent Geocoding" in het gratis plan wijst op beperkingen bij het bewaren van coördinaten. [8]                                                     | Temporary geocoding: bewaren verboden. Voor de matrix niets vermeld. [4][9]                                                                                    | Geen beperking (open data, wel naamsvermelding OpenStreetMap).                                                                               |

### A.2 Geschatte kosten per maand (20 techniekers, 1 herplanning per dag)

| Dienst                              | S1 (1 matrix per dag)                                                             | S2 (4 matrices per dag)                          | Opmerking                                                                                                                                                                                                                                            |
| ----------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Google** Compute Route Matrix Pro | 302.400 elementen → **ongeveer $2.970** (bovengrens)                              | 1,21 miljoen → **ongeveer $12.000** (bovengrens) | Boven 100.000 elementen gelden lagere prijzen, maar die staan niet in de geraadpleegde samenvatting. Met verkeer maximaal 100 elementen per aanvraag en 3.000 per minuut: één matrix van 14.400 elementen duurt minstens ongeveer 5 minuten. [6][10] |
| **TomTom** Matrix v2                | 12.600 transacties                                                                | 50.400 transacties                               | 2.500 gratis, **prijs per 1.000 niet publiek gevonden**. Even goedkoop telbaar als HERE. [7][11]                                                                                                                                                     |
| **HERE** Matrix v8                  | 12.600 transacties → **ongeveer $56**                                             | 50.400 transacties → **ongeveer $263**           | Berekening: (12.600 − 2.500) × $5,50 per 1.000, en (50.400 − 2.500) × $5,50 per 1.000. [8]                                                                                                                                                           |
| **Mapbox** Matrix                   | 302.400 elementen → **ongeveer $405**                                             | 1,21 miljoen → **ongeveer $1.850**               | Met verkeer maximaal 10×10 per aanvraag en 30 aanvragen per minuut. `depart_at` is bèta. [4][9]                                                                                                                                                      |
| **OSRM / Valhalla** (zelf gehost)   | €0 aan API-kosten                                                                 | €0 aan API-kosten                                | Wel een eigen server buiten Vercel (kost niet onderzocht) en **geen verkeer**. Dat voldoet dus niet aan eis (3).                                                                                                                                     |
| Geocodering (alle diensten)         | Ongeveer 2.100 per maand valt bij Google, TomTom en HERE binnen het gratis volume | idem                                             | Bij Mapbox kost bewaren ongeveer $10,50 per maand. Het échte probleem is of we de coördinaten **mogen bewaren** (zie open vragen).                                                                                                                   |

**Een slimmere en goedkopere werkwijze:** we hoeven niet elke reistijd met verkeer op het exacte uur te kennen om een goede volgorde te kiezen.

1. Bereken de planning op één of enkele matrices (S1 of S2).
2. Controleer daarna alleen de **gekozen** ritten (ongeveer 100 per dag) met één route-aanvraag op het exacte vertrekuur. Bij HERE is routing voor auto's gratis tot 30.000 aanvragen per maand. [8]

Zo staan de juiste reistijden met verkeer in de kalender, en blijft de matrixkost laag.

### A.3 Alternatief voor geocodering in Vlaanderen

De Vlaamse overheid biedt een **Geolocation Service** die adressen uit het gebouwen- en adressenregister omzet naar coördinaten. [16] De kosten, de licentie, de geografische dekking (alleen Vlaanderen?) en of we resultaten mogen bewaren, staan niet op de geraadpleegde pagina. Het is een interessante optie: overheidsdata, geen commerciële subverwerker en wellicht geen bewaarbeperking. Dit moet nog nagekeken worden.

---

## B. Automatische planning (het "Vehicle Routing Problem with Time Windows")

### B.1 Wat het probleem is

De computer moet tegelijk kiezen _welke technieker_ welke taak doet en _in welke volgorde_. Daarbij moet hij rekening houden met tijdvensters ("klant is enkel thuis tussen 13u en 15u"), werkuren, start- en eindpunt, en reistijd die per uur verschilt. Voor deze schaal (maximaal 20 voertuigen en 100 stops per dag) is het probleem klein. Moderne algoritmen vinden in seconden een zeer goede, maar zelden de wiskundig perfecte, oplossing.

### B.2 Hostingimpact op Vercel

- Een serverfunctie mag standaard **300 seconden** draaien, op alle plannen. Op Pro kan dat tot 800 seconden, en in bèta tot 30 minuten. Vercel ondersteunt naast Node.js ook Python-functies. (Pagina bijgewerkt 16-12-2026.) [17]
- Gevolg: een API-oproep naar een beheerde dienst of een eigen planner in TypeScript past ruim binnen de limiet. Een C++-programma zoals VROOM of een Java-programma zoals jsprit kan **niet** op Vercel draaien. Daarvoor is een aparte server nodig.

### B.3 Vergelijkingstabel

| Optie                                                                                                                     | Kwaliteit                                                                                                   | Kost (onze schaal)                                                                                                                                                    | Verkeer per tijdstip                                                                                       | EU / GDPR                                                                                                                                                                                    | Op Vercel?                                                                                                                                                       | Onderhoud door AI-agents                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Google Route Optimization API**                                                                                         | Zeer hoog                                                                                                   | Fleet Routing (2+ voertuigen) kost **$30 per 1.000 zendingen**, met 1.000 gratis per maand. Ongeveer 2.100 taken per maand → **ongeveer $33**. [10][18]               | `considerRoadTraffic`. Hoe precies (historisch of per tijdstip) staat niet beschreven. [19]                | VS. Geen regionale endpoints ("Regional location-id values are not supported"). [19] Valt **niet** onder de SLA van Google Maps. [12] Coördinaten mogen maximaal 30 dagen in een cache. [12] | Ja. Synchrone REST heeft standaard een deadline van 60 s, verlengbaar. [20]                                                                                      | Eenvoudig (één API-oproep), maar een complexe JSON-structuur                                                                                       |
| **HERE Tour Planning**                                                                                                    | Hoog                                                                                                        | Elke verwerkte locatie (start, stop, einde) telt. Ongeveer 140 per dag × 21 = 2.940 per maand. 500 zijn gratis, daarna $33 per 1.000 → **ongeveer $80**. [8]          | Ja: "live or historical data, and by historical data only". [21]                                           | Europese leverancier, DPA (zie A.1) [13]                                                                                                                                                     | Ja. Synchroon tot 500 taken en maximaal 240 s rekentijd. [21] Krap tegen de standaardlimiet van 300 s, dus een kortere rekentijd instellen of asynchroon werken. | Eenvoudig, dezelfde leverancier als in A                                                                                                           |
| **TomTom Waypoint Optimization**                                                                                          | n.v.t.                                                                                                      | n.v.t.                                                                                                                                                                | n.v.t.                                                                                                     | n.v.t.                                                                                                                                                                                       | n.v.t.                                                                                                                                                           | **Valt af**: "This service will be decommissioned on May 31, 2027", zonder vervanger. [22]                                                         |
| **Mapbox Optimization v2**                                                                                                | Waarschijnlijk goed                                                                                         | Prijspagina: Optimization API gratis tot 100.000 aanvragen per maand. [9] Of dat ook voor v2 geldt, is onduidelijk.                                                   | Via het profiel `driving-traffic`. Een vertrektijdinstelling wordt niet beschreven. [23]                   | VS, niet onderzocht                                                                                                                                                                          | Ja                                                                                                                                                               | **Public beta** met aanmelding [23], dus een risico                                                                                                |
| **Routific**                                                                                                              | Goed                                                                                                        | Platform: gratis tot 100 orders per maand, daarna $150 per maand tot 1.000 orders, daarna per order. **De API heeft een aparte prijs die niet gepubliceerd is.** [24] | Niet onderzocht                                                                                            | Canada, niet onderzocht                                                                                                                                                                      | Ja (API)                                                                                                                                                         | Eenvoudig, maar een onbekende prijs                                                                                                                |
| **NextBillion.ai**                                                                                                        | Hoog                                                                                                        | Enkel op offerte, met een jaarlicentie. [25]                                                                                                                          | Ja: historisch verkeer in blokken van 15 minuten. [26]                                                     | EU-hosting in **Frankfurt en Dublin**, DPA en SCC's. [26]                                                                                                                                    | Ja                                                                                                                                                               | Gericht op grotere bedrijven. Te zwaar voor deze klant.                                                                                            |
| **VROOM** (open source)                                                                                                   | Hoog                                                                                                        | €0 + een eigen server                                                                                                                                                 | **Nee.** VROOM gebruikt één reistijdenmatrix. Je kunt wel een eigen matrix aanleveren (bv. van HERE). [27] | Eigen keuze (EU-server)                                                                                                                                                                      | **Nee**: C++, dus een aparte server (bv. Docker). Versie 1.15.0 kwam ongeveer begin 2026 uit. [27][28]                                                           | Extra server om te beheren en te beveiligen                                                                                                        |
| **Google OR-Tools** (open source)                                                                                         | Zeer hoog                                                                                                   | €0                                                                                                                                                                    | Zelf te modelleren                                                                                         | Eigen keuze                                                                                                                                                                                  | Officieel enkel C++, Python, Java en .NET, **geen Node.js** (v9.12). [29] In theorie mogelijk via een Python-functie op Vercel, maar niet getest.                | Een tweede programmeertaal in het project, dus moeilijker                                                                                          |
| **jsprit** (open source)                                                                                                  | Goed                                                                                                        | €0                                                                                                                                                                    | Zelf te modelleren                                                                                         | Eigen keuze                                                                                                                                                                                  | **Nee** (Java). Versie 2.0.0, ongeveer 8 maanden oud, Apache-2.0. [30]                                                                                           | Aparte Java-server                                                                                                                                 |
| **Eigen planner in TypeScript** (eerst een "slimme invoeging", daarna verbeteren met verwisselen en omdraaien, bv. 2-opt) | Redelijk tot goed. Typisch iets slechter dan VROOM of OR-Tools, en zonder garantie. Meetbaar met testcases. | €0 + de matrixkost uit A (ongeveer $56–263 per maand)                                                                                                                 | **Ja, volledig zelf te bepalen**: per tijdstip de juiste matrix gebruiken                                  | Geen extra subverwerker                                                                                                                                                                      | Ja. Bij 100 stops rekent dit naar verwachting in seconden (eigen inschatting).                                                                                   | Goed te testen met Vitest en in dezelfde taal als de rest, maar het is code die we zelf moeten onderhouden en waarin subtiele fouten kunnen zitten |

### B.4 De rol van een AI-taalmodel (eerlijk bekeken)

- **Optimaliseren: nee.** Een taalmodel rekent niet systematisch alle combinaties door en controleert niet betrouwbaar of elk tijdvenster gerespecteerd wordt. Het levert plausibele maar niet aantoonbaar goede planningen op, telkens anders. Daarvoor bestaan gespecialiseerde algoritmes die sneller, goedkoper en controleerbaar zijn.
- **Wel nuttig:**
  - een voorgestelde planning **uitleggen** ("Waarom gaat Jan eerst naar Geel?");
  - een vraag van de planner **omzetten in regels** voor de planner ("Piet mag morgen pas om 10u starten");
  - **wat-als-vragen** voorbereiden die de echte planner dan doorrekent;
  - een **samenvatting** voor de technieker opstellen.
- **Let op:** als we klantadressen naar een AI-dienst sturen, is dat weer een subverwerker. Bij voorkeur sturen we alleen geanonimiseerde gegevens, zoals "taak 12" in plaats van naam en adres.
- **AI-agents als ontwikkelaars:** een eigen planner in TypeScript kunnen ze goed onderhouden, _als_ er een stevige set testcases met gekende goede oplossingen bestaat. Zonder die tests zien we niet of een wijziging de planning slechter maakt.

---

## C. Kalendercomponent (React 19 / Next.js 16)

### C.1 Wat we nodig hebben

- Een dagweergave met één kolom (of rij) per technieker, en een weekweergave per technieker.
- Taakblokken die zowel de reistijd als de werkduur tonen.
- Slepen naar een ander uur én naar een andere technieker.
- Bediening met het toetsenbord en op een smartphone.
- Werken binnen de strikte CSP: geen externe scripts en geen `eval`.

**Toegankelijkheid:** WCAG 2.2 vraagt voor slepen een alternatief met één klik of tik (criterium 2.5.7; voor dit onderzoek niet apart opgezocht). Daarom komt er in elk scenario een knop of dialoog **"Verplaats naar…"** (technieker + uur kiezen). Die werkt ook goed op een smartphone.

### C.2 Vergelijkingstabel

| Optie                             | Licentie en prijs                                                                                                                                                                                                                                                                   | Activiteit 2026                                                                                                    | React 19                                                                                                                  | Strikte CSP                                                                                                                                                                             | Bundelgrootte / dependencies                                                                                                   | Toegankelijkheid                                                                                                       |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **FullCalendar v7**               | De basis is MIT (gratis). **Resourceweergaven ("Timeline", "Vertical Resource View") en slepen tussen resources zijn Premium**: vanaf **$480** voor 1–10 ontwikkelaars. Jaarlijkse verlenging met korting. [31][32] Open source onder AGPLv3, anders een commerciële licentie. [33] | Zeer actief: v7.2.0 op 16-12-2026 [33]                                                                             | De React-versie is sinds v7 rechtstreeks in React gebouwd, minimaal React 17. React 19 wordt niet expliciet vermeld. [33] | v6 injecteerde eigen `<style>`-tags en had een nonce nodig. [34] v7 "bundelt geen eigen CSS meer": je importeert zelf een stylesheet. [33] Dat is waarschijnlijk beter, maar te testen. | Vereist `temporal-polyfill`. Er bestaat een **shadcn-thema voor React**. [33] Exacte grootte niet gevonden.                    | Alle weergaven slagen voor Axe-tests, met betere ARIA. [33] Slepen met het toetsenbord staat niet beschreven.          |
| **react-big-calendar**            | MIT, gratis                                                                                                                                                                                                                                                                         | Versie 1.20.0 (ongeveer juni 2026), ongeveer 1,6 miljoen downloads per week [35]                                   | Ja, sinds 1.18.0 (24-02-2025) [36]                                                                                        | Zet posities via `style`-attributen. Werkt, op voorwaarde dat de CSP `style-src` toelaat (zie open vragen).                                                                             | **16 directe dependencies**, onder meer moment, moment-timezone, luxon, globalize, lodash én lodash-es. **50,9 KB gzip.** [37] | Niet gedocumenteerd. Slepen met het toetsenbord heb ik niet gevonden.                                                  |
| **Schedule-X v4**                 | De basis is gratis, maar sinds v4 zijn **slepen, vergroten en de resourceweergaven Premium**: €479 per jaar (2–3 ontwikkelaars) of €999 eenmalig. Eén licentie per project. [38][39]                                                                                                | Actief (v4)                                                                                                        | React-voorbeeld beschikbaar [40]                                                                                          | Niet onderzocht                                                                                                                                                                         | Niet onderzocht                                                                                                                | Niet onderzocht                                                                                                        |
| **Bryntum Scheduler**             | Community (MIT) is basis. Core $850 en Enterprise $1.300 **per ontwikkelaar per jaar** voor intern gebruik. **SaaS of doorverkoop: prijs op offerte.** [41]                                                                                                                         | Actief                                                                                                             | Ja (React-wrapper)                                                                                                        | Niet onderzocht                                                                                                                                                                         | Groot en zwaar pakket                                                                                                          | Niet onderzocht                                                                                                        |
| **DayPilot Lite (React)**         | **Apache-2.0, gratis**, met verplichte vermelding "This software includes DayPilot". Pro (SaaS) vanaf $1.199. [42][43]                                                                                                                                                              | Actief                                                                                                             | Ja (`@daypilot/daypilot-lite-react`) [42]                                                                                 | Niet onderzocht                                                                                                                                                                         | Eén pakket                                                                                                                     | Niet onderzocht                                                                                                        |
| **MUI X Scheduler**               | Community MIT; Timeline is Premium                                                                                                                                                                                                                                                  | **Bèta** (v9.0.0-beta.18) [44]                                                                                     | Ja                                                                                                                        | Niet onderzocht. Wellicht trekt het het MUI-ontwerpsysteem mee, en dat botst met shadcn (eigen inschatting).                                                                            | Niet onderzocht                                                                                                                | Events met `role="button"` en een duidelijke beschrijving. Verplaatsen met het toetsenbord staat niet beschreven. [45] |
| **Zelf bouwen met dnd-kit**       | MIT, gratis [46]                                                                                                                                                                                                                                                                    | `@dnd-kit/react` 0.5.4 op 12-12-2026, nog vóór versie 1.0. [47] (De oudere, stabiele `@dnd-kit/core` bestaat ook.) | Ja (gemaakt voor React)                                                                                                   | Geen `eval` of externe scripts gevonden. Werkt met Tailwind-klassen.                                                                                                                    | Eén pakketfamilie                                                                                                              | **Toetsenbordbediening, ARIA en schermlezer-meldingen ingebouwd** [46]                                                 |
| **Zelf bouwen met native slepen** | Geen dependency                                                                                                                                                                                                                                                                     | n.v.t.                                                                                                             | Ja                                                                                                                        | Geen problemen                                                                                                                                                                          | Geen                                                                                                                           | Slecht: geen toetsenbord, en beperkte touch-ondersteuning op mobiel (algemene kennis, niet apart opgezocht)            |

---

## Aanbevelingen

### A. Reistijden en verkeer → **HERE Matrix Routing v8 + HERE Routing v8**

- **Waarom:**
  - Voorspeld verkeer op een gekozen vertrektijd. [3]
  - Een Europese leverancier met een DPA. [13]
  - Grote matrices worden goedkoop geteld (120×120 = 600 transacties). Geschat **$56–263 per maand** per klant. [8]
  - Losse ritten na het slepen vallen in het gratis volume.
- **Werkwijze:** plannen met 1 tot 4 matrices per dag, daarna alleen de gekozen ritten nog eens op het exacte uur laten berekenen.
- **Alternatief:** TomTom (Nederlands, zelfde telmethode, DPA als verwerker [7][15]). Die prijs moet eerst opgevraagd worden.
- **Waarom niet Google:** technisch sterk, maar voor een matrix met verkeer **10 tot 50 keer duurder**, traag door de limiet van 100 elementen per aanvraag, een Amerikaanse leverancier, en een strikte bewaartermijn van 30 dagen voor coördinaten. [6][10][12]
- **Risico's:**
  - De HERE-prijspagina is ongedateerd.
  - HERE is voor sommige gegevens zelfstandig verantwoordelijke en geen verwerker. [13]
  - Bewaren van coördinaten: "Permanent Geocoding" zit niet in het gratis plan. [8]
  - De licentievoorwaarden over het bewaren van reistijden zijn nog niet nagelezen.

### B. Automatische planning → **HERE Tour Planning, met een eigen TypeScript-planner als terugvaloptie**

- **Waarom:**
  - Ongeveer **$80 per maand** per klant, en dat is goedkoper dan een eigen planner met vier matrices per dag (ongeveer $263).
  - Houdt rekening met verkeer, tijdvensters en werktijden.
  - Dezelfde leverancier en dezelfde DPA als bij A.
  - Weinig eigen code, dus minder kans op fouten. [8][21]
- **Uitvoering:** als achtergrondtaak (de planning van morgen klaarzetten), met een begrensde rekentijd van bijvoorbeeld 60 s, zodat ze binnen de Vercel-limiet van 300 s blijft. [17][21] De planner van de KMO keurt de voorgestelde planning eerst goed voor ze definitief wordt.
- **Terugvaloptie:** een eigen planner in TypeScript (geen dependencies, volledig testbaar), als HERE Tour Planning niet past of te duur wordt.
- **Google Route Optimization** (ongeveer $33 per maand) is kwalitatief een goede maatstaf, maar valt af door de Amerikaanse verwerking, het ontbreken van een SLA en de rol van Google onder de GDPR. [12][14][19]
- **AI-taalmodel:** alleen om plannen uit te leggen en wensen te vertalen, niet om te optimaliseren.
- **Risico's:**
  - Afhankelijkheid van één leverancier, met kosten per klant.
  - De kwaliteit is niet vooraf gemeten: dat doen we met een proef op echte (geanonimiseerde) data.
  - Bij een synchrone aanvraag komt de maximale rekentijd van 240 s dicht bij de functielimiet.

### C. Kalender → **Proefopstelling met FullCalendar Premium v7; anders zelf bouwen met dnd-kit**

- **Waarom FullCalendar:**
  - Volwassen en zeer actief (release van 16-12-2026).
  - Weergave per technieker en slepen tussen techniekers zijn meteen beschikbaar.
  - Getest op toegankelijkheid en er bestaat een shadcn-thema.
  - Bespaart veel bouw- en onderhoudswerk. [31][32][33]
  - Kost vanaf $480 per jaar voor maximaal 10 ontwikkelaars, dus vermoedelijk bruikbaar voor meerdere klantprojecten (te bevestigen).
- **Eerst te testen (1–2 dagen):** werkt het met Next.js 16, React 19 en onze CSP zonder `unsafe-eval` en zonder nonce?
- **Terugvaloptie: zelf bouwen met dnd-kit:** één MIT-dependency met ingebouwde toetsenbordbediening. [46][47] Je hebt alle controle en gebruikt Tailwind en shadcn. Nadeel: meer code, en `@dnd-kit/react` zit nog vóór versie 1.0.
- **Niet aanbevolen:**
  - react-big-calendar: veel en verouderde dependencies, waaronder moment en twee versies van lodash. [37]
  - Schedule-X: de interacties die we nodig hebben zijn Premium. [39]
  - Bryntum: dure licentie op offerte voor SaaS. [41]
  - MUI X Scheduler: bèta en een ander ontwerpsysteem. [44]
  - DayPilot Lite is een redelijk gratis alternatief, maar past minder goed bij shadcn en vraagt een vermelding. [42]
- **Altijd:** een knop "Verplaats naar…" als alternatief voor slepen, voor toetsenbord en mobiel.
- **Risico's:**
  - De licentie geldt per ontwikkelaar en mogelijk per project: na te vragen.
  - De CSP-compatibiliteit van v7 is nog niet bewezen.
  - Er komt een extra dependency `temporal-polyfill` mee.

---

## Open vragen (voor Jurgen en/of de klant)

**Beslissingen en goedkeuringen (volgens CLAUDE.md)**

1. Goedkeuring voor nieuwe dependencies: FullCalendar (Premium) + `temporal-polyfill`, **of** dnd-kit.
2. Goedkeuring om een externe dienst (HERE) als **nieuwe subverwerker** toe te voegen. Moet de verwerkersovereenkomst met de klant en het verwerkingsregister worden aangepast?
3. Is een nieuwe ADR nodig voor "routeplanning via een externe dienst"? Dat is een structurele keuze.
4. Wie betaalt de API-kosten: de klant rechtstreeks via een eigen HERE-account (zoals bij het eigen Supabase-project per klant), of Jurgen?

**Licenties en voorwaarden (na te vragen bij leveranciers)** 5. HERE: mogen we berekende reistijden en coördinaten **bewaren** in de database, en hoe lang? Hebben we een betaald plan nodig voor "Permanent Geocoding"? 6. HERE: in welke landen gebeurt de verwerking precies, en voor welke gegevens is HERE verwerker en voor welke zelfstandig verantwoordelijke? 7. TomTom: wat is de prijs per 1.000 matrixtransacties, en wat zeggen de voorwaarden over bewaren? (De publieke pagina's gaven dat niet.) 8. FullCalendar: geldt één Premium-licentie voor meerdere klantprojecten? En moet de klant zelf een licentie hebben? 9. Vlaamse Geolocation Service: kostprijs, licentie, dekking (ook Brussel en Wallonië?) en bewaarrecht.

**Functionele vragen (voor de klant)** 10. Wat is het werkgebied: alleen Vlaanderen, heel België, ook Nederland? 11. Starten de techniekers thuis of aan het magazijn? Eindigen ze daar ook? 12. Hoe strikt zijn tijdvensters: hard ("nooit buiten 13–15u") of zacht ("liever")? 13. Zijn er vaardigheden of certificaten waardoor niet elke technieker elke taak mag doen (bv. F-gassen, grote installaties)? Dat beïnvloedt de keuze van de planner. 14. Pauzes: vast middaguur of flexibel? 15. Mag de automatische planning bestaande afspraken die al aan de klant bevestigd zijn nog verschuiven? 16. Hoe vaak wordt er herpland: één keer 's avonds voor de volgende dag, of ook tijdens de dag bij spoedgevallen? 17. Gebruiken de techniekers de kalender op hun smartphone, of alleen de planner op kantoor?

**Technische vragen** 18. Wat staat er precies in de `style-src` van de huidige CSP? Laat die `'unsafe-inline'` toe? Kalendercomponenten plaatsen blokken bijna altijd met inline `style`-attributen. 19. Welk Vercel-plan heeft de klant (Hobby of Pro)? Dat bepaalt de maximale rekentijd. Vercel Hobby is volgens de voorwaarden van Vercel bovendien niet bedoeld voor commercieel gebruik (niet apart nagekeken in dit onderzoek).

---

## Bronnen

Allemaal geraadpleegd op 21-12-2026. Tussen haakjes staat de datum die de pagina zelf vermeldt, als die er is.

1. Google Routes – Traffic model (bijgewerkt 30-07-2025): https://developers.google.cn/maps/documentation/routes/traffic-model?authuser=4
2. TomTom Matrix Routing v2 – Synchronous Matrix: https://docs.tomtom.com/matrix-routing-v2-api/documentation/synchronous-matrix
3. HERE Matrix Routing v8 – Traffic: https://docs.here.com/routing/docs/matrix-v8-traffic
4. Mapbox Matrix API: https://docs.mapbox.com/api/navigation/matrix/
5. Valhalla – historische verkeersdata (doorverwijspagina; de inhoud zelf is niet geladen): https://valhalla.github.io/valhalla/mjolnir/historical_traffic
6. Google Routes API – Usage and Billing (bijgewerkt 16-12-2026): https://developers.google.cn/maps/documentation/routes/usage-and-billing?hl=en
7. TomTom Matrix v2 – Discounted Transaction Billing: https://docs.tomtom.com/matrix-routing-v2-api/documentation/discounted-transaction-billing
8. HERE Base Plan Pricing (ongedateerd): https://developers.here.com/plans
9. Mapbox Pricing: https://www.mapbox.com/pricing/
10. Google Maps Platform pricing list (bijgewerkt 15-12-2026): https://developers.google.cn/maps/billing-and-pricing/pricing
11. TomTom Pricing (geen prijzen per 1.000 vermeld): https://docs.tomtom.com/pricing ; aanvullend, met afwijkende cijfers (2.500 aanvragen per dag gratis, prijzen van 02-09-2026, gemarkeerd als verouderd): https://frontdeskreview.com/software/maps-api/tomtom/
12. Google Maps Platform EEA Service Specific Terms (laatst gewijzigd 16-12-2026): https://cloud.google.com/terms/maps-platform/eea/maps-service-terms?hl=ru
13. HERE Data Protection Addendum (geldig sinds 17-10-2024): https://legal.here.com/en-gb/data-protection-addendum
14. Google Maps Controller-Controller Data Protection Terms (gearchiveerde versie van 2018): https://cloud.google.com/maps-platform/terms/maps-controller-terms/index-20180501
15. TomTom Data Processing Schedule: https://www.tomtom.com/legal/third-party-product-terms/data-processing-schedule
16. Digitaal Vlaanderen – Geolocation Service: https://www.vlaanderen.be/digitaal-vlaanderen/onze-oplossingen/geografische-webdiensten/ons-api-aanbod/geolocation-service
17. Vercel – Configuring Maximum Duration (bijgewerkt 16-12-2026): https://vercel.com/docs/functions/configuring-functions/duration
18. Google Route Optimization – Usage and Billing (bijgewerkt 16-12-2026): https://developers.google.com/maps/documentation/route-optimization/usage-and-billing
19. Google Route Optimization – optimizeTours REST: https://developers.google.cn/maps/documentation/route-optimization/reference/rest/v1/projects/optimizeTours?hl=en
20. Google Route Optimization – Timeouts: https://developers.google.com/maps/documentation/route-optimization/timeouts
21. HERE Tour Planning – FAQ: https://docs.here.com/tour-planning/docs/faq (documentatie over tijdvensters en meerdere shifts bestaat volgens de zoekresultaten: https://docs.here.com/tour-planning/docs/time-windows, https://docs.here.com/tour-planning/docs/multiple-shifts, maar die pagina's zijn niet opgehaald)
22. TomTom Waypoint Optimization – Release notes (aankondiging van 08-06-2026): https://docs.tomtom.com/waypoint-optimization/documentation/release-notes
23. Mapbox Optimization API v2: https://docs.mapbox.com/api/navigation/optimization
24. Routific Pricing: https://routific.com/pricing/
25. NextBillion.ai Pricing: https://nextbillion.ai/pricing
26. NextBillion.ai – Europe: https://nextbillion.ai/?p=24701
27. VROOM op GitHub: https://github.com/vroom-project/vroom
28. VROOM v1.15.0 release ("9 maanden geleden"): https://newreleases.io/project/github/VROOM-Project/vroom/release/v1.15.0
29. Google OR-Tools – Install: https://developers.google.com/optimization/install/
30. jsprit op Maven Central: https://central.sonatype.com/artifact/com.graphhopper/jsprit
31. FullCalendar Pricing: https://fullcalendar.io/premium
32. FullCalendar – eventResourceEditable (Premium): https://fullcalendar.io/docs/eventResourceEditable
33. FullCalendar V7 Changelog (v7.2.0 van 16-12-2026): https://fullcalendar.io/docs/upgrading-from-v6
34. FullCalendar v6 – Content Security Policy: https://legacy.fullcalendar.io/v6/content-security-policy
35. Socket – react-big-calendar: https://socket.dev/npm/package/react-big-calendar
36. Socket – react-big-calendar 1.18.0 diff: https://socket.dev/npm/package/react-big-calendar/diff/1.18.0
37. DepScope – react-big-calendar: https://depscope.dev/pkg/npm/react-big-calendar
38. Schedule-X Premium: https://schedule-x.dev/premium
39. Schedule-X v4 blog: https://schedule-x.dev/blog/schedule-x-v4
40. Schedule-X Resource Scheduler: https://schedule-x.dev/docs/calendar/resource-scheduler
41. Bryntum Scheduler – Buy: https://bryntum.com/?p=1017
42. DayPilot Lite: https://javascript.daypilot.org/lite
43. DayPilot Pro – Buy: https://javascript.daypilot.org/buy
44. MUI X Scheduler: https://mui.com/x/react-scheduler/
45. MUI X Scheduler – Accessibility: https://mui.com/x/react-scheduler/accessibility/
46. dnd-kit README: https://raw.githubusercontent.com/clauderic/dnd-kit/main/README.md
47. Snyk – @dnd-kit/react (0.5.4 van 12-12-2026): https://security.snyk.io/package/npm/%40dnd-kit%2Freact

**Wat niet kon worden geverifieerd:**

- de quota van OpenRouteService (pagina niet laadbaar);
- de tekst van de TomTom-voorwaarden;
- de prijs per 1.000 matrixtransacties bij TomTom;
- de huidige versie van de Google-voorwaarden over verwerkersrollen;
- de exacte bundelgroottes van FullCalendar v7 en dnd-kit;
- de prijs van de Routific-API.

Deze punten staan in de open vragen of zijn in de tekst als "niet onderzocht" of "niet geverifieerd" gemarkeerd.
