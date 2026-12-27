# Ontwerp epic: Offline raadplegen, oppikken en afmelden (wijziging 2)

|                    |                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Onderwerp**      | taakplanning, wijziging 2: offline raadplegen, oppikken en afmelden door de technieker                                                                                                                                                                                                                                                                                                                        |
| **Status**         | Ontwerp offline 3.13, ter goedkeuring door Jurgen (eventueel samen met de klant). BT-O01 tot BT-O08 zijn gebouwd (#280 tot #287), fase 2 niet; US-40, US-41 AC-1 tot AC-5, US-42, US-43 AC-4 en AC-6 en US-48 AC-3 en AC-4 zijn af, de rest staat op Gepland (#250). Offline 3.12 (#348): materialen in een offline afmelding, beslist door Jurgen in #266 (K-O3); voorstellen K-O9 en K-O10 ter goedkeuring. |
| **Gebaseerd op**   | [`docs/analysis/taakplanning-offline.md`](../analysis/taakplanning-offline.md) offline 3.12 (beslissing #266, verwerkt via #270 en PR #344); daarvoor offline 3.6 (goedgekeurd met de merge van PR #239), met de beslissingen van 21/12/2026 19:39 (V48, V50, V57, V58a); de gewijzigde criteria in [`taakplanning.md`](../analysis/taakplanning.md) (US-08 AC-4)                                             |
| **Basisontwerp**   | [`docs/design/taakplanning.md`](taakplanning.md): schermen G1 tot B7, datamodel, bouwtaken BT-01 tot BT-22. Wat daar verandert, staat in hoofdstuk 11.                                                                                                                                                                                                                                                        |
| **Vooronderzoek**  | [`docs/research/2026-12-21-offline-onderzoek.md`](../research/2026-12-21-offline-onderzoek.md) (ter info; geen beslissing)                                                                                                                                                                                                                                                                                    |
| **ADR**            | [ADR-0013 Offline opslag en synchronisatie](../adr/0013-offline-opslag-en-synchronisatie.md) (status Beslist, 22/12/2026, #268)                                                                                                                                                                                                                                                                               |
| **Issues**         | Epic en bouwen: #250. Klantvragen: #238. Huisstijl: #227 (nog niet goedgekeurd: standaard shadcn-thema).                                                                                                                                                                                                                                                                                                      |
| **Mockups**        | [`docs/design/screens/taakplanning-offline/index.html`](screens/taakplanning-offline/index.html)                                                                                                                                                                                                                                                                                                              |
| **Klantprototype** | [Claude Design-canvas](https://claude.ai/artifact/J68NmoJ3odb5L7LCWDVv3w) (privé: enkel Jurgen ziet het; hij beslist of hij het met de klant deelt). De HTML-schetsen hierboven blijven de werkspecificatie.                                                                                                                                                                                                  |
| **Datum**          | 25/12/2026 (offline 3.12; ontwerp bijgewerkt 27/12/2026, #348); offline 3.13 (BT-O08) 27/12/2026                                                                                                                                                                                                                                                                                                              |

## Leeswijzer

**In gewone taal.** De technieker ziet op zijn gsm een kleine balk bovenaan zodra hij geen verbinding heeft: "Offline ·
bijgewerkt vandaag om 07:45". Hij kan zijn taken van vandaag gewoon openen, bellen, het adres openen, een taak oppikken en
afmelden. Wat hij offline doet, staat in zijn lijst als "nog niet doorgestuurd", met een teller bovenaan. Zodra er weer
verbinding is (en de app open is), stuurt de gsm alles in de juiste volgorde door en ziet hij per handeling "Doorgestuurd"
of "Niet aanvaard", met de reden en de raad om kantoor te bellen. Kantoor ziet een geweigerde afmelding bovenaan het
takenoverzicht en in de taak, met de uren en notities, en kiest **Uren overnemen** of **Afwijzen**. Uitloggen wist alles van
de gsm; staat er nog iets klaar zonder verbinding, dan vraagt de app eerst of hij echt wil uitloggen. Op een iPhone werkt
offline enkel vanuit de app op het beginscherm; in Safari legt de app uit hoe je ze daar zet.

**Materialen (offline 3.12, beslist door Jurgen in #266).** Zonder verbinding kiest de technieker bij het afmelden ook de
gebruikte materialen, uit de lijst die op zijn gsm staat (zonder prijzen), of hij vult "Ander materiaal" in. Uren,
materialen en notities gaan samen door, als één geheel. Heeft kantoor intussen een van die materialen uitgeschakeld, dan
wordt de hele afmelding niet aanvaard: de technieker ziet waarom, kantoor ziet alles bij de taak en beslist. Bij het
overnemen kiest kantoor per uitgeschakeld materiaal of het als "ander materiaal" mee komt of niet (_voorstel_ K-O9). Voor de
prijs en de startdatum van de facturatie telt de dag op de gsm als de klok van de gsm betrouwbaar was, anders de dag
waarop de server de afmelding ontving.

**Wat er nieuw is aan schermen.** Geen nieuwe hoofdschermen voor kantoor; de technieker krijgt drie kleine schermen
erbij (T4 Doorsturen, T5 Niet doorgestuurd, T6 Op het beginscherm zetten) en een dialoog bij het uitloggen. De bestaande
schermen T1, T2, T3, G1, B1, B3 en B4 krijgen een offline-toestand of een extra blok (hoofdstuk 11). Sinds offline 3.12
heeft T3 offline ook het blok Materialen, en heeft B3 een variant voor een afmelding met een uitgeschakeld materiaal.

**Voorstel om in twee fases op te leveren** (analyse, hoofdstuk 14 punt 13; Jurgen beslist): **fase 1 raadplegen**
(US-40 tot US-43, US-48, US-08 AC-4; bouwtaken BT-O01 tot BT-O08) en **fase 2 handelen** (US-44 tot US-47, US-49; BT-O09 tot
BT-O18, met de materialen van offline 3.12). Fase 1 is op zichzelf bruikbaar en heeft geen conflictrisico. Zie hoofdstuk 9.

**Wat Jurgen moet beslissen** staat in hoofdstuk 12: keuzes K-O1 tot K-O10 (K-O3 is beslist in #266; K-O9 en K-O10 zijn nieuw
in offline 3.12), de vragen A-1 tot A-7 uit ADR-0013 en N-1 tot N-5, elk als korte vraag met advies.

| Hoofdstuk | Inhoud                                       |
| --------- | -------------------------------------------- |
| 1         | Wijzigingslog                                |
| 2         | Schermoverzicht                              |
| 3         | Navigatie                                    |
| 4         | Toestanden op de gsm                         |
| 5         | Schermen in detail                           |
| 6         | Rechten en serverregels                      |
| 7         | Datamodel                                    |
| 8         | Technische aanpak                            |
| 9         | Bouwtaken (BT-O01 tot BT-O18), in twee fases |
| 10        | Traceerbaarheid                              |
| 11        | Wijzigingen aan bestaande schermen           |
| 12        | Open vragen en keuzes voor Jurgen            |
| 13        | Voorstellen buiten de analyse                |

---

## 1. Wijzigingslog

| Versie                               | Datum      | Issue      | Wat veranderde                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------ | ---------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| offline 3.13 (bouw BT-O08)           | 27/12/2026 | #287       | Afronding van fase 1: e2e-stroom raadplegen, [toestelchecklist](../quality/toestelchecklist-offline.md) (nog niet uitgevoerd op echte toestellen) en [privacydocumentatie](../quality/privacy-offline.md). ZAP bezoekt ook de snapshot-route; geen nieuwe uitzondering.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| offline 3.12 (beslissing #266)       | 25/12/2026 | #270, #348 | Ontwerp verwerkt op 27/12/2026 (#348), aangevuld na de review van PR #365 (K-O10 (b) raakt US-05 en vraagt eerst een criterium; bewijs van US-47 AC-5 en AC-6 met de selectie in de run; berekening van de 32 kB; `materialChoices` begrensd; variant `b3-taak.html?state=klok`). Analyse offline 3.12 verwerkt: beslissing Jurgen in #266, alle drie optie a. K-O3 is **beslist** (12.1). (1) **Materialen offline** in dezelfde afmelding: T3 offline met het blok Materialen uit de bewaarde lijst zonder prijzen en "Ander materiaal" (5.4), materiaallijst in de snapshot en in de store `materials` (6.4, 7.3), materialen in de handeling (6.2 regel 4, lichaam tot 32 kB), in T2, T4, T5 en de dialoog Uitloggen. (2) **Uitgeschakeld materiaal**: hele afmelding `rejected` / `material_disabled` (6.3), tabel `rejected_completion_materials` (7.1), meldtekst (5.3), balk B1 (5.10) en B3 (5.11). (3) **Dag van het werk**: `completed_at` = tijdstip van de gsm als de klokcontrole slaagt, anders het tijdstip van ontvangst; kolom `device_time_trusted` (7.1, 7.2). _Voorstellen_ ter goedkeuring: **K-O9** (overnemen met een keuze per uitgeschakeld materiaal) en **K-O10** (overnemen vanuit Opgepikt bij dezelfde technieker; geen tweede afmelding zolang er een wacht, reden `pending_exists`). Nieuwe bouwtaak **BT-O18** (materiaallijst op de gsm); BT-O09 tot BT-O16 aangevuld; traceerbaarheid voor US-41 AC-6, US-44 AC-9, AC-10, US-46 AC-12, US-47 AC-5, AC-6 en de gewijzigde criteria. Mockups: `t3-afmelden.html` (herschreven), `t2-taak.html` (`?state=materiaal-uit`, materialen), `b1-taken.html` (`?state=materiaal`), `b3-taak.html` (materialen, "Telt voor prijs en facturatie"), nieuw `b3-taak-materiaal.html`, `t4`, `t5`, `t-uitloggen` (materialen), `index.html`. |
| offline 3.11 (bouw BT-O07)           | 25/12/2026 | #286       | Uit de bouw van het beginscherm: nieuwe lijst "Uit de bouw (BT-O07)" onder 5.7. US-48 AC-3 en AC-4 zijn gebouwd.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| offline 3.10 (bouw BT-O06)           | 23/12/2026 | #285       | Uit de bouw van het uitloggen: nieuwe lijst "Uit de bouw (BT-O06)" onder 8.5 (wat de proxy van RSC-verzoeken ziet, hoe de gsm "verbinding" vaststelt, twee berichten tussen tabbladen, account uitgeschakeld en verlopen, G1 na een navigatie zonder paginalading, **Uitloggen** in de kop van de schil, het formulier op G1 staat in de HTML van de server maar is geblokkeerd tot er gewist is). US-08 AC-4 en US-43 AC-6 zijn gebouwd. Beslissing #334: het markeercookie volgt de `Secure`-regel van de sessiecookies.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| offline 3.9 (beslissing #311)        | 23/12/2026 | #311       | Beslissing Jurgen 23/12/2026, #311: de drie keuzes uit BT-O05 (PR #309) staan nu in de tekst. (a) Onder een taak in de schil staat in fase 1 "Oppikken en afmelden kan enkel met verbinding." (verdwijnt in fase 2, #312). (b) Is de verbinding terug, dan linkt de schil naar de gewone pagina's, want dan gaat de server voor. (c) In de schil blijft "Offline" staan tot een bijwerking lukt; "Bijwerken lukt nu niet" staat enkel op de online pagina's. Bijgewerkt: 4.1, 5.1, 5.2, 5.3, 8.3; mockups `t1-mijn-taken.html` en `t2-taak.html` (varianten voor fase 1 en "verbinding terug", ook in `index.html`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| offline 3.9 (bouw BT-O05)            | 23/12/2026 | #284       | Uit de bouw van de schil. 5.1: de schil toont "Offline" tot een bijwerking lukt; "Bijwerken lukt nu niet" staat op de online pagina's. 5.2 en 5.3, fase 1: onder een taak staat "Oppikken en afmelden kan enkel met verbinding."; is de verbinding terug, dan linken de kaarten, tabs en knoppen van de schil naar de gewone pagina's ("Openen", "Taak openen om op te pikken of af te melden"). De kop van de schil heeft nog geen **Uitloggen** (BT-O06). 8.3: `/my-tasks/<nr>/complete` gaat naar `#/taak/<nr>` en `?tab=done` naar `#/afgewerkt`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| offline 3.8 (bouw BT-O04)            | 23/12/2026 | #283       | 8.6, fase 1: de provider werkt de kopie bij en wist ze bij 401 `signed_out`, 401 `session_expired`, 403 `account_inactive` en 403 `forbidden`; een antwoord zonder onze foutcode wist niets. De doorverwijzing naar G1, het `BroadcastChannel` en het wissen bij uitloggen komen met BT-O06. Hoofdstuk 9 en 10: US-41 AC-5 is pas volledig met BT-O05, dat de bewaarde kopie toont.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| offline 3.7 (bouw BT-O03)            | 23/12/2026 | #282       | 7.3: terugval bij een mislukt wissen en wisteller. Hoofdstuk 10: US-43 AC-8 komt vrij na AC-1 tot AC-5.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| offline 3.6 (beslissing #292)        | 23/12/2026 | #292       | Beslissing Jurgen: de terugval naar de schil na 5 seconden (of zonder verbinding) geldt enkel voor navigaties naar `/my-tasks` en alles daaronder. Elke andere navigatie gaat gewoon naar het netwerk (8.3, BT-O01).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| offline 3.6 (bouw BT-O01)            | 22/12/2026 | #280       | Uit de bouw: de service worker geeft een navigatieverzoek ongewijzigd door aan het netwerk (met eigen opties ziet de server `Sec-Fetch-Mode: same-origin` in plaats van `navigate`, en daar steunt BT-O06 op). De tijdelijke iconen worden per klant gegenereerd (`src/app/apple-icon.tsx`) in plaats van als bestanden in `public/`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| offline 3.6 (ontwerp, herreview 3)   | 22/12/2026 | #250       | Herreview van PR #258 (na c3c421b), rond de retry: BT-O06 beschrijft de proxyregel (`/login?reason=signed-out` met markeercookie → 303 naar `?retry=1`, enkel voor een navigatie; RSC en prefetch houden de 401), de route bij `retry=1` met de vaste pagina, en de regel en test voor `no-cors`/`cors`. Testen bijgewerkt: "geen lus" verwacht hoogstens 2 navigaties; proxytest voor `?retry=1`; de unit test van `LocalDataGuard` met het cookie nog aanwezig geschrapt (kan online niet). De vaste pagina beweert niet dat de gsm gewist is, **Opnieuw proberen** wijst naar `/login?reason=signed-out`, **Bel kantoor** enkel met `COMPANY_PHONE`; restrisico bij crashmoment 1 (8.5, ADR-0013). Mockup `g1-aanmelden.html?state=vaste-pagina`, ook in `index.html`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| offline 3.6 (ontwerp, herreview 2)   | 22/12/2026 | #250       | Herreview van PR #258 (na 56c2d8b): regel (b) van de proxy enkel voor een GET **zonder** `Sec-Fetch-Mode` (een GET met `no-cors` of `cors` krijgt de 401; unit test erbij). "Je bent uitgelogd" zonder naam, met de neutrale tekst van G1 (5.8, mockup `t-uitloggen.html`). Uitzondering `/offline?…` in 8.3 en BT-O01: meteen de bewaarde schil, opgezocht zonder zoekterm; de schil negeert `?signed-out` zonder cookie of vlag en wist nooit op basis van de parameter. Geen serverlus: na één extra poging (`retry=1`) antwoordt `/auth/finish-sign-out` met een vaste pagina zonder gegevens (8.5). G1-melding met de variant "niet gewist" en zonder telefoonnummer (mockup). Laatste uitweg "websitegegevens wissen" in de toestelchecklist (BT-O08).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| offline 3.6 (ontwerp, herreview)     | 22/12/2026 | #250       | Herreview van PR #258 (na 0a02e57): wegnavigeren in het uitlogpad altijd met een volledige documentnavigatie (`location.replace` naar `/auth/finish-sign-out` of `/offline?signed-out`, nooit de router of een hash-wissel), met de e2e-test "offline uitloggen, daarna terug"; zin "geen van die paden" in 8.5 en ADR-0013 met die voorwaarde. Proxy: een GET buiten `/api/*` zonder `RSC`, `Next-Action` en `Next-Router-Prefetch` krijgt ook een 303 (oudere browsers zonder `Sec-Fetch-Mode`), de rest een 401; tests aangepast. Een 401 van de proxy is geen "niet bereikbaar" (8.6). Vlag pas weg als het cookie weg is; nieuwe G1-melding "Uitloggen is nog niet helemaal klaar" zonder lus (5.9, mockup `g1-aanmelden.html?state=niet-afgerond`). Cookie en vlag ook bij `visibilitychange`. "Stuurt door" wordt "weigert" (8.5, A-5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| offline 3.6 (ontwerp, derde review)  | 22/12/2026 | #250       | Derde review van PR #258: met het markeercookie weigert de proxy elk verzoek behalve `/auth/finish-sign-out` (navigatie 303, al de rest 401, ook RSC, prefetch en Server Actions; niets uitgevoerd), met CSP en HSTS op dat vroege antwoord, en tests met een RSC-verzoek en een POST naar een Server Action (8.5). Vlag in dezelfde IndexedDB-database (store `control`), wissen door de stores leeg te maken in één transactie, geen `deleteDatabase`, verbindingen sluiten bij `versionchange` en `BroadcastChannel` (7.3). Bij `event.persisted` altijd herladen, met het restrisico van één beeld. Volgorde eerst cookie, dan vlag; schil, provider en G1 lezen beide bij het openen; `reason=signed-out` wist stil; twee crashmomenten beschreven (5.8, 5.9, 8.5). Nieuwe keuze K-O8 (typecheck van `sw.js` in CI). ADR-0013 bijgewerkt. Geen mockups gewijzigd.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| offline 3.6 (ontwerp, tweede review) | 21/12/2026 | #250       | Tweede review van PR #258: markeercookie `SameSite=Lax` met de levensduur van het sessiecookie, gecontroleerd vóór `updateSession`; `pageshow`-handler tegen de terugknop (bfcache); `BroadcastChannel` "signing-out" en geen schrijfacties van de sync na de vlag; vlag eerst lezen in de schil en op G1 (stil wissen na een crash); "wat dit garandeert" en de restrisico's (ook iPhone: Safari en de app apart aangemeld) in 5.8, 8.5 en ADR-0013; T6 en de dialoog Uitloggen vermelden Safari; `pnpm typecheck` is een CI-wijziging.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| offline 3.6                          | 21/12/2026 | #250       | Analyse offline 3.6 (goedgekeurd met PR #239); basis van dit ontwerp. Zie het wijzigingslog van [taakplanning-offline.md](../analysis/taakplanning-offline.md).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| offline 3.6 (ontwerp)                | 21/12/2026 | #250       | Ontwerp na review van PR #258. Uitloggen: markering (vlag en cookie `__Host-sign_out_pending`) vóór het wissen, de service worker blijft tot het afronden, de proxy stuurt bij het cookie naar de route handler `/auth/finish-sign-out` (geen pagina, geen `Clear-Site-Data`). Opruimstap op G1 voor verlopen, uitgeschakeld en `signed_out`. T5 met "mogelijk niet doorgestuurd". `already_completed` enkel voor de eigen afmelding (aanname AO-1), anders `not_assigned`. Snapshot geeft geweigerde afmeldingen van hoogstens 7 dagen. `tsconfig.sw.json`. Limiet per minuut in de route (was PO-3). Bouwvolgorde #250/#251 (K-O7). Hoofdstuk 12 als losse vragen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| offline 3.6 (ontwerp, eerste versie) | 21/12/2026 | #250       | Eerste ontwerp van de epic, op basis van analyse offline 3.6. Nieuw: schermen T4, T5, T6, de dialoog Uitloggen met niet-doorgestuurde handelingen, offline-toestanden van T1, T2, T3 en G1, het blok "Offline afmelding niet aanvaard" in B1 en B3, tabellen `offline_actions` en `rejected_completions`, bouwtaken BT-O01 tot BT-O17, voorstel ADR-0013. Basisontwerp aangevuld (lijst Epics, verwijzingen bij T1, T2, T3, G1, B1, B3, B4, V17).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

---

## 2. Schermoverzicht

Codes zoals in het basisontwerp (G = gemeenschappelijk, T = technieker, B = backoffice). Een **toestand** is een
variant van een bestaand scherm; die staat in de mockups als `?state=`.

### Technieker (gsm)

| Code | Scherm of toestand                      | Doel                                                                                                                           | User stories                                                              | Mockup                      |
| ---- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | --------------------------- |
| —    | **Verbindingsbalk** (onderdeel)         | Bovenaan T1 tot T4: offline, ouderdom, teller van wat nog niet doorgestuurd is, waarschuwingen                                 | US-42, US-49 AC-1, AC-3, AC-5, US-44 AC-8                                 | in `t1-mijn-taken.html`     |
| T1   | Mijn taken: online, offline en wachtrij | Taken van vandaag zonder verbinding; labels "nog niet doorgestuurd" en "niet aanvaard"; lege en "niet beschikbaar"-toestanden  | US-40, US-41, US-42, US-44 AC-1, US-45 AC-1, US-49 AC-1, AC-3, US-48 AC-3 | `t1-mijn-taken.html`        |
| T2   | Taak: offline                           | Taakdetail uit de bewaarde kopie; offline oppikken; nog niet doorgestuurd; niet aanvaard met uren en materialen                | US-40 AC-2, AC-4, AC-6, US-44 AC-4, US-45, US-46 (ook AC-12), US-49 AC-6  | `t2-taak.html`              |
| T3   | Afmelden: offline                       | Zelfde formulier, met materialen uit de bewaarde lijst (zonder prijzen) en de uitleg dat de afmelding later doorgestuurd wordt | US-44 AC-1, AC-3, AC-9, US-41 AC-6, US-05 AC-7 (offline)                  | `t3-afmelden.html`          |
| T4   | **Doorsturen** (nieuw)                  | Per handeling: taak, soort, uren, tijdstip, stand (wacht, doorgestuurd, niet aanvaard met reden); "Nu doorsturen"              | US-49, US-44 AC-2, AC-4, US-45 AC-3, AC-4                                 | `t4-doorsturen.html`        |
| T5   | **Niet doorgestuurd** (nieuw)           | Eenmalige lijst na een verlopen aanmelding of een uitgeschakeld account, daarna wissen                                         | US-43 AC-2, AC-3, US-46 AC-3, AC-8                                        | `t5-niet-doorgestuurd.html` |
| T6   | **Op het beginscherm zetten** (nieuw)   | Uitleg voor iPhone (verplicht om offline te werken) en Android (aanbevolen)                                                    | US-48                                                                     | `t6-beginscherm.html`       |
| —    | Dialoog **Uitloggen** (nieuw)           | Uitloggen met nog niet doorgestuurde handelingen, in twee stappen                                                              | US-44 AC-5, US-43 AC-1, AC-7                                              | `t-uitloggen.html`          |
| G1   | Aanmelden: na uitloggen en offline      | Bevestiging dat de gsm gewist is; offline uitgelogd; verlopen; uitgeschakeld                                                   | US-43 AC-1, AC-2, AC-3, AC-6, AC-7, US-08 AC-4                            | `g1-aanmelden.html`         |

### Kantoor (laptop)

| Code | Scherm of toestand                                                   | Doel                                                                                                                        | User stories                       | Mockup                   |
| ---- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------ |
| B1   | Takenoverzicht: geweigerde afmeldingen                               | Balk bovenaan met de offline afmeldingen die wachten op een beslissing; label in de rij                                     | US-47 AC-4, US-46 AC-12            | `b1-taken.html`          |
| B3   | Taak: offline afgemeld en niet aanvaard                              | Tijdlijn met beide tijdstippen; blok "Offline afmelding niet aanvaard" met **Uren en materialen overnemen** en **Afwijzen** | US-47 AC-1, AC-3, AC-4, AC-5, AC-6 | `b3-taak.html`           |
| B3   | Taak: afmelding met uitgeschakeld materiaal (_voorstel_ K-O9, K-O10) | Zelfde blok, met de materialen en welke uitgeschakeld is; bij overnemen een keuze per uitgeschakeld materiaal               | US-46 AC-12, US-47 AC-4            | `b3-taak-materiaal.html` |
| B4   | Exporteren                                                           | Geen nieuw scherm; het bestand krijgt een kolom "Ontvangen" (hoofdstuk 5, B4)                                               | US-47 AC-2                         | geen (tekstwijziging)    |

Totaal: 3 nieuwe schermen (T4, T5, T6), 1 nieuwe dialoog, en toestanden op 7 bestaande schermen. 11 mockupbestanden plus
`index.html` (offline 3.12: `b3-taak-materiaal.html` erbij).

**Waarom de offline-toestanden in een eigen map staan** en de bestaande mockups in `docs/design/screens/taakplanning/`
niet aangepast zijn: online verandert er voor de gebruiker (bijna) niets aan T1, T2 en T3 (de balk en de labels verschijnen
enkel offline of met een wachtrij). Tegelijk past de facturatie-epic T3 aan (materialen, US-05 AC-7). Eigen bestanden
vermijden dat twee ontwerpen hetzelfde mockupbestand wijzigen; de hoofdsessie kan ze later samenvoegen. Sinds offline 3.12
neemt `t3-afmelden.html` het blok Materialen van `../taakplanning-facturatie/t-afmelden-materialen.html` over, met de
offline-teksten; het blok zelf is hetzelfde (één component in de code, 8.7).

---

## 3. Navigatie

```mermaid
flowchart TD
    G1[G1 Aanmelden] -->|technieker| T1[T1 Mijn taken]
    T1 -->|tik op taak| T2[T2 Taak]
    T2 -->|Oppikken, ook offline| T2
    T2 -->|Afmelden| T3[T3 Afmelden]
    T3 -->|Taak afmelden: online doorgestuurd, offline bewaard| T1
    T1 -->|tik op teller 'nog niet doorgestuurd'| T4[T4 Doorsturen]
    T4 -->|tik op handeling| T2
    T4 -->|Nu doorsturen| T4
    T1 -->|Uitloggen| UIT{Nog iets niet doorgestuurd?}
    UIT -->|nee| WIS[Gsm wissen] --> G1
    UIT -->|ja, verbinding| SEND[Eerst doorsturen] --> WIS
    UIT -->|ja, geen verbinding| DLG[Dialoog Uitloggen]
    DLG -->|Aangemeld blijven| T1
    DLG -->|Toch uitloggen + bevestigen| WIS
    T1 -.->|aanmelding verlopen of account uitgeschakeld, met wachtrij| T5[T5 Niet doorgestuurd]
    T5 -->|Ik heb het doorgegeven of genoteerd| WIS
    T1 -.->|iPhone in Safari: banner| T6[T6 Op het beginscherm zetten]
    T6 -->|Terug| T1

    B1[B1 Takenoverzicht] -->|balk: offline afmelding wacht| B3[B3 Taak]
    B3 -->|Uren en materialen overnemen; bij een uitgeschakeld materiaal eerst een keuze, K-O9| B3
    B3 -->|Afwijzen met reden| B3
```

- Offline navigeert de technieker binnen de **offline-schil** (hoofdstuk 8.3): dezelfde schermen, uit de bewaarde kopie.
  Het adres in de adresbalk is dan `/offline#…`; in een app op het beginscherm ziet hij dat niet.
- Wat offline niet bewaard is (tab Afgewerkt, taken voor morgen of later, een taak die niet bewaard is), opent de melding
  "Niet beschikbaar zonder verbinding" (US-40 AC-4), nooit een foutpagina van de browser.
- Kantoor werkt altijd online (A44); er verandert niets aan de navigatie van kantoor, behalve de balk in B1.

---

## 4. Toestanden op de gsm

### 4.1 Verbinding en bewaarde gegevens

```mermaid
stateDiagram-v2
    [*] --> Leeg: eerste keer, of na wissen
    Leeg --> Actueel: Mijn taken geopend met verbinding (snapshot gelukt)
    Actueel --> Offline: geen verbinding
    Offline --> Actueel: verbinding terug en bijwerken gelukt
    Actueel --> BijwerkenMislukt: bijwerken mislukt (zwak bereik)
    BijwerkenMislukt --> Actueel: volgende poging lukt
    Offline --> Verouderd: laatste bijwerking niet van vandaag
    Verouderd --> Actueel: verbinding terug en bijwerken gelukt
    Actueel --> Gewist: uitloggen, aanmelding verlopen, account uitgeschakeld
    Offline --> Gewist: uitloggen (bevestigd) of aanmelding verlopen (klok van de gsm)
    Verouderd --> Gewist: idem
    Gewist --> [*]
```

| Toestand          | Wat de technieker ziet (verbindingsbalk)                                                                                                                                                                                                                                                                          | Bron         |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Actueel (online)  | Geen balk (US-42 AC-4). De pagina's zijn de gewone online pagina's; de server gaat voor (US-41 AC-4).                                                                                                                                                                                                             | US-41, US-42 |
| Bijwerken mislukt | Enkel op de online pagina's (de gsm meldt een verbinding, maar de bijwerking mislukt): grijze balk "Bijwerken lukt nu niet · bijgewerkt om 07:45. We proberen het opnieuw." Het tijdstip verandert niet (US-41 AC-5). In de offline-schil komt deze tekst niet: daar blijft "Offline" staan (zie onder de tabel). | US-41 AC-5   |
| Offline           | Grijze balk: "**Offline** · bijgewerkt vandaag om 07:45" en "Wijzigingen van kantoor zie je pas als je weer verbinding hebt."                                                                                                                                                                                     | US-42 AC-1   |
| Verouderd         | Amber balk: "**Offline** · Deze gegevens zijn van gisteren 21:10. Ze kloppen mogelijk niet meer. Maak verbinding of bel kantoor: 014 00 00 00."                                                                                                                                                                   | US-42 AC-2   |
| Leeg (offline)    | Geen lijst, wel: "Er staan nog geen taken op deze gsm. Open de app een keer met verbinding…"                                                                                                                                                                                                                      | US-40 AC-5   |
| Verbinding terug  | Pas na een geslaagde bijwerking verdwijnt de balk; een verborgen `role="status"`-zone zegt "Je bent weer online. Je taken zijn bijgewerkt." (geen focuswissel). In de offline-schil linken de kaarten, tabs en knoppen dan naar de gewone pagina's (5.2, 5.3).                                                    | US-42 AC-3   |

**In de offline-schil** (beslissing Jurgen 23/12/2026, #311): de schil wordt enkel getoond omdat een pagina niet geladen kon
worden. Ze toont daarom "Offline" (of "verouderd") tot een bijwerking van de bewaarde kopie lukt, ook als de gsm al een
verbinding meldt; een mislukte bijwerking houdt de balk op "Offline". "Bijwerken lukt nu niet" staat enkel op de online
pagina's, waar de pagina zelf wel geladen is. Lukt de bijwerking, dan is de toestand "Verbinding terug": de balk verdwijnt en
de schil linkt naar de gewone pagina's, omdat met verbinding de server voorgaat (US-41 AC-4). Meldt de gsm dat de verbinding
weg is (gebeurtenis `offline`), dan staat er op elk scherm meteen "Offline".

"Niet van vandaag" = de laatste geslaagde bijwerking was vóór 00:00 van de huidige kalenderdag (Belgische tijd, klok van
de gsm), zoals US-42 AC-2. "Vandaag" in de lijst is de dag van de laatste bijwerking (A40).

### 4.2 Een handeling in de wachtrij (fase 2)

```mermaid
stateDiagram-v2
    [*] --> Wacht: oppikken of afmelden zonder verbinding
    Wacht --> Bezig: verbinding en app open
    Bezig --> Doorgestuurd: server aanvaardt (of had ze al aanvaard)
    Bezig --> NietAanvaard: server weigert volgens A46 (kantoor ziet een afmelding)
    Bezig --> Wacht: netwerkfout of server tijdelijk onbereikbaar
    Bezig --> NietDoorgestuurd: aanmelding verlopen, vorige aanmelding, ouder dan 7 dagen, account uitgeschakeld
    Doorgestuurd --> [*]: na de volgende bijwerking
    NietAanvaard --> [*]: kantoor verwerkte ze, of 7 dagen na de handeling
    NietDoorgestuurd --> [*]: technieker bevestigt op T5, daarna gewist
```

| Stand van een handeling | Tekst in T1, T2 en T4                                                                                                                                       | Wie ziet wat                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Wacht                   | "Opgepikt, nog niet doorgestuurd" / "Afgemeld, nog niet doorgestuurd"; in T4 "Wacht op verbinding"                                                          | Enkel de technieker; kantoor ziet nog de oude stand (US-45 AC-2)      |
| Bezig                   | "Bezig met doorsturen…" (enkel in T4 en op de knop)                                                                                                         | Technieker                                                            |
| Doorgestuurd            | "Doorgestuurd" (groen vinkje met tekst); daarna verdwijnt het label                                                                                         | Technieker; kantoor ziet de taak Opgepikt of Afgewerkt                |
| Niet aanvaard           | "Niet aanvaard" met de reden en "Bel kantoor"; bij een afmelding ook "Kantoor ziet je uren en beslist." (met materialen: "je uren, materialen en notities") | Technieker (lezen); kantoor ziet de geweigerde afmelding (US-47 AC-4) |
| Niet doorgestuurd       | Enkel op T5, eenmalig                                                                                                                                       | Technieker; kantoor ziet niets (US-46 AC-3, AC-8)                     |

Een handeling verdwijnt nooit stil (KO-7): "Doorgestuurd" blijft zichtbaar tot de volgende geslaagde bijwerking, "Niet
aanvaard" tot kantoor ze verwerkte (hoogstens 7 dagen, US-49 AC-6), "Niet doorgestuurd" tot de technieker het bevestigt.

---

## 5. Schermen in detail

Algemene regels uit het basisontwerp blijven gelden (datums `ma 23/11`, uren `1u30`, statuslabels altijd met tekst,
tikdoelen minstens 44 px, foutmelding onder het veld). Aanvullend voor deze epic:

- **De verbindingsbalk** staat direct onder de kopbalk, op T1, T2, T3 en T4. Ze is een `role="status"`-zone met
  `aria-live="polite"`; een wijziging wordt voorgelezen zonder dat de focus verspringt (US-42 AC-3, US-49 AC-3, KO-8). De
  stand staat altijd in tekst; kleur en icoon zijn extra.
- **Een knop die offline niet werkt** (tab Afgewerkt) blijft zichtbaar, is `aria-disabled` en zegt waarom: "Afgewerkt (niet
  zonder verbinding)". Tikken toont de melding "Niet beschikbaar zonder verbinding" (KO-8, US-40 AC-4).
- **De bestaande tekst** "Dat is niet gelukt. Controleer je internetverbinding en probeer opnieuw." blijft voor kantoor en
  voor een technieker zonder offline-ondersteuning (iPhone in Safari). Op een gsm met offline-ondersteuning komt bij
  oppikken en afmelden zonder verbinding niet langer die fout, maar de bewaring in de wachtrij (analyse hoofdstuk 14 punt 10).
- **Meldteksten van de server** (redenen) staan op één plaats in de code (`src/lib/offline/messages.ts`), zodat T1, T2, T4 en
  T5 hetzelfde zeggen.

### 5.1 Verbindingsbalk (onderdeel van T1 tot T4)

Volgorde als er meerdere dingen tegelijk gelden (één balk, hoogstens drie regels, het belangrijkste eerst):

1. **Aanmelding verloopt binnen 24 uur en er staat iets klaar** (US-44 AC-8, A55), amber: "Je aanmelding verloopt morgen om
   08:12. Maak vóór dan verbinding, anders worden 2 handelingen niet doorgestuurd."
2. **Offline / verouderd / bijwerken mislukt** (4.1). "Bijwerken lukt nu niet" enkel op de online pagina's; in de
   offline-schil blijft "Offline" (of de amber balk "verouderd") staan tot een bijwerking lukt (beslissing Jurgen 23/12/2026,
   #311).
3. **Teller** (US-49 AC-1), als knop naar T4: "**2 nog niet doorgestuurd** · Bekijk". Daaronder: "Wordt doorgestuurd zodra
   je verbinding hebt." Op een iPhone (app op het beginscherm): "Wordt enkel doorgestuurd terwijl de app open is. Open de
   app als je weer bereik hebt." (US-49 AC-5).
   Is er iets niet aanvaard, dan een rode regel: "**1 handeling niet aanvaard** · Bekijk" (naar T4).
4. **Alles doorgestuurd** (US-49 AC-3), groen, eenmalig na de laatste aanvaarde handeling: "Alles is doorgestuurd naar
   kantoor." Verdwijnt bij de volgende navigatie.

Met verbinding, actuele gegevens en een lege wachtrij is er geen balk. In de offline-schil betekent "met verbinding": de
laatste bijwerking is gelukt, niet enkel dat de gsm een verbinding meldt.

### 5.2 T1 Mijn taken (offline-toestanden)

- **Online** (ongewijzigd, BT-11): Server Component zoals nu. Nieuw is enkel: (a) heeft de wachtrij iets, dan toont een kleine
  Client Component de teller en de labels bij de betrokken taken (US-49 AC-1 "met of zonder verbinding"); (b) op een iPhone
  in Safari de banner van US-48 AC-3 (zie T6).
- **Offline**:
  - Kop zoals nu (naam, **Uitloggen**), daaronder de verbindingsbalk.
  - Tabs **Te doen** en **Afgewerkt (niet zonder verbinding)**, die laatste uitgeschakeld (zie boven).
  - Groepen: **Bezig** (opgepikte taken, ook van een vorige dag, A40) en **Vandaag · ma 23/11** (Toegewezen en Opgepikt,
    gesorteerd op startuur zoals online, US-40 AC-1). Geen "Te laat", "Morgen" of latere dagen, want die staan niet op de gsm.
    Onder de lijst: "Taken voor morgen en later zie je als je weer verbinding hebt."
  - Kaarten zoals online, met daarbij het label van de wachtrij: "Opgepikt, nog niet doorgestuurd" (amber omlijning en
    tekst) of "Afgemeld, nog niet doorgestuurd" (groene omlijning en tekst), of "Niet aanvaard · bel kantoor" (rood).
    Een offline afgemelde taak blijft in de lijst staan tot de volgende bijwerking na het aanvaarden (dan staat ze in de tab
    Afgewerkt, zoals online).
  - **Fase 1** (zolang oppikken en afmelden offline niet gebouwd zijn, #312): een opgepikte kaart toont offline enkel
    "Opgepikt om 07:48", zonder "tik om af te melden".
- **Verbinding terug, in de offline-schil** (beslissing Jurgen 23/12/2026, #311): zodra een bijwerking lukt (4.1), verdwijnt de
  balk en linkt de schil naar de gewone pagina's, want dan gaat de server voor (US-41 AC-4). Gewone links, dus een volledige
  paginalading:
  - een kaart opent `/my-tasks/<nr>` in plaats van `#/taak/<nr>`, en toont weer "tik om af te melden";
  - de tab **Afgewerkt** is een gewone tab naar `/my-tasks?tab=done`, zonder "(niet zonder verbinding)";
  - de bedrijfsnaam in de kop gaat naar `/my-tasks`;
  - "Taken voor morgen en later zie je als je weer verbinding hebt." en "Nieuwe taken zie je als je weer verbinding hebt."
    verdwijnen;
  - stond de melding "Niet beschikbaar zonder verbinding" (tab Afgewerkt), dan wordt ze "**Je bent weer online.**" met de knop
    **Openen** naar `/my-tasks?tab=done`.
- **Lege toestanden**:
  - Nog niets bewaard (US-40 AC-5): "Er staan nog geen taken op deze gsm. Open de app een keer met verbinding, dan kan je je
    taken van vandaag ook zonder bereik bekijken."
  - Bewaard, maar geen taken vandaag: "Je hebt vandaag geen taken. Nieuwe taken zie je als je weer verbinding hebt."
- **Na offline afmelden**: groene melding bovenaan: "Afmelding bewaard. Ze wordt doorgestuurd zodra er verbinding is."
- **Rechten**: enkel wat op de gsm van dit account bewaard is (US-43 AC-6). De bewaarde kopie bevat enkel eigen taken (de
  server selecteert, hoofdstuk 6).

### 5.3 T2 Taak (offline)

- **Inhoud**: dezelfde blokken als online (statuslabel, `Taak #1042`, klantnaam, soort werk, datum en startuur, geschatte
  duur, locatie met **Open in kaarten**, klant met **Bellen** en opmerking, instructies), uit de bewaarde kopie (US-40 AC-2).
  De links naar kaarten en bellen werken zoals online (US-40 AC-6); of de kaarten-app offline werkt, valt erbuiten.
- **Fase 1, offline** (beslissing Jurgen 23/12/2026, #311): enkel lezen. Onder de taak staat "Oppikken en afmelden kan enkel
  met verbinding." Geen knop **Oppikken** of **Afmelden**. Een opgepikte taak toont bovenaan het amber blok "Opgepikt om
  08:12". Die tekst geldt tot fase 2 en verdwijnt dan (#312); vanaf dan gelden de toestanden hieronder.
- **Verbinding terug, in de offline-schil** (beslissing Jurgen 23/12/2026, #311): zodra een bijwerking lukt (4.1), staat onder
  de taak in de plaats van die tekst de knop **Taak openen om op te pikken of af te melden**, een gewone link naar
  `/my-tasks/<nr>` (volledige paginalading, de server gaat voor). **← Mijn taken** gaat dan naar `/my-tasks`.
- **Toegewezen, offline** (fase 2): grote knop **Oppikken**. De bevestiging zegt: "Taak oppikken? Je hebt geen verbinding. Je oppikking
  wordt op deze gsm bewaard en doorgestuurd zodra er verbinding is. Tot dan ziet kantoor de taak nog als Toegewezen." Knoppen
  **Ja, ik vertrek** en **Annuleren** (focus op Annuleren, zoals BT-12). Na bevestigen: label "Opgepikt, nog niet
  doorgestuurd" en de knop **Afmelden** (US-45 AC-1).
- **Opgepikt, nog niet doorgestuurd**: amber blok "Opgepikt om 08:12 op deze gsm · nog niet doorgestuurd. Kantoor ziet dit
  pas als je weer verbinding hebt." en knop **Afmelden**.
- **Afgemeld, nog niet doorgestuurd**: groen omlijnd blok "Afgemeld om 11:47 op deze gsm · nog niet doorgestuurd" met de
  uren, de materialen (omschrijving, aantal, eenheid; "ander materiaal" met dat label; nooit een prijs) en de notities
  (lezen). Geen knop: wijzigen kan niet (zoals online, US-05 AC-5).
- **Niet aanvaard** (US-44 AC-4, US-45 AC-4, US-46): rood blok bovenaan, met de focus na het openen:
  - Afmelding: "**Je afmelding is niet aanvaard.** Deze taak is niet meer aan jou toegewezen. Kantoor ziet je uren, materialen
    en notities en beslist. Bel kantoor: 014 00 00 00." en daaronder "Jouw afmelding: 1u30 · ma 23/11 om 15:10", de
    materialen en "Notitie: …". Uren en materialen blijven zichtbaar tot kantoor beslist (hoogstens 7 dagen, US-49 AC-6).
    Geen knop om opnieuw in te dienen. Zonder materialen valt "materialen" weg uit de tekst en de lijst.
  - **Materiaal intussen uitgeschakeld** (US-46 AC-12, mockup `?state=materiaal-uit`): "**Je afmelding is niet aanvaard.**
    Kantoor heeft intussen een materiaal uit de lijst gehaald: **Condensafvoerpomp**. Daarom is je hele afmelding niet
    aanvaard, ook je uren niet. Er gaat niets verloren: kantoor ziet je uren, materialen en notities en beslist. Bel kantoor:
    014 00 00 00." In de lijst van de afmelding staat bij dat materiaal het label "niet meer in de lijst". Onderaan: "Opnieuw
    afmelden of iets wijzigen kan niet. Kantoor regelt het verder." Geen knop **Afmelden**, ook al staat de taak op de server
    nog op Opgepikt (_voorstel_ K-O10). Online toont T2 hetzelfde blok (de server leest de geweigerde afmelding in `pending`).
  - Oppikking: "**Je oppikking is niet aanvaard.** Deze taak is geannuleerd door kantoor. Je hoeft niets meer te doen." Na de
    volgende bijwerking verdwijnt de taak (US-46 AC-5, US-41 AC-2).
  - De redenen (één bron, `messages.ts`):

    | Reden (code)           | Tekst voor de technieker                                                                                                                                                                                     | Wanneer (A46, US-46)                                                               |
    | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
    | `not_assigned`         | "Deze taak is niet meer aan jou toegewezen."                                                                                                                                                                 | Aan een collega gegeven, teruggezet naar Open, onbekend (AC-5, AC-6)               |
    | `reset`                | "Kantoor heeft deze taak intussen teruggezet, bv. omdat de klant niet thuis was."                                                                                                                            | Teruggezet van Opgepikt naar Toegewezen (AC-6)                                     |
    | `cancelled`            | "Deze taak is geannuleerd door kantoor."                                                                                                                                                                     | Geannuleerd (AC-5, AC-7)                                                           |
    | `clock`                | "Het tijdstip van je gsm klopt niet. Zet de klok van je gsm juist."                                                                                                                                          | Klokcontrole (AC-10)                                                               |
    | `pickup_refused_clock` | "Je oppikking werd niet aanvaard omdat het tijdstip van je gsm niet klopte."                                                                                                                                 | AC-11                                                                              |
    | `already_completed`    | "Je had deze taak al afgemeld, met andere uren."                                                                                                                                                             | Zelf al afgemeld op een tweede toestel, andere uren (aanname AO-1, niet in A46)    |
    | `material_disabled`    | "Kantoor heeft intussen een materiaal uit de lijst gehaald: <omschrijving>. Daarom is je hele afmelding niet aanvaard, ook je uren niet." (bij meer dan één: "… materialen uit de lijst gehaald: <a>, <b>.") | Materiaal uitgeschakeld, verder past de afmelding (AC-12; beslissing #266)         |
    | `pending_exists`       | "Je had deze taak al afgemeld. Kantoor beslist nog over die afmelding."                                                                                                                                      | Tweede afmelding terwijl een eerdere geweigerde afmelding wacht (_voorstel_ K-O10) |

    Werd de taak afgemeld door een collega, dan krijgt de technieker `not_assigned` (de taak was dan aan die collega gegeven);
    zo lekt het werk van een collega niet.

    De omschrijving bij `material_disabled` is die van het materiaal zoals op de gsm bewaard (geen prijs, geen gegevens van
    collega's); de server geeft de `priceItemId`'s van de uitgeschakelde materialen terug (`disabledMaterialIds`), de gsm zoekt de
    omschrijving in zijn eigen handeling.

    Bij een **afmelding** komt er altijd achter: "Kantoor ziet je uren en beslist. Bel kantoor: <nummer>." (met materialen: "je
    uren, materialen en notities"). Bij een
    **oppikking**: "Bel kantoor als dit niet klopt: <nummer>." (zonder `COMPANY_PHONE` zonder nummer, zoals nu).
- **Taak niet bewaard** (een oud adres, een taak van morgen): "Deze taak is niet beschikbaar zonder verbinding." met de knop
  **Terug naar mijn taken** (US-40 AC-4). Is de verbinding terug (4.1), dan wordt het "**Je bent weer online.**" met de knop
  **Openen** naar `/my-tasks/<nr>` (#311); **Terug naar mijn taken** gaat dan naar `/my-tasks`.
- **Rechten**: enkel taken uit de bewaarde kopie van dit account. Een ander nummer geeft dezelfde melding als een taak die
  niet bewaard is.

### 5.4 T3 Afmelden (offline)

- Zelfde formulier als online (uren per kwartier met de stepper, 0u15 tot 16u00, notitie tot 2000 tekens; US-44 AC-3), met
  dezelfde foutmeldingen, gecontroleerd met hetzelfde Zod-schema (`completionSchema`) in de browser.
- Boven het formulier een grijs blok: "Je hebt geen verbinding. Je afmelding wordt op deze gsm bewaard en doorgestuurd zodra
  er verbinding is."
- Knop **Taak afmelden** → T1 met "Afmelding bewaard. Ze wordt doorgestuurd zodra er verbinding is." (US-44 AC-1).
- De afmelding blijft bewaard als de app sluit of de gsm herstart (IndexedDB, hoofdstuk 8.4).
- **Materialen** (US-44 AC-9, US-05 AC-7; beslist door Jurgen in #266, optie a; mockup `t3-afmelden.html`): hetzelfde blok
  **Materialen** als online (facturatie-ontwerp, "T3 Afmelden, blok Materialen"): titel met "(niet verplicht)", gekozen
  regels met **−** en **+** en **Verwijderen**, knop **+ Materiaal toevoegen** met de dialoog op volle schermhoogte (zoeken na
  2 letters, aantal met snelkeuzes, **Ander materiaal** met omschrijving en eenheid), dezelfde foutmeldingen en dezelfde
  grens van 30 regels (US-60 AC-3, AC-4; O-10 van de facturatie). Verschillen offline:
  - **Zoeken gebeurt op de gsm**, in de materiaallijst uit de laatste bijwerking (store `materials`, 7.3): enkel materialen die
    toen actief waren, met omschrijving en eenheid, **nooit een prijs** (A57, US-43 AC-5). Een nieuw materiaal van kantoor
    staat er pas na een bijwerking (US-41 AC-6).
  - Bovenaan de dialoog een grijs blok: "Je hebt geen verbinding. Je zoekt in de materiaallijst op deze gsm (bijgewerkt
    vandaag om 07:45). Nieuwe materialen van kantoor zie je pas als je weer verbinding hebt." (tijdstip = laatste geslaagde
    bijwerking, zoals de verbindingsbalk).
  - Niets gevonden: "Niets gevonden in de lijst op deze gsm. Is het nieuw of staat het er niet bij? Kies "Ander materiaal"."
  - **Geen lijst op de gsm** (bv. de kopie is van vóór de release met materialen; mockup `?state=geen-lijst`): geen zoekveld,
    maar "De materiaallijst staat nog niet op deze gsm. Kies "Ander materiaal" en beschrijf wat je gebruikte. Kantoor kijkt het
    na." De focus gaat naar **Ander materiaal**.
  - Het grijze blok boven het formulier zegt: "… doorgestuurd zodra er verbinding is. Uren, materialen en notities gaan samen
    door."
  - De gsm controleert de materialen met hetzelfde Zod-schema als de server (`materialLinesSchema`, gedeeld met de
    facturatie-epic), maar beslist niet of een materiaal nog actief is: dat doet de server bij het doorsturen (US-44 AC-10,
    KO-5). Een materiaal dat na het afmelden uit de lijst verdwijnt, blijft gewoon in de bewaarde afmelding staan.
  - Uren, materialen en notities vormen **één handeling** met één idempotentiesleutel (KO-12): de server aanvaardt alles of
    niets (US-44 AC-10).
- **Online met iets in de wachtrij voor deze taak** (bv. de oppikking wacht nog): de afmelding gaat ook via de wachtrij,
  achter de oppikking (hoofdstuk 8.6, regel "één weg per taak").

### 5.5 T4 Doorsturen (nieuw)

- **Doel**: zien wat nog niet bij kantoor is, en of het aanvaard werd (US-49 AC-2).
- **Bereikbaar**: via de teller in de verbindingsbalk (T1 tot T3). Pad `/my-tasks/outbox` online, `/offline#/doorsturen` offline.
- **Inhoud**: titel "Nog niet doorgestuurd", korte uitleg ("Wat je zonder verbinding deed, staat hier tot kantoor het heeft."),
  daarna per handeling een kaart, oudste eerst (dat is ook de volgorde van doorsturen, US-45 AC-3):
  - taak: `#1042 · Bakkerij De Gouden Korst · ma 23/11`;
  - soort: **Oppikken** of **Afmelden**, bij afmelden de uren (`1u30`), het aantal materialen ("2 materialen", weggelaten
    als er geen zijn) en het begin van de notitie;
  - tijdstip op de gsm: "gedaan om 08:12";
  - stand: "Wacht op verbinding", "Bezig met doorsturen…", "Doorgestuurd" of "Niet aanvaard" met de reden (tabel 5.3);
  - bij een handeling die bijna 7 dagen oud is of als de aanmelding binnen 24 uur verloopt: "Kan nog doorgestuurd worden tot
    di 24/11 om 08:12." (US-49 AC-7).
- **Actie**: knop **Nu doorsturen** (US-49 AC-4), enkel als er iets wacht. Zonder verbinding is ze `aria-disabled` met de tekst
  "Nu doorsturen (geen verbinding)". Tijdens het versturen: "Bezig met doorsturen…". Mislukt het, dan: "Doorsturen lukte niet.
  We proberen het straks opnieuw." en de handelingen blijven "Wacht op verbinding".
- **Op een iPhone**: onder de titel "Op een iPhone wordt enkel doorgestuurd terwijl de app open is." (US-49 AC-5).
- **Lege toestand**: "Alles is doorgestuurd. Er staat niets meer op deze gsm dat kantoor nog niet heeft." met **Terug naar mijn
  taken**.
- **Tik op een handeling** → T2 van die taak.
- **Rechten**: enkel de eigen handelingen van dit account (US-43 AC-7, KO-4).

### 5.6 T5 Niet doorgestuurd (nieuw)

- **Wanneer**: eenmalig, als de server een handeling niet meer kan aanvaarden en er niets van bewaart: aanmelding ouder dan 7
  dagen (US-43 AC-2, ook offline volgens de klok van de gsm), handeling van een vorige aanmelding of ouder dan 7 dagen (US-46
  AC-8), of account uitgeschakeld (US-43 AC-3, US-46 AC-3). Zonder handelingen in de wachtrij wordt er meteen gewist en komt
  G1, zonder T5.
- **Waar het getoond wordt**: in de offline-schil (verlopen volgens de klok van de gsm) en op **G1**, via de opruimstap van G1
  (5.9). Een pagina met een verlopen sessie of een uitgeschakeld account gaat via `/auth/session-expired` of `/auth/inactive`
  naar `/login?reason=…`; de provider van `(technician)` draait daar niet meer, dus G1 zelf moet de gsm opruimen.
- **"Niet" of "mogelijk niet" doorgestuurd** (gekozen, review #258): de server controleert de sessie vóór de idempotentiesleutel
  (6.2), en een antwoord kan onderweg verloren gaan. Een handeling die de gsm al eens verstuurde zonder een antwoord te krijgen,
  kan dus wel verwerkt zijn. De gsm houdt per handeling bij of ze ooit verstuurd werd (`attempts`):
  - nooit verstuurd: "**Niet doorgestuurd**";
  - wel verstuurd, geen antwoord: "**Mogelijk niet doorgestuurd.** Vraag kantoor na of dit al binnen is."
    Waarom deze keuze en niet "opzoeken op sleutel bij een verlopen sessie": (1) offline (verlopen volgens de klok van de gsm)
    kan de gsm niets opzoeken, dus de tekst is daar sowieso nodig; (2) bij een uitgeschakeld account mag de server niets meer
    beantwoorden (V50); (3) een verlopen sessie blijft voor de server "niets meer" (ADR-0008), zonder een tweede, smallere ingang.
    Het geval is zeldzaam (antwoord verloren én daarna de sessie verlopen) en kantoor kan het in B3 nakijken.
- **Inhoud**: bij het openen worden de taak- en klantgegevens al gewist; enkel de lijst van niet doorgestuurde handelingen
  blijft (met het korte label dat bij het bewaren werd vastgelegd: taaknummer, klantnaam, datum).
  - Titel bij verlopen: "**Je aanmelding is verlopen**". Tekst: "Je meldde je meer dan 7 dagen geleden aan. Deze handelingen
    zijn daarom niet doorgestuurd naar kantoor. Geef ze door aan kantoor of noteer ze, voor je verdergaat."
  - Titel bij uitgeschakeld: "**Je account is uitgeschakeld**". Tekst: "Kantoor heeft je account uitgeschakeld. Deze handelingen
    zijn niet doorgestuurd. Geef ze door aan kantoor of noteer ze."
  - Per handeling: taak, soort, uren, materialen (omschrijving, aantal, eenheid; US-43 AC-2, AC-3, US-46 AC-3), notitie
    (volledig), tijdstip op de gsm.
  - Knop **Bel kantoor** (`tel:`, als `COMPANY_PHONE` ingesteld is; offline uit de bewaarde instellingen).
  - Hoofdknop **Ik heb dit doorgegeven of genoteerd**. Daarna wordt alles gewist en komt G1 met de melding van het geval.
- **Toegankelijkheid**: titel krijgt de focus; de lijst is een gewone lijst (`<ul>`), geen tabel.
- **Rechten**: enkel op de gsm, enkel van het account dat de handelingen deed. Er gaat niets naar de server.

### 5.7 T6 Op het beginscherm zetten (nieuw)

- **Banner op T1 (iPhone, in Safari, niet vanaf het beginscherm)** (US-48 AC-3): "**Werk je soms zonder bereik?** Zet de app
  op je beginscherm. Enkel daar werkt ze zonder verbinding. **Hoe?**" → T6. Niet weg te klikken (het is op een iPhone
  verplicht om offline te werken), wel compact (twee regels).
- **Tip op T1 (Android, in de browser)**: "Tip: zet de app op je beginscherm, dan open je ze sneller, ook zonder verbinding.
  **Hoe?**" met **Niet nu** (verbergt de tip 30 dagen, _voorstel_; een vlag zonder persoonsgegevens). Op Android is het aanbevolen, niet
  verplicht (A52).
- **T6, iPhone**:
  1. "Tik onderaan in Safari op **Deel** (het vierkantje met de pijl omhoog)."
  2. "Kies **Zet op beginscherm**." (eventueel eerst naar beneden scrollen)
  3. "Tik op **Voeg toe**."
  4. "Open de app via het nieuwe icoon **FrisAir Planning** en **meld je daar opnieuw aan**. De app op het beginscherm is apart
     van Safari." (US-48 AC-3, V58a)
  - Daaronder: "In Safari werkt de planning gewoon met verbinding, maar niet zonder." (US-48 AC-4)
  - En: "De app op het beginscherm en Safari zijn apart aangemeld. Log je uit in de app, dan blijf je in Safari aangemeld. Log
    daar ook uit als je de iPhone doorgeeft."
- **T6, Android (Chrome)**: "Tik rechtsboven op **⋮** (drie puntjes) → **Toevoegen aan startscherm** of **App installeren** →
  **Installeren**." Andere browsers (V58b): "Zoek in het menu van je browser naar 'Toevoegen aan startscherm'."
- **Op een laptop of in de app op het beginscherm**: geen banner, geen tip. T6 blijft bereikbaar via de link "Werken zonder
  verbinding" onderaan T1 (US-48 AC-4: de uitleg blijft bereikbaar).
- **Naam en icoon** op het beginscherm: "<bedrijfsnaam> Planning" (uit `NEXT_PUBLIC_COMPANY_NAME`, anders "Planning"), en een
  tijdelijk icoon in de huidige stijl tot de huisstijl (#227) goedgekeurd is (K-O6).
- **Rechten**: iedereen die aangemeld is als technieker.

**Uit de bouw (BT-O07):**

- **Laptop of ander toestel op T6**: beide uitlegversies, elk onder een eigen kop. Een iPhone (of iPad) en een Android-gsm zien
  enkel hun eigen versie.
- **Fase 1**: T6 zegt nog niet dat wat je zonder verbinding doet, enkel doorgestuurd wordt terwijl de app open is (dat komt met
  fase 2).
- **Offline-schil**: geen tip en geen link "Werken zonder verbinding", want T6 zelf wordt niet bewaard.
- **Kleuren**: banner, tip en kaders gebruiken de tokens van het thema, niet de blauwe en amberkleurige vlakken van de mockups.
- **"Niet nu"**: 30 dagen (N-5), bewaard in de store `control`; wissen en uitloggen brengen de tip niet terug.

### 5.8 Uitloggen (dialoog, nieuw) en gedeelde gsm

- **Volgorde, altijd** (review #258, B1 en B1d): (1) eventueel eerst doorsturen; (2a) **eerst** het markeercookie
  `__Host-sign_out_pending` zetten (`document.cookie`, synchroon: het staat er zodra de regel klaar is); (2b) **daarna** de vlag
  "uitloggen bezig" in de store `control` en (3) het wissen van de gsm, samen in **één** IndexedDB-transactie (7.3, 8.5);
  (4) uitloggen bij de server (navigatie naar `/auth/finish-sign-out`, 8.5); (5) de service worker pas uitschrijven als het
  uitloggen afgerond is. Lukt (4) niet, dan rondt de server het af bij het eerstvolgende verzoek (8.5). Wat er gebeurt bij een
  crash tussen deze stappen, staat in 8.5 ("Crashmomenten").
- **Wat dit garandeert** (review #258): zolang het markeercookie op het toestel staat, voert de server **niets** uit en toont hij
  niets van het vorige account: geen pagina, geen RSC-ophaling (ook geen prefetch), geen Server Action, geen API-antwoord, ook
  niet via een link van buitenaf (het cookie is `SameSite=Lax`, net als het sessiecookie) of vanuit een tabblad dat nog openstaat;
  de app toont na het zetten van het cookie niets meer van het vorige account, ook niet in een tweede tabblad (`BroadcastChannel`)
  of na een crash (de schil, de provider van `(technician)` en G1 lezen eerst cookie en vlag, ook bij `visibilitychange`), op
  voorwaarde dat elk wegnavigeren een volledige documentnavigatie is (`location.replace`, nooit de router), zie 8.5. Een pagina uit de bfcache
  (terugknop) wordt altijd opnieuw geladen; het oude beeld kan daarbij één beeld lang zichtbaar zijn (restrisico, 8.5). Wat het
  **niet** garandeert, staat bij de restrisico's van 8.5 en in ADR-0013: iemand die het markeercookie met de hand verwijdert; een
  aparte sessie in Safari naast de app op het beginscherm (iPhone); en "vergeten uit te loggen" (A51).
- **iPhone**: de app op het beginscherm en Safari hebben elk hun eigen koekjes en opslag. Uitloggen in de app beëindigt een
  aanmelding in Safari niet, en omgekeerd. Wie op dezelfde iPhone ook in Safari aanmeldde, logt daar apart uit.
- **Zonder handelingen in de wachtrij**: zoals nu, zonder dialoog. De app volgt de volgorde hierboven; G1 toont "Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm." (US-43 AC-1).
- **Met handelingen, met verbinding**: de knop toont "Bezig met doorsturen…"; de app stuurt eerst door (US-44 AC-5). Lukt
  alles, dan uitloggen zoals hierboven. Is iets **niet aanvaard**, dan wordt niets verzwegen: de dialoog toont dat de
  afmelding bij kantoor ligt ("Kantoor ziet je uren en beslist.") en logt daarna uit (de geweigerde afmelding staat op de
  server, er gaat niets verloren).
- **Met handelingen, zonder verbinding** (of doorsturen mislukt), stap 1:
  - Titel: "Nog 2 handelingen niet doorgestuurd"
  - Tekst: "Je hebt geen verbinding. Log je nu uit, dan worden deze handelingen niet doorgestuurd en gewist van deze gsm."
  - Lijst: taak, soort, uren, materialen, notitie (US-44 AC-5).
  - Knoppen: **Aangemeld blijven** (hoofdknop, standaard, focus) en **Toch uitloggen** (outline, rode tekst).
  - Onderaan: "Geef je deze gsm door aan een collega? Log dan uit als je weer verbinding hebt." (V57, gedeelde gsm)
  - Op een iPhone, in de app op het beginscherm, bij elke uitlogdialoog en in de bevestiging na het uitloggen: "Ben je ook in
    Safari aangemeld? Log daar apart uit."
- **Stap 2** (na "Toch uitloggen"):
  - Titel: "Zeker uitloggen?"
  - Tekst: "Kantoor krijgt deze 2 handelingen dan niet. Je moet ze zelf aan kantoor doorgeven."
  - Knoppen: **Terug** (focus) en **Uitloggen en wissen** (rood).
- **Na uitloggen zonder verbinding**: alles op de gsm is gewist; het scherm toont "**Je bent uitgelogd.** Er staan geen
  taken of klantgegevens meer op deze gsm. Aanmelden kan zodra je weer verbinding hebt." Geen naam: na de documentnavigatie
  zijn geheugen en lokale opslag leeg, en een naam hoort niet in de URL (dezelfde neutrale tekst als op G1). Dit scherm hoort bij de offline-schil
  (`/offline?signed-out`) en verschijnt **altijd via een volledige documentnavigatie** (`location.replace`), nooit via state,
  `router.push`/`router.replace` of een hash-wissel in hetzelfde document (8.5, "Wegnavigeren"). Zo is het document met T1 of T2
  van Kevin, en de router-cache van Next.js in zijn geheugen, echt weg. De aanmelding bij de server wordt afgerond bij het eerste
  verzoek met verbinding, vóór de server iets toont: de proxy ziet het markeercookie en weigert alles behalve
  `/auth/finish-sign-out` (8.5), ook als de service worker er niet meer is.
- **Ander account op een gedeelde gsm** (US-43 AC-6, AC-7): er is geen knop "Ander account" en geen gebruikerswissel. G1 is
  niet bereikbaar zolang iemand aangemeld is (zoals nu: een aangemelde gebruiker gaat naar zijn startscherm). Een collega kan
  zich dus pas aanmelden na het uitloggen, en dat wist alles. Vergeten uit te loggen is een aanvaard restrisico (A51).
- **Toegankelijkheid**: modale dialoog zoals de bestaande (focus blijft erin, Escape = **Aangemeld blijven**, geen kruisje).

### 5.9 G1 Aanmelden (nieuwe meldingen)

| Geval                                         | Melding op G1 (groen of neutraal, `role="status"`)                                                                              | Bron                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Na uitloggen                                  | "Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm."                                                     | US-43 AC-1                    |
| Aanmelding verlopen (ook offline vastgesteld) | "Je sessie is verlopen. Meld je opnieuw aan." (bestaande tekst, ADR-0008)                                                       | US-43 AC-2                    |
| Account uitgeschakeld                         | "Je account is uitgeschakeld. Neem contact op met kantoor." (bestaande tekst)                                                   | US-43 AC-3, US-08 AC-4        |
| Offline (in de app op het beginscherm)        | Op de plaats van het formulier: "Geen verbinding. Aanmelden kan zodra je weer verbinding hebt." Het formulier is uitgeschakeld. | US-40 AC-4 (geen browserfout) |
| Uitloggen niet afgerond (zeldzaam)            | "Uitloggen is nog niet helemaal klaar", met **Opnieuw proberen** en **Bel kantoor**; geen formulier (`role="alert"`, stap 0)    | US-43 AC-1, AC-7              |

Er komt geen tekst die verraadt of een account bestaat; de bestaande regels van G1 blijven.

**Opruimstap op G1** (review #258, B2). Een kleine Client Component (`LocalDataGuard`) draait op elke opening van G1, met
`reason=disabled`, `reason=expired`, na uitloggen en ook zonder reden (er is dan geen sessie, anders stuurt G1 door naar het
startscherm). Zolang ze loopt (meestal een fractie van een seconde), toont G1 "Even geduld… We kijken of er nog gegevens van
een vorige aanmelding op deze gsm staan." en is het formulier niet bruikbaar (zodat niemand zich aanmeldt terwijl er nog gegevens van een
vorig account staan).

0. **Eerst afgerond uitloggen of de vlag** (review #258, B1d). Altijd stil wissen, **zonder iets te tonen**, ook geen T5 met de
   naam van het vorige account (die technieker koos zelf voor uitloggen of "Toch uitloggen" en zag de lijst al):
   - bij `reason=signed-out` (enkel `/auth/finish-sign-out` stuurt hierheen, nadat de server de sessie en het markeercookie
     wiste): alles wissen; de vlag **pas weghalen als het markeercookie echt weg is** (`document.cookie` bevat het niet meer);
     daarna de service worker uitschrijven en het formulier tonen. Op deze pagina navigeert de opruimstap **nooit automatisch**
     verder, zodat er geen lus kan ontstaan;
   - zonder `reason=signed-out`, maar met de vlag (bv. de app crashte na het wissen en het markeercookie ging daarna verloren):
     alles wissen, het markeercookie opnieuw zetten en naar `/auth/finish-sign-out`, dat terugstuurt met `reason=signed-out`.
   - **Lukt het niet** (het wissen of het weghalen van de vlag mislukt, bv. een fout van de opslag): geen nieuwe automatische
     poging. (Een markeercookie dat blijft staan, komt hier online niet: de proxy laat G1 dan niet door en de server toont de
     vaste pagina van 8.5, "Geen serverlus". De controle "vlag pas weg als het cookie weg is" blijft als vangnet.) G1 toont "**Uitloggen is nog niet helemaal klaar**"
     (`role="alert"`, mockup `?state=niet-afgerond`): "De gegevens van de vorige aanmelding zijn van deze gsm gewist, maar de app
     kon het uitloggen niet afronden. Tik op **Opnieuw proberen**. Lukt het niet, sluit de app dan helemaal en open ze opnieuw.
     Lukt het dan nog niet, bel kantoor." Knoppen **Opnieuw proberen** (hoofdknop: wissen en vlag opnieuw, zonder navigatie) en **Bel kantoor** (`tel:`, als `COMPANY_PHONE` ingesteld is). Kon het wissen
     zelf niet, dan begint de tekst met "De app kon het uitloggen niet afronden." (er wordt niet beweerd dat er gewist is; mockup `?state=niet-afgerond+niet-gewist`). Zonder `COMPANY_PHONE`
     valt de knop **Bel kantoor** weg (mockup `?state=niet-afgerond+geen-telefoon`). Het **formulier blijft weg** zolang de vlag staat: anders zou de vlag het volgende
     account bij zijn eerste opening meteen weer afmelden. Een lus is uitgesloten: enkel G1 zonder `reason=signed-out` stuurt
     automatisch door, en dat komt altijd terug met `reason=signed-out`, waar niet automatisch verder genavigeerd wordt. Op de
     server breekt de route een lus af na één extra poging (8.5, "Geen serverlus"). Blijft de vlag vastzitten, dan is de laatste
     uitweg de websitegegevens van de app wissen in de instellingen van de gsm (toestelchecklist, BT-O08).
1. Staan er geen lokale gegevens: niets te doen, het formulier verschijnt.
2. Staan er gegevens zonder wachtrij: alles wissen, zonder iets te tonen, dan het formulier.
3. Staat er een wachtrij: eerst **T5** (variant volgens `reason`: verlopen, uitgeschakeld; zonder reden de neutrale titel
   "Je bent niet meer aangemeld"), met de naam van het account erbij ("Handelingen van Kevin Wouters"). Na **Ik heb dit
   doorgegeven of genoteerd**: alles wissen, service worker uitschrijven, dan het formulier.

Dat T5 hier getoond wordt aan wie de gsm vasthoudt, volgt uit US-43 AC-2 en AC-3 (de technieker ziet het eenmalig) en valt
onder hetzelfde restrisico als A51: de vorige gebruiker logde niet zelf uit. Er komt **geen** `Clear-Site-Data`: dat zou de
wachtrij wissen vóór T5 getoond is (KO-7).

### 5.10 B1 Takenoverzicht (balk geweigerde afmeldingen)

- **Balk bovenaan** (amber, enkel als er geweigerde afmeldingen wachten): "**2 offline afmeldingen wachten op je beslissing.**
  De server kon ze niet automatisch aanvaarden. Bekijk de uren en materialen en beslis." Daaronder per afmelding een regel
  (hoogstens 5, daarna "en nog 3"): `#1043 Fam. Van Dyck · Kevin Wouters · 1u30 · reden: aan een collega gegeven` als link
  naar B3. Bij een uitgeschakeld materiaal (US-46 AC-12, mockup `?state=materiaal`): `… · reden: materiaal uitgeschakeld
(Condensafvoerpomp)`; bij meer dan twee: "(Condensafvoerpomp en nog 2)". De taak zelf staat dan nog op Opgepikt.
- **In de tabel**: bij de taak een tweede label naast de status: "Afmelding te verwerken" (amber, met tekst).
- **Lege toestand**: geen balk.
- **Rechten**: enkel backoffice. De balk leest enkel `rejected_completions` met status `pending`.

### 5.11 B3 Taak (offline afgemeld, niet aanvaard)

- **Tijdlijn** (US-47 AC-1): een offline handeling krijgt beide tijdstippen:
  - "Opgepikt om 08:12 (offline op de gsm; ontvangen om 09:40)";
  - "Afgemeld op ma 30/11 om 16:40 (offline op de gsm; ontvangen di 01/12 om 08:05)".
  - Online handelingen blijven zoals nu (één tijdstip).
- **Blok "Offline afmelding niet aanvaard"** (US-47 AC-4), boven de andere blokken, amber:
  - "Kevin Wouters meldde deze taak offline af, maar de taak was intussen aan Sarah Janssens gegeven. Beslis wat er met zijn uren en materialen gebeurt."
  - Velden: **Gewerkte uren** `1u30`; **Materialen (zoals ingevuld op de gsm)**: omschrijving en aantal met eenheid, "ander
    materiaal" met dat label, een uitgeschakeld materiaal met het rode label "Uitgeschakeld" (bij elke reden, niet enkel bij
    `material_disabled`), zonder materialen "Geen materialen gebruikt."; **Notities**; **Afgemeld op de gsm** `ma 23/11 om 15:10`;
    **Ontvangen** `ma 23/11 om 17:42`; **Telt voor prijs en facturatie** (US-47 AC-5, AC-6): "ma 23/11, de dag op de gsm (het
    tijdstip van de gsm klopte)" of, als de klokcontrole faalde, "di 24/11, de dag van ontvangst (het tijdstip van de gsm
    klopte niet)" (mockup `?state=klok`; de dialoog Overnemen noemt die dag ook);
    **Reden** (in kantoortaal: "aan een collega gegeven", "teruggezet naar Open", "teruggezet (klant niet thuis)", "geannuleerd",
    "tijdstip van de gsm onbetrouwbaar", "oppikking niet aanvaard (tijdstip van de gsm onbetrouwbaar)", "al afgemeld met andere
    uren", "materiaal intussen uitgeschakeld (Condensafvoerpomp)", "er wachtte al een afmelding van deze technieker").
  - Prijzen staan niet in dit blok: ze komen pas na het overnemen, in het blok Materialen en in het factuurvoorstel
    (facturatie-epic), met de prijs van de dag hierboven.
  - Knoppen: **Uren en materialen overnemen** (hoofdactie; zonder materialen **Uren overnemen**) en **Afwijzen** (outline).
  - Meerdere geweigerde afmeldingen voor dezelfde taak (bv. van twee techniekers): elk een eigen blok.
- **Dialoog Uren en materialen overnemen** (voorstel, zie K-O1):
  - Titel: "Uren en materialen van Kevin Wouters overnemen?" (zonder materialen "Uren van Kevin Wouters overnemen?")
  - Tekst: "De taak krijgt status Afgewerkt, met 1u30 en 2 materialen van Kevin Wouters, afgemeld op ma 23/11 om 15:10. Ze is
    daarna klaar om te factureren." Bij een taak die aan een collega gegeven was: "De toewijzing aan Sarah Janssens vervalt." Bij
    een geannuleerde taak: "De annulering wordt opgeheven."
  - Staat er een uitgeschakeld materiaal in: eerst de keuze per materiaal (zie hieronder, K-O9).
  - Knoppen: **Annuleren** (focus) en **Uren en materialen overnemen**.
  - Resultaat: "De uren en materialen van Kevin Wouters zijn overgenomen. De taak staat op Afgewerkt." Daarna gelden de gewone
    acties van Afgewerkt (Uren corrigeren, Materialen corrigeren uit de facturatie-epic, Markeer als gefactureerd). De
    materialen staan in het blok Materialen als "door Kevin Wouters" (bron technieker), met de prijs van de dag van het werk.
- **Afmelding met een uitgeschakeld materiaal** (US-46 AC-12, US-47 AC-4; mockup `b3-taak-materiaal.html`). Dit stond open in
  de analyse (hoofdstuk 14 punt 5). **_Voorstel_ ter goedkeuring van Jurgen (K-O9 en K-O10):**
  - **Blok**: "Kevin Wouters meldde deze taak offline af, met een materiaal dat intussen uitgeschakeld is: **Condensafvoerpomp**.
    Daarom is de hele afmelding niet aanvaard en staat de taak nog op Opgepikt. Beslis wat er met zijn uren en materialen
    gebeurt." De materialen staan in een kleine tabel met de kolom **In de lijst?**: "Uitgeschakeld" (rood label), "Ja" of
    "Ander materiaal".
  - **Overnemen kan vanuit Opgepikt** bij dezelfde technieker (K-O10): de taak gaat van Opgepikt naar Afgewerkt, het
    oppiktijdstip blijft. Bij een collega die de taak opgepikt heeft, blijft de bestaande regel (eerst terugzetten).
  - **Keuze per uitgeschakeld materiaal** in de dialoog (K-O9), een groep keuzerondjes met als legende "Condensafvoerpomp · 1
    stuk is uitgeschakeld. Wat doe je ermee?":
    - **Overnemen als ander materiaal** (standaard aangeduid): "Met dezelfde omschrijving, eenheid en aantal. Je vult de prijs in
      het factuurvoorstel in." Het wordt een regel "ander materiaal" bij de taak (`free_description` = de omschrijving), zonder
      prijs; het voorstel blijft dan in concept tot kantoor de prijs invult (US-61 AC-3).
    - **Niet overnemen**: "Moet er een ander materiaal in de plaats komen? Voeg het daarna toe met Materialen corrigeren."
    - Daaronder "Wordt gewoon overgenomen:" met de andere materialen.
    - Waarom zo: het uitgeschakelde materiaal wordt nooit weer gekozen (zoals online, facturatie hoofdstuk 3), niets gaat stil
      verloren (KO-7: de standaard neemt alles mee), en kantoor heeft geen nieuw scherm nodig om te vervangen (de bestaande
      correctie van materialen, US-61). Alternatief dat Jurgen kan kiezen: het uitgeschakelde materiaal toch overnemen met zijn
      prijs van de dag van het werk (de prijsversie bestaat nog); eenvoudiger voor kantoor, maar dan kan een uitgeschakeld
      materiaal toch nog op een factuur komen.
  - **Intussen nog een materiaal uitgeschakeld** (tussen de weigering en het overnemen; mockup `?state=overnemen+intussen`):
    de server controleert bij het overnemen opnieuw welke materialen actief zijn. Ontbreekt een keuze voor een materiaal dat nu
    uitgeschakeld is, dan weigert hij en toont de dialoog "Intussen is ook Condensafvoerslang 16 mm uitgeschakeld. Kies ook
    daarvoor wat er gebeurt." met de extra keuzegroep (`role="alert"`, focus naar de melding). Dit geldt ook voor een
    geweigerde afmelding met een andere reden.
  - **Afwijzen**: zoals hieronder, met de extra zin "De taak blijft Opgepikt bij Kevin Wouters: hij kan ze daarna opnieuw
    afmelden. Bel hem om af te spreken wat er gebeurt." Na het afwijzen staat in B3: "De taak staat nog op Opgepikt. Kevin
    Wouters kan de taak opnieuw afmelden, ook zonder verbinding. Moet het werk niet meer gebeuren, zet de taak dan terug of
    annuleer ze daarna."
  - **Zolang de geweigerde afmelding wacht**, kan dezelfde technieker die taak niet opnieuw afmelden (K-O10): T2 toont geen knop
    **Afmelden** (5.3), `completeTask` weigert met "Je had deze taak al afgemeld. Kantoor beslist nog over die afmelding. Bel
    kantoor: 014 00 00 00.", en een tweede afmelding via de wachtrij wordt een geweigerde afmelding met reden `pending_exists`
    (6.3), zodat ook dan niets stil verloren gaat. Zonder deze regel zou een tweede afmelding de taak op Afgewerkt zetten terwijl
    kantoor nog over de eerste moet beslissen (dubbele uren).
  - **Tijdlijn**: "Offline afmelding ontvangen om 14:02, niet aanvaard (materiaal uitgeschakeld)"; na overnemen "Offline afmelding
    van Kevin Wouters (1u15, 3 materialen) overgenomen door Sofie Peeters op ma 23/11 om 17:55. Condensafvoerpomp overgenomen als
    ander materiaal." (of "… niet overgenomen.").
  - **Niet mogelijk** als de taak intussen Opgepikt is door een collega (door dezelfde technieker wel, K-O10) ("Sarah Janssens heeft deze taak opgepikt. Zet de taak
    eerst terug, of wijs de afmelding af.") of al Afgewerkt of Gefactureerd is ("Deze taak is al afgemeld. Wijs deze afmelding af;
    moeten de uren anders, gebruik dan Uren corrigeren."). De knop is dan uitgeschakeld met die uitleg.
- **Dialoog Afwijzen**:
  - Titel: "Afmelding van Kevin Wouters afwijzen?"
  - Tekst: "Zijn uren worden dan niet bij de taak gezet en niet gefactureerd. De afwijzing blijft zichtbaar in de tijdlijn." (met
    materialen: "Zijn uren en materialen …")
  - Veld **Reden** * (max. 500 tekens), voorbeeld "Bv. Sarah heeft het werk gedaan; Kevin is er niet geweest."
  - Knoppen: **Annuleren** (focus) en **Afwijzen**.
  - Foutmelding: "Geef een reden voor het afwijzen."
  - Resultaat: "De afmelding van Kevin Wouters is afgewezen."
- **Na de beslissing**: het blok wordt een regel in de tijdlijn: "Offline afmelding van Kevin Wouters (1u30) overgenomen door
  Sofie Peeters op ma 23/11 om 17:55" of "… afgewezen door Sofie Peeters … Reden: …". De technieker ziet de geweigerde afmelding
  op zijn gsm niet meer na zijn volgende bijwerking (US-46 AC-6, US-49 AC-6).
- **Foutmeldingen** (in de dialoog): "Deze afmelding is intussen al verwerkt door een collega. Laad de pagina opnieuw." met
  **Pagina herladen**; "Deze taak is intussen gewijzigd. Bekijk de taak opnieuw."; "Intussen is ook <materiaal> uitgeschakeld.
  Kies ook daarvoor wat er gebeurt." (K-O9); geen internet: de bestaande melding.
- **Rechten**: enkel backoffice. Server Actions `takeOverRejectedCompletion` en `dismissRejectedCompletion` (hoofdstuk 6).

### 5.12 B4 Exporteren

- Geen nieuw scherm. Het bestand krijgt een elfde kolom **Ontvangen** (dag van ontvangst, `01/12/2026`), enkel ingevuld bij
  een offline afmelding (US-47 AC-2). De kolom **Datum** blijft de dag van afmelden; bij een offline afmelding is dat de dag
  op de gsm, na de controle van US-46 AC-10 (A50). De periode filtert op die dag. _Beslist in #266 (optie a, offline 3.12):_
  dezelfde "dag van het werk" telt voor de prijs en de startdatum van de facturatie: de dag op de gsm als de klokcontrole
  slaagt, anders de dag van ontvangst (een overgenomen geweigerde afmelding met reden `clock` of `pickup_refused_clock`). Die
  dag staat op één plaats, `task_completions.completed_at` (7.2), en één helper (`completion-period.ts`) leest hem voor de
  export, de prijs en de startdatum.
- De uitleg op B4 krijgt één zin: "Bij een taak die zonder verbinding afgemeld werd, telt de dag op de gsm van de technieker."

---

## 6. Rechten en serverregels

### 6.1 Wie mag wat

| Actie                                                         | Technieker                                       | Backoffice / zaakvoerder                                                   | Waar afgedwongen                                       |
| ------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------ |
| Bewaarde kopie ophalen (`GET /api/offline/v1/snapshot`)       | Ja, enkel eigen taken (selectie A40, velden A41) | Nee (403)                                                                  | `requireRole("technician")` in de route                |
| Offline handeling doorsturen (`POST /api/offline/v1/actions`) | Ja, enkel eigen taken, regels A46                | Nee (403)                                                                  | `requireRole("technician")` + beslisregels in de route |
| Geweigerde afmelding zien                                     | Enkel de eigen, lezen, via de snapshot           | Ja, alle                                                                   | Snapshot-selectie; B1/B3 `requireRole("backoffice")`   |
| Uren en materialen overnemen / afwijzen                       | Nee                                              | Ja                                                                         | Server Actions met `requireRole("backoffice")`         |
| Offline werken                                                | Ja (iPhone: enkel vanaf het beginscherm)         | Nee (A44): de service worker wordt enkel voor een technieker geregistreerd | Client; server weigert backoffice in beide routes      |

Een onbekende taak en een taak van een collega geven hetzelfde antwoord (`not_assigned`), zoals online (BT-12). De reden
`cancelled` krijgt enkel wie de taak had (het `assignee_id` blijft op een geannuleerde taak staan, P2).

### 6.2 Serverregels voor een doorgestuurde handeling (route `POST /api/offline/v1/actions`)

Eén handeling per verzoek, in de volgorde van de wachtrij. Controle in deze volgorde; de eerste die faalt, beslist.

| #   | Controle                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Antwoord als het faalt                                                                                              | Bewaard?                                                                                                        | Bron                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------- |
| 1   | **Herkomst**: `Origin` gelijk aan `SITE_URL`, `Content-Type: application/json`, lichaam hoogstens 32 kB (_offline 3.12:_ was 8 kB). Berekening van het slechtste geval, in UTF-8 met hoogstens 3 bytes per teken (Zod telt UTF-16-eenheden; een teken buiten het basisvlak is 2 eenheden en 4 bytes, dus ook ≤ 3 bytes per eenheid): 30 regels × (200 tekens × 3 B + ongeveer 100 B voor sleutels, uuid, eenheid en aantal) ≈ 21 kB, notitie 2000 × 3 B = 6 kB, de rest van de handeling ongeveer 0,5 kB: samen **ongeveer 27 kB**. Dat geldt als het schema stuurtekens weigert (behalve regeleinde, dat als `\n` 2 bytes is); een stuurteken als `\u0001` kost in JSON 6 bytes. De test met de grootst toegelaten handeling (BT-O11) bewaakt de grens (CSRF: een route handler heeft niet de ingebouwde controle van een Server Action) | 403 `forbidden`                                                                                                     | Nee                                                                                                             | OWASP, KO-5                 |
| 2   | **Sessie** via `getAuthState` (dezelfde functie als elke pagina en actie): niet aangemeld → 401 `signed_out`; **ouder dan 7 dagen** → 401 `session_expired` (en de bestaande afhandeling van ADR-0008: intrekken, `session_expired` in het logboek); **uitgeschakeld** → 403 `account_inactive`; Auth onbereikbaar → 503 `retry`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | zie links                                                                                                           | Nee (US-46 AC-3)                                                                                                | ADR-0008, V50               |
| 2b  | **Limiet** (_voorstel_, was PO-3): hoogstens 30 handelingen per minuut per profiel (teller zoals ADR-0005, zonder IP); daarboven geen verwerking en geen auditregel                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 429 `too_many`                                                                                                      | Nee                                                                                                             | KO-6 (begrenst het logboek) |
| 3   | **Rol**: `requireRole("technician")`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 403 `forbidden` (+ `access_denied` in het logboek, zoals nu)                                                        | Nee                                                                                                             | KO-5                        |
| 4   | **Invoer**: Zod `.strict()`: `key` (uuid), `kind` (`pick_up`/`complete`), `taskNumber`, `seenVersion`, `sessionTag` (uuid), `deviceTime` (ISO), bij `complete` ook `workedMinutes`, `notes` (`completionSchema`) en _(offline 3.12)_ `materials`: hoogstens 30 regels, elk `{ priceItemId, quantityHundredths }` of `{ freeDescription, unit, quantityHundredths }` (`materialLinesSchema` van de facturatie-epic, US-60 AC-3, AC-4). Een `priceItemId` dat niet bestaat of geen materiaal is → `invalid`. Geen technieker-id: **de technieker is de gebruiker van de sessie**                                                                                                                                                                                                                                                            | 400 `invalid`                                                                                                       | Nee                                                                                                             | KO-5 (a), KO-12             |
| 5   | **Al verwerkt?** Opzoeken in `offline_actions` op (profiel, `key`). Gevonden met dezelfde inhoud (hash) → **hetzelfde antwoord als de eerste keer**, niets uitvoeren. Gevonden met andere inhoud → 409 `key_reuse`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | het bewaarde antwoord                                                                                               | (bestond al)                                                                                                    | US-46 AC-9, US-44 AC-6      |
| 6   | **Zelfde aanmelding**: `sessionTag` = `session_id` van de huidige sessie                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 200 `refused` / `previous_session`                                                                                  | Nee                                                                                                             | US-46 AC-8, A49 (2)         |
| 7   | **Leeftijd**: `deviceTime` niet ouder dan 7 dagen vóór ontvangst                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 200 `refused` / `too_old`                                                                                           | Nee                                                                                                             | US-46 AC-8, A49 (3)         |
| 8   | **Klok** (marge 5 minuten, A56): `deviceTime` ≤ ontvangst + 5 min, ≥ aanmelding − 5 min, en bij afmelden ≥ `picked_up_at` − 5 min                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | oppikken: `refused` / `clock` (bewaard in `offline_actions`); afmelden: `rejected` / `clock` (geweigerde afmelding) | zie links                                                                                                       | US-46 AC-10, A50            |
| 9   | **Beslisregel A46** in één transactie (taak `FOR UPDATE`, profiel `FOR SHARE`, _offline 3.12:_ de gekozen materialen `FOR SHARE`, zoals `completeTask` in de facturatie-epic), zie 6.3; met de materiaalcontrole van A46 (4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `accepted`, `refused` (oppikken) of `rejected` (afmelden)                                                           | Ja: `offline_actions` + eventueel `rejected_completions` + domeinwijziging + auditregel, in dezelfde transactie | US-46, KO-5 (e), KO-6       |

- `refused` = niet aanvaard en (bij 6, 7) niets bewaard: de gsm toont het eenmalig op T5 (US-46 AC-8). Bij een oppikking
  (8, 9) wordt het antwoord wel bewaard in `offline_actions`, zodat een herhaling hetzelfde antwoord krijgt en US-46 AC-11 het
  kan terugvinden.
- `rejected` = enkel bij een afmelding: bewaard als geweigerde afmelding, kantoor beslist (US-46 AC-6, AC-7, AC-10, AC-11,
  AC-12). De geweigerde afmelding bewaart **alle** materialen (US-46 AC-6, AC-12), en `device_time_trusted` (7.1): waar bij elke
  reden behalve `clock` en `pickup_refused_clock`, want regel 8 komt vóór regel 9.
- `accepted` bij een afmelding met materialen: de rijen in `task_materials` (bron technieker, `entered_by` = de technieker van de
  sessie) worden in dezelfde transactie geschreven als de afmelding: alles of niets (US-44 AC-10). Er komt nooit een afmelding
  zonder haar materialen, of omgekeerd.
- 401, 403 en 503 zijn geen beslissing over de handeling: de gsm houdt de handeling vast. Bij `session_expired` en
  `account_inactive` gaat de gsm naar `/login?reason=expired` of `?reason=disabled`, waar de opruimstap van G1 T5 toont en
  daarna wist (5.9; US-43 AC-2, AC-3). Bij 503 en netwerkfouten probeert hij later opnieuw (US-49 AC-4).
- **401 `signed_out`** (geen sessie meer, bv. de koekjes zijn verdwenen of het uitloggen werd elders afgerond): de gsm stopt met
  doorsturen, houdt de wachtrij vast en gaat naar `/login`. Daar toont de opruimstap van G1 de wachtrij op T5 (neutrale titel)
  en wist daarna alles. De handelingen worden niet onder een nieuwe aanmelding doorgestuurd (US-46 AC-8, US-43 AC-7).
- **429 `too_many`** (limiet per minuut, 6.2 regel 2b): de gsm wacht een minuut en probeert opnieuw.
- **De klok van de gsm** wordt nergens als waarheid gebruikt: ontvangst, logboek en volgorde van verwerking gebruiken de klok
  van de database (ADR-0007). Het tijdstip van de gsm wordt enkel bewaard als **gecontroleerde** waarde (`completed_at` en
  `picked_up_at`, zie 7.2) en als losse, niet vertrouwde waarde in het logboek.
- **De versie** die de technieker zag (`seenVersion`) wordt bewaard in `offline_actions` (voor onderzoek achteraf) maar beslist
  niets: A46 (1) aanvaardt een handeling ook als kantoor intussen datum, uur, adres, instructies of klantgegevens wijzigde.

### 6.3 Beslisregel (A46, beslist) als pure functie `decideOfflineAction`

**Oppikken** (`pick_up`):

| Stand van de taak op de server                           | Beslissing                                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Toegewezen aan deze technieker                           | `accepted`: Opgepikt, `picked_up_at` = tijdstip van de gsm, `picked_up_offline`, `picked_up_received_at` = nu |
| Opgepikt, Afgewerkt of Gefactureerd door deze technieker | `accepted`, niets gewijzigd (stille bevestiging, zoals BT-12)                                                 |
| Aan een collega, Open, onbekend nummer                   | `refused` / `not_assigned` (US-46 AC-5)                                                                       |
| Geannuleerd, laatste technieker = deze technieker        | `refused` / `cancelled` (US-46 AC-5)                                                                          |
| Geannuleerd, andere technieker                           | `refused` / `not_assigned`                                                                                    |

**Afmelden** (`complete`):

| Stand van de taak op de server                                                                                             | Beslissing                                                                                                                                     | Reden voor kantoor                 |
| -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Opgepikt door deze technieker, met een eigen geweigerde afmelding van deze taak in `pending` (_voorstel_ K-O10)            | `rejected` / `pending_exists`                                                                                                                  | er wachtte al een afmelding        |
| Opgepikt door deze technieker, en een gekozen materiaal is intussen uitgeschakeld (A46 (4), US-46 AC-12)                   | `rejected` / `material_disabled`, met de id's van de uitgeschakelde materialen in het antwoord                                                 | materiaal intussen uitgeschakeld   |
| Opgepikt door deze technieker (ook door zijn offline oppikking die net aanvaard werd), alle materialen actief              | `accepted`: Afgewerkt, rij in `task_completions` (`completed_at` = gsm, `received_at` = nu, `is_offline`) en de materialen in `task_materials` | —                                  |
| Afgewerkt of Gefactureerd door deze technieker, **zelfde** uren, notities en materialen                                    | `accepted`, niets gewijzigd (stille bevestiging, BT-13)                                                                                        | —                                  |
| Afgewerkt of Gefactureerd door deze technieker, **andere** uren, notities of materialen (tweede toestel; **aanname AO-1**) | `rejected` / `already_completed`                                                                                                               | al afgemeld met andere uren        |
| Afgewerkt of Gefactureerd door een collega                                                                                 | `rejected` / `not_assigned` (de technieker ziet niets over het werk van de collega)                                                            | aan een collega gegeven            |
| Toegewezen aan deze technieker, en zijn oppikking van deze taak in deze aanmelding werd geweigerd om de klok               | `rejected` / `pickup_refused_clock` (US-46 AC-11)                                                                                              | oppikking niet aanvaard (tijdstip) |
| Toegewezen aan deze technieker (teruggezet)                                                                                | `rejected` / `reset` (US-46 AC-6)                                                                                                              | teruggezet                         |
| Aan een collega                                                                                                            | `rejected` / `not_assigned` (US-46 AC-6)                                                                                                       | aan een collega gegeven            |
| Open                                                                                                                       | `rejected` / `not_assigned`                                                                                                                    | teruggezet naar Open               |
| Geannuleerd (laatste technieker = deze)                                                                                    | `rejected` / `cancelled` (US-46 AC-7)                                                                                                          | geannuleerd                        |
| Onbekend nummer, of geannuleerd met een andere technieker                                                                  | `refused` / `not_assigned`, niets bewaard (er is geen taak van hem om bij te bewaren)                                                          | —                                  |

**Aanname AO-1** (niet in A46, die geen tweede toestel van dezelfde technieker noemt): meldt dezelfde technieker een taak af
die hij al afmeldde (bv. op een tweede gsm), met andere uren of notities, dan wordt dat een geweigerde afmelding (`already_completed`)
en beslist kantoor. Dezelfde uren en notities blijven een stille bevestiging, zoals online (BT-13). Zie N-4 in hoofdstuk 12.

**Materialen in de beslisregel** (beslissing #266, A46 (4)): de materiaalcontrole komt **na** de controle van de taak. Is de
taak intussen aan een collega gegeven, teruggezet of geannuleerd, dan is dat de reden; een uitgeschakeld materiaal krijgt in B3
dan wel het label "Uitgeschakeld" (5.11). Een afmelding wordt nooit gedeeltelijk aanvaard (US-44 AC-10): ook de andere
materialen en de uren niet. "Zelfde materialen" bij de stille bevestiging = dezelfde regels (materiaal of omschrijving,
eenheid, aantal), los van de volgorde.

Een afmelding wordt nooit automatisch samengevoegd of overschreven; een conflict wordt altijd een geweigerde afmelding.
Kantoor ziet de precieze reden; de technieker krijgt `not_assigned` voor "collega" en "Open" samen, zodat niets over taken van
collega's uitlekt.

### 6.4 De bewaarde kopie (`GET /api/offline/v1/snapshot`)

- `requireRole("technician")`; uitgeschakeld → 403 `account_inactive` (de gsm wist, US-08 AC-4); verlopen → 401
  `session_expired` (de gsm wist, US-43 AC-2). Bij `session_expired` handelt de route zoals bij een handeling (6.2 regel 2,
  ADR-0008): ze trekt de sessie in en schrijft `session_expired` in het logboek.
- `Cache-Control: no-store`; nooit door de service worker of Vercel bewaard.
- Inhoud (enkel wat T1, T2 en T3 nodig hebben, US-43 AC-5, KO-1):
  - `account`: profiel-id en naam;
  - `session`: `tag` (het `session_id`, geen geheim, nooit in een URL of log), `startedAt` en `expiresAt` (berekend met
    `SESSION_MAX_AGE_MS` uit `src/lib/auth/session-age.ts`, ADR-0008);
  - `serverTime`, `today` (Belgische datum van de server);
  - `companyPhone` (uit `COMPANY_PHONE`, zoals T2);
  - `tasks`: eigen taken met geplande datum vandaag (Toegewezen, Opgepikt) plus alle eigen opgepikte taken (A40), met de
    velden van A41 (nummer, status, klantnaam, soort werk, datum, startuur, geschatte duur, locatie, telefoon, opmerkingen,
    instructies, versie, `picked_up_at`);
  - `rejected`: eigen geweigerde afmeldingen met status `pending` **en `device_completed_at` ≥ nu − 7 dagen** (nummer, uren,
    notitie, tijdstip gsm, reden, _offline 3.12:_ materialen met omschrijving, eenheid, aantal en of ze uitgeschakeld waren), zodat
    de gsm ze blijft tonen tot kantoor beslist, maar hoogstens 7 dagen (US-49 AC-6, KO-3). Op de server blijven ze voor kantoor
    staan tot ze verwerkt zijn.
  - `materials` (_offline 3.12_, beslissing #266, A57): de **actieve** materialen (`price_items` met `kind = material` en
    `is_active`), enkel `id`, `description` en `unit`. **Geen prijs, geen artikelcode, geen prijsversie** (US-43 AC-5, US-60
    AC-5); dezelfde selectie als `searchMaterialsForCompletion` van de facturatie-epic (één leesfunctie). Geen uurtarief (`labour`).
    Bij elke bijwerking volledig vervangen, zodat een nieuw materiaal erbij komt en een uitgeschakeld verdwijnt (US-41 AC-6).
- Geen klantenlijst, geen taken van collega's, geen tab Afgewerkt, geen historiek, geen e-mailadres van de klant, geen
  prijzen of bedragen (ook niet van de materialen van een geweigerde afmelding).
- **Niet gelogd** in het auditlogboek (lezen van eigen gegevens, zoals het openen van Mijn taken); uitzondering met motivatie
  in de guardtest (beslist door Jurgen op 23/12/2026, K-O5 b).
- De proxy laat dit pad ook zonder sessie door: de route controleert zelf en antwoordt 401 als JSON. Een doorverwijzing naar
  `/login` zou voor de gsm op een geslaagd antwoord lijken. Andere fouten: `{ "error": … }` met `signed_out` of
  `session_expired` (401), `account_inactive` of `forbidden` (403), `retry` (503).

### 6.5 Wat nooit in een URL, melding of log komt

- In een URL: geen klantgegevens, geen uren, geen materialen, geen `sessionTag`, geen idempotentiesleutel. Offline routes zijn
  `/offline#/taak/1042` (enkel het taaknummer, zoals nu online).
- Op de gsm: nooit een prijs, tarief of bedrag, ook niet in IndexedDB of in de antwoorden van de routes (A57).
- In meldingen aan de technieker: geen naam van een collega, geen reden die een taak van een collega bevestigt.
- In het auditlogboek: geen notities, geen klantgegevens, geen `sessionTag`, geen sleutel (ADR-0007). Wel `offline: true` en het
  tijdstip van de gsm als aparte, niet vertrouwde waarde (KO-6, ADR-0013).
- In de serverlog: enkel soort fout en id's.

### 6.6 Row Level Security

`offline_actions`, `rejected_completions` en (_offline 3.12_) `rejected_completion_materials` krijgen RLS aan zonder policies in de migratie die ze aanmaakt, en `revoke all`
voor `anon`, `authenticated` en `service_role` (zoals `audit_events`). Alle toegang loopt via Drizzle vanuit de routes en
Server Actions. De bestaande test `src/db/rls.db.test.ts` dekt ze automatisch.

---

## 7. Datamodel

### 7.1 Diagram (nieuw en gewijzigd)

```mermaid
erDiagram
    PROFILES ||--o{ OFFLINE_ACTIONS : "deed (technieker van de sessie)"
    TASKS ||--o{ OFFLINE_ACTIONS : "over"
    OFFLINE_ACTIONS ||--o| REJECTED_COMPLETIONS : "leidde tot"
    TASKS ||--o{ REJECTED_COMPLETIONS : "heeft"
    PROFILES ||--o{ REJECTED_COMPLETIONS : "van technieker"
    PROFILES ||--o{ REJECTED_COMPLETIONS : "verwerkt door"
    REJECTED_COMPLETIONS ||--o| TASK_COMPLETIONS : "overgenomen als"
    TASKS ||--o| TASK_COMPLETIONS : "afmelding"
    REJECTED_COMPLETIONS ||--o{ REJECTED_COMPLETION_MATERIALS : "materialen (offline 3.12)"
    PRICE_ITEMS ||--o{ REJECTED_COMPLETION_MATERIALS : "uit de lijst (facturatie-epic)"

    OFFLINE_ACTIONS {
        uuid id PK
        uuid profile_id FK "verplicht, profiles.id: de gebruiker van de sessie"
        uuid idempotency_key "verplicht; uniek samen met profile_id"
        text kind "verplicht: pick_up of complete"
        uuid task_id FK "optioneel: leeg bij een onbekend nummer"
        uuid session_id "verplicht: de aanmelding waarin de handeling doorgestuurd werd"
        timestamptz device_time "verplicht: tijdstip volgens de gsm (niet vertrouwd)"
        timestamptz received_at "verplicht, standaard now(): klok van de database"
        text seen_version "optioneel: versie die de technieker zag (enkel ter info)"
        text payload_hash "verplicht: sha-256 van de inhoud, om hergebruik van de sleutel te herkennen"
        text outcome "verplicht: accepted, rejected of refused"
        text reason "optioneel: vaste code (check)"
    }
    REJECTED_COMPLETIONS {
        uuid id PK
        uuid task_id FK "verplicht"
        uuid technician_id FK "verplicht, profiles.id"
        uuid offline_action_id FK "verplicht, uniek"
        integer worked_minutes "verplicht, groter dan 0, veelvoud van 15"
        text notes "optioneel, max 2000 tekens"
        timestamptz device_completed_at "verplicht: tijdstip op de gsm"
        timestamptz received_at "verplicht, standaard now()"
        text reason "verplicht: reassigned, unassigned, reset, cancelled, clock, pickup_refused_clock, already_completed, material_disabled, pending_exists"
        boolean device_time_trusted "verplicht (offline 3.12): klokcontrole geslaagd; false enkel bij clock en pickup_refused_clock"
        text status "verplicht, standaard pending: pending, taken_over of dismissed"
        uuid decided_by FK "optioneel, profiles.id"
        timestamptz decided_at "optioneel, klok van de database"
        text decision_reason "optioneel, max 500 tekens; verplicht bij dismissed"
        timestamptz updated_at "verplicht: versie voor gelijktijdig verwerken (trigger zoals ADR-0003)"
    }
    REJECTED_COMPLETION_MATERIALS {
        uuid id PK
        uuid rejected_completion_id FK "verplicht"
        smallint position "verplicht, 1 tot 30: volgorde zoals op de gsm"
        uuid price_item_id FK "optioneel: materiaal uit de lijst"
        text free_description "optioneel: ander materiaal, max 200"
        unit unit "verplicht: kopie van het materiaal, of gekozen"
        integer quantity_hundredths "verplicht, 1 tot 99999"
        boolean was_disabled "verplicht: materiaal was uitgeschakeld bij ontvangst"
        text takeover_choice "optioneel: as_free of skip, enkel bij een uitgeschakeld materiaal dat overgenomen werd (K-O9)"
    }
    TASK_COMPLETIONS {
        timestamptz completed_at "bestaand: bij offline het gecontroleerde tijdstip van de gsm; bij overnemen zonder geslaagde klokcontrole het tijdstip van ontvangst (offline 3.12)"
        boolean is_offline "nieuw, verplicht, standaard false"
        timestamptz received_at "nieuw, verplicht: klok van de database; bij online gelijk aan completed_at"
        uuid rejected_completion_id FK "nieuw, optioneel, uniek: gevuld als kantoor de uren overnam"
    }
    TASKS {
        timestamptz picked_up_at "bestaand: bij offline het gecontroleerde tijdstip van de gsm"
        boolean picked_up_offline "nieuw, verplicht, standaard false"
        timestamptz picked_up_received_at "nieuw, optioneel: klok van de database"
    }
```

### 7.2 Keuzes in het model

- **`completed_at` en `picked_up_at` krijgen bij een offline handeling het tijdstip van de gsm**, na de controle van US-46
  AC-10. Daardoor volgen alle bestaande schermen, de periode van B1 en de export vanzelf A50 ("de dag waarop het werk gebeurde"),
  zonder dat elke query moet kiezen tussen twee kolommen. Het tijdstip van ontvangst staat ernaast (`received_at`,
  `picked_up_received_at`), altijd van de klok van de database (US-44 AC-7, US-47 AC-1). Beslist de klant bij V53 voor de dag van
  ontvangst, dan verandert enkel `completion-period.ts`.
- **Dag van het werk** (beslissing #266, optie a; US-47 AC-5, AC-6; analyse hoofdstuk 14 punt 6): die dag staat op **één
  plaats**, `task_completions.completed_at`, en wordt overal gelezen met `completion-period.ts` (Belgische dag): door de export
  (US-47 AC-2), de prijsberekening (US-63 AC-8, facturatie "Dag van het werk wordt niet bewaard maar afgeleid") en de
  vergelijking met de startdatum (A87). Er komt geen aparte kolom "dag van het werk". De regel bij het schrijven:
  - aanvaarde offline afmelding: `completed_at` = tijdstip van de gsm (de klokcontrole van 6.2 regel 8 is dan geslaagd);
  - overgenomen geweigerde afmelding met `device_time_trusted = true` (alle redenen behalve `clock` en `pickup_refused_clock`):
    `completed_at` = `device_completed_at`;
  - overgenomen geweigerde afmelding met `device_time_trusted = false`: `completed_at` = `received_at` van de geweigerde
    afmelding (de klok van de database bij ontvangst, niet het moment van overnemen). Zo kan een verkeerd ingestelde gsm geen
    oudere prijs of een dag vóór de startdatum afdwingen (US-47 AC-6). Het tijdstip van de gsm blijft zichtbaar in B3 en in
    `rejected_completions`.
  - Een check constraint op `rejected_completions` dwingt af: `device_time_trusted = false` ⇔ `reason in ('clock',
'pickup_refused_clock')`.
- **Materialen van een geweigerde afmelding** staan in een eigen tabel `rejected_completion_materials`, met dezelfde vorm als
  `task_materials` van de facturatie-epic (zodat overnemen een kopie is, geen omzetting). Check constraints: precies één van
  `price_item_id` en `free_description`; `quantity_hundredths` 1 tot 99999; hoogstens 30 regels per geweigerde afmelding (uniek
  `(rejected_completion_id, position)` met `position` ≤ 30); `takeover_choice` leeg bij ander materiaal. Dat `takeover_choice`
  gevuld is voor elk materiaal dat bij het overnemen uitgeschakeld is, controleert de Server Action (dat kan geen check
  constraint). Ze worden niet gewist (zoals `rejected_completions`).
- **Overnemen met materialen** (US-47 AC-4, voorstel K-O9): in dezelfde transactie als de afmelding komt per regel een rij in
  `task_materials` (bron `technician`, `entered_by` = de technieker van de geweigerde afmelding, `entered_at` = nu). Een
  materiaal dat bij het overnemen uitgeschakeld is: bij `as_free` een regel ander materiaal met `free_description` = de
  omschrijving van het materiaal, dezelfde eenheid en hetzelfde aantal, zonder prijs; bij `skip` geen regel. De keuze wordt
  bewaard in `takeover_choice` en staat in de tijdlijn.
- **Migratie zonder verlies**: alle nieuwe kolommen zijn toevoegingen. `task_completions.received_at` wordt voor bestaande rijen
  gevuld met `completed_at` (een update, geen wissen of hernoemen). Geen goedkeuring voor dataverlies nodig.
- **Check constraints**: `picked_up_received_at` gevuld ⇔ `picked_up_offline`; beide leeg als `picked_up_at` leeg is (Terugzetten
  wist ze mee). `rejected_completions`: `decided_by` en `decided_at` gevuld ⇔ `status <> 'pending'`; `decision_reason` niet leeg
  bij `dismissed`; `worked_minutes > 0 and % 15 = 0`; `notes` ≤ 2000 tekens. `offline_actions`: `outcome` en `reason` uit vaste
  lijsten; `reason` leeg ⇔ `accepted`.
- **Indexen**: `offline_actions (profile_id, idempotency_key)` uniek; `offline_actions (received_at)` voor de opschoning;
  `offline_actions (profile_id, task_id, session_id)` voor US-46 AC-11; `rejected_completions (status) where status = 'pending'`
  voor de balk in B1; `rejected_completions (task_id)` voor B3; `rejected_completions (technician_id, status)` voor de snapshot.
- **Bewaartermijn `offline_actions`**: een handeling kan hoogstens 7 dagen na het doen aankomen (sessie van 7 dagen), dus de
  replaybescherming heeft de rijen hoogstens 7 dagen nodig. _Voorstel_ (Jurgen beslist, zie A-6): rijen ouder dan **30 dagen** worden opgeruimd (zoals het
  auditlogboek: na het antwoord, hoogstens eenmaal per uur per serverproces), behalve rijen waar een geweigerde afmelding aan hangt.
  De tabel bevat geen uren, notities of klantgegevens. De termijn staat op één plaats en komt in de privacydocumentatie (#88).
- **`rejected_completions` worden niet gewist**: ze zijn uren die voor de facturatie kunnen tellen (zoals `task_completions`,
  "niets wordt verwijderd").
- **Statusovergangen** (`src/lib/tasks/transitions.ts`): nieuwe actie `takeOverRejectedCompletion` met de overgangen Open →
  Afgewerkt, Toegewezen → Afgewerkt, (voorstel K-O1) Geannuleerd → Afgewerkt en (voorstel K-O10) Opgepikt → Afgewerkt **enkel als
  de taak opgepikt is door de technieker van de geweigerde afmelding**, enkel voor de backoffice en enkel met een geweigerde
  afmelding in `pending`. Bij overnemen wordt `assignee_id` de technieker van de geweigerde afmelding,
  `cancelled_at/by/reason` gewist, en is de taak nog niet opgepikt, dan wordt `picked_up_at` gezet op hetzelfde tijdstip als
  `completed_at` (regel "dag van het werk" hierboven; de check constraints vragen een oppiktijdstip bij Afgewerkt; de tijdlijn
  toont "niet opgepikt (uren overgenomen)"). Was de taak al opgepikt (K-O10), dan blijft `picked_up_at`.
- **Geen tweede afmelding zolang er een wacht** (voorstel K-O10): `completeTask` (online) en de route (6.3, `pending_exists`)
  kijken of er voor (taak, technieker) een geweigerde afmelding in `pending` is; zo ja, dan wordt de taak niet afgewerkt. Index
  `rejected_completions (task_id, technician_id) where status = 'pending'`. De offline afmelding zelf is een gewone
  `completeTask`-overgang (Opgepikt → Afgewerkt), de offline oppikking een gewone `pickUpTask`-overgang.

### 7.3 Op de gsm (IndexedDB, geen databasetabellen)

| Store       | Inhoud                                                                                                                                                                                                                                                                                                                                                                                                              | Gewist wanneer                                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `meta`      | eigenaar (profiel-id, naam), `sessionTag`, `startedAt`, `expiresAt`, laatste geslaagde bijwerking, `today`, `companyPhone`                                                                                                                                                                                                                                                                                          | uitloggen, verlopen, uitgeschakeld, andere eigenaar                                                                             |
| `tasks`     | de taken uit de snapshot (velden A41)                                                                                                                                                                                                                                                                                                                                                                               | bij elke bijwerking volledig vervangen; zie `meta`                                                                              |
| `outbox`    | handelingen: `key`, soort, taaknummer, versie, uren, notitie, _offline 3.12:_ materialen (per regel `priceItemId` of omschrijving voor ander materiaal, eenheid, aantal, en als label een kopie van de omschrijving), tijdstip gsm, `sessionTag`, label (nummer, klantnaam, datum), stand, reden (bij `material_disabled` ook de id's), `attempts` (aantal keer verstuurd, voor "mogelijk niet doorgestuurd" op T5) | aanvaard: na de volgende bijwerking; niet aanvaard: als kantoor besliste of na 7 dagen; niet doorgestuurd: na bevestiging op T5 |
| `rejected`  | eigen geweigerde afmeldingen uit de snapshot (met hun materialen, zonder prijzen)                                                                                                                                                                                                                                                                                                                                   | bij elke bijwerking vervangen                                                                                                   |
| `materials` | _offline 3.12_ (A57): de actieve materialen uit de snapshot: `id`, omschrijving, eenheid; **nooit een prijs**                                                                                                                                                                                                                                                                                                       | bij elke bijwerking volledig vervangen (US-41 AC-6); zie `meta`                                                                 |
| `keys`      | één niet-exporteerbare AES-GCM-sleutel (enkel bij optie E2 van ADR-0013)                                                                                                                                                                                                                                                                                                                                            | samen met alles (wist de sleutel eerst)                                                                                         |
| `control`   | vlaggen zonder persoonsgegevens, niet versleuteld: `signOutPending` ("uitloggen bezig") en "tip beginscherm verborgen tot" (plus wisteller `wipeCount`)                                                                                                                                                                                                                                                             | nooit leeggemaakt; `signOutPending` weg bij het afgeronde uitloggen (5.9 stap 0)                                                |

**Eén database** (review #258, B1c): alle stores, ook `control`, zitten in dezelfde IndexedDB-database (geen aparte
`planning-control` meer). Een IndexedDB-transactie kan maar één database raken; zo kunnen de vlag en de gegevens samen in één
transactie gelezen en geschreven worden (8.5).

- **Wissen = stores leegmaken**, niet de database verwijderen: één `readwrite`-transactie over `control`, `meta`, `tasks`,
  `outbox`, `rejected`, `materials` (_offline 3.12_) en `keys` die `signOutPending` zet en de zes gegevensstores met `clear()`
  leegmaakt. De store `materials` komt er met een hoger schemanummer (`onupgradeneeded`); een kopie zonder die store geldt als
  "geen lijst op de gsm" (5.4) tot de volgende bijwerking. Ze slaagt in haar
  geheel of niet. **Geen `deleteDatabase`**: dat wacht (`blocked`) zolang een ander tabblad een verbinding openhoudt, en een
  `open()` die nog onderweg is, maakt de database daarna gewoon opnieuw aan. **Terugval** (ADR-0013, 8.4): faalt die transactie, dan volgt meteen een tweede, minimale die de sleutel wist (bij uitloggen ook de vlag zet). De gegevens die achterblijven zijn onleesbaar; de volgende lezing wist ze. `wipeCount` stijgt bij elk wissen: een schrijfactie die vóór een wis voorbereid werd, schrijft niets.
- **Verbindingen sluiten**: elke verbinding sluit zichzelf bij `versionchange` (een nieuwe release met een hoger schemanummer in
  een ander tabblad; daarna herlaadt het tabblad) en bij het bericht op het `BroadcastChannel` "signing-out". Geen verbinding
  blijft dus een upgrade tegenhouden, en een tabblad dat uitlogt, kan niet meer schrijven.

Daarnaast zet de app bij het uitloggen het markeercookie `__Host-sign_out_pending=1` (niet HttpOnly, zodat de app het zonder
verbinding kan zetten; zie 8.5). Het wordt gewist door de server, bij het afronden in `/auth/finish-sign-out`.

---

## 8. Technische aanpak

Binnen de stack (Next.js 16 App Router, TypeScript strict, Zod, Drizzle, Supabase Auth, Vercel `fra1`). De keuzes die
structureel zijn (service worker, opslag, versleuteling, CSP, uitzonderingen op ADR-0007 en ADR-0008), staan als opties in
**ADR-0013**; dit hoofdstuk beschrijft het ontwerp met het advies van die ADR (optie A, E2, C2). Geen nieuwe dependency.

### 8.1 Overzicht

```mermaid
flowchart LR
    subgraph Gsm
      UI[Online pagina's T1-T3<br/>Server Components zoals nu]
      SH[Offline-schil /offline<br/>Client Component, statisch]
      SYNC[Sync-module<br/>snapshot + wachtrij]
      IDB[(IndexedDB<br/>versleuteld)]
      SW[Service worker /sw.js<br/>enkel schil en vaste bestanden]
    end
    subgraph Server [Vercel fra1]
      SNAP[GET /api/offline/v1/snapshot]
      ACT[POST /api/offline/v1/actions]
      SA[Server Actions<br/>pickUpTask, completeTask,<br/>takeOver/dismissRejectedCompletion]
    end
    DB[(Postgres Supabase<br/>Drizzle, RLS)]
    UI --> SA
    UI --> SYNC
    SH --> SYNC
    SYNC --> IDB
    SH --> IDB
    SYNC --> SNAP
    SYNC --> ACT
    SW -.->|navigatie mislukt| SH
    SNAP --> DB
    ACT --> DB
    SA --> DB
```

Online blijft alles zoals het is: Server Components en Server Actions. Offline neemt een aparte, statische schil het over.
De gsm praat enkel met de eigen toepassing (`connect-src 'self'` blijft).

### 8.2 Manifest en beginscherm

- `src/app/manifest.ts` (ingebouwd in Next.js): `name` en `short_name` "<bedrijfsnaam> Planning", `start_url: "/my-tasks"`,
  `scope: "/"`, `display: "standalone"`, kleuren van het huidige thema, iconen 192 en 512 px en een `apple-touch-icon`
  (tijdelijk, K-O6). Bestanden in `public/` worden expliciet uitgesloten in de matcher van `src/proxy.ts` (zoals het commentaar daar vraagt).
- Detectie (één helper, `src/lib/offline/platform.ts`, client): `isStandalone` = `matchMedia('(display-mode: standalone)')` of
  `navigator.standalone`; `isIOS` = de eigenschap `navigator.standalone` bestaat. **Offline toegelaten** = `isStandalone || !isIOS`.
  In Safari op een iPhone (niet vanaf het beginscherm) wordt dus **niets** bewaard en geen service worker geregistreerd (A52,
  US-48 AC-4: geen tweede kopie met klantgegevens).

### 8.3 Service worker (`public/sw.js`)

- **Klein en handgeschreven** (optie A van ADR-0013), in JavaScript met `// @ts-check` en JSDoc-types. De gewone `tsconfig.json`
  controleert dat bestand **niet** (enkel `.ts`, `.tsx`, `.mts`, met `lib: dom`). **Gekozen**: een aparte `tsconfig.sw.json`
  (`allowJs`, `checkJs`, `noEmit`, `lib: ["webworker", "es2022"]`, enkel `public/sw.js`), en `pnpm typecheck` draait beide
  (`tsc -p tsconfig.json && tsc -p tsconfig.sw.json`). Waarom niet `sw.ts` met een buildstap: dat vraagt een bundelstap buiten
  Next.js (en mogelijk `esbuild` als dependency), terwijl het bestand klein is en zonder stap kan. Dat is een wijziging aan het
  script in `package.json`. Omdat `pnpm typecheck` in CI draait (controle "Lint, typecheck, unit tests, audit"), verandert daarmee
  wat CI controleert: een **CI-wijziging die de goedkeuring van Jurgen vraagt** (CLAUDE.md), al wijzigt er geen workflowbestand.
  Daarom een eigen keuze: **K-O8** (12.1). Geregistreerd door een Client Component in de layout van `(technician)`,
  enkel als offline toegelaten is.
- **Wat hij bewaart** (Cache Storage, één cache per versie):
  - de offline-schil `/offline` en de bestanden die ze laadt (bij installatie: de HTML ophalen en de `/_next/static/`-adressen
    eruit lezen, daarna die bestanden ophalen);
  - de vaste bestanden onder `/_next/static/` bij gebruik (cache-first; ze hebben een hash in hun naam en veranderen nooit);
  - de iconen en het manifest.
  - Enkel antwoorden met `response.ok && !response.redirected`; een foutpagina, een redirect naar `/login` of een
    aanmeldpagina komt zo nooit in de cache.
- **Wat hij nooit bewaart**: HTML of RSC van aangemelde pagina's, antwoorden van `/api/*`, Server Actions (POST), `/auth/*`.
  Die gaan ongemoeid door (research D.5).
- **Navigatie** (`mode: navigate`, GET), **enkel naar de schermen van de technieker** (`/my-tasks` en alles daaronder, beslist
  door Jurgen, #292): netwerk eerst, met een time-out van 5 seconden (constante). Mislukt het of duurt het te lang, dan antwoordt
  hij met een redirect naar `/offline#<route>`: `/my-tasks/1042` en `/my-tasks/1042/complete` → `/offline#/taak/1042` (het
  afmeldformulier werkt in fase 1 niet zonder verbinding, dus toont de schil de taak), `/my-tasks?tab=done` →
  `/offline#/afgewerkt`, al de rest onder `/my-tasks` → `/offline#/`. Zo toont een zwakke verbinding de
  bewaarde kopie met de offline-balk, en nooit een foutpagina van de browser (US-40 AC-4). Elke andere navigatie
  (kantoorpagina's, exports, downloads, aanmelden) gaat gewoon naar het netwerk, zonder time-out en zonder schil: offline werken
  is er enkel voor de technieker, voor kantoor gaan we uit van een verbinding.
- **Uitzondering `/offline?…`** (herreview #258): een navigatie naar `/offline`, met of zonder zoekterm (bv. `/offline?signed-out`
  na offline uitloggen, 8.5), gaat niet eerst naar het netwerk: de service worker antwoordt meteen met de **bewaarde schil**, en
  zoekt die op **zonder de zoekterm** (`caches.match(…, { ignoreSearch: true })`, enkel voor dit pad). Zo komt er geen tweede
  kopie per zoekterm in de cache, en verschijnt "Je bent uitgelogd" ook zonder verbinding. Staat de schil (nog) niet in de cache,
  dan gaat het verzoek gewoon naar het netwerk.
- **De schil en `?signed-out`**: de parameter kiest enkel welk scherm de schil toont **als** het markeercookie of de vlag
  `signOutPending` staat. Zonder cookie en zonder vlag negeert de schil hem en toont ze haar gewone toestand. De toestand komt
  enkel uit cookie en vlag; de schil **wist nooit iets op basis van de parameter** (een link met `?signed-out` van buitenaf kan
  dus niets wissen of verbergen).
- **De schil en de verbinding** (beslissing Jurgen 23/12/2026, #311): de schil leest enkel het deel na de `#` en toont T1 of T2
  uit de bewaarde kopie, in fase 1 enkel om te lezen ("Oppikken en afmelden kan enkel met verbinding.", tot #312). Ze start
  in de toestand "Offline" en blijft daar tot een bijwerking van de kopie lukt; een mislukte bijwerking geeft in de schil
  nooit "Bijwerken lukt nu niet" (4.1). Lukt de bijwerking, dan worden de links van de schil gewone links naar de pagina's
  onder `/my-tasks` (5.2, 5.3): een volledige paginalading, die weer langs de service worker en de server loopt. De service
  worker zelf weet niets van die toestand.
- **Bijwerken van de schil**: bij elke online opening van T1 vraagt de pagina de service worker om de schil opnieuw op te halen
  (`postMessage`). Hij bouwt een nieuwe cache en wisselt pas als alles binnen is; zo past de schil altijd bij een release en
  staat hij nooit half. `sw.js` zelf krijgt `Cache-Control: no-cache`, zodat een nieuwe versie (of een "kill switch" die zichzelf
  uitschrijft) snel aankomt.
- **Eigen headers voor `sw.js`** (in `next.config.ts`; `sw.js` uitgesloten in de proxy-matcher, zodat de pagina-CSP er niet over
  schrijft): `Content-Security-Policy: default-src 'self'; script-src 'self'; connect-src 'self'` en `Cache-Control: no-cache`.
- **Uitloggen**: de service worker blijft geregistreerd tot het uitloggen afgerond is (8.5); zo kan hij offline nog het scherm
  "Je bent uitgelogd" tonen. Hij bevat geen persoonsgegevens. Het afronden zelf hangt **niet** van hem af: dat doet de proxy op
  basis van het markeercookie.

### 8.4 Lokale opslag (`src/lib/offline/store/`, client)

- IndexedDB rechtstreeks, zonder bibliotheek (ADR-0013). Een kleine interface (`OfflineStore`) met een echte implementatie
  (IndexedDB) en een in-memory implementatie voor unit tests; geen `fake-indexeddb`.
- **Versleuteling (optie E2)**: elke record wordt met AES-GCM (Web Crypto, standaardbibliotheek) versleuteld met een
  niet-exporteerbare sleutel die enkel in IndexedDB staat. Wissen begint met de sleutel: ook als het wissen van de gegevens zou
  falen, zijn ze onleesbaar ("crypto-shredding"). Eerlijk: dit beschermt **niet** tegen iemand met een ontgrendelde gsm of tegen
  ingespoten script (ADR-0009); de echte bescherming is weinig bewaren, kort bewaren en de vergrendeling van de gsm (KO-2).
- **Formaat**: bij het teruglezen controleert de gsm de kopie met het Zod-schema van de snapshot (`safeParse`). Een kopie in het
  formaat van een vorige release geldt als onleesbaar: ze wordt gewist en bij de volgende bijwerking opnieuw opgehaald.
- **Eigenaar**: elke opening vergelijkt `meta.owner` met het account van de snapshot. Verschillen ze (zou niet mogen gebeuren:
  aanmelden kan enkel na uitloggen), dan wordt alles gewist **zonder** iets te tonen (de gegevens van A worden nooit aan B
  getoond, US-43 AC-7).
- **Vervaldatum offline**: bij elke opening, bij terugkeer naar de app en elke minuut zolang ze open is, vergelijkt de gsm
  `meta.expiresAt` met zijn eigen klok. Voorbij = verlopen (US-43 AC-2): taken wissen, en T5 of G1. De duur zelf komt van de
  server (`expiresAt`, berekend met `SESSION_MAX_AGE_MS`); de gsm kent de regel niet zelf (ADR-0013, uitzondering op ADR-0008).
- **Blijvende opslag**: na de eerste geslaagde snapshot vraagt de app `navigator.storage.persist()` (geen vraag aan de gebruiker
  in Chrome en Safari); het antwoord verandert niets aan de werking.

### 8.5 Wissen

| Wanneer                                                                                                                                  | Wat de gsm doet                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uitloggen, met verbinding                                                                                                                | (1) wachtrij doorsturen (8.6); (2a) **eerst** het cookie `__Host-sign_out_pending=1` (`Secure`, `Path=/`, **`SameSite=Lax`** zoals het sessiecookie, `Max-Age` = `SESSION_COOKIE_MAX_AGE_SECONDS`) via `document.cookie` (synchroon), en een bericht op het `BroadcastChannel` "signing-out"; (2b + 3) **daarna**, in één IndexedDB-transactie, de vlag `signOutPending` in `control` zetten en sleutel en gegevensstores leegmaken (7.3); (4) `location.replace('/auth/finish-sign-out')` (volledige documentnavigatie): dezelfde route als bij offline uitloggen, die de sessie beëindigt en alle koekjes wist (de proxy weigert elk ander verzoek met het markeercookie toch; de bestaande Server Action `signOut` blijft voor kantoor, dat geen markeercookie zet); (5) op `/login?reason=signed-out` de service worker uitschrijven; (6) G1. Valt de verbinding weg tijdens (4), dan rondt de proxy het af bij het eerstvolgende verzoek. |
| Uitloggen, zonder verbinding                                                                                                             | Stap (2a), (2b + 3), dan `location.replace('/offline?signed-out')`: een volledige documentnavigatie naar het scherm "Je bent uitgelogd" in de schil (5.8). Bij het eerste verzoek met verbinding rondt de proxy het uitloggen af (zie hieronder); daarna stap (5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Aanmelding verlopen (gsm-klok, 401 `session_expired`, of een pagina die via `/auth/session-expired` naar `/login?reason=expired` stuurt) | Offline: taken en klantgegevens meteen wissen, wachtrij → T5 in de schil. Online: de opruimstap van G1 (5.9): T5 als er een wachtrij is, daarna alles wissen; G1 "Je sessie is verlopen".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Account uitgeschakeld (403, of `/auth/inactive` → `/login?reason=disabled`)                                                              | Idem via de opruimstap van G1, met de tekst van het uitgeschakelde account (US-08 AC-4, US-43 AC-3).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Geen sessie meer (401 `signed_out`, of G1 zonder reden met lokale gegevens)                                                              | Opruimstap van G1: T5 met neutrale titel als er een wachtrij is, anders stil wissen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Taak niet meer van hem / geannuleerd                                                                                                     | Bij de volgende bijwerking verdwijnt ze uit `tasks` (volledig vervangen), tenzij er nog iets in de wachtrij staat voor die taak (US-41 AC-2, US-43 AC-4).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Handeling ouder dan 7 dagen                                                                                                              | Wordt bij openen "niet doorgestuurd" (T5), ook zonder verbinding (A49 (1)).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Uitloggen afronden zonder service worker** (review #258, B1). Het sessiekoekje is HttpOnly: de app kan het zonder verbinding
niet wissen, en de server weet niet dat er uitgelogd werd. Daarom:

- `src/proxy.ts` kijkt bij **elk** verzoek dat de matcher doorlaat of het cookie `__Host-sign_out_pending` er is, **vóór**
  `updateSession` (anders zou de proxy het sessiecookie eerst nog verversen). Zo ja, dan wordt **elk verzoek behalve
  `/auth/finish-sign-out` geweigerd** (review #258, derde review). Next.js haalt pagina's binnen de app op met `fetch` (RSC,
  ook prefetch), en een Server Action is een POST naar de pagina-URL; die moeten dus ook tegengehouden worden, niet enkel
  navigaties en `/api/*`. Een open tabblad of een pagina uit de bfcache heeft het HttpOnly-sessiecookie nog en zou anders T2
  van de vorige technieker kunnen ophalen of `completeTask` uitvoeren.
  - **Navigatie**: **303** naar `/auth/finish-sign-out`. Als navigatie telt (a) elk verzoek met `Sec-Fetch-Mode: navigate`,
    GET of POST (een POST is een formulier zonder JavaScript), en (b) elke GET **zonder `Sec-Fetch-Mode`**, buiten `/api/*` en
    zonder de headers `RSC`, `Next-Action` en `Next-Router-Prefetch`. Regel (b) geldt dus enkel als de header ontbreekt: een
    GET met `Sec-Fetch-Mode: no-cors` of `cors` (een subresource of `fetch`) is geen navigatie en krijgt de 401. Regel (b) vangt oudere browsers die `Sec-Fetch-Mode` niet sturen (Safari vóór
    16.4): die zouden anders JSON tonen en nooit bij `/auth/finish-sign-out` komen. Een 303 maakt van een POST een GET; de
    inhoud van het formulier wordt niet verwerkt. Even veilig als de 401: er wordt niets uitgevoerd, enkel doorgestuurd naar de
    route die het uitloggen afrondt (en die zonder markeercookie niets doet).
  - **Al het overige** (RSC-ophaling met de header `RSC`, prefetch met `Next-Router-Prefetch`, Server Action met `Next-Action`,
    alles onder `/api/*`, elke GET met een `Sec-Fetch-Mode` anders dan `navigate`, en elke andere methode die geen navigatie
    is): **401** met `{"error":"signed_out"}` en
    `Cache-Control: no-store`. Op een RSC-antwoord
    dat geen RSC is, schakelt de router van Next.js normaal over naar een gewone navigatie, die dan de 303 krijgt; een Server
    Action geeft een fout. De proef in BT-O06 bevestigt dat gedrag; de veiligheid hangt er niet van af.
  - **Er wordt niets uitgevoerd**: de proxy antwoordt zelf en geeft het verzoek niet door aan de pagina, de Server Action of de
    route handler. `updateSession` wordt niet aangeroepen, het sessiecookie dus niet ververst. De proxy roept Auth niet aan en
    leest de database niet (ADR-0008 blijft: de proxy beslist niets over de sessie, hij weigert enkel).
  - **Beveiligingsheaders op het vroege antwoord**: vandaag zet de proxy CSP en HSTS pas na `updateSession`. Dat wordt één
    stap voor elk antwoord: `const response = signOutPendingResponse(request) ?? (await updateSession(request))`, daarna
    `Content-Security-Policy` en (productie, https) `Strict-Transport-Security` op dat antwoord, zoals nu. Zo krijgen de 303 en de
    401 dezelfde headers als elke andere pagina. De test controleert ook de vaste headers van `next.config.ts`
    (`staticSecurityHeaders`) op het vroege antwoord; komen die er niet vanzelf op, dan zet de proxy ze erbij uit diezelfde lijst
    (één bron).
- **`SameSite=Lax`** (review #258, B1a): opent iemand de app via een link van buitenaf (mail, WhatsApp, sms), dan stuurt de
  browser het sessiecookie (`Lax`, `src/lib/supabase/cookie-options.ts`) mee; het markeercookie moet dan ook mee, anders toont de
  server T1 van het vorige account. Met `Strict` zou dat niet gebeuren. `__Host-` belet al dat een andere site het zet.
- **Levensduur**: `Max-Age` = `SESSION_COOKIE_MAX_AGE_SECONDS` (dezelfde constante als het sessiecookie). Na het zetten wordt het
  sessiecookie niet meer ververst (de proxy weigert eerst), dus het markeercookie leeft minstens even lang. Safari kapt een
  cookie dat JavaScript zet af op 7 dagen; dat is gelijk aan de sessieduur, dus geen gat, behalve als de klok van het toestel
  verzet wordt (beide cookies vervallen volgens die klok; zie de restrisico's in ADR-0013).
- **Wegnavigeren = altijd een volledige documentnavigatie** (herreview #258). Elke stap in het uitlogpad die het scherm
  verlaat, gebruikt `location.replace()`: met verbinding naar `/auth/finish-sign-out`, zonder verbinding naar de schil
  `/offline?signed-out` (scherm "Je bent uitgelogd"). Nooit `router.push`/`router.replace`, een state-wissel of een hash-wissel
  in hetzelfde document: de router-cache van Next.js houdt T1 en T2 in het geheugen van dat document, en de terugknop zou ze dan
  zonder serververzoek en zonder `pageshow` terugtonen. Geldt voor de dialoog Uitloggen, de handler van het `BroadcastChannel`,
  `pageshow`, `visibilitychange`, de controle bij het openen, de schil zelf (ook als ze al open is: `?signed-out` maakt er een
  ander document van, geen hash-wissel) en de sync bij een 401 of 403. Met `replace` verdwijnt bovendien de huidige pagina uit de
  geschiedenis; een oudere pagina in de geschiedenis is een ander document en komt via de bfcache of de server (zie hieronder).
  De service worker antwoordt op `/offline?…` met de bewaarde schil, en de schil negeert `?signed-out` zonder cookie of vlag (8.3).
  Eén helper (`leaveSignedOutDocument` in `src/lib/offline/`, client) doet die navigatie; alle plaatsen hierboven gebruiken
  hem, en een unit test controleert dat hij `location.replace` aanroept en nooit de router.
- **Bevroren tabblad** (herreview #258): een tabblad dat de browser bevroor, krijgt het `BroadcastChannel`-bericht mogelijk niet
  op tijd. Daarom leest de provider van `(technician)` en de schil ook bij `visibilitychange` (terug zichtbaar) het markeercookie
  en de vlag. Staat een van beide, dan `location.replace()` zoals hierboven, vóór er iets bijgewerkt of getoond wordt.
- **Terugknop en bfcache** (B1b, derde review): een Client Component in de layout van `(technician)` en in de schil luistert naar
  `pageshow`. Bij `event.persisted` volgt **altijd** `location.reload()` (ook een volledige documentnavigatie), zonder voorwaarde. Na een afgerond uitloggen zijn vlag
  en markeercookie immers al weg, dus een voorwaarde "enkel als de vlag staat" zou dan niet meer ingrijpen. Het herladen gaat
  opnieuw langs de server: met markeercookie de 303, zonder sessie de bestaande doorverwijzing naar G1, met een geldige sessie
  gewoon de pagina van wie nu aangemeld is. Offline laadt de service worker de schil, die eerst cookie en vlag leest (zie
  Crashmomenten). **Restrisico**: de browser toont de bewaarde pagina even vóór de handler loopt; het oude beeld kan dus één beeld
  lang zichtbaar zijn. Er is in die tijd geen interactie mogelijk die iets uitvoert (elk verzoek krijgt de 401 hierboven, of er is
  geen sessie meer).
- **Tweede tabblad** (B1c): elk tabblad luistert op het `BroadcastChannel` "signing-out". Bij een bericht sluit het zijn
  IndexedDB-verbinding (7.3) en doet het `location.replace()` naar `/auth/finish-sign-out` (met verbinding) of naar
  `/offline?signed-out` (zonder). Elke schrijfactie van de sync-module draait in een transactie die ook `control` omvat en eerst
  `signOutPending` leest; staat de vlag, dan schrijft ze **niets** (een snapshot of antwoord dat nog onderweg was, wordt
  weggegooid). Dat kan nu in één transactie, omdat de vlag in dezelfde database staat (7.3). IndexedDB voert transacties op
  dezelfde stores na elkaar uit: een schrijfactie die vóór de wis-transactie liep, wordt mee gewist; een die erna komt, ziet de
  vlag.
- **Bij het openen** (B1d): de schil (offline), de provider van `(technician)` (online) en de opruimstap van G1 lezen eerst het
  markeercookie (`document.cookie`) en de vlag, vóór ze iets tonen (en opnieuw bij `visibilitychange`, zie hierboven). Cookie of vlag gezet: alles stil wissen (zonder T5) en het
  uitloggen afronden; G1 volgt 5.9 stap 0. Staat de vlag zonder cookie, buiten `reason=signed-out`, dan zet de app het cookie
  opnieuw vóór ze naar `/auth/finish-sign-out` gaat (anders doet die route niets).
- **Crashmomenten** (B1d), in de volgorde cookie (2a), dan vlag en wissen (2b + 3), dan navigeren (4):
  1. **Na het cookie, vóór de vlag** (gegevens staan nog op de gsm, geen vlag). Online: de proxy weigert elk verzoek en stuurt de
     eerste navigatie naar `/auth/finish-sign-out`, dat de sessie beëindigt en naar `/login?reason=signed-out` stuurt;
     `LocalDataGuard` wist daar stil (5.9 stap 0, geen T5 met de naam van de vorige technieker). Offline: de schil ziet het
     cookie, wist stil en toont "Je bent uitgelogd".
  2. **Na vlag en wissen, vóór of tijdens de navigatie** (gsm leeg, vlag en cookie gezet). Online: zoals 1, er valt niets meer te
     wissen; daarna gaat de vlag weg. Offline: de schil ziet cookie en vlag en toont "Je bent uitgelogd".
     Een crash midden in de wis-transactie bestaat niet als apart geval: de transactie slaagt helemaal of niet (dan geval 1).
- `src/app/auth/finish-sign-out/route.ts` is een **route handler** (een Server Component kan geen cookies wissen), naar het voorbeeld
  van `src/app/auth/session-expired/route.ts`: zonder markeercookie doet hij niets en stuurt naar `/`; met markeercookie roept hij
  `endLocalSession` aan (`signOut` met scope `local`), wist de koekjes van Supabase en het markeercookie, en stuurt naar
  `/login?reason=signed-out`. Daar draait de opruimstap van G1 (stil wissen, vlag weg, 5.9 stap 0) en schrijft de app de service
  worker uit.
- **Geen serverlus** (herreview #258): blijft het markeercookie toch bestaan (de browser wist het niet), dan zou de proxy
  `/login?reason=signed-out` weer naar `/auth/finish-sign-out` sturen, en zo verder. Dat wordt afgebroken na één extra poging:
  - **Proxy**: een **navigatie** (zelfde definitie als hierboven) met markeercookie naar `/login?reason=signed-out` krijgt een
    **303 naar `/auth/finish-sign-out?retry=1`** in plaats van naar de gewone route. Enkel de route stuurt naar die URL, dus
    het cookie overleefde de route. Een RSC-, prefetch- of ander verzoek naar die URL houdt de **401**, zoals elk ander
    verzoek dat geen navigatie is.
  - **Route bij `retry=1`**: probeert nog één keer de sessie te beëindigen en de koekjes te wissen, en stuurt dan **niet** meer
    door. Hij antwoordt zelf met een kleine **vaste HTML-pagina**: `200`, `Cache-Control: no-store`, CSP- en HSTS-headers, geen
    `Location`, geen script, geen gegevens van een account. Omdat de route zelf antwoordt, komt er **geen tweede pad dat de
    proxy doorlaat**.
  - **Tekst van de vaste pagina** (mockup `g1-aanmelden.html?state=vaste-pagina`): titel "**Uitloggen is nog niet helemaal
    klaar**", tekst "De app kon het uitloggen niet afronden. Tik op **Opnieuw proberen**. Lukt het niet, sluit de app dan
    helemaal en open ze opnieuw. Lukt het dan nog niet, bel kantoor." Altijd deze variant: de server weet niet of de gsm gewist
    is, dus de pagina beweert dat niet. Knop **Opnieuw proberen** is een link naar `/login?reason=signed-out` (zo begint de
    reeks opnieuw: is het cookie intussen weg, dan G1 met de opruimstap; anders na één poging weer deze pagina). **Bel kantoor**
    (`tel:`) staat er enkel als `COMPANY_PHONE` ingesteld is; anders valt die knop weg en blijft de tekst ongewijzigd
    (mockup `?state=vaste-pagina+geen-telefoon`).
  - Hoogstens twee keer naar de route per poging van de gebruiker, dus geen lus. `retry=1` van buitenaf doet niets extra: zonder
    markeercookie stuurt de route naar `/`, met markeercookie meldt hij af, zoals gevraagd.
  - **Restrisico**: staat het cookie vast na crashmoment 1 (cookie gezet, gegevens nog niet gewist), dan blijven de gegevens
    **onzichtbaar** op de gsm (de server toont niets, de pagina heeft geen script) tot de schil of G1 opnieuw draait: bij een
    opening zonder verbinding (de schil ziet het cookie en wist), of zodra het cookie verdwijnt (uiterlijk na zijn `Max-Age`;
    dan wist G1, en toont het bij een wachtrij eerst T5 zoals bij een verlopen sessie, want zonder cookie en vlag weet G1 niet dat er
    uitgelogd werd). Ze blijven versleuteld (E2). Laatste uitweg: de websitegegevens van de app wissen (toestelchecklist, BT-O08).
- **Logout-CSRF**: een andere site kan het markeercookie niet zetten (`__Host-`: enkel deze host, `Secure`, zonder `Domain`, dus
  ook geen subdomein), en zonder markeercookie doet de route niets. Een link naar de route van buitenaf meldt dus niemand af.
- **Wat dit samen garandeert**: zolang het markeercookie staat, toont en doet de **server** niets voor het vorige account, met
  of zonder service worker. Op de **gsm** toont geen van de paden hierboven nog gegevens van het vorige account, **op voorwaarde
  dat** elk wegnavigeren een volledige documentnavigatie is (hierboven; getest). Wat overblijft: een pagina uit de bfcache kan
  één beeld lang zichtbaar zijn vóór ze herlaadt, zonder iets te kunnen ophalen of uitvoeren.
- **Tests** (BT-O06):
  - unit `src/proxy.test.ts`, met markeercookie: GET met `Sec-Fetch-Mode: navigate` → 303 naar `/auth/finish-sign-out`; POST
    met `Sec-Fetch-Mode: navigate` (formulier) → 303; **GET zonder `Sec-Fetch-Mode`** (oudere browser) naar `/my-tasks` → 303; **GET met `Sec-Fetch-Mode: no-cors`** en **met
    `Sec-Fetch-Mode: cors`**, zonder RSC-headers, naar `/my-tasks` → 401;
    **RSC-verzoek** (GET met header `RSC: 1`, met en zonder `Sec-Fetch-Mode`) → 401; prefetch (`Next-Router-Prefetch: 1`) → 401;
    **POST naar een Server Action** (header `Next-Action`, naar `/my-tasks/1042`) → 401; `/api/offline/v1/snapshot` (GET, ook
    zonder `Sec-Fetch-Mode`) → 401; POST zonder `Sec-Fetch-Mode` en zonder `Next-Action` → 401; `/auth/finish-sign-out` → wel
    doorgelaten; **navigatie naar `/login?reason=signed-out` → 303 naar `/auth/finish-sign-out?retry=1`**; RSC-verzoek en
    prefetch naar `/login?reason=signed-out` → 401. Telkens: `updateSession` niet aangeroepen, CSP aanwezig, HSTS in productie over
    https, vaste headers aanwezig;
  - e2e: tabblad A toont T2 van Kevin; in tabblad B wordt uitgelogd; in A een link volgen (RSC) en **Afmelden** versturen
    (Server Action `completeTask`): geen gegevens van Kevin, en de taak is in de database niet gewijzigd;
  - e2e "uitloggen, dan terugknop: de pagina herlaadt en het vorige account is niet zichtbaar" (online en offline, ook na een
    afgerond uitloggen), met als apart geval **"offline uitloggen vanaf T2, daarna terug"**: T1 → T2 openen (client-navigatie,
    dus in de router-cache), offline gaan, uitloggen, "Je bent uitgelogd" verschijnt, dan `page.goBack()`: geen naam, adres of
    taak van Kevin zichtbaar, en de URL van "Je bent uitgelogd" was een nieuw document (geen hash-wissel); unit "de uitlognavigatie
    gebruikt `location.replace`, nooit de router"; e2e "tabblad verborgen, in een ander tabblad uitgelogd, tabblad weer zichtbaar
    (`visibilitychange`): navigeert weg vóór het iets toont"; e2e "offline uitloggen, dan een link van buitenaf openen: G1, niet T1"; e2e "twee tabbladen,
    uitloggen in één: het andere toont niets meer en houdt geen verbinding open";
  - unit (in-memory `OfflineStore`) "sync schrijft niets na de vlag" en "wissen is één transactie"; e2e "IndexedDB-database
    bestaat nog, alle gegevensstores leeg" na uitloggen;
  - e2e crashmoment 1 (cookie gezet, vlag en gegevens niet): G1 met `reason=signed-out` wist stil, geen T5; crashmoment 2 (vlag
    en cookie, gsm leeg): G1, vlag daarna weg; vlag zonder cookie: cookie opnieuw gezet en uitloggen afgerond;
  - unit (`LocalDataGuard`) "weghalen van de vlag mislukt: melding 'Uitloggen is nog niet helemaal klaar', formulier weg, geen
    navigatie, ook niet na **Opnieuw proberen**"; "wissen mislukt: variant 'De app kon het uitloggen niet afronden.'";
  - unit (route `finish-sign-out`): met markeercookie en `retry=1` → `200`, vaste pagina, geen `Location`, `no-store`, CSP,
    tekst "De app kon het uitloggen niet afronden", link naar `/login?reason=signed-out`, **Bel kantoor** enkel met
    `COMPANY_PHONE`; zonder markeercookie (ook met `retry=1`) → naar `/`;
  - e2e "geen lus" (markeercookie dat de browser niet wist, nagebootst): het aantal navigaties naar `/auth/finish-sign-out` is
    **hoogstens 2** (de gewone en `?retry=1`), daarna de vaste pagina; na **Opnieuw proberen** opnieuw hoogstens 2.

Restrisico's (eerlijk, ook in ADR-0013): een gsm die nooit meer verbinding maakt, krijgt het wissen na uitschakelen nooit door;
wie de klok van zijn gsm terugzet, kan offline langer lezen (KO-3), en een verzette klok kan het markeercookie vroeger laten
vervallen; zonder verbinding uitgelogd betekent dat de sessie bij de server pas bij het eerste verzoek met verbinding eindigt;
wie het markeercookie met de hand verwijdert (ontwikkelaarstools, toestel in handen), houdt tot dan de oude sessie. Op een
iPhone hebben Safari en de app op het beginscherm aparte koekjes: uitloggen in de app beëindigt een aanmelding in Safari niet.
Die laatste drie vallen onder "vergeten uit te loggen" (A51). Bij de terugknop kan een pagina uit de bfcache één beeld lang
zichtbaar zijn vóór ze herlaadt; ze kan in die tijd niets meer ophalen of uitvoeren.

**Uit de bouw (BT-O06).** Aanvullingen op wat hierboven staat:

- **Markeercookie, zoals gebouwd** (beslissing Jurgen 25/12/2026, #334): het volgt de `Secure`-regel van de sessiecookies
  (`shouldUseSecureCookies`: `x-forwarded-proto`, het protocol en `SITE_URL`; op de gsm enkel het protocol van de pagina).
  **Op productie verandert er niets**: op https heet het `__Host-sign_out_pending`, is het `Secure`, `Path=/` en
  `SameSite=Lax`, en de server aanvaardt geen andere naam. Enkel op gewoon http (lokaal en CI) heet het `sign_out_pending`,
  zonder `Secure`, omdat WebKit daar geen `Secure`-cookie bewaart. Op gewoon http kan een andere toepassing op dezelfde
  host dit cookie dus zetten en zo een uitloggen uitlokken. Waar hierboven `__Host-sign_out_pending` en `Secure` staan,
  geldt dat voor https.
- **Proxy en RSC**: Next.js haalt de headers `RSC` en `Next-Router-Prefetch` weg vóór de proxy het verzoek ziet. Zulke verzoeken
  krijgen de 401 door hun `Sec-Fetch-Mode: cors`; `Next-Action` blijft zichtbaar. Enkel een browser zonder `Sec-Fetch-Mode` krijgt
  voor een RSC-ophaling de 303: ook dan wordt er niets uitgevoerd, het uitloggen wordt enkel afgerond.
- **Met of zonder verbinding**: `navigator.onLine` en daarna een `HEAD` op het manifest (de service worker laat `HEAD` door).
  Het scherm "Je bent uitgelogd" probeert opnieuw bij `online` en om de 5 seconden.
- **Eén keer vertrekken**: een document doet hoogstens één `location.replace()`. Een lopende navigatie breekt de controle van
  de verbinding af; dat mag het doel niet meer veranderen.
- **Tweede tabblad**: twee berichten. "hide" meteen (inhoud verbergen, verbinding sluiten), "leave" met het adres nadat de gsm
  gewist is.
- **Geweigerd of verlopen**: `account_inactive` gaat rechtstreeks naar `/login?reason=disabled` (G1 beëindigt de sessie als ze
  er nog is). Verlopen volgens de klok van de gsm: met verbinding naar `/auth/session-expired` (de server beslist), zonder naar
  `/offline#/verlopen`.
- **G1 zonder paginalading**: kwam G1 via de router in een document dat een pagina van de technieker toonde, dan laadt het
  eerst volledig opnieuw, zodat het geheugen leeg is.
- **Kop van de schil**: met een bewaarde kopie staat daar **Uitloggen**.
- **Formulier op G1**: formulier en **Wachtwoord vergeten?** staan altijd in de HTML van de server. Een klein script ervoor zet
  het blok op `inert` terwijl de pagina ingelezen wordt, dus nog vóór React. De opruimstap haalt dat pas weg als er gewist is.
  Zolang staat erboven de melding "Even geduld…" uit 5.9. Zonder JavaScript loopt het script niet en blokkeert niets; dat
  Next het formulier dan verborgen streamt, was al zo vóór deze bouwtaak.
- De vaste pagina toont de bedrijfsnaam, zoals de mockup (#263, punt 4).

### 8.6 Synchroniseren (`src/lib/offline/sync/`)

- **Wanneer**: bij het openen van T1 tot T4, bij terugkeer naar de app (`visibilitychange`), bij het `online`-signaal, na een
  online oppikking of afmelding, en elke 5 minuten zolang de app open is. Geen Background Sync (Safari kent het niet; één weg
  voor alle toestellen).
- **Volgorde**: eerst de wachtrij doorsturen, daarna de snapshot ophalen. Zo is de nieuwe stand na het doorsturen meteen zichtbaar,
  en verdwijnt een taak pas als er niets meer voor door te sturen is (US-41 AC-2).
- **Wachtrij**: één handeling per verzoek, oudste eerst. Bij `accepted`, `rejected` of `refused` gaat hij door met de volgende (elke
  handeling wordt apart beoordeeld; een geweigerde oppikking maakt van de afmelding die volgt een geweigerde afmelding, US-46 AC-11).
  Bij een netwerkfout, 503 of time-out stopt hij en probeert later opnieuw (oplopende wachttijd tot 5 minuten). Bij 401
  `session_expired`, 401 `signed_out` of 403 `account_inactive`: stoppen, `attempts` van de lopende handeling bewaren, en naar
  G1 met de juiste `reason` (6.2), waar de opruimstap T5 toont. Elke verzending verhoogt eerst `attempts`. Twee tabbladen tegelijk worden met `navigator.locks` na elkaar gezet; een
  dubbele verzending vangt de idempotentiesleutel sowieso op.
- **Snapshot**: vervangt `tasks`, `rejected` en (_offline 3.12_) `materials` volledig (geen "enkel de wijzigingen"; enkele
  tientallen taken en hoogstens enkele honderden materialen). Mislukt ze, dan blijft alles zoals het was, ook het tijdstip
  (US-41 AC-5).
- **Eén weg per taak**: staat er voor een taak iets in de wachtrij, dan gaat elke volgende handeling voor die taak ook via de
  wachtrij, ook met verbinding (dan meteen doorgestuurd). Anders zou een online afmelding aankomen vóór de oppikking die nog wacht.
  Zonder wachtrij voor die taak gebruikt de gsm online de bestaande Server Actions (`pickUpTask`, `completeTask`) zoals nu.
- **Offline of online?** De app beslist niet op `navigator.onLine` alleen (dat zegt "online" in een kelder met één streepje):
  een handeling gaat in de wachtrij als de Server Action of de route niet bereikbaar is, en de balk zegt "Offline" na een mislukte
  poging of als `navigator.onLine` false is.
- **Wat "niet bereikbaar" is** (herreview #258): enkel een netwerkfout, een time-out of een 503. Elk ander antwoord van de
  server is een antwoord, geen "offline". Een **401 of 403**, ook de 401 `signed_out` van de proxy bij het markeercookie, zet de
  handeling **niet** in de wachtrij. Omdat een Server Action bij zo'n 401 enkel een fout geeft, kijkt de gsm bij elke mislukte
  Server Action eerst naar het markeercookie: staat het, dan geen wachtrij, geen melding "niet gelukt", maar meteen het
  wegnavigeren van 8.5 (`location.replace`). Anders: een netwerkfout, time-out of 503 → wachtrij; elk ander antwoord
  volgt de bestaande afhandeling (verlopen of uitgeschakeld → G1 via `/auth/session-expired` of `/auth/inactive`; de route
  `actions` volgt de regels van de wachtrij hierboven). Test: unit "401 `signed_out` → niet in de wachtrij".

### 8.7 Pagina's, routes en Server Actions

```text
public/
  sw.js                                    # service worker (8.3), // @ts-check
  icons/…                                  # tijdelijke iconen (K-O6)
tsconfig.sw.json                           # typecheck van sw.js met lib webworker (8.3)
src/
  proxy.ts                                 # matcher: sw.js en public/icons uitsluiten; markeercookie → 303/401, met CSP en HSTS (8.5)
  app/
    manifest.ts                            # 8.2
    offline/page.tsx                       # statische schil (Client Component), buiten de route groups, noindex
    auth/finish-sign-out/route.ts          # route handler: rondt uitloggen af als het markeercookie er is (8.5)
    login/local-data-guard.tsx             # Client Component: opruimstap van G1, toont T5 en wist (5.9)
    (technician)/api/offline/v1/snapshot/route.ts  # GET (6.4); in de route group, zodat de guardtests gelden
    (technician)/api/offline/v1/actions/route.ts   # POST (6.2); in de route group, zoals de snapshot-route
    (technician)/
      offline-provider.tsx                 # Client Component: registratie SW, sync, balk, teller
      my-tasks/outbox/page.tsx             # T4 online
      my-tasks/beginscherm/page.tsx        # T6
    (backoffice)/tasks/rejected-completion-actions.ts   # takeOverRejectedCompletion, dismissRejectedCompletion
  lib/
    offline/decide.ts                      # decideOfflineAction (puur, unit tests)
    offline/clock.ts                       # klokcontrole met marge (puur)
    offline/schemas.ts                     # Zod voor snapshot en handeling (gedeeld door gsm en server)
    tasks/offline-snapshot.ts              # selectie A40 en samenstellen van de kopie (server-only)
    offline/messages.ts                    # redenen → Nederlandse teksten (één bron)
    offline/store/                         # IndexedDB + versleuteling + in-memory voor tests (client)
    offline/sync/                          # wachtrij en snapshot (client)
    offline/platform.ts                    # standalone, iOS (client)
    offline/leave-signed-out-document.ts   # enige wegnavigatie bij uitloggen: location.replace, nooit de router (8.5)
    tasks/offline-actions.ts               # transactie: handeling verwerken (server-only)
    tasks/rejected-completions.ts          # overnemen en afwijzen in een transactie (server-only)
```

- De afhankelijkheden gaan in één richting (tech-stack, Onderhoudbaarheid): componenten → routes/Server Actions → `src/lib` →
  database. De pure modules (`decide.ts`, `clock.ts`, `schemas.ts`, `messages.ts`) worden door gsm en server gedeeld; ze importeren
  niets uit `src/app`.
- **Client Components**: de offline-schil, de provider en de dialoog Uitloggen zijn Client Components; dat is onvermijdelijk voor
  offline (uitzondering op "Server Components standaard", ADR-0013). De online pagina's blijven Server Components.
- **De offline-schil** hergebruikt de presentatiecomponenten van T1, T2 en T3 (kaart, taakdetail, urenstepper) door ze los te
  maken van de gegevensbron (props in plaats van eigen queries), zodat er geen kopie van meer dan 10 regels ontstaat.
- **De offline-schil en het blok Materialen**: T3 online (facturatie BT-F05) en T3 in de schil gebruiken dezelfde
  presentatiecomponent voor het blok Materialen en de dialoog; enkel de zoekbron verschilt (online `searchMaterialsForCompletion`,
  offline een zoekfunctie op de store `materials`), via props. Geen kopie van de component.
- **`takeOverRejectedCompletion` / `dismissRejectedCompletion`**: `requireRole("backoffice")` eerst; Zod: id van de geweigerde
  afmelding, haar versie (`updated_at`), de versie van de taak, bij afwijzen de reden, bij overnemen (_offline 3.12_, K-O9)
  `materialChoices`: een lijst van hoogstens 30 paren `{ lineId: z.uuid(), choice: "as_free" | "skip" }` (`.strict()`, elk
  `lineId` hoogstens één keer), enkel voor uitgeschakelde materialen. Een `lineId` dat niet bij deze geweigerde afmelding hoort,
  geeft `invalid` en er verandert niets. De actie leest in de transactie
  welke materialen nu uitgeschakeld zijn (`FOR SHARE`); ontbreekt er een keuze, dan geen wijziging en de melding "Intussen is
  ook … uitgeschakeld" (5.11). Een keuze voor een actief materiaal wordt genegeerd (het wordt gewoon overgenomen). Eén transactie: geweigerde afmelding en taak
  `FOR UPDATE`, status `pending` controleren, technieker `FOR SHARE` (bij overnemen; een intussen uitgeschakelde technieker mag
  overgenomen worden, het gaat om gedaan werk), `checkTransition`, wijzigen, auditregel. Melding bij "al verwerkt" of "gewijzigd"
  zoals 5.11.

### 8.8 Content-Security-Policy (optie C2, goedkeuring nodig: ADR-0009)

- Pagina-CSP: `worker-src 'self'` en `manifest-src 'self'` **expliciet** toevoegen in `contentSecurityPolicy()`. Functioneel
  verandert er niets: zonder die regels valt de browser terug op `default-src 'self'` (en voor workers op `script-src`), wat al
  hetzelfde toelaat. De expliciete regels maken het zichtbaar en testbaar, en voorkomen dat een latere wijziging aan `default-src`
  of `script-src` de service worker stil mee verandert. `connect-src 'self'` blijft ongewijzigd.
- `sw.js` krijgt een eigen, strengere CSP (8.3); dat is een nieuwe header op een nieuw bestand.
- `src/lib/security-headers.test.ts` legt beide vast; `.zap/rules.tsv` wordt nagekeken voor de nieuwe bestanden (`sw.js`,
  `manifest.webmanifest`, `/offline`).

### 8.9 Auditlogboek (aanvulling op ADR-0007, via ADR-0013)

| Gebeurtenis                              | Waar                             | Actor      | Object       | Resultaat | Details (vast schema, `.strict()`)                                                                                                     |
| ---------------------------------------- | -------------------------------- | ---------- | ------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `task_picked_up` (nieuw)                 | route actions (offline oppikken) | technieker | taak         | success   | `offline: true`, `device_time`                                                                                                         |
| `task_completed` (bestaand)              | route actions (offline afmelden) | technieker | taak         | success   | `worked_minutes`, `offline: true`, `device_time`, _offline 3.12:_ `material_lines` (aantal regels, zoals online in de facturatie-epic) |
| `offline_action_refused` (nieuw)         | route actions                    | technieker | taak of leeg | refused   | `kind`, `reason`, `device_time`                                                                                                        |
| `completion_rejected` (nieuw)            | route actions                    | technieker | taak         | refused   | `reason`, `worked_minutes`, `device_time`, _offline 3.12:_ `material_lines`, `disabled_lines` (aantallen, geen omschrijvingen)         |
| `rejected_completion_taken_over` (nieuw) | `takeOverRejectedCompletion`     | backoffice | taak         | success   | `worked_minutes`, `from_status`, _offline 3.12:_ `material_lines`, `disabled_as_free`, `disabled_skipped`, `device_time_trusted`       |
| `rejected_completion_dismissed` (nieuw)  | `dismissRejectedCompletion`      | backoffice | taak         | success   | leeg (de reden staat in de tabel, niet in het logboek)                                                                                 |

- `occurred_at` blijft de klok van de database; `device_time` is een aparte, niet vertrouwde waarde (KO-6).
- Ook een handeling die niet aanvaard en niet bewaard wordt (`previous_session`, `too_old`, `invalid`) is een geweigerde
  handeling (KO-6) en krijgt een regel `offline_action_refused`. Het aantal regels wordt begrensd door de limiet per minuut per
  profiel (6.2 regel 2b, _voorstel_): boven die limiet komt er geen verwerking en geen regel. Dat is het logboek, niet de handeling:
  uren en notities staan er niet in. Bij `session_expired` en `account_inactive` gelden de bestaande gebeurtenissen
  (`session_expired`; voor een uitgeschakeld account geen nieuwe gebeurtenis, zoals nu bij elk verzoek van een uitgeschakelde gebruiker).
- Online `pickUpTask` staat nu op de uitzonderingenlijst; zie K-O5 (advies: ook online `task_picked_up` loggen).
- De snapshot-route komt op de uitzonderingenlijst van de guardtest (lezen van eigen gegevens), met motivatie.

### 8.10 Testen en bewijs

| Wat                                              | Hoe                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Beslisregel, klokcontrole, schema's, meldteksten | Unit (Vitest): elke rij van 6.3, grenzen van de marge (4:59 en 5:01), 7 dagen precies                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Route actions                                    | Unit (route-tests zoals de bestaande actietests) en database (`*.db.test.ts`): replay geeft hetzelfde antwoord, twee gelijktijdige verzoeken met dezelfde sleutel geven één effect, `FOR UPDATE` tegen gelijktijdig terugzetten, niets bewaard bij 6 en 7, Origin-controle                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Route snapshot                                   | Unit + database: enkel eigen taken van vandaag plus opgepikte, geen velden buiten A41, 401/403, `no-store`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Autorisatie                                      | Bestaande guardtests `route-authorization.test.ts`, `server-actions-matrix.test.ts`, audit-guard (nieuwe routes en acties)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Lokale opslag en wachtrij (logica)               | Unit met de in-memory `OfflineStore`: volgorde, eigenaarwissel wist, vervaldatum, 7 dagen, toestanden van 4.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Offline in de browser                            | End-to-end (Playwright, Chromium, gsm-project, productiebuild): service worker actief, `context.setOffline(true)`, T1/T2 uit de schil, oppikken en afmelden offline, weer online → doorgestuurd, IndexedDB leeg na uitloggen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Toegankelijkheid                                 | axe in de e2e-tests op T1 offline, T2 niet aanvaard, T4, T5, T6, dialoog Uitloggen, B3 met blok en dialogen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Materialen offline (_offline 3.12_)              | Unit: `decideOfflineAction` met `material_disabled`, `pending_exists` en de volgorde (taakconflict gaat voor); stille bevestiging met dezelfde materialen in een andere volgorde. Database: aanvaard = afmelding en `task_materials` samen, `material_disabled` = niets in `task_completions` en `task_materials`, alles in `rejected_completions` en `rejected_completion_materials`; overnemen met `as_free` en `skip`; materiaal uitgeschakeld tussen weigering en overnemen; `completed_at` = gsm bij `device_time_trusted`, anders `received_at` (US-47 AC-5, AC-6, met de prijsopzoeking van de facturatie-epic: € 60,00 en € 65,00). Ook de **selectie in de dagelijkse run** (facturatie BT-F07, A87): met de startdatum op 01/03 valt de afmelding van AC-5 (dag van het werk 28/02) **niet** in een voorstel, die van AC-6 (02/03) **wel**; en omgekeerd met de startdatum op 28/02 komen beide in een voorstel. Grootst toegelaten handeling (30 regels van 200 tekens met tekens van 3 bytes, notitie van 2000 tekens) wordt aanvaard en past onder 32 kB; een lichaam van meer dan 32 kB → 403 `forbidden`. Snapshot: geen prijsveld (`.strict()`), enkel actieve materialen. E2E offline: materiaal zoeken en ander materiaal, herladen, doorsturen, materialen zichtbaar in T2 en B3; axe op T3 offline met de dialoog en op B3 met de keuzegroep |
| iPhone en Android                                | **Manuele checklist** (Jurgen): beginscherm, aanmelden in de app, vliegtuigmodus, herstart, verlopen sessie, Safari zonder beginscherm bewaart niets                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Headers                                          | `security-headers.test.ts` (CSP, `sw.js`), ZAP passief op de nieuwe bestanden                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

Playwright ondersteunt service workers enkel in Chromium; de WebKit-engine van Playwright is geen Safari op een iPhone. Daarom
de manuele checklist (KO-9). Criteria die enkel op een echt toestel te bewijzen zijn (US-48 AC-1), krijgen een automatische test
van de voorwaarde (manifest, `display: standalone`, naam en iconen) met het id in de naam, plus de manuele check.

---

## 9. Bouwtaken (BT-O01 tot BT-O18)

Elke bouwtaak = één branch en één pull request, met tests, en de zes verplichte controles groen. De nummers zijn nieuw
(`BT-O…`), zodat ze niet botsen met BT-01 tot BT-22 of met de bouwtaken van de andere epics. Een developer verwijdert de
markering "Gepland" van een criterium in de PR die het volledig afdekt (hoofdstuk 10).

### Fase 1: raadplegen (US-40 tot US-43, US-48, US-08 AC-4)

| #      | Bouwtaak                                               | Inhoud                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Stories en criteria                                                                | Bewijs                                                                    | Hangt af van      |
| ------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------- |
| BT-O01 | Manifest, service worker en CSP                        | `manifest.ts`, tijdelijke iconen, `public/sw.js` (schil en vaste bestanden, enkel `response.ok && !response.redirected`, navigatie met time-out en terugval enkel voor `/my-tasks` en daaronder (#292), `/offline?…` meteen uit de cache en opgezocht zonder zoekterm, nooit persoonsgegevens; de schil negeert `?signed-out` zonder cookie of vlag en wist nooit op basis van de parameter, 8.3), `tsconfig.sw.json` met `lib: webworker` en `pnpm typecheck` over beide configuraties (8.3; dat script draait in CI, dus een CI-wijziging die eerst de goedkeuring van Jurgen vraagt: K-O8), registratie enkel voor techniekers met offline toegelaten, headers van `sw.js`, proxy-matcher, CSP C2 (na goedkeuring), lege statische `/offline`. **Eerst een korte proef** van de onzekere punten (redirect naar `/offline#…` bij navigatie, `setOffline` met service worker in Playwright, bijwerken van de schil).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | US-48 AC-1 (voorwaarde), US-40 AC-4 (geen browserfout)                             | unit (headers), e2e (SW actief, offline navigatie), ZAP                   | ADR-0013 aanvaard |
| BT-O02 | Snapshot-route                                         | `GET /api/offline/v1/snapshot`: selectie A40, velden A41, `rejected` (leeg tot fase 2), `session` met `expiresAt`, `no-store`, 401/403. Zod-schema gedeeld. Guard-uitzondering voor het logboek (K-O5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | US-40 AC-1, AC-2 (gegevens), US-43 AC-5, US-08 AC-4 (403), US-41 AC-4              | unit, database                                                            | BT-O01            |
| BT-O03 | Lokale opslag                                          | `OfflineStore` (IndexedDB + in-memory), één database met de store `control` (7.3), versleuteling E2 (na goedkeuring), eigenaarcontrole, wissen door de stores leeg te maken in één transactie (sleutel mee, geen `deleteDatabase`), verbinding sluiten bij `versionchange`, vervaldatum met `expiresAt`, `persist()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | US-43 AC-1 (wissen), AC-6, AC-8, US-08 AC-4 (wissen)                               | unit, e2e (IndexedDB leeg)                                                | BT-O01            |
| BT-O04 | Synchroniseren op de gsm                               | Provider in `(technician)`: wanneer ophalen (8.6), volledig vervangen, mislukken zonder verlies, verdwijnen van taken die niet meer van hem zijn.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | US-41 AC-1, AC-2, AC-3, AC-5, US-43 AC-4                                           | unit, e2e                                                                 | BT-O02, BT-O03    |
| BT-O05 | Offline-schil T1 en T2 en de verbindingsbalk           | `/offline` met hash-routes (`#/`, `#/taak/<nr>`), hergebruik van de presentatiecomponenten, balk (offline, verouderd, bijwerken mislukt, terug online), tab Afgewerkt uitgeschakeld, "niet beschikbaar", lege toestanden, bel- en kaartlinks.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | US-40 AC-1, AC-2, AC-4, AC-5, AC-6, AC-7, US-42 AC-1 tot AC-4, US-41 AC-5          | unit (componenten), e2e, axe                                              | BT-O04            |
| BT-O06 | Uitloggen, verlopen en uitgeschakeld (zonder wachtrij) | Uitloggen in de volgorde van 5.8 (eerst markeercookie, dan vlag en wissen in één transactie, service worker blijft tot het afronden), markeercookie `__Host-sign_out_pending` (`SameSite=Lax`, levensduur van het sessiecookie), controle in `src/proxy.ts` vóór `updateSession` die elk verzoek behalve `/auth/finish-sign-out` weigert (navigatie 303, de rest 401, ook RSC en Server Actions) met CSP en HSTS op dat antwoord, `pageshow`-handler (bij `event.persisted` altijd herladen), `BroadcastChannel` "signing-out" (verbinding sluiten, wegnavigeren) en geen schrijfacties van de sync na de vlag, cookie en vlag lezen bij het openen (schil, provider, G1), stap 0 van de opruimstap (`reason=signed-out` of vlag → stil wissen; vlag pas weg als het cookie weg is; melding "Uitloggen is nog niet helemaal klaar" zonder lus), wegnavigeren enkel met `location.replace` (helper `leaveSignedOutDocument`), cookie en vlag ook lezen bij `visibilitychange`, GET **zonder** `Sec-Fetch-Mode` (buiten `/api/*`, zonder RSC-headers) → 303 en een GET met `Sec-Fetch-Mode: no-cors` of `cors` → 401 (met unit test), 401 van de proxy niet in de wachtrij, **retry tegen een serverlus** (8.5: navigatie met markeercookie naar `/login?reason=signed-out` → 303 naar `/auth/finish-sign-out?retry=1`, RSC en prefetch daar → 401; de route bij `retry=1` probeert nog één keer en antwoordt dan met de vaste pagina zonder gegevens, zonder script en zonder `Location`, tekst "De app kon het uitloggen niet afronden…", **Opnieuw proberen** naar `/login?reason=signed-out`, **Bel kantoor** enkel met `COMPANY_PHONE`), route handler `/auth/finish-sign-out` (8.5), opruimstap op G1 (`LocalDataGuard`, 5.9) bij `reason=expired`, `reason=disabled`, `signed-out` en zonder reden, verlopen volgens `expiresAt` (ook offline), 401/403 → G1; geen `Clear-Site-Data`. Tests: na offline uitloggen toont de eerste online navigatie geen T1 van het vorige account (e2e, ook met de service worker uitgeschreven en via een link van buitenaf); uitloggen en dan terug toont het vorige account niet (e2e, bfcache); RSC-verzoek en POST naar een Server Action met markeercookie geven 401 en voeren niets uit (unit en e2e); tweede tabblad en beide crashmomenten (8.5); de route doet niets zonder markeercookie. | US-43 AC-1, AC-2 (zonder wachtrij), AC-3 (zonder wachtrij), AC-6, AC-7, US-08 AC-4 | unit, e2e, axe                                                            | BT-O05            |
| BT-O07 | Beginscherm                                            | Banner iPhone-Safari en tip Android op T1, T6 met beide uitlegversies, link "Werken zonder verbinding", geen opslag of service worker in Safari op een iPhone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | US-48 AC-2, AC-3, AC-4                                                             | unit (platform), e2e met nagebootste `navigator.standalone`, axe, manueel | BT-O05            |
| BT-O08 | Afronding fase 1                                       | E2E-stroom raadplegen (online openen → offline → lijst en detail → terug online → bijgewerkt → uitloggen → leeg), manuele toestelchecklist in `docs/quality/` (iPhone en Android), met een controle dat Vercel `Cache-Control: no-cache` op `/sw.js` doorgeeft, en met als laatste uitweg bij een vastzittend uitloggen (melding "Uitloggen is nog niet helemaal klaar" blijft na opnieuw openen) de stappen om de websitegegevens van de app te wissen (Android Chrome: Instellingen → Site-instellingen; iPhone: app van het beginscherm verwijderen en opnieuw toevoegen; Safari: Instellingen → Apps → Safari → Geavanceerd → Websitedata; de menunamen verschillen per versie en worden op de testtoestellen nagegaan), aanvulling privacydocumentatie (#88: wat, hoe lang, hoe gewist), ZAP-regels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | KO-9, KO-10; alle criteria van fase 1 als stroom                                   | e2e, manueel                                                              | BT-O01 tot BT-O07 |

### Fase 2: handelen (US-44 tot US-47, US-49)

| #      | Bouwtaak                                               | Inhoud                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Stories en criteria                                                                              | Bewijs                                                                                                                                                                                                                                | Hangt af van                                                                                            |
| ------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| BT-O09 | Datamodel fase 2                                       | Migratie `offline_actions`, `rejected_completions` (RLS, revoke, checks, indexen, trigger `updated_at`), nieuwe kolommen op `tasks` en `task_completions` (aanvulling van `received_at`), `transitions.ts` (`takeOverRejectedCompletion`), opschoning `offline_actions` (30 dagen, voorstel A-6). _Offline 3.12 (#348):_ tabel `rejected_completion_materials` (RLS, revoke, checks), kolom `device_time_trusted` met check, redenen `material_disabled` en `pending_exists`, index op `pending` per (taak, technieker), overgang Opgepikt → Afgewerkt bij dezelfde technieker (na K-O10).                                                                        | basis voor US-44 tot US-47                                                                       | database (RLS, checks), unit (overgangen)                                                                                                                                                                                             | BT-O08, facturatie BT-F02 (`price_items`) en BT-F05 (`task_materials`)                                  |
| BT-O10 | Beslisregels                                           | `decideOfflineAction` en `clock.ts`: alle rijen van 6.3, marge van 5 minuten, 7 dagen, vorige aanmelding. _Offline 3.12:_ materiaalcontrole na de taakcontrole (`material_disabled`), `pending_exists` (na K-O10), stille bevestiging met dezelfde materialen.                                                                                                                                                                                                                                                                                                                                                                                                    | US-46 AC-1, AC-2, AC-4, AC-5, AC-6, AC-7, AC-10, AC-11, AC-12 (beslisregel), US-44 AC-3 (server) | unit                                                                                                                                                                                                                                  | BT-O09                                                                                                  |
| BT-O11 | Route voor handelingen                                 | `POST /api/offline/v1/actions` volgens 6.2: herkomst, sessie, limiet per minuut (voorstel), rol, Zod, idempotentie, transactie, `offline_actions`, `rejected_completions`, domeinwijziging, auditregels (8.9). _Offline 3.12:_ `materials` in het schema (`materialLinesSchema`), lichaam tot 32 kB, materialen `FOR SHARE`, `task_materials` in dezelfde transactie als de afmelding, `rejected_completion_materials` met `was_disabled`, `device_time_trusted`, `disabledMaterialIds` in het antwoord.                                                                                                                                                          | US-46 AC-3, AC-8, AC-9, US-44 AC-6, AC-7, AC-10, US-45 AC-2, US-47 AC-3, AC-5                    | unit, database (replay, gelijktijdig, alles of niets met materialen, prijs van de gsm-dag, **selectie in de run vóór en na de startdatum** (A87), grootst toegelaten handeling onder 32 kB en lichaam boven 32 kB → 403), audit-guard | BT-O10, facturatie BT-F07 (prijsopzoeking en selectie in de run voor de tests van US-47 AC-5)           |
| BT-O18 | Materiaallijst op de gsm (_nieuw, offline 3.12, #348_) | Snapshot-route: `materials` (actief, enkel id, omschrijving, eenheid; één leesfunctie met `searchMaterialsForCompletion`), `rejected` met materialen; Zod `.strict()` uitgebreid; store `materials` (hoger schemanummer, wissen in dezelfde transactie, 7.3); volledig vervangen bij elke bijwerking; zoekfunctie op de store. BT-O02 (gebouwd) verandert niet van nummer; dit is de aanvulling.                                                                                                                                                                                                                                                                  | US-41 AC-6, US-43 AC-5                                                                           | unit (schema zonder prijsveld, selectie actief), database (uitgeschakeld en `labour` niet in de snapshot), e2e (inhoud IndexedDB zonder `€` of prijs)                                                                                 | BT-O09, facturatie BT-F02 (`price_items`) en BT-F05 (`searchMaterialsForCompletion`)                    |
| BT-O12 | Wachtrij op de gsm                                     | Offline oppikken (T2-dialoog) en afmelden (T3), labels in T1 en T2, volgorde, doorsturen (8.6), "één weg per taak", `navigator.locks`, overleeft herstart. _Offline 3.12:_ blok Materialen in T3 offline (5.4) met de gedeelde component van BT-F05, zoeken op de store, "geen lijst op de gsm", materialen in de handeling.                                                                                                                                                                                                                                                                                                                                      | US-44 AC-1, AC-2, AC-9, US-45 AC-1, AC-3, US-49 AC-1, AC-4, US-05 AC-7 (offline, toelichting)    | unit (in-memory), e2e offline → online, axe (T3 offline met dialoog)                                                                                                                                                                  | BT-O11, BT-O18, facturatie BT-F05                                                                       |
| BT-O13 | T4 en resultaten                                       | T4 (`/my-tasks/outbox` en `#/doorsturen`), standen, redenen (`messages.ts`), "Nu doorsturen", "alles doorgestuurd", iPhone-tekst, waarschuwing 24 uur en "tot wanneer", niet aanvaard in T2 met uren tot kantoor beslist. _Offline 3.12:_ materialen in T2 en T4, reden `material_disabled` met de omschrijving, `pending_exists`, geen **Afmelden** bij een wachtende geweigerde afmelding (ook online T2, na K-O10).                                                                                                                                                                                                                                            | US-44 AC-4, AC-8, US-45 AC-4, US-46 AC-12 (gsm), US-49 AC-2, AC-3, AC-5, AC-6, AC-7              | unit, e2e, axe                                                                                                                                                                                                                        | BT-O12                                                                                                  |
| BT-O14 | Uitloggen, verlopen en uitgeschakeld met wachtrij      | Dialoog Uitloggen in twee stappen (eerst proberen door te sturen), T5 bij verlopen, vorige aanmelding, te oud, uitgeschakeld en `signed_out` (in de schil en via de opruimstap van G1), met "niet" of "mogelijk niet doorgestuurd" volgens `attempts` (5.6); daarna wissen. _Offline 3.12:_ materialen in de dialoog en op T5.                                                                                                                                                                                                                                                                                                                                    | US-44 AC-5, US-43 AC-2, AC-3 (met wachtrij), US-46 AC-3 (gsm), AC-8 (gsm)                        | unit, e2e, axe                                                                                                                                                                                                                        | BT-O13                                                                                                  |
| BT-O15 | Kantoor: geweigerde afmeldingen                        | Balk en label in B1, blok in B3, dialogen Uren overnemen en Afwijzen, Server Actions, tijdlijn met beide tijdstippen, auditregels. **Overnemen bij een geannuleerde taak pas na K-O1.** _Offline 3.12:_ materialen in het blok (met label Uitgeschakeld), regel "Telt voor prijs en facturatie", knop **Uren en materialen overnemen**, `task_materials` bij overnemen, `completed_at` volgens `device_time_trusted` (7.2), reden `material_disabled` in B1 en B3, keuze per uitgeschakeld materiaal en controle bij overnemen (**pas na K-O9**), overnemen vanuit Opgepikt en `completeTask` weigeren bij een wachtende geweigerde afmelding (**pas na K-O10**). | US-47 AC-1, AC-3, AC-4, AC-6, US-46 AC-6, AC-11, AC-12 (kantoor)                                 | unit, database (overnemen met `as_free`/`skip`, prijs van de dag van ontvangst, **selectie in de run vóór en na de startdatum** (A87) met de dag van ontvangst), e2e, axe                                                             | BT-O11, facturatie BT-F05 en BT-F07 (prijsopzoeking en selectie in de run voor de tests van US-47 AC-6) |
| BT-O16 | Export en periode                                      | Kolom "Ontvangen" in de CSV, uitleg op B4, periode volgens `completed_at` (gsm-dag na controle); afstemmen met de facturatie-epic (export verandert daar ook). _Offline 3.12:_ dezelfde helper `completion-period.ts` voor export, prijs en startdatum (7.2).                                                                                                                                                                                                                                                                                                                                                                                                     | US-47 AC-2                                                                                       | unit (`csv.ts`, periode)                                                                                                                                                                                                              | BT-O11                                                                                                  |
| BT-O17 | Afronding fase 2                                       | E2E-stromen: offline oppikken en afmelden → aanvaard; conflict (kantoor geeft taak aan collega) → geweigerd → kantoor neemt over; replay; verlopen met wachtrij. _Offline 3.12:_ offline afmelden met materialen → aanvaard; materiaal uitgeschakeld → hele afmelding geweigerd → kantoor neemt over met ander materiaal. Manuele toestelchecklist uitgebreid. Aanvraag beveiligingsaudit (KO-11).                                                                                                                                                                                                                                                                | Alle criteria van fase 2 als stroom, KO-11                                                       | e2e, manueel                                                                                                                                                                                                                          | BT-O12 tot BT-O16, BT-O18                                                                               |

De volgorde in de tabel is de bouwvolgorde: BT-O18 kan zodra BT-O09 klaar is en moet vóór BT-O12 (het nummer is nieuw, de
plaats volgt de afhankelijkheden). Fase 2 komt na de facturatie-epic (advies K-O7), omdat ze `price_items` en `task_materials` gebruikt.

Totaal: **18 bouwtaken**, 8 in fase 1 en 10 in fase 2. Fase 1 kan zonder fase 2 in productie: er is dan niets om door te
sturen, en offline werkt enkel raadplegen. In fase 1 blijven oppikken en afmelden zonder verbinding de bestaande melding
geven ("Dat is niet gelukt. Controleer je internetverbinding…"). In de offline-schil staat geen knop Oppikken of Afmelden,
maar de tekst "Oppikken en afmelden kan enkel met verbinding." (zie 5.3, beslissing #311), zodat niets stil mislukt (KO-8).

**Vóór fase 1, voor de analist**: US-43 en US-48 staan op Gepland op storyniveau, maar hun criteria vallen in twee fases
(US-43 AC-2 en AC-3 worden pas in BT-O14 volledig, US-48 AC-2 pas in BT-O17). De analist zet die twee stories om naar
markeringen per criterium (`- **US-43 AC-1 (Gepland #250):** …`), zodat de bouw-PR's van fase 1 enkel de criteria vrijgeven die
ze volledig afdekken (hoofdstuk 10).

---

## 10. Traceerbaarheid

Elk criterium van de epic, met de bouwtaak die het **volledig** afdekt (en dus de markering Gepland weghaalt) en het bewijs.
Alle stories zijn Must.

| Criterium   | Kort                                                                                                  | Scherm(en)      | Bouwtaak (volledig)                                   | Bewijs                                                                                                                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US-08 AC-4  | Uitschakelen wist de gsm bij het volgende contact                                                     | G1, T5          | BT-O06                                                | unit (route 403), e2e                                                                                                                                                                    |
| US-40 AC-1  | Offline Mijn taken van vandaag, zelfde volgorde                                                       | T1              | BT-O05                                                | e2e                                                                                                                                                                                      |
| US-40 AC-2  | Offline zelfde taakdetail                                                                             | T2              | BT-O05                                                | e2e, unit (velden snapshot)                                                                                                                                                              |
| US-40 AC-3  | (Vervallen 21/12/2026)                                                                                | —               | —                                                     | —                                                                                                                                                                                        |
| US-40 AC-4  | Niet bewaard: melding, geen browserfout                                                               | T1, T2          | BT-O05                                                | e2e                                                                                                                                                                                      |
| US-40 AC-5  | Nog niets bewaard                                                                                     | T1              | BT-O05                                                | e2e                                                                                                                                                                                      |
| US-40 AC-6  | Bellen en kaarten offline                                                                             | T2              | BT-O05                                                | unit (links), e2e                                                                                                                                                                        |
| US-40 AC-7  | Leesbaar op gsm zonder inzoomen                                                                       | T1, T2          | BT-O05                                                | e2e (gsm-project), axe                                                                                                                                                                   |
| US-41 AC-1  | Automatisch bijwerken bij verbinding                                                                  | T1              | BT-O04                                                | e2e                                                                                                                                                                                      |
| US-41 AC-2  | Taak aan collega, Open of geannuleerd verdwijnt                                                       | T1              | BT-O04                                                | unit, e2e                                                                                                                                                                                |
| US-41 AC-3  | Gewijzigde gegevens zichtbaar                                                                         | T1, T2          | BT-O04                                                | e2e                                                                                                                                                                                      |
| US-41 AC-4  | Met verbinding gaat de server voor                                                                    | T1, T2          | BT-O04                                                | e2e                                                                                                                                                                                      |
| US-41 AC-5  | Mislukte bijwerking: oude kopie blijft, tijdstip blijft                                               | balk            | BT-O05                                                | unit (BT-O04), e2e                                                                                                                                                                       |
| US-41 AC-6  | _Nieuw 3.12:_ materiaallijst op de gsm bijgewerkt                                                     | T3 (dialoog)    | BT-O18                                                | unit (vervangen), database (selectie), e2e                                                                                                                                               |
| US-42 AC-1  | Offline-melding met tijdstip, in tekst                                                                | balk            | BT-O05                                                | e2e, axe                                                                                                                                                                                 |
| US-42 AC-2  | Waarschuwing "niet van vandaag"                                                                       | balk            | BT-O05                                                | unit (grens 00:00), e2e                                                                                                                                                                  |
| US-42 AC-3  | Melding verdwijnt, voorgelezen zonder focuswissel                                                     | balk            | BT-O05                                                | e2e (live-zone), axe                                                                                                                                                                     |
| US-42 AC-4  | Online geen offline-melding                                                                           | balk            | BT-O05                                                | e2e                                                                                                                                                                                      |
| US-42 AC-5  | (Vervallen 21/12/2026)                                                                                | —               | —                                                     | —                                                                                                                                                                                        |
| US-43 AC-1  | Uitloggen wist alles                                                                                  | dialoog, G1     | BT-O06 (zonder wachtrij), BT-O14 (met)                | e2e (IndexedDB en caches leeg)                                                                                                                                                           |
| US-43 AC-2  | Aanmelding ouder dan 7 dagen: wissen, lijst eenmalig (_3.12:_ met materialen)                         | T5, G1          | BT-O14                                                | unit (klok), e2e                                                                                                                                                                         |
| US-43 AC-3  | Uitgeschakeld: niets aanvaard, lijst, wissen (_3.12:_ met materialen)                                 | T5, G1          | BT-O14                                                | unit, e2e                                                                                                                                                                                |
| US-43 AC-4  | Taak niet meer van mij: klantgegevens weg                                                             | T1              | BT-O04                                                | unit                                                                                                                                                                                     |
| US-43 AC-5  | Enkel wat T1 en T2 tonen staat op de gsm, _3.12:_ plus de materiaallijst zonder prijzen               | —               | BT-O18 (BT-O02 dekte het deel zonder materialen)      | unit (schema `.strict()`, geen prijsveld), e2e (inhoud IndexedDB zonder prijs)                                                                                                           |
| US-43 AC-6  | B ziet niets van A                                                                                    | G1, T1          | BT-O06                                                | e2e (twee accounts na elkaar)                                                                                                                                                            |
| US-43 AC-7  | Ander account enkel na uitloggen; nooit onder B doorgestuurd                                          | G1, dialoog     | BT-O06 (fase 1), BT-O14                               | e2e, unit (eigenaarwissel)                                                                                                                                                               |
| US-43 AC-8  | Privégsm: niets extra, geen toestemmingen                                                             | —               | BT-O14 (na AC-1 tot AC-5)                             | unit (geen permissies gevraagd; Permissions-Policy ongewijzigd)                                                                                                                          |
| US-44 AC-1  | Offline afmelden, blijft na herstart                                                                  | T3, T1          | BT-O12                                                | e2e (herladen offline)                                                                                                                                                                   |
| US-44 AC-2  | Automatisch doorgestuurd, Afgewerkt                                                                   | T1, T4          | BT-O12                                                | e2e                                                                                                                                                                                      |
| US-44 AC-3  | Zelfde regels, server controleert opnieuw                                                             | T3              | BT-O12 (gsm), BT-O10 (server)                         | unit                                                                                                                                                                                     |
| US-44 AC-4  | Geweigerd: reden, uren (_3.12:_ en materialen) zichtbaar, bel kantoor                                 | T2, T4          | BT-O13                                                | e2e, axe                                                                                                                                                                                 |
| US-44 AC-5  | Uitloggen met wachtrij: eerst doorsturen, dan keuze in twee stappen (_3.12:_ materialen in de lijst)  | dialoog         | BT-O14                                                | e2e, axe                                                                                                                                                                                 |
| US-44 AC-6  | Twee keer doorgestuurd = één afmelding                                                                | —               | BT-O11                                                | database                                                                                                                                                                                 |
| US-44 AC-7  | Beide tijdstippen bewaard                                                                             | B3              | BT-O11                                                | database                                                                                                                                                                                 |
| US-44 AC-8  | Waarschuwing 24 uur voor het verlopen                                                                 | balk            | BT-O13                                                | unit (grens), e2e                                                                                                                                                                        |
| US-44 AC-9  | _Nieuw 3.12:_ offline materialen kiezen uit de lijst of ander materiaal, één handeling                | T3              | BT-O12                                                | unit (Zod gedeeld), e2e offline (zoeken, ander materiaal, herladen), axe                                                                                                                 |
| US-44 AC-10 | _Nieuw 3.12:_ server controleert materialen, alles of niets                                           | —, T2           | BT-O11                                                | database (afmelding en `task_materials` samen; bij weigering geen van beide)                                                                                                             |
| US-45 AC-1  | Offline oppikken                                                                                      | T2, T1          | BT-O12                                                | e2e                                                                                                                                                                                      |
| US-45 AC-2  | Kantoor ziet nog Toegewezen                                                                           | B3              | BT-O11                                                | database                                                                                                                                                                                 |
| US-45 AC-3  | Volgorde oppikken, dan afmelden                                                                       | T4              | BT-O12                                                | unit, e2e                                                                                                                                                                                |
| US-45 AC-4  | Oppikking geweigerd: reden, afmelding niet stil                                                       | T2, T4          | BT-O13                                                | e2e                                                                                                                                                                                      |
| US-46 AC-1  | Server beslist volgens A46, niets stil verloren                                                       | —               | BT-O10                                                | unit                                                                                                                                                                                     |
| US-46 AC-2  | Enkel gegevens gewijzigd: aanvaard                                                                    | —               | BT-O10                                                | unit, database                                                                                                                                                                           |
| US-46 AC-3  | Uitgeschakeld of sessie te oud: niets bewaard, gsm toont (_3.12:_ met materialen)                     | T5              | BT-O14 (gsm; server in BT-O11)                        | database, e2e                                                                                                                                                                            |
| US-46 AC-4  | Zelfde controles als online                                                                           | —               | BT-O10                                                | unit                                                                                                                                                                                     |
| US-46 AC-5  | Oppikking geweigerd (collega, Open, geannuleerd)                                                      | T2              | BT-O10                                                | unit                                                                                                                                                                                     |
| US-46 AC-6  | Afmelding na terugzetten of aan collega: geweigerde afmelding (_3.12:_ met materialen)                | T2, B3          | BT-O15 (beslisregel in BT-O10, bewaren in BT-O11)     | unit, database                                                                                                                                                                           |
| US-46 AC-7  | Geannuleerd: geweigerde afmelding                                                                     | T2, B3          | BT-O10                                                | unit, database                                                                                                                                                                           |
| US-46 AC-8  | Te oud of vorige aanmelding: niets bewaard                                                            | T5              | BT-O14 (gsm; server in BT-O11)                        | unit, database                                                                                                                                                                           |
| US-46 AC-9  | Replay: zelfde antwoord, geen tweede effect                                                           | —               | BT-O11                                                | database                                                                                                                                                                                 |
| US-46 AC-10 | Klokcontrole met marge van 5 minuten                                                                  | —               | BT-O10                                                | unit (4:59, 5:01)                                                                                                                                                                        |
| US-46 AC-11 | Afmelding na geweigerde oppikking (klok) (_3.12:_ met materialen)                                     | B3, T2          | BT-O15 (beslisregel in BT-O10)                        | unit, database                                                                                                                                                                           |
| US-46 AC-12 | _Nieuw 3.12:_ uitgeschakeld materiaal: hele afmelding geweigerd, alles bewaard, reden en materiaal    | T2, B1, B3      | BT-O15 (beslisregel BT-O10, route BT-O11, gsm BT-O13) | unit (volgorde, `material_disabled`), database (niets in `task_completions`/`task_materials`, alles in `rejected_completion_materials`), e2e, axe                                        |
| US-47 AC-1  | Tijdlijn met tijdstip gsm en ontvangst                                                                | B3              | BT-O15                                                | unit (`buildTimeline`), e2e                                                                                                                                                              |
| US-47 AC-2  | Export volgens V53/A50, met datum van ontvangst                                                       | B4              | BT-O16                                                | unit (`csv.ts`, periode)                                                                                                                                                                 |
| US-47 AC-3  | Auditlogboek met offline-aanduiding                                                                   | —               | BT-O11                                                | unit (schema), database                                                                                                                                                                  |
| US-47 AC-4  | Kantoor ziet en verwerkt geweigerde afmelding (_3.12:_ ook materialen overnemen; ook bij US-46 AC-12) | B1, B3          | BT-O15                                                | unit, database (overnemen met `as_free`/`skip`), e2e, axe                                                                                                                                |
| US-47 AC-5  | _Nieuw 3.12:_ klok betrouwbaar: dag op de gsm voor prijs en startdatum (28/02, € 60,00)               | B3              | BT-O11                                                | database (`completed_at` = gsm-tijd) + unit met de prijsopzoeking van de facturatie-epic + databasetest van de selectie in de run vóór en na de startdatum (A87; BT-F07)                 |
| US-47 AC-6  | _Nieuw 3.12:_ klok niet betrouwbaar: dag van ontvangst bij overnemen (02/03, € 65,00)                 | B3              | BT-O15                                                | database (`completed_at` = `received_at` bij `device_time_trusted = false`) + unit met de prijsopzoeking + databasetest van de selectie in de run vóór en na de startdatum (A87; BT-F07) |
| US-48 AC-1  | Icoon op beginscherm, zonder adresbalk                                                                | T6              | BT-O01                                                | e2e (manifest), manueel                                                                                                                                                                  |
| US-48 AC-2  | Vanaf beginscherm offline werken                                                                      | T1 tot T4       | BT-O17                                                | manueel (+ e2e in Chromium standalone niet mogelijk: zie 8.10)                                                                                                                           |
| US-48 AC-3  | iPhone in Safari: uitleg en opnieuw aanmelden                                                         | T1 (banner), T6 | BT-O07                                                | e2e (nagebootst), axe                                                                                                                                                                    |
| US-48 AC-4  | iPhone in Safari: geen offline-belofte, uitleg bereikbaar                                             | T1, T6          | BT-O07                                                | unit (platform), e2e                                                                                                                                                                     |
| US-49 AC-1  | Teller en label per taak                                                                              | balk, T1        | BT-O12                                                | e2e                                                                                                                                                                                      |
| US-49 AC-2  | Overzicht per handeling                                                                               | T4              | BT-O13                                                | e2e, axe                                                                                                                                                                                 |
| US-49 AC-3  | Teller weg, eenmalig "alles doorgestuurd", voorgelezen                                                | balk            | BT-O13                                                | e2e                                                                                                                                                                                      |
| US-49 AC-4  | Mislukt: blijft wachten, opnieuw, "Nu doorsturen"                                                     | T4              | BT-O12                                                | unit, e2e                                                                                                                                                                                |
| US-49 AC-5  | iPhone: enkel als de app open is                                                                      | balk, T4        | BT-O13                                                | unit (platform), e2e (nagebootst)                                                                                                                                                        |
| US-49 AC-6  | Niet aanvaard blijft tot verwerkt, hoogstens 7 dagen (_3.12:_ met materialen)                         | T2, T4          | BT-O13                                                | unit                                                                                                                                                                                     |
| US-49 AC-7  | "Tot wanneer" bij bijna 7 dagen of aanmelding binnen 24 uur                                           | T4              | BT-O13                                                | unit                                                                                                                                                                                     |

**US-48 AC-2** vraagt een app op het beginscherm; dat kan Playwright niet nabootsen. De bouw-PR bewijst het met een e2e-test
die de offline-werking in Chromium test met het id in de naam (de functie is dezelfde), en de manuele checklist bewijst het op
een iPhone. Komt de reviewer tot een ander oordeel, dan wordt het een baseline-regel met issue en goedkeuring van Jurgen.

**Bestaande stories** (US-03, US-05, US-11): de tekst van hun criteria verandert niet. Online blijven hun tests gelden; offline
worden ze gedekt door US-40 (raadplegen), US-44 (afmelden) en US-45 (oppikken). _Offline 3.12:_ de toelichting bij US-05 AC-7
(materialen gelden ook zonder verbinding) wordt gedekt door US-44 AC-9 en AC-10 (BT-O12, BT-O11); US-05 AC-7 zelf blijft bij de
facturatie-epic (BT-F05).

**Wijzigingen in offline 3.12 (#348), samengevat** (beslissing #266):

| Soort     | Criteria                                                                                                              | Bouwtaak                       |
| --------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Nieuw     | US-41 AC-6, US-44 AC-9, US-44 AC-10, US-46 AC-12, US-47 AC-5, US-47 AC-6 (allemaal Gepland #250)                      | BT-O18, BT-O12, BT-O11, BT-O15 |
| Gewijzigd | US-43 AC-2, AC-3, AC-5, US-44 AC-4, AC-5, US-46 AC-3, AC-6, AC-11, US-47 AC-4, US-49 AC-6 (id behouden, Gepland #250) | zoals in de tabel hierboven    |
| Vervallen | geen                                                                                                                  | —                              |

US-43 AC-5 stond al op Gepland (#250; BT-O02 dekte het deel zonder materialen, maar haalde de markering niet weg) en wijzigde
in offline 3.12 (materiaallijst zonder prijzen); BT-O18 dekt het criterium volledig en haalt de markering weg. US-46 AC-6 en AC-11 wijzigden (materialen bewaard en overgenomen); ze zijn pas volledig met BT-O15.

---

## 11. Wijzigingen aan bestaande schermen

Bijgewerkt in [`docs/design/taakplanning.md`](taakplanning.md) met een korte verwijzing naar dit document; de mockups van de
basis zijn niet aangepast (zie hoofdstuk 2).

| Scherm         | Wat verandert                                                                                                                                                                                             | Waar beschreven |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| T1             | Verbindingsbalk, teller en labels van de wachtrij; offline-toestand; banner/tip beginscherm; link "Werken zonder verbinding"                                                                              | 5.1, 5.2, 5.7   |
| T2             | Offline-toestand; offline oppikken; blokken "nog niet doorgestuurd" en "niet aanvaard"                                                                                                                    | 5.3             |
| T3             | Offline afmelden via de wachtrij; "één weg per taak"; _offline 3.12:_ blok Materialen offline, uit de lijst op de gsm (het online blok komt uit de facturatie-epic)                                       | 5.4             |
| Kop technieker | **Uitloggen** wist de gsm en kan de dialoog openen                                                                                                                                                        | 5.8             |
| G1             | Nieuwe melding na uitloggen; offline-toestand in de app op het beginscherm                                                                                                                                | 5.9             |
| B1             | Balk "offline afmeldingen wachten op je beslissing" en label in de rij                                                                                                                                    | 5.10            |
| B3             | Tijdlijn met beide tijdstippen; blok en dialogen voor een geweigerde afmelding; _offline 3.12:_ materialen, "Telt voor prijs en facturatie", variant met uitgeschakeld materiaal (_voorstel_ K-O9, K-O10) | 5.11            |
| B4             | Kolom "Ontvangen" in het bestand; één zin uitleg                                                                                                                                                          | 5.12            |
| Algemeen       | De melding "Dat is niet gelukt. Controleer je internetverbinding…" geldt op een gsm met offline-ondersteuning niet meer voor oppikken en afmelden; V17 "offline werken zit niet in scope" is achterhaald  | 5 (inleiding)   |

Geen enkel bestaand scherm vervalt.

---

## 12. Open vragen en keuzes voor Jurgen

De analyse heeft geen blokkerende open vragen meer. Hieronder wat dit ontwerp nog nodig heeft, telkens met advies.

### 12.1 Keuzes (Jurgen)

Elke vraag hieronder staat op zichzelf (één issue per vraag), met advies en de bouwtaak waarvoor het antwoord nodig is.

- **K-O1 Uren overnemen bij een geweigerde afmelding.** Mag "Uren overnemen" een taak naar Afgewerkt brengen vanuit Open,
  Toegewezen en Geannuleerd? Vandaag is Geannuleerd een eindstatus. _Advies:_ ja, enkel via deze actie en enkel voor de
  backoffice; niet vanuit Opgepikt (eerst terugzetten), Afgewerkt of Gefactureerd (dan enkel afwijzen, eventueel Uren
  corrigeren). Reden: US-46 AC-7 zegt dat er bij een geannuleerde taak werk gedaan kan zijn dat gefactureerd moet worden.
  Alternatief: bij Geannuleerd enkel afwijzen, en kantoor maakt een nieuwe taak. _Nodig vóór:_ BT-O15.
- **K-O2 Twee fases.** Leveren we eerst raadplegen (BT-O01 tot BT-O08) en daarna handelen (BT-O09 tot BT-O18) op, of alles in
  één reeks? _Advies:_ twee fases; fase 1 heeft geen conflictrisico en bewijst de service worker op echte toestellen vóór er
  uren via de gsm lopen. _Nodig vóór:_ BT-O01.
- **K-O3 Materialen in een offline afmelding.** ~~Mag een offline afmelding ook de materialen van de facturatie-epic (US-05 AC-7,
  US-60) bevatten?~~ **Beslist door Jurgen in #266** (samen met O-9 van het facturatie-ontwerp, alle drie optie a; verwerkt in
  analyse offline 3.12 en in dit ontwerp, #348): (1) ja, materialen mogen offline ingegeven worden, in dezelfde afmelding als
  uren en notities (één handeling, één sleutel; 5.4, 6.2); (2) een offline afmelding met een intussen uitgeschakeld materiaal
  wordt als geheel geweigerd en bewaard als geweigerde afmelding, kantoor beslist (6.3, 5.11); (3) voor de prijs en de
  startdatum telt de dag op de gsm als de klokcontrole slaagt, anders de dag van ontvangst (7.2). Wat kantoor bij het overnemen
  met een uitgeschakeld materiaal doet, zei de beslissing niet: zie het voorstel K-O9.
- **K-O4 V52 "Aangemeld blijven".** Bevestig je dat "Aangemeld blijven" de standaardkeuze is bij uitloggen met een wachtrij en
  zonder verbinding (het wissen van V45 wordt dan uitgesteld)? _Advies:_ ja; meteen wissen verliest bij een misklik uren,
  uitloggen verbieden zet een gedeelde gsm vast. _Nodig vóór:_ BT-O14.
- **K-O5 Auditlogboek.** (a) Mag de online `pickUpTask` van de uitzonderingenlijst af en voortaan `task_picked_up` schrijven,
  zoals offline? (b) Mag de snapshot-route op de uitzonderingenlijst (lezen van eigen gegevens)? _Advies:_ ja op beide. _Nodig
  vóór:_ BT-O02 (b) en BT-O11 (a).
- **K-O6 Naam en icoon op het beginscherm.** Welk icoon en welke naam gebruiken we zolang de huisstijl (#227) niet goedgekeurd is?
  _Advies:_ tijdelijk "<bedrijfsnaam> Planning" en de beginletter op de primaire kleur van het huidige thema. _Nodig vóór:_ BT-O01.
- **K-O7 Bouwvolgorde offline (#250) en facturatie (#251).** Beide epics wijzigen T3 en de export, en hangen samen via K-O3.
  Welke bouwen we eerst? _Advies:_ eerst fase 1 van offline (raakt T3 en de export niet), dan facturatie, dan fase 2 van offline
  met de materialen in de wachtrij; zo wordt T3 maar één keer offline gemaakt. _Nodig vóór:_ BT-O09 en de bouw van #251.
  _Offline 3.12:_ nu K-O3 beslist is, hangt fase 2 echt af van de facturatie (BT-F05 voor `price_items` en `task_materials`,
  BT-F07 voor de prijsopzoeking in de tests van US-47 AC-5 en AC-6); het advies blijft hetzelfde.
- **K-O8 Typecheck van de service worker in CI.** Mag `pnpm typecheck` voortaan twee configuraties controleren
  (`tsc -p tsconfig.json && tsc -p tsconfig.sw.json`), zodat ook `public/sw.js` getypeerd gecontroleerd wordt (8.3)? Er wijzigt
  geen workflowbestand, maar wat de verplichte controle "Lint, typecheck, unit tests, audit" controleert, wordt ruimer; dat is een
  CI-wijziging (CLAUDE.md). _Advies:_ ja. De controle wordt enkel strenger; zonder deze stap zou een typfout in de service worker
  pas op een gsm opvallen, en een kapotte service worker is het moeilijkst te herstellen (ADR-0013). Alternatieven: een apart
  script `typecheck:sw` dat CI niet draait (dan geen controle in CI), of `sw.ts` met een eigen bouwstap (vraagt een bundelstap en
  mogelijk `esbuild` als dependency). _Nodig vóór:_ BT-O01.
- **K-O9 Overnemen van een geweigerde afmelding met een uitgeschakeld materiaal** (_voorstel_, nieuw in offline 3.12, #348;
  analyse hoofdstuk 14 punt 5). Wat gebeurt er met een uitgeschakeld materiaal als kantoor de uren en materialen overneemt?
  _Voorstel:_ in de dialoog kiest kantoor per uitgeschakeld materiaal **Overnemen als ander materiaal** (standaard: zelfde
  omschrijving, eenheid en aantal, zonder prijs; kantoor vult de prijs in het factuurvoorstel in, US-61 AC-3) of **Niet
  overnemen** (een vervanging voegt kantoor daarna toe met Materialen corrigeren, US-61). De server controleert bij het
  overnemen opnieuw welke materialen uitgeschakeld zijn (ook bij andere redenen). Mockup `b3-taak-materiaal.html`. Waarom: geen
  uitgeschakeld materiaal op een factuur, niets gaat stil verloren (KO-7), geen nieuw scherm. _Alternatief:_ het uitgeschakelde
  materiaal toch overnemen met zijn prijs van de dag van het werk (minder werk voor kantoor, maar een uitgeschakeld materiaal
  komt dan nog op een factuur). _Nodig vóór:_ BT-O15.
- **K-O10 Overnemen vanuit Opgepikt en geen tweede afmelding zolang er een wacht** (_voorstel_, nieuw in offline 3.12, #348).
  Bij een uitgeschakeld materiaal (US-46 AC-12), en ook bij de reden `clock` (US-46 AC-10, mockup `b3-taak.html?state=klok`),
  staat de taak nog op Opgepikt bij dezelfde technieker. Vandaag laat 5.11
  overnemen niet toe vanuit Opgepikt. _Voorstel:_ (a) **Uren en materialen overnemen** mag vanuit Opgepikt als de taak opgepikt is
  door de technieker van de geweigerde afmelding (Opgepikt → Afgewerkt, het oppiktijdstip blijft); (b) zolang er van die
  technieker een geweigerde afmelding van die taak wacht, kan hij ze niet opnieuw afmelden: T2 toont geen **Afmelden**,
  `completeTask` weigert, en een tweede afmelding via de wachtrij wordt een geweigerde afmelding (`pending_exists`); (c) na
  **Afwijzen** blijft de taak Opgepikt bij hem en kan hij opnieuw afmelden (kantoor belt hem). Waarom: zonder (a) moet kantoor eerst
  terugzetten en dan overnemen; zonder (b) kan een tweede afmelding de taak op Afgewerkt zetten terwijl kantoor nog over de
  eerste beslist (dubbele uren). _Alternatief voor (c):_ afwijzen zet de taak ook terug naar Toegewezen (een extra stap in één
  actie). _Nodig vóór:_ BT-O09 (overgang), BT-O10 (`pending_exists`) en BT-O15.
  **Let op:** punt (b) verandert ook het **online** afmelden (US-05): `completeTask` weigert dan een afmelding die vandaag
  slaagt, en T2 online verbergt **Afmelden**. Dat is een gedragswijziging buiten de offline-stories. Keurt Jurgen K-O10 goed,
  dan voegt de analist eerst een criterium toe in de analyse (bij US-05 in `taakplanning.md`, met `(Gepland #250)`), vóór
  BT-O10 en BT-O15 gebouwd worden. Tot dan is (b) geen vereiste.

**Vragen uit ADR-0013** (elk een eigen beslissing):

- **A-1 Service worker.** Schrijven we de service worker zelf (geen dependency) of gebruiken we Serwist (3 dependencies)?
  _Advies:_ zelf schrijven. _Nodig vóór:_ BT-O01.
- **A-2 Opslag.** IndexedDB rechtstreeks of met de bibliotheek `idb`; en `fake-indexeddb` voor de tests? _Advies:_ rechtstreeks,
  met een in-memory implementatie voor de tests; geen dependency. _Nodig vóór:_ BT-O03.
- **A-3 Versleuteling.** Versleutelen we de gegevens op de gsm met een lokale, niet-exporteerbare sleutel (E2), of niet (E1)?
  _Advies:_ E2, vooral om wissen zeker te maken. _Nodig vóór:_ BT-O03.
- **A-4 CSP.** Mogen `worker-src 'self'` en `manifest-src 'self'` expliciet in de CSP, plus een eigen CSP op `sw.js` (ADR-0009)?
  _Advies:_ ja (C2); functioneel verandert er niets. _Nodig vóór:_ BT-O01.
- **A-5 Uitzonderingen.** Aanvaard je de afgebakende uitzonderingen op ADR-0008 (de gsm wist zelf na `expiresAt`; de proxy weigert
  bij het markeercookie elk verzoek behalve `/auth/finish-sign-out`), ADR-0007 (`device_time` als niet-vertrouwde waarde) en "Server Components standaard" (de
  offline-schil)? _Advies:_ ja. _Nodig vóór:_ BT-O01.
- **A-6 Bewaartermijn `offline_actions`.** Is 30 dagen goed (_voorstel_; de replaybescherming heeft er 7 nodig)? _Advies:_ ja;
  de tabel bevat geen uren of tekst. _Nodig vóór:_ BT-O09.
- **A-7 Limiet per minuut.** Is een limiet van 30 offline handelingen per minuut per technieker goed (_voorstel_, begrenst ook het
  auditlogboek)? _Advies:_ ja; een technieker doet er normaal enkele per dag. _Nodig vóór:_ BT-O11.

### 12.2 Vragen aan de klant (niet blokkerend; uit de analyse, met de impact op dit ontwerp)

| #    | Vraag                                                                                                                                           | Aanname in dit ontwerp                                                                   | Impact als het antwoord anders is                                           |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| V40  | Hoe vaak zonder verbinding? Werkt kantoor ooit offline?                                                                                         | Af en toe; kantoor nooit (A44)                                                           | Kantoor offline zou een tweede, veel groter ontwerp zijn                    |
| V47  | Tonen wát kantoor veranderde?                                                                                                                   | Nee; enkel tijdstip en waarschuwing                                                      | Een label "startuur gewijzigd" vraagt de vorige versie in de snapshot       |
| V53  | Welke datum telt voor de facturatie? _Beantwoord in #266 (offline 3.12):_ dag op de gsm als de klokcontrole slaagt, anders de dag van ontvangst | Zo ontworpen (7.2); de export volgt dezelfde dag (A50, "onze lezing, nog te bevestigen") | Enkel `completion-period.ts` en de regel bij het overnemen (7.2) veranderen |
| V54  | Moet kantoor zien wanneer een gsm laatst bijgewerkt werd?                                                                                       | Nee                                                                                      | Een kolom "laatst gezien" in B7, en een rij per snapshot op de server       |
| V55  | Belt kantoor de technieker bij een herplanning terwijl hij offline is?                                                                          | Geen aanname; het scherm verandert er niet door                                          | Eventueel een tekst in B2 ("Kevin is misschien offline")                    |
| V56  | Opgepikte taak van gisteren offline? "Vandaag" = dag van de laatste bijwerking?                                                                 | Ja op beide (A40)                                                                        | Selectie in de snapshot                                                     |
| V58b | Welke Android-browser?                                                                                                                          | Chrome                                                                                   | Testtoestellen en de uitleg op T6                                           |

### 12.3 Nieuw uit het ontwerp (vragen voor Jurgen, niet blokkerend)

- **N-1 Beslissing van kantoor op de gsm.** Moet de technieker zien wat kantoor met zijn geweigerde afmelding deed? De analyse
  zegt enkel dat ze zichtbaar blijft tot kantoor beslist (US-49 AC-6). _Advies:_ nee, niets toevoegen; kantoor belt bij een
  afwijzing. _Nodig vóór:_ BT-O13.
- **N-2 Kolom "Ontvangen" in de export.** Waar komt de nieuwe kolom (US-47 AC-2) in het CSV-bestand? _Advies:_ als laatste
  kolom, zodat bestaande formules op kolomletters blijven werken; afstemmen met de facturatie-epic. _Nodig vóór:_ BT-O16.
- **N-3 Time-out voor de bewaarde kopie.** Na hoeveel seconden zonder antwoord toont de gsm de bewaarde kopie? _Advies:_ 5
  seconden; korter toont vaker "Offline" bij zwak bereik, langer laat de technieker wachten. _Nodig vóór:_ BT-O01.
- **N-4 Tweede toestel, andere uren (aanname AO-1).** Meldt dezelfde technieker een taak opnieuw af met andere uren (bv. op een
  tweede gsm), wordt dat dan een geweigerde afmelding die kantoor beoordeelt? A46 regelt dit geval niet. _Advies:_ ja, zodat er
  geen uren stil verloren gaan (KO-7). _Nodig vóór:_ BT-O10.
- **N-5 "Niet nu" bij de Android-tip.** Hoe lang blijft de tip verborgen na "Niet nu"? _Advies (voorstel):_ 30 dagen. _Nodig
  vóór:_ BT-O07.

---

## 13. Voorstellen buiten de analyse

Niet in de schermen, het datamodel of de bouwtaken; Jurgen beslist of ze er later bij komen.

| #    | Voorstel                                                                                                  | Waarom                                                                |
| ---- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| PO-1 | Op Android een knop **Installeren** (gebeurtenis `beforeinstallprompt`) in plaats van enkel uitleg op T6. | Eén tik in plaats van het menu zoeken; werkt enkel in Chrome en Edge. |
| PO-2 | **Background Sync** op Android als extra, naast het doorsturen terwijl de app open is.                    | Doorsturen ook als de technieker de app sloot; niet op iPhone (A52).  |
| PO-3 | _Opgenomen in het ontwerp_ (review #258): limiet per minuut in de route, 6.2 regel 2b en A-7.             | Begrenst misbruik en het auditlogboek.                                |
