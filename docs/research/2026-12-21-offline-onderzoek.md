> Vooronderzoek voor de wijziging offline, gemaakt door een onderzoeksagent op 21/12/2026. Ter info voor het ontwerp; prijzen en voorwaarden van externe diensten nog na te kijken.

# Vooronderzoek: taken offline raadplegen (en later offline afhandelen)

_Opgesteld op 21 december 2026. Technisch vooronderzoek; er is geen code geschreven en niets in de repository gewijzigd._

---

## Hoe je dit document leest

**Betrouwbaarheid van de feiten.** Bij elk feit staat de bron. Er zijn drie niveaus:

- **[gelezen]**: de bronpagina is effectief gelezen op 21-12-2026. De datum van de pagina zelf staat erbij als die bekend is.
- **[bron gevonden]**: de bron dook op in een zoekopdracht, maar de pagina is niet gelezen. De inhoud komt uit mijn eigen kennis (tot medio 2026) en moet nog gecontroleerd worden vóór er een beslissing valt. Halverwege het onderzoek was tijdelijk een limiet bereikt; nadien zijn de belangrijkste punten alsnog gelezen en aangepast naar [gelezen].
- **[eigen inschatting]**: een technische redenering of ervaringskennis, zonder aparte bron.

Feiten met **[bron gevonden]** zijn het eerst te controleren: prijzen, licenties en de stand van zaken bij leveranciers veranderen snel.

**Kernbegrippen in gewone taal.**

- **PWA (Progressive Web App)**: een gewone website die zich als app gedraagt. Je zet ze op het beginscherm, ze opent zonder adresbalk en kan offline werken.
- **Manifest**: een klein bestand met de naam, het icoon en de kleuren van de app. Het is nodig om de app op het beginscherm te kunnen zetten.
- **Service worker**: een stukje JavaScript dat de browser los van de pagina laat draaien. Het zit tussen de app en het internet in en kan antwoorden uit een lokale kopie geven als er geen netwerk is.
- **Cache Storage**: de lokale opslag waarin een service worker kopieën van bestanden en pagina's bewaart.
- **IndexedDB**: een kleine database in de browser, geschikt om gestructureerde gegevens zoals een takenlijst te bewaren.
- **OPFS**: een privé-bestandssysteem per website in de browser. Nuttig voor grote bestanden of een volwaardige SQLite-database in de browser.
- **Synchronisatie (sync)**: lokale gegevens en servergegevens weer gelijk zetten.
- **Outbox**: een wachtrij van acties die offline gedaan zijn ("taak opgepikt", "taak afgemeld met 2 uur") en later naar de server gaan.
- **Idempotent**: een actie die twee keer aankomt, heeft maar één keer effect. Dat is essentieel als een gsm een actie opnieuw verstuurt omdat hij niet zeker weet of de eerste poging aankwam.

---

## Samenvatting voor wie weinig tijd heeft

1. **Next.js helpt een stukje, maar niet genoeg.** Next.js 16 heeft een **experimentele** functie (`useOffline`). Valt het netwerk even weg, dan wachten navigaties en Server Actions en worden ze automatisch opnieuw geprobeerd. Maar een pagina die offline opnieuw geladen wordt, werkt niet zonder service worker. Next.js raadt zelf af om die functie in productie te gebruiken. Voor echt offline werken is dus een service worker nodig.
2. **Op iPhone moet de technieker de app op het beginscherm zetten.** Safari ondersteunt geen "Background Sync" (synchroniseren op de achtergrond). Daarnaast kan Safari gegevens van websites wissen als de site een tijd niet gebruikt wordt. Een app op het beginscherm is de betrouwbaarste vorm, maar ook dan bestaat er geen harde garantie.
3. **Een kant-en-klare sync-engine is te zwaar voor deze schaal.** PowerSync, ElectricSQL, Zero en RxDB lossen een groter probleem op dan het onze. Ze breken bijna allemaal onze strikte regel dat de browser enkel met de eigen server praat. Ze leggen ook een tweede autorisatielaag naast Drizzle en RLS, en ze brengen extra dependencies en kosten mee.
4. **Aanbeveling:** begin met **alleen-lezen offline**:
   - een manifest;
   - een kleine service worker die enkel de app-schil en de vaste bestanden bewaart;
   - de eigen taken als beperkte JSON in IndexedDB, met een duidelijke melding "laatst bijgewerkt om ...";
   - de lokale gegevens worden gewist bij uitloggen en na een vaste termijn.

   Offline **handelen** (oppikken, afmelden met uren en notities) komt pas in een tweede fase. Dat gebeurt via een outbox met idempotente acties en de bestaande versiecontrole uit ADR-0003, over een vaste route handler en **niet** via Server Actions (zie C.3).

5. **Lokale versleuteling beschermt minder dan je zou denken.** De sleutel staat op hetzelfde toestel als de gegevens. De echte bescherming komt van de schermvergrendeling en de toestelversleuteling van iOS en Android, van weinig gegevens bewaren en van ze snel weer wissen.

---

## A. PWA met Next.js 16 (App Router) in 2026

### A.1 Wat Next.js zelf aanbiedt

- **Officiële PWA-handleiding.** De handleiding behandelt drie onderwerpen: een manifest via `app/manifest.ts`, pushmeldingen en een eenvoudige service worker voor push.
  - De installatievoorwaarden zijn een geldig manifest en HTTPS.
  - De handleiding toont voor `/sw.js` deze headers: `Cache-Control: no-cache, no-store, must-revalidate` en een eigen `Content-Security-Policy: default-src 'self'; script-src 'self'`.
  - Voor volledig offline cachen via een service worker noemt Next.js **Serwist** "één optie", met voorbeelden voor Turbopack en webpack.
  - Bron [gelezen]: https://nextjs.org/docs/app/guides/progressive-web-apps (lastUpdated 2026-11-23).
- **Experimentele offline-ondersteuning (`experimental.useOffline`).**
  - Met deze vlag gooit een mislukte navigatie, RSC-ophaling, prefetch of Server Action geen fout meer. De aanvraag blijft hangen en wordt opnieuw uitgevoerd zodra de verbinding terug is.
  - De hook `useOffline()` vertelt de interface of je offline bent.
  - De handleiding gebruikt dit samen met `cacheComponents` en `partialPrefetching`. Zo wordt de "App Shell" (de vaste schil van een pagina) vooraf opgehaald en kan die offline getoond worden.
  - Bron [gelezen]: https://nextjs.org/docs/app/guides/offline-support (lastUpdated 2026-10-13, badge "Experimental").
  - Belangrijke beperkingen, letterlijk uit de documentatie:
    - "_not recommended for production_";
    - het werkt alleen voor zachte navigaties naar vooraf opgehaalde routes en voor Server Actions vanop de huidige pagina;
    - "_A full page reload while offline still fails ... full offline loads would need a service worker_";
    - testen moet met `next build && next start`, niet in dev-modus.
  - Configuratie en werking [gelezen]: https://nextjs.org/docs/app/api-reference/config/next-config-js/useOffline (lastUpdated 2026-07-28; geïntroduceerd in "v16.x.0").
    - Controle op verbinding gebeurt met `HEAD`-aanvragen. De wachttijd tussen pogingen loopt op tot maximaal 3 seconden.
    - De poging stopt nooit vanzelf, alleen "_until a check succeeds or the page unloads_".
- **Gevolg voor ons [eigen inschatting].** De wachtende aanvragen leven enkel in het geheugen van de open pagina. iOS sluit apps op de achtergrond vaak af. Dan gaat een wachtende "afmelden" verloren. `useOffline` is dus geen outbox. Hooguit is het een vangnet voor korte netwerkonderbrekingen, en dat pas zodra het niet meer experimenteel is.

### A.2 Serwist (opvolger van next-pwa) en alternatieven

- **Serwist met Turbopack.**
  - Er zijn drie pakketten nodig: `@serwist/turbopack`, `serwist` en `esbuild`.
  - De service worker wordt gebouwd en geserveerd via een route handler (`app/serwist/[path]/route.ts` met `createSerwistRoute`). Een offline terugvalpagina (`/~offline`) wordt vooraf in de cache gezet.
  - Serwist 10+ ondersteunt Next.js ≥ 15.
  - De pagina noemt het niet experimenteel, en zegt **niets** over `cacheComponents`, RSC of Server Actions.
  - Bron [gelezen]: https://serwist.pages.dev/docs/next/turbo (gelezen 21-12-2026, paginadatum onbekend).
- **Turbopack is in Next.js 16 de standaard-bundler** (webpack kan nog via `next build --webpack`). Next.js 16 vereist minimaal Safari 16.4 en Chrome 111. Bron [gelezen]: https://nextjs.org/blog/next-16 (21 oktober 2025). Daardoor zijn oudere webpack-plug-ins zoals `next-pwa` geen goede keuze meer. Bron [bron gevonden]: https://nextjs.org/blog/deprecating-webpack-support-as-nextjs-moves-to-turbopack.
- **Alternatief: een zelfgeschreven service worker** [eigen inschatting].
  - Voor ons doel volstaan enkele tientallen regels: de app-schil en de bestanden onder `/_next/static/` bewaren, plus één statische offlinepagina.
  - De bestanden onder `/_next/static/` hebben een hash in hun naam en veranderen nooit. Daardoor zijn ze veilig om "bij eerste gebruik" te cachen.
  - Voordelen: geen nieuwe dependencies en volledige controle.
  - Nadelen: zelf instaan voor het opruimen van oude versies, voor updates en voor randgevallen. Een kapotte service worker kan gebruikers "vastzetten" op een oude versie. Dat is het grootste risico van zelf schrijven.
  - Workbox (Google) wordt nog gebruikt, maar is minder actief onderhouden. Serwist is er de door Next.js genoemde opvolger van.

### A.3 Compatibiliteit met cacheComponents/PPR, Server Actions en RSC

Dit deel is [eigen inschatting], tenzij anders vermeld.

- **RSC-antwoorden cachen is fragiel.** Bij navigatie haalt Next.js geen HTML op, maar een "RSC-payload".
  - Die aanvragen zijn herkenbaar aan een `_rsc`-parameter en aan speciale headers.
  - De inhoud hangt af van de router-status en van de build (deploy).
  - Een service worker die deze payloads bewaart, kan na een nieuwe deploy oude, niet-passende stukken teruggeven.
  - Advies: **cache geen RSC-payloads en geen HTML van ingelogde pagina's**. Ook omdat daarin persoonsgegevens onversleuteld in Cache Storage zouden belanden.
- **cacheComponents/PPR.**
  - De statische schil van een pagina is goed te cachen.
  - De persoonlijke takenlijst is per definitie dynamisch (ze hangt af van wie inlogt) en hoort niet in die schil.
  - Het robuuste patroon: één **volledig statische offlinepagina** (Client Component). Die leest de taken uit IndexedDB en toont ze. Online blijft de app werken zoals nu, met Server Components.
- **Server Actions.**
  - Een Server Action heeft een intern ID dat aan de build gebonden is.
  - Een actie die offline in een wachtrij staat en pas na een nieuwe deploy verstuurd wordt, kan mislukken omdat de server dat ID niet meer kent.
  - Daarom moet een outbox (fase 2) naar een **vaste, geversioneerde route handler** sturen (bijvoorbeeld `POST /api/sync/v1`) en niet naar Server Actions.
- **Afwijking van de huisregels.** "Server Components standaard" (tech-stack) blijft gelden voor de online app. Voor de offlineweergave zijn Client Components onvermijdelijk. Dat vraagt een **ADR**.

---

## B. Offline opslag en synchronisatie op de gsm

### B.1 Welke opslag waarvoor?

| Opslag            | Geschikt voor                                                      | Opmerking                                                                                                   |
| ----------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| **Cache Storage** | Vaste bestanden, app-schil, offlinepagina                          | Niet voor takengegevens: moeilijk te doorzoeken, te versleutelen en selectief te wissen [eigen inschatting] |
| **IndexedDB**     | De takenlijst en details als JSON, de outbox (fase 2)              | De standaardkeuze voor onze schaal [eigen inschatting]                                                      |
| **OPFS**          | Grote bestanden, SQLite in de browser (wat sync-engines gebruiken) | Overkill voor enkele tientallen taken [eigen inschatting]                                                   |

Belangrijk: als de browser gegevens wist, wist hij **alles van de website in één keer**: IndexedDB, Cache API en OPFS samen. Bron [gelezen]: MDN, https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria (laatst gewijzigd 5 januari 2026).

**Hulpbibliotheken voor IndexedDB:**

- **`idb`** (Jake Archibald): een heel dunne laag die IndexedDB makkelijker maakt (ongeveer 1 kB). Dexie is groter en biedt meer (query's, live-updates, het betalende Dexie Cloud voor sync). Bronnen [bron gevonden]: https://npm-compare.com/dexie,idb en https://dexie.org/docs/Dexie.js.
- **Aanbeveling** [eigen inschatting]: rechtstreeks IndexedDB gebruiken, of hooguit `idb` (één kleine dependency, ter goedkeuring). Dexie is niet nodig.

### B.2 iPhone (iOS Safari): beperkingen in 2026

- **Hoeveel opslag.** Sinds iOS 17 mag één website ongeveer **60% van de schijf** gebruiken in een browser-app, ook als app op het beginscherm. Een app die webinhoud intern toont (WKWebView) krijgt ongeveer 15%. Bronnen [gelezen]:
  - WebKit-blog "Updates to Storage Policy", https://webkit.org/?p=14403 (10 augustus 2023, gewijzigd 18 september 2023);
  - MDN (zie hoger).
  - Voor een takenlijst is de grootte dus geen probleem.
  - Eén secundaire bron meldt een praktische limiet van ongeveer 50 MB in IndexedDB. Die bron zegt ook dat `persist()` op iOS altijd geweigerd wordt. Dat spreekt de WebKit-blog tegen. Bron [gelezen, maar niet gezaghebbend, geen datum]: https://swoff.netlify.app/docs/concepts/ios-safari-limitations. Te testen op een echt toestel.
- **Wissen na inactiviteit.**
  - Met tracking-preventie aan wist Safari de door scripts aangemaakte gegevens van een website zonder interactie (tik of klik) in de laatste **7 dagen** van browsergebruik. Cookies die de server zet, vallen daar niet onder. Bron [gelezen]: MDN (zie hoger).
  - **Apps op het beginscherm** zijn niet formeel uitgezonderd, maar tellen apart. WebKit schrijft letterlijk: "_Web applications added to the home screen are not part of Safari and thus have their own counter of days of use_" en "_We do not expect the first-party in such a web application to have its website data deleted_". Ook service worker-registraties en hun cache vallen onder de regel. Bron [gelezen]: WebKit-blog "Full Third-Party Cookie Blocking and More", https://webkit.org/?p=10218 (geen datum op de pagina; hoort bij iOS 13.4/Safari 13.1, maart 2020).
  - WebKit verleent "persistente opslag" (`navigator.storage.persist()`) op basis van onder meer de vraag of de site als app op het beginscherm gebruikt wordt. Bron [gelezen]: https://webkit.org/?p=14403.
  - De secundaire bron hierboven stelt ook dat een app op het beginscherm "de enige betrouwbare bescherming" is. Bron [gelezen]: https://swoff.netlify.app/docs/concepts/ios-safari-limitations.
  - **Gevolg:** een technieker die de app 8 dagen niet opent, kan zijn offline gegevens kwijt zijn. Dat is aanvaardbaar, want bij de volgende opening met netwerk wordt alles opnieuw geladen. Het betekent wel dat **er nooit onverzonden werk (outbox) uitsluitend lokaal mag blijven staan**. Dat is relevant voor fase 2.
- **Background Sync: niet ondersteund.**
  - Safari ondersteunt de Background Sync API in geen enkele versie (tot en met 27.4 TP). Firefox evenmin. Chrome, Edge en Samsung Internet wel. Bron [gelezen]: https://caniuse.com/background-sync (opgehaald 21-12-2026).
  - **Gevolg:** synchroniseren gebeurt op iPhone alleen terwijl de app open is. Dat kan bij het openen, bij het terugkeren naar de app en bij het `online`-signaal.
  - Daarnaast stopt iOS service workers sneller dan desktop-Chrome. Bron [gelezen, secundair]: https://swoff.netlify.app/docs/concepts/ios-safari-limitations.
- **Op het beginscherm zetten: in de praktijk vereist** [eigen inschatting op basis van bovenstaande].
  - Op iPhone kan dat alleen manueel, via Deel → "Zet op beginscherm". Een installatieknop zoals op Android bestaat niet. Bron [gelezen]: Next.js PWA-handleiding (zie A.1).
  - Een app op het beginscherm heeft op iOS een **eigen opslag, los van Safari**, ook voor cookies. De technieker moet dus **in de geïnstalleerde app zelf inloggen** [eigen inschatting, uit kennis, te verifiëren op toestel].
- **EU/DMA.** Apple kondigde voor iOS 17.4 aan apps op het beginscherm in de EU uit te schakelen, maar trok dat op 1 maart 2024 terug. Ze blijven als zelfstandig venster werken en "_continue to be built directly on WebKit_". Bron [gelezen]: https://www.macrumors.com/2024/03/01/apple-walks-back-decision-to-disable-eu-web-apps/ (1 maart 2024). Dit geldt dus ook in België. Latere wijzigingen (2025-2026) zijn niet onderzocht.

### B.3 Android (Chrome)

- Per website tot ongeveer 60% van de schijf. `persist()` wordt automatisch toegekend of geweigerd op basis van hoe intensief de site gebruikt wordt, zonder vraag aan de gebruiker. Onder opslagdruk verdwijnt de minst recent gebruikte site eerst. Sites met persistente opslag worden overgeslagen. Bron [gelezen]: MDN (zie hoger).
- Background Sync wordt ondersteund (Chrome for Android, Samsung Internet). Bron [gelezen]: https://caniuse.com/background-sync.
- Dat is handig als extra, maar omdat iPhone het niet heeft, mag het ontwerp er niet op steunen [eigen inschatting].

### B.4 Lokale gegevens versleutelen

- **Wat kan technisch** [eigen inschatting; bron gevonden: Chrome-gids "Encrypt data client-side with WebCrypto", https://developer.chrome.com/docs/modern-web-guidance/guides/security/client-side-encryption].
  - Met de ingebouwde Web Crypto API (geen dependency) kun je gegevens versleutelen met AES-GCM.
  - De sleutel kan als **niet-exporteerbare** sleutel in IndexedDB bewaard worden. JavaScript kan hem dan gebruiken, maar niet uitlezen.
- **Wat het realistisch beschermt:**
  - Wél: gegevens die na een "wissen" achterblijven op schijf of in back-ups, als de sleutel weg is. Dat heet "crypto-shredding": de sleutel wissen maakt de gegevens onleesbaar, ook als het wissen van de gegevens zelf faalt.
  - Wél: een extra drempel tegen forensisch uitlezen van een ontgrendeld of gekraakt toestel.
  - Niet: een dief met een **ontgrendeld** toestel. Die opent gewoon de app.
  - Niet: kwaadaardige code in de app zelf (XSS). Die kan de sleutel gebruiken. Daarom blijft de strikte CSP belangrijk.
  - Een sleutel die naast de gegevens ligt, voegt bij een vergrendeld toestel weinig toe. iOS en Android versleutelen de opslag dan al.
- **Sterkere variant** [eigen inschatting].
  - De server levert per sessie een sleutel, en de app bewaart die enkel als niet-exporteerbare sleutel.
  - Bij uitloggen, intrekken van het toestel of verlopen van de offline termijn wordt de sleutel gewist. De server kan weigeren een nieuwe sleutel te geven aan een ingetrokken gebruiker.
  - Nadeel: meer complexiteit. Bovendien kan de app offline na een herstart niet anders dan de lokaal bewaarde sleutel gebruiken.
- **Conclusie:** versleuteling is een nuttige tweede laag (vooral voor het zekere wissen), geen hoofdmaatregel. De hoofdmaatregelen zijn:
  1. **Weinig bewaren**: alleen de eigen taken, voor een beperkte periode (bijvoorbeeld vandaag plus enkele dagen), en alleen de velden die de technieker echt nodig heeft.
  2. **Snel wissen**: zie B.5.
  3. **Een vergrendeld toestel**: een afspraak met de KMO-klant.

### B.5 Wissen bij uitloggen of uitschakelen

- **Bij uitloggen** [eigen inschatting]:
  - de app wist zelf IndexedDB, Cache Storage en de sleutel;
  - als extra stuurt de server bij het uitloggen de header `Clear-Site-Data` mee.
  - `Clear-Site-Data: "storage"` wordt ondersteund in Safari en iOS Safari vanaf versie 17, in Chrome for Android en in Firefox. Bron [gelezen]: https://caniuse.com/mdn-http_headers_clear-site-data_storage (opgehaald 21-12-2026). Achtergrond [bron gevonden]: https://developer.mozilla.org/docs/Web/HTTP/Headers/Clear-Site-Data.
  - Dit werkt alleen als het uitloggen online gebeurt. Laat de app dus ook zelf wissen, en test het gedrag in een app op het beginscherm op een echt toestel.
- **Automatisch na een termijn:** de app wist zichzelf als de laatste geslaagde controle bij de server langer geleden is dan X (voorstel: gelijk aan de maximale sessieduur van 7 dagen).
- **Uitschakelen per klant of gebruiker:** een instelling "offline toegestaan". Bij de volgende verbinding zegt de server "wis lokaal", en de app voert dat uit.
- **Beperking:** een toestel dat nooit meer online komt, ontvangt dat commando nooit. Alleen de termijn en de versleuteling beperken dan de schade. Wissen op afstand is niet mogelijk zonder netwerk [eigen inschatting].
- **iOS-wissen na 7 dagen** (B.2) werkt hier toevallig in ons voordeel.

---

## C. Synchronisatiepatronen

### C.1 Alleen-lezen cache met "laatst bijgewerkt" (aanbevolen voor fase 1)

[eigen inschatting]

- **Eén GET-route handler** (bijvoorbeeld `/api/offline/my-tasks`):
  - controleert de sessie en de autorisatie;
  - leest via Drizzle, met RLS als vangnet;
  - geeft een beperkte JSON terug met per taak het versienummer uit ADR-0003 en een servertijdstip;
  - stuurt `Cache-Control: no-store`, zodat Vercel en de browser niets tussentijds bewaren.
- **De app vraagt dit op** bij het openen, bij het terugkeren naar de app, bij het `online`-signaal en eventueel elke X minuten zolang de app open is. Het resultaat overschrijft de lokale kopie volledig. Bij enkele tientallen taken is "alles opnieuw" eenvoudiger en veiliger dan "alleen de wijzigingen".
- **De interface toont altijd**: "Offline. Gegevens van vandaag 08:14". Zo weet de technieker dat een planningswijziging van daarna niet zichtbaar is.
- **Geen conflicten mogelijk**, want er wordt lokaal niets gewijzigd.

### C.2 Outbox met idempotente acties en versiecontrole (fase 2)

[eigen inschatting]

- Elke offline handeling wordt een record in de outbox (IndexedDB) met:
  - een uniek ID dat de gsm zelf aanmaakt (UUID): de **idempotentiesleutel**;
  - het type actie (oppikken, afmelden);
  - de gegevens (uren, notities);
  - de **verwachte versie** van de taak (de optimistische versie uit ADR-0003);
  - het tijdstip waarop de gebruiker de handeling deed.
- **Versturen** gebeurt in volgorde zodra er verbinding is, naar een vaste route handler. Die:
  - controleert sessie, autorisatie en Zod-validatie;
  - kijkt in een tabel "verwerkte acties" (unieke sleutel) of de actie al verwerkt is. Zo ja, dan geeft hij hetzelfde antwoord terug;
  - vergelijkt de versie. Komt ze niet overeen, dan meldt hij een **conflict** en voert hij de actie niet uit.
- **Conflicten oplossen we niet automatisch.** De technieker ziet: "Deze taak is intussen gewijzigd door de planner: wat wil je doen?". Of de planner krijgt het conflict te zien.
  - Automatisch samenvoegen is voor uren en notities riskant, want het gaat om facturatie.
  - Een uitzondering kan zijn dat notities altijd toegevoegd worden, nooit overschreven. Dat is een functionele keuze voor de analyse.
- **Tijdstippen.** De klok van de gsm is niet te vertrouwen. Bewaar dus zowel "volgens toestel" als "ontvangen door server".
- **Waarom niet `useOffline` of Server Actions:**
  - de wachtrij van `useOffline` bestaat alleen in het geheugen en is weg als de app sluit (A.1);
  - Server Action-ID's zijn aan de build gebonden (A.3).
- **Onverzonden acties zichtbaar maken**: "2 acties wachten op verbinding". Dat is extra belangrijk omdat iOS na een week inactiviteit lokale gegevens kan wissen (B.2).

### C.3 Kant-en-klare sync-engines

Algemene vaststelling [eigen inschatting]: deze engines zijn gebouwd voor apps waar de **hele dataset** lokaal staat en meerdere gebruikers live samenwerken. Wij hebben per technieker enkele tientallen taken en een paar soorten acties.

| Engine                           | Wat het is                                                                                                                                                                                                                    | Licentie en kost                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Past bij onze opzet?                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **PowerSync**                    | Een sync-dienst die een deel van Postgres naar een SQLite-database in de browser kopieert. Schrijven gaat via **je eigen backend**, en dat past bij Drizzle. Officiële Supabase-partner.                                      | De kerndienst (PowerSync Service) ging volgens een update van **3 november 2026 van FSL naar Apache 2.0**. Bron [gelezen]: https://www.powersync.com/blog/powersync-supports-fair-source (oorspronkelijke post 6 augustus 2024). Cloud: Free $0 (project wordt na 1 week inactiviteit gedeactiveerd), Pro vanaf $49/maand, Team vanaf $599/maand, Enterprise op maat. De prijspagina vermeldt geen dataregio's. Bron [gelezen]: https://powersync.com/pricing (opgehaald 21-12-2026). Zelf hosten kan; zie https://www.powersync.com/blog/powersync-open-edition-release [bron gevonden]. | Gedeeltelijk. Wat naar de gsm gaat, bepalen **Sync Streams**, die je RLS moeten "_mirror_"-en. Dat is een tweede plek waar je de leesrechten definieert. Schrijven komt via je backend in Postgres, waar RLS de controle doet. Bron [gelezen]: https://docs.powersync.com/integrations/supabase/rls-and-sync-streams. De browser praat met de PowerSync-dienst, dus `connect-src 'self'` breekt, tenzij die achter het eigen domein staat. SQLite in de browser (WASM) vraagt allicht extra CSP (`'wasm-unsafe-eval'`, workers) [eigen kennis]. EU-regio niet bevestigd. |
| **ElectricSQL**                  | Leest "shapes" (deelverzamelingen) uit Postgres via HTTP. Schrijven doe je zelf.                                                                                                                                              | Apache 2.0. Electric Cloud: Pay as you go $0 (facturen onder $5 vervallen), Pro $249/maand, Scale $1.999/maand, plus kosten per miljoen writes. Een banner op de site meldt dat Electric zich **bij Neon (Databricks) aansluit** (post van 11 augustus 2026). Het domein is nu electric.ax, met ook AI-"Agents"-producten. Bron [gelezen]: https://electric.ax/blog/2026/04/02/electric-cloud-pricing (URL wijst op 2 april 2026).                                                                                                                                                        | Vraagt een aparte Electric-service met rechtstreekse toegang tot Postgres (logische replicatie). Extra infrastructuur en extra autorisatielaag. Door de overname en de nieuwe productrichting is de toekomst minder voorspelbaar [eigen inschatting].                                                                                                                                                                                                                                                                                                                    |
| **Zero / Replicache** (Rocicorp) | Zero: een client-bibliotheek plus een **zero-cache-server** die een alleen-lezen kopie van Postgres bijhoudt. Query's lopen eerst lokaal, en de server synchroniseert op de achtergrond. Replicache is de oudere bibliotheek. | Zero 1.0 kwam uit op 8 juni 2026. Bron [gelezen]: https://infoq.com/news/2026/06/zero-version-1. Client en server zijn Apache-2. Rocicorp verdient aan hosting en betaalde support; de prijzen staan niet op de pagina. Bron [gelezen]: https://zero.rocicorp.dev/docs/open-source (opgehaald 21-12-2026). Replicache: gratis en open source, het team focust op Zero [eigen kennis; bron gevonden: https://doc.replicache.dev/concepts/licensing].                                                                                                                                       | Zwaar: een eigen server die permanent draait (past niet bij Vercel serverless), Postgres-replicatie, eigen autorisatiemodel. Ongeschikt voor deze schaal.                                                                                                                                                                                                                                                                                                                                                                                                                |
| **RxDB**                         | Lokale database in de browser met replicatieplug-ins, onder meer voor Supabase.                                                                                                                                               | Kern open source. Onder meer versleuteling en snellere opslag zitten in **betalende premium-plug-ins**. Bronnen [bron gevonden]: https://rxdb.info/premium/, https://rxdb.info/replication-supabase.html                                                                                                                                                                                                                                                                                                                                                                                  | De Supabase-replicatie werkt via supabase-js **vanuit de browser** rechtstreeks op de database. Dat is in strijd met onze regel ("supabase-js in de browser enkel voor inloggen").                                                                                                                                                                                                                                                                                                                                                                                       |
| **Supabase zelf**                | Supabase heeft geen ingebouwde offline sync. Het verwijst naar partners zoals PowerSync en RxDB. Bron [bron gevonden]: https://supabase.com/partners/powersync                                                                | (n.v.t.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | (n.v.t.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

**Conclusie** [eigen inschatting]: geen sync-engine nu. De zelfgebouwde aanpak (C.1 en C.2) is enkele honderden regels code. Die houdt alle autorisatie op één plek (route handler, Drizzle, RLS), houdt de CSP intact en vraagt geen of hooguit één kleine dependency. Herbekijk dit pas als klanten echt samenwerken op gedeelde gegevens of als het volume groot wordt.

---

## D. Beveiliging

### D.1 Offline gegevens op een verloren of gestolen toestel

[eigen inschatting]

- **Risico:** namen, adressen en telefoonnummers van klanten van de KMO staan lokaal. Dat zijn persoonsgegevens (GDPR).
- **Maatregelen:**
  - **dataminimalisatie**: alleen de eigen taken, een beperkte periode, alleen de nodige velden;
  - **maximale offline termijn** met automatisch wissen;
  - **wissen bij uitloggen** en via een serversignaal;
  - versleuteling met een niet-exporteerbare sleutel, vooral voor het zekere wissen;
  - een **afspraak met de klant**: toestellen met schermvergrendeling. Eventueel MDM (centraal toestelbeheer) als de klant dat heeft.
- **Restrisico:** een ontgrendeld toestel geeft toegang tot de gegevens van de laatste dagen. Dat is hetzelfde risico als een papieren planning of een sms met het adres. Neem het op in de DPIA of risicoanalyse en in het verwerkingsregister, met de bewaartermijn.

### D.2 Sessie verloopt terwijl de technieker offline is

[eigen inschatting]

- Offline lezen heeft de server niet nodig, dus een verlopen sessie blokkeert dat niet vanzelf. Daarom is een **eigen regel** nodig. Voorstel: offline inzage tot maximaal 7 dagen na de laatste geslaagde servercontrole, in lijn met de maximale sessieduur. Daarna vergrendelt de app en wist ze de gegevens.
- **Bij terugkeer van het netwerk:** is de sessie nog geldig, dan synchroniseert de app. Is ze verlopen, dan moet de technieker opnieuw inloggen.
- **Fase 2 (outbox):**
  - een onverzonden outbox blijft (versleuteld) bewaard tot **dezelfde** gebruiker opnieuw inlogt;
  - logt een andere gebruiker in, dan wordt de outbox niet verstuurd onder diens naam. Er volgt een waarschuwing en een beslisregel (functionele keuze);
  - de server controleert bij elke actie opnieuw of de gebruiker de taak nog mag behandelen, bijvoorbeeld of hij nog toegewezen is. Een toegang die gold toen de actie offline gedaan werd, telt niet automatisch.

### D.3 Autorisatie bij synchronisatie

- Elke sync-aanvraag is een gewone serveraanvraag met dezelfde controles als een Server Action: sessie, rol, eigendom van de taak, Zod-validatie, RLS als tweede vangnet. **Lokaal opgeslagen rechten worden nooit vertrouwd** [eigen inschatting].
- Idempotentiesleutels zijn gebonden aan gebruiker en klant. Een sleutel van gebruiker A kan nooit een antwoord voor gebruiker B opleveren [eigen inschatting].

### D.4 CSP-aanpassingen

- **`worker-src`.** Als `worker-src` ontbreekt, valt de browser terug op `child-src`, dan op `script-src`, dan op `default-src`. Met de huidige `script-src 'self'` is een service worker van het eigen domein dus al toegestaan. De regel geldt uitdrukkelijk ook voor `ServiceWorker`-scripts. Toch is een **expliciete `worker-src 'self'`** duidelijker en strenger. Bron [gelezen]: MDN, https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/worker-src (gewijzigd 4 juli 2025). Achtergrond [bron gevonden]: W3C CSP3, https://www.w3.org/TR/2026/WD-CSP3-20260916/.
- **`manifest-src`.** Zonder deze regel valt de browser terug op `default-src`. Voeg `manifest-src 'self'` toe als `default-src` strenger is dan `'self'` [eigen kennis, te verifiëren in dezelfde CSP3-bron].
- **CSP van de service worker zelf.** Een service worker krijgt de CSP uit de headers van zijn **eigen** antwoord (het `sw.js`-bestand), niet die van de pagina. Geef `sw.js` daarom een eigen strikte CSP mee: `default-src 'self'; script-src 'self'; connect-src 'self'`. Ook `Cache-Control: no-cache` hoort erbij, zodat updates aankomen. De Next.js-handleiding toont dit [gelezen]: https://nextjs.org/docs/app/guides/progressive-web-apps.
- **`connect-src 'self'`** blijft ongewijzigd mogelijk bij de aanbevolen aanpak, want alles gaat naar het eigen domein. Een externe sync-engine zou dit breken (C.3).
- **Bij Serwist via route handler** (`/serwist/sw.js`) moet gecontroleerd worden welk bereik ("scope") de service worker krijgt. Standaard is dat de map waarin het bestand staat. Voor bereik `/` is een header `Service-Worker-Allowed: /` nodig, of moet het bestand op de wortel geserveerd worden [eigen kennis, te verifiëren in de Serwist-documentatie].
- CSP-wijzigingen zijn **beveiligingsinstellingen** en vragen goedkeuring van Jurgen (CLAUDE.md).

### D.5 Cookies en de service worker

[eigen inschatting]

- De service worker **kan HttpOnly-cookies niet lezen**, en dat is goed zo. Bij aanvragen naar het eigen domein stuurt de browser ze wel automatisch mee. SameSite=Lax is geen probleem, want alles is hetzelfde domein.
- Laat de service worker **nooit** antwoorden van ingelogde aanvragen (HTML, RSC, API) in Cache Storage bewaren. Anders blijven persoonsgegevens buiten onze wis-logica staan, en kan na uitloggen of bij een andere gebruiker op hetzelfde toestel oude inhoud verschijnen.
- Zet `Cache-Control: no-store` op alle API-antwoorden met persoonsgegevens.
- Laat de service worker aanvragen voor `/auth/*`, Server Actions (POST) en `/api/*` **ongemoeid doorlaten**.

---

## E. Testbaarheid

- **Playwright en service workers** [gelezen]: https://playwright.dev/docs/service-workers (opgehaald 21-12-2026):
  - service workers worden in Playwright **alleen in Chromium-browsers** ondersteund;
  - met `serviceWorkers: 'block'` schakel je ze uit voor voorspelbare tests. Voor onze offlinetests moeten ze juist aan staan;
  - aanvragen van de service worker zijn zichtbaar op de `BrowserContext` en te onderscheppen met `browserContext.route()`. `response.fromServiceWorker()` toont of een antwoord uit de service worker kwam. Dat is handig om te bewijzen dat de offlinepagina uit de cache komt;
  - wacht tot de service worker actief is vóór je test;
  - beperking: aanvragen voor een **bijgewerkt** service worker-script kunnen nog niet onderschept worden (GitHub-issue 14711).
  - Hoe `setOffline` precies samenwerkt met service workers, staat niet op die pagina. Offline zetten gebeurt met `browserContext.setOffline(true)` [eigen kennis; bron gevonden: https://playwright.dev/docs/network, https://github.com/microsoft/playwright/issues/23277]. Test dit vroeg in een proefopzet.
- **Testen tegen een productie-build** (`next build && next start`), niet tegen dev-modus. Dat geldt ook voor `useOffline`. Bron [gelezen]: https://nextjs.org/docs/app/guides/offline-support. In dev-modus is een service worker meestal uitgeschakeld of werkt hij anders [eigen inschatting].
- **Wat automatisch goed testbaar is** [eigen inschatting]:
  - offline openen van de lijst en het detail na een eerste online bezoek;
  - de melding "laatst bijgewerkt";
  - wissen na uitloggen (controleren dat IndexedDB leeg is);
  - wissen na de termijn (met een nagebootste klok);
  - in fase 2: outbox, idempotentie (dezelfde actie twee keer versturen) en conflictmelding.
  - Bedrijfslogica zoals de outbox-verwerking en de conflictregels: unit tests met Vitest op de server.
  - Voor IndexedDB in Vitest is een nabootsing zoals `fake-indexeddb` handig. Dat is een nieuwe dev-dependency, ter goedkeuring.
- **Beperkingen:**
  - de WebKit-engine van Playwright is **niet** hetzelfde als Safari op een iPhone;
  - het wissen na 7 dagen, het op het beginscherm zetten, de aparte opslag van de app op het beginscherm, het vroeg stoppen van service workers en de vliegtuigmodus zijn niet automatisch te testen;
  - daarvoor is een **manuele testronde op echte toestellen** nodig: minstens één recente iPhone en één Android-toestel, met app op het beginscherm, in vliegtuigmodus. Leg die vast als checklist in de testfase [eigen inschatting].
  - Externe testfarms zijn een optie, maar het is een externe dienst. Gebruik dan geen echte klantgegevens.

---

## Aanbeveling

### Fase 1: minimale eerste stap, "taken offline raadplegen"

1. **Manifest** via `app/manifest.ts`. Ingebouwd in Next.js, geen dependency.
2. **Service worker, klein en strikt**:
   - cachet enkel de vaste bestanden (`/_next/static/*`, iconen) en één **statische offlinepagina**;
   - geen HTML of RSC van ingelogde pagina's, geen API-antwoorden;
   - keuze om voor te leggen: **zelf schrijven** (geen dependency, meer eigen verantwoordelijkheid) of **Serwist** (3 dependencies, door Next.js genoemd, beter onderhoud van updates);
   - mijn voorkeur is zelf schrijven, omdat de scope klein is. Bij twijfel over onderhoud is Serwist de veilige keuze.
3. **Gegevens** via één GET-route handler met dezelfde autorisatie als nu. Alleen de eigen taken, voor een beperkte periode en met alleen de nodige velden. Ze worden bewaard in IndexedDB (rechtstreeks of met `idb`), samen met het tijdstip "laatst bijgewerkt".
4. **Offlineweergave** (lijst en detail) als Client Component die uit IndexedDB leest, met een duidelijke offlinemelding. Online blijft alles zoals het is.
5. **Wissen**: bij uitloggen, na de maximale offline termijn en op signaal van de server. Optioneel versleuteling met Web Crypto (geen dependency).
6. **CSP**: `worker-src 'self'` en `manifest-src 'self'` toevoegen, met een eigen strikte CSP en no-cache op `sw.js`.
7. **iPhone-instructie** in de app: "Zet op beginscherm en log daar in".
8. **Tests**: Playwright (Chromium) offline-scenario's, plus een manuele toestelchecklist.

Dit geeft de technieker de belangrijkste waarde: "ik zie mijn taken en het adres, ook in een kelder zonder bereik". Er is geen enkel conflictrisico.

### Fase 2: offline handelen (pas na ervaring met fase 1)

- Outbox in IndexedDB met idempotentiesleutel en verwachte versie (ADR-0003).
- Een vaste, geversioneerde sync-route handler in plaats van Server Actions.
- Een tabel "verwerkte acties", een conflictscherm, een teller "wacht op verbinding" en regels voor gebruikerswissel en verlopen sessie.
- Dit is een grotere functionele en technische stap. Een eigen analyse en een eigen ADR zijn nodig.

### Benodigde beslissingen en goedkeuringen (volgens CLAUDE.md)

- **ADR "Offline-architectuur"**: service worker zelf of Serwist; IndexedDB; geen sync-engine; route handler in plaats van Server Actions voor sync.
- **ADR of aanvulling op tech-stack**: Client Components voor de offlineweergave, als uitzondering op "Server Components standaard".
- **Goedkeuring CSP-wijziging** (beveiligingsinstelling).
- **Goedkeuring dependencies**: geen (zelf geschreven), of Serwist (3 pakketten). Daarnaast eventueel `idb` en de dev-dependency `fake-indexeddb`.
- **Functionele analyse** (analyst-stap) vóór ontwerp en bouw. Dit vooronderzoek vervangt die niet.

---

## Risico's

| Risico                                                                        | Kans/impact                           | Beperking                                                                                                                   |
| ----------------------------------------------------------------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| iOS wist lokale gegevens na ongeveer 7 dagen inactiviteit of onder opslagdruk | Middel/laag in fase 1, hoog in fase 2 | App op beginscherm, opnieuw laden bij openen, outbox altijd zichtbaar en snel versturen                                     |
| Geen Background Sync op iPhone                                                | Zeker/middel                          | Synchroniseren bij openen, bij terugkeer naar de app en bij `online`. De technieker moet de app openen om te synchroniseren |
| Kapotte of verouderde service worker zet gebruikers vast op een oude versie   | Laag/hoog                             | Kleine SW, `no-cache` op `sw.js`, geen HTML/RSC cachen, een "kill switch"-versie klaar hebben                               |
| Persoonsgegevens op verloren toestel                                          | Middel/middel                         | Minimalisatie, termijn, wissen, versleuteling, schermvergrendeling, DPIA                                                    |
| Next.js offline-functies zijn experimenteel en veranderen                     | Middel/laag                           | Niet op `useOffline` bouwen voor kernfunctionaliteit                                                                        |
| Server Action-ID's veranderen per deploy                                      | Zeker (fase 2)/hoog                   | Outbox via vaste route handler                                                                                              |
| Verwarring "wat ik zie is niet actueel"                                       | Middel/middel                         | Altijd zichtbare tijdsaanduiding "laatst bijgewerkt"                                                                        |
| Enkele punten in dit rapport zijn niet nagelezen                              | (n.v.t.)                              | De resterende punten met [bron gevonden] verifiëren vóór een beslissing                                                     |

---

## Open vragen (voor Jurgen en de klant)

1. **Welke gegevens** heeft een technieker offline écht nodig? Naam, adres, telefoon, omschrijving, materiaal? Is het telefoonnummer nodig, of volstaat bellen via de planner?
2. **Welke periode**: alleen vandaag, of vandaag plus X dagen?
3. **Maximale offline termijn** vóór automatisch wissen en vergrendelen: 7 dagen, gelijk aan de sessieduur, of korter?
4. Worden **toestellen gedeeld** tussen techniekers? Dat beïnvloedt de wisregels bij gebruikerswissel sterk.
5. Hebben de klanten **toestelbeheer** (MDM) of minstens een verplichte schermvergrendeling?
6. Is het aanvaardbaar dat iPhone-gebruikers de app **op het beginscherm moeten zetten** en daar opnieuw inloggen?
7. **Fase 2**:
   - Kan dezelfde taak door twee mensen tegelijk gewijzigd worden (planner en technieker)?
   - Wie lost een conflict op?
   - Mogen notities altijd toegevoegd worden?
8. Gelden **uren** die offline geregistreerd worden met het toesteltijdstip, of met het tijdstip van ontvangst (facturatie)?
9. Komen er later **foto's of bijlagen** offline bij? Dat verandert de opslagkeuze (grootte, OPFS) en de wis-logica.
10. Welke **Android-browsers** gebruiken de techniekers (Chrome, Samsung Internet)?
11. Zelfgeschreven service worker of **Serwist**? (Dependency-goedkeuring.)
12. **Nog te verifiëren** vóór de beslissing:
    - het bereik (scope) van de Serwist-service worker via de route handler;
    - de samenwerking tussen `setOffline` en service workers in Playwright (in een proefopzet);
    - de praktische opslaglimiet en het wisgedrag op een echte iPhone, met de app op het beginscherm;
    - (ter info) de EU-regio van PowerSync Cloud.

---

## Bronnenlijst

**Gelezen op 21-12-2026:**

- Next.js, PWA-handleiding: https://nextjs.org/docs/app/guides/progressive-web-apps (lastUpdated 2026-11-23)
- Next.js, Offline support (experimenteel): https://nextjs.org/docs/app/guides/offline-support (lastUpdated 2026-10-13)
- Next.js, `experimental.useOffline`: https://nextjs.org/docs/app/api-reference/config/next-config-js/useOffline (lastUpdated 2026-07-28)
- Serwist, Turbopack-handleiding: https://serwist.pages.dev/docs/next/turbo (paginadatum onbekend)
- MDN, Storage quotas and eviction criteria: https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria (gewijzigd 5 januari 2026)
- WebKit, Updates to Storage Policy: https://webkit.org/?p=14403 (10 augustus 2023, gewijzigd 18 september 2023)
- Can I use, Background Sync: https://caniuse.com/background-sync (opgehaald 21-12-2026)
- swoff, iOS Safari Limitations (secundair, geen datum): https://swoff.netlify.app/docs/concepts/ios-safari-limitations
- Next.js 16 release: https://nextjs.org/blog/next-16 (21 oktober 2025)
- WebKit, Full Third-Party Cookie Blocking and More (7-dagenregel, apps op beginscherm): https://webkit.org/?p=10218 (iOS 13.4, 2020)
- MacRumors, Apple trekt beslissing over web-apps in de EU terug: https://www.macrumors.com/2024/03/01/apple-walks-back-decision-to-disable-eu-web-apps/ (1 maart 2024)
- MDN, CSP worker-src: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/worker-src (gewijzigd 4 juli 2025)
- Can I use, Clear-Site-Data "storage": https://caniuse.com/mdn-http_headers_clear-site-data_storage
- Playwright, Service Workers: https://playwright.dev/docs/service-workers
- PowerSync, prijzen: https://powersync.com/pricing · licentie: https://www.powersync.com/blog/powersync-supports-fair-source (update 3 november 2026) · RLS en Sync Streams: https://docs.powersync.com/integrations/supabase/rls-and-sync-streams
- Electric, Cloud-prijzen: https://electric.ax/blog/2026/04/02/electric-cloud-pricing
- Zero: https://zero.rocicorp.dev/docs/open-source · https://infoq.com/news/2026/06/zero-version-1 (8 juni 2026)

**Gevonden via zoekopdracht, niet gelezen (eerst verifiëren):**

- https://nextjs.org/blog/deprecating-webpack-support-as-nextjs-moves-to-turbopack
- CSP3: https://www.w3.org/TR/2026/WD-CSP3-20260916/
- Clear-Site-Data: https://developer.mozilla.org/docs/Web/HTTP/Headers/Clear-Site-Data
- Web Crypto: https://developer.chrome.com/docs/modern-web-guidance/guides/security/client-side-encryption
- IndexedDB-bibliotheken: https://npm-compare.com/dexie,idb · https://dexie.org/docs/Dexie.js
- PowerSync Open Edition: https://www.powersync.com/blog/powersync-open-edition-release · https://supabase.com/partners/powersync
- Replicache: https://doc.replicache.dev/concepts/licensing
- RxDB: https://rxdb.info/premium/ (pagina gaf geen inhoud) · https://rxdb.info/replication-supabase.html
- Playwright: https://playwright.dev/docs/network · https://github.com/microsoft/playwright/issues/23277
