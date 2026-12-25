# Toestelchecklist: offline raadplegen (iPhone en Android)

Manuele controle van fase 1 van offline werken (BT-O08, issue #287) op echte toestellen. De automatische tests draaien
Chromium en WebKit op Linux, over http. Dat is niet hetzelfde als een iPhone of een Android-gsm over https (KO-9).

**Wanneer:** vóór de eerste klantlevering, en opnieuw na een wijziging aan `public/sw.js`, het manifest, het uitloggen
of de opslag op de gsm. **Stand:** nog niet uitgevoerd. Jurgen heeft voorlopig geen iPhone (25/12/2026): deel B is
zo geschreven dat iemand met een geleende iPhone het kan uitvoeren. Dat deel bevat ook de test uit #338.

## Voorbereiding (wie de test organiseert)

- [ ] De testomgeving (Vercel, https) draait de laatste `main`. Enkel verzonnen gegevens.
- [ ] Een technieker-account enkel voor deze test, met een eigen wachtwoord dat nergens anders gebruikt wordt.
- [ ] Voor die technieker: twee taken vandaag (met telefoonnummer, adres en instructies) en één taak morgen.
- [ ] Een tweede persoon of een laptop, aangemeld als kantoor, om tijdens de test een taak te wijzigen.
- [ ] Controleer op een laptop dat Vercel de header van `sw.js` doorgeeft:
  1. Open Chrome en typ het adres van de testomgeving met `/sw.js` erachter. Je ziet een pagina vol programmacode.
  2. Druk op **F12** (Mac: **Cmd+Option+I**). Er opent een paneel; kies bovenaan **Network** (of **Netwerk**).
  3. Druk op **F5** (Mac: **Cmd+R**) om de pagina opnieuw te laden.
  4. Klik in de lijst op de regel **sw.js** en dan op **Headers**.
  5. Zoek onder **Response Headers** de regel **cache-control**. Daarin moet **no-cache** staan.

**Wie een toestel uitleent** hoeft enkel de testomgeving te openen. Meld je enkel aan met het testaccount, laat de
telefoon het wachtwoord niet bewaren, en doe achteraf "Opruimen" (onderaan).

Noteer per toestel: datum, uitvoerder, model, versie van iOS of Android, en de browser met versie.

"Vliegtuigmodus aan" betekent ook: wifi uit. "App helemaal sluiten" betekent: ze uit de lijst met open apps vegen.

## A. Android (Chrome)

| #   | Doe                                                                                                                                                                                              | Verwacht                                                                                                                  | Ok / niet ok |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------ |
| A1  | Open de testomgeving in Chrome en meld je aan als de testtechnieker                                                                                                                              | "Mijn taken", met de tip over het beginscherm en **Niet nu**                                                              |              |
| A2  | Tik op **Hoe?** en volg de stappen                                                                                                                                                               | De uitleg klopt met de menu's van dit toestel; er komt een icoon "<bedrijfsnaam> Planning" met de beginletter             |              |
| A3  | Sluit Chrome en open de app via het icoon                                                                                                                                                        | Ze opent zonder adresbalk (US-48 AC-1)                                                                                    |              |
| A4  | Vliegtuigmodus aan, app helemaal sluiten, opnieuw openen via het icoon                                                                                                                           | "Mijn taken" met "Offline · bijgewerkt vandaag om …"; geen foutpagina van de browser                                      |              |
| A5  | Open een taak, tik op het telefoonnummer en dan op **Open in kaarten**                                                                                                                           | Dezelfde gegevens als online; de bel-app en de kaarten-app openen                                                         |              |
| A6  | Tik op de tab **Afgewerkt**                                                                                                                                                                      | "Niet beschikbaar zonder verbinding"                                                                                      |              |
| A7  | Gsm uit en weer aan, nog in vliegtuigmodus, open de app                                                                                                                                          | De taken staan er nog                                                                                                     |              |
| A7a | Vliegtuigmodus uit, open "Mijn taken". Zet ze weer aan **zonder de app te sluiten** en tik op de taak van morgen (die je nog niet opende)                                                        | "Deze taak is niet beschikbaar zonder verbinding."; geen foutpagina (US-40 AC-4). Tik daarna op **Terug naar mijn taken** |              |
| A8  | Kantoor wijzigt de instructies van een taak; zet de vliegtuigmodus uit                                                                                                                           | De offline-balk verdwijnt en de nieuwe instructies staan er, zonder dat je iets doet                                      |              |
| A9  | Online: tik op **Uitloggen**, daarna op de terugknop van de gsm                                                                                                                                  | "Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm."; terug toont geen taken                       |              |
| A10 | Vliegtuigmodus aan, open de app                                                                                                                                                                  | Geen taken of klantgegevens (een melding "geen verbinding" van het toestel is goed)                                       |              |
| A11 | Meld opnieuw aan, zet de vliegtuigmodus aan en tik op **Uitloggen**                                                                                                                              | "Je bent uitgelogd." zonder namen of taken                                                                                |              |
| A12 | Terugknop, app sluiten en openen; daarna vliegtuigmodus uit en opnieuw openen                                                                                                                    | Nooit taken te zien; met verbinding komt het aanmeldscherm                                                                |              |
| A13 | Meld aan, laat kantoor het testaccount uitschakelen, open de app met verbinding                                                                                                                  | "Je account is uitgeschakeld. Neem contact op met kantoor."; daarna ook offline geen taken                                |              |
| A14 | Kantoor schakelt het account weer in. Typ in Chrome het adres van de testomgeving (niet via het icoon), meld je aan, wacht tot de taken er staan, zet de vliegtuigmodus aan en herlaad de pagina | "Mijn taken" met "Offline · bijgewerkt vandaag om …": offline werkt ook in de browser (A52)                               |              |

## B. iPhone (Safari en de app op het beginscherm)

| #    | Doe                                                                                                                                       | Verwacht                                                                                                                  | Ok / niet ok |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------ |
| B1   | Open de testomgeving in **Safari** en meld je aan als de testtechnieker                                                                   | "Mijn taken" met de balk "Werk je soms zonder bereik?" (US-48 AC-3)                                                       |              |
| B2   | Tik op **Uitloggen** (test uit #338)                                                                                                      | Aanmeldpagina met "Je bent uitgelogd. Er staan geen taken of klantgegevens meer op deze gsm."                             |              |
| B3   | Tik op de terugknop van Safari (test uit #338)                                                                                            | Geen taken                                                                                                                |              |
| B4   | Vliegtuigmodus aan en open de testomgeving opnieuw (test uit #338)                                                                        | Geen taken of klantgegevens (de foutmelding van Safari is goed: Safari bewaart hier niets)                                |              |
| B5   | Vliegtuigmodus uit, meld aan in Safari, tik op **Hoe?** en volg de stappen                                                                | De uitleg klopt met de menu's van dit toestel; icoon "<bedrijfsnaam> Planning" met de beginletter                         |              |
| B6   | Open de app via het icoon                                                                                                                 | Zonder adresbalk; je moet opnieuw aanmelden (US-48 AC-1, AC-3)                                                            |              |
| B7   | Meld aan in de app, wacht tot de taken er staan, sluit de app en open ze nog eens                                                         | "Mijn taken", zonder balk over het beginscherm                                                                            |              |
| B8   | Vliegtuigmodus aan, app helemaal sluiten, opnieuw openen via het icoon                                                                    | "Mijn taken" met "Offline · bijgewerkt vandaag om …"; geen foutpagina                                                     |              |
| B9   | Open een taak, tik op het telefoonnummer en dan op **Open in kaarten**                                                                    | Dezelfde gegevens als online; bellen en kaarten openen; terugkeren in de app werkt                                        |              |
| B10  | Tik op de tab **Afgewerkt**                                                                                                               | "Niet beschikbaar zonder verbinding"                                                                                      |              |
| B11  | Gsm uit en weer aan, nog in vliegtuigmodus, open de app                                                                                   | De taken staan er nog                                                                                                     |              |
| B11a | Vliegtuigmodus uit, open "Mijn taken". Zet ze weer aan **zonder de app te sluiten** en tik op de taak van morgen (die je nog niet opende) | "Deze taak is niet beschikbaar zonder verbinding."; geen foutpagina (US-40 AC-4). Tik daarna op **Terug naar mijn taken** |              |
| B12  | Kantoor wijzigt de instructies van een taak; zet de vliegtuigmodus uit                                                                    | De offline-balk verdwijnt en de nieuwe instructies staan er, zonder dat je iets doet                                      |              |
| B13  | Online: tik op **Uitloggen** en veeg vanaf de linkerrand (terug)                                                                          | "Je bent uitgelogd…" met "Ben je ook in Safari aangemeld? Log daar apart uit."; terug toont geen taken                    |              |
| B14  | Vliegtuigmodus aan en open de app                                                                                                         | Geen taken of klantgegevens                                                                                               |              |
| B15  | Meld opnieuw aan, zet de vliegtuigmodus aan en tik op **Uitloggen**                                                                       | "Je bent uitgelogd." zonder namen of taken                                                                                |              |
| B16  | Veeg terug, sluit en open de app; daarna vliegtuigmodus uit en opnieuw openen                                                             | Nooit taken te zien; met verbinding komt het aanmeldscherm                                                                |              |
| B17  | Meld aan in de app, laat kantoor het testaccount uitschakelen, open de app                                                                | "Je account is uitgeschakeld. Neem contact op met kantoor."; daarna ook offline geen taken                                |              |

## C. De volgende dag (beide toestellen, als het toestel zo lang beschikbaar is)

| #   | Doe                                                                                                                                           | Verwacht                                                                   | Ok / niet ok |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------ |
| C1  | Meld aan en wacht tot de taken er staan. Zet **meteen** de vliegtuigmodus aan en sluit de app. Open ze de volgende dag, nog in vliegtuigmodus | Waarschuwing "Offline · Deze gegevens zijn van gisteren …"                 |              |
| C2  | Laat de vliegtuigmodus aan en open de app meer dan 7 dagen na het aanmelden                                                                   | "Je sessie is verlopen. Meld je opnieuw aan."; geen taken of klantgegevens |              |

## Uitweg bij een vastzittend uitloggen

Alleen als de melding **"Uitloggen is nog niet helemaal klaar"** terugkomt nadat je op **Opnieuw proberen** tikte en
de app helemaal sloot en opnieuw opende. Wis dan de websitegegevens van de app. De menunamen verschillen per versie:
ga ze bij de test na en vul ze hier aan.

- **Android, Chrome:** Chrome, **⋮**, **Instellingen**, **Site-instellingen**, **Alle sites** (of "Gegevensopslag"),
  het adres van de app, **Verwijderen en resetten**.
- **iPhone, app op het beginscherm:** hou het icoon ingedrukt, **Verwijder app**, en zet ze opnieuw op het beginscherm
  vanuit Safari (stappen onder "Werken zonder verbinding").
- **iPhone, Safari:** **Instellingen**, **Apps**, **Safari**, **Geavanceerd**, **Websitedata**, het adres van de app,
  verwijderen (oudere iOS: **Instellingen**, **Safari**).

- [ ] Menunamen op Android nagegaan en de gegevens zijn echt weg.
- [ ] Menunamen op iPhone nagegaan; het verwijderen van het icoon wist ook de gegevens (opnieuw aanmelden is nodig).

## Opruimen

- [ ] Uitgelogd in de app **en** in Safari of Chrome.
- [ ] Icoon van het beginscherm verwijderd en de websitegegevens gewist (zie hierboven).
- [ ] Kantoor schakelt het testaccount uit.

## Niet als fout melden

- Oppikken en afmelden kan enkel met verbinding (fase 2).
- Het aanmeldscherm zegt zonder verbinding nog niet "Geen verbinding. Aanmelden kan zodra…" (#326).
- Het icoon en de naam zijn tijdelijk, tot de huisstijl goedgekeurd is (#227).

## Na de controle

Meld het resultaat in het issue van deze test (en B2 tot B4 ook in #338). Elke "niet ok" wordt een issue.

De controle verandert de specificatie niet vanzelf. Slagen A3 en B6, dan kan een kleine pull request de markering
**Gepland** van **US-48 AC-1** weghalen en "US-48 AC-1" in de naam zetten van de manifesttest in
`e2e/offline-shell.spec.ts`. **US-48 AC-2** blijft Gepland tot fase 2: deze lijst controleert enkel het raadplegen.
**US-43 AC-1 tot AC-3** blijven Gepland tot BT-O14 (wachtrij), ook als A9 tot A13 en B13 tot B17 slagen.
