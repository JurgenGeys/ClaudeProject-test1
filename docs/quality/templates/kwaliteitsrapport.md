# Kwaliteitsrapport <project>, <maand jjjj>

<!--
Sjabloon voor de skill `quality-report`. Kopieer naar `docs/quality/quality-report-<jjjj-mm>.md`.
Geen bewijs, geen vinkje: elk punt noemt bestand, test, CI-run of proef die je zelf zag.
-->

|               |                                           |
| ------------- | ----------------------------------------- |
| **Project**   | <naam>                                    |
| **Versie**    | `main` op commit `<hash>`                 |
| **Datum**     | <dd maand jjjj>                           |
| **Opgesteld** | <agent/persoon>                           |
| **Doel**      | <bv. eerste klantlevering, grote release> |

## 1. Conclusie (voor een niet-programmeur)

<Wat is aantoonbaar in orde, wat niet, en is het klaar om te leveren? De beslissing is van Jurgen.>

## 2. Controles

| Controle                                                   | Resultaat | Bewijs (link naar run of commando) | Draaide lokaal? |
| ---------------------------------------------------------- | --------- | ---------------------------------- | --------------- |
| `pnpm lint`                                                |           |                                    |                 |
| `pnpm typecheck`                                           |           |                                    |                 |
| `pnpm test` (aantal tests)                                 |           |                                    |                 |
| `pnpm test:coverage` (statements/branches/functions/lines) |           |                                    |                 |
| Lint, typecheck, unit tests, audit (CI)                    |           |                                    |                 |
| End-to-end tests (CI)                                      |           |                                    |                 |
| Security scan (Semgrep) (CI)                               |           |                                    |                 |
| Secret scan (gitleaks) (CI)                                |           |                                    |                 |
| Database tests (CI)                                        |           |                                    |                 |
| OWASP ZAP passive scan (CI)                                |           |                                    |                 |

Verplichte controles in de ruleset van `main`: <alle zes aanwezig? bevestigd door wie en wanneer>.

## 3. Traceerbaarheid: eis, test, CI-bewijs

| Eis (US-xx AC-n of beveiligingseis) | Bouwtaak | Test (bestand, naam) | Soort (unit/db/e2e/axe) | CI-bewijs (job, run) | Kan de test falen? (hoe bewezen) | Status |
| ----------------------------------- | -------- | -------------------- | ----------------------- | -------------------- | -------------------------------- | ------ |

Elke Must-story, elk acceptatiecriterium (per id) en elke beveiligingseis staat hier. Een eis zonder test is een open punt (sectie 8).

**Dekking van de acceptatiecriteria** (uit `node scripts/ci/check-ac-coverage.mts`, commit `<hash>`):

| Prioriteit | Criteria | Met test | Zonder test | Waarvan in de baseline (issue) |
| ---------- | -------- | -------- | ----------- | ------------------------------ |
| Must       |          |          |             |                                |
| Should     |          |          |             | n.v.t. (enkel gerapporteerd)   |
| Could      |          |          |             | n.v.t. (enkel gerapporteerd)   |

## 4. Beveiliging

- Laatste beveiligingsaudit: <verwijzing, datum, commit>.
- Bevindingen: <aantal per ernst, open en opgelost>.

| Code | Titel | Ernst | Issue | Status | PR  |
| ---- | ----- | ----- | ----- | ------ | --- |

## 5. Toegankelijkheid (axe, WCAG 2.1 A/AA)

| Scherm | Staten (normaal, fout, leeg, dialoog) | Laptop | Gsm | Test |
| ------ | ------------------------------------- | ------ | --- | ---- |

## 6. Dekking en drempels

| Meting | Waarde | Drempel (`vitest.config.mts`) |
| ------ | ------ | ----------------------------- |

Drempels gaan omhoog als de dekking stijgt en worden nooit verlaagd om een build te laten slagen.

### Onderhoudbaarheid (SonarQube Cloud, informatief)

Bron: <link naar het SonarQube-dashboard of de API-aanroep>, gemeten op <dd maand jjjj> voor `main` op `<hash>`.

| Meting                                         | Waarde | Vorige meting |
| ---------------------------------------------- | ------ | ------------- |
| Duplicatie app-code (%)                        |        |               |
| Code smells (aantal)                           |        |               |
| Functies boven 15 (`typescript:S3776`, aantal) |        |               |

| Top 5 bestanden: cognitieve complexiteit (per bestand) | Waarde |
| ------------------------------------------------------ | ------ |

Richtlijn: `docs/tech-stack.md`, "Onderhoudbaarheid". Grenzen worden enkel strenger.

## 7. Bekende beperkingen en wat niet nagegaan is

- <bv. de passieve ZAP-scan vindt geen injectie of XSS; detail- en bewerkschermen worden niet gescand>
- <bv. e2e en databasetests draaien enkel in CI>
- <dashboardinstellingen die niet in de repository staan en door Jurgen bevestigd moeten worden>

## 8. Open punten

| Issue | Label | Titel | Wie beslist of doet het |
| ----- | ----- | ----- | ----------------------- |

Controle: de lijst komt overeen met de open issues met label `opvolgpunt`, `beslissing` en `klantvraag`.

## 9. Advies

<Klaar om te leveren? Wat moet eerst? Datum van de volgende periodieke audit.>
