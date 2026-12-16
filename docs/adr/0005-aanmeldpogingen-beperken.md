# ADR-0005: Aanmeldpogingen beperken (brute force en credential stuffing)

- **Status**: Aanvaard
- **Datum**: 2026-12-14 (voorgesteld en beslist op dezelfde dag)
- **Beslist door**: Jurgen (commentaar op PR #137, 14/12/2026)
- **Beslissing**: optie B (eigen teller in Postgres) plus de Supabase-Auth-limieten per klantproject nakijken en strak zetten; geen CAPTCHA (zie "Beslissing")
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

**Besluit (Jurgen, 14/12/2026).** Optie **B** (eigen teller in Postgres via Drizzle), aangevuld met het nakijken en
strak zetten van de Supabase-Auth-limieten per klantproject (voor de rechtstreekse weg naar de Auth-API). Geen
CAPTCHA, dat kan later nog. Geen extra geheime sleutel of omgevingsvariabele. Alle details staan onder
"Beslissing" en "Implementatie".

**Wat dit document doet.** Het legt vier manieren naast elkaar om dit op te lossen, met voor- en nadelen, kost en
risico's, en legt vast welke gekozen is. De vergelijking hieronder is het onderbouwde voorstel waarop Jurgen besliste.

**Korte vergelijking.**

| Optie                                 | Wat het is                                                                    | Extra kost                     | Nieuwe leverancier of dependency     | Dekt gericht raden per account | Dekt credential stuffing (veel accounts) | Risico dat echte gebruikers buitengesloten worden |
| ------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------ | ------------------------------------ | ------------------------------ | ---------------------------------------- | ------------------------------------------------- |
| A. Enkel Supabase-instellingen        | Limieten in het Supabase-dashboard, eventueel captcha (Turnstile of hCaptcha) | Geen (captcha zelf gratis)     | Captcha: ja (Cloudflare of hCaptcha) | Nee                            | Alleen met captcha                       | Hoog zonder captcha, laag met captcha             |
| B. Eigen teller in Postgres           | Tabel met mislukte pogingen per account en per IP; tijdelijk blokkeren        | Geen                           | Nee                                  | Ja                             | Ja (per IP), beperkt                     | Laag tot middel (te beheersen)                    |
| C. Vercel Firewall                    | Limietregels in het Vercel-dashboard                                          | Te controleren per Vercel-plan | Nee (Vercel gebruiken we al)         | Nee                            | Enkel per IP                             | Middel (gedeelde IP's)                            |
| D. Externe dienst (bv. Upstash Redis) | Aparte snelle teller buiten onze database                                     | Gratis laag, daarna betalend   | Ja                                   | Ja                             | Ja                                       | Zoals B                                           |

**Aanbeveling (gevolgd).** Optie **B** (eigen teller in Postgres, per account én per IP, met gematigde
blokkering), omdat ze het probleem aan de wortel oplost, niets nieuws vraagt en per klant niets kost. Optie A
(captcha) kan er later bovenop als blijkt dat dat nodig is.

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

- `supabase/config.toml` bevat `[auth.rate_limit]` met `sign_in_sign_ups = 1000` (lokaal verhoogd van 300, issue #115), `email_sent = 100` en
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
komt geen nieuwe infrastructuur, geen nieuwe dependency en geen nieuwe omgevingsvariabele bij: Drizzle en Postgres zijn er al.

**Ontwerp** (drempels en gegevens zoals beslist, zie "Beslissing"):

- _Tabel_: `kind` (`login` of `password_reset`), `email`, `ip`, `attempted_at`. Alleen **mislukte** pogingen
  worden bewaard (bij `login`), of alle aanvragen (bij `password_reset`). RLS staat aan in dezelfde migratie
  (ADR-0002 regel 2), zonder policies; enkel server-code via Drizzle gebruikt de tabel. Geen verwijderende of
  hernoemende migratie: nieuwe tabel.
- _Gegevens_: het e-mailadres staat **genormaliseerd** in de tabel (zonder spaties, kleine letters) en het IP-adres in
  **klare tekst** (IPv6 herleid tot het `/64`-prefix). Een HMAC met geheime sleutel is niet gekozen (geen extra
  omgevingsvariabele per klant). Een gewone hash zonder geheim is ook niet gekozen: voor IPv4-adressen (maar 2^32
  mogelijkheden) is die in seconden om te keren, en voor e-mailadressen met een woordenlijst; ze zou dus schijnveiligheid
  geven terwijl ze het deblokkeren (zoeken op e-mail) en het nalezen bij een incident bemoeilijkt. De bescherming zit in
  het kleinhouden van de gegevens: alleen die twee velden plus tijdstip en soort, enkel gevalideerde adressen
  (Zod, met lengtegrens), geen wachtwoorden, geen andere headers, RLS aan, enkel server-side, en automatische
  verwijdering na 24 uur (zie "GDPR"). Ook onbestaande adressen worden bewaard: er is geen verschil tussen bestaande en
  onbestaande accounts.
- _Regels voor `login`_ (venster van 15 minuten, daarna 15 minuten blokkering):
  1. per combinatie account + IP: na **5** mislukte pogingen geblokkeerd;
  2. per account over alle IP's samen: na **20** mislukte pogingen geblokkeerd. Zo blijft gericht raden vanaf veel adressen
     beperkt tot ongeveer 1900 pogingen per dag per account;
  3. per IP over alle accounts: na **30** mislukte pogingen geblokkeerd. Dit remt credential stuffing vanaf één adres
     en is ruim genoeg voor een kantoor met één IP.

  De blokkering duurt **15 minuten**, gerekend vanaf de mislukte poging die de drempel bereikte. Pogingen tijdens de
  blokkering worden niet bijgeschreven (anders houdt een aanvaller de blokkering eindeloos in stand en groeit de tabel).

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
  `attempted_at`); in een rustige periode blijven rijen dus tot de eerstvolgende poging staan. Geen cron-job of externe taak nodig; de tabel blijft klein. Zo blijft de tabel ook zonder
  opschoningstaak begrensd: per IP komen na de blokkering geen nieuwe rijen meer bij.
- _IP bepalen op Vercel_: uit de header `x-forwarded-for`, enkel het eerste (meest linkse) adres, en enkel als de
  applicatie echt op Vercel draait (omgevingsvariabele `VERCEL` is gezet). Volgens de Vercel-documentatie
  overschrijft Vercel die header zelf en stuurt het geen externe IP's door, juist om IP-spoofing te voorkomen
  (bronnen: https://vercel.com/guides/geo-ip-headers-geolocation-vercel-functions en
  https://vercel.com/docs/headers/request-headers; aangehaald door Jurgen in een commentaar op PR #137, door mij niet
  zelf geraadpleegd). Daardoor is de header op Vercel betrouwbaar, zolang er geen eigen proxy vóór Vercel staat; een
  "trusted proxy" bestaat enkel op Enterprise. Buiten Vercel (lokaal, CI) kan een client de header vervalsen en wordt hij
  daarom genegeerd (één gedeelde bucket). IPv6-adressen worden herleid tot hun `/64`-prefix, anders heeft een aanvaller
  met een heel `/64` eindeloos veel adressen. Ontbreekt het adres, dan geldt een gedeelde bucket. Nog te bevestigen in de
  testomgeving met een vervalste header (zie "Te verifiëren"); een unit test legt het vertrouwde gedrag vast.
- _Voor Supabase zelf_ verandert er niets: het IP van de bezoeker wordt niet doorgegeven (dus ook geen risico op
  een vertrouwde, vervalsbare header bij Supabase). De Supabase-limiet blijft een grof tweede vangnet.

| Aspect               | Beoordeling                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Voordelen            | Lost de IP-kwestie op (we kennen het echte IP zelf). Blokkering per account, per IP en gecombineerd. Alles in de repository, reviewbaar en testbaar. Geen nieuwe dependency of leverancier. Geen extra kost. Dezelfde teller beschermt ook "wachtwoord vergeten" en het mailquota.                                                                                                                                                                                  |
| Nadelen              | Extra code en een extra databasevraag per poging (enkele milliseconden; app en database zitten allebei in Frankfurt). Eigen beveiligingscode om te onderhouden en te testen (ADR-0002 raadt eigen beveiligingscode aan te beperken; hier gaat het om een teller, niet om wachtwoorden). Beschermt enkel de weg via onze app, niet de rechtstreekse weg naar Supabase.                                                                                               |
| Kost                 | Geen extra kost; een tabel met enkele honderden rijen. Per klant niets extra in te stellen in de app (wel de Supabase-limieten nakijken, zie Beslissing).                                                                                                                                                                                                                                                                                                           |
| Onderhoud            | Beperkt: drempels aanpassen in code, opschoning zit in de aanroep. Moet mee bijgehouden worden als er een nieuwe aanmeldweg bijkomt (daarvoor komt een guard-test, zie "Testen").                                                                                                                                                                                                                                                                                   |
| Effect op gebruikers | Een technicus die 5 keer fout typt, wacht 15 minuten, gerekend vanaf de poging die de drempel bereikte, en kan intussen "wachtwoord vergeten" gebruiken. Mobiele netwerken die een IP delen: de limiet per IP telt enkel mislukte pogingen en staat ruim (30 per 15 minuten).                                                                                                                                                                                       |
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

Jurgen volgde deze aanbeveling. De uitvoering is een apart bouwwerk met eigen issue en pull request (zie "Implementatie").

## Wat de gebruiker te zien krijgt

- Bij blokkering (limiet bereikt, ongeacht of het adres bestaat): de melding **"Te veel pogingen. Probeer het over
  enkele minuten opnieuw."** Dat is een kleine tekstwijziging in `LOGIN_MESSAGES.tooManyAttempts`
  (`src/lib/auth/messages.ts`; nu staat er een komma in plaats van een punt) en de bestaande tests die die tekst
  controleren gaan mee. De melding is identiek voor bestaande en onbestaande accounts, en ook identiek aan de melding
  bij een Supabase-limiet. Geen resterende tijd of aantal pogingen tonen: dat helpt een aanvaller en lekt niets nuttigs
  voor de gebruiker.
- Bij een gewone mislukking blijft `invalidCredentials` ("Dit e-mailadres en wachtwoord passen niet bij elkaar. Probeer
  opnieuw.") zoals nu, zonder te zeggen hoeveel pogingen er nog zijn.
- "Wachtwoord vergeten": altijd het bestaande antwoord, ook bij stille weigering.
- De teksten blijven in het Nederlands in `src/lib/auth/messages.ts`.

## Deblokkeren door een beheerder

- Een blokkering vervalt vanzelf na 15 minuten; er is geen blijvende blokkering. Dat is een bewuste keuze: geen
  lockout die enkel een beheerder kan opheffen.
- **In de eerste versie komt een deblokkeerknop voor backoffice** (beslist door Jurgen): een Server Action met
  `requireRole` (backoffice), input gevalideerd met Zod (het id van een bestaand profiel, K10), die enkel de mislukte aanmeldpogingen (`kind = login`) van dat account, van alle IP's, in `auth_attempts` opheft (rijen markeren, niet wissen: zie "Aanvulling bij het ontwerp", #144; de teller voor "wachtwoord vergeten" blijft; beslist door Jurgen, 15/12/2026, commentaar op PR #143) en een logregel schrijft (wie, welk account, wanneer). Het ontwerp (goedgekeurd door het mergen van PR #138):
  `docs/design/taakplanning.md`, BT-21 en BT-22 (PR #138). Blokkeringen per IP zijn niet zichtbaar en niet op te heffen (K11).
- Is de enige backoffice-gebruiker zelf geblokkeerd, dan wacht die maximaal 15 minuten; een tweede
  backoffice-account is aan te raden. Handmatig rijen verwijderen in het Supabase-dashboard is niet de bedoeling:
  ongereviewde ingrepen horen we te vermijden.

## Wat er gelogd wordt (en #110)

- Per mislukte of geblokkeerde poging: een gestructureerde logregel zonder wachtwoord, zonder e-mailadres en
  zonder IP-adres (alleen soort gebeurtenis, welke regel de blokkering veroorzaakte, tijdstip). Dezelfde
  voorzichtigheid als de bestaande `console.error` in `login/actions.ts`, die enkel de soort fout logt.
- De tabel `auth_attempts` zelf is een tijdelijke teller (24 uur), **geen** auditlogboek.
- Zodra #110 (tabel `audit_events`) bestaat, schrijft de limiter daar de gebeurtenissen naartoe die achteraf
  tellen: `login_blocked` (limiet bereikt, met type: account, account + IP of IP), `login_unblocked` (door wie), en
  eventueel `login_failed` in samengevatte vorm. De keuze wat precies bewaard wordt en hoe lang volgt uit #110
  en de GDPR-afweging daar (bewaartermijn, geen persoonsgegevens in de details). Tot dan blijft het bij de logregels.

## Testen

- **Unit tests (Vitest)**: de beslislogica (`mag deze poging?`) als zuivere functie met een meegegeven klok: drempels per
  account + IP, per account en per IP; het venster van 15 minuten en de blokkering van 15 minuten vanaf de poging die de drempel bereikte; normalisatie van e-mailadressen (hoofdletters, spaties);
  het bepalen van het IP (enkel eerste `x-forwarded-for`-adres, alleen op Vercel; IPv6 naar `/64`; ontbrekende header);
  de normalisatie die de tellersleutel bepaalt (`Jan@Voorbeeld.be ` en `jan@voorbeeld.be` tellen samen).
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

## Te verifiëren

**Bevestigd door documentatie** (door Jurgen aangehaald; ik heb de pagina's zelf niet kunnen openen):

- Vercel overschrijft `X-Forwarded-For` en stuurt geen externe IP's door om spoofing te voorkomen; een "trusted proxy"
  is enkel op Enterprise (bronnen: https://vercel.com/guides/geo-ip-headers-geolocation-vercel-functions en
  https://vercel.com/docs/headers/request-headers). Het IP uit `x-forwarded-for` is dus betrouwbaar op Vercel, zolang er
  geen eigen proxy of CDN vóór Vercel staat.

**Nog te bevestigen in de testomgeving** (toegang tot de online omgeving nodig; niet voor het bouwen, wel voor de
oplevering):

1. **Vercel en `x-forwarded-for`**: een verzoek sturen met een vervalste `X-Forwarded-For` en nagaan dat de app het
   echte IP van de afzender ziet (niet het vervalste, niet een lijst) en of het eerste adres dat van de bezoeker is. Ook
   het formaat van IPv6-adressen nakijken.
2. **Supabase en de IP-limiet** (reproductie uit het auditrapport): vanaf één machine 31 keer foutief aanmelden binnen 5
   minuten, daarna vanaf een ander toestel aanmelden. Bepaalt of de Supabase-limiet nu per server of per aanvaller telt.
3. **Welke limieten in het dashboard** van een gehoste Supabase-instantie instelbaar zijn op het gebruikte plan (bepaalt
   de waarden in de checklist), en of Supabase Auth Hooks (wachtwoordpoging) beschikbaar zijn.
4. **Timing van aanmelden** voor een onbestaand adres tegenover een fout wachtwoord (meten, niet gokken).
5. Niet meer nodig door de keuze: Vercel Firewall (C), Upstash (D), captcha (A3).

## Beslissing

**Beslist door Jurgen op 14/12/2026 (commentaar op PR #137):**

1. **Optie B**: eigen teller in Postgres via Drizzle (per account + IP, per account, per IP), in de Server Actions
   `login` en `requestPasswordReset`.
2. **Supabase-Auth-limieten per klantproject nakijken en strak zetten**, voor de rechtstreekse weg naar de Auth-API
   (die B niet afdekt). Dit wordt een punt op de nieuwe-klant-checklist, bij "Een echt Supabase-project" in de README
   (bestaand): aanmeldlimiet, tokencontroles en mails per uur niet hoger dan de standaard, en nakijken welke
   instellingen het plan toelaat. De precieze waarden volgen uit wat het dashboard toelaat (zie "Te verifiëren", punt 3).
3. **Geen CAPTCHA** (kan later alsnog).
4. **Drempels** (binnen 15 minuten): **5** mislukte pogingen per account + IP, **20** per account, **30** per IP. Daarna
   **15 minuten** blokkering.
5. **Melding** bij blokkering: "Te veel pogingen. Probeer het over enkele minuten opnieuw." (zelfde voor elk adres).
6. **Deblokkeerknop voor backoffice** in de eerste versie. Ze heft enkel de mislukte aanmeldpogingen (`kind = login`) van het account op, alle IP's (rijen markeren met `cleared_at`, #144); de teller voor "wachtwoord vergeten" blijft (beslist door Jurgen, 15/12/2026).
7. **Geen HMAC-sleutel en geen nieuwe omgevingsvariabele.** Gegevens in de tellertabel minimaal houden en na 24 uur
   verwijderen (zie "GDPR").
8. **Opheffen** gebeurt op basis van het id van een bestaand profiel (K10); blokkeringen per IP zijn niet zichtbaar en
   niet op te heffen (K11); opheffen raakt enkel `kind = login` (beslist door Jurgen, 15/12/2026) en markeert de rijen (`cleared_at`) in plaats van ze te wissen (#144). Het ontwerp staat in `docs/design/taakplanning.md` (BT-21 en BT-22, PR #138).
9. **Een geslaagd nieuw wachtwoord via "Wachtwoord vergeten" markeert de mislukte aanmeldpogingen van dat account (`cleared_at`)**: ze tellen niet meer voor de account-regels, wel nog voor de IP-regel (K11, #144) (K12; zie
   onder "Aanvulling bij het ontwerp"), niet de pogingen per IP.
10. **"Uitnodiging opnieuw versturen"** valt buiten de teller van wachtwoord-vergeten (V-A2; zie onder).
11. "Wachtwoord vergeten": per account maximaal 3 aanvragen per uur en per IP maximaal 10 per uur; daarboven stil geen
    mail, antwoord blijft `{ sent: true }` (voorstel uit de ADR, door Jurgen niet gewijzigd).

## Aanvulling bij het ontwerp (beslissingen Jurgen, 14/12/2026, PR #138)

- **K12, opheffen na een nieuw wachtwoord.** Kiest iemand met succes een nieuw wachtwoord na een herstellink
  (`setPassword` in modus `reset-pending`, nadat `updateUser` slaagde), dan worden de mislukte **aanmeldpogingen** van dat account
  opgeheven (`kind = login`, alle IP's van dat adres; rijen markeren, zie K11 en #144). Reden: wie zich net via de mail heeft geïdentificeerd, hoeft niet nog
  15 minuten op een blokkering te wachten. De rijen per IP (andere accounts van hetzelfde IP) blijven staan, en de teller
  van aanvragen voor wachtwoord-vergeten (`kind = password_reset`) ook. Bij een uitnodiging (`password-pending`) is er niets te markeren
  en niets te doen.
- **V-A2, "Uitnodiging opnieuw versturen".** `resendInvite` (`src/app/(backoffice)/technicians/actions.ts`) wordt door een
  **aangemelde backoffice-gebruiker** uitgevoerd en roept `resetPasswordForEmail` aan. Die aanroep valt buiten de teller van
  wachtwoord-vergeten: de actie is al beschermd door `requireRole` en het mailquota van Supabase blijft gelden (de bestaande
  melding `tooManyMails`). De CI-guardtest (zie Implementatie) moet die ene aanroep daarom met een motivatie in een
  expliciete uitzonderingenlijst toelaten; elke andere aanroep van `resetPasswordForEmail` of `signInWithPassword` moet via de
  limiter lopen.
- **V-A3, duur van de blokkering.** De blokkering duurt **15 minuten vanaf de mislukte poging die de drempel bereikte**. Dat
  is de enige regel; er is geen "wachten tot de oudste poging uit het venster valt". Het telvenster (laatste 15 minuten)
  bepaalt enkel of de drempel bereikt is; daarna telt de blokkering vanaf dat moment.
- **K10, opheffen op id van een bestaand profiel.** De deblokkeeractie krijgt het id van een bestaand profiel (uit het
  scherm), zoekt daarmee het e-mailadres op en markeert de rijen van dat account (`cleared_at`): ze tellen niet meer voor de account-regels, wel nog voor de IP-regel (K11, #144). Een vrij ingetypt e-mailadres wordt niet
  aanvaard: zo is de knop geen manier om te testen welke adressen bestaan.
- **K11, blokkeringen per IP.** Een blokkering per IP is niet zichtbaar in het scherm en niet op te heffen door een
  beheerder (het IP is niet aan een profiel gekoppeld); ze vervalt na 15 minuten.
- **Opheffen markeert, het wist niet (aanvulling bij K11 en K12, issue #144).** Een blokkering per IP wordt herberekend uit de
  rijen van dat IP. Zouden we bij opheffen de rijen van het account wissen, dan kon het opheffen van een accountblokkering
  (backoffice, of een nieuw wachtwoord via K12) ook een IP-blokkering beëindigen waaraan dat account meetelde: 5 pogingen op
  Kevin en 25 op andere adressen vanaf één IP geven een blokkering van dat IP; Kevin opheffen liet dan 25 rijen over en het IP
  was weer vrij, in strijd met K11. Daarom krijgen opgeheven rijen een tijdstip in de kolom `cleared_at` (nullable; migratie
  `0007_auth_attempts_cleared_at`, enkel een kolom bij, niets verwijderd of hernoemd). Rijen met `cleared_at` tellen **niet** meer
  mee voor de regels per account en per account + IP (en dus ook niet voor het label in het backoffice-scherm), maar **wel** nog
  voor de regel per IP. Nieuwe mislukte pogingen van het account tellen vanaf nul. De rijen verdwijnen zoals alle andere na
  24 uur. Een gelukte aanmelding wist de rijen van account + IP zoals voorheen (de aanmelder heeft dan het juiste wachtwoord
  bewezen).
- **Ontwerp.** `docs/design/taakplanning.md`, BT-21 en BT-22 (PR #138; de tekst staat pas op `main` na het mergen van die PR).
  K9: ook backoffice-collega's kunnen gedeblokkeerd worden, via het blok "Kantoor".

## GDPR-overweging

- **Wat wordt bewaard**: e-mailadres (genormaliseerd) en IP-adres in klare tekst, tijdstip en soort poging. Het IP-adres
  en het e-mailadres zijn persoonsgegevens, ook als het adres onbestaand is of een tikfout bevat (het adres van iemand
  anders kan zo terechtkomen).
- **Waarom**: beveiliging van de dienst (brute force tegengaan). Gerechtvaardigd belang van de klant als
  verwerkingsverantwoordelijke; Elmija is verwerker.
- **Minimaal houden**: enkel die velden; geen wachtwoorden, geen user agent, geen volledige headers; enkel adressen die de
  Zod-validatie doorstaan; geen koppeling met een gebruikersprofiel. Mislukte pogingen worden bewaard, geblokkeerde niet.
  Een gelukte aanmelding wist de rijen van account + IP.
- **Bewaartermijn**: rijen ouder dan 24 uur worden verwijderd bij de eerstvolgende poging (aanmelden of wachtwoord vergeten) daarna. In een rustige periode, zonder pogingen, blijven rijen dus langer dan 24 uur staan; er is bewust geen geplande opschoning (een cron-job of externe taak is extra infrastructuur; bij een klant met bezwaar kan die later bijkomen). De blokkering zelf is 15 minuten vanaf de poging die de drempel bereikte;
  de rest is speling.
- **Toegang**: RLS staat aan op de tabel zonder policies; lezen en schrijven enkel server-side via Drizzle. Niet
  zichtbaar voor technici of de publieke API. Backoffice ziet de rijen niet; enkel de deblokkeeractie markeert ze als opgeheven.
- **Locatie**: in de eigen Supabase-database van de klant, EU-regio Frankfurt (ADR-0002).
- **Pseudonimisering**: bewust niet toegepast. Een hash zonder geheim voor IP's voegt weinig toe (zie het ontwerp bij optie B),
  en een geheim vraagt een extra omgevingsvariabele per klant, wat Jurgen niet wil. De korte bewaartermijn en de
  toegangsbeperking zijn de bescherming.
- Op te nemen in de privacy-documentatie van elke klant (#88): doel, gegevens, bewaartermijn (verwijderd bij de eerstvolgende poging na 24 uur, dus in een rustige periode soms langer).

## Implementatie

Eén of meer aparte pull requests, in deze volgorde (elk met eigen issue, zie CLAUDE.md):

1. **Migratie en schema** (Drizzle): tabel `auth_attempts` (`id`, `kind`, `email`, `ip`, `attempted_at`) met indexen op
   (`email`, `attempted_at`), (`ip`, `attempted_at`) en `attempted_at`. **`ENABLE ROW LEVEL SECURITY` in dezelfde migratie**,
   geen policies (ADR-0002). Enkel een nieuwe tabel, geen verwijderende of hernoemende wijziging. Een databasetest in de
   lijn van `rls.db.test.ts`.
2. **Teller-module** (bv. `src/lib/auth/attempt-limiter.ts`, `server-only`): een zuivere beslisfunctie met meegegeven klok
   en drempels als constanten; IP bepalen uit `x-forwarded-for` (eerste adres, enkel als `VERCEL` gezet, IPv6 naar `/64`,
   gedeelde bucket als het ontbreekt); e-mail normaliseren; functies `checkLoginAllowed`, `recordFailedLogin`,
   `clearLoginAttempts`, `checkPasswordResetAllowed` en de opschoning (`DELETE` van rijen ouder dan 24 uur).
3. **`login` aanpassen**: na de Zod-validatie eerst de limiet controleren (bij blokkering Supabase niet aanroepen en
   `tooManyAttempts` teruggeven), dan aanmelden; bij een mislukking de poging noteren (ook voor onbestaande adressen en voor
   uitgeschakelde accounts), bij succes de rijen van account + IP wissen. De tekst van `tooManyAttempts` aanpassen naar
   "Te veel pogingen. Probeer het over enkele minuten opnieuw." en de bestaande tests meenemen.
4. **`requestPasswordReset` aanpassen**: de limiet in de `after()`-taak toepassen (dus zonder tijdsverschil in het antwoord);
   bij overschrijding stil geen mail vragen. Antwoord blijft `{ sent: true }`. `setPassword` (modus reset) markeert na een gelukte
   wijziging de mislukte aanmeldpogingen van dat account (`cleared_at`): ze tellen niet meer voor de account-regels, wel voor de IP-regel (K12, K11, #144). `resendInvite` blijft buiten de teller (V-A2).
5. **Deblokkeeractie en scherm**: eerst een ontwerp (designer, goedkeuring Jurgen); dan een Server Action met `requireRole`
   backoffice, Zod (id van een bestaand profiel, K10), opheffen (markeren) van de rijen van dat account en een logregel; geen scherm of actie voor IP-blokkeringen (K11); een knop in het backoffice-scherm. Opnemen in
   de autorisatietests (`server-actions-matrix.test.ts`, `route-authorization.test.ts`).
6. **Logging**: gestructureerde logregels zonder e-mail en IP; later de koppeling met `audit_events` (#110).
7. **Checklist nieuw klantproject** in de README: de Supabase-Auth-limieten nakijken en strak zetten (waarden na "Te
   verifiëren", punt 3).
8. **Tests**:
   - _unit_ (Vitest): beslisfunctie (drempels, venster, 15 minuten blokkering, geen bijschrijven tijdens blokkering), IP-bepaling,
     e-mailnormalisatie;
   - _action_: `login` roept Supabase niet aan bij blokkering, identiek resultaat voor bestaand en onbestaand adres,
     wissen bij succes; `requestPasswordReset` antwoordt altijd `{ sent: true }`; `setPassword` (reset) heft de aanmeldpogingen van dat account op maar laat ze meetellen voor het IP, en bij een uitnodiging verandert er niets (K12);
   - _database_ (`pnpm test:db`): tellerqueries, opschoning, RLS aan, deblokkeren;
   - _end-to-end_ (Playwright): zes keer fout aanmelden wordt geblokkeerd, ook het juiste wachtwoord wordt dan geweigerd,
     een ander account blijft werken, deblokkeren door backoffice; testen met opzettelijk foute pogingen gebruiken eigen
     e-mailadressen (de runner meldt vaak aan vanaf één IP, zie `supabase/config.toml`);
   - _CI_: een guard-test die faalt als een Server Action `signInWithPassword` of `resetPasswordForEmail` aanroept zonder
     via de limiter te lopen. De aanroep in `resendInvite` staat in een expliciete uitzonderingenlijst met motivatie (V-A2). Er is geen CI-wijziging nodig; de bestaande stappen (lint, typecheck, unit, databasetests, e2e)
     draaien de tests. Daarna `pnpm lint`, `pnpm typecheck` en `pnpm test`.
9. **Niet nu**: captcha, MFA, minimumlengte en controle op gelekte wachtwoorden (andere punten van #106).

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
- **Sleutels als HMAC met geheim, of als gewone hash**: HMAC vraagt een extra omgevingsvariabele per klant (door Jurgen
  geweigerd); een hash zonder geheim is voor IP's en e-mailadressen makkelijk om te keren en geeft schijnveiligheid.
- **CAPTCHA (A3)**: voorlopig niet; kan later bij een echte aanval op de rechtstreekse weg.

## Gevolgen

- Positief: één aanvaller kan niet meer iedereen blokkeren; gericht raden per account
  wordt begrensd; "wachtwoord vergeten" kan het mailquota niet meer leegmaken; alles reviewbaar en getest; geen kost
  per klant.
- Negatief / risico's:
  - een kwaadwillende kan een bekend e-mailadres tijdelijk (maximaal 15 minuten per keer) hinderen. Beperkt door de sleutel
    account + IP, maar niet volledig uit te sluiten;
  - de rechtstreekse weg naar Supabase Auth (publieke publishable key) blijft enkel door Supabase afgedekt: B, C en D helpen daar
    niet;
  - de juistheid van het IP hangt af van het gedrag van Vercel (niet geverifieerd); een fout hierin maakt de limiet per IP
    nutteloos of treft meerdere gebruikers samen;
  - de teller bevat persoonsgegevens in klare tekst (IP en e-mail), beperkt tot 24 uur, verwijderd bij de eerstvolgende poging daarna; dit hoort in de privacy-documentatie
    (#88), zie "GDPR-overweging";
  - een database met veel mislukte pogingen in korte tijd kost extra queries per aanmelding (enkele milliseconden);
  - drempels zijn een inschatting; ze kunnen te streng blijken voor een kantoor of mobiel netwerk en moeten na ingebruikname
    bekeken worden.
- Wat agents hierdoor wel en niet mogen doen: de implementatie bouwen volgens "Implementatie", in aparte pull
  requests per onderwerp (migratie met RLS in dezelfde migratie, limiter, `login` en `requestPasswordReset`, deblokkeeractie
  na ontwerpgoedkeuring), met tests. Geen nieuwe dependency en geen nieuwe omgevingsvariabele zonder goedkeuring. De
  Supabase-limieten in het dashboard van een klant worden niet door agents gewijzigd: dat gebeurt met Jurgen, via de
  checklist.

## Open punten

1. Toegang tot de testomgeving (Vercel en Supabase) om de punten onder "Te verifiëren" na te gaan.
2. Ontwerp van het deblokkeerscherm (designer, goedkeuring Jurgen).
3. De precieze Supabase-limietwaarden per klantproject, zodra duidelijk is wat het plan toelaat.
