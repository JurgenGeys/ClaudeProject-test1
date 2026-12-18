# ADR-0008: Strenge Content-Security-Policy (zonder `'unsafe-inline'` in `script-src`) en echte 404-statussen

- **Status**: Voorgesteld
- **Datum**: 2026-12-18
- **Beslist door**: Jurgen (beslissing: open)

## Samenvatting voor Jurgen

- Een strenge CSP zonder `'unsafe-inline'` voor scripts **kan** in deze app, maar enkel door `cacheComponents` los te laten
  (optie A). Ik heb dat gebouwd en uitgeprobeerd in Chromium: geen enkele CSP-schending, alle pagina's laden, het
  dialoogvenster werkt, en een onbestaande taak/klant geeft nu **echt 404** (issue #114).
- Het alternatief met `cacheComponents` aan en een dynamische root layout (optie B) werkt **niet**: de status blijft 200 voor
  onbestaande pagina's, en de detailpagina's blijven deels statisch gerenderd. Hash-gebaseerde SRI (optie C) werkt ook niet:
  de inline scripts van Next.js worden geblokkeerd en geen enkele pagina wordt interactief.
- De prijs van A: elke pagina wordt per verzoek gerenderd. Lokaal (met een snelle nep-Auth) zakt de snelheid merkbaar:
  tijd tot eerste byte van `/tasks` van ongeveer 17 ms naar ongeveer 150 ms. Op Vercel komt daar de echte rondreis naar
  Supabase bovenop en geen statische schil meer.
- Aanbeveling: **optie A aanvaarden**, mits een korte meting op de Vercel-preview bevestigt dat de vertraging aanvaardbaar is
  voor deze kleine, volledig aangemelde app. Anders **D** (laten zoals het is) en #114 los oplossen.

## Context

PR #125 zette een CSP met `script-src 'self' 'unsafe-inline'` en `style-src 'self' 'unsafe-inline'`. Redenen: Next.js 16 met
`cacheComponents` (ADR-0004) prerendert de pagina-schil zonder verzoek, dus zonder nonce, en de Next.js-documentatie zegt dat
Partial Prerendering (PPR) niet samengaat met een CSP op basis van nonces. Gevolg: de CSP stopt geen ingespoten inline script
(React escapet wel alle output). Issue #127 vraagt om dit uit te zoeken; issue #114 (HTTP 200 bij een onbestaande
taakdetailpagina) heeft dezelfde oorzaak: `RoleGate` staat in `<Suspense>` in de layouts van `(backoffice)` en `(technician)`,
waardoor de status 200 al verstuurd is voor `notFound()` draait.

Alle metingen zijn gedaan op de spike-branch `claude/csp-strict-spike`, met `pnpm build` en `pnpm start` (Node 22 lokaal, de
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

### D. Zo laten (`'unsafe-inline'` aanvaarden)

- Geen werk, geen snelheidsverlies, `cacheComponents` blijft. CSP beschermt dan nog tegen clickjacking, scripts/plugins van
  andere sites, fetch/XHR naar andere sites, `<base>`-misbruik en formulieren naar andere sites, niet tegen een ingespoten inline
  script. #114 moet dan apart (bv. bestaanscheck in `src/proxy.ts`, of `<Suspense>` herstructureren) opgelost worden.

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

## Aanbeveling

Optie **A**, na een korte meting op de Vercel-preview van deze PR (TTFB van `/login` en `/tasks`, ook na een koude start).
Redenen: de app zit bijna volledig achter een login en kent weinig verkeer, dus de statische schil levert weinig op; A geeft de
enige werkende strenge CSP en lost #114 op. Valt de meting tegen, kies D en los #114 apart op. B en C zijn uitgesloten.

Als A wordt gekozen: aparte PR die de spike opschoont (unit tests voor de nonce, e2e-asserties voor `script-src` zonder
`'unsafe-inline'`, README en `docs/quality/security-assessment-2026-12.md` bijwerken, ADR-0004 aanvullen). `style-src
'unsafe-inline'` blijft nodig voor de `<style>` van `react-remove-scroll` (dialogen); de ZAP-uitzondering voor 10055 `style-src`
blijft dus staan.

## Beslissing

Beslissing: open.
