# Ontwerp: Taakplanning

|                  |                                                                                                                                                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp**    | taakplanning                                                                                                                                                                                                                                                                                                                    |
| **Status**       | Versie 2: beslissingen van Jurgen van 24/11/2026 (K2–K5, K7) verwerkt; ter goedkeuring door Jurgen. BT-06b: keuzes bij de herstelsessie toegevoegd (hoofdstuk 5 en 6). BT-08: B2 en `createTask` zoals gebouwd (hoofdstuk 3 en 6). **Uitbreiding 14/12/2026: aanmeldpogingen beperken (ADR-0005, issue #106), ter goedkeuring** |
| **Gebaseerd op** | `docs/analysis/taakplanning.md` versie 2, met aannames A12 tot A22                                                                                                                                                                                                                                                              |
| **Stack**        | `docs/tech-stack.md`, ADR-0001 (TypeScript + Next.js), ADR-0002 (Supabase + Drizzle)                                                                                                                                                                                                                                            |
| **Mockups**      | `docs/design/screens/taakplanning/index.html`                                                                                                                                                                                                                                                                                   |
| **Datum**        | 25/11/2026 (versie 2: 24/11/2026; versie 1: 23/11/2026)                                                                                                                                                                                                                                                                         |

**Epics**

| Epic                                                                            | Wijziging                         | Analyse                                                              | Mockups                                                                        | Bouwen                                                               |
| ------------------------------------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| [Offline raadplegen, oppikken en afmelden](taakplanning-offline.md)             | Wijziging 2 (ontwerp offline 3.6) | [taakplanning-offline.md](../analysis/taakplanning-offline.md)       | [screens/taakplanning-offline](screens/taakplanning-offline/index.html)        | [#250](https://github.com/JurgenGeys/ClaudeProject-test1/issues/250) |
| [Kalenderplanning, slepen en automatische planning](taakplanning-kalender.md)   | Wijziging 1 (kalender 3.5)        | [taakplanning-kalender.md](../analysis/taakplanning-kalender.md)     | [screens/taakplanning-kalender/](screens/taakplanning-kalender/index.html)     | [#249](https://github.com/JurgenGeys/ClaudeProject-test1/issues/249) |
| [Dagelijkse factuurvoorstellen met prijsberekening](taakplanning-facturatie.md) | Wijziging 3 (facturatie 3.7)      | [taakplanning-facturatie.md](../analysis/taakplanning-facturatie.md) | [screens/taakplanning-facturatie/](screens/taakplanning-facturatie/index.html) | [#251](https://github.com/JurgenGeys/ClaudeProject-test1/issues/251) |

## Wijzigingslog

Dit basisontwerp beschrijft de gebouwde toepassing (versie 2 en de bouwtaken BT-01 tot BT-22). Een epic heeft een eigen
ontwerpbestand met een eigen wijzigingslog; hier staat enkel wat aan de bestaande schermen verandert, bij het scherm
gemarkeerd als **Gepland** met het issue.

| Versie         | Datum      | Issue | Samenvatting                                                                                                                                                                                                                                                                                        |
| -------------- | ---------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| offline 3.6    | 21/12/2026 | #250  | Ontwerp van de offline-epic in [taakplanning-offline.md](taakplanning-offline.md). Hier enkel verwijzingen (Gepland #250) bij T1, T2, T3, G1, B1, B3, B4, het datamodel en V17. De bestaande mockups zijn niet aangepast.                                                                           |
| facturatie 3.7 | 22/12/2026 | #251  | Epic facturatie: nieuw ontwerpbestand `taakplanning-facturatie.md`. Hier bijgewerkt (Gepland #251): menubalk (Facturatie), T2, T3 (materialen), B1 (melding, markeren), B3 (materialen, voorstel, vergrendeling), B4 (tekst), B6 (facturatiegegevens), rechten.                                     |
| kalender 3.5   | 22/12/2026 | #249  | Epic kalenderplanning ontworpen in [taakplanning-kalender.md](taakplanning-kalender.md). Hier bijgewerkt, gemarkeerd als Gepland (#249): B1 (Lijst/Kalender), B2 (duur verplicht, standaard 0u45), B3 (adres niet gevonden, vastzetten), datamodel `estimated_minutes`, rechten en traceerbaarheid. |

> **Kort.** Twee kleine toepassingen in één: een **gsm-scherm voor de technieker** (mijn taken,
> oppikken, afmelden) en een **laptopscherm voor de backoffice** (taken inplannen en opvolgen,
> uren nakijken, exporteren voor de facturatie, klanten en techniekers beheren).
> Het ontwerp volgt de aannames A12–A22. De voorstellen die Jurgen goedkeurde (P1, P2, P3, P5, P6)
> zitten nu in de schermen, het datamodel en de bouwtaken (hoofdstuk 9). Wat niet in deze versie
> komt, staat in hoofdstuk 10 (Later). Hoofdstuk 11 toont welke keuzes beslist zijn en welke nog open staan.

> **Ter goedkeuring door Jurgen: uitbreiding "aanmeldpogingen beperken" (14/12/2026, ADR-0005, issue #106).**
> Het volledige ontwerp staat in hoofdstuk 3, sectie **"Aanmeldpogingen beperken (ADR-0005)"**; G1, G3 en B7 verwijzen ernaar.
> Mockups: `aanmelden.html?state=geblokkeerd`, `b-techniekers.html?state=geblokkeerd` en `b-techniekers.html?state=opgeheven`.
> Er komt **geen nieuw scherm** bij. Goed te keuren (zie ook K9 tot K12 in hoofdstuk 11):
>
> 1. **K9 Kantoorcollega's deblokkeren**: B7 krijgt onder de techniekers een klein blok **Kantoor** met de backoffice-gebruikers
>    (enkel lezen, met als enige actie "Blokkering opheffen"). Dat is een beperkte uitzondering op P4 ("geen scherm voor
>    backoffice-gebruikers"): toevoegen, uitschakelen en rollen blijven bij `pnpm seed:backoffice`. Alternatief: een zoekveld op e-mailadres.
> 2. **K10 Deblokkeren op gebruiker, niet op ingetypt e-mailadres**: de knop stuurt enkel het id van een bestaand profiel; de server zoekt
>    het e-mailadres zelf op. Dat is strenger dan de ADR ("input gevalideerd met Zod (e-mailadres)"), maar dezelfde werking.
> 3. **K11 Blokkeringen per IP-adres zonder bekend account zijn niet zichtbaar en niet op te heffen** in de applicatie; ze vervallen na 15 minuten.
> 4. **K12 Na een nieuw wachtwoord via "Wachtwoord vergeten"** vervallen de mislukte aanmeldpogingen van dat account (voorstel; staat niet in de ADR).
>
> Open vragen staan onderaan de sectie in hoofdstuk 3 (V-A1 tot V-A3).

### Wijzigingen ten opzichte van versie 1

- **Taaknummer** (P5): elke taak krijgt een oplopend nummer (`#1042`), zichtbaar in alle lijsten, in de taakdetails en in de export.
- **Soort werk** (P6): verplicht keuzeveld Nazicht / Onderhoud / Herstelling in het taakformulier, zichtbaar in lijsten, details en export.
- **Taak annuleren** (P2): nieuwe status **Geannuleerd** (vanuit Open of Toegewezen), en een toegewezen taak kan terug op "Nog niet toewijzen" (Open).
- **Technieker opnieuw activeren** (P3) in B7.
- **Wachtwoord vergeten** (P1) is nu een gewoon onderdeel van het ontwerp (G3).
- **Meerdere opgepikte taken tegelijk** blijft toegelaten (K5); de blokkerende melding is geschrapt.
- **Export als CSV** (K3) en **end-to-end tests in CI met een lokale Supabase** (K4) zijn beslist.
- Bouwtaken: drie nieuwe (BT-06b, BT-07b, BT-14b); de bestaande nummers blijven gelijk.

---

## 1. Schermoverzicht

Elk scherm heeft een code: **G** = gemeenschappelijk, **T** = technieker (gsm eerst),
**B** = backoffice en zaakvoerder (laptop eerst, maar bruikbaar op gsm).

| Code | Scherm                    | Doel                                                                                                                          | User stories / voorstellen         | Mockup(s)                                                                                             |
| ---- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| G1   | Aanmelden                 | Aanmelden met e-mail en wachtwoord; daarna naar het startscherm van de rol                                                    | US-03, US-06, US-08, P1            | `aanmelden.html`                                                                                      |
| G2   | Wachtwoord instellen      | Na de uitnodigingsmail of de mail "wachtwoord vergeten" zelf een wachtwoord kiezen                                            | US-08, P1                          | `wachtwoord-instellen.html`                                                                           |
| G3   | Wachtwoord vergeten       | Een link vragen om het wachtwoord opnieuw in te stellen                                                                       | P1                                 | `wachtwoord-vergeten.html`                                                                            |
| T1   | Mijn taken                | Lijst van de eigen taken; tab "Te doen" (standaard) en tab "Afgewerkt"                                                        | US-03, US-05, P5, P6               | `t-mijn-taken.html`, `t-mijn-taken-afgewerkt.html`                                                    |
| T2   | Taak (technieker)         | Alle info om de taak uit te voeren; knop **Oppikken** of **Afmelden** naargelang status                                       | US-03, US-11, US-05, US-09, P5     | `t-taak-toegewezen.html`, `t-taak-opgepikt.html`, `t-taak-afgewerkt.html`                             |
| T3   | Afmelden                  | Gewerkte uren (per kwartier) en notities invullen                                                                             | US-05                              | `t-afmelden.html`                                                                                     |
| B1   | Takenoverzicht            | Alle taken met nummer, soort, status, technieker, datum; filteren; afgewerkte taken factureren                                | US-06, US-14, P2, P5, P6           | `b-taken.html`, `b-taken-afgewerkt.html`                                                              |
| B2   | Taak aanmaken / bewerken  | Eén formulier: klant, locatie, soort werk, instructies, datum, startuur, duur, technieker                                     | US-01, US-02, US-04, US-07, P2, P6 | `b-taak-nieuw.html`, `b-taak-bewerken.html`                                                           |
| B3   | Taak (backoffice)         | Detail met tijdlijn; acties Bewerken, Annuleren, Terugzetten, Uren corrigeren, Gefactureerd                                   | US-04, US-06, US-12, US-14, P2, P5 | `b-taak-toegewezen.html`, `b-taak-opgepikt.html`, `b-taak-afgewerkt.html`, `b-taak-gefactureerd.html` |
| B4   | Exporteren                | Afgewerkte taken van een periode downloaden als CSV-bestand dat in Excel opent                                                | US-13, P5, P6                      | `b-export.html`                                                                                       |
| B5   | Klanten                   | Klantenlijst met zoeken                                                                                                       | US-07                              | `b-klanten.html`                                                                                      |
| B6   | Klant aanmaken / bewerken | Gegevens van één klant, met zijn taken                                                                                        | US-07, P5                          | `b-klant.html`                                                                                        |
| B7   | Techniekers               | Techniekers uitnodigen, intrekken, uitschakelen en opnieuw activeren; aanmeldblokkering opheffen (ook voor kantoor, ADR-0005) | US-08, P3, ADR-0005                | `b-techniekers.html`                                                                                  |

Dialogen (geen apart scherm, wel in de mockups te openen): **Oppikken bevestigen** (T2),
**Taak annuleren** (B3), **Terugzetten** (B3), **Uren corrigeren** (B3), **Technieker toevoegen**,
**Technieker uitschakelen**, **Technieker opnieuw activeren** en **Blokkering opheffen** (B7, ADR-0005), **Markeer als gefactureerd** (B1, B3).

Totaal: 13 schermen, 21 mockupbestanden plus `index.html`. Er kwam geen nieuw scherm bij:
de goedgekeurde voorstellen passen in de bestaande schermen.

---

## 2. Navigatie

```mermaid
flowchart TD
    MAIL[Uitnodigingsmail] --> G2[G2 Wachtwoord instellen]
    G2 --> HOME{Rol?}
    G1[G1 Aanmelden] --> HOME
    G1 -->|Wachtwoord vergeten?| G3[G3 Wachtwoord vergeten]
    G3 -->|mail met link| G2

    HOME -->|technieker| T1[T1 Mijn taken]
    T1 -->|tik op taak| T2[T2 Taak]
    T2 -->|Oppikken + bevestigen| T2
    T2 -->|Afmelden| T3[T3 Afmelden]
    T3 -->|Bevestigen| T1
    T1 -->|tab Afgewerkt| T1

    HOME -->|backoffice| B1[B1 Takenoverzicht]
    B1 -->|Nieuwe taak| B2[B2 Taak aanmaken / bewerken]
    B2 -->|Bewaren| B3[B3 Taak backoffice]
    B1 -->|klik op taak| B3
    B3 -->|Bewerken| B2
    B3 -->|Annuleren / Terugzetten / Uren corrigeren| B3
    B1 -->|Exporteren| B4[B4 Exporteren]
    B4 -->|Terug| B1

    B1 <-->|menu| B5[B5 Klanten]
    B5 --> B6[B6 Klant]
    B1 <-->|menu| B7[B7 Techniekers]
```

- **Technieker**: één hoofdscherm (Mijn taken). Bovenaan enkel de naam en "Uitloggen".
  Geen menu nodig.
- **Backoffice**: vaste menubalk bovenaan met **Taken**, **Klanten**, **Techniekers**, en rechts de naam en "Uitloggen".
  _Facturatie (Gepland #251)_: een vierde item **Facturatie** (schermen F1 tot F5, zie `taakplanning-facturatie.md`). Een
  technieker krijgt op die adressen de algemene pagina "niet gevonden", niet "niet voor jou bedoeld".
- Na aanmelden gaat elke gebruiker automatisch naar het startscherm van zijn rol.
  Een technieker die een backoffice-adres opent, krijgt "Deze pagina is niet voor jou bedoeld" met een knop naar Mijn taken (en omgekeerd).

> Woordgebruik: in de toepassing betekent **"Afmelden"** bij een taak "de taak als gedaan melden".
> Om verwarring te vermijden heet uitloggen in de menubalk **"Uitloggen"**.
> Om dezelfde reden heet de knop om een dialoog te sluiten in de dialoog **Taak annuleren** niet
> "Annuleren" maar **"Taak behouden"**.

---

## 3. Schermen in detail

Algemene regels voor alle schermen:

- Datums als `di 24/11/2026`, uren als `14:00`, gewerkte uren als `1u30`. Tijdzone altijd Europe/Brussels.
- Statuslabels met vaste kleur: **Open** (grijs), **Toegewezen** (blauw), **Opgepikt** (oranje), **Afgewerkt** (groen), **Gefactureerd** (paars), **Geannuleerd** (rood). Het label staat er altijd ook in tekst, nooit enkel kleur.
- **Taaknummer** (P5): in lijsten als `#1042` (klein, grijs, vóór of boven de klantnaam), in de taakdetails als `Taak #1042` boven de titel. De gebruiker vult het nummer nooit zelf in.
- **Soort werk** (P6): getoond als korte tekst `Nazicht`, `Onderhoud` of `Herstelling`, telkens samen met de eerste regel van de instructies of als aparte kolom.
- Foutmeldingen bij een veld staan onder het veld, in rood, en zeggen wat de gebruiker moet doen. Bovenaan het formulier komt een samenvatting ("Vul de 2 gemarkeerde velden in.") met de focus erop.
- Na een geslaagde actie: korte bevestiging bovenaan ("Taak bewaard.").
- Lukt een actie niet door een technisch probleem of geen internet: "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw." De ingevulde gegevens blijven staan.
- Doet iemand anders intussen iets met dezelfde taak (bv. de backoffice zet terug terwijl de technieker afmeldt): "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw." met een knop die de pagina herlaadt.
- Hetzelfde geldt voor een klant die twee collega's tegelijk bewerken (B6): "Deze klant is intussen gewijzigd. Bekijk de klant opnieuw." met dezelfde knop (beslist door Jurgen, 17/12/2026).
- Alle knoppen en velden zijn met het toetsenbord bereikbaar; elk veld heeft een zichtbaar label; tikdoelen op gsm minstens 44 px hoog.

### G1 Aanmelden

- **Inhoud**: naam van het bedrijf (instelbaar per klant via `NEXT_PUBLIC_COMPANY_NAME`; leeg = geen naam tonen), velden **E-mailadres** en **Wachtwoord**, knop **Aanmelden**. Link **Wachtwoord vergeten?** naast het label Wachtwoord → G3 (P1; gebouwd in BT-06b).
- **Acties**: aanmelden; daarna naar T1 (technieker) of B1 (backoffice).
- **Foutmeldingen**:
  - Leeg veld: "Vul je e-mailadres in." / "Vul je wachtwoord in."
  - Verkeerde combinatie: "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw." (Nooit zeggen welk van de twee fout is.)
  - Uitgeschakelde of geblokkeerde gebruiker die probeert **aan te melden**: dezelfde melding als bij een verkeerde combinatie ("Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw."), ook met het juiste wachtwoord. Het scherm verraadt zo niet dat een account bestaat of uitgeschakeld is. Beslist door Jurgen, 24/11/2026.
  - Sessie **ouder dan 7 dagen** (sinds het aanmelden, ADR-0008; het ontwerp voorzag hier geen tekst): afgemeld en naar G1 gestuurd met de neutrale melding "Je sessie is verlopen. Meld je opnieuw aan." _Keuze van de developer in issue #128, wacht op goedkeuring van Jurgen._
  - Gebruiker die **tijdens een lopende sessie** wordt uitgeschakeld: bij het volgende verzoek afgemeld en naar G1 gestuurd met "Je account is uitgeschakeld. Neem contact op met kantoor." (die gebruiker was al aangemeld, dus er lekt niets uit).
  - Te veel pogingen (eigen teller volgens ADR-0005 of rate limit van Supabase Auth): "Te veel pogingen. Probeer het over enkele minuten opnieuw." Voor elk e-mailadres dezelfde tekst, plaats en stijl, ook voor een onbestaand adres. Zie "Aanmeldpogingen beperken (ADR-0005)" hieronder.
- **Lege toestand**: n.v.t.
- **Rechten**: iedereen; aangemelde gebruikers worden doorgestuurd naar hun startscherm.
- **Offline-epic (Gepland #250)**: nieuwe melding na uitloggen ("Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm.") een toestand zonder verbinding in de app op het beginscherm, en een opruimstap die bij `reason=expired`, `reason=disabled` en zonder sessie eerst de niet-doorgestuurde handelingen toont (T5) en daarna de gsm wist. Zie [taakplanning-offline.md](taakplanning-offline.md), 5.9.

### G2 Wachtwoord instellen

Eén scherm voor twee situaties: de **uitnodiging** (US-08) en **wachtwoord vergeten** (P1).
De link in de mail bepaalt welke tekst getoond wordt.

- **Inhoud bij een uitnodiging**: "Welkom, Kevin. Kies een wachtwoord om de planning te gebruiken."
- **Inhoud na wachtwoord vergeten**: "Nieuw wachtwoord kiezen. Kies een nieuw wachtwoord voor kevin@frisair.be."
- Velden **Nieuw wachtwoord** en **Herhaal wachtwoord**, met de regel "Minstens 12 tekens". Knop **Wachtwoord bewaren**.
- **Acties**: bewaren; daarna meteen aangemeld en naar het startscherm van de rol. Knop **Annuleren**: verlaat het scherm zonder wachtwoord te kiezen en meldt de tijdelijke sessie af (naar G1). _Beslist door Jurgen, 25/11/2026._
- **Tussenpagina** (`/auth/confirm`, beslist door Jurgen, 25/11/2026): de link in de mail opent eerst een pagina met "Welkom bij de planning" en de knop **Wachtwoord instellen**. Pas die klik controleert het token en maakt de tijdelijke sessie. Zo verbruiken mailscanners en linkvoorbeelden die de link openen het token niet.
- **Foutmeldingen**: "Je wachtwoord moet minstens 12 tekens hebben." / "De twee wachtwoorden zijn niet gelijk." / "Gebruik een korter wachtwoord." (meer dan 72 bytes, een grens van Supabase)
  - Verlopen link (uitnodiging): "Deze link is niet meer geldig. Vraag kantoor om een nieuwe uitnodiging."
  - Tijdelijke sessie ouder dan 24 uur sinds de klik op de knop (de technieker liet het scherm open staan): afgemeld, met "De link is verlopen. Vraag kantoor om een nieuwe uitnodiging." _Beslist door Jurgen, 25/11/2026._
  - Verlopen link (wachtwoord vergeten): "Deze link is niet meer geldig. Vraag een nieuwe link aan." met een knop **Nieuwe link aanvragen** naar G3. Dezelfde melding voor een link die al gebruikt is, een onbekend token, een uitgeschakelde gebruiker en een gebruiker zonder profiel: het scherm verraadt niet welk van de vier het is.
  - Herstelsessie ouder dan 24 uur (mode reset; de gebruiker liet het scherm open staan): afgemeld, met "De link is verlopen. Vraag een nieuwe link aan." en dezelfde knop naar G3. _Keuze van de developer in BT-06b: dezelfde 24 uur als bij de uitnodiging (analoog, het ontwerp zei niets anders)._
- **Mode reset** (BT-06b): de titel is "Nieuw wachtwoord kiezen" en de tekst "Kies een nieuw wachtwoord voor kevin@frisair.be." De sessie die de link maakt mag **enkel** dit scherm gebruiken (zie hoofdstuk 6, toestand `reset-pending`); elke andere pagina stuurt naar `/set-password?mode=reset`. De knop **Annuleren** meldt die sessie af (naar G1), net als bij de uitnodiging. Na het bewaren worden **alle andere sessies** van de gebruiker beëindigd (het wachtwoord is nieuw, dus een toestel dat nog met het oude aangemeld is, hoort er niet meer bij) en gaat de gebruiker naar het startscherm van zijn rol. Welke mode getoond wordt, volgt uit de sessie, niet uit `?mode=`; de query bepaalt enkel de tekst van de melding voor iemand zonder sessie.
- **Rechten**: enkel bereikbaar via een geldige link uit de uitnodigingsmail of de mail "wachtwoord vergeten".

### G3 Wachtwoord vergeten (P1)

- **Inhoud**: korte uitleg, veld **E-mailadres**, knop **Stuur mij een link**, link "Terug naar aanmelden".
- **Na versturen**: altijd dezelfde melding: "Als dit e-mailadres bij ons gekend is, krijg je binnen enkele minuten een mail met een link om een nieuw wachtwoord te kiezen." Zo verraadt het scherm niet welke adressen bestaan.
- De link in de mail leidt naar G2 (variant "wachtwoord vergeten").
- **Foutmeldingen**: "Vul je e-mailadres in." / "Vul een geldig e-mailadres in."
- **Uitgeschakelde gebruiker**: krijgt dezelfde melding. Er wordt **geen mail** gestuurd (BT-06b; een uitgeschakeld profiel of een Auth-account zonder profiel krijgt geen link), en een link die toch bestond (aangevraagd vóór het uitschakelen) geeft op `/auth/confirm` de algemene melding "Deze link is niet meer geldig" en geen sessie. Het scherm toont geen verschil. Beslist door Jurgen, 24/11/2026 (G1: geen gebruikersopsomming).
- **Te veel pogingen** (rate limit van Supabase Auth: één mail per minuut per adres, een limiet per uur voor het project): _keuze van de developer in BT-06b_ dezelfde melding als altijd en niet "Te veel pogingen…". De limiet per adres treedt enkel op voor een adres dat al een mail kreeg; een andere melding zou dus verraden dat het adres bestaat. Ook een technische fout bij het versturen blijft onzichtbaar (enkel in de serverlog), om dezelfde reden: een mislukte mail komt enkel voor bestaande adressen voor. Het versturen gebeurt na het antwoord (`after`), zodat ook de snelheid van het antwoord niets verraadt.
- **Eigen limiet (ADR-0005)**: meer dan 3 aanvragen per uur voor één adres of meer dan 10 per uur vanaf één IP-adres: er wordt stil geen mail gevraagd. Het scherm toont **geen** melding "Te veel pogingen", maar exact dezelfde bevestiging als altijd (zie "Aanmeldpogingen beperken (ADR-0005)").
- **Rechten**: iedereen.

### T1 Mijn taken (technieker, gsm)

- **Inhoud**:
  - Tabs **Te doen** (standaard) en **Afgewerkt**.
  - **Te doen**: taken met status Toegewezen of Opgepikt, gesorteerd op datum en startuur. Opgepikte taken staan altijd bovenaan in een oranje kader "Bezig"; dat kunnen er meerdere zijn (K5). Daaronder gegroepeerd per dag: "Vandaag", "Morgen", daarna `wo 25/11`. Taken met een datum in het verleden die nog niet afgemeld zijn, staan bovenaan met het label "Te laat".
  - Per taak (kaart): startuur, eventueel geschatte duur, taaknummer (`#1042`), klantnaam, gemeente, **soort werk** en de eerste regel van de instructies, statuslabel.
  - **Afgewerkt**: eigen afgemelde taken van de laatste 30 dagen, nieuwste eerst, met datum, taaknummer, klant en de zelf ingevulde uren. Statussen Afgewerkt en Gefactureerd worden voor de technieker allebei als "Afgewerkt" getoond.
  - **Geannuleerde taken** verschijnen niet in Mijn taken (in geen enkele tab).
- **Acties**: tik op een taak → T2. Uitloggen.
- **Lege toestand**: "Je hebt geen taken. Nieuwe taken verschijnen hier zodra kantoor ze aan jou toewijst." / tab Afgewerkt: "Je hebt de laatste 30 dagen nog geen taken afgemeld."
- **Rechten**: enkel taken met `assignee_id` = de aangemelde technieker. Geen taken van collega's (V7).
- **Offline-epic (Gepland #250)**: verbindingsbalk, offline-toestand (enkel de taken van vandaag en de opgepikte), teller en labels "nog niet doorgestuurd" en "niet aanvaard", banner of tip voor het beginscherm, en **Uitloggen** wist de gsm (met een dialoog als er nog iets niet doorgestuurd is). Online blijft T1 zoals hierboven. Zie [taakplanning-offline.md](taakplanning-offline.md), 5.1, 5.2, 5.7 en 5.8.

### T2 Taak (technieker, gsm)

- **Inhoud** (van boven naar onder): statuslabel en `Taak #1042`, **klantnaam** als titel, **soort werk**, **datum en startuur**, geschatte duur; **locatie** (adres, aantikbaar om te openen in de kaarten-app, US-09); **klant** (naam, telefoon als bel-link, opmerkingen zoals "sleutel bij buren"); **instructies** (volledige tekst).
- **Grote knop onderaan het scherm** (blijft zichtbaar bij scrollen):
  - Status Toegewezen: **Oppikken**. Opent een bevestiging: "Taak oppikken? Kantoor ziet dan dat je onderweg bent naar Bakkerij De Gouden Korst. Je kan dit niet zelf ongedaan maken." Knoppen **Ja, ik vertrek** en **Annuleren**.
  - Status Opgepikt: oranje melding "Opgepikt om 08:12" en knop **Afmelden** → T3.
  - Status Afgewerkt/Gefactureerd: geen knop. Blok "Afgemeld op ma 23/11 om 11:47 — 1u30 gewerkt" en de notities, enkel lezen.
- **Meerdere opgepikte taken** (K5): een technieker mag een taak oppikken terwijl hij al een andere opgepikt heeft. Er is geen melding of blokkering.
- **Foutmeldingen**:
  - Taak intussen teruggezet of aan een collega gegeven: "Deze taak is niet meer aan jou toegewezen. Bel kantoor als dit niet klopt." en terug naar T1.
  - Taak intussen geannuleerd (P2): "Deze taak is geannuleerd door kantoor. Je hoeft niets meer te doen." met een knop "Terug naar mijn taken". Ook als hij op dat moment op Oppikken tikt.
- **Rechten**: enkel eigen taken; andere id → "Deze taak bestaat niet of is niet aan jou toegewezen." (geen verschil tonen tussen beide, zodat niets uitlekt).
- **Offline-epic (Gepland #250)**: offline toont T2 de bewaarde kopie; **Oppikken** werkt dan ook en komt in de wachtrij; nieuwe blokken "nog niet doorgestuurd" en "niet aanvaard" (met de uren). Staat er voor een taak iets in de wachtrij, dan gaat ook de volgende handeling voor die taak via de wachtrij. Zie [taakplanning-offline.md](taakplanning-offline.md), 5.3 en 8.6.

- **Zoals gebouwd (BT-11)**: T1 staat op `/my-tasks` (`?tab=done`), T2 op `/my-tasks/<taaknummer>` (beslist door Jurgen). Een taak van een collega, een niet-toegewezen taak en een onbestaand nummer geven dezelfde pagina "Deze taak bestaat niet of is niet aan jou toegewezen." De tab Afgewerkt toont de laatste 30 kalenderdagen (vandaag inbegrepen) op de dag van afmelden, met de uren die de technieker zelf invulde. **Kantoornummer (beslist door Jurgen, 26/11/2026)**: instelling per klant in de server-only variabele `COMPANY_PHONE` (gevalideerd met Zod). Ingevuld: "Bel kantoor op 014 00 00 00" als `tel:`-link in T2 (opgepikt en afgewerkt). Leeg of ongeldig: die zinnen verschijnen niet.
- **Oppikken, zoals gebouwd (BT-12)**: de grote knop **Oppikken** (48 px, vast onderaan) staat enkel bij een Toegewezen taak en opent de bevestiging met de tekst van het ontwerp en twee knoppen van 48 px (**Ja, ik vertrek**, **Annuleren**; geen kruisje in de hoek). De focus start op **Annuleren** (veilige keuze), blijft in de dialoog, Escape sluit en geeft de focus terug aan Oppikken. `pickUpTask` (`my-tasks/actions.ts`, `requireRole("technician")` eerst) leest enkel het **taaknummer en de versie** (`updated_at` waarmee de pagina geopend werd) uit het formulier; de technieker is de gebruiker van de sessie. Eén transactie (`pickUpTaskInTransaction`, `src/lib/tasks/pick-up.ts`): taak `FOR UPDATE`, eigen profiel `FOR SHARE` (uitgeschakeld = geweigerd), `checkTransition`, versiecontrole, dan een voorwaardelijke update (`status = 'assigned'`, eigen `assignee_id`, versie) die `picked_up_at` met de databaseklok (`clock_timestamp()`) en `updated_by` zet; `updated_at` komt van de trigger (ADR-0003). **Versiecontrole (keuze van de developer)**: kantoor kan een toegewezen taak bewerken (ook de klant of het adres) terwijl de technieker de bevestiging leest; dan bevestigde hij iets anders dan wat de taak nu is. Een gewijzigde versie geeft daarom "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw." met de knop **Pagina herladen**. Meldingen: niet meer aan hem toegewezen (teruggezet naar Open, aan een collega gegeven, onbestaand of van een collega, allemaal dezelfde melding) geeft bovenaan "Deze taak is niet meer aan jou toegewezen." met "Bel kantoor als dit niet klopt: <nummer>." (zonder `COMPANY_PHONE` enkel "Bel kantoor als dit niet klopt.") en de knop **Terug naar mijn taken**; geannuleerd (enkel voor wie de taak had) toont de pagina "Deze taak is geannuleerd door kantoor."; een taak die de technieker zelf al opgepikt heeft (tweede tik, tweede toestel) is een **stille bevestiging**: er wordt niets bijgewerkt (ook `picked_up_at` en `updated_at` blijven), de pagina wordt ververst en toont het oorspronkelijke "Opgepikt om"; een afgewerkte taak geeft "intussen gewijzigd". De melding bovenaan krijgt de focus en is geen `role="alert"` (anders wordt ze dubbel voorgelezen). Tijdens het versturen staat op de knop "Bezig met oppikken…". Een technisch probleem of een intussen uitgeschakelde technieker blijft als melding in de dialoog staan. Na het oppikken toont de pagina "Opgepikt om 08:12" en krijgt die melding de focus. Een tweede taak oppikken terwijl er al een opgepikt is, mag (K5). Afmelden: zie hieronder (BT-13).
- **Locatie en Bellen, zoals gebouwd (BT-19)**: in T2 is het adres een rij-link met de knop **Open in kaarten** naar `https://www.google.com/maps/search/?api=1&query=<adres>` (het door Google gedocumenteerde formaat, opvolgpunt #92; `mapsHref` in `src/lib/maps.ts`; enkel "straat nr, postcode gemeente", gecodeerd met `URLSearchParams`, geen API-sleutel, geen naam of taaknummer; `rel="noopener noreferrer"`, zonder nieuw venster zodat de kaarten-app kan openen). Het telefoonnummer van de klant is een rij-link met de knop **Bellen** (`telHref`). Beide rijen zijn minstens 44 px hoog. Ze hebben **geen `aria-label`**: de toegankelijke naam is de zichtbare tekst van de rij, "Gasthuisstraat 23 2300 Turnhout Open in kaarten" en "014 41 22 87 Bellen" (WCAG 2.5.3 Label in Name; een eerder `aria-label` zoals "Open in kaarten: <adres>" begon niet met de zichtbare tekst en werd door de toegankelijkheidscontrole in de e2e-tests afgekeurd). Zonder telefoonnummer geen Bellen-rij; het adres blijft ook bij een afgewerkte taak een link.

### T3 Afmelden (technieker, gsm)

- **Facturatie (Gepland #251)**: onder de uren komt het blok **Materialen** (niet verplicht) met **Materiaal toevoegen**
  (zoeken in de materiaallijst, aantal met grote knoppen, "Ander materiaal"); uren, notities en materialen gaan in één
  verzoek naar de server. Nergens een prijs (US-05 AC-7, US-60). Details en mockup `t-afmelden-materialen.html`:
  `taakplanning-facturatie.md`, hoofdstuk 3. Bij T2 (afgewerkt) staan de materialen enkel lezen onder de afmelding.
- **Inhoud**: taaknummer, klantnaam en datum ter herkenning; **Gewerkte uren** met grote knoppen **−** en **+** per kwartier, de waarde groot in het midden (`1u30`) en snelkeuzes `0u30`, `1u00`, `1u30`, `2u00`. Hulptekst: "Enkel de tijd bij de klant. De verplaatsing telt niet mee." **Notities** (niet verplicht), groot tekstvak met voorbeeldtekst "Bv. filter vervangen, toestel lekt licht aan binnenunit". Knop **Taak afmelden**, link **Annuleren**.
- Start op 0u00; de knop − is uitgeschakeld op 0u00; maximum 16u00.
- **Foutmeldingen**: "Vul de gewerkte uren in. Dat moet minstens 0u15 zijn." / Notitie te lang (> 2000 tekens): "Je notitie is te lang. Houd het korter dan 2000 tekens."
- **Na bevestigen**: terug naar T1 met "Taak afgemeld. Bedankt!".
- **Rechten**: enkel eigen taak met status Opgepikt.
- **Offline-epic (Gepland #250)**: zonder verbinding wordt de afmelding op de gsm bewaard en later doorgestuurd (zelfde formulier en regels, plus een uitleg bovenaan); de server beslist dan volgens A46. Zie [taakplanning-offline.md](taakplanning-offline.md), 5.4 en 6.
- **Zoals gebouwd (BT-13)**: T3 staat op `/my-tasks/<taaknummer>/complete`. Op T2 is **Afmelden** (Opgepikt) een grote link van 48 px, vast onderaan, met "Tik hierop als het werk klaar is."; de melding "Opgepikt om" zegt nu ook "Meld af als je klaar bent." en de kaart "Bezig" op T1 "Opgepikt om 07:48 · tik om af te melden". Een taak die niet Opgepikt is (nog niet opgepikt, afgewerkt, geannuleerd) stuurt T3 door naar T2; een taak van een collega geeft de gewone "bestaat niet of is niet aan jou toegewezen". De stepper (knoppen van 56 px, snelkeuzes van 44 px) zet de uren per kwartier van 0u00 tot 16u00; de knoppen zijn bij de grens `aria-disabled` (de focus blijft), en schermlezers krijgen de waarde uitgesproken via `formatHoursSpoken` ("1 uur 30 minuten"; bij 0u00 "nog geen uren") in een `aria-live`-zone. Het notitieveld heeft bewust geen `maxlength`, zodat de melding "Je notitie is te lang…" kan verschijnen in plaats van stil afgekapte tekst. `completeTask` (`my-tasks/actions.ts`, `requireRole("technician")` eerst) leest enkel taaknummer, versie, uren (minuten) en notities uit het formulier (Zod: `completionSchema`; limieten uit `src/lib/tasks/limits.ts`). Eén transactie (`completeTaskInTransaction`, `src/lib/tasks/complete.ts`): taak `FOR UPDATE`, eigen profiel `FOR SHARE`, `checkTransition`, versiecontrole, voorwaardelijke update naar Afgewerkt (`updated_by`; `updated_at` via de trigger, ADR-0003) en een rij in `task_completions` met `completed_at` van de databaseklok (`clock_timestamp()`). Succes gaat naar `/my-tasks?completed=1` met "Taak afgemeld. Bedankt!" (`FlashNotice`, hetzelfde component als de bevestigingen bij kantoor; de parameter verdwijnt na tonen).
  - **Dubbel afmelden (keuze van de developer)**: is de taak al door hem afgemeld (Afgewerkt of Gefactureerd), dan is **dezelfde uren en notities** een stille bevestiging (geen tweede rij, niets bijgewerkt, ook niet bij een oude versie). **Andere uren of notities** geven "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw.": een stil "bedankt" zou verbergen dat wat hij tikte weggegooid werd; na herladen toont T2 "Jouw afmelding" met wat bewaard is. De unieke `task_id` is het laatste vangnet.
  - **Versiecontrole**: zoals bij oppikken. Bewerkt kantoor de taak terwijl T3 openstaat, dan volgt "intussen gewijzigd"; **Pagina herladen** behoudt de ingevulde uren en notities. Teruggezet door kantoor geeft dezelfde melding (daarna toont T2 de knop Oppikken); aan een collega gegeven: "Deze taak is niet meer aan jou toegewezen." met kantoornummer en **Terug naar mijn taken** (zonder formulier); geannuleerd: doorsturen naar T2. Geen internet of een technisch probleem: de melding van hoofdstuk 3, de ingevulde gegevens blijven staan.

### B1 Takenoverzicht (backoffice, laptop)

- **Facturatie (Gepland #251)**: (1) bovenaan een melding zodra er voorstellen na te kijken zijn, op bevestiging wachten of de
  dagelijkse run mislukte, met een link naar **Te factureren** (US-66 AC-4, AC-6); (2) op de tab **Afgewerkt** is een taak die in
  een voorstel met Concept, Goedgekeurd, Aangeleverd of Niet factureren zit niet aan te vinken, met de tekst van US-14 AC-7;
  `markInvoiced` weigert ze ook op de server. Mockup `b-taken-facturatie.html` in de map van de epic.
- **Inhoud**:
  - Titel "Taken", knoppen rechts: **Nieuwe taak** (hoofdactie) en **Exporteren**.
  - Statusfilter als tabs met aantallen: **Actief** (Open + Toegewezen + Opgepikt + Afgewerkt, standaard), Open, Toegewezen, Opgepikt, Afgewerkt, Gefactureerd, **Geannuleerd**, Alle. Geannuleerde taken staan dus nooit in "Actief".
  - Filters: **Technieker** (keuzelijst, ook uitgeschakelde techniekers), **Periode van / tot** (op geplande datum; op de tabs **Afgewerkt** en **Gefactureerd** op de dag van afmelden, zie "Periode per status" hieronder). Knop "Filters wissen".
  - Tabel: **Nr.** (`#1042`), Datum + startuur, Klant (+ gemeente), **Soort**, Instructies (eerste regel), Technieker, Status, Uren. Bij Opgepikt staat onder het label "sinds 08:12". Bij gecorrigeerde uren een klein label "gecorrigeerd".
  - Sortering: geplande datum en startuur, oudste eerst; bij Geannuleerd nieuwste eerst; **Gefactureerd** zoals Afgewerkt op het moment van afmelden, nieuwste eerst (issue #93). **Afgewerkt** (beslist door Jurgen, 26/11/2026, zoals de mockup): op afmelddatum (het moment van afmelden), nieuwste eerst, bij gelijke tijd het hoogste taaknummer eerst.
  - Op gsm-breedte wordt de tabel een lijst van kaarten.
- **Tab Afgewerkt** (facturatie): extra kolom met selectievakjes en een vak "Alles selecteren". Zodra iets geselecteerd is, verschijnt een balk: "3 taken geselecteerd — **Markeer als gefactureerd**". Bevestiging: "3 taken markeren als gefactureerd? De uren kunnen daarna niet meer gewijzigd worden." Ook hier staan taaknummer en soort werk in elke rij.
- **Acties**: rij aanklikken → B3; Nieuwe taak → B2; Exporteren → B4; markeren als gefactureerd.
- **Lijst / Kalender (Gepland #249, US-06 AC-5)**: naast de titel "Taken" een schakelaar **Lijst | Kalender** (twee links, `aria-current="page"` op de actieve). Kalender opent B8 uit [taakplanning-kalender.md](taakplanning-kalender.md); daar brengt "Lijst" terug. De lijst zelf verandert niet.
- **Lege toestand**: zonder taken: "Er zijn nog geen taken. Maak je eerste taak aan." + knop **Nieuwe taak**. Met filter zonder resultaat: "Geen taken gevonden voor deze filter." + knop "Filters wissen". Tab Geannuleerd leeg: "Er zijn geen geannuleerde taken."
- **Zoals gebouwd (BT-09)**: `/tasks`, met alles in de URL: `?status=` (tab; zonder = Actief), `?technician=<id>`, `?from=` en `?to=` (grenzen inbegrepen; geplande datum, behalve voor Afgewerkt en Gefactureerd: zie "Periode per status") en `?page=`. Elke parameter wordt apart met Zod gevalideerd; een ongeldige waarde (of een onbekend technieker-id) wordt genegeerd alsof ze er niet stond. De aantallen op de tabs volgen het technieker- en periodefilter. De gebruiker stuurt het filterformulier met de knop **Filteren**; "Filters wissen" behoudt de tab.
  - **Taak-URL (beslist door Jurgen, 25/11/2026)**: een rij linkt naar `/tasks/<taaknummer>` (nummer, klantnaam en op gsm de hele kaart), niet naar een uuid. B3 is gebouwd in BT-10.
  - **Paginering (beslist door Jurgen, 25/11/2026)**: 50 taken per pagina, met **Vorige** en **Volgende** onder de lijst (gewone links die alle filters behouden). Het aantal op de tab blijft het totaal. Een ongeldige pagina geeft pagina 1, een te hoge pagina de laatste. Een andere tab start weer op pagina 1.
  - **Einddatum voor de begindatum (beslist door Jurgen, 25/11/2026)**: bij het veld "Tot en met" staat "De einddatum ligt vóór de begindatum." (`aria-invalid`, `aria-describedby`). Zo'n onmogelijke periode wordt niet toegepast: de lijst en de aantallen tonen de taken zonder periodefilter, en de ingevulde datums blijven in het formulier staan.
  - **"Te laat" (beslist door Jurgen, 25/11/2026)**: het label "Te laat" uit de mockup komt **niet** in B1; het bestaat enkel in T1 (Mijn taken).
  - Zolang er geen taken zijn, staat enkel in het lege vak een knop **Nieuwe taak** (niet ook in de kop). De knop **Exporteren** (BT-16) staat naast **Nieuwe taak** zodra er taken zijn en opent B4.
- **Markeren als gefactureerd, zoals gebouwd (BT-17)**: op de tab Afgewerkt heeft elke rij (tabel en gsm-kaart) een selectievakje met de naam "Selecteer taak #1036, Fam. Hermans", en bovenaan "Alles selecteren op deze pagina". Elk vakje zit in een tikdoel van 44 bij 44 px (opvolgpunt BT-04). **De selectie is per pagina** (de 50 rijen van de pagina; een andere pagina of filter begint met een lege selectie). Zodra er iets geselecteerd is, staat onderaan een balk "3 taken geselecteerd" met **Markeer als gefactureerd**; het aantal staat in een `aria-live`-zone die altijd in de pagina zit. De bevestiging is de dialoog uit de mockup ("3 taken markeren als gefactureerd? De uren van deze taken kunnen daarna niet meer gewijzigd worden. Vergist? Je kan de markering per taak ongedaan maken.").
  - **`markInvoiced`** (`tasks/invoice-actions.ts`, `requireRole("backoffice")` eerst) leest enkel een lijst `<taaknummer>@<versie>` (Zod, hoogstens 50, geen dubbele) en waar het verzoek vandaan komt (`list` of `task`). Eén transactie (`markInvoicedInTransaction`, `src/lib/tasks/invoice.ts`): alle taken in één statement `FOR UPDATE` **op taaknummer gesorteerd** (twee overlappende selecties vergrendelen in dezelfde volgorde, dus geen deadlock), per taak `checkTransition` (Afgewerkt naar Gefactureerd), dan één voorwaardelijke update (`status = 'completed'`) met `invoiced_by`, `updated_by` en `invoiced_at` van de databaseklok (`statement_timestamp()`, voor de hele selectie hetzelfde moment); `updated_at` komt van de trigger (ADR-0003).
  - **Per taak, niet alles of niets** (het ontwerp zegt: enkel Afgewerkt wordt gemarkeerd, de rest wordt gemeld): een taak die al Gefactureerd is, wordt gemeld ("2 taken waren al gefactureerd.") en niet aangeraakt; een taak die intussen **gewijzigd** is (andere versie: uren gecorrigeerd, bewerkt, of niet meer Afgewerkt) wordt niet gemarkeerd en gemeld ("1 taak is intussen gewijzigd en is niet gemarkeerd. Controleer de taak en probeer opnieuw."). _Keuze van de developer_: de gefactureerde uren moeten de uren zijn die de gebruiker zag. De rest van de selectie wordt wel gemarkeerd. Na elk antwoord van de database wordt de lijst ververst (de versies op de pagina zijn dan oud), ook als er niets gemarkeerd werd.
  - **Melding**: groen "3 taken gemarkeerd als gefactureerd. Je vindt ze terug onder "Gefactureerd"." bovenaan de lijst; amber, met de regels over wat niet gemarkeerd werd, als er iets overgeslagen is; "Er is niets gemarkeerd." als niets gelukt is. De melding blijft ook staan als de laatste taak van de pagina gemarkeerd werd en de lijst plaats maakt voor de lege toestand. Een technisch probleem blijft in de dialoog, met de selectie intact.
  - **B3**: een Afgewerkte taak heeft de knop **Markeer als gefactureerd** (dialoog "Markeren als gefactureerd?"), een Gefactureerde taak **Markering ongedaan maken** (dialoog met de tekst van het ontwerp). Beide sturen taaknummer en versie; na succes volgt een redirect naar `/tasks/<nummer>?invoiced=marked` of `?invoiced=unmarked` met "Taak gemarkeerd als gefactureerd." of "Markering ongedaan gemaakt. De taak staat weer op Afgewerkt." (de pagina leest de parameter op de server en toont de melding met `FlashNotice`, dat de parameter uit de URL haalt). Is de taak intussen al gefactureerd of gewijzigd, dan staat de melding in de dialoog met de knop **Pagina herladen**; de taakpagina wordt bij zo'n fout niet ververst (dat zou de dialoog laten verdwijnen). Bij Gefactureerd toont het blok Afmelding "gefactureerde uren · vergrendeld" met de uitleg uit de mockup. `unmarkInvoicedInTransaction` zet de taak terug op Afgewerkt en wist `invoiced_at` en `invoiced_by`; een taak die niet (meer) Gefactureerd is, geeft "intussen gewijzigd" in plaats van een stil succes.
  - **Tab Afgewerkt zoals de mockup (beslist door Jurgen, 26/11/2026)**: de kolom **Afgemeld** (dag van afmelden, Belgische tijd, `ma 23/11`) vervangt "Gepland", er is geen kolom Status (alles is Afgewerkt), en onder de tabs staat "Afgewerkte taken die nog niet gefactureerd zijn, nieuwste eerst. Gefactureerd? Vink ze aan en markeer ze." Ook op de gsm-kaarten (`#1036 · ma 23/11`, zonder statuslabel). De andere tabs blijven ongewijzigd.
  - **Open punten**: `correctHours` (BT-15) moet de taakrij aanraken (`updated_by`), zodat de versie verspringt en markeren een correctie na het openen van de lijst opmerkt.
- **Offline-epic (Gepland #250)**: een balk bovenaan "2 offline afmeldingen wachten op je beslissing" met links naar de taken, en het label "Afmelding te verwerken" in de rij. Zie [taakplanning-offline.md](taakplanning-offline.md), 5.10.
- **Rechten**: enkel backoffice.

### B2 Taak aanmaken / bewerken (backoffice)

Eén formulier in drie blokken. Verplichte velden met een sterretje en de legende "* verplicht".

1. **Klant** *: zoekveld (typ een deel van de naam, telefoon of gemeente; toont max. 8 resultaten).
   - Klant gekozen: kaartje met naam, adres en telefoon, en link "Andere klant kiezen".
   - Niet gevonden: knop **+ Nieuwe klant** opent extra velden: Naam *, Telefoon, E-mail, Opmerkingen. Het adres van de nieuwe klant wordt het adres uit blok 2. De klant wordt bewaard samen met de taak.
2. **Locatie** *: Straat en nummer *, Postcode *, Gemeente *. Bij het kiezen van een klant worden deze ingevuld met het klantadres; aanpasbaar per taak (US-07). Hulptekst: "Wijzig je hier het adres, dan geldt dat enkel voor deze taak."
3. **Taak**:
   - **Soort werk** * (P6): drie keuzerondjes naast elkaar: **Nazicht**, **Onderhoud**, **Herstelling**. Geen standaardkeuze, zodat er bewust gekozen wordt.
   - Instructies * (tekstvak, eerste regel is de korte omschrijving in lijsten: hulptekst zegt dat), Datum *, Startuur * (per kwartier), Geschatte duur (niet verplicht, per kwartier), **Technieker**: keuzelijst met enkel actieve techniekers + optie "Nog niet toewijzen".
   - **Gepland (#249, US-01 AC-3 en AC-6)**: **Geschatte duur** \* wordt verplicht: keuzelijst van 0u15 tot 8u00 per kwartier (K8), bij een nieuwe taak op **0u45**, zonder de optie "Niet ingevuld"; hulptekst "Standaard 0u45. Hoe lang de technieker ongeveer bij de klant is, zonder de rit." Foutmelding bij een ontbrekende of ongeldige waarde: "Kies hoe lang de taak ongeveer duurt, per kwartier." **Startuur** krijgt de hulptekst "Het uur waarop de technieker bij de klant aankomt." (A25). Bestaande taken zonder duur krijgen 45 minuten (A38, BT-K01).

- **Knoppen**: **Taak bewaren** (hoofdactie), **Annuleren** (verlaat het formulier zonder te bewaren).
- **Statusregel bij bewaren**: technieker gekozen → Toegewezen; "Nog niet toewijzen" → Open.
- **Taaknummer**: wordt bij het bewaren automatisch toegekend en staat daarna bovenaan B3 en in de bevestiging ("Taak #1051 bewaard.").
- **Bewerken**:
  - Titel "Taak #1043 bewerken".
  - Kan bij Open, Toegewezen en Opgepikt. Bij Afgewerkt, Gefactureerd en Geannuleerd is er geen knop Bewerken (US-04).
  - Bij Toegewezen kan de technieker gewijzigd worden (taak verschuift naar de lijst van de nieuwe technieker), of op **"Nog niet toewijzen"** gezet worden (P2): de taak gaat dan terug naar Open en verdwijnt uit de lijst van de technieker. Hulptekst onder de keuzelijst zegt dat.
  - Bij Opgepikt is de keuzelijst Technieker uitgeschakeld met de uitleg "Deze taak is opgepikt. Gebruik 'Terugzetten' om een andere technieker te kiezen."
  - Soort werk kan gewijzigd worden zolang de taak bewerkt kan worden.
- **Foutmeldingen**: "Kies een klant of maak een nieuwe klant aan." / "Vul de straat en het huisnummer in." / "Vul een geldige postcode in (4 cijfers)." / "Vul de gemeente in." / "Kies het soort werk: nazicht, onderhoud of herstelling." / "Beschrijf wat de technieker moet doen." / "Kies een datum." / "Kies een startuur." / Gekozen technieker intussen uitgeschakeld: "Kevin Wouters is niet meer actief. Kies een andere technieker."
  - Datum in het verleden is toegestaan (bv. iets achteraf inplannen), maar toont de waarschuwing "Deze datum ligt in het verleden."
- **Zoals gebouwd (BT-08, aanmaken)**: `/tasks/new`. De klantenzoeker zoekt na een korte pauze (vanaf 2 tekens) op naam, telefoon of gemeente en toont maximaal 8 klanten; met de pijl-omlaag springt de focus naar het eerste resultaat. De drie toestanden (zoeken, klant gekozen, nieuwe klant) blijven in de pagina staan en worden enkel verborgen, zodat wat bij een nieuwe klant getypt werd niet verloren gaat als je even terug gaat zoeken. De foutsamenvatting luidt "De taak is niet bewaard. Vul de 5 gemarkeerde velden in." (zoals in de mockup) en krijgt de focus en is een `FocusAlert` zonder `role="alert"` (anders wordt ze dubbel voorgelezen; zo ook de samenvatting van het bewerkformulier B2 en van het klantformulier B6, issue #166); bij een technisch probleem staat daar enkel de melding van het scherm. De waarschuwing "Deze datum ligt in het verleden." is een melding, geen fout. Een formulier dat geweigerd wordt, behoudt alles wat getypt en gekozen werd. Na het bewaren gaat de gebruiker naar B3 (`/tasks/<nummer>?saved=1`) met "Taak #1051 bewaard." (BT-10; in BT-08 was dat tijdelijk `/tasks?saved=<nummer>`). Een uitgenodigde technieker die nog geen wachtwoord koos staat niet in de keuzelijst (hij kan niet aanmelden en zou de taak nooit zien); "Nog niet toewijzen" is altijd de eerste keuze.
- **Rechten**: enkel backoffice.

### B3 Taak (backoffice)

- **Facturatie (Gepland #251)**: bij een afgewerkte taak (1) een blok **Materialen** met prijs en bedrag en correcties met reden
  (US-61); (2) een blok **Factuurvoorstel** met een link naar het voorstel; (3) **Uren corrigeren** en de materiaalknoppen zijn
  vergrendeld zolang de taak in een goedgekeurd, aangeleverd of gefactureerd voorstel zit, met de uitleg van US-12 AC-5, en een
  correctie in een concept herberekent het voorstel (US-12 AC-4); (4) **Markeer als gefactureerd** verdwijnt zodra de taak in
  een voorstel zit (US-14 AC-7); (5) een taak die via een voorstel gefactureerd is, toont het factuurnummer en een link, zonder
  **Markering ongedaan maken** (US-14 AC-4, AC-5). De tabel "Acties per status" hieronder geldt voor taken die in geen
  voorstel zitten. Mockup `b-taak-materialen.html` in de map van de epic.
- **Inhoud**: `Taak #1043` en statuslabel, titel = klantnaam, daaronder **soort werk**, geplande datum en startuur, technieker. Blokken **Klant**, **Locatie**, **Instructies**, en een **Tijdlijn**: Aangemaakt (wie, wanneer), Toegewezen aan, Opgepikt om, Afgemeld om, Uren gecorrigeerd, Gefactureerd (wie, wanneer), **Geannuleerd** (wie, wanneer, reden).
- Blok **Afmelding** (vanaf Afgewerkt): **Gewerkte uren** groot (de geldende uren), notities van de technieker, afgemeld door en om. Bij een correctie: "Oorspronkelijk door Kevin Wouters ingevuld: 2u00. Gecorrigeerd naar 1u30 door Sofie Peeters op 23/11 om 14:05. Reden: …"
- Blok **Geannuleerd** (enkel bij die status): grijze balk bovenaan "Deze taak is geannuleerd op ma 23/11 om 11:20 door Sofie Peeters. Reden: klant heeft zelf afgezegd." De rest van de taak blijft leesbaar.
- **Acties per status**:

  | Status       | Acties                                                                                                                      |
  | ------------ | --------------------------------------------------------------------------------------------------------------------------- |
  | Open         | **Bewerken** (o.a. technieker kiezen), Taak annuleren                                                                       |
  | Toegewezen   | **Bewerken** (o.a. andere technieker of "Nog niet toewijzen"), Taak annuleren                                               |
  | Opgepikt     | **Terugzetten**, Bewerken (zonder technieker)                                                                               |
  | Afgewerkt    | **Markeer als gefactureerd**, Uren corrigeren                                                                               |
  | Gefactureerd | **Markering ongedaan maken** (bevestiging: "De taak staat dan terug op Afgewerkt en de uren kunnen weer gewijzigd worden.") |
  | Geannuleerd  | Geen acties (enkel lezen)                                                                                                   |

- **Dialoog Taak annuleren** (P2): titel "Taak #1043 annuleren?". Tekst: "Gebruik dit als de afspraak niet meer doorgaat, bv. omdat de klant afzegt. De taak verdwijnt uit de planning en uit de lijst van Kevin Wouters. Ze blijft bewaard onder 'Geannuleerd'. Annuleren kan je niet ongedaan maken: moet het werk toch gebeuren, maak dan een nieuwe taak aan." Veld **Reden** (niet verplicht, max. 500 tekens, voorbeeld "Bv. klant heeft zelf afgezegd"). Knoppen **Taak behouden** en **Taak annuleren** (rood). Resultaat: status Geannuleerd, melding "Taak #1043 is geannuleerd."
  - Opgepikte taak annuleren: eerst **Terugzetten**, dan annuleren. Zo weet de technieker via kantoor dat hij niet hoeft te gaan.
  - Foutmelding als de technieker de taak intussen opgepikt heeft: "Kevin Wouters heeft deze taak intussen opgepikt. Bel hem eerst; zet de taak daarna terug als ze echt niet doorgaat."
- **Dialoog Terugzetten**: uitleg "Gebruik dit als de taak niet kon doorgaan, bv. de klant was niet thuis." Velden: Technieker (standaard de huidige, enkel actieve), Datum, Startuur (standaard de huidige). Knop **Terugzetten**. Resultaat: status Toegewezen; tijdstip van oppikken wordt gewist.
- **Dialoog Uren corrigeren**: toont "Ingevuld door Kevin Wouters: 2u00". Velden **Nieuwe uren** * (per kwartier) en **Reden** *. Knop **Correctie bewaren**. Foutmeldingen: "Vul de nieuwe uren in. Dat moet minstens 0u15 zijn." / "Geef een reden voor de correctie, bv. 'pauze niet afgetrokken'." / Status intussen Gefactureerd: "Deze taak is al gefactureerd. Maak eerst de markering ongedaan als je de uren wilt wijzigen."
- **Lege toestand**: n.v.t. (onbestaande taak: "Deze taak bestaat niet (meer)." met link naar B1).
- **Rechten**: enkel backoffice.
- **Gepland (#249)**, details in [taakplanning-kalender.md](taakplanning-kalender.md), hoofdstuk 3.6:
  - **Adres niet gevonden (US-01 AC-4)**: na bewaren, onder "Taak #1051 bewaard.", een gele melding "We vinden het adres … niet op de kaart. De reistijd naar deze taak kan niet berekend worden. Kijk het adres na en pas het aan via Bewerken." De taak is wel bewaard; antwoordt de routedienst niet, dan geen melding (A35).
  - **Vastzetten (Could, US-26)**: bij Open en Toegewezen de knop **Vastzetten**; daarna het label "vast" met slotje, de uitleg "Deze taak staat vast: automatisch plannen laat ze op haar plaats." en de knop **Losmaken**.
- **Offline-epic (Gepland #250)**: de tijdlijn toont bij een offline oppikking of afmelding het tijdstip op de gsm en het tijdstip van ontvangst; een nieuw blok "Offline afmelding niet aanvaard" met **Uren overnemen** en **Afwijzen** (nieuwe statusovergangen naar Afgewerkt, keuze K-O1). Zie [taakplanning-offline.md](taakplanning-offline.md), 5.11 en 7.2.
- **Zoals gebouwd (BT-10)**: `/tasks/<taaknummer>` (B3, enkel lezen) en `/tasks/<taaknummer>/edit` (B2 in bewerkmodus).
  - **Nummer in de URL**: strikt gevalideerd met Zod (`parseTaskNumber`: enkel cijfers, geen voorloopnul, geen teken, hoogstens 9 cijfers). Een ongeldig en een onbestaand nummer geven dezelfde pagina "Deze taak bestaat niet (meer)." met een link naar B1. De rolcontrole gebeurt eerst: een technieker ziet voor elk nummer "Deze pagina is niet voor jou bedoeld", dus er lekt niet of een taak bestaat. De bevestiging "Taak #1043 bewaard." komt van `?saved=1` (alleen die waarde; het nummer komt uit de pagina zelf). `/tasks?saved=` bestaat niet meer.
  - **Wat B3 toont**: info, de blokken Instructies, Locatie, Klant (telefoon als bel-link, opmerking), Technieker en Tijdlijn, vanaf Afgewerkt het blok Afmelding (geldende uren groot, bij een correctie het origineel, wie, wanneer en waarom; notities; afgemeld door) en bij Geannuleerd de grijze balk met wie, wanneer en reden. De tijdlijn is een pure functie van de velden (`buildTimeline`), zonder statusgeschiedenis. **Datums zonder jaartal (beslist door Jurgen, 25/11/2026)**: op B3 (planning, tijdlijn, afmelding en annuleringsbalk) staat `ma 23/11 om 11:20`; valt de datum niet in het huidige jaar (Belgische tijd), dan met jaartal (`ma 23/11/2025`). Dat is de optie `omitCurrentYear` van `formatDate` in `src/lib/time/format.ts`; alle andere schermen houden de volledige datum.
  - **Acties in B3**: enkel **Bewerken** (Open, Toegewezen, Opgepikt) en bij Open de link "Technieker kiezen". Terugzetten (BT-14, hieronder) staat er sinds BT-14 bij; Taak annuleren (BT-14b, hieronder), Uren corrigeren (BT-15) en gefactureerd markeren/ongedaan maken (BT-17) komen met hun eigen bouwtaak.
  - **`updateTask`** (`tasks/actions.ts`, `requireRole("backoffice")` eerst, Zod via `parseUpdateTask`, daarna `updateTaskInTransaction` in `src/lib/tasks/update.ts`, in één transactie): (1) de taak wordt gelezen met `FOR UPDATE`, zodat een gelijktijdige bewerking, oppikken of annuleren wacht; (2) de status wordt onder het slot opnieuw gecontroleerd: bewerken kan enkel bij Open, Toegewezen en Opgepikt (`canEditTask`), anders "Deze taak is afgewerkt/gefactureerd/geannuleerd en kan niet meer bewerkt worden."; (3) **verloren updates**: het formulier stuurt de `version` mee, de `updated_at` waarmee het geopend werd, als tekst in een vast UTC-formaat met microseconden (`2026-11-25T18:44:00.123456Z`, via `to_char`, dus onafhankelijk van DateStyle en TimeZone van de sessie). De database vergelijkt die met de huidige waarde (`updated_at = $version::timestamptz`); verschilt ze, dan wordt niets bewaard en komt "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw." met een knop **Pagina herladen**. Een databasetrigger (`tasks_set_updated_at`, migratie 0005, ADR-0003, beslist door Jurgen 25/11/2026, issue #70) zet `updated_at` bij elke update, ook bij raw SQL, zodat geen enkele schrijver het kan vergeten; `updateTask` zet het zelf niet meer; (4) een technieker wordt gelezen met `FOR SHARE` en gecontroleerd zoals bij `createTask` (hetzelfde `lockAssignee`, dus dezelfde regel van BT-07: actief, geen openstaande uitnodiging); (5) `checkTransition` met `updateTask`, dan een voorwaardelijke update (`WHERE id AND status AND updated_at = version`). Met technieker wordt de taak Toegewezen, zonder Open (P2); een Opgepikte taak blijft Opgepikt met dezelfde technieker en hetzelfde `picked_up_at`; een andere technieker voor een Opgepikte taak wordt geweigerd. `updated_by` is de gebruiker, `updated_at` komt van de trigger, en `created_by`, `created_at` en het nummer blijven. Ook de klant kan gewijzigd worden (een andere bestaande, of een nieuwe die in dezelfde transactie bewaard wordt).
  - **Formulier**: hetzelfde `TaskForm` en dezelfde klantenzoeker als bij aanmaken. De keuzelijst Technieker bevat ook de huidige technieker als hij niet meer aangeboden wordt (bewaren geeft dan zijn melding "niet meer actief"). Bij een opgepikte taak is de keuzelijst uitgeschakeld en wordt er geen technieker verstuurd. De knoppen zijn **Wijzigingen bewaren** en **Annuleren** (terug naar B3). Na het bewaren volgt B3 met "Taak #1043 bewaard."; die melding haalt `?saved=1` uit het adres (`FlashNotice`), zodat herladen ze niet opnieuw toont. Een taak die niet bewerkt kan worden, toont op `/edit` enkel de reden en een link terug.

- **Zoals gebouwd (BT-14, Terugzetten)**: bij een Opgepikte taak staan in B3 de knoppen **Bewerken** (outline) en **Terugzetten** (hoofdactie, zoals de mockup). De dialoog heeft de tekst van de mockup en de velden **Technieker** (enkel actieve techniekers met wachtwoord; standaard de huidige, is die niet meer kiesbaar dan "Kies een technieker"), **Datum** (standaard de huidige geplande datum) en **Startuur** (standaard het huidige, per kwartier). Er is geen "Nog niet toewijzen": een technieker is verplicht. De dialoog verstuurt zijn formulier zelf (`onSubmit`), zodat React het na een weigering niet terugzet naar de oude waarden; sluiten wist de toestand en elke opening start met de huidige planning.
  - **`resetTask`** (`tasks/actions.ts`, `requireRole("backoffice")` eerst) leest uit het formulier enkel het taaknummer, de versie (`updated_at` van de pagina), de technieker, de datum en het startuur (Zod: `parseResetTaskForm`); nooit de status, `picked_up_at` of de gebruiker. Eén transactie (`resetTaskInTransaction`, `src/lib/tasks/reset.ts`): (1) taak `FOR UPDATE`; (2) status moet nog Opgepikt zijn en de versie moet kloppen, anders "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw." met **Pagina herladen** (afgemeld door de technieker, al teruggezet of bewerkt door een collega); (3) gekozen technieker `FOR SHARE` (regel van BT-07: actief, wachtwoord gekozen; anders de melding onder het veld); (4) `checkTransition` (`resetTask`); (5) voorwaardelijke update: status Toegewezen, technieker, datum en startuur gezet, `picked_up_at` gewist, `updated_by`; `updated_at` via de trigger (ADR-0003). Een afgemelde taak (Afgewerkt of later) kan niet terug: het ontwerp kent die overgang niet, en `task_completions` blijft onaangeroerd.
  - **Na het terugzetten**: redirect naar `/tasks/<nummer>?reset=1` met "Taak teruggezet. Ze staat opnieuw op Toegewezen bij Kevin Wouters, voor di 24/11 om 08:00." (alleen als de taak op dat moment nog Toegewezen is; de parameter verdwijnt na tonen). De technieker die afmeldt of oppikt met een oude pagina krijgt de meldingen van BT-12 en BT-13.

- **Zoals gebouwd (BT-14b, Taak annuleren)**: bij een Open of Toegewezen taak staat in B3 de knop **Taak annuleren** (outline, rode tekst, vóór **Bewerken**, zoals de mockup). De dialoog heeft de tekst van de mockup (zonder "en uit de lijst van …" bij een Open taak), het veld **Reden** (niet verplicht, 500 tekens) en de knoppen **Taak behouden** en **Taak annuleren** (rood). Reden is vrije tekst, zoals het ontwerp nu zegt (open klantvraag, zie hoofdstuk 11).
  - **`cancelTask`** staat in `tasks/cancel-actions.ts` (niet in `tasks/actions.ts`, zoals `invoice-actions.ts`), met `requireRole("backoffice")` eerst. Het formulier levert enkel taaknummer, versie en reden (Zod: `parseCancelTaskForm`); nooit de status, de gebruiker of een tijdstip. Eén transactie (`cancelTaskInTransaction`, `src/lib/tasks/cancel.ts`): (1) taak `FOR UPDATE`; (2) onder het slot opnieuw de status: **Opgepikt** geeft "Kevin Wouters heeft deze taak intussen opgepikt. Bel hem eerst; zet de taak daarna terug als ze echt niet doorgaat." (met **Pagina herladen**, zodat Terugzetten verschijnt); Afgewerkt, Gefactureerd of al Geannuleerd geeft "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw." (keuze van de developer: ook voor "al geannuleerd door een collega", het ontwerp kent daar geen aparte tekst voor); (3) `checkTransition` (`cancelTask`); (4) de versie (`updated_at` van de pagina; een bewerking door een collega geeft "intussen gewijzigd"); (5) voorwaardelijke update: status Geannuleerd, `cancelled_by`, `cancelled_at` met de databaseklok (`clock_timestamp()`), reden en `updated_by`; de technieker blijft op de taak staan voor de historiek; `updated_at` via de trigger (ADR-0003).
  - **Na het annuleren**: redirect naar `/tasks/<nummer>?cancelled=1` met "Taak #1043 is geannuleerd." (alleen als de taak Geannuleerd is; `FlashNotice` met `param="cancelled"`). De pagina's van de technieker worden ververst: de taak staat niet meer in Mijn taken en T2 toont "Deze taak is geannuleerd door kantoor." (BT-11, BT-12, BT-13). De dialoog verstuurt zijn formulier zelf (`onSubmit`), zodat de reden na een weigering blijft staan.
- **Zoals gebouwd (BT-15, Uren corrigeren)**: bij een Afgewerkte taak staat in B3 de knop **Uren corrigeren** (outline, naast "Markeer als gefactureerd"); bij Gefactureerd ontbreekt ze en staan de uren vergrendeld. De dialoog toont "Ingevuld door Kevin Wouters: 2u00. De oorspronkelijke uren blijven zichtbaar.", een keuzelijst **Nieuwe uren** (0u15 tot 16u00 per kwartier, standaard de uren die nu gelden) en een verplichte **Reden** (max. 500 tekens), en bewaart met **Correctie bewaren**. Zoals bij Terugzetten verstuurt de dialoog zelf (`onSubmit`), zodat een weigering bewaart wat gekozen en getypt werd.
  - **`correctHours`** (`tasks/actions.ts`, `requireRole("backoffice")` eerst; Zod `parseCorrectHoursForm`: nummer, versie, uren, reden; nooit status, originele uren of gebruiker). Eén transactie (`correctHoursInTransaction`, `src/lib/tasks/correct-hours.ts`): (1) taak `FOR UPDATE`; (2) status onder het slot: enkel Afgewerkt, Gefactureerd geeft "Deze taak is al gefactureerd. Maak eerst de markering ongedaan als je de uren wilt wijzigen." (met **Pagina herladen**), andere statussen "intussen gewijzigd"; `checkTransition` (`correctHours`); (3) versiecontrole, ook voor een tweede correctie vanaf dezelfde pagina; (4) **de taakrij wordt bijgewerkt** (`updated_by`), zodat de trigger (ADR-0003) `updated_at` verzet: zo merkt "Markeer als gefactureerd" (BT-17) een correctie na het openen van de lijst op, en meldt die taak als gewijzigd; (5) de correctie komt in `task_completions` (uren, reden, `corrected_by`, `corrected_at` met de klok van de database); `worked_minutes` blijft altijd staan (A19). Een nieuwe correctie vervangt de vorige: enkel de laatste correctie blijft bewaard (**beslist door Jurgen, 26/11/2026**). Een correctie naar dezelfde uren als het origineel is toegelaten en geldt als "gecorrigeerd" (**beslist door Jurgen, 26/11/2026**). Na het bewaren: `/tasks/<nummer>?corrected=1` met "Uren gecorrigeerd naar 1u30.".
  - De technieker ziet na een correctie zijn eigen ingevulde uren (V21); het label "gecorrigeerd" staat in het overzicht (B1) en in B3 (Afmelding en tijdlijn), niet in "Mijn taken".

### B4 Exporteren (backoffice)

- **Facturatie (Gepland #251)**: de export blijft ongewijzigd (US-13, nu Should; A75). Enkel de uitleg krijgt een zin: "Taken
  die vanaf <startdatum> afgemeld zijn, worden via factuurvoorstellen gefactureerd (menu Facturatie). Deze export blijft
  bestaan als overzicht." Het exportbestand voor het boekhoudpakket is een ander bestand (F5 in `taakplanning-facturatie.md`).
- **Inhoud**: uitleg "Download de afgewerkte taken van een periode. Het bestand opent in Excel." Velden **Van** * en **Tot en met** * (standaard: de vorige maand), keuze **Welke taken**: "Enkel nog te factureren (Afgewerkt)" (standaard) of "Afgewerkt en gefactureerd". Voorbeeld van de kolommen. Knop **Download**.
- **Formaat** (K3, beslist): CSV dat rechtstreeks in Excel opent, zie hoofdstuk 6.
- **Periode** = de datum waarop de technieker de taak afmeldde, hoogstens 1 jaar (366 dagen; beslist door Jurgen, 27/11/2026): "De periode is te lang. Kies hoogstens 1 jaar (366 dagen)."
- **Kolommen in het bestand**: **Taaknummer**, Datum (de dag van afmelden), Klant, Adres, Technieker, **Soort werk**, Omschrijving (instructies), Gewerkte uren (decimaal, `1,5`), Notities, Status. Gewerkte uren = gecorrigeerde uren als die er zijn, anders de uren van de technieker. Geannuleerde taken komen nooit in de export.
- **Na de download**: melding "Het bestand met 12 taken is gedownload. Markeer de taken als gefactureerd zodra je ze gefactureerd hebt." met link naar B1, tab Afgewerkt, met dezelfde periode.
- **Foutmeldingen**: "Er zijn geen afgewerkte taken tussen 01/11/2026 en 30/11/2026. Er is niets te exporteren." / "De einddatum ligt vóór de begindatum." (dezelfde tekst als de periodefilter van B1) / "Kies een begin- en einddatum."
- **Rechten**: enkel backoffice.
- **Offline-epic (Gepland #250)**: een elfde kolom **Ontvangen** (enkel bij een offline afmelding); de kolom Datum en de periode volgen bij een offline afmelding de dag op de gsm (A50, V53). Zie [taakplanning-offline.md](taakplanning-offline.md), 5.12.

- **Zoals gebouwd (BT-16)**: B4 staat op `/tasks/export`, het bestand komt van `GET /tasks/export/download?from=…&to=…&scope=completed|all` (`route.ts`, `requireRole("backoffice")` eerst; geen sessie of andere rol geeft 401/403/503 en nooit een bestand). De parameters worden met Zod gecontroleerd (`src/lib/validation/export.ts`, dezelfde datumregels als B1); een fout of een lege periode stuurt met een 303 terug naar `/tasks/export` (vast pad, enkel gecontroleerde waarden in de query: geen open redirect) met `?problem=missing|reversed|scope|empty`, en de pagina toont de meldingen van het ontwerp. De pagina start met de vorige maand (Belgische tijd). Het formulier is een gewoon GET-formulier (werkt ook zonder script: het bestand wordt dan gedownload, zonder melding); met script wordt het bestand opgehaald, bewaard en verschijnt "Het bestand met 12 taken is gedownload (…)" met de link naar `/tasks?status=completed&from=…&to=…`.
  - **Bestand**: puntkomma, UTF-8 met BOM, regels met CRLF, decimale komma (`1,25`; niet afgerond: de uren staan per kwartier opgeslagen), taaknummer als gewoon getal, `Content-Disposition: attachment; filename="taken-<van>-tot-<tot>.csv"` (enkel uit gecontroleerde datums), `Cache-Control: no-store`. **Formule-injectie**: tekstcellen die met `=`, `+`, `-`, `@`, een tab of een regelterugloop (CR) beginnen krijgen een `'` (het ontwerp noemt enkel de eerste vier; tab en CR zijn de aanvulling van OWASP). Cellen met `;`, `"` of een regeleinde staan tussen aanhalingstekens. Het bestand bevat enkel de tien kolommen van het ontwerp: geen telefoon, e-mail of id's van de klant. De server logt bij een fout enkel de soort fout.
  - **Periode**: de dag van afmelden (`task_completions.completed_at`, Belgische tijd, begin- en einddag inbegrepen; een bereik op het tijdstip, dus correct bij zomer- en wintertijd, ook op de dagen van 23 en 25 uur). Hoogstens 366 dagen (`MAX_EXPORT_DAYS`). De helper staat op één plaats (`src/lib/tasks/completion-period.ts`) en wordt door de export én door B1 gebruikt.
  - **Kolom Datum** is de dag van afmelden (beslist door Jurgen, 27/11/2026), niet de geplande dag; de volgorde is de dag van afmelden, dan het taaknummer.
  - **Einddatum**: dezelfde dag als begin is toegelaten (een export van één dag); enkel een einddatum vóór de begindatum geeft "De einddatum ligt vóór de begindatum.".
  - **Eerste bezoek**: zonder datums en zonder `?problem=` in de URL start B4 met de vorige maand en toont geen enkele melding. Na een fout blijven de ingevulde dagen staan (ook een lege dag blijft leeg, met `aria-invalid` op dat veld).
  - **Afronding (klantvraag #53 nog open)**: geen afronding; de uren zijn die van de technieker of de correctie, per kwartier. Komt het antwoord, dan wordt het een kleine aanpassing in `src/lib/export/csv.ts`.
  - **Streaming (issue #254)**: het bestand wordt in blokken van 500 taken als stroom verstuurd (`csvChunks`, `csvByteStream` in `src/lib/export/csv.ts`; `buildCsv` is daaruit afgeleid), zonder `Content-Length`. Zo geldt de grens van 4,5 MB van Vercel voor een niet-gestreamd antwoord niet. De auditregel `tasks_exported` blijft vóór de eerste byte geschreven (geen bestand zonder spoor, ook niet bij een afgebroken download); ze zegt dus "gelukt" met het aantal rijen dat bedoeld was, ook als de browser halverwege afbreekt. **Een fout aan de serverkant halverwege** (een rij die niet geschreven kan worden, een time-out of de geheugenlimiet van de functie): de status 200 is dan al verstuurd, dus de stroom eindigt met een fout of de verbinding valt weg. De browser meldt een mislukte download (het formulier toont "Het bestand kon niet worden gemaakt") en bewaart geen half bestand dat compleet lijkt; een rij die niet geschreven kan worden, logt de app zelf (enkel het fouttype, zonder gegevens van de rij); een time-out of de geheugenlimiet stopt de functie, en dan logt enkel het platform (Vercel) de fout. De auditregel staat er dan al en zegt "gelukt".
  - **Vervallen sessie**: stuurt de route met script naar de aanmeldpagina door, dan volgt het formulier die (zelfde site), in plaats van een foutmelding te tonen.
- **Periode per status in B1 (BT-16, beslist door Jurgen, 27/11/2026)**: de periode van B1 filtert voor taken met status **Afgewerkt of Gefactureerd** op de **dag van afmelden** (Belgische tijd, beide dagen inbegrepen, zoals de export), voor alle andere statussen op de **geplande dag**. Dat wordt per taak beslist, niet per tab (`extraConditions` in `src/lib/tasks/overview.ts`), zodat de tellingen kloppen: het getal op een tab is wat de tab toont met dezelfde periode, **Actief** en **Alle** zijn de som van hun statussen (dus Actief telt Afgewerkt op afmelddag en Open, Toegewezen en Opgepikt op geplande dag). Zo toont de link "Naar de afgewerkte taken" uit de export exact de taken van het bestand (een taak gepland op 31/10 en afgemeld op 03/11 zit in het novemberbestand én in de link). Bij die twee tabs staat onder de filters "Bij deze tab geldt de periode voor de dag waarop de taak is afgemeld.". **Opvolging (issue #93, op verzoek van Jurgen in de review van BT-16)**: de tab **Gefactureerd** toont nu ook de kolom **Afgemeld** (in plaats van Gepland; de kolom Status blijft, ook op de gsm-kaarten `#1036 · ma 23/11`) en sorteert zoals Afgewerkt op het moment van afmelden, nieuwste eerst, bij gelijke tijd het hoogste taaknummer eerst; zo toont en volgt de lijst dezelfde dag als de periode. Ook op **Actief** en **Alle** staat onder de filters een uitleg, omdat daar dezelfde gemengde regel geldt: "Bij afgewerkte taken geldt de periode voor de dag waarop de taak is afgemeld, bij de andere taken voor de geplande dag." (Actief) en "Bij afgewerkte en gefactureerde taken geldt de periode voor de dag waarop de taak is afgemeld, bij de andere taken voor de geplande dag." (Alle). Op Open, Toegewezen, Opgepikt en Geannuleerd is er geen uitleg nodig: daar geldt enkel de geplande dag. `/tasks/export?scope=all` zonder datums toont geen foutmelding meer maar begint met de vorige maand (al opgelost in BT-16; een test bewaakt het).

### B5 Klanten (backoffice)

- **Inhoud**: zoekveld (naam, gemeente, telefoon), knop **Nieuwe klant**, tabel: Naam, Adres, Telefoon, Aantal taken, Laatste taak. Klik → B6.
- **Lege toestand**: "Er zijn nog geen klanten. Klanten worden ook automatisch toegevoegd als je een taak voor een nieuwe klant aanmaakt." + knop **Nieuwe klant**. Zoeken zonder resultaat: "Geen klant gevonden voor 'xyz'."
- **Rechten**: enkel backoffice.

### B6 Klant aanmaken / bewerken (backoffice)

- **Facturatie (Gepland #251)**: een blok **Facturatie** met soort klant (particulier of onderneming), ondernemingsnummer,
  een apart facturatieadres en het klantnummer in het boekhoudpakket (US-65), en onder de taken de **factuurvoorstellen** van
  de klant (US-72 AC-3). Mockup `b-klant-facturatie.html` in de map van de epic.
- **Inhoud**: Naam *, Straat en nummer, Postcode, Gemeente, Telefoon, E-mail, Opmerkingen (bv. "Sleutel bij de buren op nr. 14"). Bij bewerken eronder: lijst van de taken van deze klant (taaknummer, datum, soort werk, technieker, status, ook geannuleerde), klik → B3. Knop **Nieuwe taak voor deze klant** → B2 met de klant ingevuld.
- **Knoppen**: **Klant bewaren**, Annuleren.
- **Foutmeldingen**: "Vul de naam van de klant in." / "Dit e-mailadres is niet geldig. Controleer het of laat het leeg." / "Vul een geldige postcode in (4 cijfers)."
- Een adreswijziging bij de klant past bestaande taken **niet** aan (de taak heeft een eigen locatie).
- **Rechten**: enkel backoffice. Verwijderen of anonimiseren van klanten zit niet in deze versie (zie hoofdstuk 10, P8).
- **Zoals gebouwd (BT-18)**: `/customers` (B5), `/customers/new` en `/customers/<id>` (B6). B5 zoekt via `?q=` op naam, gemeente en telefoon (gewoon GET-formulier; **beslist door Jurgen, 26/11/2026**: de zoekterm staat in de URL, zoals de filters van B1), sorteert op naam en toont 50 klanten per pagina. "Taken" telt alle taken, ook geannuleerde. **"Laatste taak" (beslist door Jurgen, 26/11/2026)** is de geplande dag van de laatste uitgevoerde taak, dus de laatste taak met status Afgewerkt of Gefactureerd; geannuleerde en nog niet uitgevoerde taken (Open, Toegewezen, Opgepikt) tellen niet, en zonder uitgevoerde taak staat er "Nog geen" (op de gsm-kaart: "1 taak · laatste uitgevoerd: nog geen", zodat laptop en gsm hetzelfde zeggen; opvolgpunt #76). Waarom de geplande dag: alle lijsten tonen de geplande dag, het is een kolom van `tasks` zonder extra join, en een taak wordt in de praktijk op de geplande dag uitgevoerd; de afmelddatum zou een tijdstip zijn dat omgerekend moet worden naar de Belgische dag. Zoeken op telefoon negeert spaties aan beide kanten (`014412287` vindt `014 41 22 87`), ook in de klantenzoeker van het taakformulier (`customerMatchCondition`); als spatie tellen spatie, tab, regeleinden en de harde spatie, in JavaScript en SQL met exact dezelfde tekens. `createCustomer` en `updateCustomer` (`requireRole("backoffice")` eerst, Zod `customerSchema`). **Gelijktijdig bewerken (beslist door Jurgen, 17/12/2026, issue #73, aanvulling op ADR-0003)**: `updateCustomer` beschermt tegen verloren updates zoals `updateTask`. Het formulier stuurt de `version` mee (de `updated_at` van de klant waarmee de pagina geopend werd, als tekst in het vaste UTC-formaat met microseconden). `updateCustomerFields` (`src/lib/customers/save.ts`) leest de klant in de transactie met `FOR UPDATE`, vergelijkt de versie in de database en bewaart met een voorwaardelijke update (`WHERE id AND updated_at = versie`). Een databasetrigger (`customers_set_updated_at`, migratie 0010) zet `updated_at` bij elke update, ook bij raw SQL. Is de klant intussen door een collega bewaard (of is de versie ongeldig of ontbreekt ze), dan wordt niets bewaard en komt bovenaan het formulier "Deze klant is intussen gewijzigd. Bekijk de klant opnieuw." met de knop **Pagina herladen**; wat getypt werd blijft staan tot de pagina herladen wordt. De melding is gelijk aan die bij taken (hoofdstuk 3). Het auditlogboek noteert enkel de bewaring die gebeurde (`customer_updated`, in dezelfde transactie). Bewaren leidt naar `/customers/<id>?saved=1` met "Klant bewaard.". "Nieuwe taak voor deze klant" opent `/tasks/new?customer=<id>` met de klant gekozen en zijn adres als locatie; een ongeldig of onbekend id geeft een leeg formulier.

### B7 Techniekers (backoffice)

- **Inhoud**: knop **Technieker toevoegen**; tabel: Naam, E-mailadres, Status (Actief / Uitgenodigd / Uitgeschakeld), Open taken (Toegewezen + Opgepikt; geannuleerde tellen niet mee). Per uitgenodigde technieker een knop **Uitnodiging intrekken** (BT-07c), per actieve technieker een knop **Uitschakelen**, per uitgeschakelde technieker een knop **Opnieuw activeren** (P3).
- **Dialoog Technieker toevoegen**: Naam *, E-mailadres *. Knop **Uitnodiging versturen**. Resultaat: "Uitnodiging verstuurd naar kevin.wouters@…". De technieker staat als "Uitgenodigd" tot hij een wachtwoord instelde. Bij een uitgenodigde technieker de knop **Uitnodiging opnieuw versturen**. Die werkt ook als de technieker de link al opende maar nog geen wachtwoord koos: dan komt er een nieuwe link (zie hoofdstuk 6). _Beslist door Jurgen, 25/11/2026._
- **Dialoog Uitnodiging intrekken** (BT-07c, beslist door Jurgen, 25/11/2026): "De uitnodiging van Yana Willems intrekken? De link in de mail werkt dan niet meer en hij verdwijnt uit de lijst. Je kan hem later opnieuw uitnodigen." Knoppen **Annuleren** en **Uitnodiging intrekken** (rood, zoals Uitschakelen). Resultaat: melding "De uitnodiging van Yana Willems is ingetrokken. De link in de mail werkt niet meer."
- **Dialoog Uitschakelen**: "Bram Claes uitschakelen? Hij kan zich dan niet meer aanmelden. Zijn afgewerkte taken en uren blijven bewaard." Knop **Uitschakelen**.
- **Dialoog Opnieuw activeren** (P3): "Tom Hendrickx opnieuw activeren? Hij kan zich dan weer aanmelden met zijn vorige wachtwoord. Weet hij dat niet meer, dan gebruikt hij 'Wachtwoord vergeten' op het aanmeldscherm." Knop **Opnieuw activeren**. Resultaat: status Actief, melding "Tom Hendrickx is opnieuw actief. Je kan hem weer taken toewijzen."
- **Foutmeldingen**: "Vul de naam in." / "Vul een geldig e-mailadres in." / "Er bestaat al een gebruiker met dit e-mailadres." / Uitschakelen met open taken: "Uitschakelen kan nog niet. Kevin Wouters heeft nog taken die niet afgewerkt zijn (6). Wijs die eerst aan een andere technieker toe." met knop "Toon zijn taken" naar B1 gefilterd op deze technieker.
- **Lege toestand**: "Er zijn nog geen techniekers. Voeg je eerste technieker toe; hij krijgt een mail om een wachtwoord te kiezen."
- **Geblokkeerde aanmelding en blok Kantoor (ADR-0005, ter goedkeuring)**: label "Aanmelden geblokkeerd tot 14:35", knop **Blokkering opheffen** en een blok **Kantoor** met de backoffice-gebruikers. Zie "Aanmeldpogingen beperken (ADR-0005)" hieronder.
- **Rechten**: enkel backoffice (A15: backoffice en zaakvoerder).

### Aanmeldpogingen beperken (ADR-0005, issue #106) — ter goedkeuring

Aanvulling op G1, G3 en B7. Geen nieuw scherm, geen nieuwe dependency, geen nieuwe omgevingsvariabele.
De regels zelf (drempels 5 / 20 / 30 mislukte pogingen in 15 minuten, 15 minuten blokkering, tabel `auth_attempts`)
staan in ADR-0005 en worden hier niet herhaald of gewijzigd. Dit deel beschrijft enkel wat de gebruiker ziet en doet.

#### Wat de gebruiker ziet bij een blokkering (G1)

- **Tekst**: "Te veel pogingen. Probeer het over enkele minuten opnieuw." (`LOGIN_MESSAGES.tooManyAttempts`, met een punt in plaats van de huidige komma).
- **Plaats en stijl**: exact dezelfde rode melding bovenaan het formulier als bij "Dit e-mailadres en wachtwoord passen niet bij elkaar." (shadcn `Alert`, rood, `border-red-200 bg-red-50 text-red-900`). Geen apart icoon, geen andere kleur, geen afteltimer.
- **Wat niet verandert**: het e-mailadres blijft ingevuld, het wachtwoordveld is leeg (zoals bij elke mislukte poging), de knop **Aanmelden** blijft gewoon bruikbaar. Opnieuw proberen tijdens de blokkering geeft dezelfde melding (en wordt volgens de ADR niet bijgeteld). De link **Wachtwoord vergeten?** staat zoals altijd naast het label Wachtwoord.
- **Niets verraden**: dezelfde tekst, plaats en stijl voor een bestaand en een onbestaand adres, voor een uitgeschakeld account, en voor de limiet van Supabase zelf. Geen resterende tijd, geen aantal resterende pogingen, geen "dit account is geblokkeerd". Ook bij een gewone fout blijft het "Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer opnieuw." zonder teller.
- **Toegankelijkheid**:
  - Na het versturen krijgt de melding de focus (`tabIndex={-1}`, zichtbare focusrand), zoals nu in `login-form.tsx`. Een schermlezer leest ze voor, een toetsenbordgebruiker tabt verder naar E-mailadres.
  - **Eén aankondiging, niet twee**: de melding krijgt de focus en daarom geen extra `aria-live`. De shadcn-`Alert` zet standaard `role="alert"`; samen met de focus kan dat dubbel voorgelezen worden. Volg de regel die al in T2 geldt ("De melding bovenaan krijgt de focus en is geen `role="alert"`"): op G1 `role` weglaten of op `"status"` zetten voor **alle** formuliermeldingen (fout wachtwoord en te veel pogingen samen, zodat ook hier geen verschil ontstaat). Controleren met de bestaande toegankelijkheidscontrole in de e2e-tests.
  - Komt dezelfde melding twee keer na elkaar, dan wordt ze opnieuw voorgelezen: de focus gaat bij het versturen naar de knop en na het antwoord terug naar de melding.
  - Kleur is niet de enige drager: de tekst zegt wat er aan de hand is en wat te doen.
- **Mockup**: `aanmelden.html?state=geblokkeerd`.

#### Wat de gebruiker ziet bij "Wachtwoord vergeten" (G3)

- **Niets anders dan nu.** Ook boven de limiet (3 per uur per adres, 10 per uur per IP) verschijnt "Als dit e-mailadres bij ons gekend is, krijg je binnen enkele minuten een mail met een link om een nieuw wachtwoord te kiezen." Er wordt dan stil geen mail gevraagd. Een melding "Te veel pogingen" zou verraden dat een adres bestaat (de teller per adres loopt enkel op als iemand dat adres probeert) en is daarom bewust weggelaten (ADR-0005, beslissing 8).
- De mockup `wachtwoord-vergeten.html` verandert niet; de mockupbalk vermeldt dit.

#### Blokkering opheffen door de backoffice (B7)

**Waar.** Op het bestaande scherm B7 Techniekers, op de rij van de persoon zelf. Geen apart scherm, geen zoekveld: in een KMO met hoogstens 20 mensen belt de technieker "ik kan niet meer binnen" en zoekt kantoor hem op naam in de lijst die het al kent.

- **Techniekers**: in de kolom Status staat naast "Actief" een tweede label **"Aanmelden geblokkeerd tot 14:35"** (amber, `bg-amber-100 text-amber-900`, met tekst, niet enkel kleur). In de kolom met acties staat dan als eerste knop **Blokkering opheffen** (`aria-label` "Blokkering opheffen: Kevin Wouters": begint met de zichtbare tekst, WCAG 2.5.3).
- **Kantoor (K9, ter goedkeuring)**: onder de tabel Techniekers een klein blok **Kantoor**, met de backoffice-gebruikers (naam, e-mailadres, en bij een blokkering hetzelfde label en dezelfde knop). De eigen rij krijgt "(jij)". Uitleg onder de titel: "Collega's van kantoor. Toevoegen of uitschakelen doet je IT-partner." Geen andere acties: toevoegen, uitschakelen en rollen blijven buiten de applicatie (P4 blijft "Later"). Waarom hier en niet elders: een backoffice-collega moet gedeblokkeerd kunnen worden (ADR-0005), er bestaat nog geen scherm met backoffice-gebruikers, en een tweede tabel op hetzelfde scherm is eenvoudiger dan een nieuw scherm of een zoekveld. Het menu-item en de titel blijven "Techniekers".
  - _Alternatief (niet gekozen)_: een veld "E-mailadres" met een knop "Blokkering opheffen" bovenaan B7. Werkt voor iedereen, ook zonder lijst, maar de gebruiker moet het adres juist typen, ziet niet of er iets geblokkeerd is, en de actie zou willekeurige adressen kunnen wissen. Minder duidelijk voor een niet-IT'er.
- **Eigen account**: een aangemelde backoffice-gebruiker kan zijn eigen account geblokkeerd zien (zijn sessie loopt door, maar er werd elders te vaak fout geprobeerd) en mag de blokkering opheffen. Is de enige backoffice-gebruiker zelf buitengesloten, dan wacht hij maximaal 15 minuten of gebruikt hij "Wachtwoord vergeten?" (ADR-0005).
- **Wanneer staat er een label?** Als voor het e-mailadres van dat account (genormaliseerd) een blokkering loopt die het **account** betreft: de regel per account (20) of de regel per account + IP (5), voor eender welk IP. Het uur is het **latere** einde van die blokkeringen, in Belgische tijd, naar boven afgerond op de minuut (zo probeert niemand te vroeg). Het uur komt uit dezelfde functie van de teller die ook bij het aanmelden beslist (bv. `getLoginBlocks(emails, now)` in `src/lib/auth/attempt-limiter.ts`), nooit uit een eigen berekening in de pagina, zodat scherm en aanmelden altijd overeenkomen.
- **Enkel bij actieve accounts.** Bij "Uitgenodigd" (nog geen wachtwoord) en "Uitgeschakeld" (kan zich toch niet aanmelden) staat geen label en geen knop: opheffen heeft daar geen nut. Hun teller vervalt vanzelf.
- **Wat de backoffice niet ziet**: geen IP-adressen, geen aantallen pogingen, geen tijdstippen van pogingen, geen onbestaande adressen. Enkel "geblokkeerd tot". Dat volgt de ADR ("Backoffice ziet de rijen niet").

**Dialoog "Blokkering opheffen"** (geen kruisje in de hoek; focus start op **Annuleren**, blijft in de dialoog; Escape sluit en geeft de focus terug aan de knop, zoals bij Oppikken):

- Titel: "Blokkering van Kevin Wouters opheffen?"
- Tekst: "Er werd te vaak een verkeerd wachtwoord ingegeven voor kevin@frisair.be. Daarom kan dit account zich tot 14:35 niet aanmelden. Hef de blokkering enkel op als je zeker weet dat Kevin het zelf was, bijvoorbeeld omdat hij je net belde. Was hij het niet, laat de blokkering dan staan en verwittig je IT-partner."
- Knoppen: **Annuleren** (outline) en **Blokkering opheffen** (hoofdactie, donker; niet rood, want er gaat niets verloren). Tijdens het versturen: "Bezig met opheffen…".

**Na het opheffen**: de pagina wordt ververst (label en knop zijn weg) met bovenaan de groene melding (`role="status"`, zoals de andere meldingen in B7):
"De blokkering van Kevin Wouters is opgeheven. Hij kan zich meteen opnieuw aanmelden."
Dezelfde melding als de blokkering intussen vanzelf verviel: het resultaat voor de gebruiker is hetzelfde (de actie is idempotent).

**Foutmeldingen** (in de dialoog, de dialoog blijft open):

| Situatie                                                               | Melding                                                                                 |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Geen internet of technisch probleem                                    | "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw."              |
| Account intussen uitgeschakeld, uitnodiging ingetrokken of onbekend id | "Deze gebruiker is niet (meer) actief. Laad de pagina opnieuw." met **Pagina herladen** |
| Gebruiker is geen backoffice (of sessie verlopen)                      | Gewone afhandeling van `requireRole`: "Deze pagina is niet voor jou bedoeld" of naar G1 |

**Lege toestand.** Zijn er geen blokkeringen, dan staat er nergens een label of knop; het scherm ziet eruit zoals vandaag (plus het blok Kantoor). Er komt geen aparte lijst "Geblokkeerde accounts" en geen melding "Niemand is geblokkeerd". Onder beide tabellen staat één vaste hulpzin:
"Kan iemand zich niet aanmelden en staat er hierboven geen blokkering? Laat hem 'Wachtwoord vergeten?' gebruiken, of probeer het over een kwartier opnieuw."

**Blokkeringen per IP-adres zonder bekend account (K11): niet zichtbaar.** Waarom:

1. Een IP-adres zegt een kantoormedewerker niets ("is 81.82.x.x van ons?") en is een persoonsgegeven; de ADR laat de backoffice de rijen bewust niet zien.
2. De drempel per IP (30 mislukte pogingen in 15 minuten, over verschillende accounts) is typisch een aanvaller die adressen afloopt. Die blokkering opheffen helpt de aanvaller, niet de klant.
3. Ze vervalt vanzelf na 15 minuten.
4. Een knop "alles opheffen" vraagt uitleg die een niet-IT'er niet nodig heeft, en een zichtbare lijst van onbestaande adressen zou het scherm voor hen onbegrijpelijk maken.

Gevolg (bekende grens): staat het netwerk van het kantoor of de gsm van een technieker zelf op de IP-blokkering (bv. een gedeeld mobiel netwerk), dan helpt **Blokkering opheffen** voor die persoon niet; die regel staat los van zijn account. Dat is zeldzaam (enkel mislukte pogingen tellen) en duurt hoogstens 15 minuten. De hulpzin hierboven dekt dit af.

**Rechten**

| Wie                                             | Label zien | Blokkering opheffen | Waarvan                                                                     |
| ----------------------------------------------- | ---------- | ------------------- | --------------------------------------------------------------------------- |
| Backoffice / zaakvoerder                        | Ja         | Ja                  | Actieve techniekers en actieve backoffice-collega's, ook zichzelf           |
| Technieker                                      | Nee        | Nee                 | B7 is niet voor hem; de Server Action weigert                               |
| Niet aangemeld                                  | Nee        | Nee                 | —                                                                           |
| Iedereen (via de Supabase-API of het dashboard) | Nee        | Nee                 | RLS zonder policies op `auth_attempts`; geen handmatige ingrepen (ADR-0005) |

**Techniek (voor de developer)**

- **Lezen**: de pagina B7 (`technicians/page.tsx`, `requireRole("backoffice")` eerst) haalt voor de actieve profielen het einde van een lopende blokkering op via de teller-module (`server-only`). De query geeft per profiel enkel `blockedUntil | null` terug, nooit rijen, IP's of aantallen.
- **Opheffen**: Server Action `unblockLogin` in `technicians/actions.ts`. Patroon zoals de andere B7-acties: (1) `requireRole("backoffice")`; (2) Zod: enkel `profileId` (uuid) uit het formulier (K10: geen ingetypt e-mailadres); (3) profiel opzoeken, moet bestaan en actief zijn (technieker of backoffice), anders de melding "niet (meer) actief"; (4) het e-mailadres van het Auth-account (admin-API) en dat van het profiel normaliseren met dezelfde functie als de teller (zelfde sleutel als bij aanmelden; ze kunnen uiteenlopen, zie BT-07c) en enkel de mislukte aanmeldpogingen (`kind = login`) van die adressen in `auth_attempts` markeren (`cleared_at`: ze tellen niet meer voor de account-regels, wel voor de IP-regel, K11, #144), alle IP's; de teller voor wachtwoord-vergeten blijft (beslist door Jurgen, 15/12/2026, ADR-0005); (5) logregel met het id van wie ophief en het id van het profiel (UUID's, geen e-mail of IP, zoals de andere B7-logregels); zodra #110 bestaat ook `login_unblocked`; (6) `revalidatePath("/technicians")` en redirect naar `/technicians?unblocked=<profileId>`; de pagina zoekt de naam zelf op en toont de melding met `FlashNotice` (parameter verdwijnt na tonen).
- **Dialoog**: client component zoals de bestaande B7-dialogen; verstuurt zelf (`onSubmit`), zodat een fout in de dialoog blijft staan.
- **Blok Kantoor**: leesfunctie voor actieve backoffice-profielen (naam, e-mail), enkel backoffice; geen nieuwe tabel of kolom.
- **Toegankelijkheid**: label met tekst, knop met `aria-label` die de naam bevat, tabellen met `scope="col"`, tikdoelen minstens 44 px op gsm.

**Open vragen voor Jurgen**

- **V-A1 (K12, voorstel)**: heft een geslaagd nieuw wachtwoord via "Wachtwoord vergeten" (`setPassword` in mode reset) de mislukte aanmeldpogingen van dat account? Wie de mailbox heeft, bewijst dat hij de eigenaar is; zonder opheffen staat het label in B7 nog tot de blokkering vervalt, terwijl de persoon al binnen is (via de link is hij meteen aangemeld). Voorstel: ja, enkel de rijen van soort `login` voor dat account. Niet in de ADR; vraagt een kleine aanvulling.
- **V-A2**: `resendInvite` (B7, "Uitnodiging opnieuw versturen") gebruikt `resetPasswordForEmail`. De guard-test uit ADR-0005 zal die aanroep zonder limiter afkeuren. Voorstel: `resendInvite` uitzonderen in de guard-test met motivatie (enkel backoffice, `requireRole` eerst, geen publiek pad), en niet laten meetellen in de teller "wachtwoord vergeten" (anders kan kantoor na 3 keer stil geen uitnodiging meer sturen). Alternatief: wel limiteren, met een zichtbare melding voor de backoffice.
- **V-A3**: de ADR spreekt op één plaats van "wachten tot de oudste poging uit het venster valt" en op een andere van "15 minuten vanaf de poging die de drempel bereikte". Het uur in het label volgt wat de teller-module beslist; de developer legt dat in één functie vast met unit tests. Graag bevestigen dat de beslissing ("15 minuten blokkering") de bedoeling is.

### Rechten samengevat

| Scherm                                                                          | Technieker                     | Backoffice / zaakvoerder   |
| ------------------------------------------------------------------------------- | ------------------------------ | -------------------------- |
| G1, G2, G3                                                                      | Ja                             | Ja                         |
| T1, T2, T3                                                                      | Ja, enkel eigen taken          | Nee (zie hoofdstuk 10, P7) |
| B1 tot B7                                                                       | Nee                            | Ja                         |
| B8 tot B11 (Gepland #249, [taakplanning-kalender.md](taakplanning-kalender.md)) | Nee                            | Ja                         |
| F1 tot F5 (facturatie, Gepland #251)                                            | Nee: de pagina "niet gevonden" | Ja                         |

---

## 4. Statussen en overgangen

Er komt één status bij: **Geannuleerd** (`cancelled`), een eindstatus voor taken die niet meer doorgaan (P2).

```mermaid
stateDiagram-v2
    [*] --> Open: aanmaken zonder technieker
    [*] --> Toegewezen: aanmaken met technieker
    Open --> Toegewezen: technieker kiezen
    Toegewezen --> Toegewezen: andere technieker
    Toegewezen --> Open: Nog niet toewijzen (P2)
    Toegewezen --> Opgepikt: technieker pikt op
    Opgepikt --> Toegewezen: terugzetten
    Opgepikt --> Afgewerkt: technieker meldt af
    Afgewerkt --> Afgewerkt: uren corrigeren
    Afgewerkt --> Gefactureerd: markeren als gefactureerd
    Gefactureerd --> Afgewerkt: markering ongedaan maken
    Open --> Geannuleerd: annuleren (P2)
    Toegewezen --> Geannuleerd: annuleren (P2)
    Geannuleerd --> [*]
```

| Van          | Naar         | Wie        | Voorwaarde                                                                   | Server Action    |
| ------------ | ------------ | ---------- | ---------------------------------------------------------------------------- | ---------------- |
| (nieuw)      | Open         | Backoffice | Geen technieker gekozen                                                      | `createTask`     |
| (nieuw)      | Toegewezen   | Backoffice | Actieve technieker gekozen                                                   | `createTask`     |
| Open         | Toegewezen   | Backoffice | Actieve technieker gekozen                                                   | `updateTask`     |
| Toegewezen   | Toegewezen   | Backoffice | Andere actieve technieker                                                    | `updateTask`     |
| Toegewezen   | Open         | Backoffice | "Nog niet toewijzen" gekozen; `assignee_id` gewist (P2)                      | `updateTask`     |
| Toegewezen   | Opgepikt     | Technieker | Taak is aan hem toegewezen; hij is actief (andere opgepikte taken mogen, K5) | `pickUpTask`     |
| Opgepikt     | Toegewezen   | Backoffice | Eventueel andere technieker/datum; `picked_up_at` gewist                     | `resetTask`      |
| Opgepikt     | Afgewerkt    | Technieker | Eigen taak; uren > 0 en veelvoud van 15 min                                  | `completeTask`   |
| Afgewerkt    | Afgewerkt    | Backoffice | Uren corrigeren met reden                                                    | `correctHours`   |
| Afgewerkt    | Gefactureerd | Backoffice | Een of meerdere taken                                                        | `markInvoiced`   |
| Gefactureerd | Afgewerkt    | Backoffice | Markering ongedaan maken; `invoiced_at/by` gewist                            | `unmarkInvoiced` |
| Open         | Geannuleerd  | Backoffice | Reden niet verplicht; `cancelled_at/by` gevuld (P2)                          | `cancelTask`     |
| Toegewezen   | Geannuleerd  | Backoffice | Idem; `assignee_id` blijft bewaard voor de historiek (P2)                    | `cancelTask`     |

Alle andere overgangen worden geweigerd, ook alles vanuit Geannuleerd. De module (BT-05) geeft per verzoek `{ allowed: true }` of `{ allowed: false, reason }` met een reden die de Server Action naar de melding van hoofdstuk 3 vertaalt. Ook een niet-actieve gebruiker mag niets, en de backoffice kan nooit namens een technieker oppikken of afmelden (V10). Elke overgang wordt aangevraagd met de naam van de Server Action (`action`); is die niet de actie die bij de overgang hoort, dan weigert `checkTransition` met `wrong_action` (bv. `picked_up` naar `assigned` is enkel Terugzetten via `resetTask`, nooit via een gewone bewerking). Gewoon bewerken met behoud van de status is een overgang naar dezelfde status via `updateTask`, en mag bij een Open taak, een Toegewezen taak (met dezelfde of een andere actieve technieker, bv. enkel de datum wijzigen) en een Opgepikte taak (de technieker blijft; wijzigen kan enkel via Terugzetten), zoals in B2. Bij Afgewerkt, Gefactureerd en Geannuleerd is er geen bewerking. `canEditTask` volgt dezelfde regels. Assigneren heeft geen eigen actie: dat is `createTask` of `updateTask`. De regels staan in één pure TypeScript-module
(`src/lib/tasks/transitions.ts`) met unit tests voor elke combinatie van rol en status.
Elke overgang wordt in de database uitgevoerd als **voorwaardelijke update**
(`UPDATE … WHERE id = $1 AND status = 'assigned' AND assignee_id = $user`). Raakt die 0 rijen,
dan is de taak intussen gewijzigd en krijgt de gebruiker de melding uit hoofdstuk 3
(of de specifieke melding bij een geannuleerde of intussen opgepikte taak).

---

## 5. Datamodel

Binnen ADR-0002: gebruikers en wachtwoorden in **Supabase Auth** (`auth.users`); alle eigen tabellen
in het schema `public`, beheerd met **Drizzle**-migraties; **RLS aan op elke tabel** in de migratie die ze aanmaakt.
Tabel- en veldnamen in het Engels.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "is"
    PROFILES ||--o{ TASKS : "toegewezen aan"
    PROFILES ||--o{ TASKS : "aangemaakt door"
    PROFILES ||--o{ TASKS : "geannuleerd door"
    CUSTOMERS ||--o{ TASKS : "heeft"
    TASKS ||--o| TASK_COMPLETIONS : "afmelding"
    PROFILES ||--o{ TASK_COMPLETIONS : "afgemeld door"
    PROFILES ||--o{ RECOVERY_SESSIONS : "herstelsessies van"

    AUTH_USERS {
        uuid id PK "beheerd door Supabase Auth"
        text email
    }
    PROFILES {
        uuid id PK "FK naar auth.users.id"
        text full_name "verplicht"
        text email "verplicht, uniek, kopie voor weergave"
        user_role role "verplicht: backoffice of technician"
        boolean is_active "verplicht, standaard true"
        boolean invite_pending "verplicht, standaard false: true vanaf de uitnodiging tot het wachtwoord gekozen is"
        timestamptz invite_verified_at "optioneel: moment (databaseklok) waarop de uitnodigingslink gecontroleerd werd, gewist na het kiezen van het wachtwoord"
        timestamptz created_at "verplicht"
        timestamptz deactivated_at "optioneel, gewist bij opnieuw activeren"
    }
    RECOVERY_SESSIONS {
        uuid session_id PK "de Auth-sessie (session_id) die een 'wachtwoord vergeten'-link maakte"
        uuid user_id FK "naar profiles.id, ON DELETE RESTRICT"
        timestamptz verified_at "verplicht, standaard now(): moment (databaseklok) van de klik op de knop"
    }
    CUSTOMERS {
        uuid id PK
        text name "verplicht"
        text street "optioneel"
        text postal_code "optioneel"
        text city "optioneel"
        text phone "optioneel"
        text email "optioneel"
        text notes "optioneel"
        timestamptz created_at "verplicht"
        uuid created_by FK "verplicht, profiles.id"
        timestamptz updated_at "verplicht"
    }
    TASKS {
        uuid id PK
        integer number UK "verplicht, automatisch, vanaf 1001"
        uuid customer_id FK "verplicht"
        text location_street "verplicht"
        text location_postal_code "verplicht"
        text location_city "verplicht"
        work_type work_type "verplicht: inspection, maintenance, repair"
        text instructions "verplicht"
        date scheduled_date "verplicht"
        time start_time "verplicht"
        integer estimated_minutes "optioneel, veelvoud van 15 (Gepland #249: verplicht, standaard 45)"
        uuid assignee_id FK "optioneel, profiles.id"
        task_status status "verplicht, standaard open"
        timestamptz picked_up_at "optioneel"
        timestamptz invoiced_at "optioneel"
        uuid invoiced_by FK "optioneel"
        timestamptz cancelled_at "optioneel"
        uuid cancelled_by FK "optioneel"
        text cancellation_reason "optioneel, max 500 tekens"
        timestamptz created_at "verplicht"
        uuid created_by FK "verplicht"
        timestamptz updated_at "verplicht"
        uuid updated_by FK "verplicht"
    }
    TASK_COMPLETIONS {
        uuid id PK
        uuid task_id FK "verplicht, uniek"
        integer worked_minutes "verplicht, groter dan 0, veelvoud van 15"
        text notes "optioneel, max 2000 tekens"
        uuid completed_by FK "verplicht"
        timestamptz completed_at "verplicht"
        integer corrected_minutes "optioneel, veelvoud van 15"
        text correction_reason "optioneel"
        uuid corrected_by FK "optioneel"
        timestamptz corrected_at "optioneel"
    }
    AUTH_ATTEMPTS {
        uuid id PK "ADR-0005; geen FK: ook onbestaande adressen"
        text kind "verplicht: login of password_reset"
        text email "verplicht, genormaliseerd"
        text ip "verplicht, IPv6 als /64-prefix, of gedeelde bucket"
        timestamptz attempted_at "verplicht; rijen ouder dan 24 uur worden gewist"
    }
```

- **Offline-epic (Gepland #250)**: nieuwe tabellen `offline_actions` en `rejected_completions`, en nieuwe kolommen `tasks.picked_up_offline`, `tasks.picked_up_received_at`, `task_completions.is_offline`, `task_completions.received_at` en `task_completions.rejected_completion_id` (enkel toevoegingen). Zie [taakplanning-offline.md](taakplanning-offline.md), hoofdstuk 7.
- **`auth_attempts`** (ADR-0005): tijdelijke teller, geen auditlogboek. Bewust **geen** koppeling met `profiles`, zodat bestaande en onbestaande adressen precies gelijk behandeld worden. RLS aan zonder policies, in dezelfde migratie. Enkel de teller-module leest en schrijft; B7 krijgt per profiel enkel "geblokkeerd tot" te zien.

### Enums

- `user_role`: `backoffice`, `technician` (zaakvoerder = `backoffice`, A15).
- `task_status`: `open`, `assigned`, `picked_up`, `completed`, `invoiced`, `cancelled` (getoond als Open, Toegewezen, Opgepikt, Afgewerkt, Gefactureerd, Geannuleerd).
- `work_type` (P6): `inspection`, `maintenance`, `repair` (getoond als Nazicht, Onderhoud, Herstelling). De Nederlandse labels staan op één plaats in de code (bv. `src/lib/tasks/labels.ts`) en worden ook in de export gebruikt.

### Regels in de database (check constraints)

- `tasks`: `status = 'open'` ⇒ `assignee_id IS NULL`; `status IN ('assigned','picked_up','completed','invoiced')` ⇒ `assignee_id IS NOT NULL`. Bij `cancelled` mag `assignee_id` leeg of gevuld zijn (de laatste technieker blijft zichtbaar).
- `tasks`: `picked_up_at IS NOT NULL` als `status IN ('picked_up','completed','invoiced')`; `picked_up_at IS NULL` als `status IN ('open','assigned','cancelled')`.
- `tasks`: `invoiced_at` en `invoiced_by` allebei gevuld ⇔ `status = 'invoiced'`.
- `tasks`: `cancelled_at` en `cancelled_by` allebei gevuld ⇔ `status = 'cancelled'`; `cancellation_reason` enkel gevuld bij `cancelled`, max. 500 tekens.
- `tasks.number`: uniek, `GENERATED ALWAYS AS IDENTITY (START WITH 1001)`.
- `tasks.estimated_minutes`, `task_completions.worked_minutes`, `corrected_minutes`: `> 0` en `% 15 = 0`.
- `task_completions`: `corrected_minutes`, `correction_reason`, `corrected_by`, `corrected_at` zijn samen leeg of samen gevuld.
- `task_completions`: `correction_reason` is nooit leeg of enkel spaties; `notes` max. 2000 tekens (gebouwd in BT-05, zie "Keuzes in het model").
- Maxima voor uren (16u00 bij afmelden, geschatte duur, correctie) staan **niet** in de database maar in de Zod-schema's (`src/lib/tasks/limits.ts`): een maximum kan zo zonder migratie aangepast worden.
- Een `task_completions`-rij bestaat enkel voor taken met status `completed` of `invoiced` (gecontroleerd in de Server Action, in dezelfde transactie).

### Keuzes in het model

- **Uitnodiging in het profiel** (BT-06, beslist door Jurgen, 25/11/2026): `invite_pending` en `invite_verified_at` (beide additief, geen gegevens verwijderd of hernoemd). Een uitgenodigde technieker heeft meteen een profiel en een Auth-account, maar zolang `invite_pending` waar is geldt zijn sessie nergens behalve op G2 (zie hoofdstuk 6). De status "Uitgenodigd" in B7 volgt uit `invite_pending`; er is geen aparte statuskolom. Een Auth-account dat de applicatie zelf aanmaakte krijgt `invited_by_app: true` in `app_metadata` (enkel via de admin-API te zetten).
- **Herstelsessies in een eigen tabel `recovery_sessions`** (BT-06b, beslist door Jurgen, 25/11/2026): `session_id` (pk, het `session_id` uit het toegangstoken), `user_id` (FK naar `profiles`, `ON DELETE RESTRICT`) en `verified_at` (standaard `now()`). RLS aan in dezelfde migratie, geen policies; additief. Waarom een tabel en geen kolommen op `profiles`: bij een uitnodiging heeft de gebruiker nog geen andere sessies, bij "wachtwoord vergeten" wel (een gsm die al aangemeld is), en één gebruiker kan twee herstellinks op twee toestellen openen. Met één markering per gebruiker kon de tweede sessie de beperking van de eerste opheffen (de eerste werd een gewone sessie). Nu heeft elke herstelsessie een eigen rij en kan geen enkele sessie de beperking van een andere opheffen. De beperking hoort bij de **sessie** (`session_id` blijft gelijk bij het verversen van het token), niet bij de gebruiker.
- **Uren als minuten (integer)**: geen afrondingsfouten. Weergave `1u30`, export `1,5`.
- **Geldende uren** = `coalesce(corrected_minutes, worked_minutes)`; de oorspronkelijke uren blijven altijd bewaard (A19).
- **Locatie op de taak** is een kopie van het klantadres op het moment van aanmaken, aanpasbaar per taak (US-07). Latere wijzigingen aan de klant veranderen oude taken niet; dat is ook juist voor de facturatie.
- **Datum + startuur** als `date` + `time` zonder tijdzone (lokale Belgische planning, A22). Tijdstippen van gebeurtenissen (`*_at`) als `timestamptz`.
- **Afmelding in een aparte tabel** (1 op 1), zodat de correctievelden netjes bij de afmelding horen.
- **Taaknummer (P5)** als identity-kolom in PostgreSQL: de database kent het nummer toe, er is geen eigen teller in de code nodig en twee gelijktijdige taken kunnen nooit hetzelfde nummer krijgen. Er kunnen gaten in de nummering zitten (bv. na een mislukte bewaring). Dat is geen probleem: het taaknummer is een referentie voor telefoon en factuur, geen wettelijk factuurnummer. Start bij 1001, zodat nummers er vanaf dag één even lang uitzien.
- **Soort werk (P6)** als enum en **verplicht**: een lege waarde maakt lijsten en export minder bruikbaar. Er zijn nog geen bestaande taken (A10), dus verplicht maken vraagt geen datamigratie. Een vierde soort toevoegen is later een kleine migratie (`ALTER TYPE … ADD VALUE`), die niets verwijdert.
- **Annuleren in plaats van verwijderen (P2)**: een geannuleerde taak krijgt status `cancelled` en blijft bewaard. Waarom: (1) het ontwerp verwijdert niets in de eerste versie en gebruikt overal `ON DELETE RESTRICT`; (2) de backoffice en de technieker kunnen achteraf zien dat een afspraak geschrapt is en waarom, in plaats van dat een taak "verdwijnt"; (3) echt verwijderen vraagt extra regels (wat met een klant die enkel via die taak bestaat, wat met een technieker die de taak net opende) en is niet terug te draaien. Annuleren kan enkel vanuit Open en Toegewezen, dus een geannuleerde taak heeft nooit uren en komt nooit in de export.
- **Geen statusgeschiedenis-tabel**: de tijdlijn in B3 gebruikt de velden hierboven. De statusgeschiedenis uit P5 is weggelaten, omdat ze niet eenvoudig past: ze vraagt een extra tabel, een extra schrijfactie in elke Server Action die de status van een taak wijzigt (acht in totaal), en een tijdlijn die uit twee bronnen moet komen. De enige winst voor de gebruiker is dat bij Terugzetten het vorige oppiktijdstip bewaard blijft. Zie hoofdstuk 10.
- **Indexen**: `tasks(assignee_id, status, scheduled_date)`, `tasks(status, scheduled_date)`, `tasks(number)` (uniek), `task_completions(completed_at)`, `customers(lower(name))`.
  Gebouwd in BT-05 met twee extra indexen: `tasks(scheduled_date)` (B1 filtert op periode over alle statussen heen; een index die met `status` begint helpt daar niet) en `tasks(customer_id)` (B6, taken van een klant). `tasks(number)` is een uniekheidsconstraint (`tasks_number_unique`) met de bijhorende index.
- **Verwijderen**: niets wordt in de eerste versie verwijderd. Foreign keys `ON DELETE RESTRICT`. `profiles.id` → `auth.users.id` met `ON DELETE RESTRICT` (een gebruiker wordt uitgeschakeld, nooit verwijderd, zodat uren traceerbaar blijven).

### Row Level Security

- RLS staat aan op `profiles`, `customers`, `tasks` en `task_completions`, in dezelfde migratie die de tabel aanmaakt.
- **Geen enkele policy voor de rollen `anon` en `authenticated`**: via de publieke Supabase-API is alle toegang tot deze tabellen geweigerd. De browser gebruikt `supabase-js` enkel voor aanmelden, uitloggen, sessies en het aanvragen van een nieuwe wachtwoordlink (ADR-0002, regel 1).
- Drizzle verbindt server-side met de database (connection string als environment variable, nooit `NEXT_PUBLIC_`). Alle autorisatie zit in de Server Actions (ADR-0002, regel 3); RLS is het vangnet tegen rechtstreekse API-toegang.
- Een test in de CI-pipeline controleert dat elke tabel in `public` RLS aan heeft, zodat een vergeten tabel opvalt.

---

## 6. Technische aanpak (Next.js App Router)

> Let op: het project gebruikt **Next.js 16**. Daar heet `middleware.ts` nu **`proxy.ts`**. De developer leest de gidsen in `node_modules/next/dist/docs/` (zie `AGENTS.md`).

### Mappenstructuur (voorstel)

```text
src/
  proxy.ts                         # sessie verversen (Supabase SSR), niet-aangemelden naar /login
  app/
    login/page.tsx                 # G1
    forgot-password/page.tsx       # G3 (P1)
    forgot-password/actions.ts     # requestPasswordReset
    auth/confirm/page.tsx          # tussenpagina met de knop "Wachtwoord instellen" (verbruikt het token niet)
    auth/confirm/actions.ts        # confirmLink: controleert het token (verifyOtp) bij de klik (invite en recovery)
    auth/invite-expired/route.ts   # beëindigt een tijdelijke uitnodigingssessie van meer dan 24 uur
    auth/reset-expired/route.ts    # idem voor een herstelsessie ("wachtwoord vergeten")
    set-password/page.tsx          # G2 (?mode=invite|reset)
    page.tsx                       # stuurt door naar /my-tasks of /tasks volgens rol
    (technician)/
      layout.tsx                   # requireRole('technician'); smalle gsm-layout
      my-tasks/page.tsx            # T1 (?tab=done)
      my-tasks/[number]/page.tsx   # T2 (het taaknummer in de URL: /my-tasks/1042)
      my-tasks/[number]/complete/page.tsx  # T3
      my-tasks/actions.ts          # pickUpTask, completeTask
    (backoffice)/
      layout.tsx                   # requireRole('backoffice'); menubalk
      tasks/page.tsx               # B1 (filters via searchParams, ?status=cancelled)
      tasks/new/page.tsx           # B2
      tasks/[number]/page.tsx      # B3 (het taaknummer in de URL: /tasks/1042)
      tasks/[number]/edit/page.tsx # B2 in bewerkmodus
      tasks/export/page.tsx        # B4 (formulier)
      tasks/export/download/route.ts   # GET: levert het CSV-bestand
      tasks/actions.ts             # createTask (BT-08), updateTask, cancelTask, resetTask, correctHours
      tasks/invoice-actions.ts     # markInvoiced, unmarkInvoiced (BT-17)
      customers/page.tsx           # B5
      customers/new/page.tsx       # B6
      customers/[id]/page.tsx      # B6 bewerken
      customers/actions.ts         # searchCustomers (BT-08), createCustomer, updateCustomer (BT-18)
      technicians/page.tsx         # B7
      technicians/actions.ts       # inviteTechnician, resendInvite, deactivateTechnician, reactivateTechnician
  db/
    schema/                        # Drizzle-schema: één bestand per domein, geëxporteerd via index.ts (enige plaats voor tabeldefinities)
    client.ts                      # 'server-only'; Drizzle-client
  lib/
    auth/session.ts                # getCurrentUser(), requireRole(); leest sessie + profiel, checkt is_active
    supabase/server.ts, browser.ts, admin.ts   # admin.ts = service role, 'server-only'
    tasks/transitions.ts           # pure statusregels (unit tests)
    tasks/labels.ts                # Nederlandse labels voor status en soort werk; taaknummer opmaken (#1042)
    tasks/queries.ts               # leesfuncties voor lijsten en detail
    time/format.ts                 # 90 → "1u30", 90 → "1,5", datums nl-BE, Europe/Brussels
    validation/*.ts                # Zod-schema's, gedeeld door formulier en Server Action
    export/csv.ts                  # CSV opbouwen (unit tests)
  components/ui/                   # shadcn/ui-componenten
  components/                      # StatusBadge, WorkTypeLabel, HoursStepper, CustomerPicker, AppHeader
supabase/
  config.toml                      # enkel voor de lokale Supabase (CLI) in CI en bij de developer; geen migraties hier
```

URL's zijn in het Engels (code-conventie); de gebruiker ziet ze nauwelijks.
Wil Jurgen Nederlandse URL's (`/mijn-taken`), dan is dat enkel een hernoeming.

### Authenticatie en rollen

- **Aanmelden** met e-mail en wachtwoord via Supabase Auth (`@supabase/ssr`, cookies). Sessies blijven lang geldig, zodat een technieker niet elke dag opnieuw moet aanmelden.
- **Autorisatie zit overal waar data of acties zijn, niet in de layout** (ADR-0002, regel 3). Elke `page.tsx`, elke Server Action, elke route handler én elke leesfunctie (bv. `lib/tasks/queries.ts`) controleert zelf de rol met `requireRole()` of `checkRoleAccess()`. De controle in de layout van `(technician)` en `(backoffice)` bepaalt enkel wat er rond de pagina getoond wordt (naam, "Uitloggen", de pagina "niet voor jou bedoeld"): een layout wordt bij navigatie binnen de groep niet opnieuw uitgevoerd en houdt de rendering van de pagina zelf niet tegen. De lookup is per verzoek gecachet (`getAuthState`), dus dubbel controleren kost niets extra. Een unit test controleert dat elke `page.tsx` en `route.ts` onder de twee route groups een van beide aanroept.
- **Proxy**: `proxy.ts` ververst enkel de sessie en stuurt bezoekers zonder (geldige) sessie van een beschermde pagina naar `/login`. Hij beslist niet over rollen of over aangemelde gebruikers op `/login`: dat doet de loginpagina met de server-geverifieerde `getAuthState` (anders kunnen `/` en `/login` elkaar blijven doorsturen).
- **Auth niet bereikbaar**: een netwerkfout, serverfout of rate limit van Supabase Auth is geen "niet aangemeld". `getAuthState` geeft dan `unavailable`, de pagina toont "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw." en er is geen redirect. Verlopen of ingetrokken sessiecookies worden via de route handler `/auth/clear-session` gewist voor de bezoeker naar `/login` gaat met de marker `?cleared=1` (enkel exact die waarde telt): de loginpagina stuurt dan niet opnieuw naar `/auth/clear-session`, zodat een koekje dat toch blijft staan geen lus veroorzaakt.
- **Rol en actief/uitgeschakeld** staan in `profiles`. `requireRole()` haalt bij elk verzoek de gebruiker op (`supabase.auth.getUser()`, niet enkel de cookie vertrouwen) en daarna het profiel via Drizzle. Geen profiel of `is_active = false` → uitloggen en melding op G1 (bij een lopende sessie: "Je account is uitgeschakeld"; bij het aanmelden zelf: de algemene melding, zie G1).
- **Uitnodigen** (BT-06): `inviteTechnician` gebruikt server-side `auth.admin.inviteUserByEmail` (service role key) en maakt daarna het profiel aan met `invite_pending = true`; faalt dat, dan wordt de Auth-gebruiker weer verwijderd. Het adres van de link komt uit de omgevingsvariabele `SITE_URL`, nooit uit de `Host`-header. Een Auth-account zonder profiel wordt enkel hergebruikt als de applicatie het zelf aanmaakte (kenmerk `invited_by_app` in `app_metadata`); een ander account geeft "Er bestaat al een gebruiker met dit e-mailadres." Een adres met een bestaand profiel (ook backoffice) wordt geweigerd.
- **Zelfregistratie uit** (beslist door Jurgen, 25/11/2026): in elk Supabase-project staat "Allow new users to sign up" uit (`enable_signup = false` lokaal en in CI). Gebruikers komen enkel via een uitnodiging of het seed-script; de admin-API blijft werken.
- **Uitnodigingslink in twee stappen** (beslist door Jurgen, 25/11/2026): de mail linkt naar `/auth/confirm?token_hash=…&type=invite`. Die pagina toont enkel uitleg en een knop; het openen van de link (GET of HEAD) verbruikt het token niet. Pas de klik (Server Action `confirmLink`, in BT-06 nog `confirmInvite`) doet `verifyOtp`, bewaart `invite_verified_at` (databaseklok) en stuurt naar `/set-password?mode=invite`. Token en Auth-foutteksten staan nooit in logs of redirects; de redirects zijn relatief en de pagina is `no-store` zonder referrer.
- **Toestand password-pending** (beslist door Jurgen, 25/11/2026): `getAuthState` kent naast `authenticated`, `unauthenticated`, `inactive` en `unavailable` ook `password-pending` (profiel met `invite_pending`) en `invite-expired` (`password-pending`, maar `invite_verified_at` is meer dan 24 uur geleden of ontbreekt). Een pending sessie wordt overal behandeld als "nog niet binnen": pagina's en `requireRole` sturen naar `/set-password?mode=invite`, aanmelden met een wachtwoord is niet mogelijk, enkel `setPassword` en `signOut` accepteren hem. Een verlopen pending sessie wordt via `/auth/invite-expired` afgemeld, met de melding "De link is verlopen…". De 24 uur lopen op de databaseklok vanaf de klik; er is geen cookie of veld dat de client kan wijzigen.
- **Opnieuw versturen na openen** (beslist door Jurgen, 25/11/2026): Supabase stuurt geen uitnodiging meer naar een bevestigd adres. `resendInvite` probeert eerst een nieuwe uitnodiging en stuurt anders Supabase's eigen mail van het type `recovery` (`resetPasswordForEmail`, eigen mailsjabloon `supabase/templates/recovery.html`) met dezelfde `/auth/confirm`-tussenpagina. In BT-06 accepteert `confirmInvite` dat type enkel voor een technieker met `invite_pending`; BT-06b opent het voor "Wachtwoord vergeten" (zie hieronder). Het mailsjabloon `recovery.html` is in BT-06b neutraal gemaakt (geen "nieuwe uitnodiging"), zodat het klopt voor beide gevallen.
- **Wachtwoord vergeten (P1, BT-06b)**: `requestPasswordReset` valideert het e-mailadres met Zod (enkel het formaat) en geeft daarna altijd hetzelfde resultaat terug (`{ sent: true }`), of het adres nu bestaat, actief is, uitgeschakeld is of Supabase weigert te versturen (G3). Het eigenlijke werk loopt in `after()`: opzoeken van het profiel (e-mail, hoofdletterongevoelig) en enkel voor een **bestaand, actief profiel** `auth.resetPasswordForEmail` (client zonder sessie, terugkeeradres `<SITE_URL>/auth/confirm`, nooit uit de `Host`-header). Fouten komen enkel in de serverlog, zonder adres. Supabase beperkt zelf het aantal mails (per adres en per uur); zolang K6 (eigen mailserver) open is, geldt de lage limiet van de ingebouwde testmailserver.
- **Herstelsessie** (BT-06b, beslist door Jurgen, 25/11/2026 voor de tabel en de 24 uur): de mail linkt naar `/auth/confirm?token_hash=…&type=recovery` (dezelfde tussenpagina met knop; GET en HEAD verbruiken niets). De klik (`confirmLink`) doet `verifyOtp` en kijkt dan naar het **profiel**, niet naar wat de bezoeker stuurt: (a) technieker met `invite_pending` → de uitnodigingssessie zoals voorheen (mode invite; `invite_pending` wordt na het instellen gewist); (b) andere actieve gebruiker (backoffice of technieker) → herstelsessie: een rij in `recovery_sessions` met het `session_id` van de nieuwe sessie, daarna `/set-password?mode=reset`; (c) geen profiel of uitgeschakeld → sessie beëindigen en de algemene melding. Een `invite`-link voor iemand die al een wachtwoord heeft, is ongeldig.
- **Toestanden reset-pending en reset-expired** (BT-06b): `getAuthState` kent er twee bij. `reset-pending` geldt enkel voor **de sessie** die een rij heeft in `recovery_sessions` (de gebruiker heeft er minstens één), binnen 24 uur (bevestigd door Jurgen, 25/11/2026); `reset-expired` is dezelfde sessie na 24 uur. Andere sessies van dezelfde gebruiker, ook zonder rij, blijven gewone sessies. Het `session_id` komt uit `getClaims()` (verifieert de handtekening van het token, dat `getUser` net server-side liet controleren, zodat een ingetrokken sessie nog altijd wordt geweigerd). Dat wordt enkel opgevraagd als de gebruiker minstens één herstelsessie heeft; gewone verzoeken betalen één kleine query. **Kan het `session_id` niet gelezen worden, dan geeft `getAuthState` `unavailable`** (de beperking valt nooit weg door een leesfout). Een aanhoudende `unavailable` blokkeert daardoor **alle** sessies van die gebruiker zolang er een herstelsessie bestaat; dat is de veilige kant van de keuze en verdwijnt zodra het lezen weer lukt of de herstelsessie eindigt. Afdwinging op dezelfde plaatsen als `password-pending`: `requireRole` (codes `reset-pending` en `reset-expired`), `checkRoleAccess` (pagina's en layouts), de loginpagina, `/` en G3 sturen naar `/set-password?mode=reset` of naar `/auth/reset-expired` (beëindigt de sessie, wist daarna de rij van die sessie, toont de verlopen-melding). Een verlopen rij blijft bewust staan tot de sessie beëindigd is: wissen zou de sessie een gewone maken. Aanmelden met een wachtwoord maakt een nieuwe, gewone sessie en verandert niets aan een herstelsessie elders. Enkel `setPassword`, `cancelPasswordReset` (Annuleren) en `signOut` accepteren een herstelsessie.
- **Na het instellen via een herstellink**: `setPassword` (0) leest vóór alles de databasetijd, (1) zet het wachtwoord, (2) beëindigt alle andere sessies (`signOut` met scope `others`, dus ook andere herstelsessies), (3) wist enkel **de eigen rij** en de rijen van die gebruiker die **vóór dat afmelden** bevestigd werden (`deleteEndedRecoveryRows`, vergelijking met de databasetijd uit stap 0; issue #40): een link die tussen het afmelden en het wissen bevestigd wordt, heeft een levende sessie en houdt zijn rij, anders werd die sessie een gewone, (4) stuurt naar het startscherm van de rol. **Het oude wachtwoord wordt geweigerd** (Supabase `same_password`) met "Kies een ander wachtwoord dan je vorige." (beslist door Jurgen, 25/11/2026); in mode invite verandert niets, want daar is er geen vorig wachtwoord. Mislukt stap 2 of 3, dan blijft de gebruiker beperkt; bij een nieuwe poging is een ander wachtwoord nodig (het gekozen wachtwoord is dan al ingesteld), wat onschuldig is. **Annuleren** wist enkel de rij van de eigen sessie, en enkel als Auth het afmelden bevestigde (issue #41): anders blijft de rij staan, want zonder rij zou een nog levende sessie een gewone worden. Hetzelfde geldt voor een verlopen sessie (`/auth/reset-expired`). Een andere herstelsessie van dezelfde gebruiker blijft beperkt. **Opruimen bij `confirmLink`** (issue #42): na het bewaren van de nieuwe rij worden de rijen gewist waarvan de Auth-sessie niet meer bestaat (scherm gesloten, mislukt afmelden). Dat gebeurt enkel als de nieuwe sessie zelf zichtbaar is in `auth.sessions` (anders is die tabel niet te vertrouwen en wordt niets gewist), de nieuwe rij blijft altijd staan, en een fout is enkel een logregel met kind en SQLSTATE. Gebruik van de tweede herstelsessie beëindigt de eerste (stap 2). De melding bij een beëindigde of ongeldige sessie volgt het scherm waarop het formulier stond (verborgen veld `mode`, enkel voor de tekst): in mode reset "Deze link is niet meer geldig. Vraag een nieuwe link aan.", in mode invite "Vraag kantoor om een nieuwe uitnodiging." (beslist door Jurgen, 25/11/2026).
- **Bekende grens** (beslist door Jurgen, 25/11/2026): een herstel- of uitnodigingssessie is beperkt in **deze applicatie**. Wie buiten de app rechtstreeks de Supabase Auth-API met het token van die sessie aanroept, kan daar doen wat Supabase Auth toelaat (bijvoorbeeld het wachtwoord wijzigen, wat de bedoeling is, of de eigen gebruikersgegevens lezen). Data in `public` is niet bereikbaar: RLS staat aan zonder policies en alle data loopt via Drizzle.
- **Aanmeldpogingen beperken (ADR-0005, aanvaard 14/12/2026)**: eigen teller in Postgres in `login` en `requestPasswordReset`, plus een knop om een blokkering op te heffen in B7. Schermen en teksten: hoofdstuk 3, "Aanmeldpogingen beperken (ADR-0005)"; bouwtaken BT-21 en BT-22. Dit lost ook het open punt S2 hieronder op.
- **Open punt, niet gebouwd (S2, opgelost door ADR-0005 zodra BT-21 gebouwd is)**: G3 heeft geen eigen limiet per IP-adres; enkel de limieten van Supabase Auth (per adres en per uur voor het project) gelden. Nog te bekijken bij de keuze van de hosting (K1) en de eigen mailserver (K6), bv. een limiet in de proxy of bij de host.
- **Uitschakelen**: `is_active = false` en `deactivated_at` gevuld (werkt onmiddellijk door de controle in `requireRole`) en daarnaast de gebruiker in Supabase Auth blokkeren (`ban_duration`), zodat hij ook geen nieuwe sessie krijgt, ook niet via een wachtwoordlink.
- **Uitschakelen, zoals gebouwd (BT-07)**: `deactivateTechnician` (Server Action, enkel backoffice) leest enkel het `id` uit het formulier en doet alles in **één databasetransactie**: (1) het profiel vergrendelen met `FOR UPDATE`; (2) weigeren als het geen technieker is (ook een backoffice-id geeft "bestaat niet"), al uitgeschakeld is, of nog `invite_pending` is (zie hieronder); (3) de **open taken** tellen (Toegewezen + Opgepikt, dezelfde telling als de kolom "Open taken") en bij minstens één weigeren met "Uitschakelen kan nog niet. {naam} heeft nog taken die niet afgewerkt zijn ({n}). Wijs die eerst aan een andere technieker toe." (de analyse, US-08, vraagt dezelfde weigering; ontwerp en analyse spreken elkaar niet tegen); (4) anders `is_active = false` en `deactivated_at = now()` (databaseklok, samen vereist door de check constraint); (5) nog **binnen de transactie** het Auth-account blokkeren (`updateUserById` met `ban_duration: "87600h"`, tien jaar; Supabase kent geen "voor altijd"). Mislukt het blokkeren, dan gaat de transactie terug: de technieker is helemaal uitgeschakeld of helemaal niet. Mislukt de commit nadat het blokkeren lukte, dan wordt de blokkering weer opgeheven (best effort). **Herstel en time-out (review)**: de Auth-aanroep binnen de transactie heeft een time-out van 5 seconden (`changeAuthBan`, `src/lib/technicians/ban.ts`), zodat een hangende Auth-server de rijvergrendeling niet vasthoudt; bij een time-out gaat de transactie terug (zoals bij een fout) en wordt de blokkering voor de zekerheid opgeheven, want ze kan toch toegepast zijn. Is de commit "dubbelzinnig" (de commit lukte maar de app kreeg een fout), dan vindt een nieuwe poging de technieker als "al uitgeschakeld": de blokkering wordt dan opnieuw gezet (idempotent, `87600h`) vóór de melding terugkomt. De herstelstap gebeurt **binnen de transactie, terwijl de `FOR UPDATE`-vergrendeling nog vastgehouden wordt** (zoals de gewone blokkeringsstap), zodat een gelijktijdige uitschakeling of heractivering door een andere backoffice-gebruiker niet kan tussenkomen en Auth niet met de database uit de pas loopt. Faalt die herstelpoging, dan wordt dat enkel gelogd (met technieker-id) en krijgt de gebruiker dezelfde melding als voorheen; de actie faalt er niet door. **Bekende grens**: de time-out breekt het HTTP-verzoek naar Auth niet echt af; een laat aankomend verzoek kan nog winnen. Dat faalt naar de veilige kant (bij uitschakelen wordt de blokkering voor de zekerheid opgeheven en een nieuwe poging zet ze opnieuw; `requireRole` weigert een uitgeschakeld profiel sowieso) en wordt opgevolgd in een GitHub-issue. Elke mislukte of mislukte-terugdraai-poging wordt gelogd met het technieker-id (UUID, nooit naam of e-mailadres). Afgewerkte, gefactureerde en geannuleerde taken en hun uren blijven onaangeroerd.
  - **Geen race met toewijzen**: de vergrendeling `FOR UPDATE` botst met de `FOR KEY SHARE` die de foreign key `tasks.assignee_id` neemt, dus een taak die op hetzelfde moment aan deze technieker wordt toegewezen, wordt ofwel nog meegeteld (de toewijzing commit eerst, uitschakelen wordt geweigerd), ofwel wacht ze. **Regel voor BT-08 (toewijzen) en alles wat `assignee_id` zet of wijzigt**: in dezelfde transactie het profiel van de technieker lezen met `FOR SHARE` en `is_active` controleren ("{naam} is niet meer actief. Kies een andere technieker."). Dan ziet een toewijzing die na het uitschakelen komt, de technieker als uitgeschakeld. Een databasetest (`src/db/deactivate.db.test.ts`) bewijst beide volgordes met twee verbindingen.
  - **Sessies**: `requireRole` leest `is_active` bij elk verzoek, dus een aangemelde technieker wordt bij zijn volgende verzoek afgemeld via `/auth/inactive` met "Je account is uitgeschakeld. Neem contact op met kantoor." (beslissing 24/11/2026). Aanmelden geeft altijd de algemene melding (BT-03). De blokkering zorgt er daarnaast voor dat zijn sessie bij Auth niet meer ververst kan worden en dat een wachtwoordlink geen sessie geeft. De admin-API kan sessies niet op gebruikers-id intrekken (`auth.admin.signOut` vraagt het toegangstoken van die sessie, dat de server niet heeft), dus er is geen aparte "alle sessies beëindigen"-stap; een toegangstoken blijft technisch geldig tot hij verloopt, maar de toepassing weigert hem door de profielcontrole. **BT-07b** draait dit terug met `ban_duration: "none"` en `is_active = true`/`deactivated_at = null` (gewiste sessies komen niet terug: de technieker meldt zich opnieuw aan).
  - **Uitgenodigde, nog niet aanvaarde techniekers** (beslist door Jurgen, 25/11/2026): B7 biedt "Uitschakelen" enkel bij **actieve** techniekers (zie de inhoud van B7), dus ook de Server Action weigert een technieker met `invite_pending` ("{naam} heeft de uitnodiging nog niet aanvaard en kan daarom niet uitgeschakeld worden."). Zo'n technieker wordt dus niet uitgeschakeld, maar de uitnodiging kan **ingetrokken** worden (verkeerd adres, of hij haakt af voor hij aanvaardt): zie "Uitnodiging intrekken, zoals gebouwd (BT-07c)" hieronder.
  - **Uitgeschakelde techniekers in B7**: status "Uitgeschakeld", gedempte rij, enkel de knop "Opnieuw activeren" (BT-07b; geen "Uitnodiging opnieuw versturen", dat ook server-side geweigerd wordt). "Toon zijn taken" in de weigering linkt naar `/tasks?technician=<id>`; het filter zelf bouwt BT-09.
- **Herstel van het blok bij aanmelden, zoals gebouwd (issue #62)**: na een mislukte compensatie kunnen Auth en de database uiteenlopen (actief maar geblokkeerd, of uitgeschakeld maar niet geblokkeerd). Er draait geen achtergrondtaak; het enige moment waarop de twee zonder klik samenkomen is het aanmelden (`login`). Twee gevallen leiden tot `repairAuthBan` (`src/lib/technicians/ban-repair.ts`): (a) Auth antwoordt `user_banned` (het zegt dat vóór het het wachtwoord controleert, dus dit is bereikbaar met enkel een e-mailadres; vastgelegd in `e2e/auth.spec.ts`) en (b) Auth laat een uitgeschakelde technieker toe (juist wachtwoord). De database is de waarheid: de transactie vergrendelt het profiel (`FOR UPDATE`, dezelfde vergrendeling als uitschakelen en activeren), leest opnieuw en wijzigt het blok enkel als profiel en Auth nog verschillen, enkel voor een technieker die zijn wachtwoord koos. **Het herstel loopt na het antwoord** (`after`), zodat het antwoord voor de bezoeker niet trager of anders is: dezelfde algemene melding, met een fout of juist wachtwoord, ook voor onbekende adressen. Deze wijziging voegt geen verschil in melding of timing toe. Let op: GoTrue zelf antwoordt voor een geblokkeerd account mogelijk sneller dan voor een ander adres; dat is bestaand gedrag van Supabase en niet door deze wijziging veroorzaakt. Wat het herstel doet, is voor iedereen ongevaarlijk om uit te lokken (Auth gaat enkel in de pas lopen met de database) en de aanmeldlimiet (ADR-0005) begrenst de frequentie. Een geslaagd herstel wordt gelogd met `console.info` en enkel het technieker-id (UUID); een fout enkel met het soort fout. Een actieve technieker die nog geblokkeerd was, meldt zich bij de eerstvolgende poging aan. **Overblijvende gevallen** (opgevolgd in issue #62): een technieker die nooit meer aanmeldt, houdt een afwijkend blok; en een actieve maar geblokkeerde technieker die zijn wachtwoord vergeten is, kan het niet zelf oplossen (ook "Wachtwoord vergeten" geeft hem geen sessie): kantoor moet ingrijpen (uitschakelen en opnieuw activeren zet het blok recht).
- **Opnieuw activeren, zoals gebouwd (BT-07b, P3)**: `reactivateTechnician` (Server Action, enkel backoffice, `requireRole` eerst) is het spiegelbeeld van uitschakelen en leest enkel het `id` uit het formulier. Alles gebeurt in **één databasetransactie**: (1) het profiel vergrendelen met `FOR UPDATE` (`reactivateTechnicianProfile`); (2) weigeren als het geen technieker is (ook een backoffice-id of onbestaand id geeft "bestaat niet"), al actief is ("{naam} is al actief. Laad de pagina opnieuw.") of nog `invite_pending` is ("{naam} heeft de uitnodiging nog niet aanvaard en is niet uitgeschakeld."); de meldingen bevatten enkel de naam van die ene technieker, geen opsomming van gebruikers; (3) anders `is_active = true` en `deactivated_at = null` (samen vereist door de check constraint `profiles_active_matches_deactivated_at`); (4) nog **binnen de transactie** de blokkering in Supabase Auth opheffen (`updateUserById` met `ban_duration: "none"`). Mislukt het opheffen, dan gaat de transactie terug: de technieker is helemaal opnieuw actief of helemaal niet. Mislukt de commit nadat het opheffen lukte, dan wordt de blokkering opnieuw gezet (`ban_duration: "87600h"`, best effort; `requireRole` weigert een profiel met `is_active = false` sowieso). **Herstel en time-out (review)**: dezelfde time-out van 5 seconden op de Auth-aanroep (bij een time-out: terugdraaien en de blokkering opnieuw zetten); vindt een nieuwe poging de technieker als "al actief" (dubbelzinnige commit), dan wordt de blokkering opgeheven (idempotent) vóór de melding terugkomt; de herstelstap gebeurt ook hier binnen de transactie en de vergrendeling; faalt ze, dan wordt dat enkel gelogd en komt dezelfde melding als voorheen. Bekende grens: zie hierboven (de time-out breekt het verzoek naar Auth niet echt af; een laat verzoek kan nog winnen, faalt naar de veilige kant, opgevolgd in een GitHub-issue). Mislukte pogingen worden gelogd met het technieker-id (UUID, geen naam of e-mailadres). Het oude wachtwoord blijft geldig en er wordt geen uitnodiging verstuurd; gewiste sessies komen niet terug, de technieker meldt zich opnieuw aan. **Taken worden niet automatisch teruggegeven**: de technieker begint zonder open taken en kan weer toegewezen worden (BT-08, toewijzen in B2, is gebouwd). In B7 staat bij een uitgeschakelde technieker de knop **Opnieuw activeren** (dialoog en bevestigingsmelding zoals in de mockup); na het activeren staat hij als "Actief" in de lijst met de knop "Uitschakelen".
- **Uitnodiging intrekken, zoals gebouwd (BT-07c)**: `revokeInvitation` (Server Action, enkel backoffice, `requireRole` eerst) leest enkel het `id` uit het formulier. **Techniek**: het Auth-account wordt eerst **geblokkeerd** (`ban_duration: "87600h"`) en daarna **verwijderd**, en het profiel wordt **echt verwijderd** (geen markering): een uitgenodigde technieker heeft nooit taken, uren of klanten gehad, dus er gaat niets verloren dat bewaard moest blijven (anders dan bij uitschakelen). Blokkeren alleen zou de technieker in de lijst of het e-mailadres bezet laten; enkel verwijderen zonder blokkering zou bij een mislukte verwijdering een bruikbare link overlaten. **Volgorde en waarom**: `profiles.id` heeft een foreign key naar `auth.users` met `ON DELETE RESTRICT`, dus het Auth-account kan pas weg als het profiel weg is; en de Auth-server gebruikt een eigen databaseverbinding die op onze rijvergrendeling zou blijven wachten, dus het verwijderen kan niet binnen de transactie. Daarom: (1) **één transactie**: `revokeInvitationProfile` vergrendelt het profiel (`FOR UPDATE`), weigert als het geen technieker is (ook een backoffice-id geeft "bestaat niet"), weigert als hij geen openstaande uitnodiging meer heeft (`invite_pending = false`: "{naam} heeft al een wachtwoord gekozen en kan niet meer ingetrokken worden. Laad de pagina opnieuw."), weigert als er nog iets naar hem verwijst ("De uitnodiging van {naam} kan niet ingetrokken worden: er hangen nog gegevens aan."; gecontroleerd op `customers.created_by`, alle personenkolommen van `tasks` en `task_completions`; in principe onmogelijk omdat BT-08 niet toewijst aan een uitgenodigde technieker, en de foreign keys `ON DELETE RESTRICT` weigeren het verwijderen sowieso), verwijdert zijn `recovery_sessions` (sessieboekhouding, geen bedrijfsgegevens) en daarna het profiel; (2) nog **binnen de transactie** het Auth-account blokkeren, met de time-out van 5 seconden van `changeAuthBan`. Mislukt dat, dan gaat de transactie terug (profiel blijft, account onaangeroerd). Komt er een fout nadat de blokkering gezet is (commitfout of time-out), dan beslist de herstelstap "Dubbelzinnige commit" hieronder of de blokkering blijft of wordt opgeheven; (3) **na de commit** het Auth-account verwijderen (`deleteAuthAccount`, zelfde time-out). Mislukt dat, dan wordt het enkel gelogd met het id (nooit naam of e-mailadres) en krijgt de gebruiker toch de succesmelding: het account blijft geblokkeerd en heeft geen profiel, dus de link en elke sessie zijn nutteloos. **Opnieuw uitnodigen** van hetzelfde adres hergebruikt zo'n achtergebleven account (marker `invited_by_app`; zie "Hergebruik bij opnieuw uitnodigen" hieronder). **Dubbelzinnige commit**: komt er een fout nadat de blokkering gezet is (commitfout of time-out), dan leest de actie het profiel opnieuw. Staat het er nog, dan is alles teruggedraaid en wordt de blokkering opgeheven. Is het weg, dan is de commit toch gelukt: de blokkering blijft staan, het account wordt alsnog verwijderd (mislukt dat, dan blijft een geblokkeerd account zonder profiel achter) en de gebruiker krijgt de succesmelding (met de naam van de technieker). Lukt het opnieuw lezen niet, dan blijft de blokkering staan (de link blijft dood) en kan de actie herhaald worden. **Hergebruik bij opnieuw uitnodigen**: `inviteTechnician` heft de blokkering van een bestaand account met marker `invited_by_app` enkel op als er geen profiel met dat account-id bestaat (het e-mailadres in `auth.users` en `profiles` kan uiteenlopen); bestaat er wel een profiel, dan is het adres een duplicaat en blijft de blokkering (van een uitgeschakelde technieker) staan. In B7 staat bij een uitgenodigde technieker naast "Uitnodiging opnieuw versturen" de knop **Uitnodiging intrekken** (dialoog zoals in de mockup, rode knop).
- **Taak aanmaken, zoals gebouwd (BT-08)**: `createTask` (Server Action in `tasks/actions.ts`, enkel backoffice, `requireRole` eerst) leest enkel de bekende velden van het formulier (`readCreateTaskForm`: status, aanmaker en nummer uit het verzoek worden nooit gelezen) en valideert ze met Zod (`parseCreateTask`: `taskSchema`, en voor een nieuwe klant de velden naam, telefoon, e-mail en opmerkingen met `customerSchema`; het adres van de nieuwe klant is de locatie van de taak en wordt één keer gecontroleerd, als locatie). Daarna **één databasetransactie** (`createTaskInTransaction`, `src/lib/tasks/create.ts`): (1) een bestaande klant moet bestaan; (2) het profiel van de technieker wordt gelezen met **`FOR SHARE`** en gecontroleerd door `checkTransition({ action: "createTask", … })`: moet een technieker zijn en actief, en dan ook geen uitnodiging die nog openstaat; (3) pas daarna worden de nieuwe klant (`created_by` = de gebruiker) en de taak ingevoegd: Open zonder technieker, Toegewezen met technieker, `created_by` en `updated_by` = de gebruiker, taaknummer van de database. Een weigering gebeurt dus vóór het schrijven en laat niets achter; een fout bij het schrijven (bv. de taak na de klant) draait de hele transactie terug. Dit is de regel uit BT-07: een uitschakeling die op hetzelfde moment loopt (`FOR UPDATE`) wordt ofwel afgewacht (dan zien we de technieker als uitgeschakeld), ofwel telt ze onze nieuwe taak mee en weigert ze (databasetest met twee verbindingen; twee gelijktijdige taken voor dezelfde technieker blokkeren elkaar niet, want `FOR SHARE` is gedeeld). Meldingen: een onbestaand id of een gebruiker die geen technieker is geeft dezelfde melding ("Kies een technieker uit de lijst."), een uitgeschakelde "{naam} is niet meer actief. Kies een andere technieker." (de pagina wordt dan ververst zodat de keuzelijst hem niet meer toont), een technieker met openstaande uitnodiging "{naam} heeft de uitnodiging nog niet aanvaard. Kies een andere technieker." (beslist door Jurgen, 25/11/2026: een uitgenodigde technieker die nog niet aanvaardde is niet toewijsbaar). Na een geslaagde actie `revalidatePath("/tasks")` en `redirect("/tasks?saved=<nummer>")`. Het formulier wordt met de hand verstuurd (`onSubmit` en `startTransition`, niet met `action={…}`): React wist een formulier na een action, en een geweigerd formulier moet behouden wat getypt is; de knop is uitgeschakeld tot React de pagina overnam. De klantenzoeker roept de Server Action `searchCustomers` aan (`customers/actions.ts`, enkel backoffice, tekst gevalideerd en als gewone waarde in de query, `%` en `_` letterlijk); de overige klantenacties komen in BT-18. De keuzelijsten (soort werk, duur, technieker) zijn gewone HTML-elementen (`NativeSelect`, keuzerondjes): ze nemen altijd deel aan het formulier en werken met toetsenbord en schermlezer zonder extra code.
- **Eerste backoffice-gebruiker** (zaakvoerder of backoffice-medewerker): via een eenmalig script `pnpm seed:backoffice <naam> <e-mail>` dat Jurgen lokaal draait met de service role key. Geen scherm om backoffice-gebruikers toe te voegen (zie hoofdstuk 10, P4).

### Server Actions en validatie

- Elke Server Action volgt hetzelfde patroon:
  1. `requireRole(...)` (rol + actief);
  2. input valideren met het Zod-schema (ook al valideert het formulier al in de browser);
  3. eigendom en status controleren (bv. taak is van deze technieker) via de overgangsregels;
  4. voorwaardelijke update in een transactie;
  5. `revalidatePath` en een resultaat `{ ok: true } | { ok: false, fieldErrors, formError }` met Nederlandse meldingen.
- Formulieren werken met `useActionState`; Client Components enkel voor de urenstepper, de klantenzoeker, de selectievakjes in B1 en de dialogen.
- `markInvoiced` krijgt een lijst id's; enkel taken met status Afgewerkt worden gemarkeerd, de rest wordt gemeld ("2 taken waren al gefactureerd").
- `cancelTask` (P2): voorwaardelijke update `WHERE status IN ('open','assigned')`; vult `cancelled_at`, `cancelled_by` en eventueel `cancellation_reason`. Raakt de update 0 rijen omdat de taak intussen opgepikt is, dan de specifieke melding uit B3.
- `updateTask` met "Nog niet toewijzen" bij een toegewezen taak (P2): `status = 'open'`, `assignee_id = NULL`, voorwaardelijk op `status = 'assigned'`.
- Het Zod-schema voor een taak bevat `workType: z.enum(['inspection','maintenance','repair'])` met de Nederlandse foutmelding uit B2.
- **Autorisatietests**: per Server Action een test dat een technieker geen backoffice-actie kan doen, een technieker geen taak van een collega kan oppikken of afmelden, een uitgeschakelde gebruiker niets kan, en een geannuleerde taak niet meer opgepikt, bewerkt of afgemeld kan worden.

### Export (K3: CSV, beslist)

- Route handler `GET /tasks/export/download?from=…&to=…&scope=completed|all` (backoffice-only, zelfde `requireRole`).
- Formaat: **CSV met puntkomma als scheidingsteken, UTF-8 met BOM, decimale komma**. Belgische Excel opent dit rechtstreeks met de juiste kolommen en accenten, en er is geen extra dependency nodig. Bestandsnaam `taken-2026-11-01-tot-2026-11-30.csv`.
- Kolommen: Taaknummer, Datum, Klant, Adres, Technieker, Soort werk, Omschrijving, Gewerkte uren, Notities, Status (zie B4). Het taaknummer staat als gewoon getal (`1042`), zodat Excel erop kan sorteren.
- Beveiliging tegen formule-injectie: celwaarden die beginnen met `=`, `+`, `-`, `@` krijgen een `'` ervoor (OWASP CSV injection).

### End-to-end tests in CI (K4: lokale Supabase, beslist)

- In GitHub Actions draait een **lokale Supabase via de Supabase CLI** (Docker op de runner). Niets extern, geen extra kosten, geen secrets van een echt Supabase-project in GitHub.
- Stappen in de CI-job: Supabase CLI installeren met de officiële action `supabase/setup-cli`, `supabase start`, de Drizzle-migraties toepassen op de lokale database (`pnpm db:migrate`), de app bouwen en starten, Playwright draaien, `supabase stop`. De lokale URL en sleutels komen uit `supabase status` en zijn testsleutels die enkel op de runner bestaan.
- Dezelfde lokale database dient ook voor de test "elke tabel heeft RLS aan" en voor de autorisatietests die een echte database nodig hebben.
- `supabase/config.toml` (gemaakt met `supabase init`) komt in de repository. De Supabase-migratiemap wordt niet gebruikt: migraties blijven enkel Drizzle (ADR-0002, regel 4).
- Mails (uitnodiging, wachtwoord vergeten) worden in de lokale Supabase opgevangen door de ingebouwde testmailbox (Inbucket/Mailpit), zodat Playwright de link uit de mail kan openen.
- De Supabase CLI is geen npm-dependency: in CI komt hij via de GitHub Action, lokaal installeert de developer hem zelf (Docker vereist). Dit is een wijziging aan de CI-configuratie, goedgekeurd via K4.

### Tijd en taal

- Alle weergave in `nl-BE` en tijdzone `Europe/Brussels` via `Intl.DateTimeFormat` (standaardbibliotheek). "Vandaag/Morgen" in T1 rekent in Belgische tijd, niet in de tijdzone van de server.

### Dependencies (K2: goedgekeurd op 24/11/2026)

Alle onderstaande vallen binnen de beslist stack en zijn goedgekeurd door Jurgen:

| Package                                                                                                             | Waarvoor                                   | Bouwtaak |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------- |
| `drizzle-orm`, `drizzle-kit` (dev)                                                                                  | Database-laag en migraties (ADR-0002)      | BT-01    |
| `postgres` (postgres.js)                                                                                            | Databasedriver voor Drizzle                | BT-01    |
| `server-only`                                                                                                       | Voorkomt dat servercode in de browser komt | BT-01    |
| `@supabase/supabase-js`, `@supabase/ssr`                                                                            | Authenticatie en sessies (ADR-0002)        | BT-02    |
| `zod`                                                                                                               | Validatie (Beslist)                        | BT-02    |
| shadcn/ui-componenten en hun afhankelijkheden (o.a. Radix UI-pakketten, `class-variance-authority`, `lucide-react`) | UI-componenten (Beslist)                   | BT-04    |

Geen andere dependencies. Datums, CSV en urenberekening met de standaardbibliotheek. De goedgekeurde
voorstellen (P1, P2, P3, P5, P6) vragen geen extra dependency. Blijkt tijdens de bouw toch een
extra package nodig, dan vraagt de developer opnieuw goedkeuring.

### Hosting (K1, nog open)

Het ontwerp gebruikt enkel standaard Next.js (Server Components, Server Actions, route handlers,
`proxy.ts`) en geen leverancierspecifieke diensten. Het werkt dus op elke optie. Impact per optie:

| Optie                                                       | Impact op dit ontwerp                                                                                                                              |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel met functies in regio Frankfurt (`fra1`)             | Geen aanpassingen. Eenvoudigst. Amerikaans bedrijf: verwerkersovereenkomst en doorgifte nakijken (GDPR). Supabase in Frankfurt, dus korte afstand. |
| EU-provider met container (bv. Scaleway, Hetzner, OVHcloud) | Next.js als `output: 'standalone'` in een Docker-image. Meer beheer (updates, certificaten, monitoring) voor Jurgen of een beheerde laag erboven.  |
| EU-PaaS (bv. Scalingo, Clever Cloud)                        | Geen codewijzigingen; build-instellingen per platform. Middenweg tussen gemak en EU-leverancier.                                                   |

In alle gevallen moet de site-URL in Supabase Auth (redirect-URL's voor de uitnodigings- en resetmail) ingesteld worden.
Blijft open tot er een demo of echte klant is (K1). De bouwtaken hangen er niet van af: alles wordt lokaal en in CI getest.

---

## 7. Opdeling in bouwtaken

Elke bouwtaak = één branch en één pull request, met tests, en lint/typecheck/test groen.
Volgorde is bindend: latere taken bouwen op eerdere. De nummers van versie 1 zijn behouden;
nieuwe taken hebben een suffix `b` en staan direct na de taak waarop ze voortbouwen.

| #      | Bouwtaak                             | Inhoud                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | User stories / voorstellen                    | Hangt af van                      |
| ------ | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------- |
| BT-01  | Databasekoppeling Drizzle + Supabase | Dependencies (K2), `src/db/client.ts` (server-only), `drizzle.config.ts`, scripts `db:generate` en `db:migrate`, `.env.example` (zonder waarden). `supabase/config.toml` en CI-job met lokale Supabase via de Supabase CLI (K4). Test die controleert dat elke tabel in `public` RLS aan heeft. Nog geen tabellen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Basis                                         | —                                 |
| BT-02  | Gebruikersprofielen en rollen        | Migratie `profiles` + enum `user_role` + RLS; Supabase-clients (server, browser, admin); `getCurrentUser`/`requireRole`; seed-script eerste backoffice-gebruiker; unit tests voor `requireRole`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | US-08 (basis)                                 | BT-01                             |
| BT-03  | Aanmelden en uitloggen               | G1 (nog zonder de link "Wachtwoord vergeten?"; die komt in BT-06b), `proxy.ts` (sessie verversen, niet-aangemelden naar `/login`), uitloggen, doorsturen volgens rol, uitgeschakelde gebruiker geweigerd, route groups `(technician)` en `(backoffice)` met lege layouts en "niet voor jou bedoeld"-pagina. E2E in CI: aanmelden als beide rollen.                                                                                                                                                                                                                                                                                                                                                                                                                                 | US-03, US-06 (toegang)                        | BT-02                             |
| BT-04  | UI-basis                             | shadcn/ui opzetten (Button, Input, Label, Textarea, Select, RadioGroup, Badge, Card, Dialog, Table, Checkbox, Tabs, Alert); AppHeader per rol; `StatusBadge` (zes statussen), `WorkTypeLabel`; `time/format.ts` (uren `1u30`/`1,5`, datums nl-BE, Europe/Brussels) en `tasks/labels.ts` (labels, `#1042`) met unit tests.                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Basis, P5, P6                                 | BT-03                             |
| BT-05  | Datamodel taken en klanten           | Migraties `customers`, `tasks` (met `number` identity vanaf 1001, `work_type`, `cancelled_at/by`, `cancellation_reason`), `task_completions`, enums `task_status` (met `cancelled`) en `work_type`, check constraints, indexen, RLS. `tasks/transitions.ts` met unit tests voor alle overgangen uit hoofdstuk 4. Zod-schema's voor taak (met soort werk), klant, afmelding, correctie, annulering.                                                                                                                                                                                                                                                                                                                                                                                 | Basis voor alle, P2, P5, P6                   | BT-02                             |
| BT-06  | Techniekers uitnodigen               | B7 (lijst + dialoog toevoegen + opnieuw versturen), `/auth/confirm` (type invite), G2 Wachtwoord instellen (mode invite). Tests: dubbel e-mailadres, rolcontrole. E2E: uitnodigingsmail uit de lokale testmailbox openen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | US-08                                         | BT-04, BT-05                      |
| BT-06b | Wachtwoord vergeten                  | G3, link op G1, `requestPasswordReset` (altijd dezelfde melding), `/auth/confirm` uitbreiden met type recovery, G2 in mode reset (andere titel, andere melding bij verlopen link). Tests: onbekend adres geeft dezelfde melding, uitgeschakelde gebruiker kan zich na reset niet aanmelden. E2E: reset via de lokale testmailbox.                                                                                                                                                                                                                                                                                                                                                                                                                                                  | P1                                            | BT-06                             |
| BT-07  | Technieker uitschakelen              | Dialoog uitschakelen in B7; weigeren bij open taken (Toegewezen + Opgepikt); Supabase Auth ban; tests (geen aanmelding meer, afgewerkte taken blijven zichtbaar).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | US-08                                         | BT-06                             |
| BT-07b | Technieker opnieuw activeren         | Knop en dialoog "Opnieuw activeren" in B7, `reactivateTechnician` (`is_active`, `deactivated_at`, ban opheffen). Tests: enkel backoffice, enkel uitgeschakelde techniekers, daarna weer aanmelden (E2E). Toewijsbaar in B2 volgt met BT-08, dat `is_active` moet controleren.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | P3                                            | BT-07                             |
| BT-07c | Uitnodiging intrekken                | Knop en dialoog "Uitnodiging intrekken" bij een uitgenodigde technieker in B7, `revokeInvitation` (Auth-account blokkeren en verwijderen, profiel verwijderen). Tests: enkel backoffice, enkel openstaande uitnodigingen, weigeren bij gekoppelde gegevens, daarna werkt de oude link niet meer (E2E). Beslist door Jurgen, 25/11/2026.                                                                                                                                                                                                                                                                                                                                                                                                                                            | US-08                                         | BT-07                             |
| BT-08  | Taak aanmaken en toewijzen           | B2 nieuw: klantenzoeker, nieuwe klant inline, locatie overnemen/aanpassen, **soort werk** (verplicht), technieker kiezen (enkel actieven), status Open/Toegewezen, taaknummer in de bevestiging. Server Action `createTask` met tests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | US-01, US-02, US-07 (deel), P5, P6            | BT-05                             |
| BT-09  | Takenoverzicht                       | B1: statustabs met aantallen (incl. Geannuleerd; Actief zonder geannuleerde), filters technieker en periode (via URL), tabel met **Nr.** en **Soort**, kaarten op gsm, "sinds" bij Opgepikt, lege toestanden.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | US-06, P2 (lijst), P5, P6                     | BT-08                             |
| BT-10  | Taakdetail backoffice en bewerken    | B3 (taaknummer, soort werk, info + tijdlijn + afmelding lezen, weergave van een geannuleerde taak) en B2 in bewerkmodus; opnieuw toewijzen bij Toegewezen, ook terug naar "Nog niet toewijzen" (Open); geen bewerken bij Afgewerkt/Gefactureerd/Geannuleerd. `updateTask` met tests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | US-06, US-02, US-04 (deel), P2 (deel), P5, P6 | BT-09                             |
| BT-11  | Mijn taken (technieker)              | T1 (tabs Te doen/Afgewerkt, groeperen per dag, Te laat, taaknummer en soort werk op de kaarten, geen geannuleerde taken) en T2 enkel lezen. Tests: enkel eigen taken, sortering, geannuleerde taken niet zichtbaar. E2E op gsm-viewport.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | US-03, P5, P6                                 | BT-08                             |
| BT-12  | Taak oppikken                        | Knop + bevestiging in T2, `pickUpTask` (voorwaardelijke update, tijdstip). Meerdere opgepikte taken toegelaten (K5). Tests: andermans taak, verkeerde status, gelijktijdige wijziging, tweede taak oppikken lukt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | US-11                                         | BT-11                             |
| BT-13  | Taak afmelden                        | T3 met urenstepper per kwartier, notities; `completeTask`; T2 toont afmelding enkel lezen. Tests: uren 0, geen kwartier, andermans taak, niet opgepikt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | US-05                                         | BT-12                             |
| BT-14  | Taak terugzetten                     | Dialoog in B3, `resetTask` (andere technieker/datum, `picked_up_at` wissen). Tests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | US-04                                         | BT-10, BT-12                      |
| BT-14b | Taak annuleren                       | Knop en dialoog "Taak annuleren" in B3 (Open en Toegewezen), `cancelTask` met reden (niet verplicht), melding in T2 "Deze taak is geannuleerd door kantoor", ook bij oppikken van een intussen geannuleerde taak. Tests: niet vanuit Opgepikt of later, enkel backoffice, gelijktijdig oppikken en annuleren, geannuleerde taak niet meer te bewerken.                                                                                                                                                                                                                                                                                                                                                                                                                             | P2                                            | BT-10, BT-12                      |
| BT-15  | Uren corrigeren                      | Dialoog in B3, `correctHours` met reden; oorspronkelijke uren zichtbaar; geweigerd bij Gefactureerd. Tests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | US-12                                         | BT-10, BT-13                      |
| BT-16  | Export voor facturatie               | B4 + route handler CSV (puntkomma, BOM, decimale komma, geldende uren, **taaknummer en soort werk**, CSV-injectie afgeschermd, nooit geannuleerde taken), melding bij lege periode. Unit tests op `export/csv.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | US-13, P5, P6                                 | BT-13, BT-15                      |
| BT-17  | Markeren als gefactureerd            | Selectievakjes + balk in B1 (tab Afgewerkt), knop in B3, `markInvoiced`/`unmarkInvoiced`. Tests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | US-14                                         | BT-09, BT-13                      |
| BT-18  | Klantenbeheer                        | B5 en B6 (lijst, zoeken, aanmaken, wijzigen, taken van de klant met taaknummer en soort werk, "Nieuwe taak voor deze klant").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | US-07                                         | BT-08                             |
| BT-19  | Adres openen in kaarten-app (Could)  | Adres in T2 als link naar de kaarten-app (`https://www.google.com/maps/search/?api=1&query=…`); bel-link voor telefoon.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | US-09                                         | BT-11                             |
| BT-20  | End-to-end hoofdstroom               | Playwright in CI tegen de lokale Supabase (K4): aanmaken met soort werk → toewijzen → oppikken (gsm) → afmelden → corrigeren → exporteren (taaknummer in het bestand) → gefactureerd. Tweede stroom: taak aanmaken → annuleren → verdwijnt bij de technieker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Alle Must, P2                                 | BT-01 t.e.m. BT-17 (incl. BT-14b) |
| BT-21  | Aanmeldpogingen beperken (teller)    | Volgens ADR-0005, "Implementatie" stap 1 tot 4, 6 en 7, eventueel in meerdere pull requests: migratie `auth_attempts` met RLS; teller-module (`src/lib/auth/attempt-limiter.ts`, met een leesfunctie "geblokkeerd tot" per e-mailadres voor BT-22); `login` en `requestPasswordReset` aanpassen; tekst `tooManyAttempts` met punt; meldingen op G1 volgens hoofdstuk 3 (zelfde `Alert`, focus, één aankondiging); logregels; checklist in de README. Tests zoals in de ADR (unit, action, database, e2e, guard-test; zie V-A2 voor `resendInvite`).                                                                                                                                                                                                                                | ADR-0005, #106, #43                           | BT-06b                            |
| BT-22  | Blokkering opheffen in B7            | Label "Aanmelden geblokkeerd tot …" en knop **Blokkering opheffen** bij actieve techniekers; blok **Kantoor** met actieve backoffice-gebruikers (K9); dialoog, succes- en foutmeldingen, hulpzin; `unblockLogin` (enkel `profileId`, K10; markeert enkel de aanmeldpogingen (`kind = login`) van het account (`cleared_at`: ze tellen niet meer voor de account-regels, wel voor de IP-regel, K11, #144), alle IP's (beslist door Jurgen, 15/12/2026); logregel met id's). Tests: enkel backoffice (`server-actions-matrix.test.ts`, `route-authorization.test.ts`), uitgeschakeld/onbekend id geweigerd, idempotent, geen IP of aantallen in de pagina; e2e: technieker blokkeren, backoffice heft op, technieker meldt aan. Mag pas na goedkeuring van dit ontwerp (K9 tot K11). | ADR-0005 stap 5, #106                         | BT-21, BT-07c                     |

Totaal: **26 bouwtaken** (20 uit versie 1, plus BT-06b, BT-07b, BT-07c, BT-14b, en BT-21 en BT-22 voor ADR-0005).
BT-18 en BT-19 kunnen later of weggelaten worden zonder de Must-stories te raken.
Na BT-17 is de volledige Must-flow bruikbaar. BT-06b, BT-07b en BT-14b kunnen ook later in de reeks
gebouwd worden, zolang hun afhankelijkheden klaar zijn.

---

## 8. Traceerbaarheid

### User stories

| User story                            | Prioriteit | Scherm(en)                                      | Bouwtaak(en)        |
| ------------------------------------- | ---------- | ----------------------------------------------- | ------------------- |
| US-01 Taak aanmaken                   | Must       | B2, B1                                          | BT-05, BT-08        |
| US-02 Taak toewijzen                  | Must       | B2, B3                                          | BT-08, BT-10        |
| US-03 Mijn taken bekijken             | Must       | G1, T1, T2                                      | BT-03, BT-11        |
| US-04 Toewijzing wijzigen/terugzetten | Should     | B2, B3 (dialoog Terugzetten)                    | BT-10, BT-14        |
| US-05 Taak afmelden                   | Must       | T2, T3, T1 (tab Afgewerkt)                      | BT-13               |
| US-06 Takenoverzicht en opvolging     | Must       | B1, B3                                          | BT-09, BT-10        |
| US-07 Klanten bijhouden               | Should     | B2 (klantenzoeker), B5, B6                      | BT-08, BT-18        |
| US-08 Techniekers beheren             | Must       | B7, G2                                          | BT-02, BT-06, BT-07 |
| US-09 Locatie openen in navigatie     | Could      | T2                                              | BT-19               |
| US-10 Foto's bij afmelding            | Could      | Niet in de eerste versie (analyse hoofdstuk 10) | —                   |
| US-11 Taak oppikken                   | Must       | T2 (dialoog Oppikken)                           | BT-12               |
| US-12 Gewerkte uren corrigeren        | Must       | B3 (dialoog Uren corrigeren)                    | BT-15               |
| US-13 Exporteren voor facturatie      | Must       | B4                                              | BT-16               |
| US-14 Markeren als gefactureerd       | Should     | B1 (tab Afgewerkt), B3                          | BT-17               |

Alle Must-stories (US-01, 02, 03, 05, 06, 08, 11, 12, 13) zijn gedekt.

**Gepland (#249)**: de gewijzigde en nieuwe criteria van de kalenderplanning en hun bouwtaken staan in
[taakplanning-kalender.md](taakplanning-kalender.md), hoofdstuk 8.1: US-01 AC-3 en AC-6 (BT-K01), US-01 AC-4 (BT-K08),
US-04 AC-4 (BT-K06), US-06 AC-5 (BT-K04). US-01 AC-5 is vervallen (21/12/2026).

_Facturatie (Gepland #251)_: US-13 is sinds de analyse facturatie 3.0 een Should-story. De nieuwe en gewijzigde criteria van
US-05 (AC-7), US-12 (AC-4 tot AC-6) en US-14 (AC-4 tot AC-8) zijn getraceerd naar schermen en bouwtaken BT-F01 tot BT-F17 in
`taakplanning-facturatie.md`, hoofdstuk 8.

### Goedgekeurde voorstellen (K7, 24/11/2026)

| Voorstel                                      | Scherm(en)                                                                               | Bouwtaak(en)                                           |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| P1 Wachtwoord vergeten                        | G1 (link), G3, G2 (mode reset)                                                           | BT-06b                                                 |
| P2 Taak annuleren / terug naar Open           | B3 (dialoog Taak annuleren), B2 (Nog niet toewijzen), B1 (tab Geannuleerd), T2 (melding) | BT-05, BT-09, BT-10, BT-14b, BT-20                     |
| P3 Technieker opnieuw activeren               | B7 (dialoog Opnieuw activeren)                                                           | BT-07b                                                 |
| P5 Taaknummer                                 | T1, T2, T3, B1, B2, B3, B4, B6                                                           | BT-04, BT-05, BT-08, BT-09, BT-10, BT-11, BT-16, BT-18 |
| P5 Statusgeschiedenis                         | Niet gebouwd (zie hoofdstuk 5 en 10)                                                     | —                                                      |
| P6 Soort werk (Nazicht/Onderhoud/Herstelling) | B2, T1, T2, B1, B3, B4, B6                                                               | BT-04, BT-05, BT-08, BT-09, BT-10, BT-11, BT-16, BT-18 |

---

## 9. Voorstellen: goedgekeurd en verwerkt

Jurgen keurde op 24/11/2026 deze voorstellen goed (K7). Ze zitten nu in de schermen, het datamodel en de bouwtaken.

| #   | Voorstel                                                                                     | Hoe verwerkt                                                                                                                                               |
| --- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | **Wachtwoord vergeten** (G3)                                                                 | G3 is een gewoon scherm; G2 heeft een variant voor de resetlink. Bouwtaak BT-06b.                                                                          |
| P2  | **Taak annuleren** (Open of Toegewezen) en een toegewezen taak terug op "Nog niet toewijzen" | Nieuwe eindstatus **Geannuleerd** in plaats van echt verwijderen (motivatie in hoofdstuk 5). Terug naar Open via Bewerken. Bouwtaken BT-05, BT-10, BT-14b. |
| P3  | **Technieker opnieuw activeren**                                                             | Knop en dialoog in B7; Supabase-blokkering opgeheven. Bouwtaak BT-07b.                                                                                     |
| P5  | **Taaknummer** (en eventueel een statusgeschiedenis)                                         | Taaknummer: identity-kolom vanaf 1001, overal zichtbaar en in de export. Statusgeschiedenis: **weggelaten**, past niet eenvoudig (hoofdstuk 5 en 10).      |
| P6  | **Soort werk** als keuzeveld (Nazicht / Onderhoud / Herstelling), ook in de export           | Verplicht keuzeveld in B2, enum `work_type`, getoond in alle lijsten en details, kolom in de export.                                                       |

Twee invullingen die de analyse openliet (ongewijzigd sinds versie 1):

- De technieker ziet na een correctie **zijn eigen ingevulde uren**, niet de gecorrigeerde (hangt samen met V21). Eenvoudig om te keren.
- De tab "Afgewerkt" in Mijn taken toont de **laatste 30 dagen**.

Afwijkingen van de aannames A12–A22: **geen**. Wel twee aanvullingen op de analyse door de goedgekeurde voorstellen:
een zesde status Geannuleerd (naast de vijf uit de analyse) en een extra verplicht veld Soort werk (naast de verplichte velden uit A14).

---

## 10. Later (niet in deze versie)

Jurgen besliste op 24/11/2026 dat deze voorstellen niet in deze versie komen. Ze zitten niet in de schermen, het datamodel of de bouwtaken.

| #   | Voorstel                                                                                             | Waarom het voorgesteld werd                                                                               | Wat dat nu betekent                                                                                                                                                                                              |
| --- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P4  | **Backoffice-gebruikers via het scherm toevoegen** (rol kiezen in B7, scherm dan "Gebruikers").      | Nu moet Jurgen het seed-script draaien als er een nieuwe kantoormedewerker komt.                          | Een nieuwe backoffice-gebruiker blijft een taak voor Jurgen met `pnpm seed:backoffice`. Bij A12 (één kantoormedewerker plus zaakvoerder) gebeurt dat zelden.                                                     |
| P5  | **Statusgeschiedenis** (het deel van P5 naast het taaknummer).                                       | Bewaart ook een teruggezet oppikmoment en elke statuswijziging met wie en wanneer.                        | Weggelaten omdat het niet eenvoudig past (extra tabel en extra schrijfactie in elke statuswijziging). Bij Terugzetten gaat het vorige oppiktijdstip verloren; de tijdlijn in B3 toont enkel de huidige velden.   |
| P7  | De zaakvoerder ook als **technieker** laten werken (één account met beide rollen).                   | In kleine aircobedrijven rijdt de zaakvoerder vaak zelf uit. Vraagt een kleine uitbreiding van de rollen. | Rijdt de zaakvoerder zelf uit, dan heeft hij een tweede account met een ander e-mailadres nodig, of houdt hij zijn uren buiten de toepassing.                                                                    |
| P8  | **Klantgegevens anonimiseren** (GDPR-recht op vergetelheid) met behoud van uren voor de boekhouding. | De analyse noemt een bewaartermijn (V15); verwijderen zit nergens in de eerste versie.                    | Een vraag tot verwijdering van een klant moet buiten de toepassing opgevolgd worden (manueel door Jurgen, via een migratie of script na goedkeuring). Te herbekijken zodra de klant de bewaartermijn (V15) kent. |

---

## 11. Keuzes van Jurgen

| #   | Keuze                                                                                                                                                                                                                                                                                                                          | Status                           | Beslissing                                                                                                                                                                                                                                       | Nodig vóór                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| K1  | **Hosting** (Open in tech-stack): zie de impacttabel in hoofdstuk 6. Het ontwerp werkt op alle opties.                                                                                                                                                                                                                         | **Open**                         | Blijft open tot er een demo of echte klant is.                                                                                                                                                                                                   | Livegang; redirect-URL's in Supabase |
| K2  | **Goedkeuring dependencies** uit hoofdstuk 6 (allemaal binnen de beslist stack).                                                                                                                                                                                                                                               | Beslist (24/11/2026)             | Goedgekeurd.                                                                                                                                                                                                                                     | BT-01                                |
| K3  | **Exportformaat**: CSV dat in Excel opent of echt `.xlsx` (extra dependency).                                                                                                                                                                                                                                                  | Beslist (24/11/2026)             | **CSV** dat rechtstreeks in Excel opent; geen extra dependency.                                                                                                                                                                                  | BT-16                                |
| K4  | **Testdatabase voor end-to-end tests in CI**: lokale Supabase via de Supabase CLI, of een apart Supabase-testproject.                                                                                                                                                                                                          | Beslist (24/11/2026)             | **Lokale Supabase via de Supabase CLI in GitHub Actions**. De CI-aanpassing hoort bij BT-01 (zie hoofdstuk 6).                                                                                                                                   | BT-01                                |
| K5  | **Meerdere taken tegelijk opgepikt?**                                                                                                                                                                                                                                                                                          | Beslist (24/11/2026)             | **Ja**, een technieker mag meerdere taken tegelijk opgepikt hebben (zoals ontworpen). Geen melding of blokkering.                                                                                                                                | BT-12                                |
| K6  | **E-mail voor uitnodigingen en wachtwoord vergeten**: de ingebouwde mailserver van Supabase is enkel voor testen (beperkt aantal mails per uur). Voor gebruik bij de klant is een eigen SMTP-dienst nodig, liefst in de EU, met afzender op het domein van de klant of van Elmija. Dit is configuratie in Supabase, geen code. | **Open**                         | Blijft open tot er een demo of echte klant is. Raakt nu ook P1 (resetmails).                                                                                                                                                                     | Livegang                             |
| K7  | Voorstellen **P1 tot P8** goedkeuren of schrappen.                                                                                                                                                                                                                                                                             | Beslist (24/11/2026)             | **Goedgekeurd**: P1, P2, P3, P5 (taaknummer; statusgeschiedenis enkel als die eenvoudig past, en die is weggelaten), P6. **Niet in deze versie**: P4, P7, P8 (hoofdstuk 10).                                                                     | Voor de betrokken bouwtaak           |
| K8  | **Maxima voor uren en tekst**: geschatte duur (B2), nieuwe uren bij "Uren corrigeren" (B3) en lengte van de reden van een correctie.                                                                                                                                                                                           | **Beslist** (Jurgen, 25/11/2026) | Geschatte duur max. **8u00**; gecorrigeerde uren max. **16u00** (zoals bij afmelden); reden van een correctie max. **500 tekens** (zoals bij annuleren). Constanten in `src/lib/tasks/limits.ts`, enkel in de Zod-schema's (geen databaseregel). | BT-08, BT-15                         |

| K9 | **Kantoorcollega's deblokkeren**: blok **Kantoor** in B7 (backoffice-gebruikers enkel lezen, met als enige actie "Blokkering opheffen"), of een zoekveld op e-mailadres. Beperkte uitzondering op P4. | **Ter goedkeuring** | Voorstel: blok Kantoor (hoofdstuk 3, ADR-0005-sectie). | BT-22 |
| K10 | **Deblokkeren op profiel-id** in plaats van een ingetypt e-mailadres (strenger dan de ADR-tekst, zelfde werking). | **Ter goedkeuring** | Voorstel: profiel-id. | BT-22 |
| K11 | **Blokkeringen per IP zonder bekend account** niet tonen en niet laten opheffen in de applicatie. | **Ter goedkeuring** | Voorstel: niet tonen; vervallen na 15 minuten. | BT-22 |
| K12 | **Nieuw wachtwoord via "Wachtwoord vergeten" wist de mislukte aanmeldpogingen** van dat account (V-A1). | **Open** | Voorstel: ja, enkel soort `login`. Vraagt een kleine aanvulling op ADR-0005. | BT-21 |

### Te bevestigen bij de klant (uit de analyse en de goedgekeurde voorstellen, met impact op dit ontwerp)

- **V7** (techniekers zien elkaars taken?): nu nee. Ja → extra tab "Alle taken" in T1.
- **V10** (backoffice meldt af namens technieker?): nu nee. Ja → afmeldformulier ook in B3.
- **V17** (smartphone en bereik in kelders?): de toepassing werkt enkel met internet. Bij slecht bereik blijven ingevulde gegevens staan en kan opnieuw geprobeerd worden; offline werken zit niet in scope. _Achterhaald door de offline-epic (Gepland #250): de technieker kan offline raadplegen, oppikken en afmelden; zie [taakplanning-offline.md](taakplanning-offline.md)._
- **V20** (factureren per kwartier/half uur/uur): bepaalt enkel de stapgrootte van de urenstepper (nu 15 min).
- **Soort werk** (P6): zijn Nazicht, Onderhoud en Herstelling de juiste drie soorten, en is het goed dat het veld verplicht is? Een andere lijst is een kleine aanpassing vóór BT-05; daarna een kleine migratie.
- **Annuleren** (P2): volstaat een vrije reden die niet verplicht is, of wil de klant een vaste lijst redenen? Nu: vrije tekst, niet verplicht.
