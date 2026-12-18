# ADR-0003: `tasks.updated_at` wordt door een databasetrigger gezet

- **Status**: Aanvaard, beslist door Jurgen 25/11/2026
- **Datum**: 2026-11-25
- **Beslist door**: Jurgen

## Context

Het bewerkformulier van een taak (BT-10) beschermt tegen verloren updates: het formulier draagt de `updated_at` van de taak mee en `updateTask` bewaart enkel als die nog dezelfde is. Dat werkt alleen als **elke** schrijver van een taak `updated_at` verandert (oppikken, terugzetten, afmelden, annuleren, factureren, uren corrigeren, en alles wat later komt). Drizzle zet het via `$onUpdate`, maar een raw-SQL-update, een script of een migratie doet dat niet. Een vergeten schrijver zou een stille fout geven: een bewerking die een andere wijziging overschrijft (GitHub-issue #70).

## Beslissing

Een `BEFORE UPDATE`-trigger op `tasks` zet `updated_at` op `greatest(clock_timestamp(), oude updated_at + 1 microseconde)`. De waarde komt altijd van de databaseklok, een expliciet meegegeven `updated_at` wordt overschreven, en ze stijgt strikt per rij. Ingevoerd met een Drizzle-migratie (`0005_tasks_updated_at_trigger`) die enkel een functie en een trigger toevoegt.

## Overwogen alternatieven

- Elke Server Action laat `updated_at` zetten (Drizzle `$onUpdate`): niets dwingt het af voor raw SQL of een nieuwe schrijver.
- Een aparte versiekolom (teller): een extra kolom en dezelfde afhankelijkheid van schrijvers, zonder voordeel boven een trigger.
- `FOR UPDATE` zonder versie: beschermt enkel tijdens de transactie, niet tussen het openen van het formulier en het bewaren.

## Gevolgen

- Positief: de versiecontrole van BT-10 geldt voor elke schrijver, nu en later; geen vergeten `updated_at`.
- Negatief / risico's: logica in de database naast de code (eenvoudig en getest); ook een update die niets wijzigt verandert de versie.
- Wat agents hierdoor wel en niet mogen doen: `updated_at` hoeft in een update niet meer gezet te worden (en heeft geen effect). Een databasetest bewijst het gedrag. Het verwijderen of omzeilen van de trigger vraagt een nieuwe ADR.

## Aanvulling: dezelfde bescherming voor klanten (17/12/2026)

- **Status van de aanvulling**: Aanvaard, beslist door Jurgen 17/12/2026
- **Issue**: #73 (uit BT-18)

### Context

Bij het bewerken van een klant (B6) won de laatste bewaring: bewerkten twee mensen dezelfde klant tegelijk, dan overschreef de tweede het werk van de eerste zonder melding. Het ontwerp vroeg hier geen conflictafhandeling. Het risico is laag voor een KMO van 0 tot 20 werknemers, maar de oplossing bestaat al voor taken. Jurgen besliste op 17/12/2026 dat klanten dezelfde beveiliging krijgen.

### Beslissing

- Een `BEFORE UPDATE`-trigger `customers_set_updated_at` op `customers` doet exact wat `tasks_set_updated_at` doet: `updated_at` wordt `greatest(clock_timestamp(), oude updated_at + 1 microseconde)`, ook bij raw SQL en ook als de schrijver zelf een waarde meegeeft. Migratie `0010_customers_updated_at_trigger` voegt enkel een functie en een trigger toe; de kolom `customers.updated_at` bestond al, er wordt niets verwijderd of hernoemd en Row Level Security blijft aan.
- Het bewerkformulier van een klant draagt de `updated_at` mee waarmee het geopend werd (`version`, hetzelfde vaste UTC-formaat met microseconden als bij taken). `updateCustomer` leest de klant met `FOR UPDATE`, vergelijkt de versie in de database en bewaart enkel met een voorwaardelijke update (`WHERE id AND updated_at = versie`). Verschilt de versie, dan wordt niets bewaard.
- Melding aan de gebruiker, gelijk aan die bij taken: "Deze klant is intussen gewijzigd. Bekijk de klant opnieuw." met de knop **Pagina herladen**. Wat getypt werd blijft in het formulier staan tot de pagina herladen wordt. Een formulier zonder geldige versie wordt als een gewijzigde klant behandeld.
- Het auditlogboek (ADR-0007) blijft ongewijzigd: `customer_updated` wordt in dezelfde transactie geschreven, enkel bij een bewaring die gebeurde. Een geweigerde bewaring wordt, zoals bij taken, niet gelogd.
- `createCustomer` heeft geen versie nodig (een nieuwe klant bestaat nog niet) en een klant die `createTask` of `updateTask` aanmaakt is een insert, waar de trigger niet op reageert.

### Overwogen alternatieven

- Laatste bewaring laten winnen (de situatie tot nu): stil verlies van werk bij gelijktijdig bewerken; laag risico maar zonder reden aanvaard nu de oplossing bestaat.
- Een aparte versiekolom of een tijdelijke vergrendeling van het formulier: meer onderdelen zonder voordeel boven de aanpak van taken (zie de alternatieven hierboven).

### Gevolgen

- Positief: één mechanisme voor taken en klanten; geen vergeten `updated_at` bij een nieuwe schrijver van `customers`.
- Negatief / risico's: een tweede trigger om te onderhouden; een update die niets wijzigt verandert ook de versie van de klant; een collega die net bewaard heeft, zorgt dat jouw formulier eenmaal herladen moet worden.
- Wat agents hierdoor wel en niet mogen doen: `updated_at` hoeft in een update van `customers` niet gezet te worden (en heeft geen effect). Een databasetest bewijst het gedrag. Het verwijderen of omzeilen van de trigger vraagt een nieuwe ADR.
