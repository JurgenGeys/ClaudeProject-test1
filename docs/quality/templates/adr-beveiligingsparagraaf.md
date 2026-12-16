# Aanvulling op het ADR-sjabloon: beveiliging en kwaliteit

<!--
Voeg deze paragraaf toe aan een nieuwe ADR (`docs/adr/template.md`) zodra de beslissing de beveiliging,
persoonsgegevens, sessies, opslag, koppelingen of hosting raakt. Het ADR-sjabloon zelf blijft ongewijzigd.
-->

## Beveiliging en kwaliteit

- **Wat wordt beschermd, en tegen wie?** <assets en actoren die deze beslissing raakt>
- **Wat beschermt de beslissing niet?** <eerlijk, bv. "geen tweede verdedigingslinie tegen XSS">
- **Autorisatie**: <wie mag wat; waar wordt dat afgedwongen (Server Action) en getest (matrix)>
- **Gegevens**: <persoonsgegevens, bewaartermijn, wissen, regio EU, RLS>
- **Lekken**: <wat komt nooit in meldingen, logs of URL's>
- **Instellingen buiten de repository**: <dashboardinstellingen die Jurgen moet doen of bevestigen, met verwijzing naar de README-checklist>
- **Bewijs**: <welke tests (unit, db, e2e, axe) en CI-controles bewijzen het; hoe is aangetoond dat ze kunnen falen>
- **Restrisico en opvolging**: <issues met label `opvolgpunt` of `beslissing`>
- **Herzien wanneer**: <bv. na een grote update of bij een nieuw soort gegevens; volgende securityaudit>
