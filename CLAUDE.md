# Projectregels

Dit project bouwt maatsoftware voor kleine KMO's (0–20 werknemers).
Lees bij elke taak ook de technologiekeuzes:

@docs/tech-stack.md

## Werkwijze

- Werk op een eigen branch, nooit rechtstreeks op `main`. Lever op via een pull request.
- Houd wijzigingen klein en afgebakend: één onderwerp per pull request.
- Schrijf tests bij elke functionele wijziging.
- Een taak is pas klaar als lint, typecheck en tests slagen
  (`pnpm lint`, `pnpm typecheck`, `pnpm test`). Vermeld het resultaat in je eindrapport.
- Twijfel je over een vereiste of ontbreekt er iets (toegang, secret, info)?
  Stop en stel een vraag. Gok niet, en vervang niets door een mock of workaround.

## Rollen en volgorde

Werk wordt door gespecialiseerde agents (`.claude/agents/`) in deze volgorde gedaan:

1. **analyst**: ruwe input (`docs/input/`) → functionele analyse (`docs/analysis/`)
2. _Jurgen keurt de analyse goed en beantwoordt open vragen (met de klant)_
3. **designer, huisstijl**: een klein designsysteem (kleuren, lettertype, logo, icoon, e-mailsjablonen)
   in `docs/design/huisstijl.md`, op basis van wat de klant aanleverde
4. _Jurgen en de klant keuren de huisstijl goed_
5. **designer, ontwerp**: analyse → ontwerp en klikbare schermmockups (`docs/design/`), in die huisstijl
6. _Jurgen keurt het ontwerp goed (eventueel samen met de klant)_
7. **developer**: bouwt per bouwtaak uit het ontwerp, met tests; huisstijl enkel via de tokens
8. **tester**: test vanuit de gebruiker en vult tests aan
9. **reviewer**: beoordeelt de pull request; Jurgen merget

Daarnaast is er de **security-auditor**: een onafhankelijke beveiligingsaudit (OWASP ASVS 4.0.3 niveau 2),
verplicht vóór de eerste klantlevering, na grote wijzigingen en periodiek. Hij lost zelf niets op.

Sla geen stap over. Begint een taak zonder goedgekeurde analyse, huisstijl of ontwerp, meld dat eerst.
Uitzondering huisstijl: heeft een bestaand project nog geen goedgekeurde huisstijl (zoals de testapp nu, tot #227),
dan geldt de huidige stijl (het standaard shadcn-thema) en blokkeert dat geen werk.

## Wat eerst goedkeuring van Jurgen vraagt

- Een nieuwe dependency toevoegen.
- Een keuze maken die in `docs/tech-stack.md` als **Open** staat.
- Afwijken van een beslissing in `docs/adr/`.
- CI-configuratie of beveiligingsinstellingen wijzigen.
- Databasemigraties die data verwijderen of hernoemen.
- Mergen naar `main` (dat doet Jurgen altijd zelf).

## Kwaliteitspoorten

Vóór een pull request klaar is:

- Lint, typecheck en tests slagen, en de zes controles die `main` verplicht stelt, zijn groen op de pull
  request: "Lint, typecheck, unit tests, audit", "End-to-end tests", "Security scan (Semgrep)",
  "Secret scan (gitleaks)", "Database tests" en "OWASP ZAP passive scan" (die slaat zichzelf over bij enkel
  documentatie).
- Er is een review door de **reviewer**, met de beveiligingschecklist (skill `security-review`).
- Elk open punt is een issue (zie Backlog); geen merge door een agent.

Vóór een eerste klantlevering ook:

- Een **beveiligingsaudit** door de **security-auditor**, met alle Kritieke en Hoge bevindingen opgelost of door Jurgen aanvaard.
- Een **kwaliteitsrapport** met bewijs per punt (skill `quality-report`).
- De instellingen van een nieuw project nagelopen (skill `new-project-setup`).

Sjablonen staan in `docs/quality/templates/`; de details staan in de skills onder `.claude/skills/`.

## Conventies

- Code, namen, commentaar en commitberichten in het Engels; commits volgens Conventional Commits.
- Teksten die eindgebruikers zien in het Nederlands.
- Nooit secrets in code of in de repository. Gebruik environment variables; `.env`-bestanden worden nooit gecommit.

## Beslissingen

Architectuurbeslissingen staan in `docs/adr/`. Vereist een taak een nieuwe structurele
keuze, stel dan een nieuwe ADR voor (volgens `docs/adr/template.md`) in plaats van zelf te beslissen.

## Backlog

De volledige backlog staat als GitHub Issues in de repository, op het projectbord van Jurgen.
Niets wat nog moet gebeuren, blijft enkel in een chat, een PR-beschrijving of een review staan.

- Labels: `bouwtaak` (bouwtaak uit het ontwerp), `opvolgpunt` (uit een review of tijdens het bouwen,
  niet in deze PR opgelost), `beslissing` (open keuze voor Jurgen), `klantvraag` (navragen bij de klant),
  `later` (bewust niet in deze versie), `actie: Jurgen` (alleen Jurgen kan het; zie Acties voor Jurgen). Bouwtaken krijgen ook `prio: must`, `prio: should` of `prio: could`.
- Een nieuw opvolgpunt, een nieuwe open beslissing of een nieuwe klantvraag wordt meteen een issue.
- Een pull request verwijst naar zijn issue met `Closes #<nummer>` in de beschrijving.
- Beslist Jurgen iets, dan komt de beslissing als commentaar op het issue en wordt het issue gesloten
  (of omgezet in een bouwtaak).

## Acties voor Jurgen

Alles wat enkel Jurgen kan doen (een beslissing, een instelling in een dashboard, een handmatige test,
een vraag aan de klant of een jurist), staat op één plaats, gescheiden van het werk van de agents.

- Zo'n issue krijgt het label `actie: Jurgen`. Werk dat een agent kan doen, krijgt dat label nooit.
- Het vastgepinde issue "📋 Mijn acties (Jurgen)" is de lijst, in volgorde van belang: per regel wat, waar en
  waarom, met een verwijzing naar het issue. Wie een actie toevoegt of afrondt, werkt die lijst in dezelfde stap bij.
- Is een actie klaar (Jurgen meldt het of vinkt af), dan wordt het onderliggende issue bijgewerkt of gesloten
  en verdwijnt de regel uit de lijst.
- In de chat eindigt een bericht met een blok **Jouw acties** alleen als die lijst veranderde, met de link.
- Alles wat Claude of een agent op GitHub schrijft, gebeurt via het account van Jurgen. Daarom begint elk
  commentaar en elke issuebeschrijving van een agent met `🤖 Claude:` en eindigt met de vaste voetregel
  "🤖 Generated with Claude Code". Een beslissing van Jurgen wordt genoteerd als
  "**Beslissing Jurgen (datum), genoteerd door Claude:** …".
