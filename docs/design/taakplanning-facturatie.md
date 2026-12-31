# Ontwerp epic: Dagelijkse factuurvoorstellen met prijsberekening (wijziging 3)

|                    |                                                                                                                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp**      | taakplanning, wijziging 3: facturatie                                                                                                                                                                                                                   |
| **Status**         | Ter goedkeuring door Jurgen (eventueel samen met de klant). Gebaseerd op de goedgekeurde analyse facturatie 3.7 (PR #242 gemerged). Eén structurele keuze ligt voor in [ADR-0014](../adr/0014-dagelijkse-factuurvoorstellen.md)                         |
| **Analyse**        | [`docs/analysis/taakplanning-facturatie.md`](../analysis/taakplanning-facturatie.md) (facturatie 3.7, bijgewerkt tot 3.15) en de gewijzigde criteria van US-05, US-12, US-13 en US-14 in [`docs/analysis/taakplanning.md`](../analysis/taakplanning.md) |
| **Basisontwerp**   | [`docs/design/taakplanning.md`](taakplanning.md): schermen G1 tot B7, datamodel, bouwtaken BT-01 tot BT-22                                                                                                                                              |
| **Issues**         | Epic en bouwen: #251. Klantvragen: #241. Huisstijl: #227 (nog niet goedgekeurd: het standaard shadcn-thema geldt)                                                                                                                                       |
| **Stack**          | `docs/tech-stack.md`; ADR-0002 (Drizzle, RLS), ADR-0003 (versie via `updated_at`), ADR-0004 (Vercel `fra1`), ADR-0007 (auditlogboek), ADR-0009 (CSP), ADR-0010 (niet gevonden); voorstel ADR-0014 (dagelijkse run)                                      |
| **Mockups**        | [`docs/design/screens/taakplanning-facturatie/index.html`](screens/taakplanning-facturatie/index.html)                                                                                                                                                  |
| **Klantprototype** | [Claude Design-canvas](https://claude.ai/artifact/6dPi9nrhFjfiZvcem1Ypvk) (privé: enkel Jurgen ziet het; hij beslist of hij het met de klant deelt). De HTML-schetsen hierboven blijven de werkspecificatie.                                            |
| **Datum**          | 31/12/2026 (facturatie 3.15, bouw BT-F06, #372)                                                                                                                                                                                                         |

## Leeswijzer

**In gewone taal.** De technieker kiest bij het afmelden op zijn gsm welke materialen hij gebruikte, zonder ooit een prijs
te zien. Elke avond zet de toepassing voor elke afgewerkte taak een **factuurvoorstel** klaar, met de prijs die de server
berekent (uren maal uurtarief, plus materialen, plus 21 % btw). Kantoor opent het nieuwe menu **Facturatie**, kijkt de
voorstellen na in **Te factureren**, past ze zo nodig aan en keurt ze goed. Met één knop maakt kantoor een
**exportbestand** (CSV) dat het in het boekhoudpakket inleest. Is de factuur in het pakket gemaakt, dan bevestigt kantoor
dat met de hand ("Gefactureerd in het pakket"), eventueel met het factuurnummer. Lukt het inlezen niet, dan gaat het
voorstel terug naar concept en krijgt het een nieuwe versie. De toepassing maakt, nummert en verstuurt zelf geen facturen.

**Wat Jurgen moet beslissen** (details in hoofdstuk 13 en ADR-0014):

1. **ADR-0014**: hoe de dagelijkse run gestart wordt (advies: Vercel Cron via `vercel.json`) en hoe Jurgen een melding krijgt
   als die mislukt. De analyse (A89) gaat uit van "de bestaande mailprovider", maar die bestaat nog niet (K6, issue #49).
2. De open punten O-1 tot O-11 in hoofdstuk 13. Geen enkel punt blokkeert het ontwerp; O-1 (melding per e-mail) blokkeert
   wel één bouwtaak (BT-F16).

**Schermen van deze epic**

| Code | Scherm                                  | Voor wie                 | Mockup                                               |
| ---- | --------------------------------------- | ------------------------ | ---------------------------------------------------- |
| F1   | Prijzen: uurtarief en materiaallijst    | Backoffice               | `f-prijzen.html`                                     |
| F2   | Te factureren                           | Backoffice               | `f-te-factureren.html`                               |
| F3   | Voorstellen (alle, met filters)         | Backoffice               | `f-voorstellen.html`                                 |
| F4   | Voorstel                                | Backoffice               | `f-voorstel.html?nr=…` (één bestand, alle statussen) |
| F5   | Exportbestanden                         | Backoffice               | `f-exportbestanden.html`                             |
| T3   | Afmelden, nu met materialen (gewijzigd) | Technieker (gsm)         | `t-afmelden-materialen.html`                         |
| T2   | Taak afgewerkt, met materialen (gew.)   | Technieker (gsm)         | `t-taak-afgewerkt-materialen.html`                   |
| B1   | Takenoverzicht (gewijzigd)              | Backoffice               | `b-taken-facturatie.html`                            |
| B3   | Taak afgewerkt (gewijzigd)              | Backoffice               | `b-taak-materialen.html`                             |
| B6   | Klant (gewijzigd)                       | Backoffice               | `b-klant-facturatie.html`                            |
| G4   | Niet gevonden                           | Technieker (en iedereen) | `niet-gevonden.html`                                 |

De **startdatum** van de facturatie heeft geen scherm: Elmija stelt ze per installatie in (A87, hoofdstuk 6).

### Stories van deze epic

| Story | Titel                                                        | Prioriteit | Schermen              | Bouwtaken                        |
| ----- | ------------------------------------------------------------ | ---------- | --------------------- | -------------------------------- |
| US-60 | Materialen registreren bij het afmelden                      | Must       | T3, T2                | BT-F05                           |
| US-61 | Materialen nakijken en corrigeren                            | Must       | B3, F4                | BT-F07, BT-F09, BT-F10, BT-F11   |
| US-62 | Uurtarieven en materiaallijst beheren                        | Must       | F1                    | BT-F02, BT-F03, BT-F09           |
| US-63 | Prijs van een afgewerkte taak berekenen                      | Must       | F4 (server)           | BT-F01, BT-F07, BT-F09           |
| US-64 | Klantspecifieke tarieven en kortingen                        | Could      | Niet in deze versie   | —                                |
| US-65 | Facturatiegegevens van de klant                              | Must       | B6, F4                | BT-F04, BT-F07, BT-F10, BT-F12   |
| US-66 | Dagelijks automatisch factuurvoorstellen opmaken             | Must       | F2, B1 (server)       | BT-F07, BT-F08, BT-F16           |
| US-67 | Factuurvoorstel nakijken, aanpassen en goedkeuren            | Must       | F2, F4                | BT-F02, BT-F08, BT-F09, BT-F10   |
| US-71 | Factuurvoorstellen aanleveren als exportbestand              | Must       | F5                    | BT-F12                           |
| US-72 | Factuurvoorstellen raadplegen                                | Must       | F3, F4, B6            | BT-F08, BT-F14, BT-F15           |
| US-74 | Spoor van facturatiehandelingen en prijswijzigingen          | Must       | F4, F1 (geschiedenis) | BT-F03, BT-F06, BT-F07 en verder |
| US-75 | Betalingen opvolgen                                          | Could      | Niet in deze versie   | —                                |
| US-76 | Aangeleverde voorstellen handmatig bevestigen of terugzetten | Must       | F2, F4                | BT-F08, BT-F10, BT-F13           |

Vervallen (niet ontworpen): US-68, US-69, US-70, US-73. Gewijzigde bestaande stories: US-05 AC-7, US-12 AC-4 tot AC-6,
US-13 (enkel prioriteit), US-14 AC-4 tot AC-8 (hoofdstuk 3, "Wijzigingen aan bestaande schermen").

---

## Wijzigingslog

| Versie                           | Datum      | Issue         | Wat                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------- | ---------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| facturatie 3.8 (beslissing #266) | 25/12/2026 | #270, #348    | Ontwerp verwerkt op 27/12/2026 (#348). O-9 is **beslist door Jurgen in #266** (samen met offline K-O3, alle drie optie a; analyse offline 3.12): materialen mogen offline ingegeven worden in dezelfde afmelding; een offline afmelding met een intussen uitgeschakeld materiaal wordt als geheel een geweigerde afmelding en kantoor beslist; voor de prijs en de startdatum telt de dag op de gsm als de klokcontrole slaagt, anders de dag van ontvangst. Bijgewerkt: "Samenhang met andere epics", "Dag van het werk" (keuzes in het model), T3 (verwijzing naar het offline-ontwerp), "Prijzen nooit bij de technieker" (ook de materiaallijst op de gsm), O-9 in hoofdstuk 13. Geen nieuwe of gewijzigde facturatiecriteria, bouwtaken of mockups; de offline schermen en bouwtaken staan in [`taakplanning-offline.md`](taakplanning-offline.md) (offline 3.12, BT-O18, voorstellen K-O9 en K-O10).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| facturatie 3.10 (bouw BT-F02)    | 27/12/2026 | #368          | Datamodel: `price_items.created_by` is leeg op de rij Arbeid (de migratie maakt ze vóór er een gebruiker is); elk materiaal heeft een auteur (databasecontrole). De vier facturatieschermen tonen tot hun bouwtaak enkel de titel en "Dit scherm is nog in opbouw.".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| facturatie 3.11 (bouw BT-F03)    | 28/12/2026 | #369, #386    | F1 gebouwd. P-F2: knop **Inschakelen** (met bevestiging) op de tab Uitgeschakeld, actie `reactivateMaterial`, auditgebeurtenis `price_item_reactivated`. Prijsinvoer (#386): duizendtallen met spaties mogen (`10 000,00`); met punten niet ("Schrijf duizendtallen zonder punt, bv. 1250,00."); andere onleesbare tekst geeft "Vul een bedrag in, bv. 12,50." (zoals de mockup). De zin over herberekende conceptvoorstellen komt met BT-F09. Een uitgeschakeld materiaal krijgt geen nieuwe prijs en kan niet bewerkt worden. "Geldig vanaf" ligt tussen 2000 en 2100, en niet vóór de startdatum van de facturatie, of niet in het verleden zolang die niet ingesteld is (beslist door Jurgen, 28/12/2026).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| facturatie 3.12 (bouw BT-F04)    | 28/12/2026 | #370          | B6, blok Facturatie gebouwd (migratie `0015_customer_billing`), op het scherm Nieuwe klant en Klant bewerken. Is het vakje voor het facturatieadres aangevinkt, dan zijn straat, postcode en gemeente alle drie verplicht. Verborgen velden worden niet verstuurd en niet bewaard. De zinnen over voorstellen na "Klant bewaard." (mockup) komen met de voorstellen (BT-F07, BT-F09); de lijst voorstellen van de klant met BT-F14. Traceerbaarheid: US-65 AC-2 en AC-6 worden pas afgewerkt in latere bouwtaken (BT-F07, BT-F10, BT-F12). Geen hulptekst bij het aparte facturatieadres, ook niet in de mockup (beslist door Jurgen, 30/12/2026, #401).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| facturatie 3.13                  | 30/12/2026 | #404          | Ontwerp gelijkgezet met de analyse 3.13 (klantantwoorden #241, beslissing #401). **Nieuw US-65 AC-7 (Gepland #251)**: vakje aangevinkt = straat, postcode en gemeente alle drie verplicht, geen hulptekst; al gebouwd in BT-F04 (PR #402), maar nog geen test met het id: de markering Gepland vervalt zodra een test het id draagt (opvolgpunt). Toegevoegd in schermoverzicht, B6, BT-F04 en traceerbaarheid. **Gewijzigde formulering** (id behouden) van US-65 AC-2 (altijd de klant van de taak, geen andere ontvanger), AC-5 (verplichte gegevens uitdrukkelijk) en AC-6 (klantnummer niet verplicht) in B6 en de traceerbaarheid. O-4 bevestigd door de klant (28/12/2026, #241); O-2 beantwoord (V91: altijd 21 %, afronding blijft). Bewaring 7 jaar bevestigd (V77, A86); A75 en het CSV-formaat (V90) bevestigd; wie het bestand inleest is een aanname. Na review PR #408: O-3, O-5, O-6, O-10 en O-11 bevestigd door de klant (28/12/2026, #241) en uit de klantvragen gehaald; ook bevestigd: één voorstel per taak, geen notities op de factuur, "Niet factureren" met reden, zaakvoerder en kantoor keuren allebei goed (afwezig: voorstellen wachten), de grenzen van A85, uren niet afronden. K-O9 beslist door Jurgen (30/12/2026, #363): "Overnemen als ander materiaal" (standaard, zonder prijs) of "Niet overnemen"; bijgewerkt in hoofdstuk 6 en O-9. Geen scherm, mockup of bouwtaak gewijzigd. |
| facturatie 3.14 (bouw BT-F05)    | 30/12/2026 | #371          | T3 en T2 gebouwd (migratie `0016_task_materials`, alle kolommen van het model; de correctievelden worden pas met BT-F06 gebruikt). T1 verandert niet: de materialen staan op T2, ook via de tab Afgewerkt. De server geeft bij een herhaald "Taak afmelden" enkel stil een bevestiging als ook de materialen gelijk zijn, anders "intussen gewijzigd". Offline is niets voorbereid. Traceerbaarheid: US-60 AC-2 wordt verder uitgewerkt in BT-F07 en BT-F09 en afgewerkt in BT-F12, waar de markering Gepland vervalt (#414); US-62 AC-2 is met BT-F05 bewezen. Zoekdialoog T3 (beslissing Jurgen op #409, keuze b): hoogstens 20 resultaten, met "Er zijn meer resultaten. Typ meer letters." als er meer zijn; ook in de mockup.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| facturatie 3.15 (bouw BT-F06)    | 31/12/2026 | #372          | Datamodel, `transitions.ts` en de leesfuncties gebouwd (migratie `0017_invoice_proposals`, geen scherm). Invulling van het model: `counts` wordt door de database bepaald, ook bij het toevoegen van een koppeling; de grens van 100 lijnen is een controle op `position` met uniek `(version_id, position)`; versies, lijnen en events weigeren ook `TRUNCATE`; terug naar concept mag de kopie van de klantgegevens wissen. De correctievelden van `task_materials` (3.14) worden pas met BT-F11 gebruikt, niet met BT-F06. US-74 AC-4 bewezen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| facturatie 3.7                   | 22/12/2026 | #260 (review) | Na review: open punten worden meteen issues; bedragen uit de browser worden genegeerd (`formData.get` per veld); duidelijk fictieve klanten, adressen, telefoon en ondernemingsnummers; gezondheidsadres met eigen geheim; offline-regels O-9 (K-O3, #258); startdatum niet vervroegen; `bigint` en max. 100 lijnen; O-10, O-11; GET-uitzondering voor Vercel Cron.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| facturatie 3.7                   | 22/12/2026 | #251, #241    | Eerste ontwerp van de epic, op basis van de analyse facturatie 3.7 (21/12/2026). Nieuwe schermen F1 tot F5 en G4; gewijzigd T2, T3, B1, B3, B4 (tekst), B6 en de menubalk. Datamodel, CSV-formaat, rekenregels, dagelijkse run, bouwtaken BT-F01 tot BT-F17, traceerbaarheid. Voorstel ADR-0014.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

---

## 1. Schermoverzicht

Codes: **F** = facturatie (nieuw, backoffice), **T** en **B** = bestaande schermen van het basisontwerp, **G4** = de
algemene pagina "niet gevonden" (bestaat al in de code, `src/app/not-found.tsx`; nu ook in het ontwerp).

| Code | Scherm                     | Doel                                                                                                                                 | Stories en criteria                                                                   |
| ---- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| F1   | Prijzen                    | Uurtarief en materiaallijst beheren, met "geldig vanaf", artikelcode van het pakket en prijsgeschiedenis                             | US-62 (alle), US-74 AC-2                                                              |
| F2   | Te factureren              | Werkbak: wat na te kijken is (met problemen), wat klaar is om aan te leveren, wat op bevestiging wacht; status van de dagelijkse run | US-66 AC-4, AC-6; US-67 AC-1, AC-6; US-76 AC-2, AC-6                                  |
| F3   | Voorstellen                | Alle voorstellen terugvinden, filteren op periode, klant en status                                                                   | US-72 AC-1                                                                            |
| F4   | Voorstel                   | Lijnen, totalen, problemen, versies en geschiedenis; alle handelingen op één voorstel                                                | US-61 AC-3, AC-5; US-63; US-65 AC-5; US-67; US-72 AC-2; US-74 AC-1; US-76; US-12 AC-4 |
| F5   | Exportbestanden            | Nieuw exportbestand maken en downloaden; een eerder bestand opnieuw downloaden, met waarschuwing over weggelaten voorstellen         | US-71 (alle)                                                                          |
| T3   | Afmelden (gewijzigd)       | Uren en notities zoals vandaag, plus het deel **Materialen**                                                                         | US-05 AC-7; US-60 AC-1 tot AC-6                                                       |
| T2   | Taak afgewerkt (gewijzigd) | De eigen afmelding lezen, nu ook met materialen, zonder prijzen                                                                      | US-60 AC-5, AC-7                                                                      |
| B1   | Takenoverzicht (gewijzigd) | Melding over de facturatie bij het aanmelden; taken in een voorstel niet aan te vinken bij "Markeer als gefactureerd"                | US-66 AC-4, AC-6; US-14 AC-7, AC-8                                                    |
| B3   | Taak (gewijzigd)           | Blok **Materialen** met prijzen en correcties; blok **Factuurvoorstel**; uren en materialen vergrendeld zolang het voorstel vastligt | US-61 AC-1, AC-2, AC-4, AC-5; US-12 AC-4, AC-5; US-14 AC-4, AC-5, AC-7                |
| B4   | Exporteren (enkel tekst)   | Uitleg dat taken vanaf de startdatum via voorstellen gefactureerd worden                                                             | US-13 (ongewijzigd, nu Should)                                                        |
| B6   | Klant (gewijzigd)          | Facturatiegegevens van de klant; zijn voorstellen                                                                                    | US-65 AC-1, AC-2, AC-4, AC-6, AC-7; US-72 AC-3                                        |
| G4   | Niet gevonden              | Wat een technieker ziet op elk facturatieadres, en iedereen op een onbestaand adres                                                  | US-62 AC-6, US-67 AC-11, US-71 AC-8                                                   |

**Dialogen** (geen eigen scherm, wel in de mockups): Materiaal toevoegen (T3); Uurtarief wijzigen, waarschuwing bij € 0,00,
Materiaal toevoegen, Materiaal bewerken, Prijs wijzigen, Prijsgeschiedenis, Materiaal uitschakelen (F1); Goedkeuren (F2, F4);
Gefactureerd in het pakket (F2, F4); Lijn toevoegen, Lijn wijzigen, Prijs aanpassen, Prijs invullen, Lijn schrappen,
Niet factureren, Voorstel verwijderen, Terug naar concept, Gecrediteerd in het pakket, Toch factureren (F4);
Exportbestand maken (F5); Materiaal wijzigen, schrappen of toevoegen (B3).

**Menubalk backoffice**: Taken, Klanten, Techniekers en nieuw **Facturatie** (naar F2). Binnen Facturatie staat een tweede
rij: **Te factureren** · **Voorstellen** · **Exportbestanden** · **Prijzen**.

---

## 2. Navigatie

```mermaid
flowchart TD
    G1[G1 Aanmelden] --> ROL{Rol?}
    ROL -->|technieker| T1[T1 Mijn taken]
    T1 --> T2[T2 Taak]
    T2 -->|Afmelden| T3[T3 Afmelden<br/>uren, notities, materialen]
    T3 -->|Materiaal toevoegen| DM[Dialoog Materiaal toevoegen<br/>zoeken of Ander materiaal]
    DM --> T3
    T3 -->|Taak afmelden| T1
    T1 -->|tab Afgewerkt| T2A[T2 Taak afgewerkt<br/>materialen, enkel lezen]
    T1 -.->|rechtstreekse URL naar /invoicing/...| G4[G4 Niet gevonden]

    ROL -->|backoffice| B1[B1 Takenoverzicht<br/>met melding facturatie]
    B1 -->|melding of menu Facturatie| F2[F2 Te factureren]
    B1 --> B3[B3 Taak<br/>materialen, voorstel]
    B3 -->|Bekijk het voorstel| F4[F4 Voorstel]
    B3 -->|Klant| B6[B6 Klant<br/>facturatiegegevens, voorstellen]
    B6 --> F4

    F2 -->|klik op voorstel| F4
    F2 -->|Goedkeuren, meerdere| F2
    F2 -->|Gefactureerd in het pakket, meerdere| F2
    F2 -->|Exportbestand maken| F5[F5 Exportbestanden]
    F2 -->|Opnieuw starten na mislukte run| F2
    F2 <-->|tweede menu| F3[F3 Voorstellen]
    F2 <-->|tweede menu| F1[F1 Prijzen]
    F3 --> F4
    F4 -->|Taak #…| B3
    F4 -->|Klantgegevens aanpassen| B6
    F4 -->|Aangeleverd in exportbestand n| F5
    F5 -->|Exportbestand maken| F5D[F5 Exportbestand n<br/>download start]
    F5 -->|Opnieuw downloaden| F5D
```

- Na een handeling blijft de gebruiker op hetzelfde scherm, met een korte bevestiging bovenaan (zoals het basisontwerp).
- De navigatie van de technieker verandert niet: er is geen link naar facturatie. Een technieker die een facturatieadres
  intypt, ziet G4 (hoofdstuk 4).

---

## 3. Schermen in detail

Algemene regels: die van het basisontwerp (hoofdstuk 3), plus:

- **Bedragen** als `€ 1 234,56` (nl-BE, harde spatie als scheiding van duizendtallen), altijd met twee decimalen, met de
  vermelding "excl. btw" of "incl. btw" in de kolomtitel of erachter. **Aantallen** zonder overbodige nullen: `2`, `1,5`, `0,25`.
- **Voorstelnummer** als `V-1042`, met versie `V-1042-2` of `V-1042 · versie 2`. In de URL enkel het getal
  (`/invoicing/proposals/1042`).
- **Statuslabels van een voorstel** (altijd met tekst, nooit enkel kleur): **Concept** (grijs), **Goedgekeurd** (blauw),
  **Aangeleverd** (oranje), **Gefactureerd** (paars, zoals bij een taak), **Gecrediteerd** (rood), **Niet factureren**
  (grijs, omrand), **Vervangen** (grijs, omrand). Naast het label kan een tweede label staan: **Probleem** (oranje, met
  uitroepteken als icoon en tekst) of **Wacht op bevestiging** (oranje).
- **Bedragen komen altijd van de server.** Geen enkel formulier rekent een bedrag uit dat bewaard wordt; er is ook geen
  voorbeeldberekening in de browser (dat houdt het eenvoudig en vermijdt verschillen).
- **Gelijktijdig werken**: wijzigt een collega hetzelfde voorstel, dan "Dit voorstel is intussen gewijzigd. Bekijk het
  voorstel opnieuw." met de knop **Pagina herladen** (zelfde patroon als taken en klanten, ADR-0003).
- Elke dialoog met een verplichte reden: veld **Reden** (verplicht, hoogstens 500 tekens, zoals bij een urencorrectie, K8),
  fout "Geef een reden, bv. …" met een voorbeeld dat bij de handeling past.

### F1 Prijzen (`/invoicing/prices`)

- **Inhoud**:
  - Uitleg: "Prijzen zijn exclusief btw. Elke prijs geldt voor taken die op of na de datum 'geldig vanaf' afgemeld zijn.
    Vorige prijzen blijven bewaard."
  - Blok **Uurtarief**: het tarief dat vandaag geldt (`€ 60,00 per uur`), sinds wanneer, de artikelcode van het pakket
    (als ingevuld) en, als er een tarief met een latere datum is, "Gepland: € 65,00 vanaf ma 01/03/2027". Knoppen
    **Uurtarief wijzigen** en **Prijsgeschiedenis**.
  - Blok **Materialen**: zoekveld (omschrijving of artikelcode), knop **Materiaal toevoegen**, tabs **Actief** (standaard) en
    **Uitgeschakeld** met aantallen, tabel: Omschrijving, Eenheid, Prijs nu (excl. btw), Geldig vanaf, Artikelcode, en per
    rij **Prijs wijzigen**, **Bewerken**, **Prijsgeschiedenis**, **Uitschakelen**. Een geplande prijs staat onder de
    huidige ("vanaf ma 01/03: € 13,10"). Op gsm worden rijen kaarten.
- **Dialoog Uurtarief wijzigen**: Nieuw uurtarief (€, verplicht), Geldig vanaf (datum, verplicht, standaard vandaag),
  Artikelcode in het boekhoudpakket (niet verplicht). Knop **Bewaren**. Bij € 0,00 eerst de waarschuwing van US-62 AC-9,
  letterlijk: "Een uurtarief van € 0,00 betekent dat alle arbeid gratis aangerekend wordt. Toch bewaren?" met
  **Terug** (focus) en **Toch bewaren**.
- **Vroegste "Geldig vanaf"** (beslist door Jurgen, 28/12/2026; uurtarief en materialen): niet vóór de startdatum van de
  facturatie (`INVOICING_START_DATE`, A87). Is die niet ingesteld of ongeldig, dan niet in het verleden; vandaag mag.
  Een datum in het verleden na de startdatum mag, zonder extra waarschuwing. De server controleert dit; de melding staat
  onder het veld: "'Geldig vanaf' mag niet vóór ma 28/12/2026 liggen." (met de vroegste toegelaten dag). Het veld staat
  standaard op vandaag, of op de startdatum als die nog moet komen.
- **Dialoog Materiaal toevoegen**: Omschrijving (verplicht, ≤ 200), Eenheid (verplicht: stuk, meter, kilogram; O-5),
  Verkoopprijs per eenheid excl. btw (€, verplicht), Geldig vanaf (verplicht, standaard vandaag), Artikelcode (niet verplicht).
- **Dialoog Materiaal bewerken**: Omschrijving en Artikelcode. De **eenheid kan niet meer wijzigen** zodra het materiaal
  bestaat, met de uitleg "De eenheid kan niet wijzigen: taken gebruiken dit materiaal al. Maak een nieuw materiaal en
  schakel dit uit." (keuze in het ontwerp, bevestigd door de klant, O-11: anders zou "2 stuks" op een oude taak "2 meter" worden). De prijs wijzigt enkel
  via **Prijs wijzigen** (nieuwe prijsversie).
- **Dialoog Prijs wijzigen**: Nieuwe prijs (€), Geldig vanaf. Een materiaalprijs van € 0,00 geeft **geen** waarschuwing.
- **Dialoog Prijsgeschiedenis**: alle prijsversies, nieuwste eerst: prijs, geldig vanaf, wie en wanneer bewaard (US-74 AC-2).
- **Dialoog Uitschakelen**: "Filter binnenunit uitschakelen? Techniekers kunnen het dan niet meer kiezen bij het afmelden.
  Op oude taken en voorstellen blijft het staan." Knoppen **Annuleren** en **Uitschakelen**.
- **Na bewaren van een prijs**: "Uurtarief bewaard: € 65,00 vanaf ma 01/03/2027. 2 conceptvoorstellen zijn herberekend."
  (US-62 AC-5; bij 0: "Geen conceptvoorstellen herberekend."). Een prijs die in een concept met de hand aangepast werd,
  blijft staan.
- **Foutmeldingen** (US-62 AC-8, A85, zelfde tekst voor alle prijzen): "Vul een prijs in." / "Een prijs kan niet negatief
  zijn." / "De prijs mag hoogstens € 10 000,00 zijn." / "Gebruik hoogstens 2 cijfers na de komma." / "Kies een datum
  'geldig vanaf'." / "Vul een omschrijving in." / "De omschrijving is te lang. Houd het korter dan 200 tekens." /
  "Kies een eenheid." / "De artikelcode is te lang. Houd ze korter dan 50 tekens." / "Vul een bedrag in, bv. 12,50." /
  "Schrijf duizendtallen zonder punt, bv. 1250,00." (#386; spaties tussen duizendtallen mogen).
- **Lege toestand**: zonder materialen: "Er staan nog geen materialen in de lijst. Voeg de materialen toe die techniekers
  vaak gebruiken; ze kunnen dan bij het afmelden kiezen." + knop. Zonder uurtarief (kan enkel voor het eerste bewaren):
  "Er is nog geen uurtarief. Zonder uurtarief kunnen voorstellen niet goedgekeurd worden." + knop **Uurtarief instellen**.
  Zoeken zonder resultaat: "Geen materiaal gevonden voor 'xyz'."
- **Rechten**: backoffice (en zaakvoerder, A15; V81 open). Technieker: G4.

### F2 Te factureren (`/invoicing`)

- **Kop**: titel "Te factureren"; regel "Facturatie vanaf ma 04/01/2027 · laatste run wo 13/01 om 20:03: 3 nieuwe
  voorstellen".
- **Drie tellers** bovenaan (US-66 AC-4), elk een link naar het deel eronder:
  1. "**3** na te kijken" met daaronder "waarvan 2 met een probleem";
  2. "**3** goedgekeurd, klaar om aan te leveren" met knop **Exportbestand maken** (naar F5);
  3. "**1** aangeleverd, wacht op bevestiging".
- **Deel "Na te kijken"** (status Concept): tabel met selectievakje, Voorstel, Klant, Taak (`#1069 · wo 13/01 ·
Herstelling`), Excl. btw, Incl. btw, Probleem. Een voorstel met een probleem toont in de kolom Probleem de reden
  ("Prijs ontbreekt: koperen bocht 1/4", "Ondernemingsnummer ontbreekt") en de totalen als "nog onvolledig". Het
  selectievakje van een voorstel met een probleem is **niet aan te vinken** (`aria-disabled`, met de reden als
  beschrijving). Sortering: oudste dag van het werk eerst.
  - Balk bij selectie: "2 voorstellen geselecteerd — **Goedkeuren**". Dialoog: "2 voorstellen goedkeuren? Prijzen en
    klantgegevens worden vastgezet. Daarna kan je ze nog terug naar concept zetten zolang ze niet aangeleverd zijn."
    Resultaat: "2 voorstellen goedgekeurd." of, als er intussen een gewijzigd werd, "1 voorstel goedgekeurd. 1 voorstel
    is intussen gewijzigd en niet goedgekeurd: V-1049. Bekijk het opnieuw." (per voorstel, zoals `markInvoiced`).
- **Deel "Klaar om aan te leveren"** (Goedgekeurd): Voorstel, Klant, Taak, Incl. btw, Goedgekeurd op en door. Knop
  **Exportbestand maken**.
- **Deel "Wacht op bevestiging"** (Aangeleverd): selectievakje, Voorstel, Klant, Incl. btw, Aangeleverd in
  (`Exportbestand 2 · wo 06/01`), en het label **Wacht op bevestiging** als het meer dan 7 dagen aangeleverd is (US-76 AC-6;
  grens 7 kalenderdagen, O-6). Balk: "**Gefactureerd in het pakket**". Dialoog: per geselecteerd voorstel een veld
  "Factuurnummer in het pakket (niet verplicht)", knop **Bevestigen**. Resultaat: "2 voorstellen bevestigd als
  gefactureerd. De taken staan op Gefactureerd."
- **Status van de dagelijkse run**:
  - Mislukt of vastgelopen (US-66 AC-6): rode melding bovenaan "De dagelijkse facturatie van wo 13/01 is niet gelukt. Er
    zijn geen nieuwe voorstellen gemaakt." (de zin "Elmija is verwittigd." komt er pas bij zodra BT-F16 gebouwd is) met knop **Opnieuw starten**. Tijdens het lopen: "Bezig
    met de facturatie…" (knop uitgeschakeld). Na afloop: "De facturatie is gelopen: 3 nieuwe voorstellen."
  - Niet gelopen sinds meer dan 26 uur (bv. de planner sloeg een dag over, ADR-0014): dezelfde rode melding met "De
    dagelijkse facturatie liep niet sinds wo 13/01 om 20:03."
  - Startdatum vervroegd (`error_kind = start_date_moved_earlier`, O-8): rode melding "De startdatum van de facturatie is
    vervroegd. Elmija moet dit nakijken. Tot dan worden er geen nieuwe voorstellen gemaakt." **Zonder** knop **Opnieuw
    starten**, want die zou blijven mislukken. De bestaande voorstellen blijven bruikbaar.
  - Loopt een run al (gepland of door een collega): "De facturatie loopt al. Probeer over een paar minuten opnieuw."
- **Lege toestand**: "Er staan geen voorstellen klaar. Elke avond zet de toepassing de taken van die dag klaar als
  voorstel." Alle drie de delen leeg: enkel die zin. Een leeg deel toont "Niets na te kijken." / "Niets klaar om aan te
  leveren." / "Niets dat op bevestiging wacht."
- **Facturatie nog niet ingeschakeld** (geen startdatum): "De facturatie is nog niet ingeschakeld. Elmija stelt de
  startdatum in bij de ingebruikname. Tot dan factureer je zoals vroeger met **Exporteren** en **Markeer als
  gefactureerd**." Geen tellers, geen knoppen.
- **Rechten**: backoffice. Technieker: G4.

### F3 Voorstellen (`/invoicing/proposals`)

- **Inhoud**: filters **Periode van / tot en met** (dag van het werk = dag van afmelden, Belgische tijd), **Klant**
  (zoekveld, dezelfde klantenzoeker als B2), **Status** (keuzelijst: Alle, Concept, Goedgekeurd, Aangeleverd,
  Gefactureerd, Gecrediteerd, Niet factureren, Vervangen), knoppen **Filteren** en **Filters wissen**. Alles in de URL
  (`?from=&to=&customer=&status=&page=`), elk met Zod gecontroleerd; een ongeldige waarde wordt genegeerd (zoals B1).
- **Tabel** (US-72 AC-1): Voorstel (`V-1043-2`), Dag van het werk, Klant, Taak, Incl. btw, Status, Factuurnummer (als
  ingevuld). Nieuwste eerst, 50 per pagina met **Vorige** en **Volgende**. Op gsm kaarten.
- **Lege toestand**: zonder voorstellen: "Er zijn nog geen factuurvoorstellen." Met filter zonder resultaat: "Geen voorstellen
  gevonden voor deze filter." + **Filters wissen**.
- **Foutmelding**: einddatum vóór begindatum: "De einddatum ligt vóór de begindatum." (zelfde tekst en gedrag als B1).
- **Rechten**: backoffice. Technieker: G4. Een verwijderd concept (US-67 AC-9) staat in geen enkele filter.

### F4 Voorstel (`/invoicing/proposals/<nummer>`)

Eén scherm voor alle statussen. Van boven naar onder:

1. **Kop**: statuslabel(s), `Voorstel V-1048 · versie 1`, titel = klantnaam, regel "Taak #1069 · Herstelling · afgemeld
   wo 13/01/2027 door Jens Maes" (link naar B3). Rechts de knoppen die bij de status horen (tabel hieronder); de
   hoofdactie is de donkere knop.
2. **Meldingen** (indien van toepassing):
   - **Problemen** (oranje, US-67 AC-4, US-61 AC-3, US-65 AC-5): "Dit voorstel kan nog niet goedgekeurd worden:" met een
     lijst, elk met een knop of link om het op te lossen: "Vul de prijs in voor: koperen bocht 1/4" (**Prijs invullen**),
     "Vul het ondernemingsnummer van de klant in" (**Klant aanpassen**, naar B6), "Kies of de klant een particulier of een
     onderneming is", "Vul het adres van de klant in", "Er is nog geen uurtarief" (naar F1).
   - **Uren gewijzigd** (US-12 AC-4): "De uren van taak #1069 zijn gecorrigeerd op do 14/01 om 08:40 door Sofie Peeters:
     1u00 → 0u45. De lijn Arbeid is opnieuw berekend." Zichtbaar zolang het voorstel Concept is, en in de geschiedenis.
   - **Materialen gewijzigd**: idem, "De materialen van taak #1069 zijn gecorrigeerd …".
   - **Status**: "Goedgekeurd op ma 11/01 om 09:06 door Sofie Peeters. Prijzen en klantgegevens liggen vast." /
     "Aangeleverd in exportbestand 2 op wo 06/01 door Sofie Peeters. Bevestig zodra het in het pakket gefactureerd is." /
     "Gefactureerd in het pakket, factuurnummer 2027/0007. Bevestigd op …" / "Niet factureren: Garantie: lek binnen 3 maanden
     na plaatsing. (Sofie Peeters, …)" / "Gecrediteerd in het pakket: … Creditnota 2027/C001. De taak komt in een nieuw
     voorstel." / "Vervangen: … De taak komt vanavond in een nieuw voorstel." (zodra dat er is: "Het nieuwe voorstel is
     V-1050.", met link).
3. **Lijnen** (tabel): Omschrijving (met klein label: "uit de prijslijst", "prijs met de hand aangepast", "door kantoor
   toegevoegd", "door de technieker getypt" bij ander materiaal), Aantal, Eenheid, Eenheidsprijs excl. btw, Bedrag excl.
   btw. Een lijn zonder prijs toont "nog geen prijs" in plaats van een bedrag. Bij Concept per lijn de knoppen:
   - lijn uit de taak (arbeid, materiaal): **Prijs aanpassen** en **Schrappen** (een geschrapte lijn blijft doorstreept
     zichtbaar met **Terugzetten**, zodat ze niet verdwijnt bij herberekenen). Het **aantal** van zo'n lijn wijzigt bij de
     taak (Uren corrigeren, Materialen corrigeren in B3), zodat wat de technieker invulde zichtbaar blijft (A19, A64); de
     knop heet daarom **Aantal wijzigen bij de taak** en opent B3;
   - ander materiaal zonder prijs: **Prijs invullen** (de prijs wordt bij het materiaal van de taak bewaard, zodat ze een
     nieuwe versie overleeft);
   - extra lijn: **Wijzigen** en **Schrappen**.
   - Onder de tabel: **Lijn toevoegen** (bv. verplaatsing, vergeten werk; US-67 AC-2).
4. **Totalen**: Totaal excl. btw, Btw 21 %, Totaal incl. btw, met de zin "Ter controle. Het boekhoudpakket maakt de echte
   factuur en rekent de btw zelf." Bij een probleem: "nog onvolledig" naast elk totaal.
5. **Klant**: naam, soort klant, ondernemingsnummer, facturatieadres, klantnummer in het pakket. Bij Concept zijn dat de
   gegevens van nu, met de link **Klantgegevens aanpassen** (B6); vanaf Goedgekeurd de kopie van het moment van goedkeuren
   (A80), met de zin "Zoals bij het goedkeuren."
6. **Vroegere versies** (US-72 AC-2, A86): per versie een uitklapbaar blok met de lijnen en totalen zoals ze aangeleverd
   werden, en de reden van het terugzetten.
7. **Geschiedenis**: alle handelingen, nieuwste eerst, met versie, wie (of "Dagelijkse facturatie"), wanneer en reden:
   gemaakt, herberekend, lijn toegevoegd, gewijzigd of geschrapt, goedgekeurd, terug naar concept, aangeleverd in
   exportbestand n, gefactureerd (met factuurnummer), teruggezet na aanleveren (versie +1), gecrediteerd, niet factureren,
   toch factureren (vervangen).

**Knoppen per status**

| Status          | Hoofdactie                         | Andere acties                                                                     |
| --------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| Concept         | **Goedkeuren** (niet bij probleem) | Lijn toevoegen; per lijn zie boven; **Niet factureren**; **Voorstel verwijderen** |
| Goedgekeurd     | **Terug naar concept**             | —                                                                                 |
| Aangeleverd     | **Gefactureerd in het pakket**     | **Terug naar concept** (met reden, nieuwe versie)                                 |
| Gefactureerd    | —                                  | **Gecrediteerd in het pakket**                                                    |
| Niet factureren | —                                  | **Toch factureren**                                                               |
| Gecrediteerd    | — (enkel lezen)                    | —                                                                                 |
| Vervangen       | — (enkel lezen)                    | Link naar het nieuwe voorstel                                                     |

**Dialogen**

- **Lijn toevoegen / Lijn wijzigen**: Omschrijving (≤ 200), Aantal (> 0, ≤ 999,99, ≤ 2 decimalen), Eenheid (stuk, meter,
  kilogram, uur), Eenheidsprijs excl. btw (€ 0,00 tot € 10 000,00). Hulptekst: "Het bedrag rekent de toepassing zelf uit."
  Knop **Lijn bewaren**. Het formulier stuurt enkel deze vier velden, het voorstelnummer en de versie (US-63 AC-7).
- **Prijs aanpassen** (lijn uit de taak): Eenheidsprijs; hulptekst "Deze prijs blijft staan, ook als de prijslijst
  wijzigt." Link **Terug naar de prijs uit de prijslijst** als de prijs al aangepast is.
- **Prijs invullen** (ander materiaal): Eenheidsprijs; € 0,00 mag ("bv. gratis bij garantie"), leeg niet.
- **Schrappen**: "Lijn 'Reinigingsspray verdamper' schrappen? Ze telt dan niet mee in dit voorstel. Wat de technieker
  invulde, blijft bij de taak staan." Geen reden nodig (het is een concept); de handeling komt wel in de geschiedenis.
- **Goedkeuren**: "Voorstel V-1047 goedkeuren? Totaal € 139,15 incl. btw. Prijzen en klantgegevens worden vastgezet."
  **Annuleren** / **Goedkeuren**. Weigert de server (probleem intussen ontstaan): "Dit voorstel kan nog niet goedgekeurd
  worden. Vul eerst de prijs in voor: koperen bocht 1/4." (US-67 AC-4).
- **Terug naar concept** (Goedgekeurd, US-67 AC-7): "V-1046 terug naar concept? Je kan het dan weer aanpassen. Het houdt
  hetzelfde nummer en dezelfde versie, want het zat nog in geen exportbestand." Geen reden nodig.
- **Terug naar concept** (Aangeleverd, US-76 AC-3): "V-1042 terug naar concept? Gebruik dit als het pakket het voorstel
  niet kon inlezen of als het niet gefactureerd mocht worden. Het krijgt versie 2; versie 1 blijft bewaard. Verwijder
  versie 1 in het pakket als het daar toch ingelezen is." Reden verplicht ("Bv. pakket weigerde: klantnummer onbekend").
  Prijzen en klantgegevens worden opnieuw opgehaald voor de dag van het werk (A80).
- **Gefactureerd in het pakket** (US-76 AC-2): Factuurnummer in het pakket (niet verplicht, ≤ 50). **Bevestigen**.
- **Gecrediteerd in het pakket** (US-76 AC-5): uitleg "Enkel als de factuur in het pakket **volledig** gecrediteerd is. Een
  gedeeltelijke creditnota of correctie doe je enkel in het pakket; dit voorstel blijft dan Gefactureerd." Velden Reden
  (verplicht) en Nummer van de creditnota (niet verplicht). Resultaat: "V-1040 is gecrediteerd. Taak #1058 staat terug op
  Afgewerkt en komt vanavond in een nieuw voorstel."
- **Niet factureren** (US-67 AC-5): "Gebruik dit voor werk dat niet gefactureerd wordt, bv. garantie of een gratis
  nazicht. De taak komt dan niet meer in een voorstel, tenzij je later 'Toch factureren' kiest." Reden verplicht.
- **Toch factureren** (US-67 AC-10): "V-1041 wordt dan Vervangen en blijft zoals het is. De taak komt vanavond in een nieuw
  voorstel, met een nieuw nummer." Reden verplicht.
- **Voorstel verwijderen** (US-67 AC-9): "Gebruik dit als het voorstel per vergissing gemaakt is. Taak #1070 komt vanavond
  in een nieuw voorstel. Het nummer V-1049 wordt niet opnieuw gebruikt." Reden verplicht. Knop rood. Na het verwijderen:
  terug naar F2 met "Voorstel V-1049 is verwijderd."

**Foutmeldingen**: die van F1 voor prijzen; voor aantallen "Vul een aantal groter dan 0 in." / "Het aantal mag hoogstens
999,99 zijn." / "Gebruik hoogstens 2 cijfers na de komma."; een handeling die niet (meer) mag in de huidige status (US-76
AC-7, AC-8): "Dit kan niet meer: het voorstel staat op Gefactureerd. Bekijk het voorstel opnieuw." met **Pagina herladen**.

**Verwijderd voorstel**: het adres van een verwijderd concept toont "Voorstel V-1049 is verwijderd op di 12/01 om 11:02
door Sofie Peeters. Reden: … De taak komt in een nieuw voorstel." (enkel voor backoffice; een onbestaand nummer geeft G4).

**Rechten**: backoffice. Technieker: G4 (US-67 AC-11), ook voor een bestaand nummer.

### F5 Exportbestanden (`/invoicing/exports`, `/invoicing/exports/<nummer>`)

- **Deel "Nieuw exportbestand"**: "3 goedgekeurde voorstellen zijn klaar om aan te leveren: V-1043-2, V-1045-1, V-1046-1."
  Knop **Exportbestand maken**. Dialoog: "3 voorstellen aanleveren? Ze komen in exportbestand 3 en krijgen de status
  Aangeleverd. Daarna kan je ze enkel nog bevestigen als gefactureerd of terug naar concept zetten." **Annuleren** /
  **Maken en downloaden**.
- **Na het maken** (`/invoicing/exports/3?created=1`): "Exportbestand 3 is gemaakt met 3 voorstellen. Het downloaden start
  vanzelf. Lukt dat niet: **Download het bestand**." en drie stappen:
  1. "Lees het bestand in je boekhoudpakket in."
  2. "Bevestig daarna per voorstel 'Gefactureerd in het pakket' in **Te factureren**. Lukte het inlezen niet? Zet het voorstel
     terug naar concept."
  3. "Verwijder het bestand van je computer na het inlezen: het bevat gegevens van klanten." (hoofdstuk 8 van de analyse)
- **Lijst "Eerdere exportbestanden"**: Nr, Gemaakt op, Door, Voorstellen (aantal), Nog aangeleverd (aantal), knop
  **Opnieuw downloaden**. Nieuwste eerst.
- **Opnieuw downloaden** (US-71 AC-9): de pagina van dat bestand toont vóór de knop de waarschuwing, letterlijk volgens
  de analyse: "2 voorstellen zijn weggelaten omdat ze intussen teruggezet of afgesloten zijn of een nieuwere versie hebben:
  V-1043-1 (nu versie 2), V-1044-1 (gefactureerd)." Daaronder "Het bestand bevat nu 1 voorstel: V-1042-1." Zijn alle
  voorstellen weggelaten: "Er zit niets meer in dit bestand: alle voorstellen zijn intussen teruggezet, bevestigd of
  afgesloten." zonder downloadknop.
- **Lege toestand** (US-71 AC-7): "Er zijn geen goedgekeurde voorstellen die nog niet aangeleverd zijn. Er is niets aan te
  leveren." Geen knop. Nog nooit een bestand: "Er zijn nog geen exportbestanden."
- **Gelijktijdig** (US-71 AC-6): maakt een collega net een bestand, dan: "Een collega heeft deze voorstellen net aangeleverd
  in exportbestand 3." met een link naar dat bestand. Een voorstelversie zit nooit in twee bestanden.
- **Fout bij het downloaden** (stroom afgebroken): "Het bestand kon niet worden gemaakt. Probeer opnieuw met 'Opnieuw
  downloaden'." De voorstellen blijven Aangeleverd; opnieuw downloaden geeft hetzelfde bestand.
- **Rechten**: backoffice. Technieker: G4 op de pagina's en een echte 404 zonder bestand op het bestandsadres (US-71 AC-8).

### Startdatum van de facturatie (geen scherm)

Elmija stelt per installatie de startdatum in (A87, V92) als server-only omgevingsvariabele `INVOICING_START_DATE`
(`JJJJ-MM-DD`, Zod), zoals `COMPANY_PHONE`. Ontbreekt ze of is ze ongeldig, dan is de facturatie **uit**: de dagelijkse run
maakt niets, F2 toont "nog niet ingeschakeld", F1 werkt wel (prijzen vooraf invullen). Gezien in de schermen: enkel de regel
"Facturatie vanaf ma 04/01/2027" in F2 en het blok Factuurvoorstel in B3 ("Afgemeld vóór de startdatum van de facturatie").
In de README komt een stap in de checklist per klant. Een wijziging vraagt een nieuwe deploy en staat niet in het
auditlogboek. Daarom (voorstel, O-8): de startdatum **mag niet vervroegd worden**. Elke run bewaart de gebruikte datum in
`invoicing_runs.start_date`. De run vergelijkt met de **grootste `start_date` van de geslaagde runs**; ligt de variabele
vroeger, dan maakt de run niets en mislukt hij met `error_kind = start_date_moved_earlier` (stap 3 van "Wat de run doet";
eigen melding in F2, zonder "Opnieuw starten"). Mislukte runs tellen niet mee, dus ook een tweede run met dezelfde vervroegde
datum mislukt. Later zetten mag. **Bewust**: wie de datum eerst later zet (bv. van 04/01 naar 11/01, en er is een geslaagde
run met 11/01) en daarna weer vroeger (bv. 08/01), wordt ook geweigerd, zelfs al ligt 08/01 nog na de oorspronkelijke 04/01:
de taken van 04/01 tot 10/01 werden na het later zetten als "vóór de startdatum" behandeld en mogelijk al op de oude manier
gefactureerd. Terugzetten vraagt dan een bewuste ingreep van Elmija in de database, na nazicht.

### Wijzigingen aan bestaande schermen

Uitgewerkt in het basisontwerp `docs/design/taakplanning.md` (bij elk scherm een alinea "Facturatie (gepland, #251)").
De mockups van de gewijzigde schermen staan **in de map van deze epic**, zodat de klant de facturatie in één geheel ziet;
de bestaande mockups in `screens/taakplanning/` zijn niet aangepast, omdat de kalender- en de offline-epic er tegelijk aan
werken (de hoofdsessie lost de samenvoeging op).

| Scherm        | Wat verandert                                                                                                                                                                                                                                                                                                                                                                                                                    | Criteria                                        | Mockup                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------- |
| Menubalk (B)  | Nieuw menu-item **Facturatie**                                                                                                                                                                                                                                                                                                                                                                                                   | —                                               | alle F-mockups                     |
| T3 Afmelden   | Nieuw blok **Materialen** onder de uren: lijst van gekozen materialen met aantal en eenheid, knop **Materiaal toevoegen** (dialoog met zoeken, aantal met grote knoppen, **Ander materiaal**). Nergens een prijs.                                                                                                                                                                                                                | US-05 AC-7; US-60 AC-1 tot AC-6                 | `t-afmelden-materialen.html`       |
| T2 Taak       | Bij een afgewerkte taak: materialen onder "Jouw afmelding", enkel lezen, zonder prijzen                                                                                                                                                                                                                                                                                                                                          | US-60 AC-5, AC-7                                | `t-taak-afgewerkt-materialen.html` |
| B1 Taken      | (1) Melding bovenaan zodra er iets te doen is of de run mislukte; (2) tab Afgewerkt: een taak in een voorstel dat meetelt (behalve Gefactureerd) of een geannuleerde taak is niet aan te vinken, met de tekst van US-14 AC-7                                                                                                                                                                                                     | US-66 AC-4, AC-6; US-14 AC-7, AC-8              | `b-taken-facturatie.html`          |
| B3 Taak       | (1) Blok **Materialen** met prijs en bedrag, correcties met reden; (2) blok **Factuurvoorstel** met link; (3) **Uren corrigeren** en **Materialen corrigeren** vergrendeld bij Goedgekeurd, Aangeleverd of Gefactureerd, met de uitleg van US-12 AC-5; (4) **Markeer als gefactureerd** verdwijnt zodra de taak in een voorstel zit; (5) Gefactureerd via een voorstel: factuurnummer en link, geen **Markering ongedaan maken** | US-61; US-12 AC-4, AC-5; US-14 AC-4, AC-5, AC-7 | `b-taak-materialen.html`           |
| B4 Exporteren | Enkel tekst: "Taken die vanaf ma 04/01/2027 afgemeld zijn, worden via factuurvoorstellen gefactureerd (menu Facturatie). Deze export blijft bestaan als overzicht." Kolommen ongewijzigd (A75, bevestigd door de klant, 30/12/2026).                                                                                                                                                                                             | US-13                                           | — (beschreven)                     |
| B6 Klant      | Nieuw blok **Facturatie**: soort klant, ondernemingsnummer, apart facturatieadres, klantnummer in het pakket; onderaan de **voorstellen** van de klant                                                                                                                                                                                                                                                                           | US-65 AC-1, AC-2, AC-4, AC-6, AC-7; US-72 AC-3  | `b-klant-facturatie.html`          |

#### T3 Afmelden, blok Materialen (gsm)

- Titel **Materialen** met "(niet verplicht)"; hulptekst "Kies wat je gebruikt hebt. Geen materiaal gebruikt? Dan laat je
  dit leeg."
- Elke gekozen regel: omschrijving, aantal en eenheid (`2 stuks`, `1,5 meter`), knoppen **−** en **+** (56 px) en
  **Verwijderen**. Bij "ander materiaal" het label "Ander materiaal".
- Knop **+ Materiaal toevoegen** (48 px, volle breedte) opent een dialoog op volle schermhoogte:
  1. Zoekveld "Zoek materiaal" (label zichtbaar, `inputmode="search"`), resultaten na 2 letters, grote rijen (≥ 48 px) met
     omschrijving en eenheid; enkel actieve materialen; **geen prijs** (ook niet in de HTML of de data die naar de gsm gaat).
     Hoogstens **20** resultaten, alfabetisch. Zijn er meer, dan staat onder de lijst "Er zijn meer resultaten. Typ meer
     letters." (ook aangekondigd aan schermlezers). Beslist door Jurgen op 30/12/2026 (#409, keuze b).
  2. Na kiezen: het materiaal, **Aantal** met **−** en **+** (per 1) en een invoerveld (`inputmode="decimal"`) voor
     bv. 1,5; snelkeuzes 1, 2, 3, 5. Knop **Toevoegen**.
  3. Link onderaan "Staat het er niet bij? **Ander materiaal**": velden Omschrijving (hulptekst "Enkel het materiaal, geen
     namen. Kantoor vult de prijs in."), Eenheid (keuzerondjes stuk, meter, kilogram), Aantal.
- Hetzelfde materiaal twee keer kiezen telt het aantal op (één regel).
- **Foutmeldingen** (US-60 AC-4, onder het veld en in de samenvatting): "Vul een aantal groter dan 0 in." / "Het aantal mag
  hoogstens 999,99 zijn." / "Gebruik hoogstens 2 cijfers na de komma." / "Beschrijf het materiaal." / "De omschrijving is te
  lang. Houd het korter dan 200 tekens." / "Kies een eenheid." / Server: "Filter binnenunit is intussen uit de lijst gehaald.
  Kies een ander materiaal of gebruik 'Ander materiaal'."
- Alles wordt in **één verzoek** met uren en notities verstuurd. Bij een fout of geen internet blijven uren, notities én
  materialen staan (bestaande regel). Voor het afmelden zonder verbinding: zie "Samenhang met andere epics" (hoofdstuk 6) en
  het offline-ontwerp, 5.4 (beslist in #266: hetzelfde blok, met zoeken in de materiaallijst op de gsm).
- Te veel regels: hoogstens 30 materiaalregels per afmelding ("Je kan hoogstens 30 materialen toevoegen. Zet de rest in de
  notities."), een grens tegen misbruik van het formulier (keuze in het ontwerp, bevestigd door de klant, O-10, 28/12/2026).

#### B3 Taak, blok Materialen en blok Factuurvoorstel

- **Materialen** (US-61 AC-1): tabel Omschrijving, Aantal, Eenheid, Prijs excl. btw, Bedrag excl. btw; per regel het label
  "door Jens Maes" of "door kantoor toegevoegd"; bij een correctie "Gecorrigeerd door Sofie Peeters op di 12/01: 3 → 2 stuks.
  Reden: …"; een geschrapte regel doorstreept met de reden. Ander materiaal zonder prijs: "nog geen prijs" en de link
  **Prijs invullen in het voorstel** (als er een concept is) of "Prijs invullen kan zodra het voorstel klaarstaat".
  De prijs is die van de dag van het werk (A65). Zonder materialen: "Geen materialen gebruikt."
- Knoppen (enkel bij Afgewerkt, niet in een vastliggend voorstel): **Materiaal toevoegen**, en per regel **Wijzigen**
  (aantal) en **Schrappen**; elk met verplichte reden (US-61 AC-2). Bewaren herberekent een conceptvoorstel (A65).
- **Vergrendeld** (US-61 AC-4, US-12 AC-5): bij een voorstel met Goedgekeurd, Aangeleverd of Gefactureerd zijn **Uren
  corrigeren** en de materiaalknoppen uitgeschakeld (`aria-disabled`, focus blijft), met de uitleg: "De uren en materialen
  liggen vast, want deze taak zit in voorstel V-1046 (Goedgekeurd). Zet het voorstel eerst terug naar concept. Is het al
  gefactureerd, zet de fout dan recht in het pakket met een creditnota, duid het voorstel aan als Gecrediteerd en corrigeer
  daarna de taak." Ook de server weigert.
- **Factuurvoorstel** (blok in de zijkolom): "In voorstel **V-1048** · Concept" met het totaal (of "nog onvolledig") en
  een link naar F4; "Nog
  in geen voorstel. Komt in het voorstel van vanavond."; "Afgemeld vóór de startdatum van de facturatie (ma 04/01/2027).
  Factureer zoals vroeger."; bij Gefactureerd via een voorstel (US-14 AC-4): "Gefactureerd in het pakket · factuurnummer
  2027/0007 · voorstel V-1044". Vroegere voorstellen (Gecrediteerd, Vervangen) staan eronder als links.
- **Markeer als gefactureerd** blijft enkel bij een afgewerkte taak die in geen meetellend voorstel zit (US-14 AC-7) en niet
  geannuleerd is (AC-8). **Markering ongedaan maken** blijft enkel bij een taak die met de hand (US-14 AC-1) gefactureerd werd.

#### B6 Klant, blok Facturatie

- **Soort klant**: keuzerondjes **Particulier** en **Onderneming** (geen standaard, zodat bestaande klanten "nog niet
  gekozen" zijn; dat is een probleem in het voorstel, niet bij het bewaren van de klant).
- **Ondernemingsnummer** (enkel bij Onderneming): invoer zoals `BE 0000.000.097`, `0000000097` of `BE0000000097`
  (fictief voorbeeld met geldig controlegetal); bewaard als 10 cijfers, getoond als `BE 0000.000.097`. Controle: 10 cijfers,
  begint met 0 of 1, en de controlegetal-regel modulo 97 van het ondernemingsnummer. Fout (US-65 AC-4): "Dit
  ondernemingsnummer klopt niet. Vul het in zoals BE 0000.000.097."
  Bij Particulier wordt een ingevuld nummer niet bewaard (het veld verdwijnt).
- **Facturatieadres**: vakje "Het facturatieadres verschilt van het klantadres" opent Straat en nummer, Postcode, Gemeente
  (US-65 AC-2; zelfde regels als het klantadres). Het werkadres blijft bij de taak. Het voorstel is altijd voor de
  **klant van de taak**; een andere ontvanger (eigenaar, syndicus) is niet mogelijk (V74, klant, 28/12/2026).
  Is het vakje aangevinkt, dan zijn straat en nummer, postcode en gemeente **alle drie verplicht**: bij elk ontbrekend
  veld een melding en niets bewaard, en de server controleert hetzelfde (US-65 AC-7). Bij het vakje staat **geen
  hulptekst** (beslist door Jurgen, 30/12/2026, #401). Niet aangevinkt: er wordt geen facturatieadres bewaard.
- **Klantnummer in het boekhoudpakket** (niet verplicht, ≤ 50 tekens; US-65 AC-6): zonder klantnummer kan de klant
  bewaard en het voorstel goedgekeurd worden.
- **Verplicht voor een voorstel** (US-65 AC-5; bevestigd door de klant, 28/12/2026, #241, O-4): soort klant; een volledig
  adres (straat en nummer, postcode en gemeente van het facturatieadres, of anders van het klantadres); bij een
  onderneming het ondernemingsnummer. Ontbreekt iets, dan krijgt het voorstel een probleem en kan het niet goedgekeurd
  worden; de klant zelf kan wel bewaard worden. Een ontbrekend klantnummer is geen probleem.
- **Voorstellen van de klant** (US-72 AC-3): onder de taken, tabel Voorstel, Dag van het werk, Incl. btw, Status, met link
  naar F4. Leeg: "Nog geen factuurvoorstellen voor deze klant."

### G4 Niet gevonden

De bestaande algemene pagina (`src/app/not-found.tsx`): "Deze pagina bestaat (nog) niet" met "Controleer het adres, of ga
terug naar de startpagina." en de knop **Naar de startpagina**. Een technieker krijgt **precies deze pagina** op elk adres
onder `/invoicing`, ook voor een bestaand voorstelnummer (US-62 AC-6, US-67 AC-11). Daarom krijgen de facturatieroutes
**geen eigen `not-found.tsx`**: dan zou de tekst verraden dat het om een voorstel gaat. Ook de backoffice ziet G4 voor een
onbestaand voorstelnummer.

---

## 4. Rechten per scherm en handeling

Er is geen aparte rol zaakvoerder: zaakvoerder = backoffice (A15). Mag later enkel de zaakvoerder goedkeuren of prijzen
wijzigen (V81), dan vraagt dat een nieuwe rol (grote wijziging).

| Scherm of handeling                                    | Technieker                                     | Backoffice                        | Niet aangemeld                                     | Dagelijkse run (geplande start)                                   |
| ------------------------------------------------------ | ---------------------------------------------- | --------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| F1 tot F5 bekijken                                     | **G4** (niet gevonden)                         | Ja                                | Naar G1                                            | —                                                                 |
| Exportbestand downloaden (`…/file`)                    | **404** met de tekst van G4, nooit een bestand | Ja                                | Naar G1 (redirect van de proxy), nooit een bestand | —                                                                 |
| Materialen invullen bij afmelden (T3)                  | Ja, enkel eigen opgepikte taak                 | Nee                               | —                                                  | —                                                                 |
| Eigen materialen lezen (T2)                            | Ja, zonder prijzen                             | Ja (B3)                           | —                                                  | —                                                                 |
| Prijzen, tarieven, bedragen zien                       | **Nee, nergens** (ook niet in HTML of data)    | Ja                                | —                                                  | —                                                                 |
| Materialen corrigeren (B3)                             | Nee                                            | Ja, niet bij vastliggend voorstel | —                                                  | —                                                                 |
| Prijzen en materiaallijst beheren (F1)                 | Nee                                            | Ja                                | —                                                  | —                                                                 |
| Facturatiegegevens van een klant (B6)                  | Nee                                            | Ja                                | —                                                  | —                                                                 |
| Conceptvoorstellen maken                               | Nee                                            | Enkel via **Opnieuw starten**     | —                                                  | Ja, met het geheim (ADR-0014)                                     |
| Concept aanpassen, verwijderen, niet factureren        | Nee                                            | Ja                                | —                                                  | Nee                                                               |
| Goedkeuren                                             | Nee                                            | Ja                                | —                                                  | **Nee, nooit**                                                    |
| Exportbestand maken (aanleveren)                       | Nee                                            | Ja                                | —                                                  | **Nee**                                                           |
| Bevestigen, terugzetten, gecrediteerd, toch factureren | Nee                                            | Ja                                | —                                                  | Nee                                                               |
| Dagelijkse run starten via het startadres              | Nee (401)                                      | Nee (401: enkel via de knop)      | 401                                                | Ja, met `CRON_SECRET`                                             |
| Gezondheid van de run lezen (`…/health`, ADR-0014 M2)  | Nee (401)                                      | Nee (401)                         | 401                                                | — (enkel de bewaking, met `INVOICING_HEALTH_SECRET`; enkel lezen) |
| Startdatum instellen                                   | Nee                                            | Nee                               | —                                                  | — (Elmija, configuratie)                                          |

**Hoe de weigering eruitziet**

- **Pagina's** onder `/invoicing`: een technieker krijgt G4 via `notFound()`. Volgens ADR-0010 (optie 3, beslist) geeft
  dat met `cacheComponents` de HTTP-status **200 met `noindex`**, zoals elke "bestaat niet"-pagina van de toepassing. Wat
  de technieker ziet, is identiek aan een onbestaand adres, en er lekt niets. De analyse schrijft "HTTP 404"; een echte
  404-status op pagina's vraagt een afwijking van ADR-0010 en ADR-0008, en dat stelt dit ontwerp niet voor (O-7).
- **Route handlers** geven wel een echte status. **Bestandsadres** (US-71 AC-8, ADR-0010): een technieker krijgt
  **404** met dezelfde tekst als G4, ook voor een bestaand bestandsnummer (geen verschil met een onbestaand nummer); een
  niet-aangemelde bezoeker wordt door de proxy naar `/login` gestuurd, zoals op elke beschermde route (geen bestand, geen
  status die iets verraadt). **Startadres en gezondheidsadres** van de run: **401 zonder inhoud** bij een ontbrekend of fout
  geheim, voor iedereen (de proxy laat deze twee adressen door zonder sessie). Een antwoord zonder recht bevat nooit gegevens.
- **Server Actions**: `requireRole("backoffice")` eerst; een technieker krijgt een weigering zonder gegevens en een
  auditregel `access_denied` (ADR-0007).
- Een **onbekend** en een **verboden** voorstel- of bestandsnummer geven voor de technieker hetzelfde antwoord.
- **Nooit in een URL of melding**: bedragen, klantgegevens, redenen, het geheim van de run, factuurnummers. In de URL staan
  enkel voorstel- en bestandsnummers, filters (periode, status, klant-id) en vaste meldingssleutels (`?created=1`).

---

## 5. Statussen en overgangen

### Voorstel

```mermaid
stateDiagram-v2
    state "Niet factureren" as NietFactureren
    [*] --> Concept: dagelijkse run (of Opnieuw starten)
    Concept --> Concept: lijnen aanpassen, herberekenen
    Concept --> Goedgekeurd: goedkeuren (geen probleem)
    Concept --> Verwijderd: verwijderen, met reden
    Concept --> NietFactureren: niet factureren, met reden
    Goedgekeurd --> Concept: terug naar concept (zelfde versie)
    Goedgekeurd --> Aangeleverd: exportbestand maken
    Aangeleverd --> Gefactureerd: gefactureerd in het pakket
    Aangeleverd --> Concept: terug naar concept, met reden (versie + 1)
    Gefactureerd --> Gecrediteerd: volledig gecrediteerd, met reden
    NietFactureren --> Vervangen: toch factureren, met reden
    Gecrediteerd --> [*]
    Vervangen --> [*]
    Verwijderd --> [*]
```

| Van             | Naar            | Wie        | Voorwaarde                                                                   | Server Action                                                                                |
| --------------- | --------------- | ---------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| (nieuw)         | Concept         | Run        | Taak Afgewerkt, afgemeld op of na de startdatum, in geen meetellend voorstel | (run, geen action)                                                                           |
| Concept         | Concept         | Backoffice | Lijn of correctie; server herberekent                                        | `addLine`, `updateLine`, `removeLine`, `restoreLine`, `setLinePrice`, `setFreeMaterialPrice` |
| Concept         | Goedgekeurd     | Backoffice | Geen probleem; zet prijzen en klantgegevens vast                             | `approveProposals`                                                                           |
| Concept         | Verwijderd      | Backoffice | Reden; taak weer vrij; nummer niet hergebruikt                               | `deleteProposal`                                                                             |
| Concept         | Niet factureren | Backoffice | Reden                                                                        | `markNotInvoiced`                                                                            |
| Goedgekeurd     | Concept         | Backoffice | Nog in geen exportbestand; zelfde versie                                     | `revertToConcept`                                                                            |
| Goedgekeurd     | Aangeleverd     | Backoffice | In één transactie met het exportbestand                                      | `createExport`                                                                               |
| Aangeleverd     | Gefactureerd    | Backoffice | Factuurnummer niet verplicht; taken → Gefactureerd                           | `confirmInvoiced`                                                                            |
| Aangeleverd     | Concept         | Backoffice | Reden; nieuwe versie, prijzen opnieuw opgehaald                              | `returnDelivered`                                                                            |
| Gefactureerd    | Gecrediteerd    | Backoffice | Reden; creditnotanummer niet verplicht; taken → Afgewerkt                    | `markCredited`                                                                               |
| Niet factureren | Vervangen       | Backoffice | Reden; taak weer vrij                                                        | `invoiceAnyway`                                                                              |

Alle andere overgangen worden geweigerd, ook door de server (US-76 AC-7, AC-8). De regels staan in één pure module
`src/lib/invoicing/transitions.ts` (zoals `src/lib/tasks/transitions.ts`), met unit tests voor elke combinatie.
**Verwijderd** is een technische eindstatus: zo blijft de geschiedenis met reden bewaard (US-74 AC-1); het voorstel staat in
geen enkele lijst of filter.

**Meetellen**: een voorstel telt mee met Concept, Goedgekeurd, Aangeleverd, Gefactureerd en Niet factureren. Gecrediteerd,
Vervangen en Verwijderd tellen niet mee: de taak is dan vrij voor een nieuw voorstel (US-14 AC-6, US-66 AC-10).

### Taak (wat verandert)

- **Afgewerkt → Gefactureerd** gebeurt nu ook via `confirmInvoiced` (alle taken van het voorstel, dezelfde
  `invoiced_at` en `invoiced_by`).
- **Gefactureerd → Afgewerkt** gebeurt ook via `markCredited`; `invoiced_at` en `invoiced_by` worden gewist (bestaande
  check constraint).
- `markInvoiced` weigert een taak die in een meetellend voorstel zit (US-14 AC-7) en een geannuleerde taak (AC-8, dat gold al);
  `unmarkInvoiced` weigert een taak die via een voorstel gefactureerd is (US-14 AC-5). `correctHours` weigert bij een
  vastliggend voorstel (US-12 AC-5). De taakstatussen zelf veranderen niet.

---

## 6. Technische aanpak

### Rekenregels (één plaats: `src/lib/invoicing/money.ts` en `calculate.ts`)

- **Gehele getallen**: bedragen in **eurocent** (`integer`), aantallen in **honderdsten** (`integer`, 1,5 = 150), het
  btw-tarief als **basispunten** (21 % = 2100, één constante `VAT_RATE_BASIS_POINTS`). Nooit `number` met decimalen voor geld
  (A74, A84). De grootste lijn (999,99 × € 10 000,00 = € 9 999 900,00 = 999 990 000 cent) past nog in een `integer`, maar
  een som van enkele lijnen niet. Daarom zijn **lijnbedragen en totalen `bigint`** in de database, en heeft een versie
  **hoogstens 100 lijnen** (Zod en een databasecontrole). Het grootste totaal (100 × 999 990 000 cent, plus btw) blijft ruim
  onder `Number.MAX_SAFE_INTEGER`, dus in TypeScript volstaat `number` met gehele waarden; Drizzle leest de `bigint`-kolommen
  in de modus `number`.
- **Uren**: geldende minuten (`coalesce(corrected_minutes, worked_minutes)`, veelvoud van 15) naar honderdsten van een uur:
  `minuten × 5 / 3` (15 min = 25 = 0,25 uur), altijd exact. Geen afronding van de uren (US-63 AC-5, klantvraag #53).
- **Lijnbedrag** (half-up op de cent): `lijn = ⌊(aantal_honderdsten × prijs_cent + 50) / 100⌋`. Prijzen en aantallen zijn
  in deze versie nooit negatief (kortingen komen met US-64); de functie weigert een negatieve invoer.
- **Totaal excl. btw** = som van de lijnbedragen van de niet-geschrapte lijnen. **Btw** = `⌊(totaal × 2100 + 5000) / 10000⌋`
  (21 % op het totaal, half-up). **Totaal incl. btw** = totaal + btw.
- **Prijs van de dag van het werk** (US-63 AC-8, A65): de prijsversie van het materiaal of het uurtarief met de grootste
  `valid_from` op of vóór de **dag van afmelden** (Belgische tijd, dezelfde helper als de export); bij twee versies met
  dezelfde datum de laatst bewaarde.
- **Geen verplaatsing, minimum of forfait** (US-63 AC-6): er zijn geen andere lijnen dan arbeid, materiaal en wat de
  backoffice toevoegt.
- **Probleem**: een lijn zonder prijs (ander materiaal zonder prijs, of geen uurtarief voor die dag), of ontbrekende
  klantgegevens (B6). Een prijs van € 0,00 is **geen** probleem (A91).

**Rekenvoorbeelden** (elk wordt een vaste unit test, met het criterium in de naam):

| #   | Bron                     | Lijnen                                                                                    | Excl. btw     | Btw 21 %                | Incl. btw |
| --- | ------------------------ | ----------------------------------------------------------------------------------------- | ------------- | ----------------------- | --------- |
| R1  | US-63 AC-1, AC-2         | Arbeid 1,5 uur × € 60,00 = € 90,00; Materiaal 2 stuks × € 12,50 = € 25,00                 | € 115,00      | € 24,15                 | € 139,15  |
| R2  | US-63 AC-4               | Arbeid 0,25 × € 55,55 = € 13,8875 → **€ 13,89**; 1,5 m × € 12,33 = € 18,495 → **€ 18,50** | € 32,39       | € 6,8019 → **€ 6,80**   | € 39,19   |
| R3  | Mockup V-1048 (na prijs) | Arbeid 0,75 × € 60,00 = € 45,00; 1,5 m × € 12,33 → € 18,50; 2 × € 4,20 = € 8,40           | € 71,90       | € 15,099 → **€ 15,10**  | € 87,00   |
| R4  | A85, A91                 | Arbeid 1 × € 60,00 = € 60,00; Wandbeugel 1 × € 0,00 = € 0,00 (garantie)                   | € 60,00       | € 12,60                 | € 72,60   |
| R5  | Mockup V-1044            | Arbeid 0,75 × € 60,00 = € 45,00; Reinigingsspray 1 × € 9,75                               | € 54,75       | € 11,4975 → **€ 11,50** | € 66,25   |
| R6  | US-63 AC-8               | Uurtarief € 60,00 vanaf 01/01 en € 65,00 vanaf 01/03; afgemeld 28/02, concept op 02/03    | prijs € 60,00 | —                       | —         |

In centen, R2: `⌊(25 × 5555 + 50)/100⌋ = ⌊138 925/100⌋ = 1389`; `⌊(150 × 1233 + 50)/100⌋ = 1850`; btw
`⌊(3239 × 2100 + 5000)/10 000⌋ = ⌊6 806 900/10 000⌋ = 680`.

### Wanneer worden prijzen opgehaald, herberekend en vastgezet (A65, A80)

1. **Maken** (run): lijnen uit de taak, met de prijzen van de dag van het werk.
2. **Herberekenen** zolang het voorstel Concept is, in **dezelfde transactie** als de oorzaak: uren gecorrigeerd
   (`correctHours`), materialen gecorrigeerd (`correctTaskMaterials`), prijs van ander materiaal ingevuld, een nieuwe
   prijsversie bewaard (`savePriceVersion`, voor concepten met een dag van het werk op of na `valid_from` en een lijn van dat
   prijsitem). Een lijn met een met de hand aangepaste prijs (`price_source = manual`) en extra lijnen blijven staan.
3. **Vastzetten** bij goedkeuren: lijnen, totalen en een kopie van de klantgegevens in de versie; vanaf dan weigert een
   databasetrigger elke wijziging aan die versie en haar lijnen.
4. **Nieuwe versie** bij terugzetten na aanleveren: kopie van de taakgegevens met de prijzen van de dag van het werk
   opnieuw opgehaald; extra lijnen en met de hand aangepaste prijzen van de vorige versie worden overgenomen (anders gaat werk
   van kantoor verloren), wat in de geschiedenis staat.

### Datamodel

Binnen ADR-0002: Drizzle-migraties, **RLS aan op elke nieuwe tabel in dezelfde migratie**, geen policies, enkel
server-code. Alle nieuwe migraties zijn **additief** (nieuwe tabellen, nieuwe kolommen die leeg mogen zijn); niets wordt
verwijderd of hernoemd.

```mermaid
erDiagram
    CUSTOMERS ||--o{ TASKS : "heeft"
    TASKS ||--o| TASK_COMPLETIONS : "afmelding"
    TASKS ||--o{ TASK_MATERIALS : "gebruikte materialen"
    PRICE_ITEMS ||--o{ PRICE_VERSIONS : "prijsversies"
    PRICE_ITEMS ||--o{ TASK_MATERIALS : "uit de lijst"
    CUSTOMERS ||--o{ INVOICE_PROPOSALS : "voor"
    INVOICE_PROPOSALS ||--|{ INVOICE_PROPOSAL_TASKS : "gebaseerd op"
    TASKS ||--o{ INVOICE_PROPOSAL_TASKS : "zit in"
    INVOICE_PROPOSALS ||--|{ INVOICE_PROPOSAL_VERSIONS : "versies"
    INVOICE_PROPOSAL_VERSIONS ||--|{ INVOICE_LINES : "lijnen"
    INVOICE_PROPOSALS ||--o{ INVOICE_PROPOSAL_EVENTS : "geschiedenis"
    INVOICE_EXPORTS ||--|{ INVOICE_EXPORT_ITEMS : "bevat"
    INVOICE_PROPOSAL_VERSIONS ||--o| INVOICE_EXPORT_ITEMS : "aangeleverd in"
    PROFILES ||--o{ INVOICING_RUNS : "opnieuw gestart door"

    CUSTOMERS {
        uuid id PK
        customer_kind customer_kind "nieuw, optioneel: private of business"
        text enterprise_number "nieuw, optioneel: 10 cijfers, enkel bij business"
        text billing_street "nieuw, optioneel"
        text billing_postal_code "nieuw, optioneel, 4 cijfers"
        text billing_city "nieuw, optioneel"
        text package_customer_number "nieuw, optioneel, max 50"
    }
    PRICE_ITEMS {
        uuid id PK
        price_item_kind kind "verplicht: labour of material"
        text description "verplicht, max 200"
        unit unit "verplicht: hour, piece, meter, kilogram; vast na aanmaken"
        text article_code "optioneel, max 50 (pakket)"
        boolean is_active "verplicht, standaard true"
        timestamptz created_at "verplicht"
        uuid created_by FK "verplicht, behalve op de rij Arbeid"
        timestamptz updated_at "verplicht (trigger)"
    }
    PRICE_VERSIONS {
        uuid id PK
        uuid price_item_id FK "verplicht"
        date valid_from "verplicht"
        integer unit_price_cents "verplicht, 0 tot 1000000"
        timestamptz created_at "verplicht, databaseklok"
        uuid created_by FK "verplicht"
    }
    TASK_MATERIALS {
        uuid id PK
        uuid task_id FK "verplicht"
        material_source source "verplicht: technician of backoffice"
        uuid price_item_id FK "optioneel: uit de lijst"
        text free_description "optioneel: ander materiaal, max 200"
        unit unit "verplicht (kopie van het item, of gekozen)"
        integer quantity_hundredths "verplicht, 1 tot 99999"
        integer free_unit_price_cents "optioneel: prijs ander materiaal, leeg = nog geen prijs"
        uuid entered_by FK "verplicht"
        timestamptz entered_at "verplicht"
        integer corrected_quantity_hundredths "optioneel"
        timestamptz removed_at "optioneel: geschrapt"
        text correction_reason "optioneel, max 500"
        uuid corrected_by FK "optioneel"
        timestamptz corrected_at "optioneel"
    }
    INVOICE_PROPOSALS {
        uuid id PK
        integer number UK "identity vanaf 1001, nooit hergebruikt"
        uuid customer_id FK "verplicht"
        proposal_status status "verplicht"
        integer current_version "verplicht, vanaf 1"
        text invoice_number "optioneel, max 50, bij invoiced en credited"
        text credit_note_number "optioneel, max 50, bij credited"
        text closing_reason "optioneel, max 500"
        timestamptz created_at "verplicht"
        timestamptz updated_at "verplicht (trigger, versie voor gelijktijdig werken)"
        uuid updated_by FK "optioneel (leeg = run)"
    }
    INVOICE_PROPOSAL_TASKS {
        uuid proposal_id FK "PK samen met task_id"
        uuid task_id FK "verplicht"
        boolean counts "verplicht; uniek per taak als true"
    }
    INVOICE_PROPOSAL_VERSIONS {
        uuid id PK
        uuid proposal_id FK "verplicht"
        integer version "verplicht, uniek per voorstel"
        bigint subtotal_cents "optioneel: enkel leeg als een lijn geen prijs heeft"
        bigint vat_cents "optioneel, idem"
        bigint total_cents "optioneel, idem"
        integer vat_rate_basis_points "verplicht, 2100"
        timestamptz approved_at "optioneel: vanaf dan vast"
        uuid approved_by FK "optioneel"
        text billing_name "kopie bij goedkeuren"
        customer_kind billing_kind "kopie"
        text billing_enterprise_number "kopie"
        text billing_street "kopie"
        text billing_postal_code "kopie"
        text billing_city "kopie"
        text billing_package_customer_number "kopie"
    }
    INVOICE_LINES {
        uuid id PK
        uuid version_id FK "verplicht"
        integer position "verplicht"
        line_kind kind "verplicht: labour, material, extra"
        uuid task_id FK "verplicht"
        uuid task_material_id FK "optioneel"
        uuid price_item_id FK "optioneel"
        text description "verplicht, max 200 (kopie)"
        integer quantity_hundredths "verplicht, 1 tot 99999"
        unit unit "verplicht"
        integer unit_price_cents "optioneel: leeg = nog geen prijs"
        price_source price_source "verplicht: list, manual, free, missing"
        text article_code "optioneel (kopie)"
        bigint line_amount_cents "optioneel: server, leeg zonder prijs"
        boolean is_removed "verplicht, standaard false"
    }
    INVOICE_PROPOSAL_EVENTS {
        uuid id PK
        uuid proposal_id FK "verplicht"
        integer version "verplicht"
        proposal_event action "verplicht"
        uuid actor_id FK "optioneel: leeg = dagelijkse run"
        timestamptz occurred_at "verplicht, databaseklok"
        text reason "optioneel, max 500"
        integer export_number "optioneel"
        text invoice_number "optioneel"
    }
    INVOICE_EXPORTS {
        uuid id PK
        integer number UK "identity vanaf 1"
        timestamptz created_at "verplicht"
        uuid created_by FK "verplicht"
    }
    INVOICE_EXPORT_ITEMS {
        uuid export_id FK "verplicht"
        uuid version_id FK "verplicht, uniek: een versie in hoogstens een bestand"
    }
    INVOICING_RUNS {
        uuid id PK
        run_trigger trigger "verplicht: schedule of manual"
        uuid started_by FK "optioneel: bij manual"
        timestamptz started_at "verplicht"
        timestamptz finished_at "optioneel"
        run_outcome outcome "verplicht: running, succeeded, failed"
        integer proposals_created "verplicht, standaard 0"
        date start_date "verplicht: de gebruikte startdatum (O-8)"
        text error_kind "optioneel, vaste waarden, geen gegevens"
    }
```

**Enums**: `customer_kind` (`private`, `business` → Particulier, Onderneming); `price_item_kind` (`labour`, `material`);
`unit` (`hour`, `piece`, `meter`, `kilogram` → uur, stuk(s), meter, kg); `material_source`; `line_kind` (`labour`,
`material`, `extra` → Arbeid, Materiaal, Extra); `price_source` (`list`, `manual`, `free`, `missing`); `proposal_status`
(`concept`, `approved`, `delivered`, `invoiced`, `credited`, `not_invoiced`, `replaced`, `deleted`); `proposal_event`
(`created`, `recalculated`, `line_added`, `line_changed`, `line_removed`, `line_restored`, `approved`,
`reverted_to_concept`, `delivered`, `confirmed_invoiced`, `returned_after_delivery`, `credited`, `not_invoiced`,
`replaced`, `deleted`); `run_trigger`; `run_outcome`. De Nederlandse labels staan op één plaats (`src/lib/invoicing/labels.ts`).

**Regels in de database**

- `price_items`: precies één rij met `kind = 'labour'` (uniek partieel index), en die heeft `unit = 'hour'`; een
  migratie maakt die rij aan ("Arbeid", zonder prijs). `unit` kan niet wijzigen (trigger). Die rij heeft geen
  `created_by`: bij de migratie is er nog geen gebruiker (gebouwd in BT-F02, #368).
- `price_versions` en `invoice_proposal_events`: enkel toevoegen; een trigger weigert `UPDATE` en `DELETE` (zoals
  `audit_events`, ADR-0007, met dezelfde eerlijke beperking: wie databasetoegang heeft, kan ze omzeilen).
- `unit_price_cents`, `free_unit_price_cents`, `unit_price_cents` van een lijn: `between 0 and 1000000`;
  `quantity_hundredths between 1 and 99999`. De grenzen staan ook in de Zod-schema's (`src/lib/invoicing/limits.ts`), de
  database is het vangnet.
- `task_materials`: precies één van `price_item_id` en `free_description`; `free_unit_price_cents` enkel bij
  `free_description`; correctievelden samen leeg of samen gevuld.
- `customers`: `enterprise_number` enkel bij `customer_kind = 'business'`, `~ '^[01][0-9]{9}$'`; facturatieadres: drie velden
  samen leeg of samen gevuld.
- `invoice_proposal_tasks`: **uniek partieel index `(task_id) where counts`**: een taak zit in hoogstens één meetellend
  voorstel, ook bij twee runs tegelijk (US-14 AC-6, US-66 AC-3). Een trigger op `invoice_proposals.status` houdt `counts`
  gelijk met de status (meetellend of niet), in dezelfde transactie.
- `invoice_proposal_versions`: uniek `(proposal_id, version)`. Een trigger weigert elke wijziging aan een versie met
  `approved_at` en aan haar lijnen (onveranderlijkheid, Bijlage B punt 5); enkel `approved_at` zetten en terugzetten
  naar concept (zelfde versie, US-67 AC-7, zolang ze in geen exportbestand zit) zijn toegelaten.
- `invoice_export_items`: uniek `version_id`: een voorstelversie zit in hoogstens één exportbestand (US-71 AC-6).
- `invoicing_runs`: uniek partieel index op `outcome where outcome = 'running'`: hoogstens één run tegelijk.
- `invoice_proposals.number` en `invoice_exports.number`: identity; gaten zijn geen probleem (het pakket nummert de
  facturen).
- **Indexen**: `task_materials(task_id)`, `price_versions(price_item_id, valid_from desc, created_at desc)`,
  `invoice_proposals(status, created_at)`, `invoice_proposals(customer_id)`, `invoice_proposal_tasks(task_id)`,
  `invoice_lines(version_id)`, `invoice_proposal_events(proposal_id, occurred_at)`, `invoicing_runs(started_at)`. De lijst F3
  filtert op de dag van het werk via de taak; die query komt in de volumetest (tech-stack, "Testen").

**Keuzes in het model**

- **Tarief en materiaal in één tabel** (`price_items` met `kind`): dezelfde prijsversies, dezelfde "geldig vanaf"-regel en
  dezelfde opzoekfunctie voor het uurtarief en voor materialen. De analyse noemt ze "tarief" en "materiaal"; in de schermen
  blijven het twee blokken.
- **Dag van het werk** wordt niet bewaard maar afgeleid uit `task_completions.completed_at` (Belgische dag), met dezelfde
  helper als de export (`src/lib/tasks/completion-period.ts`). Bij een offline afmelding (beslissing #266, offline US-47 AC-5,
  AC-6) zet het offline-ontwerp in `completed_at` het tijdstip van de gsm als de klokcontrole slaagt, anders het tijdstip van
  ontvangst (offline-ontwerp 7.2); de prijs en de startdatum volgen dus vanzelf, zonder extra kolom of tweede regel hier.
- **Eén voorstel per taak** (A70, bevestigd door de klant, 28/12/2026); de koppeltabel laat later bundelen toe (V74) zonder het model te wijzigen.
- **Prijs van ander materiaal bij de taak** (`free_unit_price_cents`), niet enkel in het voorstel: zo overleeft ze een
  nieuwe versie en ziet B3 ze ook.
- **Correcties van materialen**: zoals bij de uren blijft de laatste correctie bewaard, met wat de technieker invulde
  (`quantity_hundredths`) altijd zichtbaar (beslissing voor uren van 26/11/2026, hier overgenomen).
- **Geen exportbestand bewaard**: het bestand wordt bij elke download opnieuw opgebouwd uit vastliggende versies; het
  staat dus nergens als bestand op de server ("niet langer bewaard dan nodig", Bijlage A).
- **Bewaring** (A86, V77): niets in deze tabellen wordt in deze versie gewist. De opschoning van het auditlogboek
  (12 maanden, ADR-0007) raakt ze niet (US-74 AC-4). De klant bevestigde een bewaartermijn van 7 jaar (V77, A86,
  30/12/2026, #241). Een opschoning na 7 jaar komt later (ADR-0014); of er dan gewist of geanonimiseerd wordt (V15),
  kiest de klant bij de ingebruikname van die opschoning.

### Mappen en routes

```text
src/
  app/
    (invoicing)/                         # eigen routegroep: technieker krijgt notFound(), geen "niet voor jou"
      layout.tsx                         # backoffice-menubalk + tweede menu Facturatie; requireInvoicingAccess()
      invoicing/page.tsx                 # F2 Te factureren
      invoicing/run-actions.ts           # restartRun
      invoicing/proposals/page.tsx       # F3
      invoicing/proposals/[number]/page.tsx   # F4
      invoicing/proposals/line-actions.ts     # addLine, updateLine, removeLine, restoreLine, setLinePrice, setFreeMaterialPrice
      invoicing/proposals/status-actions.ts   # approveProposals, revertToConcept, markNotInvoiced, invoiceAnyway, deleteProposal
      invoicing/proposals/delivery-actions.ts # confirmInvoiced, returnDelivered, markCredited
      invoicing/exports/page.tsx         # F5 lijst + nieuw
      invoicing/exports/[number]/page.tsx    # F5 één bestand (na maken, opnieuw downloaden)
      invoicing/exports/[number]/file/route.ts  # GET: CSV (gestreamd)
      invoicing/exports/actions.ts       # createExport
      invoicing/prices/page.tsx          # F1
      invoicing/prices/actions.ts        # savePriceVersion, createMaterial, updateMaterial, deactivateMaterial, reactivateMaterial
    (backoffice)/tasks/materials-actions.ts   # correctTaskMaterials (B3)
    api/cron/daily-invoicing/route.ts    # GET: geplande start (ADR-0014), CRON_SECRET verplicht
    api/cron/daily-invoicing/health/route.ts  # GET: gezondheid van de run voor de bewaking (ADR-0014 M2), INVOICING_HEALTH_SECRET, enkel lezen
  lib/invoicing/
    money.ts            # centen, honderdsten, half-up, btw (pure, unit tests)
    calculate.ts        # lijnen en totalen van een voorstel uit taakgegevens en prijzen (pure)
    prices.ts           # prijs van de dag van het werk opzoeken
    problems.ts         # welke problemen blokkeren goedkeuren (pure)
    transitions.ts      # statusregels voorstel (pure)
    limits.ts           # grenzen A85 en Zod-schema's
    run.ts              # de dagelijkse run (service, zonder HTTP)
    export-csv.ts       # rijen naar CSV, hergebruikt src/lib/export/csv.ts
    enterprise-number.ts  # ondernemingsnummer normaliseren en controleren
    start-date.ts       # INVOICING_START_DATE lezen (server-only, Zod)
    labels.ts           # Nederlandse labels
```

- **Waarom een eigen routegroep**: de layout van `(backoffice)` toont aan een technieker "Deze pagina is niet voor jou
  bedoeld" in plaats van de pagina; dat kan voor facturatie niet (G4 vereist). De layout van `(invoicing)` hergebruikt de
  bestaande `AppHeader` van de backoffice (geen kopie). Elke `page.tsx` en `route.ts` roept zelf ook `requireInvoicingAccess()`
  aan (de bestaande guardtest op `requireRole`/`checkRoleAccess` moet de nieuwe groep meenemen).
- **Uitzonderingen in de guardtests** (`route-authorization.test.ts` en `audit-guard.test.ts`): de routes onder
  `src/app/api/cron/` hebben geen sessie en roepen dus geen `requireRole` aan. Ze staan op de uitzonderingenlijst met een
  motivatie, en de guardtest eist in hun plaats een aanroep van `verifyCronSecret(` (start) of `verifyHealthSecret(`
  (gezondheid) als eerste stap. Zo valt een nieuwe cron-route zonder controle op het geheim ook op.
- **Afhankelijkheden in één richting** (tech-stack, onderhoudbaarheid): component → Server Action → `src/lib/invoicing` →
  database. `src/lib/invoicing` importeert niets uit `src/app`.

### Server Actions en validatie

Elke actie volgt het bestaande patroon: `requireRole("backoffice")` (of `"technician"` voor afmelden), Zod op de server,
één transactie met `FOR UPDATE` op het voorstel, statuscontrole met `transitions.ts`, versiecontrole (`updated_at` van de
pagina, ADR-0003-patroon), voorwaardelijke update, regel in `invoice_proposal_events` en een gebeurtenis in `audit_events`
**in dezelfde transactie**, daarna `revalidatePath` en een resultaat met Nederlandse meldingen.

- **Geen bedragen uit de browser** (US-63 AC-7, Bijlage A): de schema's kennen enkel omschrijving, aantal, eenheid,
  eenheidsprijs, reden, factuurnummer, nummers en versies. Zoals de bestaande acties (bv. `readCreateTaskForm`) leest elke
  actie **enkel die velden, één voor één met `formData.get`**, en valideert ze daarna met Zod. Andere velden (`lineAmount`,
  `total`, `vat`) worden dus nooit gelezen: ze worden **genegeerd**, niet geweigerd (US-63 AC-7). Een test stuurt een
  formulier met een verkeerd totaal mee en bewijst dat de actie slaagt, dat het meegestuurde bedrag genegeerd wordt en dat
  het bewaarde bedrag dat van de server is (testnaam met "genegeerd").
- **Bedragen als tekst invoeren**: `"12,50"`, `"12.50"` en `"€ 12,50"` worden op de server naar centen omgezet
  (`parseEuroToCents`, in `money.ts`); meer dan 2 decimalen of een negatief getal is een fout. Nooit `parseFloat`.
- **`completeTask`** (bestaand) krijgt een lijst materialen (`priceItemId` + aantal, of omschrijving + eenheid + aantal; max.
  30); in dezelfde transactie: actieve materialen `FOR SHARE`, rijen in `task_materials`. De technieker stuurt nooit een prijs.
- **`approveProposals`** krijgt `<nummer>@<versie>`-paren (max. 50, zoals `markInvoiced`), vergrendelt ze **gesorteerd op
  nummer** (geen deadlock), controleert per voorstel problemen opnieuw onder het slot, en keurt goed wat mag; de rest wordt
  gemeld.
- **`createExport`**: in één transactie alle goedgekeurde voorstellen `FOR UPDATE` (gesorteerd), opnieuw de status, een rij
  in `invoice_exports`, de items (uniek per versie), status Aangeleverd, events en één auditregel
  `invoice_export_created`. Daarna `redirect` naar `/invoicing/exports/<nummer>?created=1`. Het downloaden zelf is een gewone
  **GET zonder neveneffect** op de status (enkel een auditregel), zodat opnieuw downloaden en het automatische downloaden
  hetzelfde pad volgen.
- **`confirmInvoiced`**: per voorstel (max. 50): voorstel Aangeleverd → Gefactureerd, factuurnummer, en de taken
  `FOR UPDATE` → Gefactureerd met `invoiced_by` en `invoiced_at` (databaseklok).
- **`markCredited`**: voorstel → Gecrediteerd (de trigger zet `counts = false`), taken → Afgewerkt, `invoiced_*` gewist.
- **Tekstvelden** (omschrijving, reden, nummers): `trim`, lengte, geen besturingstekens (`/[\u0000-\u001F\u007F]/`
  geweigerd, met de melding "Gebruik geen speciale tekens."), getoond als gewone tekst in React (geen HTML).

### De dagelijkse run (`src/lib/invoicing/run.ts`)

- **Wanneer**: één keer per dag, ook in het weekend (A66), na de werkdag. Voorstel: **20:00 Belgische winteruur** (cron
  `0 19 * * *` in UTC; in de zomer 21:00). Het uur is bevestigd door de klant, ook in het weekend (V80, O-3, 28/12/2026, #241). Hoe de start gebeurt: ADR-0014 (advies:
  Vercel Cron in `vercel.json`).
- **Wie mag starten**: enkel (1) de geplande start met het geheim `CRON_SECRET` in de header `Authorization: Bearer …`
  (server-only omgevingsvariabele, minstens 32 tekens, vergeleken met `crypto.timingSafeEqual` op een hash van beide
  waarden), of (2) een aangemelde backoffice-gebruiker via **Opnieuw starten** (Server Action `restartRun`). Het startadres
  `GET /api/cron/daily-invoicing` geeft zonder of met een fout geheim **401 zonder inhoud** en schrijft
  `invoicing_run_refused` in het auditlogboek, hoogstens één keer per uur (zoals de geweigerde "wachtwoord vergeten"-aanvragen,
  ADR-0007 aanvulling 3), zodat een aanvaller het logboek niet kan vullen (US-66 AC-9). Een aangemelde backoffice-gebruiker
  die het startadres opent, krijgt ook 401: met de hand starten kan enkel via de knop. De proxy laat dit adres door zonder
  sessie (geen redirect naar `/login`). Ontbreekt `CRON_SECRET`, dan weigert het adres altijd.
- **GET met een neveneffect** (bewuste uitzondering): elders verandert een GET nooit gegevens (zie het exportbestand). Het
  startadres is een GET omdat Vercel Cron enkel een GET stuurt. Dat is aanvaardbaar omdat het adres zonder het geheim niets
  doet, niet in een link of pagina staat (geen prefetch of klik), en de run idempotent is. Vercel Cron draait enkel op de
  **productie**-deployment, niet op previews; op een preview gebeurt dus niets vanzelf (testen via **Opnieuw starten**).
- **Gezondheidsadres** `GET /api/cron/daily-invoicing/health` (enkel bij ADR-0014 M2): leest de laatste rij van
  `invoicing_runs` en antwoordt `ok`, of een vaste foutcode (`failed`, `stuck`, `stale`), zonder gegevens. Het vraagt een
  **eigen geheim** `INVOICING_HEALTH_SECRET` dat enkel dit adres opent (niet `CRON_SECRET`: wie de bewaking kan lezen, mag de
  run niet kunnen starten). Zonder of met een fout geheim: 401 zonder inhoud.
- **Wat de run doet**:
  1. Niets als de startdatum ontbreekt (facturatie uit).
  2. Een rij in `invoicing_runs` met `outcome = running`. Bestaat er al een lopende run, dan stopt de nieuwe meteen ("loopt
     al"); een lopende run van meer dan 15 minuten oud geldt als vastgelopen, wordt op `failed` (`error_kind = stuck`) gezet
     en vervangen.
  3. **Startdatum controleren** (O-8): de run vergelijkt `INVOICING_START_DATE` met de **grootste `start_date` van de
     geslaagde runs** (`outcome = succeeded`); mislukte runs tellen niet mee, zodat een vervroegde datum nooit "goedgekeurd"
     raakt doordat een mislukte run ze bewaarde. Ligt de variabele vroeger, dan wordt de rij `failed` met
     `error_kind = start_date_moved_earlier`, maakt de run niets en stopt hij (stap 7). Gelijk of later: verder. Is er nog
     geen geslaagde run (de eerste run), dan valt er niets te vergelijken en gaat de run verder. Elke rij, ook een
     mislukte, bewaart in `start_date` de waarde van de variabele zoals ze bij die run stond; enkel geslaagde runs tellen
     mee bij de vergelijking.
  4. Alle **in aanmerking komende taken** opzoeken: status Afgewerkt, dag van afmelden op of na de startdatum, niet
     geannuleerd, in geen meetellend voorstel (US-66 AC-1, AC-2, AC-7, AC-8, AC-10; US-14 AC-6, AC-8). Er is dus geen
     "taken van vandaag": een gemiste dag wordt vanzelf ingehaald.
  5. Per taak, in een **eigen transactie**: taak `FOR SHARE`, opnieuw controleren, voorstel + koppeling (`counts = true`) +
     versie 1 + lijnen + event `created` + auditregel `invoice_proposal_created` (actor leeg). Botst het unieke index (een
     tweede run of een collega was sneller), dan wordt die taak overgeslagen zonder fout (US-66 AC-3). Een fout bij één taak
     stopt de run niet voor de andere; ze telt als fout.
  6. Een **tijdsbudget** van 50 seconden, onder de `maxDuration` van de route (route segment config van Next.js, die
     Vercel als tijdslimiet van de functie gebruikt; de grens per plan staat in de documentatie van Vercel): is het budget op, dan stopt de run
     netjes; de rest komt bij de volgende run of bij **Opnieuw starten**.
  7. Afsluiten: `finished_at`, aantal gemaakte voorstellen, `succeeded` of `failed` (met een vaste `error_kind`, nooit
     gegevens), auditregel `invoicing_run_finished` (US-74 AC-3). Bij `failed`: melding aan Jurgen (ADR-0014, O-1).
- **Nooit**: goedkeuren, aanleveren, bevestigen of iets aan een bestaand voorstel wijzigen (A67, US-66 AC-5).
- **Zichtbaar voor de backoffice** (US-66 AC-4, AC-6): F2 en de melding in B1 lezen de laatste rij van `invoicing_runs`:
  mislukt, vastgelopen of meer dan 26 uur geen geslaagde run (de planner kan een dag overslaan of niet opnieuw proberen,
  ADR-0014) geeft de rode melding met **Opnieuw starten**. Bij `start_date_moved_earlier` een eigen melding zonder die knop
  (zie F2), want opnieuw starten blijft mislukken tot Elmija de startdatum rechtzet.

### Het exportbestand (CSV-formaat, A81)

_Facturatie 3.13_: de klant bevestigde dat het algemene CSV-bestand goed is (V90, 30/12/2026, #241).
De klant maakt de facturen zelf in het programma, niet de boekhouder (V76). _Aanname: wie het bestand inleest
(de klant of de boekhouder), heeft de klant niet gezegd; het ontwerp hangt er niet van af._

Zelfde opbouw als de taakexport (basisontwerp B4, K3): **puntkomma**, **UTF-8 met BOM**, regels met **CRLF**, **decimale
komma**, een tekstcel tussen dubbele aanhalingstekens als ze `;`, `"` of een regeleinde bevat. Geen nieuwe dependency.
Bestandsnaam `factuurvoorstellen-<bestandsnummer>-<JJJJ-MM-DD>.csv` (datum van het maken, enkel uit gecontroleerde waarden),
`Content-Disposition: attachment`, `Cache-Control: no-store`. Gestreamd met `csvByteStream` (zoals #255); die functie en
`csvChunks` worden **generiek** gemaakt (een functie die een rij naar een regel omzet als parameter), zodat de taakexport en
dit bestand dezelfde code gebruiken in plaats van een kopie.

**Eén regel per factuurlijn** (geschrapte lijnen niet), in volgorde van voorstelnummer en lijn. Kolommen:

| #   | Kolom                   | Soort | Voorbeeld                | Opmerking                                                                              |
| --- | ----------------------- | ----- | ------------------------ | -------------------------------------------------------------------------------------- |
| 1   | Kenmerk                 | tekst | `V-1043-2`               | **Uniek kenmerk** van voorstel en versie (A83); samen met kolom 4 uniek per regel      |
| 2   | Voorstelnummer          | getal | `1043`                   | Zelfde nummer voor alle versies                                                        |
| 3   | Versie                  | getal | `2`                      | Hoger = vervangt de vorige versie (US-71 AC-10)                                        |
| 4   | Lijn                    | getal | `1`                      | Volgnummer binnen de versie                                                            |
| 5   | Taaknummer              | getal | `1062`                   |                                                                                        |
| 6   | Datum werk              | tekst | `05/01/2027`             | Dag van afmelden, `DD/MM/JJJJ` (zoals de taakexport)                                   |
| 7   | Klantnummer pakket      | tekst | `40213`                  | Tekst, zodat een voorloopnul blijft                                                    |
| 8   | Soort klant             | tekst | `Particulier`            | `Particulier` of `Onderneming`                                                         |
| 9   | Klant                   | tekst | `Fam. Proefmans`         | Kopie bij goedkeuren (A80)                                                             |
| 10  | Ondernemingsnummer      | tekst | `BE0000000295`           | Leeg bij een particulier                                                               |
| 11  | Straat en nummer        | tekst | `Voorbeeldstraat 7`      | Facturatieadres, anders klantadres                                                     |
| 12  | Postcode                | tekst | `2340`                   |                                                                                        |
| 13  | Gemeente                | tekst | `Beerse`                 |                                                                                        |
| 14  | Soort lijn              | tekst | `Arbeid`                 | `Arbeid`, `Materiaal`, `Extra`                                                         |
| 15  | Artikelcode             | tekst | `ARB-01`                 | Code van het pakket (US-62 AC-7), leeg als niet ingevuld                               |
| 16  | Omschrijving            | tekst | `Onderhoud (taak #1062)` | Arbeid: soort werk en taaknummer; materiaal: omschrijving; extra: zoals ingevuld       |
| 17  | Aantal                  | getal | `1,5`                    | Hoogstens 2 decimalen, zonder overbodige nullen                                        |
| 18  | Eenheid                 | tekst | `uur`                    | `uur`, `stuk`, `meter`, `kg`                                                           |
| 19  | Eenheidsprijs excl. btw | getal | `60,00`                  | Altijd 2 decimalen, zonder `€` en zonder scheiding van duizendtallen                   |
| 20  | Bedrag excl. btw        | getal | `90,00`                  | Lijnbedrag van de server                                                               |
| 21  | Btw-percentage          | getal | `21`                     | Altijd 21 (A82). **Geen btw-bedrag per lijn** en geen totalen (A84): het pakket rekent |

**Injectie** (US-71 AC-11, Bijlage A): elke **tekstcel** gaat door `csvTextCell` (bestaand: een `'` vooraan bij `=`, `+`,
`-`, `@`, tab of CR; aan te vullen met LF voor de zekerheid. Let op: `neutralizeFormula` is gedeeld, dus LF toevoegen
wijzigt ook de **taakexport** (B4); de tests van de taakexport worden mee aangepast). **Getallen** gaan door een aparte functie `csvNumberCell`
die enkel een geheel getal (centen of honderdsten) aanvaardt en het als `12,50` schrijft, **zonder** voorvoegsel; ze kan
dus nooit tekst van een gebruiker bevatten. Test: een omschrijving `=HYPERLINK("http://x";"klik")` wordt
`"'=HYPERLINK(""http://x"";""klik"")"`, en een bedrag blijft `18,50`.

**Opnieuw downloaden** (US-71 AC-9, A83): het bestand van exportbestand n bevat enkel de items waarvan het voorstel
**nog Aangeleverd** is **met dezelfde versie**. De pagina berekent vooraf welke weggelaten worden en waarom ("nu versie 2",
"gefactureerd", "teruggezet naar concept", "gecrediteerd"). Is niets meer over, dan geeft de route een 303 terug naar de
pagina met `?problem=empty` (vast pad, geen open redirect).

Een voorbeeldbestand met de gegevens van de mockups staat naast de mockups: `voorbeeld-factuurvoorstellen.csv`.

### Auditlogboek (ADR-0007, ongewijzigd)

Nieuwe gebeurtenissen in de TypeScript-unie, elk met een strikt Zod-schema, **enkel id's en vaste waarden** (geen bedragen,
redenen, namen of factuurnummers): `invoice_proposal_created`, `invoice_proposal_updated` (`changed`: `line_added`,
`line_changed`, `line_removed`, `recalculated`), `invoice_proposal_approved`, `invoice_proposal_reverted` (`from_status`,
`version`), `invoice_proposal_deleted`, `invoice_proposal_not_invoiced`, `invoice_proposal_replaced`,
`invoice_proposal_confirmed`, `invoice_proposal_credited`, `invoice_export_created` (`row_count`), `invoice_export_downloaded`
(`redownload`, `omitted_count`), `price_item_created`, `price_item_updated` (`changed_fields`), `price_item_deactivated`, `price_item_reactivated`,
`price_changed` (geen waarden), `task_materials_corrected`, `invoicing_run_finished` (`outcome`, `proposals_created`),
`invoicing_run_refused`. Nieuwe `object_type`-waarden: `invoice_proposal`, `invoice_export`, `price_item`, `invoicing_run`.
`task_completed` krijgt `material_count`. De guardtest (`audit-guard.test.ts`) dwingt af dat elke nieuwe actie logt. Dit is
gewoon onderhoud van ADR-0007, geen afwijking: de redenen, oude en nieuwe prijzen staan in de gewone gegevens (A86).

### Row Level Security

RLS aan op `price_items`, `price_versions`, `task_materials`, `invoice_proposals`, `invoice_proposal_tasks`,
`invoice_proposal_versions`, `invoice_lines`, `invoice_proposal_events`, `invoice_exports`, `invoice_export_items` en
`invoicing_runs`, in de migratie die ze aanmaakt, zonder policies. De bestaande test `src/db/rls.db.test.ts` vangt een
vergeten tabel op.

### Prijzen nooit bij de technieker (A72)

- De pagina's en Server Actions van de technieker lezen `task_materials` en `price_items` met een **eigen leesfunctie** die
  enkel omschrijving, eenheid en aantal selecteert (geen `select *`). De zoekfunctie van T3 (`searchMaterialsForCompletion`,
  `requireRole("technician")`) geeft enkel id, omschrijving en eenheid van actieve materialen.
- Test: de HTML en de RSC-gegevens van T2 en T3 bevatten geen `€`, geen `unit_price` en geen bedrag (e2e, met een
  materiaal met een herkenbare prijs).
- Offline (beslissing #266, A57): de materiaallijst die op de gsm bewaard wordt, komt uit dezelfde leesfunctie (enkel id,
  omschrijving en eenheid van actieve materialen); ook IndexedDB bevat dus geen prijs (offline-ontwerp 6.4, BT-O18).

### Samenhang met andere epics

- **Offline (#250, K-O3 in #258; beslist door Jurgen in #266, alle drie optie a)**: afmelden zonder verbinding (US-44) neemt
  de materialen mee in wat de gsm bewaart en later doorstuurt, in dezelfde afmelding als uren en notities, en de
  materiaallijst (zonder prijzen) is offline te zoeken (offline US-44 AC-9, AC-10, A57). De twee regels van O-9 zijn
  **beslist** en uitgewerkt in het offline-ontwerp (offline 3.12, #348):
  1. **Uitgeschakeld materiaal**: bevat een offline afmelding een materiaal dat intussen uitgeschakeld is, dan wordt de
     **hele afmelding** een **geweigerde afmelding** (offline US-46 AC-12), met uren, notities en alle materialen, en kantoor
     beslist, zoals bij de andere offline conflicten. Online blijft de melding uit hoofdstuk 3 (de technieker kiest opnieuw).
     Wat kantoor bij het overnemen met het uitgeschakelde materiaal doet, is **beslist door Jurgen (30/12/2026, #363,
     K-O9)**: per uitgeschakeld materiaal kiest kantoor **Overnemen als ander materiaal** (de standaard, zonder prijs) of
     **Niet overnemen**. Details in het offline-ontwerp.
  2. **Welke dag telt**: de dag van het werk (dag van afmelden) bepaalt de prijs (A65, US-63 AC-8) en of de taak op of na
     de startdatum valt (A87). Bij een offline afmelding geldt de dag van de gsm **enkel** als het tijdstip de controle van
     offline A50/A56 doorstaat (marge van 5 minuten, niet later dan ontvangst, niet vroeger dan oppikken); anders geldt de
     **dag van ontvangst** (offline US-47 AC-5, AC-6). Zo kan een verkeerd ingestelde gsm geen oudere prijs of een dag vóór
     de startdatum afdwingen. De dag staat in `task_completions.completed_at` ("Dag van het werk" hierboven).
     Dit ontwerp gaat voor het overige uit van afmelden met verbinding; de offline schermen en bouwtaken staan in het
     offline-ontwerp (T3 offline 5.4, B3 5.11, BT-O11, BT-O12, BT-O15, BT-O18).
- **Kalender (#249)**: geen raakvlak, behalve de menubalk (nieuw item Facturatie naast een eventuele Kalender).

### Dependencies

**Geen nieuwe dependency.** CSV, bedragen, datums en het ondernemingsnummer met de standaardbibliotheek; de planner via
`vercel.json` (ADR-0004 laat Vercel-configuratie in `vercel.json` toe; geen `@vercel/*`-pakket). Enkel de melding per e-mail
kan een nieuwe leverancier of dependency vragen (ADR-0014, O-1).

---

## 7. Opdeling in bouwtaken

Elke bouwtaak = één branch en één pull request, met tests, lint, typecheck en tests groen, en de criteria die ze afdekt met
hun id in de testnaam (de markering Gepland verdwijnt in die PR). Volgorde is bindend tenzij anders vermeld. Prioriteit:
alle taken `prio: must`, behalve BT-F15 (`prio: must`, maar kan na BT-F13).

| #      | Bouwtaak                                          | Inhoud                                                                                                                                                                                                                                                                                                                                                                                                               | Stories en criteria                                                                                                                                                                                                         | Bewijs                                                                                                                                                                                                                                                                                                                                        | Hangt af van             |
| ------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| BT-F01 | Rekenregels                                       | `money.ts` (centen, honderdsten, half-up, btw, `parseEuroToCents`), `calculate.ts`, `problems.ts`, `limits.ts` (pure), met de rekenvoorbeelden R1 tot R5 als vaste tests                                                                                                                                                                                                                                             | US-63 AC-1, AC-2, AC-3, AC-4, AC-5, AC-6                                                                                                                                                                                    | Unit                                                                                                                                                                                                                                                                                                                                          | —                        |
| BT-F02 | Prijzen: datamodel en facturatiegroep             | Migratie `price_items` (met de rij Arbeid), `price_versions` (trigger: enkel toevoegen), enums, RLS; `prices.ts` (prijs van de dag); routegroep `(invoicing)` met layout, menu-item Facturatie, tweede menu, `requireInvoicingAccess()` (technieker → `notFound()`), guardtest uitgebreid; `start-date.ts` (`INVOICING_START_DATE`) en README-checklist                                                              | US-62 AC-6; US-67 AC-11 (basis voor alle F-schermen); US-63 AC-8 (opzoekregel)                                                                                                                                              | Unit (opzoekregel, startdatum), databasetest (RLS, trigger), e2e (technieker → G4 op elk adres)                                                                                                                                                                                                                                               | BT-F01                   |
| BT-F03 | Scherm Prijzen (F1)                               | Uurtarief en materialen: lijst, zoeken, tabs, toevoegen, bewerken (eenheid vast), prijs wijzigen met "geldig vanaf", waarschuwing bij uurtarief € 0,00, prijsgeschiedenis, uitschakelen; acties met audit                                                                                                                                                                                                            | US-62 AC-1, AC-2, AC-3, AC-4, AC-7, AC-8, AC-9; US-74 AC-2                                                                                                                                                                  | Unit (Zod), action-tests (rol, grenzen), e2e + axe (F1, dialogen)                                                                                                                                                                                                                                                                             | BT-F02                   |
| BT-F04 | Facturatiegegevens van de klant (B6)              | Migratie `customers` (nieuwe kolommen, checks), `enterprise-number.ts`, blok Facturatie in B6, `customerSchema` uitgebreid, audit `customer_updated` met veldnamen                                                                                                                                                                                                                                                   | US-65 AC-1, AC-4; AC-7 (gebouwd in PR #402; Gepland vervalt zodra een test het id draagt, opvolgpunt); AC-2 en AC-6 (enkel de opslag)                                                                                       | Unit (mod 97, normaliseren), action-tests, e2e + axe (B6)                                                                                                                                                                                                                                                                                     | BT-F02                   |
| BT-F05 | Materialen bij het afmelden (T3, T2)              | Migratie `task_materials`; T3 blok Materialen met dialoog (zoeken, aantal, ander materiaal); `searchMaterialsForCompletion`; `completeTask` uitgebreid (max. 30, actieve materialen `FOR SHARE`); T2 en T1 enkel lezen; geen prijs in HTML of data                                                                                                                                                                   | US-05 AC-7; US-60 AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7                                                                                                                                                                  | Unit (Zod), action-tests (andermans taak, uitgeschakeld materiaal), e2e op gsm-viewport + axe, e2e "geen prijs in HTML"                                                                                                                                                                                                                       | BT-F02                   |
| BT-F06 | Voorstellen: datamodel                            | Migraties `invoice_proposals`, `invoice_proposal_tasks` (uniek partieel index, trigger `counts`), versies, lijnen (trigger onveranderlijk), events (enkel toevoegen), exports, items, runs; enums; RLS; `transitions.ts`; leesfuncties                                                                                                                                                                               | US-14 AC-6 (databaseregel); US-74 AC-1 (geschiedenis), AC-4                                                                                                                                                                 | Unit (overgangen), databasetests (uniek index met twee verbindingen, triggers, opschoning auditlogboek raakt niets)                                                                                                                                                                                                                           | BT-F01                   |
| BT-F07 | Dagelijkse run                                    | `run.ts`; route `GET /api/cron/daily-invoicing` (geheim, 401, auditregel 1×/uur, proxy laat door); `vercel.json` met `crons` (na ADR-0014); `restartRun`; `invoicing_runs`; tijdsbudget; README (`CRON_SECRET`)                                                                                                                                                                                                      | US-66 AC-1, AC-2, AC-3, AC-5, AC-7, AC-8, AC-9, AC-10; US-14 AC-6, AC-8; US-61 AC-3 (concept met probleem); US-63 AC-8; US-65 AC-5 (concept met probleem); US-74 AC-3; US-65 AC-2 (het facturatieadres telt in het concept) | Unit (selectie), databasetests (twee runs tegelijk, gemiste dag, startdatum, geannuleerd, Niet factureren, Vervangen, Gecrediteerd), route-tests (geen/fout geheim, technieker); databasetests startdatum: vervroegen → run `failed` (`start_date_moved_earlier`) en niets gemaakt, opnieuw vervroegen → weer `failed`, later zetten → slaagt | BT-F05, BT-F06, ADR-0014 |
| BT-F08 | Te factureren (F2) en voorstel lezen (F4)         | F2 met tellers, drie delen, runstatus en **Opnieuw starten**; F4 enkel lezen (lijnen, totalen, problemen, klant, versies, geschiedenis); melding in B1                                                                                                                                                                                                                                                               | US-66 AC-4, AC-6 (scherm en knop); US-67 AC-1; US-72 AC-2; US-76 AC-6                                                                                                                                                       | Action-tests, e2e + axe (F2, F4, B1-melding, lege toestand, mislukte run)                                                                                                                                                                                                                                                                     | BT-F07                   |
| BT-F09 | Concept aanpassen en herberekenen                 | `line-actions.ts`; herberekenen bij `correctHours`, bij `savePriceVersion` (aantal herberekende concepten) en bij prijs van ander materiaal; melding "uren gewijzigd" in F4                                                                                                                                                                                                                                          | US-67 AC-2, AC-8; US-63 AC-7; US-61 AC-5 (prijs); US-62 AC-5; US-12 AC-4, AC-6                                                                                                                                              | Unit, action-tests (bedrag uit de browser genegeerd, grenzen, handmatige prijs blijft), e2e + axe (dialogen)                                                                                                                                                                                                                                  | BT-F08, BT-F03           |
| BT-F10 | Goedkeuren en afsluiten van concepten             | `status-actions.ts`: goedkeuren (één en meerdere, per voorstel), terug naar concept (zelfde versie), niet factureren, toch factureren (Vervangen), verwijderen; problemen blokkeren; klantgegevens vastzetten                                                                                                                                                                                                        | US-67 AC-3, AC-4, AC-5, AC-6, AC-7, AC-9, AC-10; US-61 AC-3 (blokkeert); US-65 AC-5 (blokkeert); US-76 AC-7 (deel); US-65 AC-2, AC-6 (kopie bij goedkeuren)                                                                 | Unit (overgangen), action-tests (gelijktijdig goedkeuren, server weigert), databasetest (vaste versie), e2e + axe                                                                                                                                                                                                                             | BT-F09                   |
| BT-F11 | Materialen corrigeren in B3 en vergrendeling      | `correctTaskMaterials` (toevoegen, aantal, schrappen, met reden); blokken Materialen en Factuurvoorstel in B3; `correctHours` weigert bij vastliggend voorstel met de uitleg                                                                                                                                                                                                                                         | US-61 AC-1, AC-2, AC-4, AC-5 (aantal); US-12 AC-5                                                                                                                                                                           | Action-tests, e2e + axe (B3)                                                                                                                                                                                                                                                                                                                  | BT-F10                   |
| BT-F12 | Exportbestand (F5)                                | `createExport`, F5 (nieuw, lijst, één bestand, automatisch downloaden), route `…/file` (CSV, gestreamd, technieker 404), `export-csv.ts` met `csvNumberCell`; opnieuw downloaden met waarschuwing; voorbeeldbestand als testfixture (UTF-8 met BOM, regeleinden **CRLF**, zoals `CSV_LINE_BREAK`); `csvChunks`/`csvByteStream` generiek maken; LF in `neutralizeFormula` (raakt ook de taakexport)                   | US-71 AC-2, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11; US-65 AC-2, AC-6 (in het bestand; de markering Gepland vervalt hier); US-60 AC-2 (in het bestand; de markering Gepland vervalt hier)                                | Unit (kolommen, decimale komma, injectie), action-tests (twee tegelijk), route-tests (technieker, opnieuw), e2e + axe                                                                                                                                                                                                                         | BT-F10                   |
| BT-F13 | Bevestigen, terugzetten na aanleveren, crediteren | `delivery-actions.ts`: gefactureerd in het pakket (één en meerdere, factuurnummer), terug naar concept met nieuwe versie, gecrediteerd; taken naar Gefactureerd en terug; B3 toont factuurnummer en link                                                                                                                                                                                                             | US-76 AC-2, AC-3, AC-5, AC-7, AC-8; US-14 AC-4, AC-5                                                                                                                                                                        | Unit, action-tests, databasetests (versie +1, vorige versie onveranderd), e2e + axe                                                                                                                                                                                                                                                           | BT-F12                   |
| BT-F14 | Bestaande schermen: markeren en klant             | B1 tab Afgewerkt (niet aan te vinken + tekst), `markInvoiced` weigert, `unmarkInvoiced` weigert taken via voorstel; B3 knoppen; B4 tekst; B6 voorstellen van de klant                                                                                                                                                                                                                                                | US-14 AC-7, AC-8; US-72 AC-3; US-13 (tekst)                                                                                                                                                                                 | Action-tests (rechtstreeks verzoek geweigerd), e2e + axe (B1, B6)                                                                                                                                                                                                                                                                             | BT-F13                   |
| BT-F15 | Lijst voorstellen (F3)                            | Filters (periode, klant, status), paginering, query in de volumetest                                                                                                                                                                                                                                                                                                                                                 | US-72 AC-1                                                                                                                                                                                                                  | Unit (Zod filters), e2e + axe, volumetest                                                                                                                                                                                                                                                                                                     | BT-F08                   |
| BT-F16 | Melding aan Jurgen bij een mislukte run           | Volgens de keuze in ADR-0014. Bij M2: route `GET /api/cron/daily-invoicing/health` (eigen geheim `INVOICING_HEALTH_SECRET`, enkel lezen, antwoord `ok` of een vaste foutcode, 401 zonder geheim), de geplande workflow in GitHub Actions (CI-wijziging: goedkeuring Jurgen) en de README; daarna de zin "Elmija is verwittigd." in F2. Bij M1: e-mail via de K6-dienst. **Wacht op de beslissing van Jurgen** (O-1). | US-66 AC-6 (melding aan Jurgen)                                                                                                                                                                                             | Volgens de keuze (unit + een test die een mislukte run nabootst)                                                                                                                                                                                                                                                                              | BT-F07, ADR-0014         |
| BT-F17 | End-to-end facturatiestroom en audit              | Playwright: afmelden met materialen (gsm) → run → nakijken → prijs invullen → goedkeuren → exportbestand (inhoud gecontroleerd) → bevestigen → taak Gefactureerd; tweede stroom: terugzetten (versie 2) en opnieuw downloaden van het oude bestand met waarschuwing; derde: crediteren → nieuw voorstel. Controle dat `audit_events` geen bedragen of vrije tekst bevat                                              | Alle Must-criteria van de epic, samen                                                                                                                                                                                       | E2E, privacytest auditlogboek                                                                                                                                                                                                                                                                                                                 | BT-F01 t.e.m. BT-F15     |

Totaal: **17 bouwtaken**. Na BT-F13 is de volledige stroom bruikbaar; BT-F14 en BT-F15 maken ze af. BT-F16 kan pas na de
keuze in ADR-0014; tot dan ziet de backoffice een mislukte run in F2 en B1, maar krijgt Jurgen geen e-mail.

**Na de bouw**: facturatie is een grote wijziging; een **beveiligingsaudit** door de security-auditor is nodig (Bijlage A
van de analyse, CLAUDE.md).

---

## 8. Traceerbaarheid

### Nieuwe stories (US-60 tot US-76)

| Criterium   | Kort                                                         | Scherm(en) | Bouwtaak(en)                                     | Bewijs                                    |
| ----------- | ------------------------------------------------------------ | ---------- | ------------------------------------------------ | ----------------------------------------- |
| US-60 AC-1  | Materiaal zoeken, kiezen, aantal                             | T3         | BT-F05                                           | e2e (gsm)                                 |
| US-60 AC-2  | Ander materiaal, ≤ 200 tekens, onbetrouwbare tekst           | T3, F4, F5 | BT-F05, BT-F07, BT-F09, BT-F12 (Gepland vervalt) | unit, e2e                                 |
| US-60 AC-3  | Afmelden zonder materialen                                   | T3         | BT-F05                                           | e2e                                       |
| US-60 AC-4  | Grenzen op aantal, ook op de server                          | T3         | BT-F05                                           | unit, action-test                         |
| US-60 AC-5  | Technieker ziet geen prijzen                                 | T3, T2     | BT-F05                                           | e2e (HTML en data)                        |
| US-60 AC-6  | Zoeken met enkele letters, grote knoppen op gsm              | T3         | BT-F05                                           | e2e (gsm) + axe                           |
| US-60 AC-7  | Afgemelde materialen enkel lezen                             | T2         | BT-F05                                           | e2e                                       |
| US-61 AC-1  | Materialen met prijs en bedrag in B3                         | B3         | BT-F11                                           | e2e + axe                                 |
| US-61 AC-2  | Corrigeren met reden; origineel zichtbaar                    | B3         | BT-F11                                           | action-test, e2e                          |
| US-61 AC-3  | Ander materiaal zonder prijs: concept, niet goed te keuren   | F2, F4     | BT-F07, BT-F09, BT-F10                           | databasetest, action-test                 |
| US-61 AC-4  | Niet wijzigen bij vastliggend voorstel                       | B3         | BT-F11                                           | action-test                               |
| US-61 AC-5  | Grenzen prijs en aantal; € 0,00 mag                          | F4, B3     | BT-F09, BT-F11                                   | unit, action-test                         |
| US-62 AC-1  | Uurtarief met geldig vanaf                                   | F1         | BT-F03                                           | action-test, e2e                          |
| US-62 AC-2  | Materiaal toevoegen, kiesbaar bij afmelden                   | F1, T3     | BT-F03, BT-F05                                   | e2e                                       |
| US-62 AC-3  | Uitschakelen: niet meer kiesbaar, blijft op oude taken       | F1, T3, B3 | BT-F03                                           | e2e                                       |
| US-62 AC-4  | Nieuwe prijsversie; vaste voorstellen onveranderd            | F1         | BT-F03                                           | databasetest                              |
| US-62 AC-5  | Concepten herberekend, aantal getoond; handprijs blijft      | F1, F4     | BT-F09                                           | action-test                               |
| US-62 AC-6  | Technieker: niet gevonden                                    | G4         | BT-F02                                           | e2e                                       |
| US-62 AC-7  | Artikelcode van het pakket                                   | F1, F5     | BT-F03, BT-F12                                   | e2e, unit (CSV)                           |
| US-62 AC-8  | Grenzen op prijzen; € 0,00 mag                               | F1         | BT-F03                                           | unit, action-test                         |
| US-62 AC-9  | Waarschuwing bij uurtarief € 0,00                            | F1         | BT-F03                                           | e2e + axe                                 |
| US-63 AC-1  | Twee lijnen, € 115,00 (R1)                                   | F4         | BT-F01                                           | unit                                      |
| US-63 AC-2  | 21 % btw: € 24,15, € 139,15 (R1)                             | F4         | BT-F01                                           | unit                                      |
| US-63 AC-3  | Altijd 21 %, geen keuze                                      | F4         | BT-F01                                           | unit                                      |
| US-63 AC-4  | Afronding half-up (R2)                                       | F4         | BT-F01                                           | unit                                      |
| US-63 AC-5  | Uren zonder afronding                                        | F4         | BT-F01                                           | unit                                      |
| US-63 AC-6  | Geen verplaatsing                                            | F4         | BT-F01                                           | unit                                      |
| US-63 AC-7  | Geen bedragen uit de browser                                 | F4, B3, T3 | BT-F09                                           | action-test                               |
| US-63 AC-8  | Prijs van de dag van het werk (R6)                           | F4         | BT-F02, BT-F07                                   | unit, databasetest                        |
| US-65 AC-1  | Particulier of onderneming, ondernemingsnummer               | B6         | BT-F04                                           | e2e                                       |
| US-65 AC-2  | Apart facturatieadres; altijd de klant van de taak           | B6, F4, F5 | BT-F04, BT-F07, BT-F10, BT-F12                   | e2e, unit (CSV)                           |
| US-65 AC-4  | Verkeerd ondernemingsnummer geweigerd                        | B6         | BT-F04                                           | unit, action-test                         |
| US-65 AC-5  | Soort, volledig adres of ond.nr. ontbreekt: probleem         | F2, F4     | BT-F07, BT-F10                                   | databasetest, action-test                 |
| US-65 AC-6  | Klantnummer in het pakket, niet verplicht                    | B6, F5     | BT-F04, BT-F10, BT-F12                           | e2e, unit (CSV)                           |
| US-65 AC-7  | Vakje aan: straat, postcode, gemeente verplicht; geen hulp   | B6         | BT-F04 (gebouwd, PR #402)                        | unit (Zod), action-test, e2e; opvolgpunt  |
| US-66 AC-1  | Eén concept per taak, nummer, versie 1                       | F2         | BT-F07                                           | databasetest                              |
| US-66 AC-2  | Gemiste dag ingehaald, geen dubbels                          | —          | BT-F07                                           | databasetest                              |
| US-66 AC-3  | Twee runs op één dag, geen dubbels                           | —          | BT-F07                                           | databasetest (twee verbindingen)          |
| US-66 AC-4  | Aantallen bij aanmelden                                      | B1, F2     | BT-F08                                           | e2e                                       |
| US-66 AC-5  | Niets aangeleverd door de run                                | —          | BT-F07                                           | databasetest                              |
| US-66 AC-6  | Mislukte run zichtbaar, opnieuw starten, melding Jurgen      | F2, B1     | BT-F07, BT-F08, BT-F16                           | action-test, e2e; BT-F16 volgens ADR-0014 |
| US-66 AC-7  | Na het tijdstip afgemeld: volgende dag                       | —          | BT-F07                                           | databasetest                              |
| US-66 AC-8  | Vóór startdatum, geannuleerd, Niet factureren: geen voorstel | —          | BT-F07                                           | databasetest                              |
| US-66 AC-9  | Start zonder geheim geweigerd en vastgelegd                  | —          | BT-F07                                           | route-test                                |
| US-66 AC-10 | Na Vervangen of Gecrediteerd: nieuw concept                  | —          | BT-F07                                           | databasetest                              |
| US-67 AC-1  | Overzicht Te factureren                                      | F2         | BT-F08                                           | e2e + axe                                 |
| US-67 AC-2  | Lijn toevoegen, wijzigen, schrappen; server rekent           | F4         | BT-F09                                           | action-test, e2e                          |
| US-67 AC-3  | Goedkeuren, geen factuurnummer                               | F4         | BT-F10                                           | action-test, e2e                          |
| US-67 AC-4  | Goedkeuren met probleem geweigerd                            | F4, F2     | BT-F10                                           | action-test                               |
| US-67 AC-5  | Niet factureren met reden                                    | F4         | BT-F10                                           | action-test, e2e                          |
| US-67 AC-6  | Meerdere goedkeuren                                          | F2         | BT-F10                                           | action-test, e2e                          |
| US-67 AC-7  | Terug naar concept, zelfde versie                            | F4         | BT-F10                                           | action-test                               |
| US-67 AC-8  | Grenzen in een concept                                       | F4         | BT-F09                                           | unit, action-test                         |
| US-67 AC-9  | Concept verwijderen, nummer niet hergebruikt                 | F4         | BT-F10                                           | databasetest                              |
| US-67 AC-10 | Toch factureren → Vervangen                                  | F4         | BT-F10                                           | action-test                               |
| US-67 AC-11 | Technieker: niet gevonden                                    | G4         | BT-F02 (en elke F-taak)                          | e2e                                       |
| US-71 AC-2  | Inhoud van het bestand, status Aangeleverd                   | F5         | BT-F12                                           | unit (CSV), e2e                           |
| US-71 AC-5  | Formaat: één regel per lijn, geen btw per lijn               | F5         | BT-F12                                           | unit                                      |
| US-71 AC-6  | Aangeleverd zit niet in een nieuw bestand                    | F5         | BT-F12                                           | databasetest, action-test                 |
| US-71 AC-7  | Niets aan te leveren                                         | F5         | BT-F12                                           | e2e                                       |
| US-71 AC-8  | Technieker: geen bestand                                     | F5 (route) | BT-F12                                           | route-test                                |
| US-71 AC-9  | Oud bestand opnieuw: weggelaten met waarschuwing             | F5         | BT-F12                                           | databasetest, e2e                         |
| US-71 AC-10 | Zelfde nummer, hogere versie                                 | F5         | BT-F12, BT-F13                                   | unit, e2e                                 |
| US-71 AC-11 | Injectie: enkel tekstcellen                                  | F5         | BT-F12                                           | unit                                      |
| US-72 AC-1  | Filteren op periode, klant, status                           | F3         | BT-F15                                           | e2e + axe, volumetest                     |
| US-72 AC-2  | Lijnen, taken, vroegere versies, geschiedenis                | F4         | BT-F08                                           | e2e                                       |
| US-72 AC-3  | Voorstellen bij de klant                                     | B6         | BT-F14                                           | e2e                                       |
| US-74 AC-1  | Geschiedenis en auditregel per handeling                     | F4         | BT-F06, BT-F09, BT-F10, BT-F12, BT-F13           | action-tests, privacytest                 |
| US-74 AC-2  | Prijsversies terug te vinden                                 | F1         | BT-F03                                           | databasetest, e2e                         |
| US-74 AC-3  | Run vastgelegd                                               | F2         | BT-F07                                           | databasetest                              |
| US-74 AC-4  | Opschoning auditlogboek raakt geschiedenis niet              | —          | BT-F06                                           | databasetest                              |
| US-76 AC-2  | Gefactureerd in het pakket, met factuurnummer                | F2, F4     | BT-F13                                           | action-test, e2e                          |
| US-76 AC-3  | Terug naar concept na aanleveren, versie + 1                 | F4         | BT-F13                                           | databasetest, e2e                         |
| US-76 AC-5  | Gecrediteerd, taken vrij                                     | F4         | BT-F13                                           | action-test                               |
| US-76 AC-6  | Wacht op bevestiging                                         | F2         | BT-F08                                           | unit (grens), e2e                         |
| US-76 AC-7  | Afgesloten voorstel niet te wijzigen                         | F4         | BT-F10, BT-F13                                   | action-test, databasetest                 |
| US-76 AC-8  | Bevestigen of crediteren enkel in de juiste status           | F4         | BT-F13                                           | action-test                               |

Niet in deze versie: US-64 (Could, later), US-75 (Could, buiten scope). Vervallen: US-68, US-69, US-70, US-73 en de vervallen
criteria (US-65 AC-3, US-71 AC-1, AC-3, AC-4, US-76 AC-1, AC-4).

### Gewijzigde bestaande stories

| Criterium  | Kort                                                     | Scherm(en) | Bouwtaak(en)   | Bewijs                    |
| ---------- | -------------------------------------------------------- | ---------- | -------------- | ------------------------- |
| US-05 AC-7 | Deel Materialen bij het afmelden, geen prijzen           | T3         | BT-F05         | e2e (gsm)                 |
| US-12 AC-4 | Correctie herberekent het concept, zichtbaar in voorstel | B3, F4     | BT-F09         | action-test, e2e          |
| US-12 AC-5 | Geen correctie bij vastliggend voorstel, met uitleg      | B3         | BT-F11         | action-test, e2e          |
| US-12 AC-6 | Enkel uren en reden naar de server                       | B3         | BT-F09         | action-test               |
| US-13      | Prioriteit Should, ongewijzigd; enkel tekst in B4        | B4         | BT-F14         | (bestaande tests)         |
| US-14 AC-4 | Gefactureerd via voorstel: factuurnummer en link         | B3         | BT-F13         | e2e                       |
| US-14 AC-5 | Na Gecrediteerd terug Afgewerkt; geen losse knop         | B3, F4     | BT-F13         | action-test               |
| US-14 AC-6 | Niet in een tweede meetellend voorstel                   | —          | BT-F06, BT-F07 | databasetest              |
| US-14 AC-7 | Niet met de hand te markeren, ook niet rechtstreeks      | B1, B3     | BT-F14         | action-test, e2e          |
| US-14 AC-8 | Geannuleerd: nooit in een voorstel, niet te markeren     | B1         | BT-F07, BT-F14 | databasetest, action-test |

**US-65 AC-7** (nieuw in 3.13, Gepland #251) is al gebouwd in BT-F04 (PR #402), maar nog geen test draagt het id. De
markering Gepland vervalt in de PR die een bestaande test het id geeft (opvolgpunt, aan te maken door de hoofdsessie).

Alle Must-criteria van de epic zijn gedekt. Eén deel is afhankelijk van een beslissing: de e-mail aan Jurgen in US-66 AC-6
(BT-F16, ADR-0014).

---

## 9. Voorstellen (niet in de analyse, ter beslissing)

| #    | Voorstel                                                                                                                                                                  | Waarom                                                                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| P-F1 | **"Markeer als gefactureerd" verbergen voor taken afgemeld op of na de startdatum**, ook als ze nog in geen voorstel zitten (tussen afmelden en de run van die avond).    | Anders kan iemand overdag zo'n taak met de hand op Gefactureerd zetten, en komt ze 's avonds niet in een voorstel. US-14 AC-7 dekt dat niet.  |
| P-F2 | **Uitgeschakeld materiaal opnieuw inschakelen** in F1 (tab Uitgeschakeld).                                                                                                | US-62 AC-3 kent enkel uitschakelen; zonder terugweg moet een materiaal opnieuw aangemaakt worden, met een nieuwe prijsgeschiedenis.           |
| P-F3 | **Korting als aparte lijn** pas met US-64 (Could). De opdracht noemde "extra lijn of korting"; de analyse laat negatieve prijzen enkel toe op een kortingslijn van US-64. | Daarom heeft F4 nu enkel **Lijn toevoegen** (prijs ≥ € 0,00). Het model (`line_kind`) laat een kortingslijn later toe zonder grote wijziging. |

---

## 10. Niet in deze versie

Zoals de analyse (hoofdstuk 10): factuurnummering, pdf, versturen, Peppol, creditnota's maken, betalingen, koppeling met
het pakket, klantspecifieke tarieven en kortingen (US-64), andere btw-tarieven en verlegging, bundelen per klant (V74),
klanten- of materiaallijst overnemen (A88), voorstellen in een andere munt. Ook niet: een leesscherm voor het auditlogboek
(ADR-0007, later).

---

## 11. Huisstijl en mockups

- Geen goedgekeurde huisstijl (#227): de mockups gebruiken de opbouw en kleuren van de bestaande mockups (standaard
  shadcn-thema, `slate`), zonder eigen kleuren.
- **Tailwind via `cdn.jsdelivr.net`** (`@tailwindcss/browser@4.1.11`, vastgezette versie) in plaats van `cdn.tailwindcss.com`: de opdracht laat enkel
  scripts van cdn.jsdelivr.net of cdnjs toe. De klassen zijn dezelfde als in de bestaande mockups.
- Elke mockup heeft bovenaan de gele mockupbalk met varianten (lege toestand, fout, status). De gegevens zijn
  **duidelijk verzonnen**: klantnamen als "Bakkerij Voorbeeld" en "Fam. Testmans", adressen "Voorbeeldstraat n" in een
  gemeente van de Kempen, telefoon `014 00 00 00`, e-mail op `voorbeeld.example`. Ondernemingsnummers beginnen met
  `0000.000.` (bv. `BE 0000.000.196`), doorstaan de controle modulo 97 en staan in de schermen met "(fictief)", zodat
  niemand ze voor een echt nummer aanziet. Techniekers en kantoor zoals in de bestaande mockups.

---

## 12. Keuzes van Jurgen

| #    | Keuze                                                                                          | Status          | Advies                                                                            | Nodig vóór     |
| ---- | ---------------------------------------------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------- | -------------- |
| K-F1 | **ADR-0014**: planner van de dagelijkse run, beveiligde start, melding bij mislukken, bewaring | **Voorgesteld** | Vercel Cron in `vercel.json` + bewaking via GitHub Actions tot K6 er is (zie ADR) | BT-F07, BT-F16 |
| K-F2 | Voorstellen P-F1 tot P-F3 (hoofdstuk 9)                                                        | Open            | P-F1 en P-F2 ja; P-F3 zoals beschreven                                            | BT-F03, BT-F14 |
| K-F3 | De open punten O-1 tot O-11 (hieronder)                                                        | Open            | Zie per punt                                                                      | Zie per punt   |

## 13. Open vragen en punten

Niets hiervan blokkeert het ontwerp. Wat een criterium raakt, staat erbij.

| #    | Vraag                                                                                                                                                                                                                                                                                                                                                                                               | Voor wie                 | Advies                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Raakt                                                              |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| O-1  | **Melding aan Jurgen per e-mail** (US-66 AC-6, A89). A89 zegt "via de bestaande mailprovider (issue #49)", maar er is nog geen eigen mailprovider: K6 is open en de ingebouwde mail van Supabase verstuurt enkel Auth-mails. Hoe krijgt Jurgen de melding?                                                                                                                                          | Jurgen                   | Zie ADR-0014: tot K6 beslist is een dagelijkse bewaking in GitHub Actions (GitHub mailt Jurgen bij een mislukte workflow, geen nieuwe leverancier); daarna e-mail via de K6-dienst.                                                                                                                                                                                                                                                                                                                          | BT-F16                                                             |
| O-2  | **Eén btw-tarief en renovatie (V91)**: bij veel particuliere klanten kan 6 % gelden; dan wordt "aanpassen in het pakket" veel werk.                                                                                                                                                                                                                                                                 | Klant, boekhouder        | **Beantwoord door de klant (30/12/2026, #241)**: altijd 21 %, kantoor past het tarief zo nodig aan in het programma (A82); de afronding blijft (A84). Het ontwerp houdt het tarief op één plaats (`VAT_RATE_BASIS_POINTS`, kolom 21 in het bestand).                                                                                                                                                                                                                                                         | Later                                                              |
| O-3  | **Uur van de run** (V80). Voorstel 20:00 (winter) / 21:00 (zomer).                                                                                                                                                                                                                                                                                                                                  | Klant                    | **Bevestigd door de klant (28/12/2026, #241)**: 20:00 (winter) of 21:00 (zomer), ook in het weekend. Een ander uur is één regel in `vercel.json`.                                                                                                                                                                                                                                                                                                                                                            | BT-F07                                                             |
| O-4  | **Welke klantgegevens zijn verplicht voor een voorstel** (US-65 AC-5, V83): voorstel soort klant, volledig adres, en bij een onderneming het ondernemingsnummer. Klantnummer in het pakket niet verplicht.                                                                                                                                                                                          | Klant                    | **Bevestigd door de klant (28/12/2026, #241)**, zoals voorgesteld (US-65 AC-5, AC-6). Een extra verplicht veld is later een kleine wijziging in `problems.ts`.                                                                                                                                                                                                                                                                                                                                               | BT-F07, BT-F10                                                     |
| O-5  | **Eenheden** (V70): stuk, meter en kilogram (plus uur voor arbeid). Is liter nodig, of iets anders?                                                                                                                                                                                                                                                                                                 | Klant                    | **Bevestigd door de klant (28/12/2026, #241)**: stuk, meter, kilogram en uur volstaan. Een eenheid toevoegen is later een kleine migratie (`ALTER TYPE … ADD VALUE`).                                                                                                                                                                                                                                                                                                                                        | BT-F02                                                             |
| O-6  | **Grens "wacht op bevestiging"** (V87): voorstel 7 kalenderdagen na aanleveren.                                                                                                                                                                                                                                                                                                                     | Klant                    | **Bevestigd door de klant (28/12/2026, #241)**: 7 kalenderdagen, als constante in `limits.ts`.                                                                                                                                                                                                                                                                                                                                                                                                               | BT-F08                                                             |
| O-7  | **HTTP-status voor de technieker**: de analyse vraagt "HTTP 404 (ADR-0010)". ADR-0010 (optie 3, beslist) laat pagina's met `notFound()` op status 200 met `noindex`; een echte 404 op pagina's vraagt een afwijking van ADR-0010 en ADR-0008. Dit ontwerp geeft de technieker **dezelfde pagina** als een onbestaand adres (status 200, `noindex`) en een **echte 404** enkel op het bestandsadres. | Jurgen                   | Zo aanvaarden (volgt ADR-0010); niets lekt. Wil Jurgen toch een echte 404 op pagina's, dan eerst ADR-0010 heropenen.                                                                                                                                                                                                                                                                                                                                                                                         | BT-F02                                                             |
| O-8  | **Startdatum als omgevingsvariabele** (`INVOICING_START_DATE`, zoals `COMPANY_PHONE`), in te stellen door Elmija. Een wijziging vraagt een nieuwe deploy en staat niet in het auditlogboek; een datum vervroegen haalt oudere taken binnen.                                                                                                                                                         | Jurgen                   | Akkoord, met de regel dat de startdatum **niet vervroegd mag worden**: de run vergelijkt met de grootste `start_date` van de **geslaagde** runs en mislukt (`error_kind = start_date_moved_earlier`, niets gemaakt, F2 zonder "Opnieuw starten") als de variabele vroeger ligt. Later zetten mag. Bewust geweigerd: eerst later en daarna weer vroeger zetten, ook als dat nog na de oorspronkelijke datum ligt (zie "Startdatum van de facturatie").                                                        | BT-F02, BT-F07                                                     |
| O-9  | **Offline afmelden met materialen** (offline-epic #250, US-44; samen met offline K-O3, #258). Zie "Samenhang met andere epics" (hoofdstuk 6): uitgeschakeld materiaal in een offline afmelding, en welke dag de prijs en de startdatum bepaalt als de klok van de gsm niet te vertrouwen is. **Beslist door Jurgen in #266** (alle drie optie a; analyse offline 3.12; ontwerp #348).               | Jurgen, offline-designer | **Beslist** (#266): (0) materialen mogen offline, in dezelfde afmelding; (1) de hele afmelding wordt een **geweigerde afmelding** en kantoor beslist, zoals bij andere offline conflicten; (2) de dag van de gsm geldt enkel als de klokcontrole van offline A50/A56 slaagt (marge 5 minuten), anders de dag van ontvangst. Ook K-O9 is **beslist door Jurgen (30/12/2026, #363)**: per uitgeschakeld materiaal kiest kantoor "Overnemen als ander materiaal" (standaard, zonder prijs) of "Niet overnemen". | BT-F05, BT-F07, offline-bouwtaken (BT-O11, BT-O12, BT-O15, BT-O18) |
| O-10 | **Hoogstens 30 materiaalregels per afmelding** (keuze in het ontwerp, tegen misbruik van het formulier). Volstaat dat?                                                                                                                                                                                                                                                                              | Klant                    | **Bevestigd door de klant (28/12/2026, #241)**: hoogstens 30, een constante in `limits.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                  | BT-F05                                                             |
| O-11 | **Eenheid van een materiaal ligt vast na aanmaken** (keuze in het ontwerp: anders wordt "2 stuks" op een oude taak "2 meter"). Is "nieuw materiaal maken en het oude uitschakelen" werkbaar?                                                                                                                                                                                                        | Klant                    | **Bevestigd door de klant (28/12/2026, #241)**: de eenheid ligt vast.                                                                                                                                                                                                                                                                                                                                                                                                                                        | BT-F03                                                             |

Elk open punt hierboven wordt **meteen een issue** (label `beslissing` of `klantvraag`); de hoofdsessie maakt ze aan.

**Vragen voor de klant bij het bekijken van het prototype** (worden **meteen** `klantvraag`-issues, aangemaakt door de
hoofdsessie; het antwoord komt als commentaar op het issue): "Is het duidelijk dat kantoor de prijs van 'ander materiaal'
invult in het voorstel?". O-2 tot O-6, O-10 en O-11 en de vraag over één voorstel per taak zijn beantwoord (#241).

**Ook bevestigd door de klant (28/12/2026, #241)**, naast O-3 tot O-6, O-10 en O-11:

- één voorstel per taak (A70; geen bundelen per klant);
- geen notities van de technieker op de factuur (V74);
- "Niet factureren" met een reden (A90, V78);
- de zaakvoerder en kantoor mogen allebei goedkeuren; zijn ze allebei afwezig, dan wachten de voorstellen (A67, V81);
- de grenzen van A85: hoogstens € 10 000,00 per eenheid, een aantal van hoogstens 999,99 en 200 tekens (V70);
- de uren worden niet afgerond (V69).
