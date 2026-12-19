# ADR-0009: Strenge Content-Security-Policy (zonder `'unsafe-inline'` in `script-src`)

- **Status**: Verworpen (beslist door Jurgen 19/12/2026)
- **Datum**: 2026-12-19 (onderzoek en voorstel: 2026-12-18)
- **Beslist door**: Jurgen
- **Issues**: #127 (strengere CSP), #114 (404-status; nog open, wordt apart beslist in het voorstel ADR-0010 / #199); spike-PR #190 (gesloten, niet gemerged)

## Beslissing

Jurgen heeft op 19/12/2026 (commentaar op #190 en #127) beslist: **geen strikte CSP**. De snelheid en de statische schil gaan
voor. Dat is **optie D**: `cacheComponents` blijft aan en `script-src` houdt `'unsafe-inline'`. De spike (#190) wordt niet
gemerged; dit ADR bewaart de opties en de metingen, zodat de vraag niet opnieuw moet worden uitgezocht. De 404-status van
onbestaande detailpagina's (#114) is nog open en wordt apart beslist (voorstel ADR-0010, PR #199).

## Samenvatting

- Een strenge CSP zonder `'unsafe-inline'` voor scripts **kan** in deze app, maar enkel door `cacheComponents` los te laten
  (optie A). Dat is gebouwd en in Chromium uitgeprobeerd: geen enkele CSP-schending, alle pagina's laden, het dialoogvenster
  werkt.
- Het alternatief met `cacheComponents` aan en een dynamische root layout (optie B) werkt **niet** voor de 404-status, en de
  detailpagina's blijven deels statisch gerenderd. Hash-gebaseerde SRI (optie C) werkt ook niet: de inline scripts van
  Next.js worden geblokkeerd en geen enkele pagina wordt interactief.
- De prijs van A: elke pagina wordt per verzoek gerenderd. Lokaal (met een snelle nep-Auth) steeg de tijd tot eerste byte van
  `/tasks` van ongeveer 17 ms naar ongeveer 150 ms. Op Vercel komt daar de echte rondreis naar Supabase bovenop en geen
  statische schil meer.

## Reden van verwerping

De winst van A is een tweede verdedigingslinie tegen een ingespoten inline script. De kost is de statische schil en dus
snelheid voor elke gebruiker, bij elke pagina, terwijl de eerste verdediging (React escapet alle uitvoer, geen
`dangerouslySetInnerHTML`) al aanwezig is. Voor een kleine app achter een login met enkele gebruikers per klant weegt Jurgen
de snelheid zwaarder. Er is geen meting op de Vercel-preview gedaan; de beslissing steunt op de lokale cijfers en de
verwachte extra rondreis.

## Aanvaard restrisico

- `script-src` houdt `'unsafe-inline'`. Dat laat niet enkel `<script>`-blokken toe, maar ook inline event-handlers (`onerror=`,
  `onclick=`) en `javascript:`-URL's: een HTML-injectie zonder `<script>`-tag is dus ook uitvoerbaar. Een ingespoten script wordt
  door de CSP **niet** geblokkeerd: het kan de pagina laten navigeren (en zo gegevens in een adres naar een andere site sturen)
  of, als de ingelogde gebruiker, Server Actions aanroepen. De CSP is dus **geen tweede verdedigingslinie tegen XSS**.
- Mitigatie: het sessiekoekje is `HttpOnly` (M1, #107). Een ingespoten script kan het token dus niet lezen of wegsturen; het
  kan enkel handelen als de aangemelde gebruiker en gegevens via navigatie wegsturen.
- Wat de CSP wel blijft beschermen: inbedden in een andere site (`frame-ancestors 'none'`), scripts, stijlen en plugins van
  andere sites (`script-src 'self'`, `object-src 'none'`), `fetch`/XHR naar andere sites (`connect-src 'self'`), misbruik van
  `<base>` en formulieren naar andere sites.
- Mitigaties die blijven: React escapet alle uitvoer; de app gebruikt geen `dangerouslySetInnerHTML`; invoer wordt aan de
  serverkant met Zod gevalideerd; autorisatie zit in elke Server Action en RLS is een tweede vangnet.
- `style-src 'unsafe-inline'` blijft sowieso nodig voor de `<style>` van `react-remove-scroll` (dialogen), ook in optie A.
- ZAP meldt dit als "CSP: script-src unsafe-inline" en "CSP: style-src unsafe-inline" (regel 10055); beide staan gemotiveerd in
  `.zap/rules.tsv`.
- **Herzien wanneer**: Next.js nonces of hashes ondersteunt samen met `cacheComponents`/Partial Prerendering, of bij een
  grote verandering in het soort gegevens of het aantal gebruikers per klant.

## Context

PR #125 zette een CSP met `script-src 'self' 'unsafe-inline'` en `style-src 'self' 'unsafe-inline'`. Redenen: Next.js 16 met
`cacheComponents` (ADR-0004) prerendert de pagina-schil zonder verzoek, dus zonder nonce, en de Next.js-documentatie zegt dat
Partial Prerendering (PPR) niet samengaat met een CSP op basis van nonces. Gevolg: de CSP stopt geen ingespoten inline script
(React escapet wel alle output). Issue #127 vraagt om dit uit te zoeken; issue #114 (HTTP 200 bij een onbestaande
taakdetailpagina) werd bij de start van de spike aan dezelfde oorzaak toegeschreven: `RoleGate` staat in `<Suspense>` in de layouts van
`(backoffice)` en `(technician)`, waardoor de status 200 al verstuurd is voor `notFound()` draait. Dat was de hypothese van
vóór de spike. Later onderzoek (ADR-0010) toont dat met `cacheComponents` aan de status ook zonder die `<Suspense>` 200 blijft:
de oorzaak is de geprerenderde schil zelf.

Alle metingen zijn gedaan op de spike-branch `claude/csp-strict-spike` (PR #190, gesloten), met `pnpm build` en `pnpm start` (Node 22 lokaal, de
repo vraagt 26), een lokale PostgreSQL 16 met de echte Drizzle-migraties en een nep-Auth-server (alleen in `/tmp`, geen
productiecode). Supabase en Docker waren niet beschikbaar.

## Overwogen opties en resultaten

### A. `cacheComponents` uit, nonce met `'strict-dynamic'` via `src/proxy.ts`

Wijziging: `cacheComponents` en `partialPrefetching` weg uit `next.config.ts`; `proxy.ts` maakt per verzoek een nonce en zet de
CSP ook op de request-headers; `script-src 'self' 'nonce-...' 'strict-dynamic'`. Voor #114: de `<Suspense>` rond `RoleGate`
weg (zonder `cacheComponents` is die niet meer verplicht).

- Resultaat: **werkt**. Alle 13 scripts op `/login` dragen de nonce, nul CSP-schendingen op `/login`, `/forgot-password`,
  `/tasks`, `/tasks/1001`, `/customers`, `/technicians` (dialoog opent, `body[data-scroll-locked]`, geen schending) en
  `/my-tasks`. Formulieren hydrateren.
- #114: `/tasks/999999999`, `/customers/<onbestaand>` en `/my-tasks/999999999` geven **404**. Met alleen de CSP-wijziging
  en de `<Suspense>` nog aanwezig bleef het 200 (de status hangt dus aan de `<Suspense>`, niet aan de nonce).
- Eerste CI-run: de ingebouwde 404-pagina (`/_not-found`) wordt statisch geprerenderd en krijgt dus geen nonce; de e2e-suite
  meldde 7 mislukte tests met CSP-schendingen op onbekende adressen. Opgelost met `await connection()` in de root layout (elke
  pagina per verzoek; lokaal gecontroleerd: 404 zonder schendingen).
- CI van de spike (laatste run): lint, typecheck, unit-, database-, e2e-tests (394 tests, desktop en mobile) en Semgrep slagen.
  ZAP faalt nog op twee nieuwe meldingen die in `.zap/rules.tsv` getrieleerd moeten worden: 10055-4 "CSP: Wildcard Directive" (14
  adressen, nieuw door de nonce-CSP, oorzaak nog niet uitgezocht) en 10109 "Modern Web Application" op de 404-pagina van
  `/tasks/999999999` (nu een echte 404-pagina). De meldingen voor `script-src unsafe-inline` zijn verdwenen.
- Build: alle 22 routes dynamisch (`ƒ`), enkel `/_not-found` statisch. Voor: bijna alle pagina-routes gedeeltelijk geprerenderd (`◐`), buiten enkele route handlers.
- Voordelen: echte bescherming tegen ingespoten inline scripts; `'strict-dynamic'`; #114 opgelost; eenvoudiger denkmodel
  (geen `connection()`-omwegen).
- Nadelen: geen statische schil meer; elke pagina per verzoek gerenderd; `'use cache'` en `<Suspense>`-streaming voor
  prefetching vervallen (er is geen `'use cache'` in de code, dus geen codeschade); ADR-0004 vermeldt `cacheComponents`
  als voordeel, dus dit is een aanvulling op die ADR.

### B. `cacheComponents` aan, root layout dynamisch (`await connection()`)

- `await connection()` alleen is niet genoeg: de build faalt op `/_not-found` ("uncached or runtime data during
  prerendering"). Met `export const instant = false` in de root layout bouwt het wel, en de CSP is dan zonder schendingen.
- Maar de detailroutes (`/tasks/[number]`, `/customers/[id]`, `/my-tasks/[number]`, ...) blijven `◐` en geven **nog altijd
  200** op onbestaande nummers, ook zonder `<Suspense>` rond de rolcontrole. #114 blijft dus open.
- Het blijft een tussenvorm: de voordelen van `cacheComponents` gaan grotendeels verloren, terwijl de nadelen blijven en
  er een extra `instant = false` bij komt. Niet aanbevolen.

### C. `experimental.sri` (hash-gebaseerd)

- Gebouwd met `sha256` en `script-src 'self'`. Resultaat: **werkt niet**. De 7 inline flight-scripts van Next.js krijgen
  geen hash in de CSP en worden geblokkeerd (7 schendingen op `/login`), geen enkel formulier hydrateert. SRI zet alleen
  `integrity` op bestandsscripts; de inline scripts met per-verzoek-data vallen er niet onder. Experimenteel en onbruikbaar hier.

### D. Zo laten (`'unsafe-inline'` aanvaarden) — gekozen door Jurgen

- Geen werk, geen snelheidsverlies, `cacheComponents` blijft. CSP beschermt dan nog tegen clickjacking, scripts/plugins van
  andere sites, fetch/XHR naar andere sites, `<base>`-misbruik en formulieren naar andere sites, niet tegen een ingespoten inline
  script. #114 moet dan apart beslist worden (ADR-0010): met `cacheComponents` aan kan een echte 404 enkel vóór het renderen
  (bestaanscheck in `src/proxy.ts`); een `<Suspense>` herstructureren volstaat niet.

## Meetresultaten (lokaal, productiebuild)

Mediaan van 15 navigaties per reeks, 3 reeksen, Chromium, aangemeld met een nep-sessie. TTFB = `responseStart - requestStart`;
laadtijd = `loadEventEnd`. De nep-Auth antwoordt in enkele ms; echte Supabase voegt per verzoek een netwerkrondreis toe (in de
Frankfurt-regio naar schatting tientallen ms, niet gemeten).

| Pagina      | Voor (main): TTFB / laad      | Na (A): TTFB / laad             |
| ----------- | ----------------------------- | ------------------------------- |
| `/login`    | 8 tot 13 ms / 137 tot 173 ms  | 33 tot 41 ms / 193 tot 426 ms   |
| `/tasks`    | 13 tot 17 ms / 223 tot 353 ms | 143 tot 162 ms / 542 tot 650 ms |
| `/my-tasks` | 17 tot 22 ms / 184 tot 267 ms | 64 tot 94 ms / 293 tot 448 ms   |

Voorbehoud: lokaal heeft de basislijn de schil klaar en streamt ze direct, terwijl de gegevens later volgen; de laadtijd-
cijfers zijn dus grotendeels vergelijkbaar, de TTFB niet. In A wacht de browser tot sessiecontrole en database klaar zijn,
voor de eerste byte. Voor een kleine app met een paar gebruikers is dit zichtbaar maar geen blokkade. De meting is een
indicatie: een meting op de Vercel-preview is nodig voor een echt cijfer.

## Gevolgen op Vercel

- Geen statische schil meer: elke weergave is een functie-aanroep in `fra1`. Een koude start (eerste verzoek na stilte)
  komt erbovenop en is de grootste onzekerheid; bij weinig verkeer (KMO met enkele gebruikers) komt dat relatief vaak voor.
- Meer functie-aanroepen: bij kleine klanten verwaarloosbaar voor de kosten, maar controleer het Pro-plan (zie ADR-0004).
- Pagina's zijn niet meer via het CDN te cachen (ze waren dat ook niet voor aangemelde gebruikers).

## Gevolgen

- Niets verandert aan de code, de CSP of `cacheComponents` (ADR-0004 blijft zoals het is).
- #114 (HTTP 200 bij een onbestaande detailpagina) staat los van deze beslissing en is nog open. Met `cacheComponents` aan blijft de
  status 200, ook zonder `<Suspense>` rond `RoleGate`; een echte 404 kan dan enkel vóór het renderen (proxy). Zie het voorstel
  ADR-0010 (PR #199); daar beslist Jurgen.
- Agents mogen de CSP niet versoepelen of verstrengen en geen nonce-aanpak invoeren zonder nieuwe goedkeuring van Jurgen.
- De spike-branch `claude/csp-strict-spike` blijft enkel als naslag staan; er wordt niet op voortgebouwd.

## Beveiliging en kwaliteit

- **Wat wordt beschermd, en tegen wie?** De sessies en klantgegevens van aangemelde gebruikers tegen een aanvaller die
  script kan inspuiten.
- **Wat beschermt de beslissing niet?** Een ingespoten inline script (zie "Aanvaard restrisico").
- **Autorisatie en gegevens**: ongewijzigd.
- **Instellingen buiten de repository**: geen.
- **Bewijs**: de metingen hierboven en de spike-PR #190; de bestaande test op de headers (`src/lib/security-headers.test.ts`) en
  de ZAP-regels in `.zap/rules.tsv` blijven gelden.
- **Restrisico en opvolging**: aanvaard door Jurgen op 19/12/2026 (#127).
