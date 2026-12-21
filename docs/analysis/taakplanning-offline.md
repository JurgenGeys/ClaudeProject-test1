# Epic: Offline raadplegen, oppikken en afmelden (wijziging 2)

|                  |                                                                                                                                                                                                                                                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp**    | taakplanning, wijziging 2: offline raadplegen, oppikken en afmelden door de technieker                                                                                                                                                                                 |
| **Status**       | Wacht op goedkeuring door Jurgen via de merge van pull request #239. Nog niet gebouwd: alle stories staan op Gepland (issue #250).                                                                                                                                     |
| **Bronnen**      | Wijziging van Jurgen, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-offline.txt`); antwoorden van Jurgen op de offline-vragen, 21/12/2026 16:25, 16:29 en 19:39 (`docs/input/taakplanning/2026-12-21-antwoorden-offline.txt`, verder "antwoorden offline") |
| **Issues**       | Klantvragen: #238. Bouwen: #250.                                                                                                                                                                                                                                       |
| **Basisanalyse** | [taakplanning.md](taakplanning.md): context, huidig proces, de stories US-01 tot US-14 en alles wat niet enkel over offline gaat                                                                                                                                       |
| **Datum**        | 21/12/2026 (offline 3.6; inhoud offline 3.0 tot 3.5)                                                                                                                                                                                                                   |

## Leeswijzer

Dit bestand bundelt alles wat bij wijziging 2 hoort, zodat u alle stories van deze wijziging samen kunt lezen. De tekst is uit [taakplanning.md](taakplanning.md) **ongewijzigd** hierheen verplaatst; de nummering van de hoofdstukken (5 tot 14) en alle verwijzingen zoals "hoofdstuk 8" of "KO-5" blijven die van de basisanalyse. Voor het bestaande werk (US-01 tot US-14) verandert niets, behalve wat onder "Wijzigingen aan bestaande stories" staat.

**Wat de klant krijgt, in gewone taal**

De technieker kan zijn taken van vandaag ook bekijken als hij geen internet heeft, bijvoorbeeld in een betonnen gebouw. Hij ziet dan dezelfde gegevens als anders: klant, adres, telefoonnummer en instructies. Bovenaan staat in tekst dat hij offline is en van wanneer de gegevens zijn, met een waarschuwing als ze niet van vandaag zijn. Zonder internet kan hij ook een taak oppikken en afmelden met uren en notities: de gsm bewaart dat en stuurt het door zodra er weer verbinding is, in de juiste volgorde. Hij ziet altijd wat nog niet doorgestuurd is en of kantoor het aanvaard heeft. De server beslist of een doorgestuurde handeling nog past: heeft kantoor de taak intussen aan een collega gegeven, teruggezet of geannuleerd, dan gaan de uren niet verloren, want kantoor ziet de afmelding en beslist. Voor de privacy staan er enkel taken van vandaag op de gsm, hoogstens 7 dagen, per account gescheiden, en alles wordt gewist bij uitloggen; een ander account kan zich op dezelfde gsm pas aanmelden na uitloggen. Op een iPhone moet de toepassing op het beginscherm staan om offline te werken; er komt geen app in de App Store of Play Store. Kantoor zelf werkt niet offline, en foto's en kaarten offline horen er niet bij. Alle stories staan op Gepland (issue #250) tot ze gebouwd zijn.

**Stories van deze epic**

| Story                                                                                                   | Titel                                                       | Prioriteit | Status  |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------- | ------- |
| [US-40](#us-40-mijn-taken-van-vandaag-raadplegen-zonder-internetverbinding-must-nieuw)                  | Mijn taken van vandaag raadplegen zonder internetverbinding | Must       | Gepland |
| [US-41](#us-41-bewaarde-gegevens-bijwerken-zodra-er-verbinding-is-must-nieuw)                           | Bewaarde gegevens bijwerken zodra er verbinding is          | Must       | Gepland |
| [US-42](#us-42-zien-dat-ik-offline-ben-en-hoe-oud-de-gegevens-zijn-must-nieuw)                          | Zien dat ik offline ben en hoe oud de gegevens zijn         | Must       | Gepland |
| [US-43](#us-43-bewaarde-gegevens-beperken-en-wissen-must-nieuw)                                         | Bewaarde gegevens beperken en wissen                        | Must       | Gepland |
| [US-44](#us-44-taak-afmelden-zonder-internetverbinding-must-nieuw-gewijzigd-in-versie-31)               | Taak afmelden zonder internetverbinding                     | Must       | Gepland |
| [US-45](#us-45-taak-oppikken-zonder-internetverbinding-must-nieuw-gewijzigd-in-versie-31)               | Taak oppikken zonder internetverbinding                     | Must       | Gepland |
| [US-46](#us-46-conflicten-bij-het-doorsturen-van-offline-handelingen-must-nieuw-gewijzigd-in-versie-31) | Conflicten bij het doorsturen van offline handelingen       | Must       | Gepland |
| [US-47](#us-47-kantoor-ziet-wat-offline-gebeurde-must-nieuw-gewijzigd-in-versie-31)                     | Kantoor ziet wat offline gebeurde                           | Must       | Gepland |
| [US-48](#us-48-de-toepassing-als-app-op-het-beginscherm-zetten-must-nieuw-gewijzigd-in-versie-31-en-34) | De toepassing als app op het beginscherm zetten             | Must       | Gepland |
| [US-49](#us-49-zien-wat-nog-niet-doorgestuurd-is-must-nieuw-in-versie-31)                               | Zien wat nog niet doorgestuurd is                           | Must       | Gepland |

Gewijzigde bestaande stories (US-03, US-05, US-08 en US-11): zie [Wijzigingen aan bestaande stories](#wijzigingen-aan-bestaande-stories).

## Wijzigingslog

Dit log omvat offline 3.0–3.6. Details van offline 3.0 tot 3.5, letterlijk uit het wijzigingslog van [taakplanning.md](taakplanning.md). Offline 3.6 (de verplaatsing naar dit bestand) staat onderaan. De versies hebben de prefix "offline", omdat de kalender- en de facturatie-epic dezelfde nummers 3, 3.1 enzovoort gebruiken.

| Versie      | Datum      | Wat veranderde                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Bron                                                                                                                            |
| ----------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| offline 3.0 | 21/12/2026 | **Offline raadplegen door de technieker.** Nieuw: US-40 tot US-48, A40 tot A47, V40 tot V55, hoofdstuk 13 (kwaliteits- en beveiligingseisen) en hoofdstuk 14 (aandachtspunten voor ontwerp). Gewijzigd: samenvatting, begrippen, knelpunten, to-be, rollen, US-03, US-05, US-08, US-11, gegevens, niet in scope. Geen stories vervallen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Jurgen, chat van 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-offline.txt`)                                        |
| offline 3.1 | 21/12/2026 | **Antwoorden van Jurgen op V41, V42, V43, V44, V45, V46 en V49** (en deels V40). **Offline oppikken en afmelden valt nu in scope**: US-44, US-45, US-46 en US-47 worden **Must** (waren Should/Could en voorwaardelijk); nieuw **US-49** (zien wat nog niet doorgestuurd is, Must); US-48 wordt **Should** (iPhone). Gewijzigd: US-05, US-08 (AC-4, toelichting), US-11, US-40 (AC-1, AC-4; AC-3 vervallen), US-41 (AC-2), US-42 (nieuw AC-5), US-43 (AC-1, AC-2; nieuw AC-7, AC-8), US-44 (AC-1, AC-5; nieuw AC-8), US-45 (AC-1), US-46 (AC-1 verfijnd; nieuw AC-5, AC-6, AC-7), US-47 (nieuw AC-4), US-48 (AC-2; nieuw AC-3), verwijzingen naar US-49 in US-44 AC-1 en US-45 AC-1, A40, A41, A43, A44, A46, A47; vervallen: A45. Nieuw: A48 tot A54, KO-12, KO-13, V56 tot V59. Gewijzigd: KO-1, KO-2, KO-3, KO-4, KO-7, KO-9. Bijgewerkt: samenvatting, begrippen, context, knelpunten, to-be, rollen, gegevens, koppelingen, niet in scope, hoofdstuk 12, 13 en 14.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Antwoorden offline, 21/12/2026 16:25, en bevestiging V45 om 16:29 (`docs/input/taakplanning/2026-12-21-antwoorden-offline.txt`) |
| offline 3.2 | 21/12/2026 | **Na review van PR #239.** (1) Bronnen: Jurgens antwoorden letterlijk geciteerd uit het inputbestand; parafrases niet meer tussen aanhalingstekens; zinnen die Jurgen niet schreef, niet meer aan hem toegeschreven (US-46, US-49 nu "afgeleid", grond KO-7). (2) "Verwijderd" geschrapt: de toepassing kan een taak enkel annuleren (ontwerp, `cancelTask`, BT-12); V59 en A54 intern beantwoord. (3) Harde bovengrens voor nog niet doorgestuurde handelingen: hoogstens 7 dagen op het toestel, maximumleeftijd en replaybescherming op de server (A49 herschreven; US-43 AC-2, US-44 AC-8 gewijzigd; nieuw US-46 AC-8, AC-9; V51 beantwoord met aanname). (4) Uitgeschakeld account: één regel voorgesteld en V50 blokkerend gemaakt (US-08 AC-4, US-43 AC-3, US-46 AC-3 en A49 afgestemd). (5) Tijdstip van de gsm niet vertrouwd (A50, nieuw US-46 AC-10, KO-3 restrisico). (6) KO-5 en KO-12: technieker = gebruiker van de sessie, idempotentiesleutel per handeling. (7) KO-4, US-43 AC-6 en hoofdstuk 8 per account geformuleerd (V57). (8) Toetsbaar: US-42 AC-2 met grens "niet van vandaag" (AC-5 daarin opgenomen en vervallen), US-44 AC-8 met drempel 24 uur (A55, nieuw). (9) V52 en V53 gemotiveerd als niet blokkerend; V58 gesplitst in V58a (blokkerend) en V58b. (10) Klein: volgorde US-44 AC-8, status Geannuleerd en relatie geweigerde afmeldingen in hoofdstuk 8, A46 en V48 aangevuld (klant gewijzigd, teruggezet, oppikken), hoofdstuk 14 punt 1 voorwaardelijk. (11) Verder gewijzigd: US-44 AC-5 (uitleg bij "Toch uitloggen") en AC-7 (verwijzing naar US-46 AC-10), US-47 AC-2 (exportdatum volgens A50) en AC-4 (welke geweigerde afmeldingen), US-49 AC-6 (hoogstens 7 dagen) en nieuw US-49 AC-7. | Review van PR #239 (via coördinator, 21/12/2026); ontwerp `docs/design/taakplanning.md`; antwoorden offline                     |
| offline 3.3 | 21/12/2026 | **Na herreview van v3.2 (4cdb940).** (1) Terugzetten = van Opgepikt naar Toegewezen (ontwerp `resetTask`, A21): opgenomen in A46 (1) en (2), V48, KO-5 (nieuw punt e) en US-46 AC-2 en AC-6; voor dit geval zeggen ze nu hetzelfde: afmelding niet automatisch aanvaard, kantoor beslist. (2) Marge van 5 minuten voor de klok van de gsm: nieuwe aanname A56, verwerkt in A50, KO-5 en US-46 AC-10; nieuw US-46 AC-11 (afmelding na een oppikking die om het tijdstip geweigerd werd). (3) Klein: BT-12 wordt BT-14b in A54, V59 en US-46; US-49 AC-7 verwijst naar A55; bron van A55 is "afgeleid"; V57 en V58a zonder verwijzingen naar A48 en A52, met een uitleg in gewone taal; US-49 AC-6 en AC-7, US-47 AC-2 en AC-4 en US-44 AC-5 en AC-7 aangevuld in het log van 3.2.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Herreview van PR #239 (via coördinator, 21/12/2026); ontwerp `docs/design/taakplanning.md`                                      |
| offline 3.4 | 21/12/2026 | **Antwoorden van Jurgen op V48, V50, V57 en V58a: geen blokkerende vragen meer.** (1) V48 "Akkoord": A46 wordt een **beslissing**; US-46 (bron, AC-1, AC-2), US-47 AC-4, rollen (vervanging) en hoofdstuk 12 bijgewerkt. (2) V50 "Akkoord": de regel voor een uitgeschakeld account is **beslist**; US-08 AC-4, US-43 AC-3, US-46 AC-3, A43 en niet in scope bijgewerkt. (3) V57: **geen automatisch afmelden** na een tijd zonder gebruik; harde regel: aanmelden met een ander account kan enkel na uitloggen, en uitloggen wist alle lokale gegevens (Must-criterium in US-43 AC-7, herschreven); vergeten uit te loggen is een **aanvaard restrisico** (A51 herschreven, KO-4, US-43 AC-6, rollen, hoofdstuk 8, hoofdstuk 14 punt 12). (4) V58a: **geen app in de App Store of Play Store**; de webtoepassing op het beginscherm, op een iPhone **verplicht** om offline te werken. US-48 wordt **Must** (was Should; bron, AC-3 gewijzigd, nieuw AC-4); A47 bevestigd, A52 herschreven; KO-9, begrippen, niet in scope en hoofdstuk 14 (punt 1 en 13) bijgewerkt. Geen nieuwe nummers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Antwoorden offline, aanvulling 21/12/2026 19:39 (`docs/input/taakplanning/2026-12-21-antwoorden-offline.txt`)                   |
| offline 3.5 | 21/12/2026 | **Omgezet naar het formaat van de AC-controle (`scripts/ci/ac-coverage.mts`, issue #250).** Alleen de vorm veranderde, de inhoud niet. Criteria hebben het id in de vorm `**US-xx AC-n:**`; de ids van US-01 tot US-14 zijn die van versie 2.1. US-40 tot US-49 staan op Gepland (issue #250), US-08 AC-4 ook (`Gepland #250`). Vervallen: US-40 AC-3 en US-42 AC-5, met datum 21/12/2026 (ze vervielen inhoudelijk in versie 3.1 en 3.2). Geen enkel bestaand criterium kreeg een andere tekst.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| offline 3.6 | 21/12/2026 | **Eigen epic-bestand.** Alles wat enkel over wijziging 2 (offline) gaat, is letterlijk en ongewijzigd uit `taakplanning.md` naar dit bestand verplaatst: proces, rechten, US-40 tot US-49, gegevens, GDPR op de gsm, koppelingen, niet in scope, aannames, vragen, KO-1 tot KO-13 en aandachtspunten voor ontwerp. Nieuw: leeswijzer en de sectie "Wijzigingen aan bestaande stories". Geen story, criterium, aanname of vraag veranderde van nummer of inhoud.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Opdracht van Jurgen, 21/12/2026 (PR #239)                                                                                       |

**Nummering bij offline.** Een parallelle wijziging ("kalenderplanning", op een andere branch) voegt ook
nieuwe stories, aannames en vragen toe. Om botsingen te vermijden beginnen de nieuwe nummers van deze wijziging
bij **US-40**, **A40** en **V40**. De nummers US-15 tot US-39, A23 tot A39 en V25 tot V39 zijn hier bewust niet gebruikt.
De versienummers van deze wijziging dragen de prefix "offline" (offline 3.0 tot 3.6); die van de kalender de prefix "kalender".
_Offline 3.1 tot 3.3_ gebruiken bovendien **US-49**, **A48 tot A56**, **KO-12 en KO-13** en **V56 tot V59** (V58 gesplitst in V58a en V58b). Bij het samenvoegen met andere branches
moeten ook deze nummers op botsingen gecontroleerd worden.

---

## 5. Gewenst proces (to-be): offline raadplegen en handelen

_Opmerking bij versie 3:_ het ontwerp voegde met Jurgens goedkeuring een zesde status **Geannuleerd** toe (ontwerp, voorstel P2).
Die status komt hieronder terug, omdat een annulering terwijl de technieker offline is een van de gevallen is waar de gsm verouderde gegevens toont.

### Offline raadplegen en handelen (_nieuw in versie 3, gewijzigd in versie 3.1_)

Bronnen: wijziging van Jurgen, 21/12/2026: "ik wil dat de technieker ook offline zijn taken kan raadplegen. De app-versie moet dus de data lokaal kunnen bewaren en syncroniseren wanneer er connectie is." Antwoorden van Jurgen, 21/12/2026 16:25 (antwoorden offline): "Ook oppikken en afmelden" (V41, op de vraag of dat zonder verbinding moet kunnen, met later doorsturen); "Enkel vandaag; we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)" (V42).

We onderscheiden twee dingen, die nu **allebei in scope** zijn:

- **(a) Offline raadplegen**: de technieker bekijkt zonder verbinding zijn taken van vandaag en hun details (US-40 tot US-43, Must).
- **(b) Offline handelen** (_gewijzigd in versie 3.1_): de technieker pikt zonder verbinding een taak op of meldt ze af met uren en notities; de gsm bewaart dat als "nog niet doorgestuurd" en stuurt het door zodra er verbinding is (US-44 tot US-47 en US-49, Must). ~~Voorstel voor de eerste stap: enkel (a) (A45).~~ _Vervallen in versie 3.1_ door het antwoord op V41.

| #   | Stap                                                                                                                                                                                                                                               | Wie                    | Bron                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------- |
| 1   | De technieker opent Mijn taken met verbinding; de gsm bewaart zijn taken van vandaag (en zijn opgepikte taken) met de gegevens die nodig zijn voor het werk                                                                                        | Technieker, toepassing | V42, V43 (antwoorden offline); A40, A41                 |
| 2   | Kantoor wijzigt, herplant, geeft een taak aan een collega, zet ze terug of annuleert ze; de gsm weet dat nog niet zolang hij offline is                                                                                                            | Backoffice             | Afgeleid (A42); annuleren: ontwerp (A54)                |
| 3   | Zonder verbinding opent de technieker Mijn taken en de details; hij ziet dat hij offline is en van wanneer de gegevens zijn                                                                                                                        | Technieker             | Wijziging 21/12; A42                                    |
| 4   | Zonder verbinding pikt hij een taak op of meldt ze af; de gsm bewaart dat en toont het als "nog niet doorgestuurd"                                                                                                                                 | Technieker             | V41 (antwoorden offline)                                |
| 5   | Zodra er verbinding is (en de toepassing open is, A52), stuurt de gsm de handelingen in volgorde door; **de server beslist** of ze nog passen (ook: niet ouder dan 7 dagen, niet van vóór een nieuwe aanmelding, niet al verwerkt, account actief) | Toepassing (server)    | V41 (antwoorden offline); regels: V48, A46, A49, KO-5   |
| 6   | Past een handeling niet meer (taak intussen aan een collega gegeven, teruggezet of geannuleerd), dan ziet de technieker dat, en ziet kantoor de ingevulde uren en notities                                                                         | Toepassing, backoffice | Afgeleid (KO-7); A46                                    |
| 7   | Daarna haalt de gsm de nieuwste stand op; taken die niet meer van hem zijn, verdwijnen van de gsm                                                                                                                                                  | Toepassing             | Wijziging 21/12 ("syncroniseren")                       |
| 8   | Bij uitloggen, een verlopen sessie of een uitgeschakeld account worden de bewaarde gegevens gewist; nog niet doorgestuurde handelingen nooit zonder dat de technieker ze gezien heeft, en hoogstens 7 dagen bewaard                                | Toepassing             | V44, V45 (antwoorden offline); A43, A48, A49; V50; GDPR |

```mermaid
sequenceDiagram
    actor Te as Technieker
    participant G as Gsm (bewaarde kopie)
    participant S as Toepassing (server)
    actor B as Backoffice

    Te->>S: Mijn taken openen (met verbinding)
    S-->>G: Taken van vandaag en nodige gegevens bewaren, met tijdstip
    Note over Te,G: Geen verbinding (bv. betonnen gebouw)
    B->>S: Taak herplannen, aan collega geven, terugzetten of annuleren
    Te->>G: Mijn taken en taakdetail openen
    G-->>Te: Laatst bewaarde stand + "Offline, bijgewerkt om 07:45"
    Te->>G: Oppikken, later afmelden met uren en notities
    G-->>Te: "Nog niet doorgestuurd (2)"
    Note over G,S: Verbinding terug, toepassing open
    G->>S: Handelingen in volgorde doorsturen
    S->>S: Controle: technieker = sessie, eigen taak, status, versie,<br/>account actief, leeftijd, niet al verwerkt, tijdstip plausibel
    alt Handeling past
        S-->>G: Aanvaard
        G-->>Te: "Doorgestuurd"
    else Handeling past niet (aan collega, teruggezet, geannuleerd)
        S-->>G: Geweigerd, met reden
        G-->>Te: "Niet aanvaard: bel kantoor" (uren blijven zichtbaar)
        S-->>B: Geweigerde afmelding met uren en notities zichtbaar
    end
    G->>S: Nieuwste stand vragen
    S-->>G: Bijgewerkte eigen taken van vandaag
```

**De server beslist** of een doorgestuurde handeling nog past; de gsm beslist nooit zelf (KO-5).

```mermaid
flowchart LR
    A[Technieker pikt op of meldt af<br/>zonder verbinding] --> B[Gsm bewaart:<br/>nog niet doorgestuurd]
    B -->|verbinding terug| C{Server controleert:<br/>eigen taak, status, versie,<br/>account actief, sessie geldig,<br/>leeftijd, replay, tijdstip}
    C -->|past, of enkel datum/adres/<br/>instructies/klant gewijzigd A46| D[Aanvaard, met tijdstip op gsm<br/>en tijdstip van ontvangst]
    C -->|aan collega gegeven, teruggezet<br/>of geannuleerd| E[Geweigerd volgens regel V48;<br/>uren en notities gaan niet stil verloren]
    C -->|account uitgeschakeld, te oud,<br/>vorige aanmelding, al verwerkt| H[Niet aanvaard, niets bewaard;<br/>gsm toont wat niet doorging V50, A49]
    D --> F[Kantoor ziet de taak als<br/>Opgepikt of Afgewerkt]
    E --> G[Technieker en kantoor zien<br/>wat er gebeurde; kantoor beslist]
```

## 6. Rollen en rechten: offline

| Actie                                                                                         | Backoffice-medewerker (en zaakvoerder)     | Technieker                                                                                                                                 |
| --------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| _Nieuw in versie 3:_ eigen taken raadplegen zonder internetverbinding                         | Nee: de backoffice werkt online (A44)      | Ja, enkel de eigen taken van vandaag die op zijn gsm bewaard zijn (US-40, A40)                                                             |
| _Gewijzigd in versie 3.1:_ taak oppikken of afmelden zonder internetverbinding                | Nee                                        | Ja, enkel eigen taken, met dezelfde regels als online; de server beslist bij het doorsturen (US-44, US-45, US-46; V41, antwoorden offline) |
| _Nieuw in versie 3.1:_ eigen nog niet doorgestuurde handelingen zien                          | Nee: kantoor ziet ze pas na het doorsturen | Ja, enkel de eigen (US-49)                                                                                                                 |
| _Nieuw in versie 3.1:_ geweigerde offline handelingen (met uren en notities) zien en opvolgen | Ja (US-47 AC-4)                            | Enkel de eigen, lezen (US-44 AC-4)                                                                                                         |

**Rechten blijven op de server** (_nieuw in versie 3_): wat op de gsm bewaard staat, is een kopie om te lezen. Elke
handeling die de gsm doorstuurt, wordt door de server opnieuw gecontroleerd met dezelfde regels als online (rol,
eigen taak, status, account actief, sessie niet ouder dan 7 dagen volgens ADR-0008). _Versie 3.2:_ de technieker achter
een handeling is altijd de aangemelde gebruiker van de sessie die ze doorstuurt, nooit een waarde die de gsm meestuurt;
een handeling van een uitgeschakeld account wordt nooit aanvaard (V50). Zie hoofdstuk 13 (KO-5, KO-12).

### Vervanging bij afwezigheid

- _Nieuw in versie 3:_ geeft de backoffice een taak aan een collega terwijl de eerste technieker offline is, dan ziet
  die eerste technieker de taak nog op zijn gsm tot zijn volgende synchronisatie, en de collega pas na zijn eigen
  synchronisatie (US-41). Wat er met zijn offline handelingen gebeurt, is beslist (A46, V48); of kantoor in zo'n geval ook moet bellen, is een vraag aan de klant (V55).
- _Nieuw in versie 3.1:_ heeft een technieker die ziek wordt of uitvalt nog **niet doorgestuurde handelingen** op zijn gsm,
  dan weet kantoor daar niets van tot die gsm weer verbinding heeft en de toepassing open is (A52). Geeft kantoor zijn
  taak intussen aan een collega, dan wordt zijn latere afmelding geweigerd en ziet kantoor de uren (US-46 AC-6). Een
  collega kan de handelingen niet doorsturen in zijn plaats (US-43 AC-7). Blijft de gsm langer dan 7 dagen offline, dan
  worden de handelingen niet meer aanvaard en moeten de uren manueel doorgegeven worden (A49).
- _Nieuw in versie 3.1, gewijzigd in versie 3.4:_ op een **gedeeld toestel** meldt elke technieker zich met zijn eigen account aan.
  Aanmelden met een ander account kan enkel na uitloggen, en uitloggen wist alle lokale gegevens (US-43 AC-7; V57: "Je kan
  niet in de app inloggen met een nieuwe account zonder dat de app eerst uitlogt."). Er komt geen automatisch afmelden na een
  tijd zonder gebruik. Vergeet iemand uit te loggen, dan werkt de volgende gebruiker onder het account van de vorige: een
  **aanvaard restrisico** (A51, KO-4).

## 7. User stories (US-40 tot US-49)

_Versie 3:_ de stories voor offline werken hebben nummer **US-40 tot US-48**; versie 3.1 voegt **US-49** toe (zie de nummering in het wijzigingslog).
Een criterium dat in versie 3.1 vervalt, houdt zijn id (doorstreept), zodat verwijzingen blijven kloppen.
Acceptatiecriteria hebben een id (`US-xx AC-n`), voor US-01 tot US-14 sinds versie 2.1. Een criterium dat in versie 3
bij een oudere story bijkomt (US-08 AC-4), krijgt het volgende vrije nummer en staat op Gepland (issue #250) tot het gebouwd is;
de nieuwe stories US-40 tot US-49 staan op Gepland (issue #250). **Geen enkele story vervalt** in versie 3.

| Story | Wat in versie 3 (en 3.1)                                           | Prioriteit                                     |
| ----- | ------------------------------------------------------------------ | ---------------------------------------------- |
| US-03 | Gewijzigd: verwijzing naar offline raadplegen                      | Must (ongewijzigd)                             |
| US-05 | Gewijzigd (3.1): ook zonder verbinding, via US-44                  | Must (ongewijzigd)                             |
| US-08 | Gewijzigd: AC-4, bewaarde gegevens wissen bij uitschakelen         | Must (ongewijzigd)                             |
| US-11 | Gewijzigd (3.1): ook zonder verbinding, via US-45                  | Must (ongewijzigd)                             |
| US-40 | Nieuw: mijn taken van vandaag raadplegen zonder internetverbinding | Must                                           |
| US-41 | Nieuw: bewaarde gegevens bijwerken zodra er verbinding is          | Must                                           |
| US-42 | Nieuw: zien dat ik offline ben en hoe oud de gegevens zijn         | Must                                           |
| US-43 | Nieuw: bewaarde gegevens beperken en wissen                        | Must                                           |
| US-44 | Nieuw: taak afmelden zonder internetverbinding                     | **Must** (3.1; was Should, enkel als V41 = ja) |
| US-45 | Nieuw: taak oppikken zonder internetverbinding                     | **Must** (3.1; was Could, enkel als V41 = ja)  |
| US-46 | Nieuw: conflicten bij het doorsturen van offline handelingen       | **Must** (3.1; was Should)                     |
| US-47 | Nieuw: kantoor ziet wat offline gebeurde                           | **Must** (3.1; was Should)                     |
| US-48 | Nieuw: de toepassing als app op het beginscherm zetten             | **Must** (3.4; was Should in 3.1, Could in 3)  |
| US-49 | Nieuw in 3.1: zien wat nog niet doorgestuurd is                    | Must                                           |

### Offline (_nieuw in versie 3_)

Bron van het geheel: wijziging van Jurgen, 21/12/2026 (`docs/input/taakplanning/2026-12-21-wijziging-offline.txt`).
US-40 tot US-43 horen bij **(a) offline raadplegen**. US-44 tot US-47 en US-49 horen bij **(b) offline handelen**
(_gewijzigd in versie 3.1_: gevraagd door Jurgen, antwoorden offline, bij V41). US-48 (de webtoepassing op het beginscherm)
is nodig om op een iPhone offline te werken (_gewijzigd in versie 3.4_, V58a).
De meldingen tussen aanhalingstekens zijn voorbeelden; de definitieve tekst kiest de designer.

### US-40 Mijn taken van vandaag raadplegen zonder internetverbinding (Must) _nieuw_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** mijn taken van vandaag en hun details ook zonder internetverbinding kunnen openen **zodat** ik weet wat ik waar en voor wie moet doen, ook als ik tijdelijk geen bereik heb (bv. in een betonnen gebouw).
Bron: wijziging 21/12/2026 ("offline zijn taken kan raadplegen", "data lokaal kunnen bewaren"). Welke taken: "Enkel vandaag" (Jurgen, antwoorden offline, bij V42), uitgewerkt in A40. Welke gegevens: "Alle gegevens die nodig zijn om het werk te kunnen uitvoeren" (Jurgen, antwoorden offline, bij V43), uitgewerkt in A41.

- **US-40 AC-1:** _(gewijzigd in versie 3.1)_
  **Gegeven** ik heb vandaag Mijn taken minstens één keer met verbinding geopend
  **Wanneer** ik zonder verbinding de toepassing op mijn gsm open
  **Dan** zie ik Mijn taken, tab "Te doen", met mijn taken met geplande datum vandaag (Toegewezen en Opgepikt) en mijn taken die al opgepikt zijn (A40), zoals ze waren bij de laatste synchronisatie, in dezelfde volgorde als online.
- **US-40 AC-2:**
  **Gegeven** ik ben offline en mijn taken zijn bewaard
  **Wanneer** ik een taak open
  **Dan** zie ik dezelfde gegevens als online in het taakdetail: taaknummer, status, klantnaam, soort werk, datum en startuur, geschatte duur, adres, telefoon, opmerkingen van de klant en de volledige instructies (A41).
- **US-40 AC-3 (Vervallen 21/12/2026):** ~~Offline zie ik dat oppikken en afmelden pas kan met verbinding.~~ _Vervallen in versie 3.1:_ oppikken en afmelden kunnen nu offline (V41, antwoorden offline); zie US-44 AC-1 en US-45 AC-1. Wat blijft: een knop die offline niet werkt, mislukt nooit stil (KO-8).
- **US-40 AC-4:** _(gewijzigd in versie 3.1)_
  **Gegeven** ik ben offline
  **Wanneer** ik iets open dat niet op mijn gsm bewaard is (bv. de tab "Afgewerkt", een taak voor morgen of later (A40), of een taak die na mijn laatste synchronisatie toegewezen werd)
  **Dan** zie ik een melding van de toepassing dat dit niet beschikbaar is zonder verbinding, en geen foutpagina van de browser.
- **US-40 AC-5:**
  **Gegeven** er is op deze gsm nog niets bewaard (bv. de eerste keer na aanmelden is de verbinding meteen weg)
  **Wanneer** ik offline Mijn taken open
  **Dan** zie ik dat er nog geen taken op dit toestel staan en dat ik de toepassing eens met verbinding moet openen.
- **US-40 AC-6:**
  **Gegeven** ik ben offline in een taakdetail
  **Wanneer** ik op het telefoonnummer of het adres tik
  **Dan** opent, zoals online, de bel-app of de kaarten-app van mijn gsm. Of de kaarten-app zonder internet werkt, hangt af van die app en valt buiten de toepassing.
- **US-40 AC-7:**
  **Gegeven** ik gebruik een gsm
  **Wanneer** ik offline de lijst en het detail bekijk
  **Dan** is alles even leesbaar en bruikbaar als online, zonder in te zoomen (zoals US-03).

### US-41 Bewaarde gegevens bijwerken zodra er verbinding is (Must) _nieuw_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** dat mijn gsm de bewaarde taken vanzelf bijwerkt zodra er weer verbinding is **zodat** ik offline zo weinig mogelijk met verouderde gegevens werk.
Bron: wijziging 21/12/2026 ("syncroniseren wanneer er connectie is").

- **US-41 AC-1:**
  **Gegeven** ik heb taken op mijn gsm bewaard en was offline
  **Wanneer** mijn gsm weer verbinding heeft terwijl de toepassing open is
  **Dan** worden de bewaarde gegevens automatisch bijgewerkt, zonder dat ik iets moet doen, en verandert het tijdstip van de laatste synchronisatie (US-42).
- **US-41 AC-2:** _(gewijzigd in versie 3.1 en 3.2)_
  **Gegeven** kantoor heeft intussen een van mijn taken aan een collega gegeven, teruggezet naar Open of geannuleerd
  **Wanneer** mijn gsm synchroniseert (en er voor die taak niets meer door te sturen is; anders eerst US-46)
  **Dan** verdwijnt die taak, met de klantgegevens erbij, van mijn gsm en uit mijn lijst, zoals online.
- **US-41 AC-3:**
  **Gegeven** kantoor heeft de datum, het startuur, het adres of de instructies van een van mijn taken gewijzigd
  **Wanneer** mijn gsm synchroniseert
  **Dan** zie ik de nieuwe gegevens. Of de toepassing ook moet aanduiden wát er veranderde, is een vraag aan de klant (V47).
- **US-41 AC-4:**
  **Gegeven** ik heb verbinding
  **Wanneer** ik Mijn taken of een taak open
  **Dan** zie ik de stand van de server, niet een oudere bewaarde kopie: met verbinding gaat de server altijd voor.
- **US-41 AC-5:**
  **Gegeven** de synchronisatie mislukt (bv. zwak bereik)
  **Wanneer** ik verder werk
  **Dan** blijven de vorige bewaarde gegevens bruikbaar, verandert het tijdstip van de laatste synchronisatie niet, en probeert de toepassing het later opnieuw.

### US-42 Zien dat ik offline ben en hoe oud de gegevens zijn (Must) _nieuw_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** zien dat ik offline werk en van wanneer de gegevens zijn **zodat** ik niet naar een afspraak rijd die kantoor intussen verplaatst of geannuleerd heeft zonder het te weten.
Bron: afgeleid uit de wijziging van 21/12/2026 (A42). Wat precies tonen en vanaf wanneer waarschuwen: V47.

- **US-42 AC-1:**
  **Gegeven** ik ben offline
  **Wanneer** ik Mijn taken of een taak bekijk
  **Dan** zie ik bovenaan, in tekst en niet enkel met een kleur of icoon, dat ik offline ben en wanneer de gegevens laatst bijgewerkt zijn (bv. "Offline · bijgewerkt vandaag om 07:45").
- **US-42 AC-2:** _(gewijzigd in versie 3.2)_
  **Gegeven** de laatste geslaagde synchronisatie was **niet vandaag**, dat wil zeggen vóór 00:00 van de huidige kalenderdag (bv. gisteravond om 21:10)
  **Wanneer** ik offline Mijn taken of een taak bekijk
  **Dan** zie ik een duidelijke waarschuwing dat dit de taken van die vorige dag zijn en de gegevens mogelijk niet meer kloppen (bv. "Deze gegevens zijn van gisteren 21:10. Maak verbinding of bel kantoor."), met het kantoornummer als dat ingesteld is (zoals in het ontwerp).
  Bron van de grens: "Enkel vandaag" (V42, antwoorden offline). Wil de klant een strengere grens (bv. ouder dan enkele uren), dan past V47 dit aan.
- **US-42 AC-3:**
  **Gegeven** ik ben offline
  **Wanneer** de verbinding terugkomt en de synchronisatie lukt
  **Dan** verdwijnt de offline-melding; een schermlezer leest de verandering voor zonder dat de focus verspringt.
- **US-42 AC-4:**
  **Gegeven** ik heb verbinding en de gegevens zijn bijgewerkt
  **Wanneer** ik Mijn taken bekijk
  **Dan** zie ik geen offline-melding.
- **US-42 AC-5 (Vervallen 21/12/2026):** ~~(nieuw in versie 3.1) Waarschuwing als de laatste synchronisatie niet van vandaag is.~~ _Vervallen in versie 3.2:_ opgenomen in US-42 AC-2, dat nu de grens "niet vandaag" voluit noemt.

### US-43 Bewaarde gegevens beperken en wissen (Must) _nieuw_

**Status:** Gepland (issue #250).

**Als** zaakvoerder **wil ik** dat klantgegevens niet langer en niet op meer toestellen staan dan nodig **zodat** een verloren, gestolen of gedeelde gsm zo weinig mogelijk klantgegevens prijsgeeft.
Bron: GDPR (hoofdstuk 8, "Persoonsgegevens en GDPR"; `docs/tech-stack.md`: "persoonsgegevens enkel opslaan als het nodig is"), maximale sessieduur van 7 dagen (ADR-0008). _Gewijzigd in versie 3.1:_ Jurgen, antwoorden offline: "7 dagen is ruim voldoende; in principe is offline slechts kortstondig nodig" (V44) en "Al deze opties zijn mogelijk" (V46, eigen werkgsm, privégsm of gedeelde toestellen). Bij V45 vroeg Claude om 16:29 of de interpretatie klopte: geen extra maatregelen of procedure bij een verloren gsm, alleen het wissen bij uitloggen komt erbij. Jurgen antwoordde "Klopt".

- **US-43 AC-1:** _(gewijzigd in versie 3.1)_
  **Gegeven** ik ben technieker en er zijn taken op mijn gsm bewaard
  **Wanneer** ik uitlog
  **Dan** worden alle bewaarde taak- en klantgegevens van dit toestel gewist, en ziet wie daarna de gsm gebruikt er niets meer van, ook offline niet. Staan er nog niet doorgestuurde handelingen op de gsm, dan geldt eerst US-44 AC-5 (A48).
- **US-43 AC-2:** _(gewijzigd in versie 3.1 en 3.2)_
  **Gegeven** mijn aanmelding is meer dan 7 dagen geleden (ADR-0008; V44)
  **Wanneer** ik de toepassing open, met of zonder verbinding
  **Dan** kan ik de bewaarde gegevens niet meer openen en moet ik opnieuw aanmelden; de bewaarde taak- en klantgegevens worden gewist. Staan er nog niet doorgestuurde handelingen op de gsm, dan worden die **niet meer doorgestuurd** (ook niet na opnieuw aanmelden): ik zie eenmalig een lijst met wat niet doorgestuurd werd (taak, soort, uren, notitie, tijdstip), met de raad dit aan kantoor door te geven, en na mijn bevestiging wordt ook die lijst gewist (A49). Niets blijft langer dan 7 dagen op het toestel.
- **US-43 AC-3:** _(gewijzigd in versie 3.2; beslist in versie 3.4: "Akkoord" op V50)_
  **Gegeven** mijn account is uitgeschakeld (US-08 AC-4)
  **Wanneer** mijn gsm nog eens contact maakt met de toepassing
  **Dan** aanvaardt de server geen enkele handeling van mij (KO-5); staan er nog niet doorgestuurde handelingen op de gsm, dan zie ik eenmalig wat niet doorgestuurd werd (uren en notitie), zodat ik of kantoor het manueel kan doorgeven; daarna worden alle bewaarde gegevens gewist en zie ik het aanmeldscherm met de gewone melding voor een uitgeschakeld account.
- **US-43 AC-4:**
  **Gegeven** een taak is niet meer aan mij toegewezen of is geannuleerd
  **Wanneer** mijn gsm synchroniseert
  **Dan** verdwijnen de klantgegevens van die taak van mijn gsm (zoals US-41 AC-2).
- **US-43 AC-5:**
  **Gegeven** de toepassing bewaart gegevens op mijn gsm
  **Wanneer** iemand nagaat wat er op het toestel staat
  **Dan** staat er enkel wat Mijn taken (tab "Te doen") en de taakdetails tonen (A40, A41): geen taken of uren van collega's, geen klantenlijst, geen exports en geen wachtwoord.
- **US-43 AC-6:** _(gewijzigd in versie 3.2: per account geformuleerd; gewijzigd in versie 3.4)_
  **Gegeven** technieker A is op een gsm uitgelogd, en technieker B meldt zich op dezelfde gsm aan
  **Wanneer** B Mijn taken opent, met of zonder verbinding
  **Dan** ziet B enkel de taken van zijn eigen account, en niets van het account van A.
  _Beperking (aanvaard restrisico, versie 3.4):_ zolang A aangemeld blijft, ziet wie de gsm vasthoudt de gegevens van A en kan hij onder het account van A werken. Er komt geen automatisch afmelden na een tijd zonder gebruik (V57, A51, KO-4).
- **US-43 AC-7:** _(nieuw in versie 3.1, herschreven in versie 3.4; Must)_
  **Gegeven** technieker A is aangemeld op een gsm, met of zonder nog niet doorgestuurde handelingen
  **Wanneer** iemand zich op die gsm met een ander account wil aanmelden (bv. technieker B op een gedeelde gsm)
  **Dan** kan dat enkel nadat A uitgelogd is: zolang A aangemeld is, biedt de toepassing geen aanmelden met een ander account aan. Uitloggen wist alle lokale gegevens van A (AC-1; staan er nog niet doorgestuurde handelingen, dan eerst de waarschuwing van US-44 AC-5). De handelingen van het account van A worden nooit onder het account van B doorgestuurd of aan B getoond.
  Bron: Jurgen, V57: "Je kan niet in de app inloggen met een nieuwe account zonder dat de app eerst uitlogt." (antwoorden offline, 19:39); V46; KO-4, KO-5.
- **US-43 AC-8:** _(nieuw in versie 3.1)_
  **Gegeven** een technieker gebruikt zijn privégsm (V46, antwoorden offline)
  **Wanneer** hij de toepassing gebruikt, met of zonder verbinding
  **Dan** bewaart de toepassing op die gsm niets meer dan op een werkgsm (AC-5), vraagt ze geen toegang tot andere gegevens van de gsm (contacten, foto's, locatie) voor het offline werken, en gelden dezelfde wisregels (AC-1 tot AC-4). Zie KO-13.

### US-44 Taak afmelden zonder internetverbinding (Must) _nieuw, gewijzigd in versie 3.1_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** een opgepikte taak ook zonder verbinding kunnen afmelden met uren en notities **zodat** ik dat niet moet onthouden tot ik weer bereik heb.
Bron: Jurgen, 21/12/2026 16:25 (antwoorden offline, bij V41): op de vraag "Alleen raadplegen, of ook oppikken en afmelden zonder verbinding (later doorsturen)?" antwoordde hij "Ook oppikken en afmelden". _Gewijzigd in versie 3.1:_ van Should (enkel als V41 = ja) naar **Must**.

- **US-44 AC-1:**
  **Gegeven** een taak met status "Opgepikt" die aan mij is toegewezen, en ik ben offline
  **Wanneer** ik afmeld met uren en notities en bevestig
  **Dan** bewaart de gsm de afmelding, staat de taak in mijn lijst in tekst als "Afgemeld, nog niet doorgestuurd", telt ze mee in het overzicht van US-49, en gaat de afmelding niet verloren als ik de toepassing sluit of de gsm herstart.
- **US-44 AC-2:**
  **Gegeven** een afmelding die nog niet doorgestuurd is
  **Wanneer** de verbinding terugkomt
  **Dan** wordt ze automatisch doorgestuurd; aanvaardt de server ze, dan krijgt de taak status "Afgewerkt" en zie ik dat de afmelding verstuurd is.
- **US-44 AC-3:**
  **Gegeven** ik meld offline af
  **Wanneer** ik de uren of notities invul
  **Dan** gelden dezelfde regels als online (per kwartier, minstens 0u15, hoogstens 16u00, notitie hoogstens 2000 tekens), en controleert de server ze bij het doorsturen opnieuw.
- **US-44 AC-4:**
  **Gegeven** de server weigert de afmelding bij het doorsturen (US-46)
  **Wanneer** ik de taak open
  **Dan** zie ik waarom, blijven mijn ingevulde uren en notities zichtbaar, en krijg ik de raad kantoor te bellen. Niets verdwijnt stil.
- **US-44 AC-5:** _(gewijzigd in versie 3.1)_
  **Gegeven** er staan nog niet doorgestuurde handelingen (oppikken of afmelden) op mijn gsm
  **Wanneer** ik wil uitloggen
  **Dan** probeert de toepassing ze eerst door te sturen. Lukt dat niet (geen verbinding), dan zie ik welke handelingen nog niet doorgestuurd zijn (taak, soort, uren, notitie) en kies ik: **"Aangemeld blijven"** (standaard; ze worden later doorgestuurd) of **"Toch uitloggen"**, met een tweede bevestiging dat die handelingen dan niet doorgestuurd worden en ik ze zelf aan kantoor moet doorgeven. Pas daarna wordt alles gewist (A48, V52). Niets verdwijnt dus zonder dat ik het gezien en bevestigd heb (KO-7). _"Aangemeld blijven" is een voorstel dat Jurgen moet bevestigen (V52), omdat V45 vastlegt dat uitloggen de lokale gegevens wist._
- **US-44 AC-6:**
  **Gegeven** een afmelding wordt door een zwakke verbinding twee keer doorgestuurd
  **Wanneer** de server ze ontvangt
  **Dan** is er maar één afmelding (zoals de bestaande "stille bevestiging" bij dubbel afmelden in het ontwerp).
- **US-44 AC-7:**
  **Gegeven** ik meld offline af
  **Wanneer** de afmelding later aanvaard wordt
  **Dan** worden zowel het tijdstip van afmelden op mijn gsm als het tijdstip van ontvangst door de server bewaard (US-47), na de controle van US-46 AC-10.
- **US-44 AC-8:** _(nieuw in versie 3.1, gewijzigd in versie 3.2)_
  **Gegeven** er staan nog niet doorgestuurde handelingen op mijn gsm en mijn aanmelding verloopt **binnen 24 uur** (7 dagen na het aanmelden, ADR-0008; drempel: A55)
  **Wanneer** ik de toepassing open of bekijk
  **Dan** zie ik bovenaan een waarschuwing met het tijdstip waarop de aanmelding verloopt (bv. "Je aanmelding verloopt morgen om 08:12. Maak vóór dan verbinding, anders worden 2 handelingen niet doorgestuurd."). Verloopt de aanmelding toch, dan geldt US-43 AC-2 (A49).

### US-45 Taak oppikken zonder internetverbinding (Must) _nieuw, gewijzigd in versie 3.1_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** een taak ook zonder verbinding kunnen oppikken **zodat** ik ze daarna ook offline kan afmelden.
Bron: Jurgen, 21/12/2026 16:25 (antwoorden offline, bij V41): "Ook oppikken en afmelden". _Gewijzigd in versie 3.1:_ van Could (enkel als V41 = ja) naar **Must**.

- **US-45 AC-1:**
  **Gegeven** een taak met status "Toegewezen" die aan mij is toegewezen, en ik ben offline
  **Wanneer** ik "Oppikken" kies en bevestig
  **Dan** staat de taak op mijn gsm als "Opgepikt, nog niet doorgestuurd", telt ze mee in het overzicht van US-49, en kan ik ze daarna ook offline afmelden (US-44).
- **US-45 AC-2:**
  **Gegeven** ik heb offline een taak opgepikt
  **Wanneer** kantoor de taak bekijkt voor mijn gsm gesynchroniseerd heeft
  **Dan** ziet kantoor de taak nog als "Toegewezen": kantoor weet dus niet dat ik onderweg ben.
- **US-45 AC-3:**
  **Gegeven** een offline oppikking en een offline afmelding van dezelfde taak
  **Wanneer** de gsm ze doorstuurt
  **Dan** gebeurt dat in de juiste volgorde (eerst oppikken, dan afmelden), elk met het tijdstip op de gsm.
- **US-45 AC-4:**
  **Gegeven** de server weigert de oppikking (US-46)
  **Wanneer** ik de taak open
  **Dan** zie ik waarom, en wordt een offline afmelding van die taak ook niet stil aanvaard of weggegooid (US-46).

### US-46 Conflicten bij het doorsturen van offline handelingen (Must) _nieuw, gewijzigd in versie 3.1_

**Status:** Gepland (issue #250).

**Als** technieker en als backoffice-medewerker **wil ik** dat de server beslist wat er gebeurt met een offline handeling die intussen niet meer past **zodat** er geen uren verloren gaan en niets stil overschreven wordt.
Bron: **afgeleid**, met KO-7 ("niets gaat stil verloren") als grond: nu oppikken en afmelden offline kunnen (V41, antwoorden offline), kan kantoor intussen dezelfde taak wijzigen. ~~Jurgen schreef zelf niets over conflicten. De regels zijn nog een vraag (V48, blokkerend).~~ _Beslist in versie 3.4:_ op de regel van A46 antwoordde Jurgen "Akkoord" (V48, antwoorden offline, 19:39). Een taak verwijderen kan in de toepassing niet; kantoor kan ze enkel annuleren (ontwerp `docs/design/taakplanning.md`, `cancelTask`, BT-14b; A54). Kantoor kan een opgepikte taak wel terugzetten naar Toegewezen (`resetTask`, bv. klant niet thuis, A21). _Gewijzigd in versie 3.1:_ van Should naar **Must**.

- **US-46 AC-1:** _(gewijzigd in versie 3.1 en 3.2)_
  **Gegeven** kantoor heeft een taak of haar klantgegevens gewijzigd, de taak teruggezet, aan een collega gegeven of geannuleerd terwijl ik ze offline oppikte of afmeldde
  **Wanneer** mijn gsm de handeling doorstuurt
  **Dan** beslist de server volgens de regel van A46 (beslist, V48; uitgewerkt per geval in AC-2, AC-5, AC-6 en AC-7). In elk geval gaan mijn ingevulde uren en notities niet stil verloren, en zie ik wat er met mijn handeling gebeurde.
- **US-46 AC-2:** _(gewijzigd in versie 3.2, 3.3 en 3.4)_
  **Gegeven** kantoor heeft enkel de datum, het startuur, het adres, de instructies of de klantgegevens (bv. telefoonnummer) gewijzigd, de taak is nog aan mij toegewezen, en bij een afmelding is de taak op de server nog **Opgepikt** (of wordt ze dat door mijn offline oppikking die net aanvaard werd)
  **Wanneer** mijn gsm een offline oppikking of afmelding doorstuurt
  **Dan** wordt de handeling aanvaard (A46 (1), beslist, V48), want het werk is gedaan of bezig; online geeft zo'n wijziging vandaag "Deze taak is intussen gewijzigd" (ontwerp, versiecontrole).
- **US-46 AC-3:** _(gewijzigd in versie 3.2; beslist in versie 3.4: "Akkoord" op V50)_
  **Gegeven** mijn account is intussen uitgeschakeld, of mijn sessie is ouder dan 7 dagen
  **Wanneer** mijn gsm een offline handeling doorstuurt
  **Dan** aanvaardt de server ze niet en bewaart hij er niets van (KO-5): ook geen geweigerde afmelding. Mijn gsm toont mij wat niet doorgestuurd werd (uren en notitie), zodat ik of kantoor het manueel kan doorgeven, en wist het daarna (US-43 AC-2, AC-3; A49).
- **US-46 AC-4:**
  **Gegeven** een doorgestuurde handeling
  **Wanneer** de server ze verwerkt
  **Dan** controleert hij dezelfde regels als online (rol, eigen taak, toegelaten statusovergang, actief account, geldige sessie, geldige invoer). Wat op de gsm staat, is nooit een beslissing.
- **US-46 AC-5:** _(nieuw in versie 3.1, gewijzigd in versie 3.2)_
  **Gegeven** kantoor heeft de taak aan een collega gegeven, teruggezet naar Open of geannuleerd terwijl ik ze offline oppikte
  **Wanneer** mijn gsm de oppikking doorstuurt
  **Dan** weigert de server ze (de taak is niet meer van mij of niet meer uit te voeren), zie ik bv. "Niet aanvaard: deze taak is intussen aan iemand anders gegeven. Bel kantoor." of "... is geannuleerd door kantoor.", en verdwijnt de taak daarna van mijn gsm (US-41 AC-2), tenzij ik ze ook al offline afmeldde (dan AC-6 of AC-7).
- **US-46 AC-6:** _(nieuw in versie 3.1, gewijzigd in versie 3.3)_
  **Gegeven** kantoor heeft de taak, terwijl ik ze offline afmeldde, aan een collega gegeven, teruggezet naar Open, of **teruggezet van Opgepikt naar Toegewezen** (bv. klant niet thuis; ook als de taak bij mij blijft, ontwerp `resetTask`, A21)
  **Wanneer** mijn gsm de afmelding doorstuurt
  **Dan** wordt de afmelding niet automatisch aanvaard (A46 (2), KO-5), want kantoor heeft intussen beslist dat het werk niet (zo) gebeurde; de server bewaart ze als **geweigerde afmelding** met mijn uren, notities en het tijdstip op mijn gsm, kantoor ziet ze bij de taak (US-47 AC-4) en beslist, en ik zie op mijn gsm dat ze niet aanvaard is, met mijn uren erbij, tot de volgende synchronisatie na de beslissing van kantoor.
- **US-46 AC-7:** _(nieuw in versie 3.1, gewijzigd in versie 3.2)_
  **Gegeven** kantoor heeft de taak geannuleerd terwijl ik ze offline oppikte en afmeldde (annuleren kan enkel zolang de taak op de server Open of Toegewezen staat, ontwerp `cancelTask`; dat is zo als mijn oppikking nog niet doorgestuurd is)
  **Wanneer** mijn gsm de handelingen doorstuurt
  **Dan** weigert de server ze; de afmelding met uren wordt, zoals in AC-6, als geweigerde afmelding bewaard en aan kantoor getoond, want er kan werk gedaan zijn dat gefactureerd moet worden.
- **US-46 AC-8:** _(nieuw in versie 3.2)_
  **Gegeven** een handeling die meer dan 7 dagen geleden op de gsm gedaan werd, of die gedaan werd vóór mijn huidige aanmelding (in een vorige sessie)
  **Wanneer** ze bij de server aankomt
  **Dan** aanvaardt de server ze niet en bewaart hij er niets van; de gsm toont wat niet doorgestuurd werd, zoals in US-43 AC-2 (A49).
- **US-46 AC-9:** _(nieuw in versie 3.2)_
  **Gegeven** een handeling die de server al verwerkt heeft (zelfde idempotentiesleutel, KO-12)
  **Wanneer** ze opnieuw aankomt (bv. na een onderbroken verbinding, of omdat iemand ze opnieuw afspeelt)
  **Dan** verandert er niets meer: de server geeft hetzelfde antwoord als de eerste keer en voert de handeling geen tweede keer uit (zoals US-44 AC-6).
- **US-46 AC-10:** _(nieuw in versie 3.2, gewijzigd in versie 3.3)_
  **Gegeven** een doorgestuurde handeling met het tijdstip dat mijn gsm opgaf
  **Wanneer** de server ze ontvangt
  **Dan** controleert hij, met een **marge van 5 minuten** voor een klok die wat voor- of achterloopt (A56), dat dit tijdstip niet later ligt dan het moment van ontvangst, niet vroeger dan mijn aanmelding, en bij een afmelding niet vroeger dan het oppikken. Klopt het niet, dan wordt de handeling niet automatisch aanvaard: een afmelding wordt als geweigerde afmelding aan kantoor getoond met de reden "tijdstip van de gsm onbetrouwbaar", een oppikking wordt geweigerd en ik zie waarom (A50).
- **US-46 AC-11:** _(nieuw in versie 3.3)_
  **Gegeven** mijn offline oppikking werd geweigerd omdat het tijdstip niet klopte (AC-10), en ik meldde dezelfde taak daarna ook offline af
  **Wanneer** de server de afmelding ontvangt
  **Dan** staat de taak op de server nog op Toegewezen, dus kan de afmelding niet aanvaard worden; ze wordt als geweigerde afmelding bewaard met de reden "oppikking niet aanvaard (tijdstip van de gsm onbetrouwbaar)", met mijn uren en notities, en kantoor beslist (US-47 AC-4). Mijn uren gaan dus niet verloren (KO-7), en ik zie op mijn gsm dat beide handelingen niet aanvaard zijn.

### US-47 Kantoor ziet wat offline gebeurde (Must) _nieuw, gewijzigd in versie 3.1_

**Status:** Gepland (issue #250).

**Als** backoffice-medewerker **wil ik** zien dat een taak offline opgepikt of afgemeld werd, en wanneer **zodat** ik de uren en de facturatie juist kan opvolgen.
Bron: afgeleid; uren dienen voor de facturatie (tweede gesprek, 23/11/2026). _Gewijzigd in versie 3.1:_ van Should naar **Must**, omdat offline handelen in scope is (V41, antwoorden offline) en kantoor de geweigerde afmeldingen moet zien (US-46).

- **US-47 AC-1:**
  **Gegeven** een taak die offline afgemeld werd
  **Wanneer** ik ze in het taakdetail open
  **Dan** zie ik in de tijdlijn dat de afmelding offline gebeurde, met het tijdstip op de gsm van de technieker en het tijdstip waarop de toepassing ze ontving.
- **US-47 AC-2:**
  **Gegeven** een taak die op 30/11 offline afgemeld werd en pas op 01/12 ontvangen
  **Wanneer** ik de afgewerkte taken van november exporteer
  **Dan** volgt de export de regel uit V53 (voorstel A50: de datum op de gsm, 30/11, als die de controle van US-46 AC-10 doorstond; de datum van ontvangst staat er ook bij).
- **US-47 AC-3:**
  **Gegeven** een offline handeling werd aanvaard of geweigerd
  **Wanneer** iemand achteraf het auditlogboek nakijkt (ADR-0007)
  **Dan** staat er een gebeurtenis met het tijdstip van ontvangst, met de aanduiding dat het om een offline handeling ging en het tijdstip dat de gsm opgaf, zonder extra persoonsgegevens.
- **US-47 AC-4:** _(nieuw in versie 3.1)_
  **Gegeven** een geweigerde offline afmelding (US-46 AC-6, AC-7 of AC-10; niet bij een uitgeschakeld account of een te oude handeling, US-46 AC-3 en AC-8)
  **Wanneer** ik het takenoverzicht of het taakdetail open
  **Dan** zie ik dat er een geweigerde afmelding is, van welke technieker, met zijn uren, notities en het tijdstip op zijn gsm, en kan ik ze verwerken: de uren overnemen bij de taak of ze afwijzen met een reden. Wat ik kies, staat in het auditlogboek. _(Versie 3.4: de regel ligt vast, kantoor beslist (A46, V48); hoe het verwerken er op het scherm uitziet, bepaalt het ontwerp, hoofdstuk 14 punt 5.)_

### US-48 De toepassing als app op het beginscherm zetten (Must) _nieuw, gewijzigd in versie 3.1 en 3.4_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** de toepassing als icoon op het beginscherm van mijn gsm zetten **zodat** ik ze snel open, ook zonder verbinding.
Bron: Jurgen spreekt van "de app-versie" (21/12/2026) en antwoordde op V49 "De app zou beide moeten kunnen ondersteunen" (antwoorden offline). _Gewijzigd in versie 3.1:_ van Could naar **Should**, omdat de toepassing ook iPhones moet ondersteunen (V49). Volgens het technisch vooronderzoek van 21/12/2026 kan Safari op een iPhone bewaarde gegevens wissen als de website een week niet gebruikt wordt, en is een app op het beginscherm de betrouwbaarste vorm (hoofdstuk 14, punt 1). _Gewijzigd in versie 3.4:_ op V58a antwoordde Jurgen "Geen echte app in de stores. Verplicht op beginscherm is ok." (antwoorden offline, 19:39). Het gaat dus om de **webtoepassing op het beginscherm**, niet om een app uit de App Store of Play Store. Omdat de plaatsing op het beginscherm op een iPhone nodig is om offline te werken, en offline werken Must is (US-40 tot US-47, US-49), wordt deze story **Must**. Op Android blijft het beginscherm aanbevolen, niet verplicht (A52).

- **US-48 AC-1:**
  **Gegeven** ik open de toepassing in de browser van mijn gsm
  **Wanneer** ik via de browser kies om ze op het beginscherm te zetten
  **Dan** staat er een icoon met de naam van de toepassing op mijn beginscherm, en opent de toepassing van daaruit zonder adresbalk.
- **US-48 AC-2:**
  **Gegeven** de toepassing staat op mijn beginscherm en ik ben offline
  **Wanneer** ik het icoon aantik
  **Dan** werkt het raadplegen zoals in US-40, en het oppikken en afmelden zoals in US-44 en US-45.
- **US-48 AC-3:** _(nieuw in versie 3.1, gewijzigd in versie 3.4)_
  **Gegeven** ik gebruik een iPhone en open de toepassing in Safari
  **Wanneer** de toepassing nog niet op mijn beginscherm staat
  **Dan** zie ik een korte uitleg dat ik ze op het beginscherm moet zetten om zonder verbinding te kunnen werken, hoe ik dat doe, en dat ik daarna in de app op het beginscherm opnieuw moet aanmelden (V58a).
- **US-48 AC-4:** _(nieuw in versie 3.4)_
  **Gegeven** ik gebruik een iPhone en werk in Safari, niet vanuit de app op het beginscherm
  **Wanneer** ik de toepassing gebruik
  **Dan** belooft de toepassing daar geen offline werken: met verbinding werkt ze zoals vandaag, en de uitleg van AC-3 blijft bereikbaar. Offline raadplegen, oppikken en afmelden (US-40, US-44, US-45) gelden op een iPhone vanuit de app op het beginscherm (V58a: "Verplicht op beginscherm is ok."; A52).

### US-49 Zien wat nog niet doorgestuurd is (Must) _nieuw in versie 3.1_

**Status:** Gepland (issue #250).

**Als** technieker **wil ik** altijd zien welke van mijn handelingen nog niet doorgestuurd zijn, en of ze aanvaard of geweigerd werden **zodat** ik weet of kantoor mijn oppikken en afmelden al heeft, en ik niet vergeet verbinding te maken.
Bron: **afgeleid**, met KO-7 ("niets gaat stil verloren") als grond: als handelingen later doorgestuurd worden (V41, antwoorden offline), moet de technieker kunnen zien wat nog niet bij kantoor is. Jurgen schreef dit niet zelf.

- **US-49 AC-1:**
  **Gegeven** ik heb offline twee handelingen gedaan
  **Wanneer** ik Mijn taken bekijk, met of zonder verbinding
  **Dan** zie ik bovenaan in tekst hoeveel handelingen nog niet doorgestuurd zijn (bv. "2 nog niet doorgestuurd"), en bij elke betrokken taak welke handeling het is.
- **US-49 AC-2:**
  **Gegeven** er staan handelingen klaar om door te sturen
  **Wanneer** ik de teller aantik
  **Dan** zie ik per handeling: de taak (klantnaam, datum), soort (oppikken of afmelden), bij afmelden de uren, het tijdstip waarop ik het deed, en de stand: "Wacht op verbinding", "Doorgestuurd" of "Niet aanvaard" met de reden.
- **US-49 AC-3:**
  **Gegeven** alle handelingen zijn aanvaard
  **Wanneer** ik Mijn taken bekijk
  **Dan** verdwijnt de teller, en zie ik eenmalig dat alles doorgestuurd is; een schermlezer leest dat voor zonder dat de focus verspringt (KO-8).
- **US-49 AC-4:**
  **Gegeven** ik heb verbinding en er staan handelingen klaar
  **Wanneer** het automatisch doorsturen mislukt (bv. zwak bereik)
  **Dan** blijven ze staan als "Wacht op verbinding", probeert de toepassing het later opnieuw, en kan ik zelf op "Nu doorsturen" tikken.
- **US-49 AC-5:**
  **Gegeven** ik gebruik een iPhone (A52)
  **Wanneer** er handelingen klaarstaan
  **Dan** zie ik bij de teller dat ze enkel doorgestuurd worden terwijl de toepassing open is (bv. "Open de app als je weer bereik hebt").
- **US-49 AC-6:**
  **Gegeven** een handeling werd niet aanvaard
  **Wanneer** ik ze bekijk
  **Dan** blijft ze zichtbaar met mijn ingevulde uren en notities tot kantoor ze verwerkt heeft (US-47 AC-4), maar hoogstens 7 dagen na het moment waarop ik ze deed (A49); ik kan ze niet zelf opnieuw indienen of wijzigen.
- **US-49 AC-7:** _(nieuw in versie 3.2)_
  **Gegeven** een handeling staat bijna 7 dagen op mijn gsm, of mijn aanmelding verloopt binnen 24 uur (A55)
  **Wanneer** ik het overzicht bekijk
  **Dan** zie ik bij die handeling tot wanneer ze nog doorgestuurd kan worden (zoals US-44 AC-8; drempel van 24 uur: A55).

## Wijzigingen aan bestaande stories

Deze sectie somt op wat de wijziging aan **bestaande** stories veranderde. De criteria zelf blijven in [taakplanning.md](taakplanning.md) staan, bij hun eigen story en met hun eigen id; hier staat de tekst enkel ter lezing, zodat elk id maar op één plaats gedefinieerd is.

| Id                                            | Wat verandert                                                                                                                                                                                                                                                                                                                                     | Waarom                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US-08 AC-4 (nieuw, Gepland #250)              | Nieuw criterium bij US-08 Techniekers beheren (Must). Tekst: **Gegeven** een technieker die taken op zijn gsm bewaard heeft (US-40) **Wanneer** ik die technieker uitschakel **Dan** worden de bewaarde gegevens op zijn gsm gewist zodra die gsm nog eens contact maakt met de toepassing, en kan hij ze vanaf dan ook offline niet meer openen. | Uitschakelen wist de lokale kopie, maar enkel bij het volgende contact met de server; zolang de gsm offline blijft, kan de toepassing niets wissen (A43, V44, V50). Offline handelingen van een uitgeschakeld account worden niet aanvaard en niet bewaard; de gsm toont wat niet doorgestuurd werd (KO-5, US-43 AC-3, US-46 AC-3). Beslist: "Akkoord" van Jurgen op V50 (antwoorden offline, 19:39). |
| US-03 (toelichting, geen gewijzigd criterium) | Verwijzing naar offline raadplegen (versie 3). De tekst van de criteria is niet veranderd.                                                                                                                                                                                                                                                        | De criteria gelden met verbinding; raadplegen zonder verbinding staat in US-40 tot US-43.                                                                                                                                                                                                                                                                                                             |
| US-05 (toelichting, geen gewijzigd criterium) | Ook zonder verbinding afmelden (versie 3.1). De tekst van de criteria is niet veranderd.                                                                                                                                                                                                                                                          | De criteria gelden online en offline; hoe het offline werkt staat in US-44, en de server controleert ze opnieuw bij het doorsturen (US-44 AC-3, US-46 AC-4).                                                                                                                                                                                                                                          |
| US-11 (toelichting, geen gewijzigd criterium) | Ook zonder verbinding oppikken (versie 3.1). De tekst van de criteria is niet veranderd.                                                                                                                                                                                                                                                          | De criteria gelden online en offline; hoe het offline werkt staat in US-45.                                                                                                                                                                                                                                                                                                                           |

Ook in andere hoofdstukken van `taakplanning.md` staat nog een offline-toevoeging, omdat ze niet enkel over offline gaan: de samenvatting (hoofdstuk 1), de begrippen, de huidige tools en de knelpunten (hoofdstuk 2 en 4), het veld Status met "Geannuleerd" (hoofdstuk 8) en "Persoonsgegevens en GDPR".

## 8. Gegevens: offline

### Relaties

- _Nieuw in versie 3.2:_ een **taak** heeft nul of meer **geweigerde afmeldingen** (US-46 AC-6, AC-7, AC-10); elke geweigerde afmelding hoort bij precies één taak en één technieker.

### Bewaarde gegevens op de gsm (_nieuw in versie 3_)

Een kopie om te lezen, per gebruiker en per toestel. De gegevens op de server blijven de enige echte bron.

| Wat                                                                      | Toelichting                                                                                                                                                                                                                                                                                                                                                                                                                                            | Bron                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| Eigen taken van vandaag (_gewijzigd in versie 3.1_)                      | Taken van deze technieker met geplande datum vandaag (Toegewezen of Opgepikt), plus zijn taken die al opgepikt zijn; met de velden van het taakdetail                                                                                                                                                                                                                                                                                                  | V42 (antwoorden offline); A40, A41 |
| Klantgegevens bij die taken                                              | Naam, adres (werklocatie), telefoon, opmerkingen; enkel van klanten van die taken; geen historiek                                                                                                                                                                                                                                                                                                                                                      | V43 (antwoorden offline); A41      |
| Tijdstip van de laatste geslaagde synchronisatie                         | Om te tonen hoe oud de gegevens zijn                                                                                                                                                                                                                                                                                                                                                                                                                   | US-42                              |
| Van welk account de gegevens zijn                                        | Het aangemelde account; na uitloggen staan er geen gegevens van dat account meer (_gewijzigd in versie 3.2_)                                                                                                                                                                                                                                                                                                                                           | US-43 AC-1, AC-6                   |
| Wanneer de gegevens ten laatste vervallen                                | Volgt uit het aanmeldmoment (7 dagen, ADR-0008)                                                                                                                                                                                                                                                                                                                                                                                                        | A43                                |
| Nog niet doorgestuurde handelingen (_gewijzigd in versie 3.1_: in scope) | Soort (oppikken of afmelden), taak, uren, notities, tijdstip op de gsm, de versie van de taak die de technieker toen zag, een unieke sleutel (idempotentiesleutel, KO-12), de aanmelding waarin ze gedaan werd, en de stand (wacht, doorgestuurd, niet aanvaard met reden); altijd van één account; hoogstens 7 dagen bewaard (_gewijzigd in versie 3.2_, A49). Wie de handeling deed, bepaalt de server uit de sessie, niet uit deze gegevens (KO-5). | US-44, US-45, US-46, US-49         |

**Niet op de gsm**: taken van collega's, taken voor morgen of later, de tab "Afgewerkt" (A40), de klantenlijst, historiek van vorige bezoeken, exports, wachtwoorden.

_Gewijzigd in versie 3.1_ (offline handelen is in scope): de **taak** (oppikken) en de **afmelding** krijgen er velden bij:

| Veld                   | Toelichting                                                                            | Bron                   |
| ---------------------- | -------------------------------------------------------------------------------------- | ---------------------- |
| Offline gedaan ja/nee  | Of de handeling zonder verbinding gebeurde                                             | US-47                  |
| Tijdstip op de gsm     | Wanneer de technieker het deed, volgens de klok van zijn gsm (niet gegarandeerd juist) | US-44 AC-7, US-45 AC-3 |
| Tijdstip van ontvangst | Wanneer de toepassing het ontving (klok van de server)                                 | US-47                  |

### Geweigerde afmelding (_nieuw in versie 3.1_, hoort bij één taak)

Een offline afmelding die de server niet automatisch aanvaardde (US-46 AC-6, AC-7, AC-10). Ze wordt bewaard zodat er geen uren verloren gaan (KO-7).
_Versie 3.2:_ een handeling van een uitgeschakeld account, van een vorige aanmelding, ouder dan 7 dagen of al verwerkt, wordt **niet** als geweigerde afmelding bewaard (US-46 AC-3, AC-8, AC-9; V50).

| Veld                                   | Toelichting                                                               | Bron       |
| -------------------------------------- | ------------------------------------------------------------------------- | ---------- |
| Technieker                             | De aangemelde gebruiker van de sessie die de afmelding doorstuurde (KO-5) | US-46      |
| Gewerkte uren, notities                | Zoals ingevuld op de gsm                                                  | US-46 AC-6 |
| Tijdstip op de gsm, tijdstip ontvangst | Zie hierboven                                                             | US-47      |
| Reden van weigering                    | Bv. aan collega gegeven, teruggezet, geannuleerd, tijdstip onbetrouwbaar  | US-46      |
| Verwerkt door, verwerkt op, beslissing | Uren overgenomen of afgewezen, met reden (V48)                            | US-47 AC-4 |

### Persoonsgegevens op de gsm (_nieuw in versie 3_)

- Op de gsm staan voortaan **klantgegevens** (naam, adres, telefoon, opmerkingen zoals "sleutel bij de buren"). Bij particulieren zijn dat persoonsgegevens, en een opmerking als "sleutel bij de buren" is bij verlies van de gsm extra gevoelig.
- Daarom: zo weinig mogelijk bewaren (enkel de taken van vandaag en de gegevens die nodig zijn voor het werk, V42 en V43), zo kort mogelijk (hoogstens 7 dagen, V44; ook voor nog niet doorgestuurde handelingen, A49), wissen bij uitloggen (V45), verlopen sessie en uitgeschakeld account (US-43), en per account gescheiden (US-43 AC-6, AC-7).
- Een verloren of gestolen gsm met klantgegevens kan een **datalek** zijn dat de klant (verwerkingsverantwoordelijke) moet beoordelen. _Beslist in versie 3.1:_ Jurgen antwoordde op V45 "Gewoon dezelfde aanpak als voor offline toegevoegd werd". Op de vraag van Claude (16:29) of dat betekent "geen extra maatregelen of procedure bij een verloren gsm; alleen het wissen bij uitloggen komt erbij", antwoordde hij "Klopt" (antwoorden offline).
- _Nieuw in versie 3.1:_ **privégsm** (V46, antwoorden offline). Staan klantgegevens tijdelijk op de privégsm van een technieker, dan heeft de klant geen toestelbeheer over die gsm en kan hij ze niet op afstand wissen; enkel de wisregels van de toepassing (US-43) beperken het risico. De toepassing mag op een privégsm ook niets van de technieker zelf verzamelen buiten wat ze nu al registreert (US-43 AC-8). Dat de technieker met een privégsm tijdelijk klantgegevens op zijn toestel heeft, hoort in de privacydocumentatie (issue #88) en in de informatie aan de techniekers (zoals V14).
- _Nieuw in versie 3.1, gewijzigd in versie 3.2:_ **gedeelde toestellen** (V46, antwoorden offline). Na het uitloggen van een account zijn diens gegevens en nog niet doorgestuurde handelingen niet meer zichtbaar voor een ander account (US-43 AC-6, AC-7). Een ander account kan zich pas aanmelden na uitloggen, en uitloggen wist alle lokale gegevens (US-43 AC-7). Zolang een account aangemeld blijft, ziet wie de gsm vasthoudt wel diens taken; er komt geen automatisch afmelden (_gewijzigd in versie 3.4_, V57): een aanvaard restrisico (A51, KO-4).
- De bewaring op het toestel moet in de privacydocumentatie van de klant (issue #88) staan: welke gegevens, hoe lang, en hoe ze gewist worden.
- Bevat het toestel offline handelingen (US-44, US-45), dan zijn de tijdstippen van oppikken en afmelden persoonsgegevens van de technieker (zoals in versie 2, V14).

## 9. Koppelingen: offline

_Versie 3:_ offline raadplegen voegt **geen koppeling met een andere tool** toe. De synchronisatie gebeurt enkel tussen
de gsm van de technieker en de eigen toepassing, in **twee richtingen** (_gewijzigd in versie 3.1_): toepassing → gsm
(taken van vandaag) en gsm → toepassing (offline oppikken en afmelden, US-44, US-45).

## 10. Niet in scope: offline

- ~~Werken zonder internetverbinding (offline).~~ _Gewijzigd in versie 3:_ het **offline raadplegen** van de eigen taken door de technieker valt nu **in scope** (US-40 tot US-43; wijziging van Jurgen, 21/12/2026; vroeger bewust uitgesteld, issue #60). _Gewijzigd in versie 3.1:_ ook offline **oppikken en afmelden**, met later doorsturen, valt **in scope** (US-44 tot US-47 en US-49, Must; Jurgen: "Ook oppikken en afmelden", antwoorden offline, bij V41). **Buiten scope blijven**:
  - ~~offline oppikken en afmelden~~ (_vervallen in versie 3.1_, nu in scope);
  - offline werken voor de **backoffice** (taken aanmaken, overzicht, uren corrigeren, geweigerde afmeldingen verwerken, export) (A44);
  - taken voor **morgen of later**, de tab **"Afgewerkt"**, historiek van vorige bezoeken, taken van collega's en de klantenlijst offline (V42, V43, antwoorden offline; A40);
  - offline werken langer dan **7 dagen** zonder verbinding, ook voor nog niet doorgestuurde handelingen (V44, antwoorden offline; A49);
  - handelingen aanvaarden van een **uitgeschakeld account** (beslist, V50: "Akkoord", antwoorden offline, 19:39);
  - **automatisch afmelden** na een tijd zonder gebruik (V57, A51; _nieuw in versie 3.4_);
  - andere handelingen offline dan oppikken en afmelden (bv. een taak teruggeven of iets aan een taak wijzigen: dat kan de technieker ook online niet);
  - automatisch samenvoegen bij een conflict: de server weigert, en kantoor beslist (US-46, A46);
  - **bijkomende maatregelen bij een verloren of gestolen gsm** (wissen op afstand, verplichte schermvergrendeling, toestelbeheer): beslist door Jurgen, antwoorden offline, 16:29 (V45);
  - **foto's** offline (US-10 blijft Could en is niet gebouwd);
  - **kaarten** offline: het adres opent de kaarten-app van de gsm; of die zonder internet werkt, valt buiten de toepassing;
  - **geen app in de App Store of de Play Store** (_beslist in versie 3.4_, V58a: "Geen echte app in de stores."; A47). US-48 gaat enkel over de webtoepassing als icoon op het beginscherm;
  - doorsturen op de achtergrond terwijl de toepassing gesloten is: op een iPhone gebeurt dat enkel als de toepassing open is (A52);
  - een melding (pushbericht) aan de technieker als kantoor een taak wijzigt terwijl hij offline is (zie ook "Meldingen per sms of pushbericht").

## 11. Aannames: offline

### Nieuwe aannames in versie 3 (offline)

A4 ("techniekers gebruiken de toepassing op hun gsm, onderweg") wordt door de wijziging van Jurgen waarschijnlijker,
maar blijft een aanname (V17).

| #   | Aanname (bescheiden keuze om de analyse rond te krijgen)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Nog te bevestigen via                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| A40 | _Gewijzigd in versie 3.1_ (Jurgen: "Enkel vandaag", antwoorden offline, bij V42). **Welke taken offline**: de eigen taken met geplande datum **vandaag** (status Toegewezen of Opgepikt), **plus** de eigen taken die al opgepikt zijn maar nog niet afgemeld, ook van een vorige dag, zodat de technieker die nog kan afmelden. "Vandaag" is de kalenderdag van de laatste synchronisatie. Taken voor morgen of later en de tab "Afgewerkt" zijn offline niet beschikbaar. _Vroeger: alle taken uit "Te doen", zonder datumgrens._                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | V56                                     |
| A41 | _Bevestigd in versie 3.1_ (Jurgen: "Alle gegevens die nodig zijn om het werk te kunnen uitvoeren", antwoorden offline, bij V43). **Welke gegevens offline**: de **minimale set die nodig is om het werk uit te voeren**, namelijk wat het taakdetail van de technieker vandaag toont (taaknummer, status, klantnaam, soort werk, datum en startuur, geschatte duur, adres, telefoon, opmerkingen, instructies), plus wat nodig is om offline op te pikken en af te melden (de versie van de taak). Geen historiek van vorige bezoeken: het taakdetail toont die vandaag ook niet, dus ze is niet nodig.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | (bevestigd)                             |
| A42 | Wie offline raadpleegt, moet **zien dat hij offline is en hoe oud de gegevens zijn**; anders rijdt hij mogelijk naar een afspraak die intussen verplaatst of geannuleerd is. Niet letterlijk gevraagd, wel nodig om het raadplegen veilig te maken.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | V47                                     |
| A43 | _Bevestigd in versie 3.1_ (Jurgen: "7 dagen is ruim voldoende; in principe is offline slechts kortstondig nodig", antwoorden offline, bij V44; wissen bij uitloggen: "Klopt" op de interpretatie van V45, 16:29). **Bewaartermijn op de gsm**: hoogstens zolang de aanmelding geldig is, dus ten laatste 7 dagen na het aanmelden (ADR-0008). Gewist bij uitloggen, bij een verlopen sessie, bij een uitgeschakeld account (bij het volgende contact) en per taak zodra die niet meer van de technieker is. Wat met nog niet doorgestuurde handelingen: A48, A49 (ook hoogstens 7 dagen). _Versie 3.4:_ ook het uitschakelen is bevestigd ("Akkoord" op V50, antwoorden offline, 19:39).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | (bevestigd, V50)                        |
| A44 | _Deels bevestigd in versie 3.1:_ Jurgen: "we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)" (antwoorden offline, bij V42). Enkel de **technieker** werkt offline. De backoffice werkt op kantoor, met verbinding.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | V40                                     |
| A45 | ~~**Eerste stap = enkel raadplegen.**~~ _Vervallen in versie 3.1:_ Jurgen wil ook offline oppikken en afmelden ("Ook oppikken en afmelden", antwoorden offline, bij V41).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | (vervallen)                             |
| A46 | **Beslissing** (_versie 3.4_: Jurgen antwoordde "Akkoord" op V48, antwoorden offline, 19:39). **Conflictregel bij offline oppikken en afmelden** (_gewijzigd in versie 3.1, 3.2 en 3.3_: geldt nu altijd, want US-44 en US-45 zijn Must). (1) Is de taak nog aan dezelfde technieker toegewezen, dan wordt een oppikking aanvaard; een afmelding wordt aanvaard als de taak op de server **nog Opgepikt** is (ook door een offline oppikking die net aanvaard werd), zelfs als kantoor intussen datum, startuur, adres, instructies of de klantgegevens wijzigde: het werk is gedaan of bezig. (2) Is ze aan een collega gegeven, teruggezet naar Open, of **teruggezet van Opgepikt naar Toegewezen** (bv. klant niet thuis; ook als de taak bij dezelfde technieker blijft, ontwerp `resetTask`, A21), dan wordt een afmelding **niet automatisch aanvaard**: ze wordt als geweigerde afmelding bewaard, kantoor ziet de ingevulde uren en **beslist** (US-46 AC-6, KO-5). Een oppikking wordt geweigerd als de taak bij een collega of op Open staat; staat ze na het terugzetten weer op Toegewezen bij dezelfde technieker, dan is een latere offline oppikking gewoon een nieuwe oppikking volgens (1). (3) Is ze geannuleerd (kan enkel zolang ze op de server nog niet opgepikt is, ontwerp `cancelTask`), idem als (2). Er wordt nooit automatisch samengevoegd of overschreven. Bovenop deze regel gelden altijd de controles van KO-5 en KO-12 (account actief, sessie, leeftijd, replay, tijdstip). | (beslist, V48)                          |
| A47 | _Gewijzigd in versie 3.1_ (Jurgen: "Al deze opties zijn mogelijk", antwoorden offline, bij V46; "De app zou beide moeten kunnen ondersteunen", bij V49). De toepassing moet veilig zijn op **gedeelde toestellen** en op **privégsm's**: wissen bij uitloggen, gegevens en nog niet doorgestuurde handelingen per account gescheiden, niets extra van de gsm gebruiken. _Bevestigd in versie 3.4_ (Jurgen: "Geen echte app in de stores. Verplicht op beginscherm is ok.", bij V58a, 19:39): de techniekers gebruiken de webtoepassing, in de browser of als icoon op het beginscherm; er komt geen app uit een store.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | (beantwoord, V58a)                      |
| A48 | _Nieuw in versie 3.1._ **Uitloggen met nog niet doorgestuurde handelingen**: de toepassing probeert eerst door te sturen; zonder verbinding toont ze wat nog niet doorgestuurd is (taak, soort, uren, notitie), en kiest de technieker "Aangemeld blijven" (standaard) of "Toch uitloggen" met een tweede bevestiging dat de handelingen niet doorgestuurd worden. Pas dan wordt alles gewist. Zo blijft het wissen bij uitloggen (V45) gelden, zonder dat uren stil verloren gaan (KO-7). "Aangemeld blijven" stelt het wissen uit: dat moet Jurgen bevestigen (V52).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | V52                                     |
| A49 | _Nieuw in versie 3.1, herschreven in versie 3.2._ **Harde bovengrens voor nog niet doorgestuurde handelingen.** (1) Een handeling blijft **hoogstens 7 dagen** op het toestel (zoals de gegevens, V44, KO-3); omdat de aanmelding ook hoogstens 7 dagen geldt (ADR-0008), betekent dat in de praktijk: hoogstens tot de aanmelding verloopt. (2) Een handeling hoort bij de **aanmelding waarin ze gedaan werd**. Na het verlopen van die aanmelding wordt ze niet meer doorgestuurd, ook niet na opnieuw aanmelden door dezelfde technieker; de server weigert een handeling van vóór de huidige aanmelding (US-46 AC-8). (3) De server weigert ook een handeling ouder dan 7 dagen en een handeling die hij al verwerkte (replay, US-46 AC-9). (4) Wordt een handeling zo niet meer doorgestuurd, dan ziet de technieker eenmalig wat niet doorging (uren, notitie), met de raad het aan kantoor door te geven, en daarna wordt het gewist (US-43 AC-2). Vooraf waarschuwt de toepassing (US-44 AC-8, A55). _Vroeger (3.1): handelingen bleven bewaard tot dezelfde technieker opnieuw aanmeldde._                                                                                                                                                                                                                                                                                                                                                                                                            | V51 (beantwoord met deze aanname)       |
| A50 | _Nieuw in versie 3.1, gewijzigd in versie 3.2 en 3.3._ **Datum voor de facturatie** bij een offline afmelding: de export filtert op de datum waarop de technieker afmeldde volgens zijn gsm, en toont ook de datum van ontvangst. Reden: het werk gebeurde op die dag. **De klok van de gsm wordt niet vertrouwd**: de server controleert bij ontvangst, met een marge van 5 minuten (A56), dat het tijdstip niet later ligt dan het moment van ontvangst, en niet vroeger dan het oppikken (bij een afmelding) of dan de aanmelding. Klopt dat niet, dan wordt de afmelding niet automatisch aanvaard (US-46 AC-10); werd de oppikking om die reden geweigerd, dan wordt ook de afmelding van die taak een geweigerde afmelding en beslist kantoor (US-46 AC-11). Kantoor ziet altijd beide tijdstippen (US-47 AC-1).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | V53                                     |
| A51 | _Nieuw in versie 3.1, herschreven in versie 3.4_ (Jurgen, V57: "Je kan niet in de app inloggen met een nieuwe account zonder dat de app eerst uitlogt.", antwoorden offline, 19:39). **Gedeelde toestellen**: (1) er komt **geen automatisch afmelden** na een tijd zonder gebruik; (2) harde regel: **aanmelden met een ander account kan enkel na uitloggen**, en **uitloggen wist alle lokale gegevens** (US-43 AC-1, AC-7; bij nog niet doorgestuurde handelingen eerst de waarschuwing van US-44 AC-5). (3) **Aanvaard restrisico**: vergeet iemand uit te loggen, dan werkt de volgende gebruiker onder het account van de vorige (hij ziet diens taken en kan onder diens account oppikken en afmelden). Dat volgt uit de keuze van Jurgen om niet automatisch af te melden; over dit restrisico beslist Jurgen. Wie een gedeelde gsm doorgeeft, logt dus eerst uit: een afspraak binnen het bedrijf.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | (beslist, V57; restrisico: Jurgen)      |
| A52 | _Nieuw in versie 3.1._ **iPhone**: doorsturen en bijwerken gebeuren enkel terwijl de toepassing open is (volgens het technisch vooronderzoek van 21/12/2026 ondersteunt Safari geen synchronisatie op de achtergrond). De technieker moet de toepassing dus openen als hij weer bereik heeft. ~~Op een iPhone zet hij de toepassing best op het beginscherm.~~ _Gewijzigd in versie 3.4_ (Jurgen: "Verplicht op beginscherm is ok.", bij V58a, 19:39): op een iPhone is het **verplicht** de toepassing op het beginscherm te zetten en zich daar aan te melden om offline te werken (US-48 AC-3, AC-4). Onze lezing, nog aanname: met verbinding blijft de toepassing ook in Safari bruikbaar zoals vandaag; op Android is het beginscherm aanbevolen, niet verplicht. Of de toepassing in Safari zonder beginscherm toch een kopie voor offline bewaart, is een ontwerpkeuze (hoofdstuk 14, punt 1); voorstel: niet, zodat er geen tweede kopie met klantgegevens op de gsm staat.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | (beantwoord, V58a)                      |
| A53 | _Nieuw in versie 3.1._ **Privégsm**: de wisregels van de toepassing zijn de enige bescherming op een privégsm (er is geen toestelbeheer, en volgens V45 komen er geen bijkomende maatregelen). De klant informeert de techniekers dat er tijdelijk klantgegevens op hun gsm staan.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | V14, issue #88                          |
| A54 | _Nieuw in versie 3.1, gecorrigeerd in versie 3.2._ ~~Jurgen spreekt van een taak die "verwijderd" wordt.~~ Dat woord kwam niet van Jurgen maar uit een interne opdracht, en is overal geschrapt. **Intern beantwoord uit het ontwerp:** kantoor kan een taak niet verwijderen, enkel annuleren, en dat enkel zolang ze Open of Toegewezen is (`docs/design/taakplanning.md`: `cancelTask`, BT-14b; "niets wordt in de eerste versie verwijderd"). Offline geldt dus enkel het geval "geannuleerd" (US-46 AC-5, AC-7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | (beantwoord, ontwerp)                   |
| A55 | _Nieuw in versie 3.2._ **Drempel "aanmelding verloopt binnenkort"** (US-44 AC-8, US-49 AC-7): **24 uur** vóór het einde van de 7 dagen. Lang genoeg om binnen een werkdag verbinding te maken, kort genoeg om niet elke dag te waarschuwen. _Bron (versie 3.3): afgeleid_; niet gevraagd door Jurgen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Afgeleid; te bevestigen bij goedkeuring |
| A56 | _Nieuw in versie 3.3._ **Marge voor de klok van de gsm**: bij de controle van het tijdstip (US-46 AC-10, A50) aanvaardt de server een afwijking van **hoogstens 5 minuten**, omdat de klok van een gsm wat kan voor- of achterlopen. Een grotere afwijking geldt als onbetrouwbaar. Bron: afgeleid (review van PR #239).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Afgeleid; te bevestigen bij goedkeuring |

## 12. Open vragen voor de klant: offline

Voor het offline-deel zijn er sinds versie 3.4 **ook geen blokkerende vragen meer**: Jurgen beantwoordde V48, V50, V57 en V58a op 21/12/2026 om 19:39 (zie "Offline" hieronder).

### Offline (_nieuw in versie 3_)

Vraag 17 (smartphone en bereik) hoort hier ook bij. **Blokkerend** betekent: de designer kan het offline-deel niet ontwerpen zonder antwoord.
Bij de niet-blokkerende vragen staat de aanname waarmee we verder kunnen.

#### Beantwoord door Jurgen op 21/12/2026 (_nieuw in versie 3.1, citaten letterlijk in versie 3.2_)

Bron: `docs/input/taakplanning/2026-12-21-antwoorden-offline.txt` (chat met Claude, 16:25 en 16:29; ook genoteerd op issue #238).
De kolom "Antwoord" citeert Jurgen letterlijk; wat erna komt, is onze lezing.

| #   | Vraag (kort)                                  | Antwoord van Jurgen (letterlijk) en onze lezing                                                                                                                                                                                                     | Verwerkt in                                                                         |
| --- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| V40 | Waar en hoe lang zonder verbinding?           | **Deels**, via V42 en V44: "we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)"; "in principe is offline slechts kortstondig nodig". Hoe vaak, en of de backoffice ooit offline werkt, blijft open.             | Begrippen, knelpunten, A44                                                          |
| V41 | Ook oppikken en afmelden zonder verbinding?   | "Ook oppikken en afmelden". De vraag luidde "Alleen raadplegen, of ook oppikken en afmelden zonder verbinding (later doorsturen)?"; wij lezen het antwoord dus als ja, met later doorsturen.                                                        | US-44 tot US-47, US-49 (Must); A45 vervallen                                        |
| V42 | Welke taken offline?                          | "Enkel vandaag; we gaan er vanuit dat offline werken slechts tijdelijk is (bvb in een betonnen gebouw)"                                                                                                                                             | A40 (gewijzigd), US-40, US-42 AC-2; vervolgvraag V56                                |
| V43 | Welke gegevens offline?                       | "Alle gegevens die nodig zijn om het werk te kunnen uitvoeren". Onze lezing: de minimale set die daarvoor nodig is, geen historiek (het taakdetail toont die nu ook niet).                                                                          | A41 (bevestigd), KO-1                                                               |
| V44 | Hoe lang mogen de gegevens op de gsm blijven? | "7 dagen is ruim voldoende; in principe is offline slechts kortstondig nodig"                                                                                                                                                                       | A43 (bevestigd), A49, KO-3                                                          |
| V45 | Wat bij een verloren of gestolen gsm?         | **Beslist**: "Gewoon dezelfde aanpak als voor offline toegevoegd werd". Om 16:29 vroeg Claude: "Ik lees ... als: geen extra maatregelen of procedure bij een verloren gsm. Alleen het wissen bij uitloggen komt erbij. Klopt dat?" Jurgen: "Klopt". | Hoofdstuk 8, KO-2, KO-3, niet in scope                                              |
| V46 | Eigen gsm, privégsm of gedeeld toestel?       | "Al deze opties zijn mogelijk"                                                                                                                                                                                                                      | A47, A51, A53, US-43 AC-7 en AC-8, KO-4, KO-13; vervolgvraag V57 (beantwoord 19:39) |
| V49 | Welke gsm's? App op het beginscherm?          | **Deels**: "De app zou beide moeten kunnen ondersteunen". Onze lezing: iPhone en Android. Wat "de app" is en of het beginscherm nodig is: zie V58a (beantwoord 19:39).                                                                              | A52, US-48; vervolgvragen V58a (beantwoord), V58b                                   |

#### Beantwoord door Jurgen op 21/12/2026 om 19:39 (_nieuw in versie 3.4_)

Bron: `docs/input/taakplanning/2026-12-21-antwoorden-offline.txt`, sectie "Aanvulling 21/12/2026 19:39" (chat, letterlijk; de vraag
die Jurgen kreeg, is de korte samenvatting van Claude op issue #238). Deze vier vragen waren blokkerend; nu zijn ze beantwoord.

| #    | Vraag (kort)                                                        | Antwoord van Jurgen (letterlijk) en onze lezing                                                                                                                                                                                                                                                                                          | Verwerkt in                                                                               |
| ---- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| V48  | Conflict na offline oppikken of afmelden: is de regel van A46 goed? | **Beslist**: "Akkoord". A46 is een beslissing.                                                                                                                                                                                                                                                                                           | A46, US-46 (bron, AC-1, AC-2), US-47 AC-4, rollen                                         |
| V50  | Uitgeschakeld account met offline handelingen op de gsm?            | **Beslist**: "Akkoord". Niets aanvaarden, de gsm toont wat niet doorgestuurd werd, daarna alles wissen (hoogstens 7 dagen).                                                                                                                                                                                                              | US-08 AC-4, US-43 AC-3, US-46 AC-3, A43, niet in scope                                    |
| V57  | Gedeelde gsm: uitloggen bij doorgeven, of automatisch afmelden?     | **Beslist**: "Je kan niet in de app inloggen met een nieuwe account zonder dat de app eerst uitlogt." Onze lezing: geen automatisch afmelden na een tijd zonder gebruik; harde regel: aanmelden met een ander account kan enkel na uitloggen, en uitloggen wist alle lokale gegevens. Vergeten uit te loggen is een aanvaard restrisico. | A51, US-43 AC-6 en AC-7, KO-4, rollen, hoofdstuk 8, niet in scope, hoofdstuk 14 punt 12   |
| V58a | Echte app uit de stores, of de webtoepassing op het beginscherm?    | **Beslist**: "Geen echte app in de stores. Verplicht op beginscherm is ok." Onze lezing: de webtoepassing op het beginscherm; op een iPhone is die plaatsing verplicht om offline te werken.                                                                                                                                             | US-48 (nu Must, AC-3, nieuw AC-4), A47, A52, KO-9, begrippen, niet in scope, hoofdstuk 14 |

#### Intern beantwoord (_nieuw in versie 3.2_)

| #   | Vraag (kort)                                   | Antwoord                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Bron                                                                                                      |
| --- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| V59 | Kan kantoor een taak verwijderen?              | Nee. Kantoor kan een taak enkel annuleren, en enkel zolang ze Open of Toegewezen is. Het woord "verwijderd" kwam niet van Jurgen en is geschrapt (A54).                                                                                                                                                                                                                                                                                                                                                                                            | Ontwerp `docs/design/taakplanning.md`: `cancelTask`, BT-14b; "niets wordt in de eerste versie verwijderd" |
| V51 | Handelingen na het verlopen van de aanmelding? | Beantwoord met aanname A49: ze worden niet meer doorgestuurd, ook niet na opnieuw aanmelden; de technieker ziet wat niet doorging en geeft het manueel door. **Niet meer blokkerend**, omdat dit de strengste en veiligste regel is (geen data van een vorige sessie, geen replay, hoogstens 7 dagen op het toestel, KO-3, KO-5), omdat het volgens Jurgen zelden zal voorkomen ("in principe is offline slechts kortstondig nodig", V44), en omdat een soepeler regel later nog kan. Jurgen kan A49 bij de goedkeuring van de analyse bevestigen. | A49, A55; US-43 AC-2, US-44 AC-8, US-46 AC-8                                                              |

#### Nog open

**Wat moet er offline kunnen?**

40. _(Deels beantwoord, zie hierboven.)_ Hoe vaak zitten de techniekers zonder verbinding: een paar keer per week, of dagelijks? Werkt de backoffice ook soms zonder verbinding? _(Aanname A44: enkel de technieker.)_
41. _(Beantwoord, zie hierboven.)_
42. _(Beantwoord, zie hierboven; vervolgvraag V56.)_
43. _(Beantwoord, zie hierboven.)_

**Veiligheid en privacy op de gsm**

44. _(Beantwoord, zie hierboven.)_
45. _(Beantwoord en beslist, zie hierboven.)_
46. _(Beantwoord, zie hierboven; vervolgvraag V57.)_
47. Wat moet de technieker zien als de gegevens oud zijn: enkel het tijdstip van de laatste bijwerking, of ook een waarschuwing vanaf een bepaald moment (bv. als de gegevens niet van vandaag zijn)? Moet de toepassing ook tonen wát kantoor intussen veranderde (bv. "startuur gewijzigd")? _(Aanname A42: tijdstip en waarschuwing; de waarschuwing komt zodra de gegevens niet van vandaag zijn, US-42 AC-2.)_
48. _(Beantwoord en beslist op 21/12/2026 om 19:39: "Akkoord" met A46, zie hierboven. Was blokkerend.)_
49. _(Deels beantwoord, zie hierboven; vervolgvragen V58a en V58b.)_
50. _(Beantwoord en beslist op 21/12/2026 om 19:39: "Akkoord", zie hierboven. Was blokkerend.)_

51. _(Beantwoord met aanname A49, zie "Intern beantwoord" hierboven; niet meer blokkerend.)_
52. Wat als een technieker uitlogt terwijl er nog iets niet doorgestuurd is? _(Aanname A48: eerst proberen door te sturen; anders ziet hij wat nog niet doorgestuurd is en kiest hij "Aangemeld blijven" of "Toch uitloggen", met een tweede bevestiging.)_ **Niet blokkerend**: de schermen zijn met A48 te ontwerpen, en elke andere keuze (uitloggen verbieden of meteen wissen na de waarschuwing) gebruikt dezelfde schermen met een knop minder. **Jurgen moet wel bevestigen** dat "Aangemeld blijven" mag: het stelt het wissen bij uitloggen (V45) uit tot de handelingen doorgestuurd zijn.
53. Voor de facturatie: welke datum telt bij een taak die offline afgemeld werd en pas later doorgestuurd: de datum waarop de technieker afmeldde, of de datum waarop kantoor het ontving? _(Aanname A50: de datum van afmelden op de gsm, na controle door de server; kantoor ziet beide.)_ **Niet blokkerend**: beide datums worden toch bewaard (US-47 AC-1), dus de keuze verandert enkel de filter van de export, niet het ontwerp van de schermen of de gegevens.
54. Wil kantoor kunnen zien wanneer de gsm van een technieker voor het laatst bijgewerkt werd, om te weten of hij een wijziging al gezien heeft? _(Niet in de voorgestelde versie.)_
55. Als kantoor een taak herplant (ook via de nieuwe kalenderplanning) terwijl de technieker offline is, ziet hij het oude uur tot zijn gsm weer verbinding heeft. Belt kantoor dan zelf de technieker, zoals bij een dringende wijziging op papier? _(Geen aanname: graag uw werkwijze.)_

**Nieuw in versie 3.1** (vervolgvragen op de antwoorden offline van 21/12/2026)

56. "Enkel vandaag": moet een taak die de technieker al **opgepikt** heeft maar nog niet afgemeld, ook offline op zijn gsm blijven als ze van gisteren is (zodat hij ze nog kan afmelden)? En is het goed dat "vandaag" de dag is waarop de gsm laatst bijgewerkt werd, zodat hij 's ochtends eerst eens met verbinding moet openen om de taken van de nieuwe dag te krijgen? _(Aanname A40: ja op beide. Niet blokkerend.)_
57. _(Beantwoord en beslist op 21/12/2026 om 19:39, zie hierboven: geen automatisch afmelden; aanmelden met een ander account enkel na uitloggen; vergeten uit te loggen is een aanvaard restrisico (A51). Was blokkerend.)_

**V58a.** _(Beantwoord en beslist op 21/12/2026 om 19:39, zie hierboven: geen app in de stores; het beginscherm is op een iPhone verplicht om offline te werken (US-48, A52). Was blokkerend.)_

**V58b.** Welke browser gebruiken de Android-techniekers (Chrome, Samsung Internet, ...)? _(Niet blokkerend: dit bepaalt mee op welke toestellen we testen, niet het ontwerp. Aanname: Chrome.)_

59. _(Intern beantwoord uit het ontwerp, zie hierboven: een taak kan niet verwijderd worden, enkel geannuleerd.)_

---

## 13. Kwaliteits- en beveiligingseisen voor offline (_nieuw in versie 3_)

Functionele eisen, geen technische keuzes. Ze gelden voor US-40 tot US-49. Ze volgen uit `docs/tech-stack.md`
("persoonsgegevens enkel opslaan als het nodig is", "autorisatie in elke Server Action"), ADR-0002, ADR-0007 en ADR-0008.

| #     | Eis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Hoort bij           |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| KO-1  | **Minimaal bewaren.** Op de gsm staat enkel de minimale set die nodig is om het werk van vandaag uit te voeren (V42, V43, antwoorden offline; A40, A41). Geen gegevens van collega's, geen taken voor later, geen historiek, geen klantenlijst, geen exports, geen wachtwoord.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | US-43 AC-5          |
| KO-2  | **Versleuteld waar mogelijk.** De bewaarde gegevens zijn minstens beschermd door de versleuteling en de schermvergrendeling van de gsm zelf. _Versie 3.1:_ de toepassing stelt geen schermvergrendeling als voorwaarde en er komen geen bijkomende maatregelen (beslist door Jurgen, V45, antwoorden offline, bevestigd om 16:29). Eerlijk gezegd: een extra versleuteling door de toepassing, met een sleutel op hetzelfde toestel, beschermt weinig tegen iemand die de ontgrendelde gsm in handen heeft. Of en hoe het toch zinvol kan, onderzoekt het ontwerp.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | US-43               |
| KO-3  | **Wissen.** _Versie 3.1: uitloggen wist de lokale gegevens altijd volledig_ (V45: Jurgen antwoordde "Klopt" op de interpretatie "alleen het wissen bij uitloggen komt erbij", antwoorden offline, 16:29); bestaan er nog niet doorgestuurde handelingen, dan eerst de waarschuwing van US-44 AC-5 (A48). Verder wissen bij een sessie ouder dan 7 dagen (V44) (ADR-0008, ook offline: de gsm kent het aanmeldmoment), bij een uitgeschakeld account (bij het volgende contact, na het tonen van wat niet doorging, V50) en per taak die niet meer van de technieker is. _Versie 3.2:_ ook nog niet doorgestuurde handelingen staan **hoogstens 7 dagen** op het toestel (A49). Wissen gebeurt volledig, ook uit tussentijdse opslag van de browser. **Restrisico** (_versie 3.2_): offline bewaakt de gsm de 7 dagen met zijn eigen klok; een technieker die de klok van zijn gsm terugzet, kan de gegevens daar langer zien. De server aanvaardt zulke handelingen nooit (KO-5, US-46 AC-8, AC-10), maar kan het lezen op een offline toestel niet verhinderen.                                                                                                                                                                                                                                                                                                                                                                | US-43, US-08 AC-4   |
| KO-4  | **Gescheiden per account** (_gewijzigd in versie 3.2_). Op een gedeelde gsm (V46, antwoorden offline) horen de bewaarde gegevens en de nog niet doorgestuurde handelingen bij het account dat aangemeld is. Een ander account kan zich pas aanmelden nadat het vorige uitgelogd is, en ziet daarna niets van het vorige account; handelingen van het ene account worden nooit onder een ander account doorgestuurd (A47, US-43 AC-6, AC-7). _Versie 3.4_ (V57, beslist): uitloggen wist alle lokale gegevens, en er komt geen automatisch afmelden na een tijd zonder gebruik. **Aanvaard restrisico:** zolang een account aangemeld blijft, ziet wie de gsm vasthoudt de gegevens van dat account en kan hij eronder werken; vergeet iemand uit te loggen, dan werkt de volgende gebruiker onder het account van de vorige. Daarover beslist Jurgen (A51).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | US-43 AC-6          |
| KO-5  | **De server blijft beslissen.** Elke handeling die de gsm doorstuurt, loopt via de server (Server Action of route handler, nooit rechtstreeks naar de database), met dezelfde controles als online: aangemeld, rol, eigen taak, toegelaten overgang, actief account, sessie niet ouder dan 7 dagen, invoer gevalideerd met Zod. Row Level Security blijft het tweede vangnet. Een status die de gsm toont, is nooit een beslissing. _Versie 3.2:_ (a) **de technieker achter een doorgestuurde handeling is altijd de aangemelde gebruiker van de sessie**, nooit een waarde die in de wachtrij op de gsm staat; (b) van een **uitgeschakeld account** wordt niets aanvaard of bewaard (V50); (c) de server weigert een handeling **ouder dan 7 dagen**, een handeling **van vóór de huidige aanmelding** en een handeling **die al verwerkt is** (A49, US-46 AC-8, AC-9); (d) het tijdstip van de gsm wordt niet vertrouwd: het mag, met een marge van 5 minuten (A56), niet later zijn dan de ontvangst en niet vroeger dan de aanmelding of het oppikken (A50, US-46 AC-10, AC-11). _Versie 3.3:_ (e) een afmelding van een taak die kantoor intussen aan een collega gaf, terugzette naar Open of **terugzette van Opgepikt naar Toegewezen** (bv. klant niet thuis) of annuleerde, wordt **niet automatisch aanvaard**; ze wordt als geweigerde afmelding bewaard en kantoor beslist (A46 (2) en (3), US-46 AC-6 en AC-7). | US-46 AC-4          |
| KO-6  | **Auditlogboek** (ADR-0007). Een offline gedane handeling geeft een gebeurtenis met het tijdstip van ontvangst (klok van de database, zoals ADR-0007 vraagt), met de aanduiding "offline" en het tijdstip dat de gsm opgaf als aparte, niet vertrouwde waarde. Ook een geweigerde handeling wordt gelogd. Geen extra persoonsgegevens (geen uren-notities, geen adressen). Dit vraagt een aanvulling op ADR-0007.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | US-47 AC-3          |
| KO-7  | **Niets gaat stil verloren.** Uren en notities die de technieker invulde, verdwijnen nooit zonder dat hij het ziet en bevestigd heeft (_versie 3.1_: geldt nu altijd, want US-44 en US-45 zijn Must). Een geweigerde afmelding blijft bewaard tot kantoor ze verwerkt (US-46 AC-6, US-47 AC-4). Mag de server een handeling niet bewaren (uitgeschakeld account, te oud, vorige aanmelding), dan toont de gsm ze eerst aan de technieker vóór ze gewist wordt (US-43 AC-2, AC-3; KO-5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | US-44 AC-4, US-46   |
| KO-8  | **Toegankelijkheid**, op hetzelfde niveau als de bestaande schermen: de offline-status en de ouderdom van de gegevens staan in tekst (niet enkel kleur of icoon); een verandering wordt door een schermlezer voorgelezen zonder dat de focus verspringt; een knop die offline niet werkt, is herkenbaar uitgeschakeld en legt uit waarom; aantikbare zones blijven minstens even groot als nu.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | US-40, US-42        |
| KO-9  | **Gsm eerst.** Offline raadplegen en handelen werkt op **iPhone en Android** (V49: "De app zou beide moeten kunnen ondersteunen", antwoorden offline), met de browsers die de klant noemt (V58b); met verbinding verandert er niets aan snelheid of werking. Wat op een iPhone anders werkt (doorsturen enkel als de toepassing open is, beginscherm), wordt aan de technieker uitgelegd (A52, US-48 AC-3, US-49 AC-5). _Versie 3.4_ (V58a: "Geen echte app in de stores. Verplicht op beginscherm is ok."): het gaat altijd om de webtoepassing, niet om een app uit een store; op een iPhone werkt offline enkel vanuit de app op het beginscherm (US-48 AC-4), en dat wordt getest op een echt toestel.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | US-40, US-41        |
| KO-10 | **Privacydocumentatie** (issue #88): de bewaring op de gsm (welke gegevens, hoe lang, hoe gewist) wordt opgenomen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Hoofdstuk 8         |
| KO-11 | **Beveiligingsaudit.** Offline bewaren van klantgegevens is een grote wijziging; volgens `CLAUDE.md` volgt na de bouw een audit door de security-auditor.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Alle                |
| KO-12 | _Nieuw in versie 3.1._ **Betrouwbaar doorsturen.** Een niet doorgestuurde handeling overleeft het sluiten van de toepassing en het herstarten van de gsm; ze wordt in de volgorde van de technieker doorgestuurd (eerst oppikken, dan afmelden); twee keer doorsturen geeft maar één effect; de technieker ziet altijd wat nog niet doorgestuurd is. Lokaal bewaarde rechten of statussen worden bij het doorsturen nooit vertrouwd (KO-5). _Versie 3.2:_ **elke handeling krijgt een eigen idempotentiesleutel** (een unieke sleutel die bij elke nieuwe poging gelijk blijft), gebonden aan het account en de aanmelding; aan de hand daarvan herkent de server een handeling die hij al verwerkte. **De technieker achter de handeling is altijd de gebruiker van de sessie**, nooit een waarde uit de wachtrij. Een handeling blijft hoogstens 7 dagen in de wachtrij (A49).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | US-44, US-45, US-49 |
| KO-13 | _Nieuw in versie 3.1._ **Privégsm** (V46, antwoorden offline). Op een privégsm bewaart de toepassing niets meer dan op een werkgsm, gebruikt ze geen andere gegevens of functies van de gsm voor het offline werken (afgeleid uit "persoonsgegevens enkel opslaan als het nodig is", `docs/tech-stack.md`), en gelden dezelfde wisregels. De privacydocumentatie (issue #88, KO-10) vermeldt dat klantgegevens tijdelijk op privégsm's kunnen staan (A53).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | US-43 AC-8          |

---

## 14. Aandachtspunten voor ontwerp (_nieuw in versie 3_)

Dit zijn punten die de designer moet bekijken. **Het zijn geen keuzes**: een structurele keuze wordt een voorstel voor
een nieuwe ADR, en een nieuwe dependency of een wijziging aan de beveiligingsinstellingen vraagt de goedkeuring van Jurgen (`CLAUDE.md`).

1. **Installeerbare webtoepassing en lokale opslag.** Er is vandaag geen offline-mechanisme in de toepassing. Offline raadplegen in een webtoepassing vraagt
   doorgaans een service worker, een manifest (voor het icoon op het beginscherm, US-48) en opslag in de browser.
   Welke opslag, welke bibliotheek (of geen) en hoe dat zich verhoudt tot de regel "data lezen enkel via Drizzle, vanuit
   server-code" (ADR-0002) is een structurele keuze: een nieuwe ADR. _Versie 3.1:_ de techniekers gebruiken ook iPhones
   (V49). Volgens het technisch vooronderzoek van 21/12/2026 (buiten de repository; ter info, geen keuze) kan Safari
   bewaarde gegevens van een website wissen na ongeveer 7 dagen zonder gebruik, tellen apps op het beginscherm daarvoor
   apart, en ondersteunt Safari geen synchronisatie op de achtergrond. Daarom mag een niet doorgestuurde handeling nooit
   lang enkel op de gsm staan. _Versie 3.4:_ US-48 is nu Must: op een iPhone is het beginscherm verplicht om offline te werken (V58a, A52). Te testen op een echt toestel. Ook de vraag om "blijvende opslag" bij de browser hoort hierbij.
2. **Content-Security-Policy.** De CSP blijft zoals beslist (ADR-0009); ze bevat `connect-src 'self'`, dus synchroniseren
   met de eigen toepassing past daarbinnen. Na te gaan in `src/lib/security-headers.ts` of een service worker of manifest
   een extra richtlijn vraagt (bv. voor workers of het manifest). Elke wijziging aan de CSP vraagt de goedkeuring van Jurgen.
3. **`cacheComponents` en de statische schil** (ADR-0004, ADR-0009). De pagina-schil wordt vooraf gerenderd en de gegevens
   per verzoek. Kiest het ontwerp voor een service worker (of iets vergelijkbaars) die pagina's of antwoorden bewaart, dan mag die geen gegevens van de ene gebruiker aan de andere
   tonen, geen verouderde schil na een nieuwe release blijven tonen, en geen antwoorden van Server Actions bewaren.
   Offline kan de server de sessiecontrole van `getAuthState` (ADR-0008) niet doen: de gsm moet zelf de 7 dagen bewaken (KO-3).
4. **Uitschakelen en sessies offline.** Uitschakelen en het intrekken van een sessie werken pas bij het volgende contact
   met de server (ADR-0008, rest-risico). Het ontwerp beschrijft wat de gsm tot dan toont en wanneer hij zelf wist (A43, V50).
   _Versie 3.2:_ ook het scherm dat na een uitgeschakeld account of een verlopen aanmelding toont wat niet doorgestuurd werd (US-43 AC-2, AC-3),
   en de controles bij ontvangst (leeftijd, vorige aanmelding, replay, tijdstip, US-46 AC-8 tot AC-10; KO-5, KO-12).
5. **Conflictafhandeling** (_versie 3.1_: nu altijd nodig, US-44 tot US-47 zijn Must). Oppikken en afmelden gebruiken nu een versiecontrole: een gewijzigde taak geeft
   online "Deze taak is intussen gewijzigd". Een offline handeling met een oude versie zou zo altijd geweigerd worden;
   het ontwerp moet de regels uit V48 en A46 vertalen (welke wijziging is een conflict, welke niet). Verder: geen dubbele
   afmelding bij een tweede verzending (bestaande "stille bevestiging" en de unieke afmelding per taak), en de juiste volgorde van oppikken en afmelden.
   _Versie 3.1:_ nieuw is de **geweigerde afmelding** (hoofdstuk 8) die kantoor verwerkt (US-47 AC-4); het ontwerp bepaalt waar kantoor
   die ziet en hoe "uren overnemen" zich verhoudt tot de bestaande urencorrectie (US-12). Het vooronderzoek merkt op dat
   handelingen die pas na een nieuwe release doorgestuurd worden, niet op build-gebonden mechanismen mogen steunen; dat is een punt voor de ADR, geen keuze hier.
6. **Tijd.** ADR-0007 en de bestaande acties gebruiken de klok van de database. De klok van een gsm kan fout staan. Het ontwerp
   bepaalt hoe het tijdstip op de gsm bewaard en getoond wordt naast het tijdstip van ontvangst (US-47, V53), en wat dat
   betekent voor de export, die nu op de dag van afmelden filtert. _Versie 3.2:_ het tijdstip van de gsm wordt bij ontvangst gecontroleerd (A50, US-46 AC-10).
7. **Auditlogboek.** `pickUpTask` staat nu op de uitzonderingenlijst van het auditlogboek (ADR-0007). Offline oppikken
   komt er (US-45, Must sinds versie 3.1), dus dat moet herbekeken worden; ook het verwerken van een geweigerde afmelding wordt gelogd. Een nieuwe synchronisatie-actie of -route valt onder de bestaande guardtests
   (autorisatie en auditlogboek).
8. **Testbaarheid.** End-to-end tests met Playwright moeten offline kunnen gaan (de browser offline zetten), op de bestaande
   desktop- en gsm-projecten, met het offline-mechanisme dat het ontwerp kiest (bv. een service worker) actief in de test. Synchronisatie- en conflictregels horen in
   zuivere functies met unit tests; de controle bij het doorsturen in actie- en databasetests. Een test op een echte iPhone
   en Android-gsm (manueel, door Jurgen) is nodig, omdat de opslag per browser verschilt. De passieve ZAP-scan moet de nieuwe
   bestanden mee bekijken (bv. een service worker of manifest, als het ontwerp daarvoor kiest).
9. **Interactie met de parallelle wijziging "kalenderplanning".** Herplant kantoor een taak (bv. door ze in een kalender te
   verschuiven) terwijl de technieker offline is, dan toont zijn gsm het oude uur tot de volgende synchronisatie (US-41, US-42, V55).
   Hoe vaker er herpland wordt, hoe belangrijker de waarschuwing bij oude gegevens. Bij het samenvoegen van beide analyses:
   nummers controleren (deze wijziging gebruikt US-40 en hoger, A40 en hoger, V40 en hoger) en het versienummer afstemmen.
10. **Bestaande teksten.** Het ontwerp zegt nu bij V17 "offline werken zit niet in scope", en toont bij geen verbinding
    "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw." Beide moeten herbekeken worden voor de schermen van de technieker.
11. **Huisstijl.** Het icoon en de naam op het beginscherm (US-48) hangen af van de huisstijl (issue #227); tot die goedgekeurd is, geldt de huidige stijl.
12. **Uitloggen en gebruikerswissel** (_nieuw in versie 3.1_). Het ontwerp beschrijft de schermen van US-44 AC-5 (uitloggen met
    niet doorgestuurde handelingen) en US-43 AC-7 (andere gebruiker op een gedeelde gsm), en hoe het wissen volledig gebeurt,
    ook uit tussentijdse opslag van de browser (KO-3). _Versie 3.4_ (V57, beslist): geen automatisch afmelden; aanmelden met een ander
    account kan enkel na uitloggen (US-43 AC-7), dus er is geen scherm om van gebruiker te wisselen zonder uit te loggen.
13. **Kleiner beginnen kan nog** (_nieuw in versie 3.1, gewijzigd in versie 3.4_). Alle offline-stories zijn nu Must, ook US-48. Blijkt het
    geheel te groot voor één bouwronde, dan kan de designer voorstellen om eerst US-40 tot US-43 en US-48 (raadplegen, en op een iPhone
    het beginscherm dat daarvoor nodig is) op te leveren en daarna US-44 tot US-47 en US-49 (handelen), als twee aparte pull requests. Dat is een volgorde, geen kleinere scope; Jurgen beslist.
