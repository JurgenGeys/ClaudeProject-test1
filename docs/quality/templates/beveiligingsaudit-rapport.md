# Beveiligingsaudit <project>, <maand jjjj>

<!--
Sjabloon voor de agent `security-auditor`. Kopieer naar `docs/quality/security-assessment-<jjjj-mm>.md`
en vul in. Verwijder de uitleg tussen commentaartekens. Geen geheimen in dit rapport: noem de plaats
en het soort, nooit de waarde.
-->

|                   |                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------- |
| **Onderwerp**     | <toepassing, framework, database, hosting met versies>                                |
| **Versie**        | `main` op commit `<hash>`                                                             |
| **Datum**         | <dd maand jjjj>                                                                       |
| **Auditor**       | <agent/persoon>                                                                       |
| **Aanpak**        | <wat gelezen en wat lokaal geprobeerd; expliciet: geen test tegen de online omgeving> |
| **Norm**          | OWASP ASVS 4.0.3, niveau 2, en OWASP Top 10                                           |
| **Vorig rapport** | <verwijzing, of "eerste audit">                                                       |

## 1. Samenvatting (voor een niet-programmeur)

**Wat goed is.** <maximaal vijf zinnen in gewone taal>

**Wat de risico's zijn.** <genummerde lijst, elk met de bevindingscode>

**Wat eerst.** <geordend lijstje>

**Advies.** <mag dit zo naar de klant, of eerst oplossen? De beslissing is van Jurgen.>

| Ernst   | Aantal | Open | Opgelost |
| ------- | ------ | ---- | -------- |
| Kritiek |        |      |          |
| Hoog    |        |      |          |
| Middel  |        |      |          |
| Laag    |        |      |          |
| Info    |        |      |          |

## 2. Dreigingsmodel

### 2.1 Assets

| Asset | Waar | Gevoeligheid |
| ----- | ---- | ------------ |

### 2.2 Actoren

| Actor | Wat kan hij al | Belangrijkste dreiging |
| ----- | -------------- | ---------------------- |

### 2.3 Vertrouwensgrenzen

1. <bv. browser en hosting>

### 2.4 STRIDE in het kort

|                            | Dreiging | Maatregel in de code | Restrisico |
| -------------------------- | -------- | -------------------- | ---------- |
| **S**poofing               |          |                      |            |
| **T**ampering              |          |                      |            |
| **R**epudiation            |          |                      |            |
| **I**nformation disclosure |          |                      |            |
| **D**enial of service      |          |                      |            |
| **E**levation of privilege |          |                      |            |

## 3. Toetsing aan OWASP ASVS 4.0.3 niveau 2

Legende: **V** voldaan, **D** deels, **N** niet voldaan, **NV** niet van toepassing (met reden), **?** niet na te
gaan zonder dashboard of omgeving (met wie het moet nakijken). Bewijs: bestand en regel, de test of CI-job die
het afdwingt, en de proef die je zelf deed. "Staat in de code" is geen bewijs dat het werkt.

<!-- Eén tabel per hoofdstuk: V1, V2, V3, V4, V5, V7, V8, V9, V10, V12, V13, V14. -->

### V1 Architectuur

| Eis | Status | Bewijs (code, test, proef) |
| --- | ------ | -------------------------- |

## 4. OWASP Top 10, controle op volledigheid

| Categorie                                      | Status | Verwijzing (ASVS-eis of bevinding) |
| ---------------------------------------------- | ------ | ---------------------------------- |
| A01 Broken Access Control                      |        |                                    |
| A02 Cryptographic Failures                     |        |                                    |
| A03 Injection                                  |        |                                    |
| A04 Insecure Design                            |        |                                    |
| A05 Security Misconfiguration                  |        |                                    |
| A06 Vulnerable and Outdated Components         |        |                                    |
| A07 Identification and Authentication Failures |        |                                    |
| A08 Software and Data Integrity Failures       |        |                                    |
| A09 Security Logging and Monitoring Failures   |        |                                    |
| A10 Server-Side Request Forgery                |        |                                    |

## 5. Bevindingen

Ernst: **Kritiek** (anoniem persoon kan rechtstreeks gegevens lezen of wijzigen), **Hoog** (realistisch
misbruik of kritieke verdediging ontbreekt), **Middel**, **Laag**, **Info**. Beargumenteer Kritiek en Hoog.

### Kritiek

Geen. <of lijst>

### Hoog

#### H1. <korte titel>

- **Beschrijving.**
- **Bewijs (proef).**
- **Impact.**
- **Reproductie.**
- **Voorstel.** <vermeld of een beslissing of instelling van Jurgen nodig is>
- **Opvolging.** Issue #<nummer>. Status: open | opgelost in PR #<nummer> (<datum>) | aanvaard door Jurgen (<datum>, reden).

### Middel

#### M1. <korte titel>

<zelfde velden>

### Laag

#### L1. <korte titel>

<zelfde velden>

### Info

- **I1.** <opmerking of positieve vaststelling, met bewijs>

## 6. Wat deze audit niet kon nagaan

| Onderwerp | Waarom niet | Wie kijkt het na | Issue |
| --------- | ----------- | ---------------- | ----- |

<!-- Verplicht: dashboards (Supabase, Vercel, GitHub), mail, e2e-tests die Docker vragen, enz. -->

## 7. Opvolging

| Code | Titel | Ernst | Issue | Status | PR  |
| ---- | ----- | ----- | ----- | ------ | --- |

## 8. Testresultaten tijdens de audit

<`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:db`, `pnpm build`: wat gedraaid is en het resultaat; wat niet.>
