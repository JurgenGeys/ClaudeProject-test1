---
name: quality-report
description: Bouw het kwaliteitsrapport van een project op, met bewijs per punt en traceerbaarheid van eis naar test naar CI-bewijs. Gebruik vóór een eerste klantlevering, na een grote release of wanneer Jurgen vraagt wat er aantoonbaar kwaliteit en beveiliging is.
---

# Kwaliteitsrapport

Het kwaliteitsrapport laat aan Jurgen (en de klant) zien **wat bewezen is en waarmee**, en wat niet. Het
vervangt geen beveiligingsaudit (agent `security-auditor`, skill `security-review`) maar verwijst ernaar.
Sjabloon: `docs/quality/templates/kwaliteitsrapport.md`. Resultaat: `docs/quality/quality-report-<jjjj-mm>.md`.

## Principes

1. **Geen bewijs, geen vinkje.** Een punt is enkel "voldaan" als je een bestand en regel, een testnaam, een
   CI-job of een proef kunt noemen die je zelf hebt gezien. Anders: "niet nagegaan" met de reden.
2. **Eerlijk over beperkingen.** Zeg wat de scans niet vinden (de passieve ZAP-scan vindt geen SQL-injectie
   of XSS; detail- en bewerkschermen worden niet gescand op een lege database), en wat enkel in CI draait.
3. **Traceerbaar.** Elke eis (user story, acceptatiecriterium, beveiligingseis) leidt naar een test en een
   CI-bewijs. Een Must-story zonder test is een open punt. Voor de acceptatiecriteria komt de dekking uit het script
   (zie werkwijze, stap 3), niet uit je eigen telling.
4. **Cijfers uit de bron.** Aantal tests, dekking, aantal routes en acties komen uit een run die je zelf
   draaide of uit een CI-run (met link); schrijf ze niet over uit een eerder rapport.

## Werkwijze

1. Haal main op met `git fetch origin +refs/heads/main:refs/remotes/origin/main` (werkt ook zonder fetch-refspec)
   en werk op `origin/main`; nooit `FETCH_HEAD`, want parallelle sessies delen dat bestand. Noteer de commit-hash
   in het rapport.
2. **Eisen verzamelen**: user stories en acceptatiecriteria uit `docs/analysis/`, bouwtaken en
   traceerbaarheidstabel uit `docs/design/`, beveiligingseisen uit `docs/tech-stack.md`, de ADR's en het laatste
   beveiligingsrapport.
3. **Per eis het bewijs zoeken**: de unit-, database-, e2e- en axe-tests die de eis afdwingen (naam en bestand).
   Draai wat lokaal kan (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:coverage`). Voor e2e, databasetests
   en ZAP: verwijs naar de laatste groene CI-run op `main` (workflow, run, datum). Schrijf nooit "getest" voor
   wat je niet draaide of niet in een groene run zag.
   **Dekking van de acceptatiecriteria** (de koppeling tussen specificatie en tests): draai
   `node scripts/ci/check-ac-coverage.mts` op `origin/main` en neem de cijfers over: per prioriteit het aantal criteria,
   met test en zonder test, plus de regels in `scripts/ci/ac-coverage-baseline.json` (elk met zijn issue). Zet in de
   traceerbaarheidstabel per criterium (`US-06 AC-2`) de tests die het id in hun naam hebben
   (`grep -rn "US-06 AC-2" src e2e scripts`). Het script bewijst dat een test het criterium **noemt**, niet dat
   hij het goed bewijst: lees voor de Must-criteria minstens de test en zeg bij twijfel "naam klopt, bewijs zwak". Een
   baseline-regel is een open punt in het rapport, niet een geslaagde controle; een criterium dat Should of Could is en
   geen test heeft, staat er ook in, als "gerapporteerd". Faalt het script, dan is het rapport niet af.
4. **Kan de test falen?** Voor de beveiligingskritieke tests (autorisatie, RLS, headers, cookies, limieten):
   controleer minstens één keer dat de test zonder de maatregel faalt, en noteer hoe.
5. **De zes verplichte controles**: controleer in de ruleset van `main` dat ze er staan (leesbaar via `gh api repos/<eigenaar>/<repo>/rules/branches/main`) en groen zijn: "Lint,
   typecheck, unit tests, audit", "End-to-end tests", "Security scan (Semgrep)", "Secret scan (gitleaks)",
   "Database tests" en "OWASP ZAP passive scan". Instellingen buiten de repository (ruleset, secret scanning,
   Supabase- en Vercel-dashboard) kun je niet zelf zien: laat Jurgen ze bevestigen of zet ze op "niet
   nagegaan".
6. **Dekking**: de cijfers van `pnpm test:coverage` naast de drempels in `vitest.config.mts`. Drempels gaan
   omhoog als de dekking stijgt, nooit omlaag.
7. **Beveiligingsstatus**: de bevindingen uit het laatste auditrapport met status (open, opgelost met PR,
   aanvaard met motivatie) en de issuenummers.
8. **Open punten**: elk open punt is een issue (`opvolgpunt`, `beslissing`, `klantvraag`). Controleer met
   `gh api 'repos/<eigenaar>/<repo>/issues?state=open&labels=opvolgpunt'` dat de lijst in het rapport klopt.
9. **Conclusie in gewone taal**: wat is aantoonbaar in orde, wat niet, en is het klaar om te leveren? De
   beslissing blijft van Jurgen.

10. **Onderhoudbaarheid**: haal de cijfers uit SonarQube Cloud (sonarcloud.io, API of dashboard) voor `main`:
    duplicatie in app-code (definitie en nulmeting in `docs/tech-stack.md`, "Onderhoudbaarheid"), de vijf
    bestanden met de hoogste `cognitive_complexity` (`api/measures/component_tree`, per bestand), het aantal
    issues `typescript:S3776` (functies boven 15) en het aantal code smells. Noteer de link en de datum van de meting,
    en vergelijk met de nulmeting in `docs/tech-stack.md`. Is sonarcloud.io niet bereikbaar, zet het dan op
    "niet nagegaan" met de reden.

## Het rapport bevat

- Overzicht (project, versie/commit, datum, wie).
- Resultaat van de controles (lint, typecheck, tests, dekking, de zes verplichte controles) met link naar de run.
- Traceerbaarheid eis, test en CI-bewijs, per user story, per acceptatiecriterium (AC-id) en per beveiligingseis,
  met de dekkingscijfers van het script (aantal criteria, gedekt, in de baseline).
- Beveiligingsstatus en verwijzing naar de audit.
- Onderhoudbaarheid (SonarQube-cijfers met bron en datum).
- Toegankelijkheid (axe: welke schermen, welke staten, laptop en gsm).
- Bekende beperkingen en wat niet nagegaan is.
- Open punten met issuenummers, en het advies.

## Valkuilen uit eerdere projecten

- Een CI-controle die nooit start (padfilter op de trigger) blijft "waiting" en blokkeert elke PR.
- Een scan zonder bewijs dat hij de pagina's echt zag (achter de login) geeft schijnzekerheid.
- Een test die enkel de eigen mock controleert, bewijst niets. Test met de echte bibliotheek waar dat kan.
- README en ADR lopen achter bij de code; benoem dat als beslissing voor Jurgen.
