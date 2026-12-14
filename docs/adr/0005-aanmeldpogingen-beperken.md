# ADR-0005: Aanmeldpogingen beperken (brute force en credential stuffing)

- **Status**: Voorgesteld
- **Datum**: 2026-12-14
- **Beslist door**: Jurgen
- **Beslissing**: open (zie "Beslissing" onderaan; Jurgen kiest, de aanbeveling is enkel een voorstel)
- **Issue**: #106 (bevinding H2 uit `docs/quality/security-assessment-2026-12.md`); hangt samen met #43
  (wachtwoord vergeten: limiet per IP) en #110 (auditlogboek)

## Samenvatting voor Jurgen

**Het probleem in gewone taal.** Wie het wachtwoord van een medewerker wil raden, kan dat nu zo vaak
proberen als Supabase toelaat, en Supabase telt die pogingen niet per aanvaller. Onze applicatie belt Supabase
op vanaf een Vercel-server; Supabase ziet dus het adres van die server en niet dat van de bezoeker. Er zijn
twee mogelijke gevolgen, en we weten niet welke van de twee in werkelijkheid speelt:

1. De Supabase-limiet (standaard 30 pogingen per 5 minuten per IP-adres) wordt gedeeld door **alle** bezoekers
   die via dezelfde Vercel-server binnenkomen. Eén aanvaller kan dan het aanmelden voor **iedereen** blokkeren.
2. Of Vercel gebruikt zoveel wisselende adressen dat de limiet nauwelijks iets remt, en een aanvaller
   ongestoord wachtwoorden kan proberen.

Daarnaast is er geen enkele blokkering per account (niet bij Supabase, niet bij ons).

**Wat dit voorstel doet.** Het legt vier manieren naast elkaar om dit op te lossen, met voor- en nadelen, kost en
risico's. Daarna volgt een aanbeveling. De keuze is aan Jurgen.

**Korte vergelijking.**

| Optie                                 | Wat het is                                                                    | Extra kost                     | Nieuwe leverancier of dependency     | Dekt gericht raden per account | Dekt credential stuffing (veel accounts) | Risico dat echte gebruikers buitengesloten worden |
| ------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------ | ------------------------------------ | ------------------------------ | ---------------------------------------- | ------------------------------------------------- |
| A. Enkel Supabase-instellingen        | Limieten in het Supabase-dashboard, eventueel captcha (Turnstile of hCaptcha) | Geen (captcha zelf gratis)     | Captcha: ja (Cloudflare of hCaptcha) | Nee                            | Alleen met captcha                       | Hoog zonder captcha, laag met captcha             |
| B. Eigen teller in Postgres           | Tabel met mislukte pogingen per account en per IP; tijdelijk blokkeren        | Geen                           | Nee                                  | Ja                             | Ja (per IP), beperkt                     | Laag tot middel (te beheersen)                    |
| C. Vercel Firewall                    | Limietregels in het Vercel-dashboard                                          | Te controleren per Vercel-plan | Nee (Vercel gebruiken we al)         | Nee                            | Enkel per IP                             | Middel (gedeelde IP's)                            |
| D. Externe dienst (bv. Upstash Redis) | Aparte snelle teller buiten onze database                                     | Gratis laag, daarna betalend   | Ja                                   | Ja                             | Ja                                       | Zoals B                                           |

**Aanbeveling in één zin.** Optie **B** (eigen teller in Postgres, per account én per IP, met gematigde
blokkering), omdat ze het probleem aan de wortel oplost, niets nieuws vraagt en per klant niets kost. Optie A
(captcha) kan er later bovenop als blijkt dat dat nodig is. Zie "Aanbeveling" voor de motivering en de punten
die eerst gecontroleerd moeten worden.

## Context

### 1. Hoe aanmelden nu werkt (vastgesteld in de code)

| Stroom                     | Server Action                                                  | Supabase-aanroep                                                                                             | Wat de gebruiker te zien krijgt                                                                                                                                               |
| -------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aanmelden                  | `login` in `src/app/login/actions.ts`                          | `auth.signInWithPassword` via `createSupabaseCredentialsClient()` (client zonder sessie of cookies)          | Fout wachtwoord, onbestaand adres, uitgeschakeld account en uitgenodigde gebruiker zonder wachtwoord geven dezelfde melding `invalidCredentials` (`src/lib/auth/messages.ts`) |
| Aanmelden, Supabase-limiet | idem                                                           | Supabase antwoordt `over_request_rate_limit` of HTTP 429                                                     | `tooManyAttempts`: "Te veel pogingen, probeer het over enkele minuten opnieuw."                                                                                               |
| Wachtwoord vergeten        | `requestPasswordReset` in `src/app/forgot-password/actions.ts` | `auth.resetPasswordForEmail`, uitgevoerd ná het antwoord (`after()`), enkel voor een bestaand actief profiel | Altijd hetzelfde antwoord `{ sent: true }`; een Supabase-limiet wordt enkel gelogd (`console.warn`), nooit getoond                                                            |
| Uitnodiging / herstellink  | `src/app/auth/confirm/actions.ts`                              | `auth.verifyOtp` met een eenmalige `token_hash`                                                              | Pagina "link niet meer geldig". Het token is willekeurig en lang: raden is geen realistische aanval (limiet `token_verifications` bestaat toch)                               |
| Wachtwoord instellen       | `src/app/set-password/actions.ts`                              | `auth.updateUser({ password })` in de tijdelijke sessie van de link                                          | Niet te raden zonder geldige link; geen aparte limiet nodig                                                                                                                   |

Er is geen eigen limiet, geen captcha en geen blokkering per account. Ook de browserclient wordt niet gebruikt voor
aanmelden (`src/lib/supabase/browser.ts` heeft geen importeurs): alles loopt via de server.

### 2. Wat Supabase zelf al doet, en tegen welk IP-adres

**Geverifieerd in de repository:**

- `supabase/config.toml` bevat `[auth.rate_limit]` met `sign_in_sign_ups = 300`, `email_sent = 100` en
  `token_verifications = 100`. Het commentaar daar zegt uitdrukkelijk dat dit enkel de **lokale** Auth-server en de
  CI-runner betreft en dat echte Supabase-projecten hun limieten in het eigen dashboard hebben, "op de standaardwaarden".
  Hetzelfde commentaar noemt de standaard: **30 aanmeldingen per 5 minuten** en 30 tokencontroles per 5 minuten,
  telkens per IP-adres. De limieten van de gehoste projecten staan dus **niet in de repository** en zijn niet
  reviewbaar.
- De code vangt de limiet op (`over_request_rate_limit` of status 429), maar kan niet zien voor wie ze gold.
- `createSupabaseCredentialsClient()` (`src/lib/supabase/credentials.ts`) maakt een gewone `createClient` zonder
  extra headers. Er wordt geen IP-adres van de bezoeker meegegeven. Supabase ziet dus het uitgaande adres van
  de Vercel-functie. De limiet van Supabase beschermt daardoor niet "per gebruiker".
- `@supabase/supabase-js` (2.119.2) laat via `global.headers` extra headers bij elk verzoek meesturen, en
  `@supabase/auth-js` stuurt die mee (`headers: this.headers` in `GoTrueClient.ts`). Technisch kunnen we dus een
  `X-Forwarded-For` met het IP van de bezoeker meegeven. In `auth-js` zelf staat geen enkele speciale verwerking van
  zo'n header.
- `auth-js` ondersteunt een `captchaToken` bij aanmelden, "wachtwoord vergeten" en registreren
  (`gotrue_meta_security.captcha_token`). De client-kant van captcha is dus voorzien.
- De publishable key van Supabase is publiek (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Wie wil, kan de
  Auth-API van Supabase dus **rechtstreeks** aanroepen, zonder onze applicatie. Dat is vertrouwensgrens 4 in het
  auditrapport. Elke maatregel in onze eigen code (opties B, C, D) beschermt daarom enkel de weg via onze
  applicatie, niet die rechtstreekse weg. Op de rechtstreekse weg ziet Supabase wel het echte IP van de aanvaller,
  en geldt de Supabase-limiet per IP dus zoals bedoeld; een aanvaller met veel IP-adressen blijft daar vrij spel houden.

**Niet te verifiëren (geen internet of documentatie geraadpleegd, geen toegang tot het gehoste project):**

- Of Supabase een meegegeven `X-Forwarded-For` van de client **vertrouwt** en gebruikt voor de IP-limiet. Gangbaar is dat
  de voorliggende gateway die header zelf zet of overschrijft; dan wordt onze header genegeerd. Zou Supabase hem wel
  blindelings vertrouwen, dan werkt dat ook als aanvalsmiddel (een aanvaller zou elke limiet kunnen omzeilen als wij
  ongefilterd doorgeven). Dit moet getest worden op de testomgeving voor we erop bouwen (zie "Wat nog gecontroleerd moet worden").
- Welke limieten in het dashboard van een gehoste Supabase-instantie instelbaar zijn en op welk plan
  (Pro of hoger), en of "wachtwoord vergeten" een eigen limiet per adres heeft buiten de interval van 60 seconden
  die in de code genoemd wordt (`src/app/forgot-password/actions.ts`).
- Of Vercel-functies vanaf één of vanaf veel uitgaande IP-adressen naar Supabase bellen. Dit bepaalt of de ramp
  "iedereen geblokkeerd" of "geen rem" is. Zonder de optionele vaste IP-adressen van Vercel is het in elk geval
  geen adres per bezoeker.
- Of Supabase Auth ook per account een blokkering kent. In de code en in het auditrapport is daar niets van te
  vinden; aangenomen wordt dat dit niet bestaat.
- Een mogelijke variant die we niet konden onderzoeken: Supabase Auth Hooks (een databasefunctie die bij elke
  wachtwoordpoging door Supabase zelf wordt aangeroepen en de poging kan weigeren). Zo'n hook zou ook de rechtstreekse
  weg afdekken. Of ze beschikbaar is op het plan dat we gebruiken, en wat ze kost, is niet nagegaan.

### 3. Lekt de applicatie gebruikersnamen?

**Vastgesteld in de code:**

- **Meldingen**: op het aanmeldscherm geven een onbestaand adres, een fout wachtwoord, een uitgeschakeld
  account en een uitgenodigde gebruiker zonder wachtwoord allemaal dezelfde melding (`login/actions.ts`, beslissing
  Jurgen 24/11/2026). Bij "wachtwoord vergeten" is het antwoord altijd hetzelfde (`{ sent: true }`), ook als het
  adres onbekend is of Supabase de mail weigert. Er zijn unit tests voor (`login/actions.test.ts`,
  `forgot-password/actions.test.ts`).
- **Timing "wachtwoord vergeten"**: het eigenlijke werk gebeurt na het antwoord, precies om een tijdsverschil te voorkomen.
- **Timing aanmelden**: niet gemeten. Het antwoord van `signInWithPassword` komt van Supabase; of Supabase
  voor een onbestaand adres even lang rekent als voor een fout wachtwoord is niet te zien in onze code. Een uitgeschakeld
  account met het juiste wachtwoord kost wel een extra databasevraag en een `signOut` (merkbaar trager), maar dat
  verraadt enkel iets aan iemand die het juiste wachtwoord al kent.
- **Consequentie voor het ontwerp**: een eigen teller per account mag **geen verschil** veroorzaken tussen bestaande en
  onbestaande accounts. Dat betekent: ook onbestaande e-mailadressen tellen en blokkeren precies zoals bestaande,
  en de melding bij blokkering is voor elk adres dezelfde.

## Eisen aan elke oplossing

1. Eén aanvaller mag niet iedereen buitensluiten.
2. Gericht raden op één account (veel pogingen, vaak slimme gokken) moet traag en zichtbaar worden.
3. Credential stuffing (één of enkele pogingen per account, over veel accounts, vaak vanaf veel adressen) moet geremd
   worden.
4. Techniekers op een gsm en een kantoor met één IP-adres mogen niet onnodig gehinderd worden. Mobiele netwerken
   delen vaak één IP-adres tussen veel klanten.
5. Geen onderscheid tussen onbestaand account en fout wachtwoord, in melding en (zoveel mogelijk) in timing.
6. Geen eigen loginsysteem bouwen (ADR-0002, regel 6): wachtwoorden blijven bij Supabase Auth.
7. Kosten en beheer per klant moeten klein blijven: elke klant krijgt een eigen Supabase-project (ADR-0002) en
   waarschijnlijk een eigen Vercel-project (ADR-0004).
8. Reviewbaar en testbaar in de repository, in de CI-pipeline.

## Opties

### Optie A: enkel Supabase-instellingen (limieten en eventueel captcha)

**Wat.** Geen of weinig code. In het dashboard van elk Supabase-project de limieten voor aanmelden, tokencontroles en
mails nakijken en eventueel aanscherpen. Eventueel Supabase **CAPTCHA** inschakelen (Cloudflare Turnstile of hCaptcha):
het aanmeld- en "wachtwoord vergeten"-formulier toont een (meestal onzichtbare) uitdaging, het token gaat als
`captchaToken` mee naar Supabase, dat het zelf controleert.

**De IP-kwestie.** Zonder verdere maatregel telt Supabase per Vercel-server, niet per bezoeker (zie Context 2).
Twee varianten:

- _A1, enkel de standaardlimiet_: laat het probleem uit het auditrapport bestaan. Eén aanvaller kan het aanmelden voor
  iedereen blokkeren (of de limiet remt niets, afhankelijk van Vercel).
- _A2, het IP van de bezoeker doorgeven_ in een `X-Forwarded-For`-header via `global.headers`: werkt enkel als
  Supabase die header van een client vertrouwt, wat niet geverifieerd kon worden en waarschijnlijk niet zo is. Gebeurt
  het wel, dan is het ook een gat: zolang de header uit een betrouwbare bron komt (zie optie B voor Vercel) is dat
  aanvaardbaar, anders kan een aanvaller zijn eigen limiet ontlopen. Niet aanbevolen als enige maatregel.
- _A3, captcha_: lost het IP-probleem op door een andere weg: elke poging vraagt een opgelost token, ongeacht het IP.
  Een script kan dat niet zomaar en dit werkt ook op de rechtstreekse weg naar Supabase (Supabase controleert zelf).

| Aspect                 | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Voordelen              | Weinig of geen code; wordt door Supabase zelf afgedwongen, dus ook op de rechtstreekse weg; captcha remt automatisering sterk (credential stuffing).                                                                                                                                                                                                                                                                                       |
| Nadelen                | Geen blokkering per account (gericht raden blijft mogelijk, enkel gehinderd door captcha). Instellingen staan in het dashboard, niet in de repository (niet reviewbaar, per klant handmatig, in strijd met de geest van ADR-0002 regel 4). Wat instelbaar is hangt van het plan.                                                                                                                                                           |
| Kost                   | Supabase-limieten: geen extra kost. Turnstile is gratis; hCaptcha heeft een gratis laag (niet geverifieerd). Per klant wel extra opzet: sitekey en secret per project.                                                                                                                                                                                                                                                                     |
| Onderhoud              | Per klantproject handmatig instellen en bijhouden; wijzigen van de captchaprovider raakt formulieren en dashboard.                                                                                                                                                                                                                                                                                                                         |
| Effect op gebruikers   | Zonder captcha: iedereen kan geblokkeerd raken door één aanvaller (A1). Met captcha: een extra stap, soms zichtbaar; een extern script moet laden op een gsm met slecht bereik; toegankelijkheid en privacy (zie hieronder) moeten bekeken worden.                                                                                                                                                                                         |
| Lockout-DoS            | A1: **hoog** (het bestaande probleem). Captcha: laag, want er is geen blokkering, enkel een extra stap.                                                                                                                                                                                                                                                                                                                                    |
| Beschermt tegen        | Gericht raden per account: nee (hoogstens trager). Credential stuffing: A1 niet, captcha wel grotendeels.                                                                                                                                                                                                                                                                                                                                  |
| Bijkomende raakvlakken | Captcha vraagt een client-component en een extern script. De Content-Security-Policy (`src/lib/security-headers.ts`) moet dan versoepeld worden voor `script-src` en `frame-src`; dat is een beveiligingsinstelling en vraagt goedkeuring. De provider verwerkt IP en apparaatgegevens: vermelden in de privacyverklaring, en bij Cloudflare en hCaptcha gaat het om Amerikaanse bedrijven (doorgifte controleren, vergelijkbaar met #88). |

### Optie B: eigen teller in Postgres (Drizzle), per account én per IP

**Wat.** Een kleine tabel (voorlopige naam `auth_attempts`) in onze eigen Supabase-database. De Server Actions
`login` en `requestPasswordReset` raadplegen die tabel vóór ze Supabase aanroepen en noteren de mislukte pogingen. Er
komt geen nieuwe infrastructuur en geen nieuwe dependency bij: Drizzle, Postgres en `node:crypto` zijn er al.

**Voorstel voor het ontwerp** (cijfers zijn een startpunt, te bevestigen):

- _Tabel_: `kind` (`login` of `password_reset`), `account_key`, `ip_key`, `attempted_at`. Alleen **mislukte** pogingen
  worden bewaard (bij `login`), of alle aanvragen (bij `password_reset`). RLS staat aan in dezelfde migratie
  (ADR-0002 regel 2), zonder policies; enkel server-code via Drizzle gebruikt de tabel. Geen verwijderende of
  hernoemende migratie: nieuwe tabel.
- _Sleutels_: `account_key` is een **HMAC-SHA256** van het genormaliseerde e-mailadres (kleine letters, zonder
  spaties), `ip_key` een HMAC van het IP-adres, beide met een geheime sleutel uit een omgevingsvariabele (nieuw per
  klant, zie "Open vragen"). Er staan dus geen leesbare e-mailadressen of IP-adressen in de tabel. Ook onbestaande
  adressen krijgen een sleutel: er is geen verschil tussen bestaande en onbestaande accounts.
- _Regels voor `login`_ (venster van 15 minuten, glijdend):
  1. per combinatie account + IP: na **5** mislukte pogingen geen nieuwe poging meer tot de oudste uit het venster valt;
  2. per account over alle IP's samen: na **20** mislukte pogingen geblokkeerd. Zo blijft gericht raden vanaf veel adressen
     beperkt tot ongeveer 1900 pogingen per dag per account;
  3. per IP over alle accounts: na **30** mislukte pogingen geblokkeerd. Dit remt credential stuffing vanaf één adres
     en is ruim genoeg voor een kantoor met één IP.
- _Volgorde_: eerst de poging noteren, dan tellen (zo voorkomen gelijktijdige verzoeken dat de limiet wordt
  overschreden), en pas daarna Supabase aanroepen. Is de limiet bereikt, dan wordt Supabase **niet** aangeroepen
  (ook niet met het juiste wachtwoord: anders kan een aanvaller de blokkering omzeilen door door te blijven raden). Lukt
  de aanmelding, dan worden de rijen van die combinatie account + IP gewist.
- _Progressieve vertraging_ (wachten tussen pogingen) wordt bewust **niet** voorgesteld: in een serverless functie
  betekent wachten dat een functie blijft draaien en kost. Een blokkering met een korte duur doet hetzelfde effect.
- _Regels voor `requestPasswordReset`_: per account maximaal 3 aanvragen per uur en per IP maximaal 10 per uur. Wordt
  de limiet overschreden, dan wordt **stil** geen mail gevraagd en blijft het antwoord `{ sent: true }`. Zo loopt het
  mailquota van het Supabase-project niet leeg door misbruik (probleem uit #43) en lekt er niets.
- _Opschoning_: bij elke poging worden rijen ouder dan 24 uur verwijderd (een goedkope `DELETE` op een index op
  `attempted_at`). Geen cron-job of externe taak nodig; de tabel blijft klein.
- _IP bepalen op Vercel_: uit de header `x-forwarded-for`, enkel het eerste (meest linkse) adres, en enkel als de
  applicatie echt op Vercel draait (omgevingsvariabele `VERCEL` is gezet). Vercel schrijft volgens zijn
  documentatie die header zelf (overschrijft ze, voegt niet toe aan wat de client stuurde); dat is de reden dat
  deze header te vertrouwen is op Vercel en **niet** daarbuiten. Buiten Vercel (lokaal, CI) kan een client de header
  vervalsen en wordt hij daarom genegeerd (één gedeelde bucket). IPv6-adressen worden herleid tot hun `/64`-prefix, anders
  heeft een aanvaller met een heel `/64` eindeloos veel adressen. Ontbreekt het adres, dan geldt een gedeelde bucket.
  **Niet geverifieerd**: dat Vercel `x-forwarded-for` overschrijft en dat het eerste adres dat van de bezoeker is. Dat
  moet op de testomgeving getest worden (zie onderaan) en een unit test legt het vertrouwde gedrag vast.
- _Voor Supabase zelf_ verandert er niets: het IP van de bezoeker wordt niet doorgegeven (dus ook geen risico op
  een vertrouwde, vervalsbare header bij Supabase). De Supabase-limiet blijft een grof tweede vangnet.

| Aspect               | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voordelen            | Lost de IP-kwestie op (we kennen het echte IP zelf). Blokkering per account, per IP en gecombineerd. Alles in de repository, reviewbaar en testbaar. Geen nieuwe dependency of leverancier. Geen extra kost. Dezelfde teller beschermt ook "wachtwoord vergeten" en het mailquota.                                                                                                                                                                                  |
| Nadelen              | Extra code en een extra databasevraag per poging (enkele milliseconden; app en database zitten allebei in Frankfurt). Eigen beveiligingscode om te onderhouden en te testen (ADR-0002 raadt eigen beveiligingscode aan te beperken; hier gaat het om een teller, niet om wachtwoorden). Beschermt enkel de weg via onze app, niet de rechtstreekse weg naar Supabase.                                                                                               |
| Kost                 | Geen extra kost; een tabel met enkele honderden rijen. Per klant: één extra omgevingsvariabele (geheime sleutel) instellen.                                                                                                                                                                                                                                                                                                                                         |
| Onderhoud            | Beperkt: drempels aanpassen in code, opschoning zit in de aanroep. Moet mee bijgehouden worden als er een nieuwe aanmeldweg bijkomt (daarvoor komt een guard-test, zie "Testen").                                                                                                                                                                                                                                                                                   |
| Effect op gebruikers | Een technicus die 5 keer fout typt, wacht tot de oudste poging uit het venster valt (maximaal 15 minuten) en kan intussen "wachtwoord vergeten" gebruiken. Mobiele netwerken die een IP delen: de limiet per IP telt enkel mislukte pogingen en staat ruim (30 per 15 minuten).                                                                                                                                                                                     |
| Lockout-DoS          | **Middel, maar te beperken.** Een aanvaller die een e-mailadres kent kan proberen dat account vast te zetten. Beperkingen: de strikte limiet (5) geldt per account + IP, dus de echte gebruiker op een ander IP wordt niet geraakt door één aanvaller; de globale limiet per account (20) vergt een aanvaller met veel adressen en blokkeert maximaal 15 minuten per keer; "wachtwoord vergeten" heeft een eigen teller; een beheerder kan deblokkeren (zie onder). |
| Beschermt tegen      | Gericht raden per account: ja. Credential stuffing: per IP ja; vanaf zeer veel IP's met één poging per account blijft het zichtbaar maar niet volledig te stoppen (daar helpt enkel captcha, een lange wachtwoordnorm en controle op gelekte wachtwoorden, zie #106).                                                                                                                                                                                               |

### Optie C: Vercel Firewall (WAF) met limietregels

**Wat.** In het Vercel-dashboard een regel zoals "maximaal N verzoeken per minuut per IP op `/login` en
`/forgot-password`", met als actie weigeren of een uitdaging. Vercel kent het echte IP van de bezoeker.

**Wat we weten en niet weten.** Niet geverifieerd (geen toegang tot Vercel of de documentatie): voor welke plannen
limietregels beschikbaar zijn, hoeveel regels per plan, wat het kost (mogelijk afhankelijk van het aantal verzoeken) en
of regels deels in `vercel.json` kunnen staan. Onze `vercel.json` bevat nu enkel `regions`. Wat wel
vaststaat uit ADR-0004: voor commercieel gebruik is het Pro-plan nodig.

| Aspect               | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voordelen            | Geen code, geen database, geen extra dependency. Stopt het verkeer vóór onze functie draait (ook goed tegen overbelasting). Echt IP bekend.                                                                                                                                                                                                                                                                                         |
| Nadelen              | Regels staan **buiten de repository**, per klantproject handmatig te beheren en niet reviewbaar of testbaar in CI. Een firewall kijkt naar het verzoek, niet naar het resultaat: ze kan **mislukte** pogingen niet apart tellen en ziet het e-mailadres in de inhoud van het formulier waarschijnlijk niet, dus **geen limiet per account**. Server Actions gaan via POST naar de paginapad; een regel moet daar precies op mikken. |
| Kost                 | Te controleren per plan; voor elk klantproject apart (ADR-0004: kosten doorrekenen in de prijs).                                                                                                                                                                                                                                                                                                                                    |
| Onderhoud            | Handmatig per klant; geen zicht in de repository of reviews; wijzigingen aan beveiligingsinstellingen vragen goedkeuring (CLAUDE.md), moeilijk af te dwingen.                                                                                                                                                                                                                                                                       |
| Effect op gebruikers | Alle verkeer van één IP wordt geraakt: een kantoor of een mobiel netwerk met gedeeld IP kan elkaar blokkeren, want de regel telt alle verzoeken, niet enkel fouten. Een te strakke regel treft ook gewone gebruikers die vaak pagina's herladen.                                                                                                                                                                                    |
| Lockout-DoS          | **Middel**: een enkele kwaadwillende op een gedeeld IP raakt iedereen op dat IP, maar niet anderen.                                                                                                                                                                                                                                                                                                                                 |
| Beschermt tegen      | Gericht raden per account: nee. Credential stuffing: enkel per IP. Volume-aanvallen op de applicatie: ja.                                                                                                                                                                                                                                                                                                                           |

### Optie D: externe dienst (bv. Upstash Redis)

**Wat.** Een beheerde Redis met een standaardbibliotheek voor limieten (bv. `@upstash/ratelimit` en `@upstash/redis`).
Dezelfde regels als optie B, maar de tellers staan in Redis met een vervaltijd, dus zonder opschoning en
zonder extra databasebelasting.

**Niet geverifieerd**: de huidige prijzen, de gratis laag en de beschikbaarheid van een EU-regio bij Upstash.

| Aspect               | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voordelen            | Beproefde bibliotheek met glijdend venster; snel; verval ingebouwd; geen belasting op de database.                                                                                                                                                                                                                                                                                                                                                                |
| Nadelen              | **Nieuwe leverancier en nieuwe dependency(s)**: vraagt goedkeuring (CLAUDE.md), een verwerkersovereenkomst, controle op regio (EU) en doorgifte (opnieuw een Amerikaans bedrijf, zie #88), extra geheime sleutels en een extra storingspunt in het aanmeldpad (wat doet de applicatie als de dienst niet bereikbaar is: open laten of dicht?). Strijdig met de lijn van ADR-0002 (beperkte afhankelijkheid van leveranciers) en met de wens om weinig te beheren. |
| Kost                 | Gratis laag (niet geverifieerd), daarna betalend. Per klant een eigen instantie of gedeelde instantie met sleutelscheiding; gedeeld is in strijd met "elke klant eigen project".                                                                                                                                                                                                                                                                                  |
| Onderhoud            | Extra account, extra sleutels, extra dashboard per klant; upgrades van de bibliotheek.                                                                                                                                                                                                                                                                                                                                                                            |
| Effect op gebruikers | Zoals B.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Lockout-DoS          | Zoals B.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Beschermt tegen      | Zoals B (zelfde regels).                                                                                                                                                                                                                                                                                                                                                                                                                                          |

Voor een systeem met maximaal enkele tientallen gebruikers per klant levert D geen voordeel dat B niet ook levert; het
voordeel (snelheid, verval) speelt pas bij veel verkeer.

### Combinaties

- **B + A3 (captcha) later**: B afdekt per account en per IP. Captcha blijft beschikbaar voor het geval er een echte
  aanval op de rechtstreekse weg blijkt, omdat enkel Supabase zelf die weg kan afdekken.
- **B + C**: C als grove "veiligheidsgordel" per IP (hoge drempel) tegen volume-aanvallen, B voor de fijne regels. Enkel als
  C op ons plan goedkoop beschikbaar is; anders niet de moeite.
- **A1 (dashboardlimieten nakijken) is sowieso nodig**, ook bij B: ze zijn het tweede vangnet en moeten nagekeken
  worden op elk klantproject. Dat is een controle, geen code.

## Aanbeveling

**Optie B, met A1 als controle en A3 (captcha) als latere uitbreiding, en D niet.** Motivering:

1. B is de enige optie die zowel het IP-probleem als de ontbrekende blokkering per account oplost, met onze eigen
   kennis van het echte IP, zonder te moeten vertrouwen op een header die Supabase misschien negeert.
2. Ze past binnen de bestaande stack (ADR-0002 en ADR-0004): geen nieuwe dependency, geen nieuwe leverancier, geen
   kost per klant, alles in de repository, reviewbaar en in CI testbaar.
3. De bekende nadelen (lockout, enkel de weg via onze app) zijn te beperken: sleutel per account + IP, korte blokkering, een
   eigen teller voor "wachtwoord vergeten", en een beheerder die kan deblokkeren.
4. C en A1 doen het niet per account; D voegt kosten en een leverancier toe zonder dat dit bij onze schaal iets oplevert.
5. De restrisico's (rechtstreekse aanval op Supabase, zeer verspreide credential stuffing) worden niet door B opgelost, maar
   door de andere punten van #106: een minimumlengte van 12 tekens, controle op gelekte wachtwoorden en een tweede factor
   voor backoffice. Die horen niet in deze ADR.

Eerst na te gaan op de testomgeving (zie onderaan) voor de uitvoering begint. Daarna wordt dit een apart bouwwerk
met eigen issue en pull request.

## Wat de gebruiker te zien krijgt

- Bij blokkering (limiet bereikt, ongeacht of het adres bestaat): de bestaande melding
  `LOGIN_MESSAGES.tooManyAttempts`, "Te veel pogingen, probeer het over enkele minuten opnieuw." Ze is identiek voor
  bestaande en onbestaande accounts, en ook identiek aan de melding bij een Supabase-limiet. Geen
  resterende tijd of aantal pogingen tonen: dat helpt een aanvaller en lekt niets nuttigs voor de gebruiker.
- Bij een gewone mislukking blijft `invalidCredentials` ("Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer
  opnieuw.") zoals nu, zonder te zeggen hoeveel pogingen er nog zijn.
- "Wachtwoord vergeten": altijd het bestaande antwoord, ook bij stille weigering.
- De teksten blijven in het Nederlands in `src/lib/auth/messages.ts`.

## Deblokkeren door een beheerder

- Een blokkering vervalt vanzelf binnen 15 minuten (glijdend venster); er is geen blijvende blokkering. Dat is een
  bewuste keuze: geen blijvende lockout die enkel een beheerder kan opheffen.
- Voor wie niet wil wachten: een actie "Aanmelden deblokkeren" voor een backoffice-gebruiker bij de gebruikers- of
  technicusbeheerpagina. Ze is een Server Action met `requireRole` (backoffice), valideert de input met Zod, wist de rijen
  van dat account in `auth_attempts` en schrijft een logregel (wie, welk account, wanneer). Dat is een kleine
  UI-wijziging en wordt een apart bouwwerk (met ontwerpgoedkeuring).
- Is de enige backoffice-gebruiker zelf geblokkeerd, dan wacht die maximaal 15 minuten; een tweede
  backoffice-account is aan te raden. Handmatig rijen verwijderen in het Supabase-dashboard is niet de bedoeling
  (ADR-0002 regel 4 gaat over schemawijzigingen, maar ongereviewde ingrepen horen we te vermijden).

## Wat er gelogd wordt (en #110)

- Per mislukte of geblokkeerde poging: een gestructureerde logregel zonder wachtwoord, zonder leesbaar e-mailadres en
  zonder volledig IP-adres (alleen soort gebeurtenis, de eerste tekens van de sleutel, tijdstip). Dezelfde
  voorzichtigheid als de bestaande `console.error` in `login/actions.ts`, die enkel de soort fout logt.
- De tabel `auth_attempts` zelf is een tijdelijke teller (24 uur), **geen** auditlogboek.
- Zodra #110 (tabel `audit_events`) bestaat, schrijft de limiter daar de gebeurtenissen naartoe die achteraf
  tellen: `login_blocked` (limiet bereikt, met type: account, account + IP of IP), `login_unblocked` (door wie), en
  eventueel `login_failed` in samengevatte vorm. De keuze wat precies bewaard wordt en hoe lang volgt uit #110
  en de GDPR-afweging daar (bewaartermijn, geen persoonsgegevens in de details). Tot dan blijft het bij de logregels.

## Testen

- **Unit tests (Vitest)**: de beslislogica (`mag deze poging?`) als zuivere functie met een meegegeven klok: drempels per
  account + IP, per account en per IP; het glijdende venster; normalisatie van e-mailadressen (hoofdletters, spaties);
  het bepalen van het IP (enkel eerste `x-forwarded-for`-adres, alleen op Vercel; IPv6 naar `/64`; ontbrekende header);
  de HMAC-sleutels (zelfde invoer = zelfde sleutel; geen leesbaar adres).
- **Action-tests**: `login` roept Supabase **niet** aan als de limiet bereikt is en geeft `tooManyAttempts` (ook
  voor een onbestaand adres, met identiek resultaat); een geslaagde aanmelding wist de rijen van account + IP;
  `requestPasswordReset` geeft bij overschrijding nog altijd `{ sent: true }` en vraagt geen mail.
- **Databasetests (`pnpm test:db`)**: de tellerqueries tegen echte Postgres (venster, opschoning), en een test in de lijn
  van `rls.db.test.ts` dat RLS aan staat op `auth_attempts` en dat de publieke API niets kan lezen of schrijven.
- **End-to-end (Playwright)**: zes keer fout aanmelden met één adres wordt geblokkeerd met de Nederlandse melding; ook
  het juiste wachtwoord wordt dan geweigerd; een ander account blijft kunnen aanmelden; de melding voor een onbestaand
  adres is gelijk; "wachtwoord vergeten" blijft hetzelfde antwoord geven. Let op: de e2e-runner meldt vaak aan vanaf één
  IP (dat is ook de reden van de verhoogde limiet in `supabase/config.toml`). Tests met opzettelijk foute pogingen moeten
  eigen, unieke e-mailadressen gebruiken, en de drempels moeten ruim genoeg zijn voor de bestaande tests.
- **Controle in CI**: een guard-test (zoals `server-actions-matrix.test.ts` en `route-authorization.test.ts`) die faalt
  als een Server Action `signInWithPassword` of `resetPasswordForEmail` aanroept zonder via de limiter te lopen, zodat een
  toekomstige nieuwe aanmeldweg de limiet niet kan vergeten. De bestaande CI-stappen (lint, typecheck, unit, e2e,
  databasetests) draaien deze tests; er is geen CI-wijziging nodig.

## Wat nog gecontroleerd moet worden (voor de uitvoering)

Deze punten kon ik niet verifiëren; ze vragen toegang tot de testomgeving of tot documentatie:

1. **Vercel en `x-forwarded-for`**: op de testomgeving een verzoek sturen met een vervalste `X-Forwarded-For` en nagaan
   dat de app het echte IP van de afzender ziet (header overschreven, niet aangevuld). Welk adres staat vooraan?
2. **Supabase en de IP-limiet** (reproductie uit het auditrapport): vanaf één machine 31 keer foutief aanmelden binnen 5
   minuten, daarna vanaf een ander toestel aanmelden. Bepaalt of "iedereen geblokkeerd" of "geen rem" geldt, en of de
   huidige melding `tooManyAttempts` al voorkomt.
3. **Supabase en een meegegeven `X-Forwarded-For`** (enkel informatief, voor optie A2).
4. **Welke limieten in het dashboard** van een gehoste Supabase-instantie instelbaar zijn op het gebruikte plan, en of
   Supabase Auth Hooks (wachtwoordpoging) beschikbaar en geschikt zijn.
5. **Vercel Firewall**: beschikbaarheid, aantal regels en kost per plan (voor optie C of als gordel).
6. **Captcha** (enkel voor A3): geschikte provider, privacy en CSP-gevolgen.

## Beslissing

**Open.** Jurgen kiest tussen A, B, C, D of een combinatie. Aanbeveling: **B**, eventueel later aangevuld met captcha (A3).
Na de keuze wordt deze ADR aangepast: status "Aanvaard", datum, de gekozen optie en de definitieve drempels.

## Overwogen alternatieven

- **Optie A (enkel Supabase-instellingen)**: lost het probleem zonder captcha niet op (geen blokkering per account, IP-limiet
  telt de Vercel-server); met captcha wel de automatisering, maar niet het gericht raden, en met een extern script, een
  CSP-aanpassing en dashboardwerk per klant.
- **Optie C (Vercel Firewall)**: geen limiet per account, regels buiten de repository, plan en kost niet geverifieerd.
- **Optie D (Upstash Redis)**: nieuwe leverancier en dependency, extra storingspunt, geen voordeel op onze schaal.
- **Eigen loginsysteem of eigen wachtwoordcontrole**: uitgesloten door ADR-0002 (regel 6).
- **Progressieve wachttijd in de functie** (`sleep` tussen pogingen): kost uitvoeringstijd in een serverless functie en lost
  niets beter op dan een korte blokkering.
- **Blijvende blokkering door een beheerder**: maakt van elke aanval een lockout die handwerk vraagt.

## Gevolgen

- Positief (bij de aanbevolen optie B): één aanvaller kan niet meer iedereen blokkeren; gericht raden per account
  wordt begrensd; "wachtwoord vergeten" kan het mailquota niet meer leegmaken; alles reviewbaar en getest; geen kost
  per klant.
- Negatief / risico's:
  - een kwaadwillende kan een bekend e-mailadres tijdelijk (maximaal 15 minuten per keer) hinderen. Beperkt door de sleutel
    account + IP, maar niet volledig uit te sluiten;
  - de rechtstreekse weg naar Supabase Auth (publieke publishable key) blijft enkel door Supabase afgedekt: B, C en D helpen daar
    niet;
  - de juistheid van het IP hangt af van het gedrag van Vercel (niet geverifieerd); een fout hierin maakt de limiet per IP
    nutteloos of treft meerdere gebruikers samen;
  - er komt een nieuwe omgevingsvariabele (geheime sleutel voor de HMAC) per klant bij;
  - de teller bevat gepseudonimiseerde persoonsgegevens (IP en e-mail als HMAC) en wordt na 24 uur gewist; dit hoort in de
    privacy-documentatie (#88);
  - drempels zijn een inschatting; ze kunnen te streng blijken voor een kantoor of mobiel netwerk en moeten na ingebruikname
    bekeken worden.
- Wat agents hierdoor wel en niet mogen doen: zolang de status "Voorgesteld" is, wordt er **niets** van deze ADR gebouwd en
  worden de limieten in het dashboard niet gewijzigd. Na aanvaarding: de gekozen optie bouwen in een eigen pull request per
  onderwerp (migratie met RLS in dezelfde migratie, limiter, aanpassing van `login` en `requestPasswordReset`, aparte pull request
  voor de deblokkeeractie), met tests. Geen nieuwe dependency zonder goedkeuring (optie D, captcha-widget). Een wijziging van
  de CSP voor captcha is een beveiligingsinstelling en vraagt goedkeuring.

## Open vragen voor Jurgen

1. Welke optie (of combinatie)? Aanbeveling: B.
2. Akkoord met de startdrempels (5 per account + IP, 20 per account, 30 per IP, venster 15 minuten; "wachtwoord vergeten": 3 per
   account en 10 per IP per uur)?
3. Akkoord met een nieuwe omgevingsvariabele per klant voor de HMAC-sleutel (of liever het IP en e-mailadres 24 uur leesbaar
   bewaren, wat eenvoudiger is maar minder privacyvriendelijk)?
4. Mag er toegang komen tot de testomgeving (Vercel en Supabase) om de controlepunten hierboven na te gaan?
5. Moet de deblokkeeractie voor beheerders in dezelfde stap meekomen of later?
