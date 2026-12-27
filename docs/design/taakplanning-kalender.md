# Ontwerp: Taakplanning, epic kalenderplanning, slepen en automatische planning (wijziging 1)

|                    |                                                                                                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp**      | taakplanning, wijziging 1: kalenderplanning (epic)                                                                                                                                                                         |
| **Status**         | **Ter goedkeuring door Jurgen**, nadat de klant het prototype kon bekijken. De keuzes in ADR-0012 (dienst, kalendercomponent, optimalisatie, uitleg) zijn **niet** gemaakt: dit ontwerp beschrijft de geadviseerde opties. |
| **Analyse**        | [`docs/analysis/taakplanning-kalender.md`](../analysis/taakplanning-kalender.md) (kalender 3.5), en de gewijzigde criteria van US-01, US-04 en US-06 in [`docs/analysis/taakplanning.md`](../analysis/taakplanning.md)     |
| **Basisontwerp**   | [`taakplanning.md`](taakplanning.md): schermen B1 tot B7 en T1 tot T3, datamodel, statusregels. Wat daar verandert, staat in hoofdstuk 3.6 en is ook daar bijgewerkt.                                                      |
| **Issues**         | Bouwen: #249 (epic). Klantvragen: #235.                                                                                                                                                                                    |
| **Keuzes**         | [ADR-0012](../adr/0012-routeplanning-en-kalender.md) (Voorgesteld)                                                                                                                                                         |
| **Mockups**        | [`docs/design/screens/taakplanning-kalender/index.html`](screens/taakplanning-kalender/index.html)                                                                                                                         |
| **Klantprototype** | [Claude Design-canvas](https://claude.ai/artifact/KuUAegPBc3T5xYwkNKVati) (privé: enkel Jurgen ziet het; hij beslist of hij het met de klant deelt). De HTML-schetsen hierboven blijven de werkspecificatie.               |
| **Versie, datum**  | kalender 3.5 (zelfde versie als de analyse van 21/12/2026), ontwerp van 22/12/2026                                                                                                                                         |
| **Huisstijl**      | Nog geen goedgekeurde huisstijl (uitzondering tot #227): het standaard shadcn-thema en dezelfde opbouw als de bestaande mockups.                                                                                           |

## Leeswijzer

**Wat er komt, in gewone taal.** In het menu "Taken" kiest kantoor tussen **Lijst** (zoals nu) en **Kalender**. De
kalender toont per dag een kolom per technieker, of per technieker een week. Elke taak is een blok zo lang als de
geschatte duur (standaard 45 minuten), met vlak erboven een gestreept stuk voor de rit ernaartoe. Bovenaan elke kolom
staat wanneer de technieker op het depot vertrekt en wanneer hij terug is. Een blok verschuif je door het te slepen;
de toepassing past datum, uur en technieker aan en zegt het meteen als er te weinig tijd is voor de rit. Open taken
staan in een lijst naast de kalender en sleep je zo op een technieker. Met **Automatisch plannen** kiest kantoor een
periode, techniekers en het uur waarop iedereen terug moet zijn; de toepassing stelt een planning voor met minder
rijden en toont het meteen op de kalender (verplaatste taken met hun oude plaats erbij, of als lijst), en er
verandert niets tot kantoor op **Voorstel aanvaarden** klikt. De technieker merkt alleen dat de tijden in
"Mijn taken" kloppen; zijn gsm-scherm verandert niet.

**Vier nieuwe schermen**: B8 Kalender, B9 Depot en startuur, B10 Automatisch plannen, B11 Planningsvoorstel.
**Gewijzigde schermen**: B1 (knop Lijst/Kalender), B2 (duur standaard 0u45), B3 (melding bij een adres dat niet
gevonden wordt, en vastzetten).

**Gebouwd in drie stappen** (bouwvolgorde uit de analyse): stap 1 kalender en slepen zonder externe dienst (BT-K01 tot
BT-K07), stap 2 reistijd (BT-K08 tot BT-K10), stap 3 automatische planning (BT-K11 tot BT-K15 en BT-K18), en twee
Could-taken (BT-K16 vastzetten, BT-K17 uitleg). Stap 1 kan starten
zodra Jurgen D2 uit ADR-0012 kiest; stap 2 en 3 vragen D1 en D3, en de antwoorden van de klant op kalender V41 en
kalender V42.

**Nummers van aannames en vragen.** A- en V-nummers in dit document zijn die van de kalender-analyse. Omdat V40 tot V51
en A40 tot A43 ook in de offline-epic bestaan, staat bij die nummers "kalender" erbij (bv. "kalender V41").

**Wat Jurgen moet beslissen**: hoofdstuk 11 (keuzes K-K1 tot K-K7, open vragen OV-K1 tot OV-K8).

## Wijzigingslog

| Versie       | Datum      | Issue      | Samenvatting                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------ | ---------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| kalender 3.5 | 22/12/2026 | #249, #235 | Eerste ontwerp van de epic: schermen B8 tot B11, wijzigingen aan B1, B2 en B3, datamodel, technische aanpak, bouwtaken BT-K01 tot BT-K18, traceerbaarheid, ADR-0012 (voorstel), klikbaar prototype.                                                                                                                                                                                                                                                                                      |
| kalender 3.5 | 22/12/2026 | #259       | Review van PR #259: rekenregel 4 rechtgezet, Gepland-markering bij stories over meerdere bouwtaken, BT-K10 must, bewaking US-22 AC-1 over het hele voorstel (met tests), tijdslimiet en voorwaardelijk terugschrijven, sleutel niet in de URL, grens van 3 voorstellen per dag en keuze K-K7 (maandbudget), AO-K14, nummers met "kalender" erbij.                                                                                                                                        |
| kalender 3.5 | 23/12/2026 | #273       | BT-K03 gebouwd: versie van een startuur is de oude waarde (geen migratie, #300), melding "bv. 07:30 of 07:45", wat in B9 pas met BT-K04, BT-K07 en BT-K08 komt.                                                                                                                                                                                                                                                                                                                          |
| kalender 3.5 | 22/12/2026 | #259       | Herreview: grens van B11 gelijk aan §6.3 (`maxDuration` + 60 s), maandbudget als 2× het verwachte gebruik met de kost vooraf meegeteld, maximum zonder budget in OV-K1 en ADR-0012, randgeval van een dag die al te laat eindigt, OAuth met access key ID en secret, toestand "budget op" in B10.                                                                                                                                                                                        |
| kalender 3.5 | 22/12/2026 | #259       | Feedback Jurgen 22/12/2026: voorstel op de kalender. B11 opent in een kalenderweergave (zoals B8, enkel lezen) met de labels "verplaatst" en "nieuw ingepland" in tekst en een vaste balk met aanvaarden en verwerpen; de lijst blijft als tweede weergave. Geen voor/na-schakelaar (motivatie in 3.5). Nieuw veld `travel_minutes_before` per item; voorbeeldgegevens van B11 consistent gemaakt (#1078, #1077).                                                                        |
| kalender 3.5 | 22/12/2026 | #259       | Review van de kalender in B11: een dag met een onbekende plaats blijft zoals nu en onbekende ritten tellen aan geen kant mee (6.3, tests 5 en 6); afronding per rit; `estimated_minutes` per item en `travel_minutes_return` per dag bewaard; velden per uitkomst met check constraint; één set URL-parameters; "nieuw ingepland" overal; `scroll-padding-top` bij de vaste balk; kost P-K2 bijgesteld. Voorbeeld herrekend: 6u35 nu, 5u35 met voorstel (1u00 minder); #1077 duurt 8u00. |
| kalender 3.5 | 22/12/2026 | #259       | Herreview: reden `address_unchecked` (adres nog niet nagekeken) in datamodel, tabel per uitkomst, check constraint (ook de toegelaten redenen per uitkomst), B10 en B11, met test (7); vaste taken op een dag die blijft staan houden `fixed`; "(do: 2 ritten onbekend)" bij Jens in B11.                                                                                                                                                                                                |
| kalender 3.6 | 23/12/2026 | #274       | BT-K04 gebouwd: kalender lezen (B8), schakelaar Lijst/Kalender in B1, knop naar B9. Wat nog volgt, staat onderaan 3.2. Tijdelijk tot BT-K05, goedgekeurd door Jurgen 23/12/2026: de regel "Open taken (nog niet toegewezen) staan nog niet op de kalender." met "Bekijk de open taken", en "Er zijn geen toegewezen taken op …" als lege melding.                                                                                                                                        |
| kalender 3.6 | 25/12/2026 | #275       | BT-K05 gebouwd: Niet ingepland naast B8; de tijdelijke tekst van BT-K04 is weg. Zie 3.2.                                                                                                                                                                                                                                                                                                                                                                                                 |
| kalender 3.6 | 25/12/2026 | #277       | BT-K07 gebouwd: startuur voor één dag (B8) en de kolom Afwijkingen (B9), zie 3.2. US-27 AC-2 blijft Gepland tot BT-K10 (de nieuwe controle van de aankomsttijden vraagt reistijd).                                                                                                                                                                                                                                                                                                       |
| kalender 3.6 | 25/12/2026 | #331       | Beslissing Jurgen: een startuur voor één dag mag tot 18:00; het standaard startuur blijft 05:00 tot 12:00 (AO-K5).                                                                                                                                                                                                                                                                                                                                                                       |
| kalender 3.6 | 25/12/2026 | #276       | BT-K06 gebouwd: slepen met muis en toetsenbord, `moveTask`, `@dnd-kit/core` (ADR-0012 D2), zie 3.2.                                                                                                                                                                                                                                                                                                                                                                                      |
| kalender 3.6 | 25/12/2026 | #335       | De link onder Niet ingepland is "Nog n andere open taken" (was "… later"); de telling is ongewijzigd (beslist door Jurgen, #335).                                                                                                                                                                                                                                                                                                                                                        |

---

## 1. Schermoverzicht

Codes volgen het basisontwerp: **B** = backoffice en zaakvoerder (laptop eerst, bruikbaar op gsm), **T** = technieker.

### Nieuwe schermen

| Code | Scherm                 | Doel                                                                                                                                                                        | User stories                                                                                                | Mockup                                                                       |
| ---- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| B8   | Kalender (dag en week) | Taken als blokken met reistijd en duur; startuur en terugkeer op het depot; slepen; waarschuwingen; open taken ernaast; op gsm een daglijst                                 | US-15, US-16, US-17, US-18, US-19, US-20, US-21, US-26 (slotje), US-27 AC-2 en AC-3, US-06 AC-5, US-04 AC-4 | `b-kalender.html` (`?view=week` voor de week)                                |
| B9   | Depot en startuur      | Adres van het depot en het standaard startuur van elke technieker                                                                                                           | US-27 AC-1, US-16 AC-6 (doel van de link)                                                                   | `b-depot-startuur.html`                                                      |
| B10  | Automatisch plannen    | Periode, techniekers en einduur kiezen en een voorstel laten berekenen                                                                                                      | US-22, US-24 AC-3                                                                                           | `b-automatisch-plannen.html`                                                 |
| B11  | Planningsvoorstel      | Het voorstel op de kalender (standaard, opbouw van B8, enkel lezen) of als lijst (per taak nu en voorgesteld); reistijd voor en na, niet ingepland; aanvaarden of verwerpen | US-22 AC-2, AC-3, AC-7, AC-8, US-23, US-24 AC-2 en AC-3, US-25 (Could), US-21 AC-2                          | `b-voorstel.html` (`?display=list` voor de lijst, `?view=week` voor de week) |

Dialogen (geen apart scherm, wel in de mockups te openen): **Startuur voor één dag** (B8), **Vastgezette taak
verplaatsen** (B8), **Reistijd in detail** (B8, klein venster bij een reistijdstuk), **Voorstel aanvaarden** (B11).

### Gewijzigde bestaande schermen (details in hoofdstuk 3.6)

| Code   | Wat verandert                                                                                                                             | Criteria               | Mockup (bestaande map)                                                           |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------- |
| B1     | Schakelaar **Lijst / Kalender** naast de titel                                                                                            | US-06 AC-5             | `../taakplanning/b-taken.html`                                                   |
| B2     | Geschatte duur verplicht, start op **0u45**, per kwartier, geen "Niet ingevuld"; hulptekst bij Startuur ("uur van aankomst bij de klant") | US-01 AC-3, AC-6       | `../taakplanning/b-taak-nieuw.html`, `b-taak-bewerken.html`                      |
| B3     | Na bewaren: melding als het adres niet op de kaart gevonden wordt. Could: knop **Vastzetten / Losmaken** en het label "vast"              | US-01 AC-4, US-26      | `../taakplanning/b-taak-toegewezen.html` (`?state=bewaard+adres`, `?state=vast`) |
| T1, T2 | **Geen wijziging.** De technieker ziet de nieuwe datum en het nieuwe uur; geen melding (A36). De duur staat er altijd ("ca. 0u45").       | US-19 AC-7, US-20 AC-1 | (ongewijzigd)                                                                    |
| B7     | **Geen wijziging.** Het startuur staat in B9, niet in B7, zodat B7 over toegang gaat en B9 over planning.                                 | -                      | (ongewijzigd)                                                                    |

Vervallen schermen: geen.

---

## 2. Navigatie

```mermaid
flowchart TD
    B1[B1 Takenoverzicht: Lijst] <-->|Lijst / Kalender| B8[B8 Kalender: dag of week]
    B8 -->|klik op een blok| B3[B3 Taak backoffice]
    B3 -->|Bewerken| B2[B2 Taak bewerken]
    B8 -->|sleep een blok of een open taak| B8
    B8 -->|klik op startuur depot| DS[Dialoog Startuur voor één dag]
    DS --> B8
    B8 -->|Depot en startuur, of link bij 'adres van het depot ontbreekt'| B9[B9 Depot en startuur]
    B9 -->|Terug naar de kalender| B8
    B8 -->|Automatisch plannen| B10[B10 Automatisch plannen]
    B10 -->|Voorstel berekenen| B11[B11 Planningsvoorstel: kalender of lijst]
    B11 -->|Kalender / Lijst, Dag / Week, technieker| B11
    B11 -->|wordt berekend: Naar de kalender| B8
    B8 -->|melding 'voorstel klaar': Bekijken| B11
    B11 -->|Aanvaarden + bevestigen| B8
    B11 -->|Verwerpen| B8
    B11 -->|vervallen: Nieuw voorstel maken| B10
    B3 -.->|Could: Vastzetten / Losmaken| B3
```

- De menubalk blijft **Taken, Klanten, Techniekers**. De kalender is een weergave van "Taken", geen nieuw menu-item.
- Lijst en kalender onthouden elk hun eigen filters in de URL. Van Lijst naar Kalender opent de kalender op vandaag
  (dagweergave), met het techniekerfilter van de lijst als dat gezet was (aanname AO-K14: US-06 AC-5 zegt "dezelfde
  taken", maar de periode van de lijst wordt niet overgenomen).
- Een technieker die een adres van B8 tot B11 opent, krijgt "Deze pagina is niet voor jou bedoeld" met een knop naar
  Mijn taken (zoals elke backoffice-pagina).

---

## 3. Schermen in detail

### 3.1 Algemene regels voor de kalender

- **Eén model voor uur en reistijd** (A25): het uur van een taak is het **aankomstuur** bij de klant. Het blok begint op
  dat uur en is zo lang als de geschatte duur. De rit ernaartoe staat **vlak erboven**, als apart, gestreept stuk met
  de tekst "25 min rijden". Vertrek = aankomstuur min reistijd.
- **Startuur van de technieker** (US-27): een lijn in zijn kolom met de knop "startuur depot 07:30". Geldt er voor die
  dag een afwijkend startuur, dan "startuur depot 13:00 (enkel vandaag)".
- **Terug naar het depot**: na de laatste taak een gestreept stuk "terug naar depot, 20 min" en de tekst "aankomst depot
  ± 16:45". In de kop van de kolom: "vertrek 07:50 · terug ± 16:45 · 1u40 rijden".
- **Kleur is nooit de enige aanwijzing** (KB-12): status als tekstlabel (zelfde kleuren als het basisontwerp), reistijd
  gestreept én met tekst, waarschuwingen met een icoon én tekst, vast met een slotje én het woord "vast".
- **Tijden** in Belgische tijd (Europe/Brussels), ook rond zomer- en wintertijd (KB-14). Uren als `14:00`, duur als
  `0u45`, reistijd als `25 min` of `1u10`.
- **Raster**: van 07:00 tot 19:00. Staat er een taak, rit of startuur buiten dat venster, dan wordt het raster tot
  dat uur verlengd (aanname AO-K2).
- **Voorbije dagen** tonen de blokken, maar geen reistijd meer ("Voor voorbije dagen toont de kalender geen reistijd.")
  (aanname AO-K8, KB-04).
- **Meldingen** na een actie staan onderaan rechts (op gsm onderaan over de volle breedte), als statusmelding
  (`role="status"`); fouten als `role="alert"`. Ze blijven staan tot ze gesloten worden of de volgende actie gebeurt.

### 3.2 B8 Kalender (dag en week)

**Adres**: `/tasks/calendar?view=day&date=2026-11-23` en `/tasks/calendar?view=week&date=2026-11-23&technician=<id>`
(datum en technieker-id in de URL, geen persoonsgegevens). Ongeldige parameters worden genegeerd (vandaag, dagweergave),
zoals in B1.

**Kop**

- Titel "Taken" met de schakelaar **Lijst | Kalender** (Kalender actief).
- Knoppen rechts: **Automatisch plannen** (hoofdactie), **+ Nieuwe taak** en **Depot en startuur** (beide outline).
- Werkbalk: **Vandaag**, **Vorige**, **Volgende**, de datum of de week ("ma 23/11/2026", "week 23/11 tot 27/11"),
  de keuze **Dag | Week**, en het filter **Technieker**:
  - Dag: "Alle techniekers" (standaard) of één technieker.
  - Week: één technieker (verplicht; standaard de eerste actieve, of die uit het filter).

**Dagweergave**: een kolom per technieker (actieve techniekers alfabetisch). Een uitgeschakelde technieker krijgt
enkel een kolom als hij die dag taken heeft, met "(uitgeschakeld)" in de kop en een grijze achtergrond (US-15 AC-5).

**Weekweergave**: één technieker, een kolom per dag van maandag tot vrijdag; zaterdag en zondag enkel als er die dag
een taak staat (aanname AO-K1). Slepen naar een andere dag kan hier; naar een andere technieker in de dagweergave.

**Een blok** (US-15 AC-1, AC-4):

- Regel 1: `#1043 · 13:30` en het statuslabel (Toegewezen, Opgepikt, Afgewerkt, Gefactureerd).
- Regel 2: klantnaam (vet). Regel 3: gemeente · soort werk.
- Bij een kort blok (0u15, 0u30) worden regel 2 en 3 ingekort tot één regel; de volledige tekst staat in de
  toegankelijke naam van de link ("Taak #1043, Fam. Van Dyck, Herentals, Nazicht, 13:30 tot 14:30, Toegewezen").
- Geannuleerde taken staan er niet op. Open taken staan niet in het raster maar in de lijst "Niet ingepland" (zie
  verder), want ze hebben nog geen technieker.
- Opgepikt, Afgewerkt en Gefactureerd: "ligt vast" onder het label (A29).
- Vastgezet (US-26, Could): slotje met het woord "vast" (US-26 AC-1).
- **Klik of Enter** op een blok opent B3 (US-15 AC-6). Het blok is een gewone link: met het toetsenbord bereikbaar.

**Reistijdstuk** (US-15 AC-2, US-16): gestreept vak boven het blok, met "25 min rijden". Klik of Enter opent het
venster **Reistijd in detail** (US-16 AC-4):

> **Geschatte rijtijd: 25 min**
> Van: depot, Industriepark 7, 2300 Turnhout
> Naar: Lierseweg 87, 2200 Herentals
> Vertrek: 13:05, om 13:30 aan te komen
> Dit is een verwachting voor dat vertrekuur, met de gewone drukte op dat moment. Het is niet de file van nu.

- Zonder file-verwachting (US-24 AC-3, de dienst gaf geen verwachting): de laatste zin wordt "Voor dit uur is er geen
  verwachting van de drukte; dit is de gewone rijtijd."
- **Reistijd onbekend** (US-16 AC-3): het stuk wordt een smal grijs vak met "reistijd onbekend". In het venster: "We
  vinden het adres Kanaalweg zn, 2400 Mol niet op de kaart. Kijk het adres na in de taak." of, bij een storing, "De
  reistijd kan nu niet berekend worden. De kalender werkt verder; probeer later opnieuw." Ook de rit na zo'n taak is
  dan onbekend (er is geen vertrekpunt).
- **Depot ontbreekt** (US-16 AC-6): eerste en laatste rit "reistijd onbekend: adres van het depot ontbreekt" met de
  link **Depot instellen** naar B9. Bovenaan de kalender één keer de melding: "Het adres van het depot is nog niet
  ingesteld. Zonder dat adres kunnen we de rit van en naar het depot niet berekenen. [Depot instellen]".
- **Storing van de dienst** (KB-10): bovenaan één keer "De reistijden kunnen nu niet berekend worden. Je kan gewoon
  verder plannen; de reistijden verschijnen zodra de dienst weer antwoordt." Slepen en bewaren werken.
- Tijdens het laden: de blokken staan er meteen; de reistijdstukken tonen eerst "reistijd wordt berekend…"
  (performantie, hoofdstuk 14 van de analyse).

**Waarschuwingen** (US-18): een waarschuwing blokkeert niets (US-18 AC-2).

- **Overlap** (US-18 AC-1): beide blokken krijgen een rode rand, een waarschuwingsicoon en "overlapt: 13 minuten te
  weinig tijd". Het reistijdstuk dat in het vorige blok loopt, is rood gestreept.
- **Niet haalbaar** (US-18 AC-3, US-27 AC-3): de eerste rit zou vóór het startuur vertrekken. Het blok krijgt "niet
  haalbaar: vroegste aankomst 13:46" (startuur plus reistijd).
- In de kolomkop telt een teller de waarschuwingen: "2 waarschuwingen". Op gsm staat de waarschuwing in de daglijst.
- **"Te volle dag"**: in deze versie zijn dat precies deze twee waarschuwingen. Een maximum aantal uren per dag komt pas
  als de werkuren gekend zijn (V27, aanname AO-K7). De kop toont wel het uur van terugkeer op het depot.

**Startuur voor één dag** (US-27 AC-2, aanname kalender A42): klik op "startuur depot 07:30" opent de dialoog:

> **Startuur van Dries Vermeulen op ma 23/11**
> Standaard vertrekt Dries om 07:30 op het depot.
> Startuur voor deze dag: [13:00] (per kwartier)
> [Annuleren] [Terug naar standaard] [Bewaren]

- Na bewaren: "Startuur van Dries Vermeulen op ma 23/11 is 13:00." De geplande uren van de taken blijven staan; de
  waarschuwingen worden opnieuw berekend (US-27 AC-3).
- "Terug naar standaard" staat er enkel als er een afwijking is.
- Fout: "Kies een startuur, bv. 07:30." / "Kies een uur per kwartier, bv. 07:30 of 07:45."
- Zonder standaard startuur (nog niet ingesteld): de lijn toont "startuur niet ingesteld" met een link naar B9; er is
  dan geen controle "niet haalbaar" (aanname AO-K3).

**Niet ingepland** (US-17): een kolom rechts naast de kalender (op gsm onder de daglijst).

- Kop: "Niet ingepland" met het aantal. Uitleg: "Taken zonder technieker. Sleep een taak op een technieker en een uur."
- Groepen: **Te laat** (geplande datum vóór vandaag), daarna de dag of dagen van de getoonde periode. Andere open
  taken vanaf vandaag staan er niet; onderaan "Nog 3 andere open taken" met een link naar B1 (tab Open) (aanname AO-K4).
- Per taak (US-17 AC-1): `#1064`, klant, gemeente, soort werk, geschatte duur, geplande datum en uur
  ("ma 23/11 · 13:00 · 0u45").
- Klik opent B3. Slepen op een kolom: zie hieronder.
- Leeg: "Alle taken hebben een technieker."

**Slepen** (US-19, US-20, US-17 AC-2). De uitwerking hangt af van keuze D2 in ADR-0012; het gedrag is in elke optie
hetzelfde:

1. De gebruiker neemt een blok (of een open taak) en sleept. Een lijn met het uur volgt de muis, per kwartier
   ("14:15"), in de kolom waar hij boven hangt (US-19 AC-2). Er gaat in die tijd **geen** vraag naar de routedienst
   (KB-11).
2. Bij loslaten: de taak krijgt dat uur als aankomstuur, de dag van de kolom (week) en de technieker van de kolom (dag).
   Het blok staat meteen op de nieuwe plaats; de reistijden van de betrokken dag(en) worden opnieuw berekend, voor
   beide techniekers als de technieker veranderde (US-19 AC-1, US-20 AC-3).
3. Melding: "Taak #1043 verplaatst naar ma 23/11 om 15:00 bij Kevin Wouters. [Ongedaan maken]" (US-19 AC-5). Een open
   taak: "Taak #1064 toegewezen aan Sarah Aerts, ma 23/11 om 13:00." (US-17 AC-2, status Toegewezen).
4. Is de dag vandaag, dan komt erbij: "Deze taak is voor vandaag. Laat Kevin Wouters het weten: er komt geen
   melding." (A36; enkel tekst, geen nieuwe functie.)
5. **Ongedaan maken** zet de taak terug op technieker, dag en uur van vóór de verplaatsing (US-19 AC-5). Het is een
   nieuwe verplaatsing met dezelfde regels; is de taak intussen opnieuw gewijzigd, dan volgt "intussen gewijzigd".

Weigeringen (het blok springt terug naar zijn plaats, er wordt niets bewaard, US-21 AC-3):

| Situatie                                                       | Melding                                                                                                                                       | Criterium                |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Opgepikt                                                       | "Taak #1042 is opgepikt door Kevin Wouters en ligt vast. Zet de taak eerst terug op de taakpagina als je ze wilt verplaatsen. [Naar de taak]" | US-19 AC-3, US-04 AC-4   |
| Afgewerkt of Gefactureerd                                      | "Taak #1036 is afgewerkt en ligt vast."                                                                                                       | US-19 AC-3               |
| Naar een uitgeschakelde technieker                             | "Tom Hendrickx is niet meer actief. Kies een andere technieker."                                                                              | US-20 AC-2               |
| Een collega wijzigde de taak intussen (ook: intussen opgepikt) | "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw. [Kalender herladen]"                                                                | US-19 AC-4               |
| Geen internet of technisch probleem                            | "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw."                                                                    | hoofdstuk 3 basisontwerp |

- Bij het vastnemen van een opgepikte, afgewerkte of gefactureerde taak begint het slepen niet; de melding komt
  meteen (een geannuleerde taak staat niet op de kalender).
- **Vastgezette taak** (US-26 AC-3, Could): bij loslaten eerst de dialoog **"Deze taak staat vast. Toch
  verplaatsen?"** met de knoppen **Niet verplaatsen** en **Toch verplaatsen**. De taak blijft vastgezet op de nieuwe
  plaats.
- **Zonder slepen** (US-19 AC-6, KB-12): elk blok is een link naar B3, waar **Bewerken** datum, uur en technieker
  wijzigt, met hetzelfde resultaat. Met D2 optie B (dnd-kit) kan ook met het toetsenbord gesleept worden: Spatie neemt
  het blok, pijl omhoog en omlaag verschuift per kwartier, pijl links en rechts naar een andere kolom, Spatie zet neer,
  Escape breekt af; een schermlezer hoort "Taak #1043 opgenomen. 13:30, Kevin Wouters." en "Taak #1043 neergezet om
  14:00." De mockup toont het slepen enkel met de muis.

**Gsm** (KB-13): onder `md` breedte verdwijnt het raster. Er komt een **daglijst** voor één technieker (keuzelijst
bovenaan, standaard de eerste):

- "07:30 vertrek depot (startuur)", dan per taak "08:00 tot 09:30 · #1042 Bakkerij De Gouden Korst, Turnhout ·
  Onderhoud · Opgepikt", met de rit ervoor als regel "07:50 vertrek, 10 min rijden", waarschuwingen in tekst, en tot
  slot "± 16:45 terug op het depot".
- Geen slepen op gsm. Onderaan: "Iets verplaatsen? Tik op de taak en kies Bewerken."
- De lijst "Niet ingepland" staat eronder, zonder slepen.

**Melding over een voorstel** (stap 3): wordt er een voorstel berekend, dan staat bovenaan "Er wordt een voorstel
berekend voor wo 25/11 tot do 26/11. Je kan intussen gewoon verder werken. [Bekijken]" (US-22 AC-5). Is het klaar:
"Het voorstel voor wo 25/11 tot do 26/11 is klaar. [Bekijken]". Na aanvaarden: "Voorstel aanvaard: 6 taken
verplaatst en 1 open taak nieuw ingepland." Na verwerpen: "Voorstel verworpen. Er is niets veranderd."

**Lege toestand**

- Geen techniekers: "Er zijn nog geen techniekers. Voeg eerst een technieker toe. [Naar Techniekers]".
- Geen taken op die dag of in die week: in elke kolom "Geen taken", en bovenaan "Er zijn geen taken op ma 23/11/2026.
  Sleep een taak uit 'Niet ingepland' of maak een nieuwe taak aan."

**Rechten**: enkel backoffice en zaakvoerder (rol `backoffice`, A15). Technieker: "Deze pagina is niet voor jou
bedoeld." Elke actie (verplaatsen, startuur voor één dag) controleert de rol op de server (KB-06).

**Gebouwd in BT-K04** (kalender lezen, zonder reistijd, zoals de variant `?state=stap1` van de mockup):

- De kolomkop toont "eerste taak 08:00 · einde 16:30"; vertrek en terugkeer op het depot komen met de reistijd (BT-K09).
  Er is nog geen controle "niet haalbaar" (BT-K10).
- Nog niet op het scherm: **Automatisch plannen** en de meldingen over een voorstel (BT-K13). Slepen is er sinds
  BT-K06.
- Het filter Technieker werkt zoals in B1, met de knop **Filteren**. Op gsm kiest een eigen keuzelijst zonder "Alle
  techniekers" de technieker van de daglijst; in de weekweergave toont de daglijst elke dag van de week.
- Blokken die elkaar overlappen, staan naast elkaar. Bij 0u15 toont het blok enkel nummer, uur en status (met een
  waarschuwingsicoon); de volledige tekst staat in de naam van de link.
- De naam van de link is haar tekst, in de volgorde van het scherm ("Taak #1043 · 13:30, Toegewezen, klant, gemeente ·
  soort, tot 14:30"), niet de zin uit 3.2. Een eigen naam in een andere volgorde voldoet niet aan WCAG 2.5.3
  (zichtbare tekst maakt deel uit van de naam); de axe-controle keurde ze af.

**Gebouwd in BT-K05** (US-17 AC-1):

- De tijdelijke regel over open taken is weg. De lege melding is "Er zijn geen taken op ma 23/11/2026." (week: "… in
  week 23/11 tot 27/11."), met de link **Maak een nieuwe taak aan**; het deel over slepen komt met BT-K06, net als
  "Sleep een taak op een technieker en een uur."
- De kolom staat rechts vanaf 1024 px breed; daaronder onder de kalender. Het filter Technieker geldt niet voor de lijst
  (open taken hebben geen technieker).
- "Nog n andere open taken" telt alle open taken vanaf vandaag die buiten de getoonde periode vallen, ook die vóór een
  periode in de toekomst, zodat geen open taak stil wegvalt.
- "Alle taken hebben een technieker." staat er enkel als er helemaal geen open taak is. De lijst staat er ook als er
  nog geen techniekers zijn.

**Gebouwd in BT-K07** (startuur voor één dag):

- De dialoog opent op het brede scherm; de daglijst op gsm toont het afwijkende uur, maar past het niet aan (zoals de
  mockup). Op een andere dag dan vandaag staat er "(enkel deze dag)" (zoals de mockup).
- Een startuur voor één dag ligt tussen **05:00 en 18:00** (beslist door Jurgen, 25/12/2026, #331); het standaard
  startuur in B9 blijft tussen 05:00 en 12:00. Buiten de grens: "Dit uur kan niet: kies een uur tussen 05:00 en 18:00."
- De hulptekst is "Per kwartier. De geplande uren van de taken blijven staan." De controle "niet haalbaar" en de zin
  over de waarschuwingen komen met BT-K10.
- Het standaard startuur als waarde bewaren verwijdert de afwijking. Een uitgeschakelde technieker krijgt geen knop.

**Gebouwd in BT-K06** (slepen):

- Na loslaten staat op de nieuwe plaats een gestreept blok met "Bezig met bewaren…" tot de server antwoordt; het oude
  blok is dan vaag. Bij een weigering verdwijnt het gestreepte blok en staat alles zoals voorheen.
- **Ongedaan maken** van een toegewezen open taak zet ze terug bij "Niet ingepland" (status Open), met de melding "Taak
  #1064 staat weer bij 'Niet ingepland'.". Daarvoor kent `moveTask` ook Toegewezen naar Open, enkel met
  `source = undo`. Na "Ongedaan maken" is er geen tweede knop "Ongedaan maken".
- Met de muis begint het slepen na 5 pixels, zodat een klik de taak opent. Er is geen slepen met de vinger, ook niet op
  een tablet: tikken opent de taak.
- Met het toetsenbord: Spatie neemt op en zet neer (ook Enter zet neer), de pijlen verschuiven, Escape breekt af. Enter
  op een blok opent de taak. Een taak uit "Niet ingepland" komt bij de eerste pijl in de eerste kolom op haar geplande
  uur. Na het neerzetten krijgt het verplaatste blok de focus.
- Een blok neerzetten waar het al stond, bewaart en logt niets.
- De knop **Kalender herladen** verdwijnt samen met de melding pas als de nieuwe kalender er staat.
- De melding van een weigering heeft gewone tekst met een rode rand (rode tekst haalt het contrast niet).
- De tip "Sleep een taak op een technieker en een uur." staat enkel op een breed scherm (zoals de mockup).

### 3.3 B9 Depot en startuur

**Adres**: `/tasks/calendar/settings`. Bereikbaar via de knop in B8, de link bij "adres van het depot ontbreekt" en
"startuur niet ingesteld".

- **Blok Depot**: "Hier vertrekken de techniekers 's morgens en komen ze 's avonds terug." Velden **Straat en
  nummer** \*, **Postcode** \*, **Gemeente** \* en knop **Depot bewaren**. Hulptekst: "Is dit ook een thuisadres? Dan
  geldt het als persoonsgegeven; het wordt enkel gebruikt om rijtijden te berekenen." (KB-03 van de analyse.)
- **Blok Startuur per technieker** (US-27 AC-1): tabel met **Technieker**, **Standaard startuur** (tijdveld per
  kwartier) en **Afwijkingen** ("do 26/11: 09:00", met link naar die dag in B8). Enkel actieve techniekers; een
  uitgenodigde technieker staat er ook (hij kan al gepland worden zodra hij actief is). Knop **Startuur bewaren**
  (één knop voor de hele tabel).
- Uitleg onder de tabel: "Het startuur is het vroegste moment waarop de technieker op het depot vertrekt. De kalender
  waarschuwt als een rit vroeger zou moeten vertrekken. Een afwijking voor één dag stel je in op de kalender."
- **Na bewaren**: "Depot bewaard." / "Startuur bewaard voor 2 techniekers."
- **Adres niet gevonden** (zelfde regel als A35: bewaren blokkeert nooit): "Depot bewaard, maar we vinden dit adres
  niet op de kaart. Kijk het na: zonder gevonden adres kunnen we de rit van en naar het depot niet berekenen."
- **Foutmeldingen**: "Vul de straat en het huisnummer in." / "Vul een geldige postcode in (4 cijfers)." / "Vul de
  gemeente in." / "Kies een uur per kwartier, bv. 07:30 of 07:45." / "Dit uur kan niet: kies een uur tussen 05:00 en 12:00."
  (grenzen in `src/lib/tasks/limits.ts`, aanname AO-K5) / "Deze instellingen zijn intussen gewijzigd. Bekijk ze
  opnieuw. [Pagina herladen]" (versiecontrole zoals bij klanten).
- **Lege toestand**: zonder depot staan de velden leeg met bovenaan "Stel het adres van het depot in. Zonder dat adres
  kan de kalender de rit van en naar het depot niet berekenen." Zonder techniekers: "Er zijn nog geen techniekers.
  [Naar Techniekers]".
- **Rechten**: backoffice en zaakvoerder.
- **Versie bij het bewaren** (BT-K03, #273): het depot gebruikt `depot.updated_at`. `profiles` heeft geen
  versiekolom: de versie van een startuur is de **oude waarde** van `default_start_time`. Alleen rijen die de
  gebruiker wijzigde, worden bewaard: de rijen worden vergrendeld (`FOR UPDATE`), de oude waarde wordt
  vergeleken en dan pas wordt geschreven; is er één intussen
  anders (of de technieker niet meer actief), dan wordt niets bewaard. Zo is geen migratie nodig.
- **Sinds de kalender er is** (BT-K04): de terugknop is "← Kalender" en B8 heeft de knop **Depot en startuur**. De
  kolom **Afwijkingen** is er sinds BT-K07 (dagen vanaf vandaag). Het adres wordt nog niet op de kaart gezocht (BT-K08).

### 3.4 B10 Automatisch plannen

**Adres**: `/tasks/calendar/proposals/new`. Een gewone pagina (geen dialoog), zodat ze ook op gsm goed werkt.

- Titel "Automatisch plannen". Uitleg: "De toepassing stelt een planning voor met zo weinig mogelijk rijden, vanaf
  het depot en terug, met de verwachte drukte op de weg. **Er verandert niets tot je het voorstel aanvaardt.**"
- **Periode**: **Van** \* en **Tot en met** \* (standaard: de volgende werkdag). Hulptekst: "Hoogstens 7 dagen,
  vandaag of later." (AO-K6)
- **Techniekers** \*: selectievakjes met de actieve techniekers (standaard allemaal aangevinkt), en "Alles
  selecteren". Een technieker zonder startuur staat er met "(startuur niet ingesteld)" en is niet aan te vinken, met de
  link **Startuur instellen** (AO-K3).
- **Uiterlijk terug op het depot om** \* (per kwartier, standaard 17:00, aanname AO-K9) (US-22 AC-7, A37).
- **Wat telt mee** (vaste tekst): "Taken met status Toegewezen bij de gekozen techniekers in deze periode, en open taken
  met een datum in deze periode. Die mogen naar een andere technieker of dag verschuiven. Opgepikte, afgewerkte en
  vastgezette taken blijven op hun plaats; het voorstel houdt er wel rekening mee. Taken met een adres dat niet op de
  kaart gevonden wordt of nog niet nagekeken is, blijven staan. De hele dag van die technieker blijft dan zoals hij is: kijk eerst het adres na
  als je die dag wilt laten herplannen." (US-22 AC-2, AC-3, AC-6, AC-8; regel in hoofdstuk 6.3)
- Knoppen: **Voorstel berekenen** (hoofdactie) en **Annuleren** (terug naar B8).
- **Foutmeldingen** (onder het veld; samenvatting bovenaan zoals in B2):
  - "Kies een begin- en einddatum." / "De einddatum ligt vóór de begindatum." / "Kies een periode van hoogstens 7
    dagen." / "De periode begint in het verleden. Kies vandaag of later."
  - "Kies minstens één technieker." / "Vul het uur in waarop de techniekers uiterlijk terug moeten zijn."
  - "Het adres van het depot ontbreekt. [Depot instellen]"
  - "Er wordt al een voorstel berekend. Wacht tot het klaar is. [Bekijken]" (één tegelijk, KB-11)
  - "Je vroeg vandaag al 3 voorstellen. Morgen kan het weer." (grens per dag, KB-11, AO-K6); als Jurgen ook een
    maandbudget kiest (K-K7): "Het budget voor automatisch plannen is deze maand op. Neem contact op met Jurgen."
  - "Er zijn geen taken om te plannen in deze periode bij deze techniekers." (niets in te plannen)
- **Na versturen**: naar B11 in de toestand "wordt berekend".
- **Rechten**: backoffice en zaakvoerder (antwoord op V33, A15).

### 3.5 B11 Planningsvoorstel

**Adres**: `/tasks/calendar/proposals/<id>` (uuid; geen persoonsgegevens). Een onbekend id, een ongeldig id en een id
van een gewist voorstel geven dezelfde pagina "Dit voorstel bestaat niet (meer). [Naar de kalender]" (status 200,
ADR-0010).

**Toestand "wordt berekend"** (US-22 AC-5): "Het voorstel wordt berekend… Dat duurt meestal minder dan een minuut. Je
kan intussen de kalender bekijken: de melding bovenaan de kalender brengt je terug." Knop **Naar de kalender**. De
pagina ververst zichzelf elke 3 seconden, tot de grens van "mislukt": `maxDuration` plus 60 seconden (bij 300 seconden
dus 360 seconden, zie hoofdstuk 6.3); daarna "Het berekenen duurt langer dan verwacht. Probeer het opnieuw." (status
mislukt). Zo kan er geen tweede berekening starten terwijl de eerste nog loopt.

**Toestand "klaar"** (US-23 AC-1). Gewijzigd na feedback van Jurgen (22/12/2026): het voorstel staat meteen op de
kalender, omdat dat visueel veel duidelijker is dan een lijst. De lijst blijft als tweede weergave.

**Vaste balk bovenaan** (blijft staan bij scrollen, in beide weergaven, ook op gsm):

- "**Voorstel: er is nog niets veranderd.**" Daaronder de samenvatting: "Reistijd **6u35 nu** → **5u35 met dit
  voorstel** (1u00 minder). Daarnaast 1 open taak nieuw ingepland (0u35 rijden)." (open taken hebben nu geen reistijd
  en tellen apart). De totalen zijn de som van dezelfde afgeronde minuten per rit die de kalender toont (hoofdstuk
  6.3), zodat wie de ritten optelt, hetzelfde uitkomt.
- **Op gsm en bij inzoomen** blijft de balk staan; `scroll-padding-top` is gelijk aan de hoogte van de balk, zodat een
  element met focus nooit achter de balk verdwijnt (WCAG 2.4.11).
- Knoppen **Verwerpen** en **Voorstel aanvaarden** (hoofdactie). Ze staan enkel in de balk, niet ook onderaan.
- Vervallen of ouder dan een dag: **Voorstel aanvaarden** is uitgeschakeld; de melding staat onder de titel (zie
  verder). Aanvaard of verworpen voorstel opnieuw geopend: de balk toont "Aanvaard door … op … om …. Dit voorstel kan
  je enkel nog lezen." zonder knoppen.

**Kop**: "Voorstel voor wo 25/11 tot do 26/11", daaronder "Kevin Wouters, Sarah Aerts, Jens Maes · terug op het depot
vóór 17:00" en "Gevraagd door Sofie Peeters op ma 23/11 om 10:42." Dan de keuze **Kalender | Lijst** (Kalender
standaard; `aria-current` op de actieve). Onder de keuze, in beide weergaven:

- **File** (US-24 AC-2, AC-3): "Reistijden zijn verwachtingen voor het uur van elke rit, met de gewone drukte op dat
  moment, niet de file van nu." Kon de dienst voor een dag geen verwachting geven: "Voor do 26/11 is er nog geen
  verwachting van de drukte. Die dag is gerekend met de gewone rijtijd."
- **Waarom deze volgorde?** (US-25, Could, enkel als gebouwd): uitklapbaar, een paar zinnen met enkel taaknummers,
  gemeenten, uren en reistijden (US-25 AC-2), bv. "Taak #1071 in Geel gaat naar Kevin op do 26/11: hij is die
  voormiddag al in Mol, 15 minuten verder." (D4 in ADR-0012).

**Kalenderweergave** (standaard). Dezelfde opbouw en rekenregels als B8 (hoofdstuk 3.1 en 3.2), maar met de plaatsen
uit het voorstel:

- **Werkbalk**: **Dag | Week**, bij Dag de knoppen vorige en volgende dag (enkel binnen de periode van het voorstel),
  en het filter **Technieker** zoals in B8: bij Dag "Alle techniekers van het voorstel" of één technieker, bij Week één
  technieker (standaard de eerste). Enkel de techniekers en dagen van het voorstel.
- **Dag**: een kolom per technieker van het voorstel. **Week**: één technieker, een kolom per dag van de periode.
- In elke kolom: de lijn "startuur depot 07:30", de reistijdstukken (gestreept, "25 min rijden", of "reistijd
  onbekend"), de blokken op het voorgestelde aankomstuur, de rit terug en "aankomst depot ± 15:15". In de kolomkop:
  "vertrek 09:20 · terug ± 15:15 · 1u20 rijden". Een dag met enkel een nieuw ingeplande open taak: "open taak: reistijd
  apart geteld". Een dag met een taak waarvan het adres niet gevonden is, blijft zoals nu (hoofdstuk 6.3): "vertrek
  onbekend · terug onbekend · 2 ritten onbekend" en "deze dag blijft zoals nu: adres van #1089 niet gevonden" (of "…
  adres van #… nog niet nagekeken"). In de lijst per technieker staat bij de reistijd "(do: 2 ritten onbekend)".
- **Ritten en duur komen uit het bewaarde voorstel** (`travel_minutes_before` en `estimated_minutes` per item,
  `travel_minutes_return` per dag), niet uit de taak van nu: een aanvaard of verworpen voorstel blijft er later uitzien
  zoals het was.
- **Een blok** toont zoals in B8 nummer, uur, klant, gemeente en soort werk, plus één label in tekst en, waar nodig, een
  regel met het verschil met nu:

  | Taak in het voorstel                  | Label (tekst)           | Extra regel                                                                                                                                       | Kader            |
  | ------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
  | Verschuift (uur, dag of technieker)   | "verplaatst"            | "was wo 25/11 13:00, Kevin W." (oude dag, uur en technieker)                                                                                      | teal, doorlopend |
  | Open taak die het voorstel toewijst   | "nieuw ingepland"       | "nu: niet toegewezen" (US-22 AC-8)                                                                                                                | teal, gestreept  |
  | Niet ingepland, blijft op haar plaats | "niet ingepland"        | "⚠ adres niet gevonden · blijft staan", "⚠ adres nog niet nagekeken · blijft staan" of "⚠ past niet vóór 17:00 terug op het depot · blijft staan" | amber            |
  | Vastgezet, opgepikt, afgewerkt        | statuslabel zoals in B8 | slotje "vast", of "ligt vast" zoals in B8                                                                                                         | zoals in B8      |
  | Ongewijzigd                           | statuslabel zoals in B8 | geen                                                                                                                                              | zoals in B8      |

  De technieker in "was …" is ingekort tot voornaam en initiaal; de toegankelijke naam van het blok bevat de volledige
  tekst: "Taak 1066, Fam. Michiels, Retie, Nazicht, 09:45 tot 10:30, verplaatst, was wo 25/11 13:00 bij Kevin Wouters,
  25 min rijden ervoor."

- **Enkel lezen**: niets is versleepbaar, er is geen startuurdialoog en geen venster Reistijd in detail, en een blok is
  geen link (zo verlaat niemand per ongeluk het voorstel). Onder het raster: "Dit is het voorstel, enkel om te lezen:
  je kan hier niets verslepen. Wil je alles per taak als tekst, kies dan Lijst." Na aanvaarden kan alles op B8 verder
  verschoven worden.
- **Een dag die na het einduur eindigt** (enkel door een taak die blijft staan, zie hoofdstuk 6.3, randgeval): de
  kolomkop zegt "⚠ terug na 17:00 door #1078 (niet ingepland): deze dag blijft zoals nu" en de aankomst "aankomst depot
  ± 17:25 (na 17:00)".
- **Legende** onder het raster: rit, verplaatst, nieuw ingepland, niet ingepland, "zonder label: blijft zoals nu".
- **Niet ingepland** (US-22 AC-2, AC-7, kalender A43): een kolom rechts naast het raster (op gsm eronder), zoals in B8,
  met per taak nummer, klant, gemeente, dag, uur, duur, de reden en wat er gebeurt:
  - "Adres niet gevonden. Blijft bij Jens Maes op do 26/11 om 10:00; die dag blijft zoals nu." / bij een open taak
    "Blijft Open." (met de link **Adres nakijken** naar B3) (`address_not_found`)
  - "Adres nog niet nagekeken. Blijft bij … op … om …; deze dag blijft zoals hij is." / bij een open taak "Blijft
    Open." (`address_unchecked`: het adres kon bij het berekenen niet nagekeken worden; een nieuw voorstel probeert het
    opnieuw)
  - "Past niet vóór 17:00 terug op het depot. Blijft bij Sarah Aerts op wo 25/11 om 15:30."
  - "Past niet vóór 17:00 terug op het depot. Blijft Open (nu: niet toegewezen)."
    Toegewezen taken uit deze lijst staan ook in het raster, op hun huidige plaats; open taken enkel hier.
- **Gsm** (KB-13): zoals in B8 de **daglijst** voor één technieker (filter bovenaan, standaard de eerste): "07:30
  startuur depot", per rit "09:20 vertrek, 25 min rijden", per taak "09:45 tot 10:30 · #1066 Fam. Michiels, Retie ·
  Nazicht" met het label en de extra regel in tekst, en "± 15:15 terug op het depot". Bij Week staan de dagen onder
  elkaar.

**Geen voor/na-schakelaar** (keuze van het ontwerp): de kalender toont enkel het voorstel, geen knop om de huidige
planning in hetzelfde raster te tonen. Waarom: (1) bij elke verplaatste taak staat de oude plaats al in tekst, en de
lijst toont per taak nu en voorstel naast elkaar; samen voldoet dat aan US-23 AC-1; (2) twee toestanden van hetzelfde
raster maken het makkelijk te vergeten welke je bekijkt, en dus om te aanvaarden terwijl je naar "nu" kijkt; (3) de
huidige planning staat ongewijzigd in B8, tot er aanvaard wordt; (4) eenvoud: één scherm minder om te bouwen en te
testen. Vraagt de klant het toch, dan is het een uitbreiding van middelgrote omvang (zie P-K2).

**Lijstweergave** (tweede weergave, en het tekstalternatief van de kalender, KB-12):

- **Samenvatting**: "Reistijd: **6u35 nu**, **5u35 met dit voorstel** (1u00 minder)." Daaronder: "Daarnaast wordt 1
  open taak nieuw ingepland (0u35 rijden)." En, als er een dag met een niet gevonden adres is: "De ritten van en naar
  #1089 (adres niet gevonden) zijn onbekend en tellen nu en in het voorstel niet mee: die dag blijft zoals nu."
- **Per technieker**: tabel Technieker · Taken nu → voorstel · Reistijd nu → voorstel · Terug op het depot (per dag).
- **Wat verandert** (verschoven taken eerst, US-23 AC-1): tabel met **Nr.**, **Klant, gemeente**, **Nu** (technieker,
  dag, uur), **Voorstel** (technieker, dag, uur) en een label in tekst:
  - "ander uur", "andere dag", "andere technieker", "andere technieker en dag";
  - "nieuw ingepland" met "nu: niet toegewezen" (US-22 AC-8), hetzelfde woord als op de kalender.
  - Wat verandert, staat vet in de kolom Voorstel.
- **Blijft staan** (ingeklapt, met aantal): ongewijzigde taken, en "vast" met de reden: "opgepikt", "afgewerkt",
  "vastgezet" (US-22 AC-3).
- **Niet ingepland**: dezelfde lijst en teksten als naast de kalender.

**Toegankelijkheid** (KB-12): het verschil is nooit enkel kleur: elk gewijzigd blok heeft een label en een regel in
tekst, het kader verschilt ook in vorm (doorlopend of gestreept), en de lijst blijft het volledige tekstalternatief.
Elke kolom is een lijst met de toegankelijke naam "Kevin Wouters, wo 25/11, voorstel"; de blokken staan in de volgorde
van de dag. De keuzes Kalender | Lijst en Dag | Week zijn gewone links (bereikbaar met Tab).

**Dialoog Voorstel aanvaarden** (US-23 AC-2):

> **Voorstel aanvaarden?**
> 6 taken krijgen een andere technieker, dag of uur, en 1 open taak wordt nieuw ingepland. De techniekers zien de
> nieuwe tijden in Mijn taken; ze krijgen geen melding.
> [Terug naar het voorstel] [Ja, aanvaarden]

Na aanvaarden: naar B8 (dagweergave, eerste dag van de periode) met "Voorstel aanvaard: 6 taken verplaatst en 1 open
taak nieuw ingepland."

**Verwerpen** (US-23 AC-3): geen dialoog (er verandert niets); naar B8 met "Voorstel verworpen. Er is niets
veranderd." De pagina sluiten zonder te kiezen verandert ook niets; het voorstel blijft "klaar" tot het vervalt.

**Toestand "vervallen"** (US-23 AC-4): bij aanvaarden bleek een taak intussen gewijzigd: "Het voorstel is niet
toegepast: er is niets veranderd. Deze taken zijn intussen gewijzigd: #1070 (opgepikt door Kevin Wouters), #1049
(bewerkt). Maak een nieuw voorstel." Knop **Nieuw voorstel maken** (B10 met dezelfde periode, techniekers en einduur).
Hetzelfde als een gekozen technieker intussen uitgeschakeld werd, of als het voorstel ouder is dan 24 uur: "Dit
voorstel is ouder dan een dag. Maak een nieuw voorstel." (aanname AO-K10).

**Toestand "geen beter voorstel"** (US-22 AC-1): "We vonden geen planning met minder rijden. Je huidige planning
blijft zoals ze is." Knop **Naar de kalender**. Wel zichtbaar: de lijst "Niet ingepland", als er iets in staat.

**Toestand "mislukt"** (KB-10): "Het voorstel kon niet berekend worden: de routedienst antwoordt niet. Er is niets
veranderd. Probeer het over enkele minuten opnieuw. [Opnieuw proberen]". Een technische foutcode komt nooit op het
scherm.

**Aanvaard of verworpen voorstel opnieuw openen**: enkel lezen, in de vaste balk "Aanvaard door Sofie Peeters op ma
23/11 om 10:51." of "Verworpen op …". Geen knoppen. Kalender en lijst tonen het voorstel zoals het was.

**Rechten**: backoffice en zaakvoerder. Aanvaarden en verwerpen mag ook een andere backoffice-gebruiker dan wie het
voorstel vroeg (A15: dezelfde rechten).

### 3.6 Wijzigingen aan bestaande schermen

Ook bijgewerkt in [`taakplanning.md`](taakplanning.md), bij het scherm, gemarkeerd met "Gepland (#249)".

- **B1 Takenoverzicht** (US-06 AC-5): naast de titel "Taken" de schakelaar **Lijst | Kalender** (twee links,
  `aria-current="page"` op de actieve). Kalender opent B8. De lijst zelf verandert niet (A24).
- **B2 Taak aanmaken en bewerken** (US-01 AC-3, AC-6; K8 uit het basisontwerp):
  - **Geschatte duur** \* wordt verplicht: keuzelijst van 0u15 tot 8u00 per kwartier, bij een nieuwe taak op
    **0u45**. De optie "Niet ingevuld" verdwijnt. Hulptekst: "Standaard 0u45. Hoe lang de technieker ongeveer bij de
    klant is, zonder de rit."
  - **Startuur**: hulptekst "Het uur waarop de technieker bij de klant aankomt." (A25; het label blijft "Startuur").
  - Foutmelding (enkel als iemand de waarde wist of een ongeldige waarde stuurt): "Kies hoe lang de taak ongeveer
    duurt, per kwartier."
  - Een bestaande taak zonder duur bestaat na de migratie niet meer (A38, kalender V51): ze krijgt 45 minuten.
- **B3 Taak (backoffice)**:
  - **Na bewaren met een adres dat niet gevonden wordt** (US-01 AC-4, A35): de taak is bewaard; onder "Taak #1051
    bewaard." staat een gele melding: "We vinden het adres Kanaalweg zn, 2400 Mol niet op de kaart. De reistijd naar
    deze taak kan niet berekend worden. Kijk het adres na en pas het aan via Bewerken." Antwoordt de dienst niet, dan
    komt er geen melding (de controle gebeurt later opnieuw) (KB-10).
  - **Could, US-26**: bij Open of Toegewezen de knop **Vastzetten** (outline). Daarna het label "vast" met slotje naast
    de status, de uitleg "Deze taak staat vast: automatisch plannen laat ze op haar plaats." en de knop **Losmaken**.
    Melding: "Taak #1043 staat vast." / "Taak #1043 is losgemaakt." Een opgepikte of afgewerkte taak heeft de knop
    niet (ze ligt al vast).
- **T1 en T2** (technieker): geen wijziging (A24, V39). Een verplaatste taak staat bij de nieuwe datum en het nieuwe
  uur; een taak die naar een collega ging, verdwijnt (US-19 AC-7, US-20 AC-1). De technieker krijgt geen melding (A36).
  Opent hij een taak die intussen naar een collega ging, dan de bestaande melding "Deze taak is niet meer aan jou
  toegewezen."

### 3.7 Rechten samengevat

| Actie                                     | Technieker                          | Backoffice en zaakvoerder                                    | Waar afgedwongen                                           |
| ----------------------------------------- | ----------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------- |
| B8 tot B11 bekijken                       | Nee ("niet voor jou bedoeld")       | Ja                                                           | `requireRole("backoffice")` in elke page en leesfunctie    |
| Taak verplaatsen (slepen, ongedaan maken) | Nee                                 | Ja, enkel Open en Toegewezen, enkel naar actieve techniekers | `moveTask`                                                 |
| Startuur (standaard en per dag), depot    | Nee                                 | Ja                                                           | `saveTechnicianStartTimes`, `setDayStartTime`, `saveDepot` |
| Voorstel vragen, aanvaarden, verwerpen    | Nee                                 | Ja                                                           | `requestProposal`, `acceptProposal`, `rejectProposal`      |
| Vastzetten, losmaken (Could)              | Nee                                 | Ja, enkel Open en Toegewezen                                 | `setTaskPinned`                                            |
| Nieuwe tijden zien                        | Ja, enkel eigen taken in Mijn taken | Ja                                                           | bestaand (BT-11)                                           |

- Een technieker die een actie toch aanroept (bv. een vervalst formulier), krijgt de algemene weigering en een
  `access_denied` in het auditlogboek (ADR-0007). Er bestaat geen tweede, soepelere weg om een taak te wijzigen (KB-08).
- Onbekend en verboden geven hetzelfde antwoord: een onbekend of ongeldig taaknummer bij `moveTask` geeft "Deze taak is
  intussen gewijzigd. Bekijk de taak opnieuw." (dezelfde tekst als een versieconflict), een onbekend voorstel "Dit
  voorstel bestaat niet (meer)."
- Nooit in een URL of melding: adressen in een foutmelding van de server, plaatsen (coördinaten), antwoorden of
  foutcodes van de routedienst, e-mailadressen. Adressen staan wel in het venster Reistijd in detail en in B9: die
  zijn voor kantoor bedoeld.

---

## 4. Rekenregels

Alle regels staan in pure functies in `src/lib/planning/day-plan.ts`, met unit tests per criterium. Ze rekenen per
technieker per dag, in minuten sinds middernacht in Belgische tijd.

1. **Volgorde**: de taken van de technieker die dag (status Toegewezen, Opgepikt, Afgewerkt, Gefactureerd), op
   aankomstuur, bij gelijk uur op taaknummer.
2. **Rit naar een taak**: van de vorige plaats (het depot voor de eerste taak, anders het adres van de vorige taak) naar
   het adres van de taak. Vertrek = aankomstuur min reistijd; de reistijd hoort bij dat vertrekmoment (A25).
3. **Overlap** (US-18 AC-1): vertrek van de rit < einde van de vorige taak (aankomstuur + duur). Tekort = einde vorige
   min vertrek, in minuten. Beide taken krijgen de waarschuwing.
4. **Niet haalbaar** (US-18 AC-3): bij de eerste taak, als vertrek < startuur van die dag. Formule:
   `vroegste aankomst = startuur + reistijd (bij vertrek op het startuur)`.
5. **Startuur van een dag** = afwijking voor die dag als die bestaat, anders het standaard startuur, anders onbekend
   (geen controle, AO-K3).
6. **Terug naar het depot**: vertrek aan het einde van de laatste taak; aankomst = einde + reistijd.
7. **Onbekende reistijd**: is een rit onbekend, dan zijn vertrek en waarschuwing van die taak onbekend, en is ook de
   volgende rit onbekend als het adres van deze taak niet gevonden werd. Overlap op de blokken zelf (aankomst < einde
   vorige) wordt wel gemeld: "overlapt met de vorige taak".
8. **Zonder reistijd** (stap 1, vóór BT-K09): enkel regel 1, 3 met reistijd 0, en 6 zonder rit.
9. **Totale reistijd** van een technieker-dag = som van alle ritten, ook die van en naar het depot (A26).
10. **Kwartieren**: elk aankomstuur en startuur is een veelvoud van 15 minuten; de reistijd zelf niet.
11. **Zomer- en wintertijd** (KB-14): het vertrekuur naar de dienst wordt berekend uit datum en uur in Europe/Brussels;
    tests op 29/03/2026 en 25/10/2026 (dagen van 23 en 25 uur) en een rit rond 02:00 tot 03:00.

---

## 5. Datamodel

Uitbreiding van hoofdstuk 5 van het basisontwerp. Alles in `public`, via Drizzle-migraties, **RLS aan zonder
policies** op elke nieuwe tabel in dezelfde migratie (ADR-0002); tabelnamen in het Engels. Geen enkele migratie
verwijdert of hernoemt gegevens; de migratie van BT-K01 vult wel een lege duur in (A38): dat vraagt de bevestiging van
V51.

```mermaid
erDiagram
    PROFILES ||--o{ TASKS : "toegewezen aan"
    PROFILES ||--o{ TECHNICIAN_DAY_STARTS : "afwijkend startuur"
    PROFILES ||--o{ PLANNING_PROPOSALS : "gevraagd door"
    PLANNING_PROPOSALS ||--|{ PLANNING_PROPOSAL_TECHNICIANS : "voor"
    PROFILES ||--o{ PLANNING_PROPOSAL_TECHNICIANS : "is"
    PLANNING_PROPOSALS ||--|{ PLANNING_PROPOSAL_ITEMS : "bevat"
    TASKS ||--o{ PLANNING_PROPOSAL_ITEMS : "in voorstel"
    PLANNING_PROPOSALS ||--o{ PLANNING_PROPOSAL_DAYS : "totalen per dag"

    DEPOT {
        smallint id PK "altijd 1: er is precies één depot (kalender A40)"
        text street "verplicht"
        text postal_code "verplicht, 4 cijfers"
        text city "verplicht"
        geo_status geo_status "verplicht, standaard pending"
        numeric geo_lat "optioneel, 5 decimalen"
        numeric geo_lng "optioneel, 5 decimalen"
        timestamptz geo_checked_at "optioneel"
        timestamptz geo_expires_at "optioneel: volgens de voorwaarden van de dienst"
        timestamptz updated_at "verplicht, trigger"
        uuid updated_by FK "verplicht, profiles.id"
    }
    PROFILES {
        uuid id PK
        user_role role
        time default_start_time "NIEUW, optioneel; enkel bij een technieker; veelvoud van 15 min"
    }
    TECHNICIAN_DAY_STARTS {
        uuid technician_id PK "FK profiles.id"
        date day PK
        time start_time "verplicht, veelvoud van 15 min"
        timestamptz updated_at "verplicht"
        uuid updated_by FK "verplicht"
    }
    TASKS {
        integer estimated_minutes "GEWIJZIGD: verplicht, standaard 45, veelvoud van 15"
        geo_status location_geo_status "NIEUW, verplicht, standaard pending"
        numeric location_geo_lat "NIEUW, optioneel"
        numeric location_geo_lng "NIEUW, optioneel"
        timestamptz location_geo_checked_at "NIEUW, optioneel"
        timestamptz location_geo_expires_at "NIEUW, optioneel"
        boolean is_pinned "NIEUW (Could, BT-K16), verplicht, standaard false"
    }
    TRAVEL_TIME_CACHE {
        uuid id PK
        numeric origin_lat "verplicht, 4 decimalen"
        numeric origin_lng "verplicht"
        numeric destination_lat "verplicht"
        numeric destination_lng "verplicht"
        timestamptz departure_slot "verplicht, afgerond op 15 min"
        integer duration_seconds "verplicht"
        text traffic "verplicht: predicted of none"
        timestamptz fetched_at "verplicht"
        timestamptz expires_at "verplicht"
    }
    PLANNING_PROPOSALS {
        uuid id PK
        uuid requested_by FK "verplicht"
        timestamptz requested_at "verplicht, databaseklok"
        date period_from "verplicht"
        date period_to "verplicht"
        time return_by "verplicht"
        proposal_status status "verplicht: computing, ready, no_gain, failed, accepted, rejected, expired"
        text failure_reason "optioneel, vaste code: service_unavailable, timeout"
        integer travel_minutes_current "optioneel"
        integer travel_minutes_proposed "optioneel"
        integer travel_minutes_new_assignments "optioneel"
        date_array days_without_traffic "optioneel"
        timestamptz finished_at "optioneel"
        uuid decided_by FK "optioneel"
        timestamptz decided_at "optioneel"
    }
    PLANNING_PROPOSAL_TECHNICIANS {
        uuid proposal_id PK "FK"
        uuid technician_id PK "FK profiles.id"
    }
    PLANNING_PROPOSAL_ITEMS {
        uuid proposal_id PK "FK"
        uuid task_id PK "FK tasks.id"
        timestamptz task_version "verplicht: updated_at van de taak bij het berekenen"
        uuid current_assignee_id "optioneel (open taak)"
        date current_scheduled_date "verplicht"
        time current_start_time "verplicht"
        uuid proposed_assignee_id "optioneel"
        date proposed_date "optioneel"
        time proposed_start_time "optioneel"
        integer estimated_minutes "verplicht: duur van de taak bij het berekenen"
        integer travel_minutes_before "optioneel: rit naar deze taak in het voorstel; leeg = onbekend"
        proposal_item_outcome outcome "verplicht: moved, assigned, unchanged, fixed, not_planned"
        text reason "optioneel, vaste code: address_not_found, address_unchecked, does_not_fit, picked_up, completed, pinned"
    }
    PLANNING_PROPOSAL_DAYS {
        uuid proposal_id PK "FK"
        uuid technician_id PK "FK"
        date day PK
        integer tasks_current "verplicht"
        integer tasks_proposed "verplicht"
        integer travel_minutes_current "optioneel"
        integer travel_minutes_proposed "optioneel"
        time return_at_proposed "optioneel"
        integer travel_minutes_return "optioneel: rit terug naar het depot in het voorstel; leeg = onbekend"
    }
```

### Toelichting en keuzes

- **Enums**: `geo_status`: `pending` (nog niet nagekeken of dienst niet bereikbaar), `found`, `not_found`.
  `proposal_status` en `proposal_item_outcome` zoals hierboven. Nederlandse labels op één plaats
  (`src/lib/planning/labels.ts`).
- **Depot als tabel met één rij** (`check (id = 1)`): één adres voor het bedrijf (kalender A40), met dezelfde versiecontrole als
  klanten (trigger `depot_set_updated_at`). Geen `created_*`: er is maar één rij.
- **Startuur op het profiel**: `profiles.default_start_time`, met een check constraint
  `check (role = 'technician' or default_start_time is null)` en een veelvoud van 15 minuten. Leeg = niet ingesteld (AO-K3). Grenzen (05:00 tot 12:00, voor één dag tot 18:00) staan in Zod, niet in de
  database (zoals K8).
- **Afwijkend startuur** in een eigen tabel met primaire sleutel (technieker, dag). Terug naar standaard = de rij
  wissen. Rijen van voorbije dagen worden mee opgeschoond met de cache (ze hebben geen nut meer).
- **Plaats op de kaart bij de taak en het depot**, niet in een gedeelde adrestabel: een adreswijziging zet
  `location_geo_status` terug op `pending` in dezelfde transactie als de wijziging (`updateTask`). De plaats is een
  persoonsgegeven (een woonadres); ze wordt niet langer bewaard dan de taak, en gewist of opnieuw gevraagd na
  `location_geo_expires_at` als de voorwaarden van de dienst een termijn opleggen (KB-04, ADR-0012). Enkel 5 decimalen
  (ongeveer 1 meter); de UI toont nooit coördinaten.
- **Reistijd-cache** zonder koppeling met taak of technieker: enkel twee plaatsen (4 decimalen, ongeveer 10 meter),
  een vertrekmoment per kwartier en de duur. Uniek op (van, naar, `departure_slot`). De sleutel is het **vertrekmoment
  van de rit** (aankomstuur min de geschatte reistijd, zie regel 2 van hoofdstuk 4), afgerond naar beneden op een
  kwartier, in UTC; niet het aankomstuur. Zo kan de database niet zeggen wie welke rit reed. Opschoning zonder cron
  (zoals ADR-0005 en ADR-0007): hoogstens eenmaal per uur, na het antwoord (`after()`), met de query:

  ```sql
  delete from travel_time_cache where expires_at < now() or departure_slot < now() - interval '1 day'
  ```

  `expires_at` = hoogstens 30 dagen na het ophalen, of korter volgens de voorwaarden van de dienst.

- **Planningsvoorstel**: functioneel moet enkel een aanvaard voorstel vastgelegd worden (auditlogboek, US-21). Het
  ontwerp bewaart elk voorstel om drie redenen: de berekening loopt op de achtergrond (de pagina moet het resultaat
  later kunnen lezen), aanvaarden moet exact toepassen wat getoond werd (US-23 AC-4), en een tweede backoffice-gebruiker
  moet het kunnen openen. Bewaartermijn: **30 dagen** na het vragen, daarna gewist (aanname AO-K11; opschoning zoals
  de cache). Er staan geen adressen, namen of vrije tekst in: enkel id's, datums, uren, totalen en vaste codes.
- `task_version` maakt de controle "intussen gewijzigd" bij aanvaarden mogelijk (zelfde `updated_at`-versie als
  `updateTask`, ADR-0003).
- **Het voorstel blijft zoals het was** (feedback Jurgen 22/12/2026, kalender in B11): bij het berekenen worden de
  rit naar elke taak (`travel_minutes_before`), de duur van elke taak (`estimated_minutes`) en de rit terug per dag
  (`travel_minutes_return`) bewaard. De kalender van B11 leest enkel die waarden, nooit de taak van nu, een nieuwe
  vraag aan de dienst of de cache. Zo toont hij precies de ritten waarop de totalen gebaseerd zijn, en ziet een
  aanvaard of verworpen voorstel er later nog hetzelfde uit, ook als iemand intussen de duur van een taak aanpaste.
  `travel_minutes_proposed` per dag is de som van `travel_minutes_before` van de taken van die dag plus
  `travel_minutes_return` (zelfde afgeronde minuten, hoofdstuk 6.3). De oude plaats ("was …") staat in de
  `current_*`-velden. Ook vaste taken en taken die niet ingepland worden, krijgen een item, zodat het raster volledig
  is. De ritten **van nu** worden niet per item bewaard, enkel als totaal per dag (`travel_minutes_current`).
- **Welke velden per uitkomst** (check constraint `planning_proposal_items_outcome_fields`, met een databasetest per
  uitkomst):

  | `outcome`     | `current_assignee_id` | `proposed_*` (alle drie)                       | `reason`                                                   | Plaats in het voorstel                               |
  | ------------- | --------------------- | ---------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------- |
  | `moved`       | gevuld                | gevuld, minstens één verschilt van `current_*` | leeg                                                       | `proposed_*`                                         |
  | `assigned`    | leeg (open taak)      | gevuld                                         | leeg                                                       | `proposed_*`                                         |
  | `unchanged`   | gevuld                | leeg                                           | leeg                                                       | `current_*`                                          |
  | `fixed`       | gevuld                | leeg                                           | `picked_up`, `completed` of `pinned`                       | `current_*`                                          |
  | `not_planned` | gevuld of leeg        | leeg                                           | `address_not_found`, `address_unchecked` of `does_not_fit` | `current_*` (een open taak staat niet in het raster) |

  ```sql
  check (
    ((proposed_assignee_id is null) = (proposed_date is null))
    and ((proposed_date is null) = (proposed_start_time is null))
    and ((outcome in ('moved', 'assigned')) = (proposed_date is not null))
    and (outcome <> 'assigned' or current_assignee_id is null)
    and (outcome not in ('moved', 'unchanged', 'fixed') or current_assignee_id is not null)
    and ((outcome in ('fixed', 'not_planned')) = (reason is not null))
    and (outcome <> 'fixed' or reason in ('picked_up', 'completed', 'pinned'))
    and (outcome <> 'not_planned' or reason in ('address_not_found', 'address_unchecked', 'does_not_fit'))
    and (outcome <> 'moved' or proposed_assignee_id is distinct from current_assignee_id
         or proposed_date <> current_scheduled_date or proposed_start_time <> current_start_time)
  )
  ```

  Welke `reason` bij welke uitkomst hoort, staat zowel in Zod (`proposal-rules.ts`) als in de constraint; een
  databasetest probeert per uitkomst een verkeerde code. `address_unchecked` betekent: het adres kon bij het berekenen
  niet nagekeken worden (geocodeerbudget op of dienst onbereikbaar, `geo_status` bleef `pending`); `address_not_found`:
  de dienst vond het adres niet (`not_found`). Beide gelden als onbekende plaats (regel in hoofdstuk 6.3).

- **Indexen**: `technician_day_starts(day)`, `travel_time_cache(expires_at)`, `planning_proposals(status,
requested_at)` (één berekening tegelijk, grens per dag), `planning_proposal_items(task_id)`. De kalender leest taken
  per periode met de bestaande `tasks(scheduled_date)`; die query komt in de volumetest (tech-stack, "Volumetest").
- **Foreign keys** `ON DELETE RESTRICT`, behalve `planning_proposal_*` naar `planning_proposals` (`ON DELETE CASCADE`,
  zodat het opschonen van een voorstel zijn regels meeneemt).

### Auditlogboek (ADR-0007)

Nieuwe gebeurtenissen in de unie, elk met een strikt Zod-schema, zonder adressen, namen of vrije tekst (KB-07):

| Gebeurtenis (`action`)          | Waar                                          | Object  | Details (vaste sleutels)                                                                                                                            |
| ------------------------------- | --------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `task_moved`                    | `moveTask` (slepen en ongedaan maken)         | taak    | `changed_fields` (`scheduled_date`, `start_time`, `assignee`, zoals bij `task_updated`), `source`: `calendar` of `undo`, `from_status`, `to_status` |
| `task_moved`                    | `acceptProposal`, één rij per gewijzigde taak | taak    | idem, `source`: `proposal`, `proposal_id`                                                                                                           |
| `planning_proposal_requested`   | `requestProposal`                             | leeg    | `proposal_id`, `day_count`, `technician_count`                                                                                                      |
| `planning_proposal_accepted`    | `acceptProposal`                              | leeg    | `proposal_id`, `moved_count`, `assigned_count`                                                                                                      |
| `planning_proposal_rejected`    | `rejectProposal`                              | leeg    | `proposal_id`                                                                                                                                       |
| `technician_start_time_updated` | `saveTechnicianStartTimes`, `setDayStartTime` | profiel | `scope`: `default` of `day`                                                                                                                         |
| `depot_updated`                 | `saveDepot`                                   | leeg    | `changed_fields`                                                                                                                                    |
| `task_pinned`, `task_unpinned`  | `setTaskPinned` (Could)                       | taak    | leeg                                                                                                                                                |

- Wie, wanneer en welke velden, geen oude of nieuwe waarden (A34, ADR-0007). Het vorige uur is dus niet terug te vinden
  (kalender V44).
- Een mislukte verplaatsing of een vervallen voorstel schrijft niets (US-21 AC-3); `access_denied` blijft zoals in
  ADR-0007.
- Een gewone bewerking in B2 blijft `task_updated` (bestaand).
- `computeProposal` (achtergrond) logt niet: het verandert geen planning.

---

## 6. Technische aanpak

Binnen de stack (Next.js 16 App Router, `cacheComponents` aan, Drizzle, Supabase, Zod, Vercel `fra1`). De keuzes van
ADR-0012 zijn **open**; per onderdeel staat de impact per optie. Waar niets staat, is de aanpak in elke optie gelijk.

### 6.1 Mappen en routes

```text
src/app/(backoffice)/tasks/calendar/
  page.tsx                      # B8: leest view, date, technician uit searchParams (Zod), requireRole
  calendar-board.tsx            # Client Component: raster, slepen, meldingen (useOptimistic)
  travel-segments.tsx           # Server Component in <Suspense>: reistijden, gestreamd na de blokken
  actions.ts                    # moveTask, setDayStartTime, clearDayStartTime
  settings/page.tsx             # B9
  settings/actions.ts           # saveDepot, saveTechnicianStartTimes
  proposals/new/page.tsx        # B10
  proposals/[id]/page.tsx       # B11: leest display (calendar, list), view, date, technician uit searchParams (Zod)
  proposals/[id]/proposal-calendar.tsx  # Server Component: het raster van B8 in leesmodus, met de labels van het voorstel
  proposals/[id]/proposal-list.tsx      # Server Component: de lijstweergave
  proposals/actions.ts          # requestProposal, acceptProposal, rejectProposal
src/app/(backoffice)/tasks/pin-actions.ts   # setTaskPinned (Could, BT-K16)
src/lib/planning/
  day-plan.ts                   # rekenregels van hoofdstuk 4 (puur, unit tests)
  move.ts                       # moveTaskInTransaction: gedeeld door moveTask en acceptProposal
  proposal-rules.ts             # regels van het voorstel (vast, einduur, AC-1-bewaking; puur)
  planner.ts                    # tussenlaag naar de gekozen optimalisatie (ADR-0012 D3)
  proposals.ts                  # opslaan, lezen, aanvaarden (transacties)
  labels.ts                     # Nederlandse labels en meldingen
src/lib/routing/
  provider.ts                   # interface: geocode(), travelTime(); 'server-only'
  here.ts                       # adapter van de gekozen dienst (ADR-0012 D1)
  fake.ts                       # vaste antwoorden voor tests en e2e (nooit echte verzoeken in CI)
  cache.ts                      # travel_time_cache lezen, schrijven, opschonen
  request-fields.ts             # lijst toegelaten velden per verzoek (KB-02)
src/db/schema/planning.ts       # depot, technician_day_starts, travel_time_cache, planning_proposal_*
```

- De kalender is een route onder `tasks/` omdat ze een weergave van de taken is; de menubalk blijft gelijk.
- **Server Components standaard**. Client Components enkel voor: het raster met slepen (`calendar-board.tsx`), het
  venster Reistijd in detail, de dialogen, en het verversen van B11 tijdens het berekenen.
- **Eén raster voor B8 en B11** (onderhoudbaarheid, geen kopie): de opbouw van kolommen, blokken, ritten en kolomkop
  zit in een gedeelde Server Component (bv. `calendar-grid.tsx`) met de berekende dagplannen als invoer. B8 legt er
  het slepen over (`calendar-board.tsx`); B11 geeft per blok het label en de regel "was …" mee en geen sleepgedrag. De
  daglijst op gsm idem. Zo is de kalender van B11 een Server Component zonder JavaScript in de browser.
- **Snelheid**: `page.tsx` leest de taken van de periode (één query) en toont de blokken; de reistijden komen in een
  aparte `<Suspense>` (`travel-segments.tsx`) die de cache leest en enkel ontbrekende ritten vraagt (hoogstens 60 per
  pagina, de rest "reistijd wordt berekend…" bij de volgende verversing). Zo opent de kalender snel, ook als de dienst
  traag is (hoofdstuk 14 van de analyse).

### 6.2 Server Actions

Elke actie volgt het patroon van het basisontwerp (hoofdstuk 6): `requireRole("backoffice")`, Zod, regels, transactie
met voorwaardelijke update, auditregel in dezelfde transactie, `revalidatePath`, resultaat met Nederlandse meldingen.

| Actie                                  | Leest uit het formulier                                                                                                                    | Doet                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Criteria                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `moveTask`                             | taaknummer, versie, datum, uur, technieker-id (leeg enkel bij `source` = `undo`), `source` (`calendar` of `undo`), `confirmPinned` (Could) | `moveTaskInTransaction`: taak `FOR UPDATE`; versie gelijk; status Open of Toegewezen (`checkTransition` met de nieuwe actie `moveTask`: Open naar Toegewezen, Toegewezen naar Toegewezen, en Toegewezen naar Open enkel bij ongedaan maken van een toewijzing; Opgepikt en later geweigerd); technieker `FOR SHARE` met `lockAssignee` (actief, geen open uitnodiging); uur per kwartier; vastgezet zonder `confirmPinned` geweigerd met `pinned_needs_confirmation`; voorwaardelijke update; `task_moved`. Geeft de nieuwe versie en de vorige waarden terug (voor Ongedaan maken). | US-19, US-20, US-17 AC-2, US-04 AC-4, US-21 AC-1, AC-3, US-26 AC-3 |
| `setDayStartTime`, `clearDayStartTime` | technieker-id, dag, uur                                                                                                                    | upsert of delete in `technician_day_starts`; technieker moet een actieve technieker zijn                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | US-27 AC-2, AC-3                                                   |
| `saveTechnicianStartTimes`             | lijst (technieker-id, uur of leeg), oude waarde per technieker                                                                             | per technieker voorwaardelijke update van `default_start_time` op de oude waarde                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | US-27 AC-1                                                         |
| `saveDepot`                            | straat, postcode, gemeente, versie                                                                                                         | upsert rij 1, `geo_status = pending`; daarna (na de commit) adres controleren met een korte time-out                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | US-16 AC-6, kalender A40                                           |
| `requestProposal`                      | periode, technieker-id's, einduur                                                                                                          | Zod (periode, hoogstens 7 dagen, niet in het verleden), depot en startuur aanwezig, geen ander voorstel `computing` (in de transactie, met `FOR UPDATE` op een vaste rij of een unieke gedeeltelijke index op `status = 'computing'`), grens per dag; rij `computing`; `planning_proposal_requested`; dan `after(() => computeProposal(id))`                                                                                                                                                                                                                                         | US-22 AC-5, KB-11                                                  |
| `acceptProposal`                       | voorstel-id                                                                                                                                | één transactie: voorstel `FOR UPDATE`, status `ready`, jonger dan 24 uur; alle taken van het voorstel `FOR UPDATE` **op taaknummer gesorteerd** (geen deadlock, zoals `markInvoiced`); elke `task_version` gelijk; voorgestelde techniekers `FOR SHARE` en actief; per taak `moveTaskInTransaction` (dezelfde regels, KB-08); status `accepted`; `planning_proposal_accepted`. Bij een conflict: alles terug, daarna status `expired` en de lijst gewijzigde taken.                                                                                                                  | US-23 AC-2, AC-4, US-21 AC-2, US-22 AC-8                           |
| `rejectProposal`                       | voorstel-id                                                                                                                                | status `ready` naar `rejected`; `planning_proposal_rejected`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | US-23 AC-3                                                         |
| `setTaskPinned` (Could)                | taaknummer, versie, vast ja/nee                                                                                                            | enkel Open of Toegewezen; voorwaardelijke update; `task_pinned` of `task_unpinned`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | US-26 AC-1                                                         |

- **Eén weg om te verplaatsen** (KB-08): `moveTask`, ongedaan maken en `acceptProposal` gebruiken dezelfde
  `moveTaskInTransaction`. `updateTask` (B2) blijft zijn eigen bestaande weg, met dezelfde `lockAssignee` en
  versiecontrole; de transitieregels krijgen een test die beide naast elkaar legt (het enige verschil: B2 mag een
  opgepikte taak van datum en uur veranderen, slepen niet, A29).
- **Versie**: zoals `updateTask`: de `updated_at` als tekst in het vaste UTC-formaat met microseconden. De kalender
  levert per blok de versie mee; na een verplaatsing komt de nieuwe versie terug in het resultaat.
- **Geocoderen bij bewaren** (US-01 AC-4): `createTask` en `updateTask` bewaren eerst (ongewijzigd), en roepen daarna
  `checkTaskAddress(taskId)` aan met een time-out van 3 seconden. `found` of `not_found` wordt bewaard;
  `not_found` geeft de redirect `?saved=1&address=not-found` (enkel die vaste waarde; de tekst en het adres komen uit
  de pagina zelf). Een time-out of storing laat `pending` staan, zonder melding (A35). Twee kleine functies, niet één
  actie die alles doet (onderhoudbaarheid).

### 6.3 Achtergrondberekening van een voorstel

- `computeProposal(id)` loopt in `after()` van `requestProposal`, op een eigen databaseverbinding. Het leest de taken
  (Toegewezen bij de gekozen techniekers en Open met een datum in de periode), de vaste taken (Opgepikt, Afgewerkt,
  Gefactureerd, vastgezet) als bezette tijd, de startuur per dag, het depot en het einduur; vraagt ontbrekende plaatsen
  (begrensd); roept `planner.ts` aan; past `proposal-rules.ts` toe; berekent de reistijd nu en met het voorstel met
  **dezelfde bron** (rit per rit, exacte vertrekuren) en bewaart items en totalen. Status `ready`, `no_gain` of
  `failed`.
- **Bewaking van US-22 AC-1** (in `proposal-rules.ts`), **over het hele voorstel**: de totale reistijd van alle taken
  die nu al ingepland zijn (alle gekozen techniekers en dagen samen), berekend met dezelfde bron, mag in het voorstel
  niet groter zijn dan nu. Is ze groter, dan wordt het **hele voorstel** niet getoond (`no_gain`). Er wordt niet per
  technieker-dag teruggezet: een taak die van Kevin op dinsdag naar Sarah op woensdag gaat, raakt twee
  technieker-dagen; een deel terugzetten kan dezelfde taak twee keer of nul keer inplannen, of een dag over het einduur
  duwen. Daarnaast geldt per technieker-dag waar **enkel de volgorde** verandert (dezelfde taken, geen taak erbij of
  eraf): is die volgorde slechter dan nu, dan neemt het voorstel voor die dag de huidige volgorde en uren over. Dat raakt
  geen andere dag. Open taken die nieuw toegewezen worden, tellen apart (`travel_minutes_new_assignments`). **Tests**
  (BT-K12): (1) een voorstel dat een taak tussen twee techniekers en dagen verschuift en in totaal slechter is, geeft
  `no_gain` en laat geen enkele taak dubbel of weg; (2) een voorstel dat in totaal beter is maar één dag met enkel een
  slechtere volgorde heeft, houdt voor die dag de huidige volgorde; (3) na de bewaking staat elke taak precies één keer
  in het voorstel, en geen dag die het voorstel verandert, eindigt na het einduur; (4) het randgeval hieronder.
- **Randgeval: een dag die nu al te laat eindigt.** Eindigt een technieker-dag in de huidige planning al na het einduur,
  en wordt die dag door de bewaking teruggezet naar de huidige volgorde, dan blijft hij precies zoals nu (ook te laat).
  Het voorstel verschuift dan niets op die dag, en zet de taken die na het einduur vallen bij "Niet ingepland" met
  "Past niet vóór 17:00 terug op het depot. Blijft bij … op … om …" (zoals kalender A43: ze blijven op hun plaats). Die
  dag telt mee in de totalen met zijn huidige reistijd. Test (4) controleert dat zo'n dag ongewijzigd blijft en dat de
  te late taken bij "Niet ingepland" staan.
- **Regel: een dag met een onbekende plaats blijft zoals nu** (review #259). Heeft een technieker-dag een taak
  waarvan het adres niet gevonden (`address_not_found`) of nog niet nagekeken (`address_unchecked`) is, dan zijn de
  ritten ervoor en erna onbekend. Om nu en voorstel altijd met dezelfde ritten te vergelijken, geldt:
  - Zo'n dag blijft **precies zoals nu**: er komt geen taak bij, er gaat er geen af, en niets verschuift. De andere
    taken van die dag krijgen `unchanged`; vaste taken (opgepikt, afgewerkt, vastgezet) houden `fixed` met hun eigen
    reden. De planner krijgt de dag als bezette tijd, net als een vaste taak. Zo komt er
    nooit een taak vlak voor of na een plaats zonder gekend adres.
  - De onbekende ritten van die dag zijn dan dezelfde in nu en voorstel en tellen **aan beide kanten niet** mee. B11
    zegt dat in tekst ("De ritten van en naar #1089 (adres niet gevonden) zijn onbekend en tellen nu en in het voorstel
    niet mee: die dag blijft zoals nu.").
  - Vangnet: heeft een dag die het voorstel **wel** verandert toch een onbekende rit, dan is de vergelijking onvolledig
    en wordt het voorstel `failed`, zoals bij ritten zonder antwoord hieronder. Er wordt nooit een onbekende rit als 0
    geteld in een vergelijking.
  - Dit is de eenvoudigste veilige keuze: geen aparte regel voor "vlak na een onbekende plaats", en de bewaking van
    US-22 AC-1 vergelijkt altijd gelijke ritten. Nadeel: de andere taken van zo'n dag kunnen niet verschuiven tot het
    adres nagekeken is; B11 toont daarvoor de link **Adres nakijken**.
  - **Tests** (BT-K12): (5) een dag met een taak met niet gevonden adres blijft identiek (zelfde taken, uren en
    volgorde), ook als een andere taak daar minder rijden zou geven, en zijn onbekende ritten tellen in nu en voorstel
    niet mee; (6) een voorstel waarin een dag die verandert een onbekende rit heeft, wordt `failed` en bewaart geen
    items; (7) is het geocodeerbudget op, dan krijgt een taak met een nog niet nagekeken adres `not_planned` met
    `address_unchecked` (niet `address_not_found`), blijft haar dag zoals nu, en houdt een vaste taak op die dag
    `fixed`.
- **Afronding**: elke rit wordt één keer afgerond op hele minuten en zo bewaard (`travel_minutes_before`,
  `travel_minutes_return`). Alle totalen (per dag, per technieker, nu en voorstel) zijn de som van die afgeronde
  minuten, nooit een afzonderlijk afgerond totaal; een unit test controleert dat de som van de items gelijk is aan het
  bewaarde totaal.
- **Waar het draait en hoe lang** (ADR-0004, ADR-0012):
  - `computeProposal` draait in `after()` van de Server Action `requestProposal`, dus **binnen dezelfde serverfunctie
    als de pagina B10** (`/tasks/calendar/proposals/new`). De `maxDuration` van die route (segmentconfiguratie in
    `page.tsx`) bepaalt hoe lang de berekening kan lopen; ze staat op één plaats als constante
    `PROPOSAL_MAX_DURATION_SECONDS` en volgt het Vercel-plan (volgens het vooronderzoek standaard 300 seconden).
  - **Totaal tijdsbudget** binnen die functie, met een deadline die elke stap meekrijgt: geocoderen van ontbrekende
    adressen hoogstens 20 seconden, de planner hoogstens 60 seconden, de ritten nu en met voorstel hoogstens 40
    seconden; samen 120 seconden, ruim onder `maxDuration`. Is een budget op, dan stopt die stap: taken waarvan het adres nog
    niet nagekeken is, worden `not_planned` met `address_unchecked` (de dag van een ingeplande taak blijft zoals nu; een open taak blijft Open), een planner zonder antwoord geeft `failed` (`timeout`),
    ritten zonder antwoord geven `failed` (de vergelijking nu en voorstel moet volledig zijn).
  - **Terugschrijven gebeurt voorwaardelijk**: items, totalen en de nieuwe status worden in één transactie bewaard met
    `update planning_proposals set status = … where id = $1 and status = 'computing'`. Raakt die 0 rijen (het
    voorstel werd intussen als `failed` gemarkeerd), dan wordt er niets bewaard.
  - **Grens van "mislukt"**: een voorstel dat langer dan `PROPOSAL_MAX_DURATION_SECONDS` plus 60 seconden marge
    `computing` is, wordt bij het lezen als `failed` (`timeout`) getoond en bewaard. Die grens is altijd minstens
    `maxDuration`, zodat een tweede berekening pas kan starten als de eerste functie zeker gestopt is. Een unit test
    controleert dat de grens groter is dan `maxDuration`.
- **B11 tijdens het berekenen**: een kleine Client Component roept `router.refresh()` aan elke 3 seconden, tot de
  status niet meer `computing` is of de grens van "mislukt" voorbij is. B8 toont de melding "wordt berekend" door de
  laatste `computing`- of `ready`-rij te lezen.

### 6.4 Routedienst (ADR-0012 D1)

- Enkel vanuit `src/lib/routing/` (`server-only`), met `ROUTING_API_KEY` als server-only omgevingsvariabele, gevalideerd
  met Zod bij het opstarten van de module. Leeg in een omgeving = de dienst staat uit: elke reistijd is "reistijd
  onbekend" en elke geocodering blijft `pending` (zo werken lokaal, CI en previews zonder sleutel; e2e gebruikt `fake.ts`).
- Verzoeken: enkel straat en nummer, postcode, gemeente, land (geocoderen), of twee plaatsen en een vertrekuur
  (rijtijd). `request-fields.ts` bevat de toegelaten velden; een unit test faalt als een verzoek iets anders bevat
  (KB-02). De ritten van alle techniekers van een dag worden in willekeurige volgorde gevraagd, zonder volgnummer.
- Time-out 5 seconden per verzoek, geen herhaling binnen dezelfde pagina. Logregels: enkel het soort fout.
- **Sleutel nooit in een URL als het kan** (na te kijken bij HERE): HERE gebruikt vaak `apiKey` in de querystring.
  Voorkeur: OAuth 2.0 met een kortlevend token in de header `Authorization: Bearer …`. Bij HERE vraagt dat een
  **access key ID en een access key secret** (in plaats van één API-sleutel); de server haalt daarmee het token op en
  houdt het enkel in het geheugen. Kan dat niet voor een bepaalde dienst, dan: (1) de adapter logt
  nooit een URL, querystring of fout-object van `fetch` naar de dienst, enkel een vaste foutcode; (2) een unit test
  laat de adapter falen met een time-out en een HTTP-fout en controleert dat geen logregel de sleutel, `apiKey=` of
  de host van de dienst met een querystring bevat; (3) er gaan geen verzoeken naar de dienst via de browser, dus de
  sleutel komt nooit in een Vercel-toegangslog van onze eigen routes.
- **Impact per optie** van D1: HERE of TomTom = één adapter (`here.ts` of `tomtom.ts`); zelf gehoste routering zonder
  verkeer = adapter met `traffic: none` en de melding van US-24 AC-3 bij elke dag (voldoet dan niet aan US-24 AC-1).

### 6.5 Kalendercomponent (ADR-0012 D2)

| Optie                                          | Impact op dit ontwerp                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **B. Eigen bouw met `@dnd-kit/core`** (advies) | `calendar-board.tsx` met `DndContext`, een `useDraggable` per blok en open taak, een `useDroppable` per kolom; snappen per kwartier in de botsingsdetectie; `KeyboardSensor` met eigen coördinaten (kwartier en kolom) en Nederlandse `announcements`. Posities met inline `style` (top en hoogte), toegelaten door `style-src` (ADR-0009). |
| A. FullCalendar Premium                        | Resourceweergave per technieker en de weekweergave uit de bibliotheek; de inhoud van een blok (reistijdstuk, waarschuwingen, slotje) via de eigen weergave per gebeurtenis; extra dependency `temporal-polyfill`; eerst een proef met de CSP. De Server Actions en rekenregels blijven gelijk.                                              |
| C. Eigen bouw zonder dependency                | Zelfde opbouw als B, met pointer events in plaats van dnd-kit. Slepen met het toetsenbord vervalt (te veel eigen werk); toetsenbord en schermlezer gebruiken B3 en B2 (US-19 AC-6).                                                                                                                                                         |

In elke optie: de lijn met het uur tijdens het slepen, de optimistische weergave (`useOptimistic`) en het terugspringen
bij een weigering.

**Kalender van B11 (enkel lezen) per optie**: bij B en C is het hetzelfde gedeelde raster zonder sleeplaag (geen extra
werk). Bij A wordt het dezelfde FullCalendar-weergave met `editable: false` en de eigen weergave per gebeurtenis voor
label en "was …"; dat vraagt een Client Component, ook voor een scherm dat enkel leest.

### 6.6 Optimalisatie (ADR-0012 D3)

- `planner.ts` krijgt een model zonder persoonsgegevens: plaatsen (enkel coördinaten), duur, technieker-nummers
  (volgnummer in het verzoek, geen id), startuur per dag, einduur, vaste bezette tijd, en de periode. Het antwoord is
  per taak: technieker-nummer, dag, aankomstuur, of "niet ingepland" met een reden.
- **Optie A (HERE Tour Planning, advies)**: adapter die het model vertaalt naar het verzoek (voertuigen met een shift
  per dag van startuur tot einduur, start en einde op het depot; taken met duur) en terug. Rekentijd begrensd.
- **Optie B (eigen planner)**: `src/lib/planning/heuristic/` met invoegen en verbeteren (bv. 2-opt), op een matrix per
  tijdvak; volledig unit getest met vaste voorbeelden en een referentie per voorbeeld.
- In beide gevallen bewaakt `proposal-rules.ts` het resultaat (hoofdstuk 6.3); een fout van de planner wordt `failed`.

### 6.7 Validatie (Zod, gedeeld door formulier en Server Action)

- `moveTaskSchema`: taaknummer (zoals `parseTaskNumber`), versie, datum (`YYYY-MM-DD`), uur (`HH:MM`, veelvoud van 15),
  `source` (`calendar` of `undo`; enkel bij `undo` mag de technieker leeg zijn),
  technieker-id (uuid), `confirmPinned` (boolean, standaard false).
- `proposalRequestSchema`: van, tot (tot ≥ van, hoogstens 7 dagen, van ≥ vandaag in Belgische tijd), technieker-id's
  (1 tot 20, uniek), einduur (veelvoud van 15, tussen 12:00 en 22:00).
- `startTimeSchema`: uur veelvoud van 15, tussen 05:00 en 12:00 (AO-K5); `dayStartTimeSchema` (één dag): tot 18:00 (#331). `depotSchema`: zoals de locatie van een taak.
- Searchparams van B8: `view` (`day`, `week`), `date`, `technician`; ongeldig = genegeerd.
- Searchparams van B11: `display` (`calendar`, standaard, of `list`), `view` (`day`, `week`), `date` (enkel een dag
  van het voorstel), `technician` (enkel een technieker van het voorstel); ongeldig = genegeerd.
- Limieten in `src/lib/tasks/limits.ts` en `src/lib/planning/limits.ts` (één plaats).

### 6.8 Tests (overzicht; per bouwtaak in hoofdstuk 7)

- **Unit (Vitest)**: rekenregels (hoofdstuk 4) per criterium, ook zomer- en wintertijd; `moveTaskInTransaction` en
  `checkTransition` (`moveTask`) per status en rol; `proposal-rules.ts` met vaste voorbeelden (US-22 AC-1 tot AC-8);
  verzoekopbouw van de routedienst (KB-02); time-out en storing (KB-10); Zod-schema's; labels en meldingen.
- **Database (`*.db.test.ts`)**: RLS aan op de nieuwe tabellen (bestaande test vangt ze); check constraints;
  gelijktijdig slepen door twee gebruikers (één wint, de andere krijgt "intussen gewijzigd"); oppikken terwijl kantoor
  sleept; aanvaarden terwijl een taak opgepikt wordt; één berekening tegelijk.
- **Autorisatie**: elke nieuwe actie in `server-actions-matrix.test.ts` en elke nieuwe pagina in
  `route-authorization.test.ts`; de guardtest van het auditlogboek (ADR-0007) vangt de nieuwe acties.
- **End-to-end (Playwright, met `fake.ts`)**: slepen op laptop (muis en toetsenbord bij D2-B), weigering opgepikt,
  ongedaan maken, open taak toewijzen, technieker ziet het nieuwe uur in Mijn taken, voorstel vragen en aanvaarden,
  vervallen voorstel; B11 opent op de kalender met de labels "verplaatst" (met "was …") en "nieuw ingepland" in tekst,
  geen blok is versleepbaar, en Lijst toont dezelfde wijzigingen; daglijst op gsm-viewport (B8 en B11).
- **Toegankelijkheid (axe)** op B8 (dag, week, gsm), B9, B10, B11 (alle toestanden, kalender dag, week en gsm, en
  lijst), de dialogen en het venster Reistijd in detail.
- **Volumetest**: de query van B8 (taken per periode, alle techniekers) en die van `computeProposal`.

### 6.9 Dependencies en instellingen

- **Nieuw, enkel na goedkeuring** (ADR-0012): `@dnd-kit/core` (D2-B) of FullCalendar Premium en `temporal-polyfill`
  (D2-A). Geen pakket voor de routedienst: gewone `fetch` vanuit server-code.
- **Omgevingsvariabelen** (server-only, in `.env.example` zonder waarde, in Vercel per omgeving, in de
  README-checklist; geen `NEXT_PUBLIC_`-variabele): bij OAuth `ROUTING_ACCESS_KEY_ID` en `ROUTING_ACCESS_KEY_SECRET`;
  enkel als OAuth niet kan `ROUTING_API_KEY`. Welke van de twee, hangt af van het antwoord van HERE (ADR-0012). Waar
  dit document `ROUTING_API_KEY` schrijft, geldt hetzelfde voor het OAuth-paar.
- **CSP**: ongewijzigd (`connect-src 'self'`): de browser praat nooit met de dienst.
- **Geen CI-wijziging** nodig: e2e gebruikt de nep-dienst.

---

## 7. Bouwtaken

Elke bouwtaak is één branch en één pull request, met tests, en de verplichte controles groen. De developer verwijdert
in de bouw-PR de markering `(Gepland #249)` of `**Status:** Gepland (issue #249).` van de criteria die de taak afdekt,
samen met de tests. Nummers met prefix **BT-K**, zodat ze niet botsen met de andere epics; nummers worden nooit
hergebruikt.

**Stories die over meerdere bouwtaken verdeeld zijn.** De criteria van US-15, US-16, US-19, US-20, US-21, US-22 en
US-27 worden door meer dan één bouwtaak afgedekt. Zolang zo'n story `**Status:** Gepland (issue #249).` onder de kop
heeft, kan een bouw-PR die maar een deel van de criteria bouwt die markering niet weghalen: dan staan de andere
criteria zonder test en laat `check:ac` de eerste CI-controle falen. Daarom: **de eerste bouw-PR die een criterium
van zo'n story bouwt, zet de markering per story om in een markering per criterium** (`- **US-19 AC-3 (Gepland
#249):** ...` bij elk criterium dat nog niet gebouwd is) en haalt de markering enkel weg bij de criteria die ze zelf
bouwt, met hun tests. Dat omzetten is een wijziging van de analyse: de developer doet het in de bouw-PR (zonder de
tekst van een criterium te veranderen), of vraagt het vooraf aan de analist; de reviewer controleert dat elk niet
gebouwd criterium nog Gepland is. De laatste bouw-PR van de story haalt de laatste markeringen weg.

| #      | Bouwtaak                                         | Inhoud                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Criteria                                                                                                                     | Bewijs                                                                                                                                                                                                                                                                                                                            | Hangt af van                           | Prio                         |
| ------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------- |
| BT-K01 | Duur verplicht, standaard 0u45                   | Migratie: bestaande lege duur op 45 (A38, na bevestiging kalender V51), `estimated_minutes` verplicht met standaard 45. B2: keuzelijst zonder "Niet ingevuld", start op 0u45, hulpteksten (duur en startuur). Zod en `createTask`/`updateTask` aangepast. Bestaande tests van US-01 AC-3 meegewijzigd.                                                                                                                                                                                                                               | US-01 AC-3, AC-6                                                                                                             | unit, db (migratie), e2e, axe                                                                                                                                                                                                                                                                                                     | (stap 1, geen ADR nodig)               | must                         |
| BT-K02 | Datamodel depot en startuur                      | Migratie `depot`, `profiles.default_start_time`, `technician_day_starts`, RLS, constraints, trigger `depot_set_updated_at`; Zod-schema's en limieten.                                                                                                                                                                                                                                                                                                                                                                                | basis voor US-27, US-16 AC-6                                                                                                 | db, unit                                                                                                                                                                                                                                                                                                                          | BT-K01                                 | must                         |
| BT-K03 | B9 Depot en startuur                             | Scherm B9, `saveDepot`, `saveTechnicianStartTimes` (versiecontrole), meldingen en lege toestand; auditgebeurtenissen `technician_start_time_updated`, `depot_updated` (samen met de acties die ze schrijven). Nog zonder adrescontrole (komt in BT-K08).                                                                                                                                                                                                                                                                             | US-27 AC-1 (instellen)                                                                                                       | unit, e2e, axe, matrix                                                                                                                                                                                                                                                                                                            | BT-K02                                 | must                         |
| BT-K04 | B8 Kalender lezen (zonder reistijd)              | Route `/tasks/calendar`, dag- en weekweergave, blokken met nummer, klant, gemeente, soort, status; geen geannuleerde; filter technieker; uitgeschakelde enkel met taken; klik naar B3; startuurlijn en terugkeer zonder rit; overlap van blokken (regel 8); daglijst op gsm; schakelaar Lijst/Kalender in B1. Volumetest voor de query.                                                                                                                                                                                              | US-15 AC-1, AC-4, AC-5, AC-6, US-27 AC-1 (tonen), US-06 AC-5                                                                 | unit (rekenregels), e2e (laptop en gsm), axe, volumetest                                                                                                                                                                                                                                                                          | BT-K03                                 | must                         |
| BT-K05 | Niet ingepland naast de kalender                 | Kolom "Niet ingepland" (Te laat, dagen van de periode, "nog n later"), op gsm eronder.                                                                                                                                                                                                                                                                                                                                                                                                                                               | US-17 AC-1                                                                                                                   | unit, e2e, axe                                                                                                                                                                                                                                                                                                                    | BT-K04                                 | should                       |
| BT-K06 | Slepen                                           | Dependency volgens D2 (na goedkeuring). `calendar-board.tsx`, `moveTask`, `moveTaskInTransaction`, `checkTransition` met `moveTask`; snappen per kwartier; ander uur, dag, technieker; open taak toewijzen; weigeringen (opgepikt, afgewerkt, uitgeschakelde technieker, intussen gewijzigd); ongedaan maken; melding "voor vandaag"; `task_moved` in het auditlogboek; zonder slepen via B3 en B2.                                                                                                                                  | US-19 AC-1 (zonder reistijd), AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, US-20 AC-1, AC-2, US-17 AC-2, US-04 AC-4, US-21 AC-1, AC-3 | unit, db (gelijktijdig), e2e (muis, toetsenbord), axe, matrix, auditguard                                                                                                                                                                                                                                                         | BT-K04, BT-K05, ADR-0012 D2            | must                         |
| BT-K07 | Afwijkend startuur voor één dag                  | Dialoog Startuur voor één dag in B8, `setDayStartTime`, `clearDayStartTime`, tonen "(enkel vandaag)" en de afwijkingen in B9.                                                                                                                                                                                                                                                                                                                                                                                                        | US-27 AC-2                                                                                                                   | unit, e2e, axe, matrix                                                                                                                                                                                                                                                                                                            | BT-K04                                 | must                         |
| BT-K08 | Koppeling met de routedienst                     | Volgens D1 (na goedkeuring en de voorwaarden van ADR-0012). `src/lib/routing/` (interface, adapter, nep-dienst, cache, toegelaten velden), `ROUTING_API_KEY`, migratie geo-velden op `tasks` en `depot` en `travel_time_cache`, opschoning; adres controleren na bewaren in B2 en B9 met de melding in B3 en B9.                                                                                                                                                                                                                     | US-01 AC-4; KB-01, KB-02, KB-04, KB-09, KB-10, KB-11                                                                         | unit (verzoekvelden, time-out), db, e2e (nep-dienst), test dat geen client-bundel de sleutel bevat                                                                                                                                                                                                                                | BT-K03, ADR-0012 D1, kalender V41, V42 | must                         |
| BT-K09 | Reistijd in de kalender                          | Reistijdstukken (gestreept, tekst), rit van en naar het depot, kolomkop met vertrek, terugkeer en totaal, venster Reistijd in detail, "reistijd onbekend", "depot ontbreekt" met link, storing, voorbije dagen zonder reistijd; herberekening van enkel de betrokken dagen na slepen; reistijd telt niet in uren of export.                                                                                                                                                                                                          | US-15 AC-2, AC-7, US-16 AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, US-19 AC-1 (herberekening), US-20 AC-3, US-24 AC-2 (kalender)    | unit (rekenregels, zomer- en wintertijd), e2e, axe                                                                                                                                                                                                                                                                                | BT-K06, BT-K08                         | must                         |
| BT-K10 | Waarschuwingen overlap en niet haalbaar          | Overlap met reistijd, niet haalbaar vóór het startuur, teller in de kolomkop, opnieuw berekend na een ander startuur; nooit blokkerend.                                                                                                                                                                                                                                                                                                                                                                                              | US-18 AC-1, AC-2, AC-3, US-27 AC-3                                                                                           | unit, e2e, axe                                                                                                                                                                                                                                                                                                                    | BT-K07, BT-K09                         | must (dekt US-27 AC-3, Must) |
| BT-K11 | Datamodel planningsvoorstel                      | Migratie `planning_proposals`, `_technicians`, `_items` (met `estimated_minutes`, `travel_minutes_before` en de check constraint per uitkomst), `_days` (met `travel_minutes_return`), enums, RLS, indexen, cascade, opschoning na 30 dagen; auditgebeurtenissen van het voorstel.                                                                                                                                                                                                                                                   | basis voor US-22, US-23                                                                                                      | db, unit                                                                                                                                                                                                                                                                                                                          | BT-K08                                 | must                         |
| BT-K12 | Planner en regels van het voorstel               | Volgens D3 (na goedkeuring en de proef): `planner.ts` met adapter, `proposal-rules.ts` (vast, einduur, open taken, enkel gekozen techniekers en periode, nooit uitgeschakeld, bewaking AC-1, een dag met een onbekende plaats blijft zoals nu, niet ingepland met reden), reistijd nu en met voorstel uit dezelfde bron en met dezelfde afgeronde minuten per rit, zonder file-verwachting.                                                                                                                                          | US-22 AC-1, AC-2, AC-3, AC-4, AC-6, AC-7, AC-8, US-24 AC-1, AC-3                                                             | unit met vaste voorbeelden, ook de tests (1) tot (7) van hoofdstuk 6.3 (bewaking over het hele voorstel, randgeval, dag met onbekende plaats, onbekende rit in een gewijzigde dag) en de test op de afronding; db (check constraint per uitkomst); proefmeting (ADR-0012)                                                         | BT-K11, ADR-0012 D3, V27 (best vooraf) | must                         |
| BT-K13 | B10 Automatisch plannen en achtergrond           | Scherm B10 met validatie en grenzen (één tegelijk, 3 per dag, 7 dagen, maandbudget volgens K-K7), `requestProposal`, `computeProposal` in `after()` met `maxDuration`, tijdsbudget per stap en voorwaardelijk terugschrijven, grens van "mislukt" boven `maxDuration` (unit test), toestand "wordt berekend" in B11 en melding in B8.                                                                                                                                                                                                | US-22 AC-5, KB-11                                                                                                            | unit, db (één tegelijk), e2e, axe, matrix                                                                                                                                                                                                                                                                                         | BT-K12                                 | must                         |
| BT-K14 | B11 Voorstel bekijken, aanvaarden, verwerpen     | Scherm B11 (klaar, geen beter voorstel, mislukt, vervallen, aanvaard, verworpen): vaste balk met samenvatting en knoppen; kalenderweergave (standaard) met het gedeelde raster van B8 in leesmodus, labels "verplaatst" met "was …" en "nieuw ingepland", dag en week, technieker-filter, daglijst op gsm; lijstweergave; dialoog aanvaarden, `acceptProposal` (alles of niets, gesorteerd vergrendelen), `rejectProposal`, auditregels. Mag in twee PR's (eerst lijst en aanvaarden, dan kalender) als de PR anders te groot wordt. | US-23 AC-1, AC-2, AC-3, AC-4, US-24 AC-2, US-21 AC-2                                                                         | unit (labels, "was …"; searchparams: een technieker die niet in dit voorstel zit en een dag buiten de periode worden genegeerd), db (gelijktijdig aanvaarden en oppikken), e2e (kalender, lijst, gsm; een aanvaard voorstel toont dezelfde ritten en duur nadat een taak intussen een andere duur kreeg), axe, matrix, auditguard | BT-K13, BT-K09 (raster met ritten)     | must                         |
| BT-K15 | End-to-end kalenderstroom en audit-voorbereiding | Playwright: taak aanmaken met standaardduur, op de kalender slepen naar een andere technieker, technieker ziet ze in Mijn taken, voorstel vragen en aanvaarden. Controle van de beveiligingschecklist en input voor de beveiligingsaudit (KB-15).                                                                                                                                                                                                                                                                                    | US-19 AC-7, US-20 AC-1, US-23 AC-2 (stroom), KB-15                                                                           | e2e                                                                                                                                                                                                                                                                                                                               | BT-K14                                 | must                         |
| BT-K16 | Vastzetten (Could)                               | `is_pinned` (migratie), `setTaskPinned`, knop in B3, slotje "vast" in B8 en B11, bevestiging bij slepen, het voorstel laat vaste taken staan.                                                                                                                                                                                                                                                                                                                                                                                        | US-26 AC-1, AC-2, AC-3, US-22 AC-3 (vastgezet)                                                                               | unit, e2e, axe, matrix                                                                                                                                                                                                                                                                                                            | BT-K06 (en BT-K12 voor AC-2)           | could                        |
| BT-K17 | Uitleg bij het voorstel (Could)                  | Enkel als de klant het vraagt en volgens D4: "Waarom deze volgorde?" met vaste zinnen uit de berekening.                                                                                                                                                                                                                                                                                                                                                                                                                             | US-25 AC-1, AC-2                                                                                                             | unit (geen namen, telefoon, notities in de tekst), axe                                                                                                                                                                                                                                                                            | BT-K14, ADR-0012 D4                    | could                        |
| BT-K18 | Volumetest en opschoning nakijken                | De queries van B8 en `computeProposal` in de volumetest; meting van de opschoning van cache en voorstellen op een volle seed.                                                                                                                                                                                                                                                                                                                                                                                                        | (kwaliteit)                                                                                                                  | volumetest                                                                                                                                                                                                                                                                                                                        | BT-K14                                 | should                       |

Totaal: **18 bouwtaken**. Stap 1 = BT-K01 tot BT-K07, stap 2 = BT-K08 tot BT-K10, stap 3 = BT-K11 tot BT-K15 en
BT-K18, en de twee Could-taken BT-K16 en BT-K17. Na BT-K07 is de kalender met slepen bruikbaar zonder externe dienst.

---

## 8. Traceerbaarheid

Elk criterium van de epic en elk gewijzigd criterium van een bestaande story, met scherm, bouwtaak en bewijs.
`scripts/ci/check-ac-coverage.mts` bewaakt het testbewijs zodra de markering Gepland weg is.

### 8.1 Gewijzigde en nieuwe criteria van bestaande stories (in `taakplanning.md`)

| Criterium  | Prio story | Wat                                                    | Scherm | Bouwtaak | Bewijs         |
| ---------- | ---------- | ------------------------------------------------------ | ------ | -------- | -------------- |
| US-01 AC-3 | Must       | Gewijzigd: duur aanpassen en bewaren (standaard 0u45)  | B2     | BT-K01   | unit, e2e      |
| US-01 AC-4 | Must       | Nieuw: adres niet gevonden, taak toch bewaard, melding | B2, B3 | BT-K08   | unit, e2e, axe |
| US-01 AC-5 | Must       | Vervallen (21/12/2026)                                 | -      | -        | -              |
| US-01 AC-6 | Must       | Nieuw: formulier opent met 0u45, niet leeg te laten    | B2     | BT-K01   | unit, e2e, axe |
| US-04 AC-4 | Should     | Nieuw: opgepikte taak niet te verslepen, uitleg        | B8     | BT-K06   | unit, e2e      |
| US-06 AC-5 | Must       | Nieuw: wisselen tussen lijst en kalender               | B1, B8 | BT-K04   | e2e, axe       |

### 8.2 Stories van de epic

| Criterium  | Story (prio)                   | Scherm                        | Bouwtaak                                      | Bewijs                                        |
| ---------- | ------------------------------ | ----------------------------- | --------------------------------------------- | --------------------------------------------- |
| US-15 AC-1 | US-15 Kalender bekijken (Must) | B8                            | BT-K04                                        | unit, e2e, axe                                |
| US-15 AC-2 | US-15                          | B8                            | BT-K09                                        | unit, e2e                                     |
| US-15 AC-3 | US-15                          | Vervallen                     | -                                             | -                                             |
| US-15 AC-4 | US-15                          | B8                            | BT-K04                                        | unit, e2e                                     |
| US-15 AC-5 | US-15                          | B8                            | BT-K04                                        | unit, e2e                                     |
| US-15 AC-6 | US-15                          | B8 naar B3                    | BT-K04                                        | e2e                                           |
| US-15 AC-7 | US-15                          | B8                            | BT-K04 (startuur, terugkeer), BT-K09 (ritten) | unit, e2e                                     |
| US-16 AC-1 | US-16 Reistijd (Must)          | B8                            | BT-K09 (BT-K08)                               | unit                                          |
| US-16 AC-2 | US-16                          | B8                            | BT-K09                                        | unit                                          |
| US-16 AC-3 | US-16                          | B8                            | BT-K09 (BT-K08)                               | unit, e2e (nep-dienst)                        |
| US-16 AC-4 | US-16                          | B8 (venster)                  | BT-K09                                        | e2e, axe                                      |
| US-16 AC-5 | US-16                          | T3, B4 (ongewijzigd)          | BT-K09                                        | unit (export en uren zonder reistijd)         |
| US-16 AC-6 | US-16                          | B8, B9                        | BT-K09 (BT-K03)                               | e2e                                           |
| US-17 AC-1 | US-17 Niet ingepland (Should)  | B8                            | BT-K05                                        | unit, e2e                                     |
| US-17 AC-2 | US-17                          | B8                            | BT-K06                                        | unit, e2e                                     |
| US-18 AC-1 | US-18 Overlap (Should)         | B8                            | BT-K10                                        | unit, e2e                                     |
| US-18 AC-2 | US-18                          | B8                            | BT-K10                                        | unit                                          |
| US-18 AC-3 | US-18                          | B8                            | BT-K10                                        | unit, e2e                                     |
| US-27 AC-1 | US-27 Startuur (Must)          | B9, B8                        | BT-K03, BT-K04                                | unit, e2e                                     |
| US-27 AC-2 | US-27                          | B8 (dialoog)                  | BT-K07                                        | unit, e2e                                     |
| US-27 AC-3 | US-27                          | B8                            | BT-K10                                        | unit                                          |
| US-19 AC-1 | US-19 Slepen (Must)            | B8                            | BT-K06, BT-K09 (herberekening)                | unit, e2e                                     |
| US-19 AC-2 | US-19                          | B8                            | BT-K06                                        | unit                                          |
| US-19 AC-3 | US-19                          | B8                            | BT-K06                                        | unit, e2e                                     |
| US-19 AC-4 | US-19                          | B8                            | BT-K06                                        | unit, db                                      |
| US-19 AC-5 | US-19                          | B8                            | BT-K06                                        | e2e                                           |
| US-19 AC-6 | US-19                          | B3, B2                        | BT-K06                                        | e2e (toetsenbord), axe                        |
| US-19 AC-7 | US-19                          | T1                            | BT-K06, BT-K15                                | e2e                                           |
| US-20 AC-1 | US-20 Andere technieker (Must) | B8, T1                        | BT-K06                                        | unit, e2e                                     |
| US-20 AC-2 | US-20                          | B8                            | BT-K06                                        | unit, db                                      |
| US-20 AC-3 | US-20                          | B8                            | BT-K09                                        | unit                                          |
| US-21 AC-1 | US-21 Vastgelegd (Should)      | (auditlogboek)                | BT-K06                                        | unit, auditguard                              |
| US-21 AC-2 | US-21                          | (auditlogboek)                | BT-K14                                        | unit, db                                      |
| US-21 AC-3 | US-21                          | (auditlogboek)                | BT-K06                                        | unit                                          |
| US-22 AC-1 | US-22 Voorstel (Must)          | B11                           | BT-K12                                        | unit (vaste voorbeelden)                      |
| US-22 AC-2 | US-22                          | B11                           | BT-K12                                        | unit, e2e                                     |
| US-22 AC-3 | US-22                          | B11                           | BT-K12 (BT-K16 voor vastgezet)                | unit                                          |
| US-22 AC-4 | US-22                          | B11                           | BT-K12                                        | unit                                          |
| US-22 AC-5 | US-22                          | B10, B11, B8                  | BT-K13                                        | e2e                                           |
| US-22 AC-6 | US-22                          | B11                           | BT-K12                                        | unit                                          |
| US-22 AC-7 | US-22                          | B10, B11                      | BT-K12                                        | unit, e2e                                     |
| US-22 AC-8 | US-22                          | B11 (label "nieuw ingepland") | BT-K12, BT-K14                                | unit, e2e                                     |
| US-23 AC-1 | US-23 Aanvaarden (Must)        | B11 (kalender en lijst)       | BT-K14                                        | unit, e2e, axe                                |
| US-23 AC-2 | US-23                          | B11, B8, T1                   | BT-K14                                        | unit, db, e2e                                 |
| US-23 AC-3 | US-23                          | B11                           | BT-K14                                        | unit, e2e                                     |
| US-23 AC-4 | US-23                          | B11                           | BT-K14                                        | unit, db                                      |
| US-24 AC-1 | US-24 File (Must)              | B11                           | BT-K12                                        | unit (nep-dienst met uurafhankelijke rijtijd) |
| US-24 AC-2 | US-24                          | B11, B8                       | BT-K14, BT-K09                                | e2e                                           |
| US-24 AC-3 | US-24                          | B11, B8                       | BT-K12                                        | unit, e2e                                     |
| US-25 AC-1 | US-25 Uitleg (Could)           | B11                           | BT-K17                                        | unit                                          |
| US-25 AC-2 | US-25                          | B11                           | BT-K17                                        | unit                                          |
| US-26 AC-1 | US-26 Vastzetten (Could)       | B3, B8                        | BT-K16                                        | e2e                                           |
| US-26 AC-2 | US-26                          | B11                           | BT-K16                                        | unit                                          |
| US-26 AC-3 | US-26                          | B8 (dialoog)                  | BT-K16                                        | unit, e2e                                     |

Alle Must-stories (US-15, US-16, US-19, US-20, US-22, US-23, US-24, US-27) en hun criteria zijn gedekt, net als de
Must-criteria van US-01 en US-06. De kwaliteits- en beveiligingseisen: KB-01, KB-02, KB-04, KB-09 tot KB-11 in BT-K08;
KB-05 (geen live locatie) door weglating; KB-06 en KB-08 in elke actie (matrix-tests, `moveTaskInTransaction`); KB-07
in hoofdstuk 5 en de auditguard; KB-12 en KB-13 in BT-K04 en BT-K06 (axe, gsm); KB-14 in de rekenregels; KB-15 in
BT-K15.

---

## 9. Aannames van het ontwerp

Waar de analyse zwijgt, kiest het ontwerp het eenvoudigste. Elke aanname is te veranderen zonder ander ontwerp.

- **AO-K1** De weekweergave toont maandag tot vrijdag; zaterdag en zondag enkel als er die dag een taak staat.
- **AO-K2** Het raster loopt van 07:00 tot 19:00 en groeit mee als iets daarbuiten valt.
- **AO-K3** Een technieker zonder standaard startuur heeft "startuur niet ingesteld": geen controle "niet haalbaar", en
  hij kan niet mee in een automatisch voorstel tot het ingesteld is. Er is geen standaardwaarde (zie OV-K3).
- **AO-K4** De lijst "Niet ingepland" toont open taken die te laat zijn of in de getoonde periode vallen; de andere open
  taken vanaf vandaag (ook die vóór een periode in de toekomst) enkel als aantal met een link naar B1.
- **AO-K5** Een standaard startuur ligt tussen 05:00 en 12:00, per kwartier. Voor één dag is de grens 05:00 tot 18:00
  (beslist door Jurgen, 25/12/2026, #331).
- **AO-K6** Een voorstel gaat over hoogstens 7 dagen, vanaf vandaag; hoogstens één voorstel tegelijk wordt berekend, en
  hoogstens **3 per dag per bedrijf** (KB-11). Met de eerdere grens van 20 per dag kon een kleine klant in het
  slechtste geval ongeveer $3.400 per maand aan Tour Planning uitgeven (ADR-0012, "Kost in het slechtste geval"). De
  keuze tussen 3 per dag, een budgetlimiet per maand, of beide, is K-K7 voor Jurgen.
- **AO-K7** "Te volle dag" is in deze versie een overlap of een niet haalbare eerste rit. Een maximum aantal uren komt
  pas met de werkuren (V27).
- **AO-K8** Voorbije dagen tonen geen reistijd (minder vragen aan de dienst, minder bewaren, KB-04, KB-11).
- **AO-K9** Het einduur bij een voorstel staat standaard op 17:00 en is aanpasbaar.
- **AO-K10** Een voorstel kan tot 24 uur na het berekenen aanvaard worden; daarna is het vervallen.
- **AO-K11** Voorstellen worden 30 dagen bewaard, aanvaard of niet; het auditlogboek bewaart de aanvaarding 12 maanden
  (ADR-0007).
- **AO-K12** Een blok van een afgewerkte taak toont de geschatte duur, niet de gewerkte uren (de kalender is planning).
- **AO-K13** Een taak terug naar "Niet ingepland" slepen (toewijzing wegnemen) kan niet; dat blijft "Nog niet toewijzen"
  in B2. De analyse vraagt het niet.
- **AO-K14** Van Lijst naar Kalender opent de kalender op vandaag (dagweergave), met het techniekerfilter van de lijst.
  US-06 AC-5 zegt "dezelfde taken"; de statustab en de periode van de lijst worden niet overgenomen, omdat de
  kalender altijd een dag of week toont.

---

## 10. Voorstellen (niet in de analyse)

Niet in de schermen, het datamodel of de bouwtaken. Jurgen beslist of ze erbij komen.

| #    | Voorstel                                                                                                                                                                                   | Waarom                                                                                                  | Kost                                                                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P-K1 | Een dialoog **Verplaatsen naar…** op de kalender (technieker, dag, uur), naast het formulier B2                                                                                            | Sneller dan B2 voor wie niet sleept, en op gsm; het vooronderzoek raadt het aan                         | Klein: één dialoog, dezelfde `moveTask`                                                                                                                                                                |
| P-K2 | **Deels verwerkt** (feedback Jurgen 22/12/2026): B11 toont het voorstel nu standaard op de kalender. Wat overblijft: een schakelaar **Huidige planning / Voorstel** in de kalender van B11 | Voor wie de hele dag van nu en straks in hetzelfde raster wil vergelijken; bewust niet gedaan (zie 3.5) | Middel: de plaatsen van nu staan in `current_*`, maar de ritten van nu worden per item niet bewaard (enkel als totaal per dag); dat vraagt extra velden per item en per dag, bewaard bij het berekenen |
| P-K3 | Een melding in B8 als een technieker te laat terug zou zijn op het depot (na zijn einduur), zodra de werkuren gekend zijn                                                                  | Vult "te volle dag" echt in                                                                             | Klein, maar wacht op V27                                                                                                                                                                               |

---

## 11. Keuzes en open vragen voor Jurgen of de klant

### Keuzes voor Jurgen (ADR-0012)

| #    | Keuze                                                                                                                     | Advies                                                                                                                                                                                                                                                                                                                                                                                                                  | Nodig vóór |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| K-K1 | **D2 Kalendercomponent**: FullCalendar Premium, eigen bouw met `@dnd-kit/core`, of zonder dependency                      | Eigen bouw met `@dnd-kit/core`                                                                                                                                                                                                                                                                                                                                                                                          | BT-K06     |
| K-K2 | **D1 Routedienst**: HERE, TomTom, of een andere                                                                           | HERE, na schriftelijke bevestiging van EU-verwerking of jouw uitzondering op KB-01                                                                                                                                                                                                                                                                                                                                      | BT-K08     |
| K-K3 | **D3 Optimalisatie**: HERE Tour Planning of een eigen planner                                                             | HERE Tour Planning, na een proef van 1 tot 2 dagen; anders een eigen planner                                                                                                                                                                                                                                                                                                                                            | BT-K12     |
| K-K4 | **D4 Uitleg**: geen, vaste zinnen, of een taalmodel                                                                       | Geen taalmodel; US-25 voorlopig niet bouwen                                                                                                                                                                                                                                                                                                                                                                             | BT-K17     |
| K-K5 | **Wie betaalt de dienst**: een account per klant, of één account met doorrekening                                         | Een account per klant, zoals het Supabase-project                                                                                                                                                                                                                                                                                                                                                                       | BT-K08     |
| K-K6 | **Migratie van de duur**: bestaande taken zonder duur krijgen 45 minuten (kalender A38, kalender V51)                     | Ja; het vult enkel lege waarden in, verwijdert of hernoemt niets                                                                                                                                                                                                                                                                                                                                                        | BT-K01     |
| K-K7 | **Grens op de kost van voorstellen** (KB-11): 3 voorstellen per dag, een budgetlimiet per maand met een melding, of beide | Beide: 3 per dag, en een maandbudget per klant van ongeveer 2× het verwachte gebruik van die klant (bv. ~$110 voor klant K bij 3 voorstellen per werkdag, ~$160 voor klant G bij 1 per werkdag; ADR-0012). Vóór elke aanvraag telt de app de geschatte kost van die aanvraag mee; zou het budget overschreden worden, dan meldt B10 "Het budget voor automatisch plannen is deze maand op. Neem contact op met Jurgen." | BT-K13     |

### Open vragen (met advies; geen enkele blokkeert stap 1)

| #     | Vraag                                                                                                                               | Voor                | Advies of huidige aanname                                                                                                                                                                                                                                                                                                                                                                                                        | Nodig vóór     |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| OV-K1 | **Kalender V41 en V42**: wat mag de dienst per maand kosten, en gaat de klant akkoord met de doorgifte van adressen (zonder namen)? | Klant               | Kost per maand volgens ADR-0012, kleine klant: rond $8, tot rond $56 bij 3 voorstellen per werkdag. Zonder maandbudget laat de app hoogstens ~$490 (K) of ~$2.000 (G) toe met Tour Planning (optie A), en ~$1.200 (K) of ~$4.800 (G) met de terugvaloptie B; bij G komen daar nog ritten van Routing v8 boven het gratis volume bij, aan een prijs die HERE nog moet bevestigen; met een maandbudget (K-K7) hoogstens dat budget | BT-K08         |
| OV-K2 | **EU-verwerking en bewaren** bij HERE (of TomTom): bevestigd, en hoe lang mogen plaatsen en reistijden bewaard worden?              | Jurgen, leverancier | Navragen; bepaalt KB-01 en de termijn in `geo_expires_at` en de cache                                                                                                                                                                                                                                                                                                                                                            | BT-K08         |
| OV-K3 | Wat is het **gewone startuur** van de techniekers? Mag een nieuwe technieker dat meteen krijgen?                                    | Klant               | Nu: geen standaard (AO-K3). Kent de klant één gewoon uur (bv. 07:30), dan wordt dat de standaard                                                                                                                                                                                                                                                                                                                                 | BT-K03         |
| OV-K4 | **V27**: vaste werkuren en middagpauze? Hoe weet kantoor wie met verlof is?                                                         | Klant               | Nu: enkel startuur en einduur per voorstel (A37, AO-K7, AO-K9). Best beantwoord vóór stap 3                                                                                                                                                                                                                                                                                                                                      | BT-K12         |
| OV-K5 | Is **17:00** een goed standaard einduur bij een voorstel, en volstaat **7 dagen** als langste periode (V38)?                        | Klant               | Ja als aanname (AO-K6, AO-K9)                                                                                                                                                                                                                                                                                                                                                                                                    | BT-K13         |
| OV-K6 | **V39**: wil de technieker op zijn gsm zijn vertrekuur en rijtijden zien?                                                           | Klant               | Nu niet (A24). Kan later in T1 als regel "vertrek 07:50" zonder nieuw scherm                                                                                                                                                                                                                                                                                                                                                     | -              |
| OV-K7 | **Kalender V47 en V50**: klopt het model "uur van een taak = aankomstuur" en "eerst een voorstel, pas aanvaarden verandert"?        | Jurgen              | Het ontwerp volgt beide (A25, A30). Een ander antwoord op kalender V47 verandert de rekenregels, niet de schermen                                                                                                                                                                                                                                                                                                                | BT-K04         |
| OV-K8 | Mogen voorstellen 30 dagen bewaard worden (AO-K11), en voorbije dagen zonder reistijd getoond worden (AO-K8)?                       | Jurgen              | Ja als aanname; korter bewaren kan altijd                                                                                                                                                                                                                                                                                                                                                                                        | BT-K09, BT-K11 |

Verder blijven de vragen uit de analyse open die het ontwerp niet veranderen: V30 (dringendheid), V31 (vaardigheden),
V36 (meldingen), kalender V40 (onvolledige adressen), kalender V43 (AI-uitleg), kalender V44 (vorige uur zien),
kalender V45 en V46 (huidige werkwijze, rijtijd per dag), kalender V48 (uur bij een nieuwe taak), kalender V51 (zie
K-K6).

---

## 12. Niet in dit ontwerp

Zoals de analyse ("Niet in scope"): geen live locatie of GPS, geen automatisch bijsturen tijdens de dag, geen melding
aan technieker of eindklant, geen kalender op de gsm van de technieker, geen kaart met de route, geen vaardigheden of
dringendheid in de planning, geen tijdvensters, geen scherm met de geschiedenis van verplaatsingen, geen koppeling met
Google- of Outlook-agenda.
