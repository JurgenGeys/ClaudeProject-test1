# Huisstijl <project>

<!--
Sjabloon voor de fase "huisstijl" van de designer. Kopieer naar `docs/design/huisstijl.md`.
Start vanaf de Elmija-basisstijl zodra die bestaat; tot dan vanaf het standaard shadcn-thema in
`src/app/globals.css`. Elke kleurwaarde moet rechtstreeks als CSS-variabele in `src/app/globals.css`
kunnen. Heeft de klant geen huisstijl: markeer alles als "Voorstel".
-->

|               |                                                                    |
| ------------- | ------------------------------------------------------------------ |
| **Project**   | <naam>                                                             |
| **Status**    | <Voorstel / ter goedkeuring door Jurgen en de klant / goedgekeurd> |
| **Gebaseerd** | <aangeleverde huisstijl van de klant, of "eenvoudig voorstel">     |
| **Datum**     | <dd maand jjjj>                                                    |
| **Voorbeeld** | `docs/design/screens/huisstijl/index.html`                         |

## 1. Uitgangspunten

<Wat de klant aanleverde (logo, kleuren, lettertype, toon, waar al gebruikt) en wat ontbreekt; verwijs naar
de klantvragen (issues). Toon: bv. "je" of "u", formeel of informeel.>

## 2. Kleurtokens

Waarden als CSS-variabelen voor `src/app/globals.css` (shadcn-thema), in `oklch()`; de bronwaarde van de klant (hex) staat in de laatste kolom.

| Token                                                                                                                                  | Licht (`oklch`) | Donker (`oklch`, indien gewenst) | Hex klant (ter info) | Gebruik |
| -------------------------------------------------------------------------------------------------------------------------------------- | --------------- | -------------------------------- | -------------------- | ------- |
| `--primary` / `--primary-foreground`                                                                                                   |                 |                                  |                      |         |
| `--accent` / `--accent-foreground`                                                                                                     |                 |                                  |                      |         |
| `--background` / `--foreground` (tekst)                                                                                                |                 |                                  |                      |         |
| `--border`, `--input`, `--ring`                                                                                                        |                 |                                  |                      |         |
| `--muted` / `--muted-foreground`                                                                                                       |                 |                                  |                      |         |
| `--destructive` (fout)                                                                                                                 |                 |                                  |                      |         |
| Waarschuwing                                                                                                                           |                 |                                  |                      |         |
| Succes                                                                                                                                 |                 |                                  |                      |         |
| Statuskleuren uit de analyse (voorbeeld testapp: Open, Toegewezen, Opgepikt, Afgewerkt, Gefactureerd, Geannuleerd): één rij per status |                 |                                  |                      |         |
| `--radius` (afronding)                                                                                                                 |                 |                                  |                      |         |

```css
/* Klaar om over te nemen in src/app/globals.css */
:root {
}
```

## 3. Lettertype

<Systeemlettertype of zelf gehost lettertype (bestand, licentie). Geen externe fontdienst: privacy en CSP.
Groottes en gewichten voor titel, tekst en kleine tekst.>

## 4. Logo, favicon en app-icoon

| Onderdeel                                 | Bestand | Opmerking |
| ----------------------------------------- | ------- | --------- |
| Logo, licht (met en zonder tekst)         |         |           |
| Logo, donker (met en zonder tekst)        |         |           |
| Favicon                                   |         |           |
| App-icoon voor het beginscherm van de gsm |         |           |

<Minimale ruimte rond het logo, minimale grootte, wat niet mag.>

## 5. Supabase-e-mailsjablonen

Enkel de mails die kunnen vertrekken (zelf aanmelden staat uit, dus geen "e-mail bevestigen"). Nederlands, in
huisstijl, zonder externe afbeeldingen of lettertypen, voor `supabase/templates/`. Behoud de link
`{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=…` (zie de README; `{{ .ConfirmationURL }}` werkt niet met
onze stroom). Mailprogramma's kennen geen CSS-variabelen: gebruik vaste waarden uit de tokens. Een nieuw
sjabloon vraagt een blok `[auth.email.template.*]` in `supabase/config.toml` en een regel in de README.

| Sjabloon             | Bestand | Onderwerp van de mail | Tekst (kort) |
| -------------------- | ------- | --------------------- | ------------ |
| Uitnodiging          |         |                       |              |
| Wachtwoord vergeten  |         |                       |              |
| E-mailadres wijzigen |         |                       |              |
| Reauthentication     |         |                       |              |

## 6. Contrastcontrole (WCAG 2.1 AA)

Eis: 4,5 : 1 voor tekst, 3 : 1 voor grote tekst en voor UI-onderdelen (randen van invoervelden, focusring).
`src/app/contrast.test.ts` meet enkel het blok `:root` (licht). Donker meet je met de hand of met axe; zeg welke
van de twee. De focusring meet je zoals getekend (50 % dekking, `ring-ring/50`), niet de kale tokenkleur.

| Paar (voorgrond op achtergrond)                      | Soort        | Licht | Donker | Eis   | Haalt het? |
| ---------------------------------------------------- | ------------ | ----- | ------ | ----- | ---------- |
| Tekst op achtergrond                                 | tekst        |       |        | 4,5:1 |            |
| Primaire knoptekst op primair                        | tekst        |       |        | 4,5:1 |            |
| Gedempte tekst op achtergrond                        | tekst        |       |        | 4,5:1 |            |
| Randen van invoervelden op achtergrond               | UI-onderdeel |       |        | 3:1   |            |
| Focusring (50 % dekking) op achtergrond en op accent | UI-onderdeel |       |        | 3:1   |            |
| Elke statuskleur: tekst op label                     | tekst        |       |        | 4,5:1 |            |
| Fout, waarschuwing, succes: tekst                    | tekst        |       |        | 4,5:1 |            |

<Hoe gemeten (tool of formule). Een paar dat niet haalt, wordt aangepast; geen uitzondering zonder motivatie.>

## 7. Goedkeuring

- [ ] Jurgen: <datum>
- [ ] Klant: <datum>
