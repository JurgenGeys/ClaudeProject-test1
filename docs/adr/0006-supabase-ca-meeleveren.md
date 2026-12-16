# ADR-0006: Het Supabase CA-certificaat meeleveren voor de databaseverbinding (verify-full)

- **Status**: Voorgesteld
- **Datum**: 2026-12-16
- **Beslist door**: Jurgen (door de pull request te mergen)
- **Issue**: #112 (vervolg op #105; bevinding H1 uit `docs/quality/security-assessment-2026-12.md`)
- **Vult aan**: ADR-0002 (database en authenticatie)

## Context

Sinds #105 is elke verbinding met een niet-lokale database versleuteld, maar met `sslmode=require` controleert de
driver (postgres.js) het servercertificaat niet: wie het verkeer tussen Vercel en Supabase kan onderscheppen,
kan zich als de database voordoen (man-in-the-middle) en het databasewachtwoord en alle gegevens meelezen.
Controleren (`verify-full`) kan alleen met het eigen CA-certificaat van Supabase ("Supabase Root 2021 CA",
bestand `prod-ca-2021.crt` uit het dashboard, Database Settings, SSL Configuration). Dat zit niet in de
standaard Node-truststore (gekende fout `SELF_SIGNED_CERT_IN_CHAIN`).

Randvoorwaarden: het certificaat is publiek (geen geheim); de app draait op Vercel (serverless: een bestand lezen
tijdens het draaien kan falen, want niet elk bestand komt in de functiebundel); er mogen geen nieuwe
dependencies of omgevingsvariabelen bijkomen; de lokale en CI-database (`127.0.0.1`) blijft zonder TLS werken.

## Beslissing

Het CA-certificaat staat als tekstconstante in de code (`src/db/supabase-ca.ts`) en wordt voor elke niet-lokale
database doorgegeven als `ssl: { ca, rejectUnauthorized: true }`, in de app, het seed-script en drizzle-kit.
De driver controleert dan de keten naar die CA en de servernaam (verify-full). `sslmode` in `DATABASE_URL` mag
ontbreken of `require` zijn: dat betekent nu ook volledige controle, zodat bestaande connection strings
ongewijzigd blijven. Een zwakkere stand bestaat niet: `disable`, `allow`, `prefer` en `sslrootcert` in de URL
worden geweigerd. Mislukt de controle, dan faalt de verbinding met een duidelijke melding en gebeurt er nooit een
terugval op minder controle.

## Overwogen alternatieven

- **Het `.crt`-bestand lezen tijdens het draaien** (`sslrootcert=<pad>` of `fs.readFileSync`): kan falen in een
  serverless functie als het bestand niet in de bundel zit. Niet gekozen.
- **Het certificaat in een omgevingsvariabele**: elke omgeving (Vercel, GitHub, lokaal) moet dan wijzigen, en een
  vergeten of foutieve waarde valt pas bij gebruik op. Een publiek certificaat hoort bij de code, en dan is het
  gereviewd en getest (vingerafdruk). Niet gekozen.
- **`sslmode=require` houden**: versleuteld maar niet gecontroleerd; de bevinding H1 blijft deels open.
- **`sslrootcert=system`** (Node-truststore): werkt niet, want de CA van Supabase staat daar niet in.

## Gevolgen

- Positief: een onderschepper kan zich niet meer als de database voordoen; geen wijziging nodig in Vercel of
  GitHub; het certificaat zit gegarandeerd in de bundel; een unit-test controleert de SHA-256-vingerafdruk
  (`80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`) en een
  handshake-test bewijst dat een certificaat voor een andere servernaam of van een andere CA geweigerd wordt.
- Negatief / risico's:
  - De app vertrouwt enkel deze ene CA. Een database die niet bij Supabase staat, werkt niet meer (bedoeld: elke
    klant heeft een eigen Supabase-project, ADR-0002).
  - **Niet geverifieerd:** welk certificaat de Supabase **session pooler (5432)** en **transaction pooler (6543)**
    precies tonen, en of de servernaam erop overeenkomt met de poolerhost. Uit de Supabase-documentatie volgt dat
    `prod-ca-2021.crt` de CA van de databaseverbindingen is; de poolers zijn niet los beproefd, want vanuit de
    ontwikkelomgeving is er geen netwerktoegang tot Supabase. Als een pooler een ander certificaat toont, faalt de
    verbinding (met `SELF_SIGNED_CERT_IN_CHAIN` of `ERR_TLS_CERT_ALTNAME_INVALID`, uitgelegd in de README) en
    moet dit ADR worden herzien; er is bewust geen schakelaar om de controle uit te zetten.
  - **CA-wissel door Supabase.** Het certificaat verloopt op 26 april 2031. Wisselt Supabase eerder of dan van CA,
    dan weigert de app de verbinding tot het nieuwe certificaat in `src/db/supabase-ca.ts` staat (een kleine
    pull request: nieuw certificaat uit het dashboard, vingerafdruk in de test bijwerken, desnoods beide CA's tegelijk
    in `ca` zetten tijdens de overgang). Voorstel: een opvolgissue "Supabase CA vernieuwen" met vervaldatum
    **26/10/2030** (6 maanden vooraf), en een kalendermelding bij Jurgen op dezelfde datum. Controleer ook bij elke
    nieuwe klant of het dashboard nog dezelfde vingerafdruk toont.
- Wat agents hierdoor wel en niet mogen doen: het certificaat enkel vervangen via een pull request met een
  gecontroleerde vingerafdruk (door Jurgen uit het dashboard bevestigd); nooit de controle versoepelen
  (`rejectUnauthorized: false`, `checkServerIdentity` overschrijven, `NODE_TLS_REJECT_UNAUTHORIZED=0`, `sslrootcert`).
