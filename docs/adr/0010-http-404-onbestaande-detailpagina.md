# ADR-0010: Echte HTTP 404 voor onbestaande detailpagina's (voorstel)

- **Status**: Voorgesteld
- **Datum**: 2026-12-19
- **Beslist door**: Jurgen (beslissing: open)
- **Issue**: #114 (taakdetail met onbestaand nummer geeft HTTP 200). Vervolg op ADR-0009 (strenge CSP verworpen, `cacheComponents` blijft aan).

## Samenvatting voor Jurgen

- Een echte 404 voor een onbestaande taak, klant of `my-tasks`-pagina is **niet mogelijk met enkel een aanpassing van de pagina's of
  layouts**, zolang `cacheComponents` aan staat. Dat is uitgeprobeerd (zie "Metingen") en staat zo in de Next.js-documentatie.
- De enige weg die `cacheComponents` en de statische schil behoudt, is een **bestaanscheck in `src/proxy.ts`**, vóór het renderen.
  Die vraagt databasetoegang in de proxy en wijkt daarmee af van ADR-0008 ("bewust geen databasetoegang in de proxy, geen tweede
  controle"). Dat is een structurele keuze en een afwijking van een ADR: daarom heb ik niets gebouwd en leg ik die voor.
- Daarom is dit een **draft-PR met enkel dit voorstel**. Geen codewijziging, geen tests.
- Aanbeveling: kies een van de opties onder "Overwogen opties" (zie "Aanbeveling").

## Context

De detailpagina's `/tasks/[number]`, `/tasks/[number]/edit`, `/customers/[id]`, `/my-tasks/[number]` en
`/my-tasks/[number]/complete` roepen `notFound()` aan als de taak of klant niet bestaat (of, voor een technieker, niet van hem is).
De pagina toont dan de juiste "bestaat niet"-tekst, maar de HTTP-status is **200**. Een scanner of monitor ziet een geldige pagina.
Het risico is laag (Next.js zet `<meta name="robots" content="noindex">`, en bestaande en onbestaande nummers zijn op status niet
te onderscheiden, wat voor autorisatie juist gewenst is), maar issue #114 vraagt een echte 404.

Oorzaak: de layouts van `(backoffice)` en `(technician)` zetten `RoleGate` in `<Suspense>`, want `RoleGate` leest de sessie en dat
mag met `cacheComponents` enkel binnen `<Suspense>`. De statische schil wordt dus eerst verstuurd, met status 200, en `notFound()`
draait daarna.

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
met een rewrite naar een niet bestaand adres (echte 404) enkel als **alle** voorwaarden gelden: een geldige sessie (`getClaims`, zoals nu),
een **actieve** gebruiker met de **juiste rol voor dat adres**, en een nummer/id dat niet bestaat (voor `my-tasks`: niet bestaat of niet
toegewezen is aan `claims.sub`). In alle andere gevallen gaat het verzoek ongewijzigd door en beslist de pagina zoals nu (redirect,
"niet voor jou", "bestaat niet", of de pagina).

- Voordelen: `cacheComponents`, de statische schil en de snelheid (ADR-0009) blijven; de pagina's blijven hun eigen controle doen
  (ADR-0002, regel 3); autorisatie verzwakt niet als de query rol en bestaan samen toetst.
- Nadelen / vragen voor Jurgen:
  - **Afwijking van ADR-0008**, dat de proxy bewust zonder databasetoegang hield en "geen tweede controle in de proxy" zegt. Dit vraagt een
    expliciete uitzondering, of een nieuwe ADR die ADR-0008 aanvult.
  - Een extra databaseronde per detailverzoek (een verzoek, in dezelfde regio; te meten op de Vercel-preview), en een databaseverbinding in de proxy.
  - Een **tweede plaats die de regels kent** (wat "geldig nummer" en "van jou" betekent): risico op verschil met `getTaskDetail` en
    `getMyTaskDetail`. Te beperken met een gedeelde, geteste functie en een test die proxy en pagina vergelijkt.
  - De 404-pagina wordt de algemene "Deze pagina bestaat (nog) niet" in plaats van "Deze taak bestaat niet (meer)." met de knop naar het
    overzicht (design B3). Dat raakt de e2e-tests en de teksten uit het ontwerp; een eigen 404-antwoord met de gewenste tekst kan, maar is
    meer werk (een route handler die 404 geeft, of eigen HTML in de proxy).
  - Ook ongeldige adressen (`/tasks/abc`) kunnen zonder databasevraag een 404 geven, met dezelfde rolvoorwaarde.

### 2. `cacheComponents` loslaten

Dan werkt het weghalen van de `<Suspense>` en volstaat `notFound()` (spike #190, optie A). Maar dat is door Jurgen op 19/12/2026
verworpen (ADR-0009: snelheid behouden). Niet opnieuw voorgesteld.

### 3. Zo laten (status 200, `noindex`) en het issue sluiten als aanvaard risico

Geen werk en geen afwijking van ADR-0008. De pagina is bij een onbestaande taak al `noindex`, en niets lekt. Monitoring en scanners
zien nog altijd een "soft 404". Dan: de ZAP-probe in `zap/browse.spec.ts` (nu `status: 200` met commentaar) blijft zoals ze is, en #114
wordt gesloten met verwijzing naar dit ADR.

### 4. Alleen ongeldige adressen oplossen

Een proxy zonder databasetoegang kan `/tasks/abc` en `/customers/not-a-uuid` (syntactisch ongeldig) laten antwoorden met 404, met
dezelfde rolvoorwaarde als optie 1 maar zonder databasevraag. Onbestaande maar geldige nummers (het eigenlijke geval van #114) blijven 200.
Vraagt geen afwijking van ADR-0008 voor de data, maar lost het issue maar half op. Niet aanbevolen.

## Aanbeveling

Optie **3**, tenzij de monitoring of een scanner een echte 404 echt vereist: het risico is laag, er lekt niets, en elke oplossing met een
echte 404 kost een afwijking van ADR-0008, een extra databaseronde en een tweede plaats met dezelfde regels. Wil Jurgen toch een echte
404, dan optie **1**, met de voorwaarden hierboven, en in een aparte pull request (met e2e-tests op de status, een test die aantoont dat ze
zonder de fix falen, en een autorisatietest dat "bestaat niet" en "niet van jou" dezelfde status en tekst geven).

## Beveiliging en kwaliteit

- **Wat wordt beschermd, en tegen wie?** Het bestaan van taken en klanten tegen wie geen recht heeft om ze te zien (techniekers, niet aangemelde bezoekers).
- **Wat beschermt de beslissing niet?** Bij optie 3 blijft de status 200; bij optie 1 hangt de bescherming af van de rolvoorwaarde in de proxy.
- **Autorisatie**: de pagina's blijven de rol zelf controleren (ADR-0002, regel 3). Bij optie 1 geeft de proxy enkel 404 voor een actieve gebruiker met de juiste rol; daar is een test voor nodig per rol, per route en voor "bestaat niet" tegenover "niet van jou".
- **Gegevens**: geen nieuwe gegevens; bij optie 1 een lezing van `profiles` en `tasks` of `customers` in de proxy.
- **Lekken**: geen verschil in status of tekst tussen "bestaat niet" en "niet van jou" (vandaag beide 200 met dezelfde melding).
- **Instellingen buiten de repository**: geen.
- **Bewijs**: de metingen hierboven (lokaal). Voor optie 1: e2e-tests op de status 404 en 200, en de test die zonder de fix faalt.
- **Restrisico en opvolging**: bij optie 3 aanvaard door Jurgen; issue #114 sluiten met verwijzing naar dit ADR.
- **Herzien wanneer**: Next.js 404-statussen met `cacheComponents` buiten de proxy ondersteunt, of `cacheComponents` wordt losgelaten.

## Beslissing

Beslissing: open.
