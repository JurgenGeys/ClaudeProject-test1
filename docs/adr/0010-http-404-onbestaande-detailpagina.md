# ADR-0010: Echte HTTP 404 voor onbestaande detailpagina's

- **Status**: Aanvaard (optie 3)
- **Datum**: 2026-12-19
- **Beslist door**: Jurgen, 21/12/2026 (optie 3: zo laten)
- **Issue**: #114 (taakdetail met onbestaand nummer geeft HTTP 200). Vervolg op ADR-0009 (strenge CSP verworpen, `cacheComponents` blijft aan).

## Samenvatting voor Jurgen

- Een echte 404 voor een onbestaande taak, klant of `my-tasks`-pagina is **niet mogelijk met enkel een aanpassing van de pagina's of
  layouts**, zolang `cacheComponents` aan staat. Dat is uitgeprobeerd (zie "Metingen") en staat zo in de Next.js-documentatie.
- De enige weg die `cacheComponents` en de statische schil behoudt, is een **bestaanscheck in `src/proxy.ts`**, vóór het renderen.
  Die vraagt databasetoegang in de proxy. ADR-0008 beschrijft de proxy als bewust zonder databasetoegang (r. 34) en laat de controle op
  de sessieduur niet ook in de proxy staan (r. 84). Een bestaanscheck in de proxy is daarom een nieuwe structurele keuze die ADR-0008
  raakt: daarom heb ik niets gebouwd en leg ik die voor. De Next.js-docs raden dit zelf aan voor een 404 (`loading.md` r. 115-117).
- Daarom is dit een **draft-PR met enkel dit voorstel**. Geen codewijziging, geen tests.
- Aanbeveling: **optie 3** (zo laten, status 200 met `noindex`, #114 sluiten als aanvaard risico), met het restrisico onder "Gevolgen".
  Dit voorstel verwijst naar ADR-0009 (PR #198); die moet eerst gemerged zijn.

## Context

De detailpagina's `/tasks/[number]`, `/tasks/[number]/edit`, `/customers/[id]`, `/my-tasks/[number]` en
`/my-tasks/[number]/complete` roepen `notFound()` aan als de taak of klant niet bestaat (of, voor een technieker, niet van hem is).
De pagina toont dan de juiste "bestaat niet"-tekst, maar de HTTP-status is **200**. Een scanner of monitor ziet een geldige pagina.
Het risico is laag (Next.js zet `<meta name="robots" content="noindex">`, en bestaande en onbestaande nummers zijn op status niet
te onderscheiden, wat voor autorisatie juist gewenst is), maar issue #114 vraagt een echte 404.

Oorzaak: met `cacheComponents` wordt eerst de geprerenderde schil verstuurd, met status 200, en draait `notFound()` daarna, omdat de
sessie en de gegevens pas bij het verzoek bekend zijn. De `<Suspense>` rond `RoleGate` in de layouts van `(backoffice)` en
`(technician)` is nodig voor de sessie, maar niet de oorzaak: ook zonder die `<Suspense>` blijft de status 200 (zie "Metingen").
Aan het begin van de spike (#190, ADR-0009) werd de `<Suspense>` als oorzaak aangenomen; dat bleek niet te volstaan.

## Wat er onderzocht is

Alle metingen zijn gedaan op `main` (a35c493), met `pnpm build` en `pnpm start` (Node 22 lokaal, de repo vraagt 26), een lokale
PostgreSQL 16 met de echte Drizzle-migraties en een nep-Auth-server (alleen in `/tmp`, geen productiecode). Supabase en Docker waren
niet beschikbaar. Statussen komen van gewone HTTP-verzoeken zonder redirects te volgen, met een nep-sessie voor een
backoffice-gebruiker en twee techniekers.

### Metingen

| Verzoek                                            | Nu (main)         | Layouts zonder `<Suspense>` + `instant = false` | Proxy-prototype |
| -------------------------------------------------- | ----------------- | ----------------------------------------------- | --------------- |
| backoffice `/tasks/1001` (bestaat)                 | 200               | 200                                             | niet gemeten    |
| backoffice `/tasks/999999999`                      | 200               | 200                                             | 404             |
| backoffice `/tasks/abc`                            | 200               | niet gemeten                                    | niet gemeten    |
| backoffice `/customers/<onbestaande uuid>`         | 200               | 200                                             | niet gemeten    |
| backoffice `/tasks/999999999/edit`                 | 200               | 200                                             | niet gemeten    |
| technieker `/my-tasks/1001` (eigen taak)           | 200               | 200                                             | niet gemeten    |
| technieker `/my-tasks/1002` (taak van een collega) | 200               | niet gemeten                                    | niet gemeten    |
| technieker `/my-tasks/999999999`                   | 200               | 200                                             | niet aangepast  |
| technieker `/tasks/999999999` (backoffice-adres)   | 200               | 200                                             | **404 (lek)**   |
| niet aangemeld `/tasks/999999999`                  | 307 naar `/login` | 307 naar `/login`                               | **404 (lek)**   |
| backoffice `/this-page-does-not-exist`             | 404               | niet gemeten                                    | niet gemeten    |

- **Nu**: "bestaat niet" en "niet van jou" geven dezelfde status (200) en dezelfde tekst. Dat moet zo blijven.
- **Suspense weg + `instant = false`** (root layout): de build slaagt, de routes worden dynamischer (`ƒ` voor de lijstpagina's), maar de
  detailroutes blijven `◐` en **de status blijft 200**. Dit bevestigt de Next.js-documentatie
  (`file-conventions/loading.md`, "Status codes"): met Cache Components wordt eerst de geprerenderde schil verstuurd, "a request-time
  check inside the page runs after the shell is sent, even when the shell is empty and the route sets `instant = false`, so the status
  remains `200`". Het opsplitsen van de layouts in routegroepen met en zonder `<Suspense>` helpt dus ook niet: het ligt aan
  `cacheComponents`, niet aan de plaats van de `<Suspense>`.
- **Proxy-prototype** (een vastgeprogrammeerde `NextResponse.rewrite` naar een niet bestaand adres, na afloop teruggedraaid): geeft een
  echte 404 met de gewone pagina "Deze pagina bestaat (nog) niet" (de algemene `not-found`), en de statische schil en `cacheComponents`
  blijven. Maar: (1) `NextResponse.rewrite(url, { status: 404 })` zet de status **niet** (blijft 200), enkel een rewrite naar een
  onbestaand adres werkt; (2) zonder rolcontrole in de proxy krijgen ook de technieker en de niet aangemelde bezoeker een 404 voor
  `/tasks/999999999`, terwijl ze nu een melding "niet voor jou" of een redirect krijgen. Dat **lekt** of een taak bestaat en moet dus
  nooit zo gebouwd worden; de rolcontrole hoort in de bestaanscheck.

## Overwogen opties

### 1. Bestaanscheck in `src/proxy.ts` (aanbevolen als een echte 404 gewenst is)

Voor de vijf detailroutes doet de proxy, vóór het renderen, één databasevraag die rol en bestaan samen beantwoordt, en antwoordt
met een rewrite naar een niet bestaand adres (echte 404) enkel als **alle** voorwaarden gelden: dezelfde toestand die de pagina zelf bepaalt
(`getAuthState`, zie voorwaarde hieronder: geldige sessie, **actief**, sessie jonger dan 7 dagen, geen uitnodigings- of herstelsessie),
een gebruiker met de **juiste rol voor dat adres**, en een nummer/id dat niet bestaat (voor `my-tasks`: niet bestaat of niet
toegewezen is aan `claims.sub`). In alle andere gevallen gaat het verzoek ongewijzigd door en beslist de pagina zoals nu (redirect,
"niet voor jou", "bestaat niet", of de pagina).

- **Voorwaarden**: (a) de proxy **hergebruikt `getAuthState`** (inclusief `session-expired`, `inactive`, `invite-expired`, `reset-pending`),
  geen eigen versie. Anders krijgt een sessie ouder dan 7 dagen of een uitgeschakelde gebruiker nog een 404 of 200 en dus een
  bestaansorakel, in plaats van te worden afgemeld; dat is precies de "tweede plaats" die ADR-0008 (r. 84) wil vermijden. Dat vraagt
  ook dat `getAuthState` in de proxy bruikbaar is (nu `cache()` en `server-only`, met `supabase.auth.getUser()`: een extra Auth-ronde).
  (b) Enkel `GET`/`HEAD`-documentverzoeken worden gecontroleerd. Server Action-POST's en RSC- of prefetchverzoeken op dezelfde route
  worden uitgesloten (de proxy ziet ze ook, `proxy.md` r. 251), of er komt een test die toont wat een client-navigatie (`<Link>`)
  naar een onbestaande taak dan doet.
- Voordelen: `cacheComponents`, de statische schil en de snelheid (ADR-0009) blijven; de pagina's blijven hun eigen controle doen
  (ADR-0002, regel 3); autorisatie verzwakt niet als de query rol en bestaan samen toetst.
- Nadelen / vragen voor Jurgen:
  - **Raakt ADR-0008**: de proxy heeft er bewust geen databasetoegang (r. 34, bron: de commentaar in `src/lib/supabase/proxy.ts`) en de
    sessieduur wordt niet ook in de proxy gecontroleerd (r. 84: "Geen tweede controle in de proxy ..."). Een bestaanscheck in de proxy
    is een nieuwe structurele keuze: ze vraagt een expliciete uitzondering of een nieuwe ADR die ADR-0008 aanvult.
  - Een extra databaseronde per detailverzoek (een verzoek, in dezelfde regio; te meten op de Vercel-preview), en een databaseverbinding in de proxy.
  - Een **tweede plaats die de regels kent** (wat "geldig nummer" en "van jou" betekent): risico op verschil met `getTaskDetail` en
    `getMyTaskDetail`. Te beperken met een gedeelde, geteste functie en een test die proxy en pagina vergelijkt.
  - De 404-pagina wordt de algemene "Deze pagina bestaat (nog) niet" in plaats van "Deze taak bestaat niet (meer)." met de knop naar het
    overzicht (design B3). Dat raakt de e2e-tests en de teksten uit het ontwerp; een eigen 404-antwoord met de gewenste tekst kan, maar is
    meer werk (een route handler die 404 geeft, of eigen HTML in de proxy).

### 2. `cacheComponents` loslaten

Dan werkt het weghalen van de `<Suspense>` en volstaat `notFound()` (spike #190, optie A). Maar dat is door Jurgen op 19/12/2026
verworpen (ADR-0009: snelheid behouden). Niet opnieuw voorgesteld.

### 3. Zo laten (status 200, `noindex`) en het issue sluiten als aanvaard risico

Geen werk en geen afwijking van ADR-0008. De pagina is bij een onbestaande taak al `noindex`, en niets lekt. Monitoring en scanners
zien nog altijd een "soft 404" (restrisico: zie "Gevolgen"). Dan: de ZAP-probe in `zap/browse.spec.ts` (nu `status: 200` met commentaar) blijft zoals ze is, en #114
wordt gesloten met verwijzing naar dit ADR.

### 4. Alleen syntactisch ongeldige adressen oplossen

Een proxy kan `/tasks/abc` en `/customers/not-a-uuid` zonder databasevraag laten antwoorden met 404, want de syntaxcontrole hangt niet
van gegevens af. Maar de rol staat enkel in `profiles` (`src/db/schema/profiles.ts`), niet in de claims, en de proxy leest enkel
`getClaims()` (`src/lib/supabase/proxy.ts`). Dus: **zonder rolvoorwaarde** (geen databasevraag) lekt niets, maar een anonieme bezoeker
krijgt dan een 404 in plaats van een redirect naar `/login`, en een technieker een 404 op een adres waar hij nu "niet voor jou" ziet;
**met rolvoorwaarde** vraagt het wel een databasevraag en dus dezelfde afwijking als optie 1. Onbestaande maar geldige nummers (het
eigenlijke geval van #114) blijven in beide gevallen 200. Lost het issue maar half op. Niet aanbevolen.

## Aanbeveling

Optie **3** (concreet: de status 200 met `noindex` laten, #114 sluiten als aanvaard risico met verwijzing naar dit ADR), tenzij de monitoring of een scanner een echte 404 echt vereist: het risico is laag, er lekt niets, en elke oplossing met een
echte 404 kost een afwijking van ADR-0008, een extra databaseronde en een tweede plaats met dezelfde regels. Wil Jurgen toch een echte
404, dan optie **1**, met de voorwaarden hierboven, en in een aparte pull request (met e2e-tests op de status, een test die aantoont dat ze
zonder de fix falen, en een autorisatietest dat "bestaat niet" en "niet van jou" dezelfde status en tekst geven).

## Beveiliging en kwaliteit

- **Wat wordt beschermd, en tegen wie?** Het bestaan van taken en klanten tegen wie geen recht heeft om ze te zien (techniekers, niet aangemelde bezoekers).
- **Wat beschermt de beslissing niet?** Bij optie 3 blijft de status 200. Gevolgen voor detectie (zie "Gevolgen"): een enumeratiepoging
  is niet als 404-piek zichtbaar, en een scanner ziet onbestaande adressen als echte pagina's. Bij optie 1 hangt de bescherming af van de
  rolvoorwaarde en van het hergebruik van `getAuthState` in de proxy.
- **Autorisatie**: de pagina's blijven de rol zelf controleren (ADR-0002, regel 3). Bij optie 1 geeft de proxy enkel 404 voor een actieve gebruiker met de juiste rol; daar is een test voor nodig per rol, per route en voor "bestaat niet" tegenover "niet van jou".
- **Gegevens**: geen nieuwe gegevens; bij optie 1 een lezing van `profiles` en `tasks` of `customers` in de proxy.
- **Lekken**: geen verschil in status of tekst tussen "bestaat niet" en "niet van jou" (vandaag beide 200 met dezelfde melding).
- **Instellingen buiten de repository**: geen.
- **Bewijs**: de metingen hierboven (lokaal). Voor optie 1: e2e-tests op de status 404 en 200, en de test die zonder de fix faalt.
- **Restrisico en opvolging**: bij optie 3 aanvaard door Jurgen; issue #114 sluiten met verwijzing naar dit ADR.
- **Herzien wanneer**: Next.js 404-statussen met `cacheComponents` buiten de proxy ondersteunt, of `cacheComponents` wordt losgelaten.

## Gevolgen

- **Optie 3 (aanbevolen)**: geen code, geen afwijking van ADR-0008. Restrisico, dat Jurgen dan aanvaardt:
  - **Autorisatie**: geen. OWASP A01 en ASVS vragen niet dat een onbestaande pagina een 404 geeft, maar dat "bestaat niet" en
    "niet van jou" niet te onderscheiden zijn; dat is vandaag zo.
  - **Monitoring en detectie (OWASP A09, ASVS V16)**: een poging om taaknummers af te lopen geeft in de Vercel-logs geen piek aan 404's,
    want alle antwoorden zijn 200. Het auditlogboek (ADR-0007) legt enkel de vaste lijst beveiligingsgebeurtenissen vast (aanmelden,
    beheeracties, exports), geen paginaverzoeken, en ziet zulke pogingen dus ook niet. Enumeratie is wel beperkt doordat enkel
    aangemelde gebruikers de pagina's bereiken, en een technieker enkel zijn eigen taken ziet.
  - **DAST (ZAP)**: onbestaande detailadressen gelden als echte pagina's, wat ruis of gemiste bevindingen kan geven; de probe in
    `zap/browse.spec.ts` blijft `status: 200` eisen.
- **Optie 1**: alles hierboven vervalt voor de detailroutes, maar met de voorwaarden en nadelen onder die optie, en een aparte pull request.
- **ADR-0009 (PR #198) moet eerst gemerged zijn**; anders verwijst dit voorstel naar een bestand dat op `main` niet bestaat.
- Agents mogen niets aan de proxy of de statussen wijzigen voor #114 zonder dat Jurgen een optie koos.

## Beslissing

Jurgen koos op 21/12/2026 **optie 3**: de status 200 met `noindex` blijft, en #114 wordt gesloten als aanvaard risico.
Het restrisico staat onder "Gevolgen". Herzien als monitoring of een scanner een echte 404 vereist, of als
`cacheComponents` ooit uitgezet wordt (dan volgt de 404 vanzelf uit `notFound()`).
