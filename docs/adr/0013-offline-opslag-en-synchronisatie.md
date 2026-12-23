# ADR-0013: Offline opslag en synchronisatie op de gsm van de technieker

- **Status**: Beslist
- **Datum**: 2026-12-22
- **Beslist door**: Jurgen (22/12/2026, issue #268)
- **Issues**: #250 (epic offline, bouwen), #238 (klantvragen offline); raakt ADR-0002, ADR-0007, ADR-0008, ADR-0009
- **Ontwerp**: [`docs/design/taakplanning-offline.md`](../design/taakplanning-offline.md), hoofdstuk 8
- **Vooronderzoek**: [`docs/research/2026-12-21-offline-onderzoek.md`](../research/2026-12-21-offline-onderzoek.md)
- **Nummer**: 0013. ADR-0012 is voorbehouden voor de kalender-epic (bevestigd door de coördinator in de review van PR #258);
  dit nummer blijft.

## Samenvatting voor Jurgen

De technieker moet zijn taken van vandaag kunnen bekijken, oppikken en afmelden zonder verbinding (analyse offline 3.6,
alle stories Must). Een webtoepassing kan dat enkel met drie dingen die er vandaag niet zijn: een **service worker** (een
klein script dat de browser los van de pagina draait en dat de app kan tonen als er geen netwerk is), **opslag in de browser**
(IndexedDB) en een **manier om offline handelingen later door te sturen**. Dat zijn structurele keuzes, en ze raken vier
eerdere beslissingen. Daarom dit voorstel. **Er is niets gebouwd.**

Vijf vragen, telkens met mijn advies:

| #   | Vraag                                                                 | Advies                                                                                          |
| --- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | Service worker: zelf schrijven of Serwist?                            | **Zelf schrijven** (optie A): klein, geen dependency, volledige controle over wat bewaard wordt |
| 2   | Opslag: IndexedDB rechtstreeks of met `idb`?                          | **Rechtstreeks**, achter een kleine interface; geen dependency, ook niet voor de tests          |
| 3   | Lokale gegevens versleutelen?                                         | **Ja, met een lokale niet-exporteerbare sleutel** (E2), vooral om wissen zeker te maken         |
| 4   | CSP: `worker-src` en `manifest-src` toevoegen?                        | **Ja, expliciet** (C2); functioneel verandert er niets, maar het is zichtbaar en getest         |
| 5   | Uitzonderingen op ADR-0007, ADR-0008 en "Server Components standaard" | **Aanvaarden** zoals hieronder beschreven; ze zijn klein en afgebakend                          |

**Geen nieuwe dependency** in het advies. Doorsturen gebeurt via een vaste route handler, niet via Server Actions en niet via
een sync-engine (PowerSync, ElectricSQL en dergelijke zijn te zwaar en breken `connect-src 'self'`; vooronderzoek C.3).

## Context

- **Wat er gevraagd is.** Offline raadplegen van de eigen taken van vandaag (US-40 tot US-43), offline oppikken en afmelden
  met later doorsturen (US-44 tot US-47, US-49), en op een iPhone verplicht vanuit de app op het beginscherm (US-48, V58a). Geen
  app in een store. Gegevens hoogstens 7 dagen op de gsm, per account gescheiden, gewist bij uitloggen; de server beslist altijd
  (KO-1 tot KO-13).
- **Wat er vandaag is.** Next.js 16 met `cacheComponents` (ADR-0004), Server Components en Server Actions, een CSP met
  `default-src 'self'`, `script-src 'self' 'unsafe-inline'` en `connect-src 'self'` (ADR-0009, `src/lib/security-headers.ts`),
  sessies van hoogstens 7 dagen afgedwongen in `getAuthState` (ADR-0008), een auditlogboek met de klok van de database (ADR-0007),
  data enkel via Drizzle vanuit server-code (ADR-0002). Geen manifest, geen service worker, geen opslag in de browser.
- **Beperkingen** (vooronderzoek): Safari kent geen Background Sync en kan gegevens van een website wissen na 7 dagen zonder
  gebruik; een app op het beginscherm telt apart en heeft een eigen opslag en eigen cookies (opnieuw aanmelden). De experimentele
  `useOffline` van Next.js is geen wachtrij (enkel geheugen) en "not recommended for production". Server Action-id's zijn aan een
  build gebonden, dus een handeling die na een nieuwe release doorgestuurd wordt, kan geen Server Action zijn. Playwright test
  service workers enkel in Chromium.
- **Schaal.** Per technieker enkele tientallen taken en twee soorten handelingen. Geen samenwerking op gedeelde gegevens.

## Beslissing

1. **Service worker zelf schrijven** (`public/sw.js`, JavaScript met `// @ts-check`), die enkel de statische offline-schil
   `/offline` en de vaste bestanden onder `/_next/static/` bewaart, nooit HTML, RSC of API-antwoorden van aangemelde pagina's.
   Een mislukte navigatie naar een scherm van de technieker (`/my-tasks` en alles daaronder), of een die langer dan 5 seconden
   duurt, gaat naar `/offline#<route>`. Elke andere navigatie gaat gewoon naar het netwerk: voor kantoor gaan we ervan uit
   dat er altijd verbinding is (beslist door Jurgen, 23/12/2026, #292).
2. **Offline-schil als Client Component** op `/offline`, buiten de route groups, die enkel uit IndexedDB leest. Online blijft
   alles Server Components en Server Actions.
3. **Gegevens via twee vaste, geversioneerde route handlers**: `GET /api/offline/v1/snapshot` (eigen taken van vandaag, `no-store`)
   en `POST /api/offline/v1/actions` (één offline handeling per verzoek, met idempotentiesleutel). Elke route controleert sessie,
   rol en invoer zoals een Server Action, plus `Origin` en `Content-Type` (een route handler heeft de ingebouwde CSRF-controle van
   Server Actions niet). Lezen en schrijven via Drizzle; RLS blijft het vangnet.
4. **IndexedDB rechtstreeks**, achter een interface `OfflineStore` met een in-memory implementatie voor unit tests. **Eén
   database** voor alle stores, ook de vlaggen (store `control`), zodat vlag en gegevens in één transactie passen. Wissen = de
   stores leegmaken in één transactie, nooit `deleteDatabase` (kan geblokkeerd worden door een open verbinding, en een `open()`
   die nog onderweg is, maakt de database opnieuw aan). Elke verbinding sluit bij `versionchange` en bij het bericht
   "signing-out" (ontwerp 7.3).
5. **Versleuteling E2**: AES-GCM (Web Crypto) met een niet-exporteerbare sleutel in IndexedDB; wissen begint bij de sleutel.
6. **CSP C2**: `worker-src 'self'` en `manifest-src 'self'` expliciet in de pagina-CSP; `sw.js` krijgt een eigen CSP
   `default-src 'self'; script-src 'self'; connect-src 'self'` en `Cache-Control: no-cache`.
7. **Uitzonderingen**, telkens afgebakend (zie "Uitzonderingen op eerdere beslissingen").
8. **Typecheck van `sw.js`** met een aparte `tsconfig.sw.json` (`checkJs`, `lib: webworker`); `pnpm typecheck` draait beide
   configuraties. Geen `sw.ts` met een eigen buildstap. Dat script draait in CI, dus het is een CI-wijziging die de
   goedkeuring van Jurgen vraagt (eigen keuze K-O8 in het ontwerp, 12.1).
9. **Uitloggen** met een markeercookie dat de proxy controleert, zodat het uitloggen ook zonder service worker en zonder verbinding
   op het moment zelf afgerond wordt (zie de uitzondering op ADR-0008).

## Opties

### Vraag 1: hoe komt er een service worker?

| Optie                                               | Wat                                                                                            | Voordelen                                                                                                            | Nadelen                                                                                                                                                                                                                 | Dependencies |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| **A. Zelf schrijven (advies)**                      | Enkele tientallen tot honderd regels: schil en vaste bestanden bewaren, navigatie met terugval | Geen dependency; we bepalen precies wat bewaard wordt (nooit persoonsgegevens); eenvoudig te reviewen; geen bouwstap | Zelf instaan voor updates en opruimen; een kapotte service worker kan gebruikers vastzetten (beperkt door `no-cache` op `sw.js`, kleine scope, een klaarliggende "kill switch")                                         | 0            |
| B. Serwist                                          | Door Next.js genoemde bibliotheek; service worker gebouwd via een route handler                | Beter onderhouden updatelogica; precache-manifest uit de build                                                       | 3 dependencies (`@serwist/turbopack`, `serwist`, `esbuild`); zegt niets over `cacheComponents`; bereik via route handler te verifiëren; de standaardinstellingen cachen meer dan wij willen en moeten dichtgezet worden | 3            |
| C. `experimental.useOffline` van Next.js            | Navigaties en Server Actions wachten tot de verbinding terug is                                | Geen eigen code                                                                                                      | Experimenteel; enkel in het geheugen (weg als iOS de app sluit); een herladen pagina werkt offline niet; Server Actions na een release mislukken                                                                        | 0            |
| D. Sync-engine (PowerSync, ElectricSQL, Zero, RxDB) | Lokale database met synchronisatie                                                             | Krachtig bij veel gedeelde gegevens                                                                                  | Extra dienst en kosten, tweede plaats voor leesrechten naast Drizzle en RLS, breekt `connect-src 'self'`, RxDB praat vanuit de browser met de database (ADR-0002)                                                       | veel         |

**Advies: A.** De scope is klein en de belangrijkste eis (nooit persoonsgegevens in Cache Storage) is met eigen code het
makkelijkst te bewijzen. Twijfelt Jurgen over het onderhoud, dan is B de veilige terugvaloptie; het ontwerp van de schermen,
de routes en het datamodel verandert er niet door.

### Vraag 2: welke opslag op de gsm?

| Optie                               | Voordelen                                   | Nadelen                                                        |
| ----------------------------------- | ------------------------------------------- | -------------------------------------------------------------- |
| **IndexedDB rechtstreeks (advies)** | Geen dependency; ingebouwd in alle browsers | Omslachtige API; een eigen dunne laag nodig (~100 regels)      |
| IndexedDB met `idb` (~1 kB)         | Prettiger API                               | Eén dependency, ter goedkeuring                                |
| Cache Storage voor gegevens         | Al nodig voor de schil                      | Moeilijk te doorzoeken, te versleutelen en selectief te wissen |
| OPFS / SQLite in de browser         | Volwaardige database                        | Overkill; extra CSP (`wasm-unsafe-eval`, workers)              |

Voor de **unit tests** kiest het advies een interface met een in-memory implementatie, en test het IndexedDB zelf enkel in
Playwright. Alternatief: de dev-dependency `fake-indexeddb` (ter goedkeuring); niet nodig met de interface.

### Vraag 3: lokale gegevens versleutelen? (KO-2)

| Optie                                              | Wat het beschermt                                                                                                                                                                        | Wat het niet beschermt                                                                                                       | Kost                                                                                                                                  |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| E1. Niet versleutelen                              | Niets extra; enkel de versleuteling en vergrendeling van de gsm zelf                                                                                                                     | Restanten na een mislukt wissen, kopieën in back-ups, uitlezen van een gekraakt toestel                                      | Geen                                                                                                                                  |
| **E2. Lokale niet-exporteerbare sleutel (advies)** | **Zeker wissen**: de sleutel weg = alle gegevens onleesbaar, ook als het wissen van de records faalt of er restanten op schijf staan; een drempel tegen uitlezen van de browserbestanden | Een dief met een **ontgrendelde** gsm (die opent gewoon de app); ingespoten script (dat kan de sleutel gebruiken, ADR-0009)  | ~50 regels, Web Crypto, geen dependency; elke lees- en schrijfactie ontsleutelt of versleutelt (verwaarloosbaar bij tientallen taken) |
| E3. Sleutel per sessie van de server               | Als E2, en de server kan weigeren een nieuwe sleutel te geven aan een uitgeschakeld account                                                                                              | Offline na een herstart moet de gsm toch een lokaal bewaarde sleutel gebruiken; dus in de praktijk E2 met extra complexiteit | Meer code, een extra route, sleutelbeheer                                                                                             |

**Advies: E2.** Eerlijk: de hoofdbescherming blijft weinig bewaren, kort bewaren en wissen (KO-1, KO-3), en de vergrendeling van
de gsm. Maar US-43 vraagt dat wissen **zeker** gebeurt, en "eerst de sleutel" is een goedkope tweede garantie. Wil Jurgen de
complexiteit niet, dan is E1 aanvaardbaar met dit restrisico in de privacydocumentatie (#88).

### Vraag 4: Content-Security-Policy (ADR-0009)

Vastgesteld in `src/lib/security-headers.ts`: de pagina-CSP heeft `default-src 'self'` en `script-src 'self' 'unsafe-inline'`.
Zonder `worker-src` valt de browser terug op `script-src` (en dan `default-src`), zonder `manifest-src` op `default-src`
(MDN, vooronderzoek D.4). Een service worker en een manifest van de eigen site zijn dus **nu al toegelaten**.

| Optie                                                                   | Wat verandert                                                              | Voordelen                                                                                                                                               | Nadelen                                                                                                          |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| C1. Pagina-CSP niet wijzigen                                            | Niets aan de pagina-CSP; enkel een eigen CSP op het nieuwe bestand `sw.js` | Geen wijziging aan een beslissing van Jurgen                                                                                                            | Wat toegelaten is, hangt stil af van `script-src`; wordt die ooit gewijzigd, dan verandert de service worker mee |
| **C2. Expliciet `worker-src 'self'` en `manifest-src 'self'` (advies)** | Twee regels erbij in `contentSecurityPolicy()`; eigen CSP op `sw.js`       | Zichtbaar en testbaar (`security-headers.test.ts`); `worker-src 'self'` sluit ook `blob:`-workers uit die via `script-src` niet expliciet geregeld zijn | Een wijziging aan de CSP: vraagt de goedkeuring van Jurgen (ADR-0009, CLAUDE.md)                                 |

`connect-src 'self'` blijft in beide opties ongewijzigd: de gsm praat enkel met de eigen toepassing. `'unsafe-inline'` blijft
zoals beslist in ADR-0009; deze ADR verstrengt of versoepelt verder niets.

**Belangrijk restrisico (ADR-0009):** de CSP stopt geen ingespoten inline script. Zo'n script kan offline de lokale sleutel
gebruiken en de bewaarde taken lezen, net zoals het online de pagina kan lezen. De offline-opslag vergroot dat risico niet in
soort, wel in tijd (de gegevens staan er ook na het sluiten). Mitigaties blijven die van ADR-0009 (React escapet, geen
`dangerouslySetInnerHTML`, Zod aan de serverkant).

### Vraag 5: hoe komen offline handelingen bij de server?

| Optie                                                           | Voordelen                                                                                            | Nadelen                                                                                  |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Vaste route handler `POST /api/offline/v1/actions` (advies)** | Werkt over releases heen (versie in het pad); idempotent; dezelfde autorisatie als een Server Action | Eigen CSRF-controle nodig (`Origin`, `Content-Type`); een guardtest moet de route kennen |
| Server Actions                                                  | Bestaand patroon, ingebouwde CSRF-controle                                                           | Id aan de build gebonden: een handeling die na een release doorgestuurd wordt, faalt     |
| Background Sync                                                 | Ook als de app gesloten is                                                                           | Niet in Safari; mag dus niet de enige weg zijn (eventueel later extra op Android, PO-2)  |

## Uitzonderingen op eerdere beslissingen

### Op ADR-0008 (maximale sessieduur, "alles loopt via `getAuthState`")

- **Wat**: offline kan de server de sessie niet controleren. De gsm vergelijkt daarom zelf `expiresAt` met zijn eigen klok en
  wist bij overschrijding (US-43 AC-2, KO-3, analyse hoofdstuk 14 punt 3). Dat is een tweede plaats die de grens toepast.
- **Afbakening**: de **regel** blijft op één plaats. `expiresAt` wordt door de server berekend met `SESSION_MAX_AGE_MS` uit
  `src/lib/auth/session-age.ts` en in de snapshot meegegeven; de gsm kent de duur niet en kan ze niet verlengen. Elke handeling en
  elke snapshot gaan bij de server nog altijd door `getAuthState`. De gsm-controle kan enkel strenger zijn, nooit soepeler.
- **Restrisico**: wie de klok van zijn gsm terugzet, kan offline langer lezen (KO-3); de server aanvaardt zulke handelingen nooit.
- **Uitloggen zonder verbinding** (review #258). Het sessiekoekje is HttpOnly; de app kan het offline niet wissen. De app zet
  daarom **vóór elk wissen** een niet-HttpOnly markeercookie `__Host-sign_out_pending=1` (`Secure`, `Path=/`, `SameSite=Lax` zoals
  het sessiecookie, zodat het ook meegaat bij een link van buitenaf; `Max-Age` = `SESSION_COOKIE_MAX_AGE_SECONDS`).
  Het cookie wordt **eerst** gezet (`document.cookie`, synchroon), pas daarna de vlag en het wissen (in één IndexedDB-transactie).
  `src/proxy.ts` controleert dat cookie bij elk verzoek, vóór het verversen van de sessie, en **weigert dan elk verzoek behalve
  `/auth/finish-sign-out`**: een navigatie (ook een GET zonder `Sec-Fetch-Mode` en zonder de RSC- en action-headers, buiten
  `/api/*`) krijgt een 303 naar die route, elk ander verzoek (RSC-ophaling en prefetch, Server
  Action, `/api/*`) een 401, en er wordt niets uitgevoerd. Next.js haalt pagina's binnen de app met `fetch` op en een Server
  Action is een POST naar de pagina-URL; enkel navigaties en `/api/*` tegenhouden zou een open tabblad nog gegevens laten ophalen
  of `completeTask` laten uitvoeren met het HttpOnly-sessiecookie. Dat vroege antwoord krijgt dezelfde CSP- en HSTS-headers als
  elk ander antwoord. De route handler `/auth/finish-sign-out` beëindigt de sessie zoals `/auth/session-expired`
  (`endLocalSession`) en wist de koekjes. De proxy roept daarbij Auth niet aan en leest de database niet: hij weigert enkel, zoals
  ADR-0008 toelaat. Dat werkt ook zonder service worker. De route doet niets zonder markeercookie, en een andere site kan dat
  cookie niet zetten (`__Host-`), dus geen logout-CSRF.
- **Verlopen of uitgeschakeld**: `/auth/session-expired` en `/auth/inactive` sturen naar `/login?reason=…`. Op G1 draait een
  opruimstap (Client Component) die eerst de wachtrij toont (T5) en daarna alles wist. Er komt geen `Clear-Site-Data`, omdat dat
  de wachtrij zou wissen vóór de technieker ze zag (KO-7).

### Op ADR-0007 (auditlogboek, "de app levert geen tijdstip aan")

- **Wat**: bij een offline handeling bevat `details` het tijdstip van de gsm (`device_time`) en `offline: true` (KO-6).
  `occurred_at` blijft de klok van de database. `device_time` is een **niet vertrouwde, gecontroleerde** waarde (marge van 5
  minuten, A56), geen bron van waarheid.
- **Nieuwe gebeurtenissen**: `task_picked_up`, `offline_action_refused`, `completion_rejected`, `rejected_completion_taken_over`,
  `rejected_completion_dismissed`; `task_completed` krijgt de optionele sleutels `offline` en `device_time`. Elk schema `.strict()`,
  zonder notities, klantgegevens, sleutels of `session_id`.
- **Uitzonderingenlijst van de guardtest**: de snapshot-route (lezen van eigen gegevens). Voorstel: `pickUpTask` (online) gaat
  er **af** en schrijft ook `task_picked_up` (één gebeurtenis voor oppikken, online en offline). Dat laatste is een keuze voor Jurgen.

### Op `docs/tech-stack.md` ("Server Components standaard")

- **Wat**: de offline-schil, de synchronisatie en de dialoog Uitloggen zijn Client Components. Offline is er geen server.
- **Afbakening**: enkel onder `src/app/offline/`, `src/app/(technician)/offline-provider.tsx` en de componenten die zij gebruiken.
  De online pagina's blijven Server Components; gedeelde presentatiecomponenten krijgen hun gegevens via props.

### Op ADR-0002 (geen uitzondering, wel een verduidelijking)

- De bewaarde kopie in de browser is geen databasetoegang: de browser leest enkel JSON die de server via Drizzle samenstelde,
  en schrijft nooit naar de database. Regel 1 ("data lezen en schrijven enkel via Drizzle vanuit server-code") blijft dus gelden.
  RLS blijft aan op elke tabel, ook op de twee nieuwe (`offline_actions`, `rejected_completions`).

## Gevolgen

- **Positief**: offline raadplegen en handelen zonder nieuwe dienst of dependency; autorisatie blijft op één plaats (routes,
  Drizzle, RLS); `connect-src 'self'` blijft; elke handeling is idempotent en wordt door de server beslist; fase 1 (raadplegen)
  heeft geen conflictrisico.
- **Negatief / risico's**:
  - Zelfgeschreven service worker: updates en randgevallen zijn onze verantwoordelijkheid. Beperking: kleine scope, `no-cache` op
    `sw.js`, de schil wordt bij elke online opening opnieuw opgehaald, en een versie van `sw.js` die zichzelf uitschrijft ligt klaar.
  - Klantgegevens staan tot 7 dagen op gsm's, ook privégsm's (V46); een verloren ontgrendelde gsm geeft ze prijs. Hoort in de
    privacydocumentatie (#88) en de risicoanalyse van de klant.
  - Uitschakelen en wissen werken pas bij het volgende contact; een gsm die nooit meer verbinding maakt, wordt niet gewist (enkel
    de 7 dagen en de versleuteling beperken dat).
  - Offline uitloggen beëindigt de sessie bij de server pas bij het eerste verzoek met verbinding. Tot dan staat het HttpOnly
    sessiekoekje nog op de gsm. De server toont niets van het vorige account zolang het markeercookie `__Host-sign_out_pending`
    staat, ook als de service worker uitgeschreven of gewist is: de proxy stuurt elke navigatie eerst naar `/auth/finish-sign-out`
    en weigert elk ander verzoek met een 401.
    **Restrisico**: wie het toestel in handen heeft en het markeercookie met de hand verwijdert (ontwikkelaarstools; in een app op
    het beginscherm nauwelijks mogelijk), kan bij de eerste verbinding verder met de oude sessie, hoogstens tot de 7 dagen van
    ADR-0008 om zijn. Dat vraagt opzet en is niet erger dan vergeten uit te loggen (A51, aanvaard restrisico). Laat de browser het
    cookie niet toe, dan bewaart hij ook het sessiekoekje niet.
  - **Levensduur van het markeercookie**: gelijk aan die van het sessiecookie (`SESSION_COOKIE_MAX_AGE_SECONDS`). Safari kapt
    cookies die JavaScript zet af op 7 dagen; dat valt samen met de sessieduur. Wordt de klok van het toestel verzet, dan kan het
    markeercookie vroeger vervallen dan bedoeld, en kan een nog geldig sessiecookie daarna weer gebruikt worden (de server trekt
    de sessie nog altijd in na 7 dagen vanaf het aanmelden, ADR-0008).
  - **iPhone**: de app op het beginscherm en Safari hebben aparte koekjes en opslag. Uitloggen in de app beëindigt een aanmelding
    in Safari niet (en omgekeerd). Wie in beide aanmeldde en de iPhone doorgeeft, moet twee keer uitloggen. Dat valt onder A51
    (vergeten uit te loggen, aanvaard restrisico); T6 en de dialoog Uitloggen zeggen het.
  - **Wat de app wel afdekt**: een link van buitenaf (markeercookie `Lax`), een open tabblad dat nog RSC ophaalt of een Server
    Action verstuurt (401 van de proxy), de terugknop (bij `pageshow` met `event.persisted` altijd herladen, ook na een afgerond
    uitloggen), een tweede tabblad (`BroadcastChannel` "signing-out"; verbinding sluiten; na de vlag schrijft de sync niets meer)
    en een crash na het cookie of na het wissen (de schil, de provider van `(technician)` en G1 lezen eerst cookie en vlag, ook
    bij `visibilitychange`, en wissen stil; `reason=signed-out` toont geen T5). De server toont en doet niets voor het vorige
    account zolang het markeercookie staat. Op de gsm toont geen van die paden nog gegevens van het vorige account, **op
    voorwaarde dat** elk wegnavigeren in het uitlogpad een volledige documentnavigatie is (`location.replace` naar
    `/auth/finish-sign-out` of naar de schil `/offline?signed-out`), nooit `router.push`/`router.replace`, state of een
    hash-wissel: de router-cache van Next.js houdt eerdere pagina's in het geheugen van het document, en de terugknop zou ze
    zonder serververzoek en zonder `pageshow` terugtonen. Eén helper doet die navigatie; een test bewaakt het. Uitzondering: het
    ene beeld van de bfcache hieronder.
  - **Weigeren door de proxy**: een navigatie (`Sec-Fetch-Mode: navigate`, of een GET zonder `Sec-Fetch-Mode`, buiten `/api/*`
    en zonder `RSC`, `Next-Action` en `Next-Router-Prefetch`, voor oudere browsers) krijgt een 303 naar
    `/auth/finish-sign-out`; al het overige een 401, ook een GET met `Sec-Fetch-Mode: no-cors` of `cors`. Een 401 van de proxy is voor de gsm geen "offline": de handeling gaat niet
    in de wachtrij.
  - **Afronden mislukt** (vlag niet weg te halen, of het markeercookie blijft): G1 navigeert bij `reason=signed-out` nooit
    automatisch verder (geen lus), houdt het formulier weg zolang de vlag staat en toont een melding met **Opnieuw proberen**
    en **Bel kantoor** (ontwerp 5.9). Op de server: blijft het markeercookie na de route bestaan, dan stuurt de proxy een
    navigatie naar `/login?reason=signed-out` naar `/auth/finish-sign-out?retry=1` (RSC en prefetch houden de 401). Die probeert
    het nog één keer en antwoordt daarna zelf met een vaste pagina zonder gegevens, zonder script en zonder doorverwijzing
    (ontwerp 8.5, "Geen serverlus"). De pagina beweert niet dat de gsm gewist is ("De app kon het uitloggen niet afronden…"):
    de server weet dat niet. **Restrisico**: staat het cookie vast na een crash vóór het wissen, dan blijven de gegevens
    onzichtbaar en versleuteld op de gsm tot de schil (opening zonder verbinding) of G1 (zodra het cookie verdwijnt) opnieuw
    draait. Laatste uitweg: de websitegegevens van de app wissen (toestelchecklist).
  - **Terugknop**: een pagina uit de bfcache kan één beeld lang zichtbaar zijn vóór ze herlaadt. Ze kan in die tijd niets ophalen
    of uitvoeren. Aanvaardbaar binnen A51.
  - T5 kan "mogelijk niet doorgestuurd" tonen voor een handeling die wel verwerkt is (het antwoord ging verloren en daarna verliep
    de sessie); de technieker krijgt de raad het bij kantoor na te vragen.
  - iPhone: enkel vanaf het beginscherm, en enkel doorsturen terwijl de app open is; niet automatisch te testen (manuele checklist).
  - Twee extra tabellen, twee routes, nieuwe statusovergangen voor "uren overnemen" (ontwerp K-O1).
- **Wat agents hierdoor wel en niet mogen doen** (na aanvaarding):
  - De service worker bewaart **nooit** HTML, RSC of API-antwoorden van aangemelde pagina's; enkel de schil en `/_next/static/`.
    Een test bewaakt dat.
  - Lokale opslag enkel via `OfflineStore`; geen `localStorage` of Cache Storage voor gegevens.
  - Offline handelingen enkel via de geversioneerde route; een nieuwe versie (`v2`) naast de oude laten bestaan zolang er
    handelingen van hoogstens 7 dagen oud onderweg kunnen zijn.
  - De duur van de sessie blijft enkel in `session-age.ts`; de gsm krijgt `expiresAt`, nooit de regel.
  - Geen nieuwe dependency, geen sync-engine, geen Background Sync, geen verdere CSP-wijziging zonder nieuwe goedkeuring.

## Beveiliging en kwaliteit

- **Wat wordt beschermd, en tegen wie?** Klantgegevens (naam, adres, telefoon, opmerkingen) en uren op de gsm, tegen een
  verloren of gedeelde gsm en een volgende gebruiker; de taken en uren op de server tegen vervalste, oude of herhaalde handelingen
  en tegen een uitgeschakeld account.
- **Wat beschermt de beslissing niet?** Een dief met een ontgrendelde gsm terwijl de technieker aangemeld is; een collega die een
  gedeelde gsm gebruikt waarop iemand vergat uit te loggen (aanvaard restrisico A51, V57); ingespoten script (ADR-0009); een gsm die
  nooit meer verbinding maakt; een teruggezette klok voor het offline lezen.
- **Autorisatie**: de technieker achter een handeling is altijd de gebruiker van de sessie (KO-5 a); rol, eigen taak,
  statusovergang, actief account en sessie worden in elke route gecontroleerd; `Origin`- en `Content-Type`-controle tegen CSRF;
  idempotentiesleutel per profiel; weigering bij een vorige aanmelding, ouder dan 7 dagen, of een onbetrouwbaar tijdstip. Getest
  in de bestaande autorisatiematrix en guardtests, plus actie- en databasetests.
- **Gegevens**: op de gsm enkel de velden van A41 van de eigen taken van vandaag (A40), versleuteld (E2), hoogstens 7 dagen, gewist
  bij uitloggen, verlopen, uitgeschakeld en per taak die niet meer van hem is; per account gescheiden. Op de server: `offline_actions`
  zonder uren of tekst, 30 dagen; `rejected_completions` zoals `task_completions` (niet gewist). EU-regio, RLS aan zonder policies.
- **Lekken**: geen persoonsgegevens in Cache Storage, URL's, logs of meldingen; `sessionTag` en sleutels nooit in een URL of log;
  de technieker krijgt `not_assigned` voor "collega" en "Open" samen.
- **Instellingen buiten de repository**: geen nieuwe dashboardinstelling. Wel: de manuele toestelchecklist (iPhone en Android)
  door Jurgen, en de privacydocumentatie (#88) met de bewaring op de gsm.
- **Bewijs**: unit (beslisregel, klokmarge, schema's, opslaglogica), database (RLS, replay, gelijktijdigheid, niets bewaard bij
  weigering), e2e in Chromium (service worker actief, offline, IndexedDB leeg na uitloggen, geen persoonsgegevens in Cache
  Storage), `security-headers.test.ts`, ZAP passief op `sw.js`, het manifest en `/offline`, axe op de nieuwe schermen. Elke test die
  een criterium bewijst, noemt het id.
- **Restrisico en opvolging**: de punten onder "Gevolgen"; na de bouw een beveiligingsaudit (KO-11). De onzekere technische punten
  (navigatie-redirect naar `/offline#…` met Next.js 16, `setOffline` met service worker in Playwright, opslag en wissen op een
  echte iPhone) worden in de eerste bouwtaak (BT-O01) met een korte proef bevestigd; valt er een om, dan komt de developer terug met
  een aanvulling op deze ADR.
- **Herzien wanneer**: bij foto's of bijlagen offline (andere opslag), bij gedeelde gegevens tussen gebruikers, als Safari
  Background Sync krijgt, of als Next.js een stabiele offline-ondersteuning met wachtrij levert.
