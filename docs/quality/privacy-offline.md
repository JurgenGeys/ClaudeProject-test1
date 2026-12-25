# Privacy: klantgegevens op de gsm van de technieker

Aanvulling op de privacydocumentatie van de klant (#88, KO-10, KO-13; ADR-0013). Beschrijft de stand na fase 1
(raadplegen). Fase 2 (oppikken en afmelden zonder verbinding) vult dit aan.

## Doel

De technieker kan zijn werk van vandaag bekijken zonder internetverbinding.

## Wie en waar

Enkel accounts met de rol technieker. De gegevens staan in de browser of in de app op het beginscherm van zijn gsm,
ook als dat een **privégsm** is. Op een iPhone bewaart enkel de app op het beginscherm iets, Safari niet. Ook op een
laptop bewaart de app een kopie als een technieker zich daar aanmeldt. Kantoor bewaart niets op het toestel.

## Wat

| Gegevens        | Inhoud                                                                                                                                                                                              |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Taken           | Eigen toegewezen taken van vandaag en eigen opgepikte taken: nummer, status, soort werk, datum, startuur, duur, adres van het werk, instructies, tijdstip van oppikken en van de laatste wijziging. |
| Van de klant    | Naam, telefoonnummer en de opmerkingen bij de klant.                                                                                                                                                |
| Van het account | Id en naam van de technieker; id, begin en einde van de aanmelding.                                                                                                                                 |
| Overige         | Telefoonnummer van kantoor, tijdstip van de laatste bijwerking, "Niet nu" bij de tip over het beginscherm, een markering tijdens het uitloggen.                                                     |

Niet bewaard: taken of uren van collega's, taken voor later, historiek, de klantenlijst, exports, e-mailadressen en
wachtwoorden. De app vraagt geen toegang tot contacten, foto's of locatie. De bewaarde bestanden van de app zelf
(voor het openen zonder verbinding) bevatten geen persoonsgegevens.

## Hoe lang en hoe gewist

| Wanneer                                                                                           | Wat er gewist wordt                             |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Een taak hoort er niet meer bij (afgewerkt, geannuleerd, aan een collega, niet meer voor vandaag) | Die taak, bij de volgende bijwerking            |
| De aanmelding bestaat niet meer                                                                   | Alles, bij het volgende contact met de server   |
| Uitloggen (met of zonder verbinding)                                                              | Alle gegevens en de sleutel                     |
| De aanmelding is ouder dan 7 dagen                                                                | Alles, bij het openen of terwijl de app open is |
| Het account is uitgeschakeld                                                                      | Alles, bij het volgende contact met de server   |
| Een ander account gebruikt de app op hetzelfde toestel                                            | Alles van het vorige account                    |

"Niet nu" bij de tip is geen persoonsgegeven en blijft staan.

## Beveiliging

De gegevens zijn versleuteld (AES-GCM) met een sleutel die niet uit de browser geëxporteerd kan worden, en gaan over
https naar de gsm. De antwoorden van de server met klantgegevens krijgen `Cache-Control: no-store`.

## Wat dit niet beschermt

- Wie de ontgrendelde gsm in handen heeft terwijl de technieker aangemeld is, ziet de gegevens. De sleutel staat op
  hetzelfde toestel. De app eist geen schermvergrendeling en meldt niet automatisch af (aanvaard, KO-2, KO-4).
- **De 7 dagen worden pas uitgevoerd als de app opent.** Wordt ze niet meer geopend, dan blijven de versleutelde
  gegevens op het toestel staan.
- Een gsm die nooit meer verbinding maakt, krijgt het wissen na uitschakelen niet door. Wie de klok van de gsm
  terugzet, kan offline langer lezen.
- Op een iPhone zijn Safari en de app apart aangemeld: uitloggen in de ene meldt de andere niet af.

## Afspraken die de klant zelf maakt

Bij een verloren gsm: schakel het account uit (dat wist bij het volgende contact) en laat de technieker de gsm
vergrendelen of wissen met de functie van de telefoon. Vraag techniekers een schermvergrendeling te gebruiken en uit te
loggen voor ze een toestel doorgeven. Informeer techniekers dat klantgegevens tijdelijk op hun privégsm kunnen staan.
