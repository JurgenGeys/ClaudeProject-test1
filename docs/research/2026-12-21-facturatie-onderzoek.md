> Vooronderzoek voor wijziging 3, gemaakt door een onderzoeksagent op 21/12/2026. Ter info, geen juridisch of fiscaal advies; te bevestigen door de boekhouder.
> Correctie: dit rapport zegt dat hosting "Open" is in docs/tech-stack.md. Dat klopt niet: hosting is Beslist (Vercel fra1, ADR-0004).

# Vooronderzoek: automatisch facturen opmaken vanuit de taakplanningsapp

_Opgemaakt op 21 december 2026. Vooronderzoek, er is geen code geschreven en er is niets aan een repository veranderd._

> **Geen juridisch of fiscaal advies.** Dit document vat publieke bronnen samen zodat je weet waar het om gaat.
> Laat de punten over btw, factuurvermeldingen en e-facturatie altijd nakijken door de boekhouder van de klant
> (of door een btw-specialist) voordat er iets gebouwd wordt.
> Wetgeving rond e-facturatie verandert in 2026–2028 snel, dus controleer elke datum en elk bedrag opnieuw vlak voor de bouw.

**Over de bronnen.** Bij elk feit staat de bron (URL) en een datum: de publicatie- of wijzigingsdatum van de pagina als die vermeld staat, anders de datum waarop de pagina werd geraadpleegd ("geraadpl."). Een paar officiële pagina's van de FOD Financiën (`fin.belgium.be`, `finance.belgium.be`) toonden een "ben je een mens?"-controle en konden niet automatisch gelezen worden. Daar is uitgeweken naar het officiële portaal `einvoice.belgium.be` (FOD BOSA / FOD Financiën), OpenPeppol, persberichten van de overheid en de nieuwsbrieven van grote adviesbureaus (Deloitte, KPMG, EY, RSM). Die laatste zijn betrouwbaar, maar het blijven geen officiële bronnen.

**Opgelet: de naam `e-invoice.be`.** Die site is **geen overheidssite**. Het is een commercieel Belgisch Peppol-toegangspunt (e-invoice.be, Zemst, BE1018.265.814). Het officiële overheidsportaal is **einvoice.belgium.be** (ook bereikbaar als efactuur.belgium.be / efacture.belgium.be).

---

## Samenvatting in vijf zinnen

1. Sinds **1 januari 2026** moeten Belgische btw-plichtige ondernemingen hun facturen aan andere Belgische ondernemingen (B2B) versturen als **gestructureerde e-factuur via Peppol**. Een pdf per e-mail volstaat dan niet meer. De tolerantieperiode liep af op **31 maart 2026**. Een overtreding kost €1.500, €3.000 en daarna €5.000.
2. Facturen aan **particulieren (B2C)** vallen niet onder die verplichting en mogen nog als pdf of op papier. Een airco-installateur moet een particulier voor werk aan een woning wel altijd een factuur geven.
3. Vanaf **1 januari 2028** komt daar **e-rapportering** bij: de factuurgegevens gaan bijna in realtime via Peppol naar de fiscus. Een systeem dat zelf factureert, moet dat dus ook kunnen.
4. De btw-regels voor airco-werk zijn ingewikkeld. Mogelijk zijn 21 %, 6 % bij renovatie (woning van minstens 10 jaar), 6 % voor warmtepompen (ook lucht-lucht met verwarmingsfunctie, in elke woning, 2026–2030) en verlegging van heffing (medecontractant). Bijna elk tarief vraagt een vaste tekst op de factuur.
5. **Aanbeveling:** laat de app de uren en materialen verzamelen, de prijs berekenen en elke dag **factuurvoorstellen (concepten)** klaarzetten. Laat het **definitieve factuurnummer, het wettelijke document, de Peppol-verzending en het archief** over aan een bestaand facturatie- of boekhoudpakket dat de klant (en zijn boekhouder) al gebruikt, via een koppeling (API). De app wordt dus niet zelf het wettelijke facturatiesysteem.

---

## A. Verplichte e-facturatie B2B in België

### A1. Sinds wanneer, voor wie

| Feit                                                                                                                                                                                                                               | Bron                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vanaf 1 januari 2026 zijn gestructureerde e-facturen verplicht voor transacties tussen Belgische btw-plichtige ondernemingen. De wetswijziging verscheen op 20 februari 2024 in het Belgisch Staatsblad (wet van 6 februari 2024). | einvoice.belgium.be, partnerpagina FOD Financiën: https://einvoice.belgium.be/en/partner/fod-financien (geraadpl. 15-12-2026); wettekst: http://www.ejustice.just.fgov.be/eli/wet/2024/02/06/2024001635/staatsblad                                         |
| De verplichting geldt voor facturen die vanaf die datum worden opgemaakt of verstuurd, ongeacht wanneer de transactie zelf plaatsvond. Vanaf 1-1-2026 is de gestructureerde e-factuur de enige wettelijke factuur in B2B.          | einvoice.belgium.be FAQ B2B: https://einvoice.belgium.be/en/FAQ/general-questions-b2b (geraadpl. 21-12-2026)                                                                                                                                               |
| Ook ondernemingen in de **vrijstellingsregeling voor kleine ondernemingen** (omzet tot €25.000) vallen eronder.                                                                                                                    | idem                                                                                                                                                                                                                                                       |
| De uitvoering staat in het **Koninklijk Besluit van 8 juli 2025**, gepubliceerd in het Belgisch Staatsblad op 14 juli 2025.                                                                                                        | Deloitte, 15-07-2025: https://www.deloitte.com/be/en/services/tax/blogs/royal-decree-on-the-belgian-e-invoicing-mandate-published.html ; Wolters Kluwer, 27-08-2025: https://www.wolterskluwer.com/nl-be/expert-insights/e-invoicing-2026-fines-up-to-5000 |
| Volgens een persbericht van de FOD Financiën en de FOD Economie gaat het om ongeveer 1,2 miljoen btw-plichtigen.                                                                                                                   | news.belgium.be, 10-04-2025: https://news.belgium.be/nl/node/39724/pdf                                                                                                                                                                                     |

### A2. Formaat

- Het formaat moet voldoen aan de Europese norm **EN 16931**. Standaard is dat **Peppol BIS (Billing 3.0) in UBL-formaat** en standaard wordt het verstuurd via het **Peppol-netwerk**. Als beide partijen akkoord gaan, mag een ander formaat en een ander digitaal kanaal, zolang het EN 16931-conform is. (Deloitte, 15-07-2025, link hierboven)
- Peppol BIS Billing 3.0 wordt regelmatig bijgewerkt. Versie 3.0.21 verscheen op 20-05-2026 en was verplicht vanaf 17-08-2026. De huidige versie is 3.0.22-hotfix (28-10-2026). Er komen ongeveer twee releases per jaar. Bron: https://docs.peppol.eu/poacc/billing/3.0/release-notes/ (geraadpl. 20-12-2026). **Voor jou betekent dit:** wie zelf de UBL-bestanden maakt, moet die updates elk jaar opvolgen.
- In Belgische Peppol-facturen wordt de onderneming herkend aan haar ondernemingsnummer met schema-code `0208`. Een creditnota is een apart documenttype. Bron: Zoho-documentatie (commercieel), https://www.zoho.com/books/help/e-invoicing/peppol-ubl-structure.html (geraadpl. 19-12-2026). Sinds versie 3.0.13 (30-05-2022) is een fout in een Belgisch ondernemingsnummer (`0208`) een blokkerende fout. Bron: Peppol release notes, link hierboven.
- **Afronding:** vanaf 1-1-2026 wordt de btw op e-facturen afgerond **per btw-tarief op het totaal**, niet per factuurlijn. (Deloitte, 15-07-2025)
- In België is **BOSA** (FOD Beleid en Ondersteuning) de Peppol-autoriteit. Bron: OpenPeppol landenprofiel België, https://peppol.org/learn-more/country-profiles/belgium (bijgewerkt 11-04-2025).

### A3. Uitzonderingen

| Wie                                                                                | Moet niet versturen | Moet niet ontvangen                        |
| ---------------------------------------------------------------------------------- | ------------------- | ------------------------------------------ |
| Ondernemingen met uitsluitend vrijgestelde handelingen volgens art. 44 Btw-Wetboek | ✔                   | ✔                                          |
| Niet in België gevestigde btw-plichtigen zonder vaste inrichting                   | ✔                   | ✔ (de wet wordt op dit punt nog aangepast) |
| Btw-plichtigen in faillissement                                                    | ✔                   | ✘                                          |
| Forfaitaire btw-plichtigen (deze regeling verdwijnt uiterlijk op 1-1-2028)         | ✔                   | ✘                                          |

Bronnen: hub.brussels, laatst gewijzigd 19-11-2025: https://info.hub.brussels/en/guide/insurance-taxation-accounting/e-invoicing-your-key-questions-answered-2026 ; Wolters Kluwer, 22-01-2025: https://www.wolterskluwer.com/nl-be/expert-insights/exceptions-to-mandatory-e-invoicing ; einvoice.belgium.be FAQ B2B (geraadpl. 21-12-2026).

Een airco-installateur valt onder geen van deze uitzonderingen.

### A4. Tolerantieperiode en boetes

- De FOD Financiën gaf een **tolerantieperiode van drie maanden** (tot eind maart 2026) aan ondernemingen die tijdig en redelijk voorbereidingen hadden getroffen. Het ging uitdrukkelijk om "géén algemeen uitstel". Bron: KPMG, dec. 2025: https://kpmg.com/be/nl/home/insights/2025/12/itx-e-facturatie-fod-financien-kondigt-tolerantieperiode-aan-voor-begin-2026.html
- Die periode **eindigde op 31 maart 2026**. Op 27 maart 2026 maakte de FOD bekend dat ze niet verlengd werd. Voor **self-billing** (de klant maakt de factuur op) gold nog tolerantie tot 30 juni 2026. Bron: Deloitte, 31-03-2026: https://www.deloitte.com/be/en/services/tax/blogs/e-invoicing-in-belgium-end-of-the-grace-period-and-full-enforcement-of-the-mandate-now-in-effect.html
- **Boetes:** €1.500 voor een eerste overtreding, €3.000 voor een tweede en €5.000 voor elke volgende. Tussen twee overtredingen liggen telkens drie maanden. Bron: Wolters Kluwer, 27-08-2025 (link hierboven); hub.brussels (19-11-2025). Volgens hub.brussels is de btw op een niet-conforme factuur bovendien **niet aftrekbaar** voor de klant.
- De bestaande boetes voor andere factuurfouten (te laat, vermeldingen die ontbreken) blijven gelden. (Deloitte, 31-03-2026)

### A5. B2C (particulieren)

- B2C valt **niet** onder de verplichting. Bronnen: OpenPeppol landenprofiel (11-04-2025); Wolters Kluwer (27-08-2025).
- B2C-facturen mogen nog op papier of als pdf. Een onderneming die ook B2B verkoopt, moet voor die B2B-facturen wel Peppol gebruiken. Bron: e-invoice.be (commercieel), bijgewerkt 11-12-2026: https://e-invoice.be/blog/peppol-verplicht-voor-wie
- Ook een onderneming die alleen aan particulieren factureert, moet e-facturen van haar **leveranciers** kunnen **ontvangen**. (hub.brussels, 19-11-2025)
- **Voor de airco-KMO betekent dit:** er zijn twee stromen naast elkaar. B2B (bedrijven, syndici, vastgoedbeheerders, andere aannemers) gaat via Peppol. B2C (particulieren) gaat via pdf of e-mail.

### A6. Hoe een onderneming op Peppol komt (Hermes, toegangspunten)

- **Hermes bestaat niet meer.** Het gratis overheidsplatform werd op **31 december 2025** uitgeschakeld voor verzenden en ontvangen. Het archief bleef tot 31 maart 2026 raadpleegbaar. Bron: Banqup (commercieel), 24-10-2025: https://www.banqup.com/nl-nl/resources/blog/belgium-retires-the-hermes-platform-why-your-e-invoicing-strategy-must-change-before-2026
- De overheid koos **bewust voor geen gratis eigen oplossing** ("a decentralised, market-driven approach"). Ze wijst erop dat er goedkope en zelfs gratis toepassingen op de markt zijn, en het portaal toont een lijst van meer dan 250 softwarepakketten. Bron: einvoice.belgium.be, 23-05-2025: https://einvoice.belgium.be/en/article/liste-solutions-long-where-start-solution-government
- Zo werkt het: een onderneming gebruikt **facturatie- of boekhoudsoftware die met Peppol verbonden is**. Die software werkt met een **gecertificeerd Peppol-toegangspunt** (Access Point). De overheid publiceert een lijst van conforme software en een aparte lijst van gecertificeerde dienstverleners, maar keurt geen product goed. Bron: einvoice.belgium.be, https://einvoice.belgium.be/en/article/software-solutions-sending-receiving-and-processing-electronic-invoices (geraadpl. 20-12-2026)
- Registreren op Peppol is gratis, de software kan geld kosten. Bron: hub.brussels (19-11-2025).
- **Fiscaal voordeel:** voor 2024–2027 geldt een **verhoogde kostenaftrek van 120 %** voor bepaalde abonnementskosten van e-facturatie, en sinds 1-1-2025 een digitale investeringsaftrek van 20 %. Bron: persbericht FOD Financiën/Economie, 10-04-2025 (link hierboven). Laat de boekhouder bevestigen of en hoe dit van toepassing is.

### A7. Vanaf 2028: e-rapportering

- Het parlement keurde de wet goed op **3 december 2026**. Het uitvoerings-KB is nog een ontwerp. Start: **1 januari 2028**.
- De gegevens worden **bijna in realtime** doorgegeven, zowel door de leverancier als door de klant. De leverancier rapporteert bij het uitreiken van de factuur, de klant binnen 5 kalenderdagen na ontvangst. Alles verloopt **via Peppol**. De jaarlijkse klantenlisting verdwijnt voor wie e-rapporteert.
- Bron: KPMG (datum op de pagina "08-12-2026"): https://kpmg.com/be/en/insights/my-tax-compass/indirect-tax-insights/belgium-takes-next-step-towards-mandatory-e-reporting.html

### A8. Wat dit betekent voor een app die facturen maakt

- Een B2B-factuur uit de app is pas een geldige factuur als ze **als Peppol BIS/UBL via een toegangspunt** vertrekt. Een mooie pdf alleen is voor B2B **niet meer de wettelijke factuur**.
- Wie "zelf factureert", neemt vier verantwoordelijkheden op zich. Ten eerste een correcte UBL-structuur die de controles doorstaat en die mee evolueert met de releases (ongeveer twee per jaar). Ten tweede een koppeling met een toegangspunt, inclusief statusmeldingen (aanvaard, geweigerd, fout). Ten derde vanaf 2028 de e-rapportering. Ten vierde het wettelijke archief (zie B4).
- De klant-KMO moet hoe dan ook ook e-facturen kunnen **ontvangen** (aankoopfacturen van leveranciers). Dat doet de taakplanningsapp niet, dus de KMO heeft sowieso al een Peppol-pakket of krijgt er een. Dat is een sterk argument om op dat pakket aan te sluiten.

---

## B. Wettelijke regels voor een Belgische factuur

### B1. Verplichte vermeldingen

Volgens UNIZO (laatst gewijzigd 23-07-2026): https://www.unizo.be/ondernemersgids/financieel/factuur/correct-factureren :

- het woord "factuur", de datum en een **volgnummer**
- naam, maatschappelijke zetel en ondernemings- of btw-nummer van de verkoper (een vennootschap vermeldt ook RPR en de rechtbank)
- naam, adres en, als die er is, btw-nummer van de klant
- het rekeningnummer
- de datum van de levering of dienst (belastbaar feit), als die verschilt van de factuurdatum
- een omschrijving van de goederen en diensten (hoeveelheid, aard)
- de prijs exclusief en inclusief btw, **opgesplitst per tarief**, het tarief en het btw-bedrag
- een verwijzing naar eerdere facturen voor dezelfde transactie (bv. een voorschotfactuur)

Wolters Kluwer (17-02-2025) noemt ook de betalingsvoorwaarden: https://www.wolterskluwer.com/nl-be/expert-insights/12-dingen-die-verplicht-op-facturen-moeten-staan . Daarnaast zijn er **bijzondere vermeldingen** bij verlegging van heffing, vrijstelling of self-billing (zie B6, B7).

**Voor de app:** de omschrijving moet duidelijk zijn, bijvoorbeeld "plaatsing split-unit merk X model Y, 6,5 u arbeid, 4 m koelleiding". Vage tekst als "prestaties" is een risico. Zie ook SBB over omschrijvingen: https://www.sbb.be/nl/node/4613

### B2. Doorlopende nummering zonder gaten

- Het nummer moet uniek en opeenvolgend zijn, mag geen gaten en geen dubbele nummers hebben en volgt de datumvolgorde. Meerdere reeksen mogen, bijvoorbeeld voor facturen en creditnota's apart. Elk jaar opnieuw beginnen mag, maar hoeft niet. **Een foute factuur blijft in de reeks en wordt rechtgezet met een creditnota. Je schrapt ze niet.** Bron: Banqup (commercieel), 01-08-2025: https://www.banqup.com/nl-be/resources/blog/hoe-facturen-nummeren
- UNIZO spreekt alleen van een "volgnummer" (23-07-2026). Vraag de boekhouder naar de exacte eis.

### B3. Wanneer de factuur uitreiken

- **Uiterlijk op de 15e dag van de maand na de maand** waarin het belastbaar feit plaatsvond. Bron: UNIZO (23-07-2026). Wolters Kluwer (05-03-2026, https://www.wolterskluwer.com/nl-be/expert-insights/factuur-maken) schrijft "15e werkdag". Die bronnen zeggen dus niet hetzelfde, laat het bevestigen. Elke dag factureren valt ruim binnen die termijn.
- Bij **werk in onroerende staat aan particulieren** is een factuur altijd verplicht. (UNIZO, 23-07-2026)

### B4. Bewaartermijn

- Volgens RSM (09-06-2026, gewijzigd 20-11-2026) is de bewaartermijn voor btw-documenten **opnieuw 7 jaar**. De verlenging naar 10 jaar uit 2022 werd ingetrokken. Dat geldt voor btw die opeisbaar werd vanaf 1-1-2023, en de toelichting staat in **circulaire 2026/C/31**. Bronnen: https://www.rsm.global/belgium/nl/insights/update-over-de-bewaartermijnen-van-btw-documenten-en-verjaringstermijnen en https://www.rsm.global/belgium/en/insights/update-vat-records-retention-and-limitation-periods
- **Opgelet:** veel oudere bronnen en software vermelden nog 10 jaar, en andere wetten (boekhoudrecht, directe belastingen) kunnen eigen termijnen hebben. Laat de boekhouder bevestigen welke termijn geldt. Bij een e-factuur is het **gestructureerde bestand (UBL)** het origineel dat bewaard moet worden, niet de pdf.

### B5. Creditnota's

- Een creditnota bevat dezelfde vermeldingen als de factuur die ze rechtzet, met negatieve bedragen en een verwijzing naar de oorspronkelijke factuur. Als de klant de btw had afgetrokken, komt er de vermelding "Btw terug te storten aan de Staat in de mate waarin ze oorspronkelijk in aftrek werd gebracht". De klant mag de creditnota niet zelf opmaken. Bron: UNIZO (23-07-2026).
- In Peppol is de creditnota een apart documenttype dat naar de oorspronkelijke factuur verwijst. Bronnen: Zoho (19-12-2026); dev.to-gids (commercieel, geraadpl. 09-12-2026): https://dev.to/zerolooplabs/belgiums-e-invoicing-grace-period-ended-heres-the-developers-playbook-44lk

### B6. Btw-tarieven voor airco-werken

> Dit is het fiscaal meest risicovolle stuk. Een fout tarief betekent dat de installateur btw moet bijbetalen, met boete.

| Situatie                                                                                                                                                                                                                                                                                                                                                                                                                          | Tarief (volgens de bronnen) | Bron                                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Standaard (bedrijfspand, nieuwbouw, levering zonder plaatsing)                                                                                                                                                                                                                                                                                                                                                                    | 21 %                        | algemeen; Test-Aankoop 09-02-2026 / bijgewerkt 04-06-2026: https://www.test-aankoop.be/geld/belastingen/dossier/btw-voor-werkzaamheden-aan-de-woning                                                                           |
| **Renovatie van een privéwoning van minstens 10 jaar oud**, met plaatsing door een vakman, gefactureerd aan de eindverbruiker, woning na de werken hoofdzakelijk privé gebruikt                                                                                                                                                                                                                                                   | 6 %                         | Test-Aankoop (idem). Volgens dit artikel komt de installatie van airco in aanmerking, maar warmtepompen die **uitsluitend koelen** niet.                                                                                       |
| **Warmtepompen** (ook **lucht-lucht die ook koelt**, zolang de verwarmingsfunctie niet definitief kan worden uitgeschakeld) in woningen **jonger dan 10 jaar**, opeisbaar van 01-01-2026 t/m 31-12-2030. Eindverbruiker, woning hoofdzakelijk privé, EU-energielabel. **Uitgesloten:** hybride warmtepompen, toestellen die alleen koelen, toestellen alleen voor een zwembad. **Onderhoud en herstelling vallen er niet onder.** | 6 % (tijdelijk)             | Circulaire **2026/C/19** (20-01-2026), samenvatting OECCBB: https://blog.oeccbb.be/nl/article/circulaire-2026c19-betreffende-de-herinvoering-van-een-verlaagd-btw-tarief-voor-de-levering-met-plaatsing-van-warmtepompen/29972 |
| Ketels op gas of mazout                                                                                                                                                                                                                                                                                                                                                                                                           | 21 % sinds 29-07-2025       | Test-Aankoop (idem)                                                                                                                                                                                                            |

**De verklaring op de factuur:** sinds 2022 is het aparte attest voor 6 % vervangen door een **vaste verklaring op de factuur**. Als de klant die niet binnen één maand schriftelijk betwist, wordt hij aansprakelijk als het tarief ten onrechte werd toegepast. Bronnen: Test-Aankoop (idem); KPMG 02-2022: https://kpmg.com/be/nl/home/insights/2022/02/kmo-renovatie-en-herstellingswerken-afschaffing-btw-attest.html . De circulaire voor warmtepompen vraagt ook die vermelding (OECCBB, 20-01-2026). **De exacte wettelijke tekst moet van de boekhouder of de FOD komen.** De officiële FOD-pagina kon niet automatisch gelezen worden.

**Voor de app betekent dit:** per taak of per klant moeten gegevens bewaard worden zoals het jaar waarin de woning voor het eerst in gebruik werd genomen, privé of zakelijk gebruik, het type toestel (alleen koelen of warmtepomp met verwarming, hybride) en of het om plaatsing of onderhoud gaat. Daarmee kan de app een tarief **voorstellen**. **Een mens moet het tarief bevestigen.** Laat de app niet blind beslissen.

### B7. Verlegging van heffing (medecontractant) bij werk in onroerende staat

- **Correctie op de vraagstelling:** of de btw verlegd wordt, hangt af van de **klant**, niet van een "registratie als aannemer" van beide partijen. De klant moet in België **periodieke btw-aangiften indienen**. Kleine ondernemingen in de vrijstellingsregeling en forfaitaire landbouwers voldoen daar niet aan, en moeten dat sinds 2023 aan de aannemer melden. Bron: Baker Tilly, 11-01-2023: https://bakertilly.be/nl/news/btw-verlegging-bij-werk-in-onroerende-staat-nieuwe-factuurvermelding-voor-belgische-aannemers/ . Het kan dus ook gaan om een winkel, een kantoor of een vastgoedvennootschap die airco laat plaatsen, niet alleen om een andere aannemer.
- Sinds 2023 hoort er een **verplichte factuurvermelding** bij die begint met: "Verlegging van heffing. Bij gebrek aan schriftelijke betwisting binnen een termijn van één maand…". Baker Tilly raadt aan ze bij verlegging altijd te vermelden. (idem)
- Op de factuur staat dan geen btw. In Peppol krijgt de factuur een aparte btw-categorie (meestal "AE"). Laat de juiste code bevestigen door het toegangspunt of het pakket.
- **Te bevestigen door de boekhouder:** welke airco-werken (plaatsing, vaste leidingen, onderhoudscontracten, herstellingen) als "werk in onroerende staat" gelden en welke als gewone levering of dienst.

### B8. Afronding

- Bij e-facturen wordt de btw sinds 1-1-2026 **per btw-tarief op het totaal** afgerond, niet per lijn. (Deloitte, 15-07-2025)
- In UBL hebben bedragen maximaal 2 decimalen, en de totalen moeten exact kloppen met de lijnen. (Zoho, 19-12-2026)

---

## C. Zelf bouwen of koppelen met een bestaand pakket?

### C1. Pakketten (Belgisch/EU) die een KMO kan gebruiken

Alleen wat in de bronnen gecontroleerd kon worden, staat ingevuld. "?" betekent niet gecontroleerd in dit onderzoek. Vraag het dan na bij de leverancier.

| Pakket                                       | API om facturen aan te maken                                                                                                                                                   | Peppol ingebouwd                                                                                                                | Prijs (indicatief)                                                                                                | Opmerkingen / bron                                                                                                                                                                                                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Billit** (Gent)                            | Ja, REST-API met sandbox, OAuth of API-sleutel, webhooks voor e-factuurstatussen, endpoint `v1/order`. Kan ook alleen als toegangspunt gebruikt worden ("Send UBL to Peppol"). | Ja, zelf gecertificeerd toegangspunt, Peppol zit in elk betalend plan                                                           | Starter €6,90/m (jaarlijks betaald, tot 25 documenten). Growing €22,92–25/m (tot 500). Extra gebruiker €5/m.      | https://www.billit.eu/pricing ; https://docs.billit.be/docs/get-started ; https://www.billit.eu/llms.txt (geraadpl. 20/21-12-2026). Hosting in de EU staat niet op de pagina, vraag het na. Ook beschikbaar via KBC.                                                                                     |
| **Teamleader Focus** (Gent)                  | Er is een algemene API (developer.focus.teamleader.eu). Dat facturen via de API naar Peppol kunnen, is niet gecontroleerd.                                                     | Ja. Verzenden in alle pakketten. Ontvangen in alle pakketten behalve SMART, en alleen voor BE/FR/LU-entiteiten. Geen meerprijs. | Vanaf ±€50/m (SMART, min. 2 gebruikers)                                                                           | https://support.focus.teamleader.eu/hc/en-150/articles/30083675838609-Frequently-Asked-Questions-Peppol (geraadpl. 21-12-2026); prijs: BankingGeek 17-11-2026 https://bankinggeek.com/nl/beste-facturatieprogramma/                                                                                      |
| **Robaws** (BE, bouw- en installatiesector)  | Externe API vanaf het Go-plan, REST-API in Pro                                                                                                                                 | Ja, Peppol BIS 3 UBL, na een KYC-controle                                                                                       | €29 / €59 / €119 per maand (Starter/Go/Pro, 2 gebruikers inbegrepen). Bronnen spreken elkaar tegen, vraag het na. | G2 (geraadpl. 15-12-2026): https://www.g2.com/products/robaws/pricing ; https://support.robaws.com/nl/article/peppol-mapping-lyunac . **Let op:** Robaws heeft vanaf het Go-plan zelf planning, werkbonnen, tijdsregistratie en onderhoudscontracten. Het is dus ook een **concurrent** van de app zelf. |
| **Exact Online** (NL/BE)                     | Bekend om een uitgebreide REST-API. Niet gecontroleerd in dit onderzoek.                                                                                                       | Ja, verzenden en ontvangen inbegrepen (Exact Online Factuur)                                                                    | €7,50/m excl. btw (max. 25 facturen)                                                                              | BankingGeek 17-11-2026 (link hierboven)                                                                                                                                                                                                                                                                  |
| **Yuki** (boekhouding)                       | Ja, maar **alleen SOAP** (oudere techniek). `ProcessSalesInvoices` maakt verkoopfacturen aan.                                                                                  | ?                                                                                                                               | ?                                                                                                                 | Apideck, 11-04-2026: https://www.apideck.com/blog/how-to-integrate-with-the-yuki-api                                                                                                                                                                                                                     |
| **Octopus** (BE boekhouding)                 | Een publieke API kon niet bevestigd worden                                                                                                                                     | ?                                                                                                                               | ?                                                                                                                 | Apideck "on our radar": https://www.apideck.com/accounting-software/octopus.md                                                                                                                                                                                                                           |
| **WinBooks**                                 | ? (Apideck heeft een pagina, niet gecontroleerd)                                                                                                                               | ?                                                                                                                               | ?                                                                                                                 | https://www.apideck.com/accounting-software/winbooks.md                                                                                                                                                                                                                                                  |
| **Odoo**                                     | Odoo heeft een API en een Belgische e-facturatiemodule. De pagina kon niet gelezen worden.                                                                                     | ?                                                                                                                               | ?                                                                                                                 | https://www.odoo.com/electronic-invoicing/belgium (niet bereikbaar)                                                                                                                                                                                                                                      |
| **Accountable, ClearFacts, Banqup (Dokapi)** | ?                                                                                                                                                                              | Banqup en Accountable bieden Peppol aan volgens hun eigen blogs. Niet gecontroleerd.                                            | ?                                                                                                                 | Accountable richt zich vooral op zelfstandigen en ClearFacts vooral op de verwerking van **inkomende** documenten voor boekhouders. Beide zijn dus waarschijnlijk minder geschikt als bestemming voor uitgaande facturen. Niet gecontroleerd.                                                            |

**Belangrijkste vraag vooraf:** welk pakket gebruiken de KMO en haar boekhouder **nu al**? Het beste pakket is meestal het pakket dat de boekhouder al kent. De keuze ligt bij Jurgen en de klant, niet bij dit onderzoek.

### C2. Rechtstreeks via een toegangspunt-API (zonder facturatiepakket)

- **Billit** kan ook alleen als toegangspunt dienen: je eigen software levert de factuur aan via API, e-mail of SFTP, met of zonder webhooks. Bron: https://www.billit.eu/en-int/link-with-billit/connect-your-software-with-the-billit-peppol-access-point/ (geraadpl. 21-12-2026)
- **e-invoice.be** (commercieel toegangspunt): vanaf €0,25 per document, zonder abonnement. Bron: https://e-invoice.be/blog/peppol-verplicht-voor-wie (11-12-2026)
- Andere toegangspunten met een API voor ontwikkelaars volgens een overzicht van Dexxter (zonder datum): Ademico, Recommand (open-source API), Digiteal, Scrada, Netfly, Peppyrus. Bron: https://dexxter.be/?p=74013
- Zelf toegangspunt **worden** is een project van maanden met jaarlijkse kosten, audits en certificaten. Bijna geen SaaS doet dat zelf. Bron: dev.to-gids van een leverancier (geraadpl. 09-12-2026, link hierboven). **Dat is niet realistisch voor een eenmanszaak.**

### C3. Zelf UBL-XML maken: wat komt daarbij kijken

Je moet dan zelf het volgende doen:

- UBL 2.1 opbouwen en controleren tegen de EN 16931- en Peppol BIS 3.0-regels (schematron) voordat je verstuurt
- Peppol-releases opvolgen (ongeveer twee per jaar)
- statusmeldingen afhandelen (aanvaard, geweigerd, fout) en vóór het versturen nagaan of de klant op Peppol staat
- creditnota's met een verwijzing naar de originele factuur maken
- afronden per btw-tarief
- vanaf 2028 e-rapporteren
- bewaren in machineleesbare vorm

Bronnen: dev.to-gids (09-12-2026); Peppol release notes (20-12-2026); Deloitte (15-07-2025).

### C4. Vergelijking

|                                                  | **1. App maakt een voorstel, het pakket maakt de factuur** (aanbevolen) | **2. App factureert zelf, Peppol via een toegangspunt-API**    | **3. App factureert volledig zelf (eigen UBL + eigen toegangspunt)** |
| ------------------------------------------------ | ----------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------- |
| Wettelijke factuur, nummering, archief           | Het pakket                                                              | De app (dus Jurgen)                                            | De app                                                               |
| Peppol, statusmeldingen, updates van het formaat | Het pakket                                                              | Grotendeels het toegangspunt, maar de UBL-inhoud blijft de app | De app                                                               |
| E-rapportering 2028                              | Het pakket                                                              | Waarschijnlijk via het toegangspunt, de inhoud blijft de app   | De app                                                               |
| Boekhouder van de klant                          | Werkt in een pakket dat hij kent                                        | Moet een export krijgen                                        | Moet een export krijgen                                              |
| Nieuwe afhankelijkheden in de app                | Alleen een HTTP-koppeling (server-side, `fetch` is standaard)           | Ook UBL-generatie en validatie, misschien PDF                  | Te veel                                                              |
| Onderhoud voor een eenmanszaak                   | Laag tot gemiddeld (de koppeling volgen)                                | Hoog                                                           | Onrealistisch                                                        |
| Terugkerende kost voor de klant                  | Pakketabonnement (±€7–60/m)                                             | Toegangspunt (±€0,25/document of abonnement)                   | Hoog                                                                 |
| Flexibiliteit in prijsberekening                 | Volledig (die gebeurt in de app)                                        | Volledig                                                       | Volledig                                                             |

---

## D. Technische punten (voor wanneer er gebouwd wordt)

> Dit zijn opties en geen beslissingen. Een nieuwe dependency, een keuze die in `docs/tech-stack.md` op "Open" staat en een nieuwe structurele keuze (ADR) vragen eerst goedkeuring van Jurgen.

### D1. PDF maken op de server (Vercel)

Bij aanbeveling 1 maakt het **pakket** de PDF en hoeft de app er geen te maken. Een PDF is alleen nodig voor bijvoorbeeld een werkbon of een conceptoverzicht.

| Optie                                                                                     | Voor                                                              | Tegen                                                                                                                                                                                                                                                                                             | Bron                                                                                                                                                               |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Zonder headless browser**, bv. `@react-pdf/renderer` (React-componenten worden PDF)     | Klein (±2 MB), snel (onder 500 ms), geschikt voor Vercel          | Kan maar een deel van CSS (alleen flexbox) en de layout kan iets afwijken. Het is een **nieuwe dependency**.                                                                                                                                                                                      | dev.to-vergelijking (bijgewerkt 12-12-2026): https://dev.to/iurii_rogulia/pdf-generation-on-the-server-puppeteer-vs-react-pdfrenderer-a-production-comparison-44cg |
| **Met headless browser**: `puppeteer-core` + `@sparticuz/chromium(-min)` (HTML wordt PDF) | Volledige HTML/CSS, dus de PDF ziet er precies uit als het scherm | Chromium is groot (functielimiet standaard 250 MB) en vraagt minstens 1.600 MB geheugen. De koude start duurt 3–6 s. Er komen twee extra dependencies bij en `serverExternalPackages` moet ingesteld worden. Een antwoord mag maximaal 4,5 MB zijn, voor grotere bestanden dus via opslag werken. | Vercel KB (bijgewerkt 11-12-2026): https://vercel.com/kb/guide/deploying-puppeteer-with-nextjs-on-vercel ; dev.to (idem)                                           |

Aanbeveling als er toch een PDF nodig is: **de optie zonder browser**. Die past beter bij "zo weinig mogelijk dependencies" en bij Vercel.

### D2. Dagelijkse geplande taak

| Optie                       | Kenmerken                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Bron                                                                                                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vercel Cron Jobs**        | Op **Hobby: maximaal één keer per dag**, ergens **binnen het gekozen UTC-uur** (bv. `0 1 * * *` start tussen 01:00 en 01:59 UTC). Op Pro per minuut. Draait alleen op de productie-deployment. Beveiligen met `CRON_SECRET` als bearer-token. **Bij een fout probeert Vercel niet opnieuw.** De taak kan ook **wegvallen of twee keer draaien**, dus moet ze **idempotent** zijn: twee keer draaien mag niet tot dubbele facturen leiden. Vercel noemt Cron Jobs nu "legacy" en gaat ze migreren naar "Schedules", die tijdzones ondersteunen. | https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing (bijgewerkt 05-11-2026); https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs (bijgewerkt 11-12-2026) |
| **Supabase Cron (pg_cron)** | Draait in de database zelf en kan SQL, databasefuncties of HTTP-aanroepen (bv. Edge Functions) uitvoeren. Elke run wordt gelogd (`cron.job_run_details`). Aanbevolen: niet meer dan 8 taken tegelijk en niet langer dan 10 minuten per taak.                                                                                                                                                                                                                                                                                                   | https://supabase.com/docs/guides/cron (geraadpl. 21-12-2026)                                                                                                                |

Aandachtspunten:

- **Tijdzone:** cron werkt in UTC. Belgische tijd is UTC+1 en in de zomer UTC+2. Bepaal met de klant wat een "dag" is, bijvoorbeeld "alle taken afgewerkt vóór middernacht Belgische tijd".
- **Commercieel gebruik van Vercel Hobby:** of het gratis Hobby-plan voor een betalende klant mag, kon niet bevestigd worden. Controleer de voorwaarden van Vercel. Volgens `docs/tech-stack.md` staat de hosting bovendien nog op **Open**.
- In beide gevallen voert de taak **geen** facturatielogica in de browser uit en doet ze externe aanroepen alleen server-side. Dat past bij de strikte CSP.

### D3. Factuurnummering zonder gaten in Postgres

- Een gewone Postgres-**sequence** maakt gaten: een nummer dat in een teruggedraaide transactie werd uitgegeven, komt niet terug. Gebruik daarom een **aparte tellertabel** (één rij per reeks of jaar) en haal het nummer op met één `UPDATE … RETURNING` in **dezelfde transactie** die de factuur aanmaakt. Het slot op die ene rij zorgt ervoor dat maar één transactie tegelijk een nummer krijgt. `max(id)+1` geeft botsingen als er tegelijk ingevoegd wordt. Bron: Cybertec (zonder datum): https://cybertec-postgresql.com/en/?p=41348
- Ken een nummer **pas toe bij het definitief maken**, nooit aan concepten. Een definitieve factuur wordt nooit verwijderd, alleen rechtgezet met een creditnota. Gebruik voor creditnota's een eigen reeks.
- **Bij aanbeveling 1 is dit niet nodig:** het pakket kent het nummer toe. De app bewaart alleen het nummer en de status die het pakket teruggeeft, en gebruikt een eigen uniek kenmerk per voorstel (idempotentiesleutel) zodat hetzelfde voorstel nooit twee keer doorgestuurd wordt.

### D4. Bedragen opslaan

- PostgreSQL raadt `numeric` aan voor geldbedragen: "especially recommended for storing monetary amounts". Gebruik nooit `real` of `double precision`, want die zijn onnauwkeurig. Bron: https://www.postgresql.org/docs/19/datatype-numeric.html (geraadpl. 21-12-2026)
- Twee gangbare patronen. Ofwel **gehele getallen in eurocent** (`integer`/`bigint`), wat eenvoudig is en in JavaScript geen afrondingsfouten geeft. Ofwel `numeric(12,2)` voor bedragen en meer decimalen voor eenheidsprijzen en hoeveelheden (bv. uren `numeric(8,2)`). In TypeScript **nooit rekenen met gewone kommagetallen** voor geld. Werk in centen of met een decimale aanpak.
- Volg de afrondingsregel van e-facturen: btw **per tarief op het totaal**. De berekening zelf hoort in goed geteste bedrijfslogica (unit tests), met testgevallen die de boekhouder heeft nagerekend.

---

## Aanbeveling

**"De app maakt factuurvoorstellen. Het definitieve document en de Peppol-verzending gebeuren via een koppeling met het pakket dat de klant al gebruikt."**

Concreet:

1. **Elke dag (bv. 's nachts)** verzamelt de app alle **afgewerkte, nog niet gefactureerde taken**: gepresteerde uren per technieker, materialen en verplaatsingen. Ze berekent de prijs (uurtarieven, materiaalprijzen, eventuele forfaits) en maakt per klant een **factuurvoorstel**, met een **voorgesteld btw-regime** (21 %, 6 % renovatie, 6 % warmtepomp of verlegging) en de reden waarom.
2. Een **mens van de KMO keurt goed** in de app: controleren, aanpassen, eventueel taken samenvoegen.
3. Bij goedkeuring stuurt de app het voorstel **server-side via API** naar het facturatie- of boekhoudpakket. Het pakket kent het **definitieve nummer** toe, voegt de **wettelijke vermeldingen** toe, verstuurt **via Peppol (B2B)** of **pdf/e-mail (B2C)** en **archiveert**. Vanaf 2028 regelt het pakket ook de e-rapportering.
4. De app bewaart het factuurnummer en de status en markeert de taken als "gefactureerd", zodat er nooit twee keer gefactureerd wordt.

Waarom:

- de wettelijke en fiscale verantwoordelijkheid (Peppol, nummering, archief, 2028) ligt bij een gespecialiseerde leverancier, en niet bij een eenmanszaak die niet zelf programmeert
- de boekhouder werkt in een omgeving die hij kent
- de echte meerwaarde van de app blijft in de app: het werk van de techniekers omzetten in een juiste prijs, zonder overtypen
- er zijn weinig of geen nieuwe dependencies nodig en het past bij de CSP, want externe API's worden alleen server-side aangeroepen

Wil de klant echt geen pakket, dan is er een **tweede keus**: de app factureert zelf en verstuurt via een toegangspunt-API (bv. Billit als toegangspunt of e-invoice.be). Dat vraagt wel een eigen ADR, een akkoord van de boekhouder en een duidelijk onderhoudscontract, want de app wordt dan het wettelijke facturatiesysteem.

---

## Risico's

**Juridisch en fiscaal**

- Een **fout btw-tarief** (6 % of 21 %, verlegging) betekent dat de installateur btw moet bijbetalen, met boete. De app mag dus alleen **voorstellen**, een mens beslist, en de regels moeten door de boekhouder gevalideerd worden.
- **Ontbrekende vaste vermeldingen** (6 %-verklaring, tekst bij verlegging) of een te late factuur leveren een boete op.
- Een **B2B-factuur buiten Peppol** kost €1.500 tot €5.000 per overtreding, en de klant kan de btw niet aftrekken.
- **De regels veranderen snel:** de bewaartermijn ging van 10 terug naar 7 jaar, de 6 % voor warmtepompen werd in 2026 heringevoerd, e-rapportering komt in 2028 en er zijn halfjaarlijkse Peppol-releases. Wat vandaag klopt, kan over een jaar fout zijn.
- **Aansprakelijkheid van Jurgen:** als de app zelf factureert en er gaat iets mis, kijkt de klant naar de softwareleverancier. Leg in het contract vast wie waarvoor verantwoordelijk is.

**Technisch en onderhoud**

- De API van een pakket kan veranderen of verdwijnen, en de prijzen kunnen stijgen. Kies een pakket met een stabiele, gedocumenteerde API (sandbox, webhooks) en hou de koppeling in één goed afgebakende module.
- De dagelijkse taak kan **wegvallen of dubbel draaien** (Vercel). De verwerking moet idempotent zijn en achterstallig werk inhalen.
- Fouten in de **prijsberekening** zijn moeilijk te zien. Dat vraagt veel unit tests met voorbeelden die door de klant of de boekhouder nagerekend zijn.
- **GDPR:** facturen bevatten persoonsgegevens van particulieren (naam, adres). Controleer bij het pakket of toegangspunt waar de data staat (EU) en sluit een verwerkersovereenkomst.

**Strategisch**

- Pakketten zoals **Robaws** doen nu al planning, werkbonnen, tijdsregistratie, onderhoudscontracten **en** facturatie met Peppol voor installateurs, vanaf ongeveer €59/m. De meerwaarde van maatwerk moet dus duidelijk zijn: specifieke werkwijze, eenvoud, prijs.

---

## Open vragen (voor Jurgen en de klant)

1. **Welk boekhoud- of facturatiepakket** gebruiken de KMO en haar boekhouder nu? Is er al een Peppol-registratie?
2. Welke **verhouding B2B / B2C** heeft de klant? Zijn er syndici, vastgoedbeheerders of andere aannemers bij (verlegging)?
3. Moet er **elke dag** gefactureerd worden, of mag het per week of maand (verzamelfactuur per klant)? Wat is een "afgewerkte taak", en wie keurt goed vóór het factureren?
4. **Prijslogica:** uurtarieven (per technieker of profiel, overuren, weekend), verplaatsingskosten, forfaits, kortingen, materiaal (kostprijs + marge of verkoopprijslijst), onderhoudscontracten met een vaste jaarprijs?
5. Waar komen de **materiaalprijzen** vandaan: uit het pakket, een groothandel of een eigen lijst?
6. Welke **btw-situaties** komen in de praktijk voor? Hoe vaak gaat het om 6 % renovatie, warmtepompen lucht-lucht, toestellen die alleen koelen, of onderhoud? Laat de boekhouder een **beslisboom** valideren, met de exacte wettelijke teksten.
7. Valt **onderhoud of herstelling** van airco onder "werk in onroerende staat" (verlegging, 6 %)? Dat moet de boekhouder bevestigen.
8. Zijn er **voorschotfacturen** of facturen in schijven bij grote projecten?
9. **Hosting** staat in `docs/tech-stack.md` nog op **Open**. Is Vercel (fra1) daar definitief gekozen, en op welk plan (gezien commercieel gebruik en de beperkingen van cron op Hobby)?
10. Als er toch een PDF in de app nodig is (werkbon, concept), mag daarvoor een **nieuwe dependency** komen, en welke?
11. Wie draagt in het contract met de klant de **verantwoordelijkheid** voor de juistheid van de facturen?

---

## Bronnenlijst (selectie)

**Officieel / overheid**

- einvoice.belgium.be: partnerpagina FOD Financiën: https://einvoice.belgium.be/en/partner/fod-financien ; FAQ B2B: https://einvoice.belgium.be/en/FAQ/general-questions-b2b ; softwarelijst: https://einvoice.belgium.be/en/article/software-solutions-sending-receiving-and-processing-electronic-invoices ; geen gratis overheidsoplossing (23-05-2025): https://einvoice.belgium.be/en/article/liste-solutions-long-where-start-solution-government
- Wet van 6 februari 2024 (Belgisch Staatsblad): http://www.ejustice.just.fgov.be/eli/wet/2024/02/06/2024001635/staatsblad
- Persbericht FOD Financiën / FOD Economie (10-04-2025): https://news.belgium.be/nl/node/39724/pdf
- hub.brussels (19-11-2025): https://info.hub.brussels/en/guide/insurance-taxation-accounting/e-invoicing-your-key-questions-answered-2026
- OpenPeppol landenprofiel België (11-04-2025): https://peppol.org/learn-more/country-profiles/belgium
- Peppol BIS Billing 3.0 release notes: https://docs.peppol.eu/poacc/billing/3.0/release-notes/

**Adviesbureaus en organisaties**

- Deloitte (15-07-2025, KB 8-7-2025): https://www.deloitte.com/be/en/services/tax/blogs/royal-decree-on-the-belgian-e-invoicing-mandate-published.html
- Deloitte (31-03-2026, einde tolerantie): https://www.deloitte.com/be/en/services/tax/blogs/e-invoicing-in-belgium-end-of-the-grace-period-and-full-enforcement-of-the-mandate-now-in-effect.html
- KPMG (tolerantie): https://kpmg.com/be/nl/home/insights/2025/12/itx-e-facturatie-fod-financien-kondigt-tolerantieperiode-aan-voor-begin-2026.html
- KPMG (e-rapportering 2028): https://kpmg.com/be/en/insights/my-tax-compass/indirect-tax-insights/belgium-takes-next-step-towards-mandatory-e-reporting.html
- Wolters Kluwer (boetes, 27-08-2025): https://www.wolterskluwer.com/nl-be/expert-insights/e-invoicing-2026-fines-up-to-5000 ; (uitzonderingen, 22-01-2025): https://www.wolterskluwer.com/nl-be/expert-insights/exceptions-to-mandatory-e-invoicing
- RSM (bewaartermijn, 09-06-2026 / 20-11-2026): https://www.rsm.global/belgium/nl/insights/update-over-de-bewaartermijnen-van-btw-documenten-en-verjaringstermijnen
- Baker Tilly (verlegging, 11-01-2023): https://bakertilly.be/nl/news/btw-verlegging-bij-werk-in-onroerende-staat-nieuwe-factuurvermelding-voor-belgische-aannemers/
- OECCBB (circulaire 2026/C/19, 20-01-2026): https://blog.oeccbb.be/nl/article/circulaire-2026c19-betreffende-de-herinvoering-van-een-verlaagd-btw-tarief-voor-de-levering-met-plaatsing-van-warmtepompen/29972
- UNIZO (23-07-2026): https://www.unizo.be/ondernemersgids/financieel/factuur/correct-factureren
- Test-Aankoop (09-02-2026 / 04-06-2026): https://www.test-aankoop.be/geld/belastingen/dossier/btw-voor-werkzaamheden-aan-de-woning

**Leveranciers en techniek** (commercieel, zelf geverifieerd waar mogelijk)

- Billit: https://www.billit.eu/pricing , https://docs.billit.be/docs/get-started , https://www.billit.eu/en-int/link-with-billit/connect-your-software-with-the-billit-peppol-access-point/
- Teamleader: https://support.focus.teamleader.eu/hc/en-150/articles/30083675838609-Frequently-Asked-Questions-Peppol
- Robaws: https://www.g2.com/products/robaws/pricing , https://support.robaws.com/nl/article/peppol-mapping-lyunac
- BankingGeek-vergelijking (17-11-2026): https://bankinggeek.com/nl/beste-facturatieprogramma/
- e-invoice.be (commercieel toegangspunt): https://e-invoice.be/blog/peppol-verplicht-voor-wie
- Banqup (Hermes, nummering): https://www.banqup.com/nl-nl/resources/blog/belgium-retires-the-hermes-platform-why-your-e-invoicing-strategy-must-change-before-2026 , https://www.banqup.com/nl-be/resources/blog/hoe-facturen-nummeren
- Vercel Cron: https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing , https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs ; Puppeteer op Vercel: https://vercel.com/kb/guide/deploying-puppeteer-with-nextjs-on-vercel
- Supabase Cron: https://supabase.com/docs/guides/cron
- PostgreSQL numeric: https://www.postgresql.org/docs/19/datatype-numeric.html ; nummering zonder gaten (Cybertec): https://cybertec-postgresql.com/en/?p=41348
