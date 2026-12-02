# Verification record

Every figure that appears on this site or in the accompanying slide deck,
where it came from, how it was checked, and what it cannot support.

Compiled 2 December 2026. Recomputed from the three CSVs in `data/raw/`, which
are the same files the charts are built from and the same files offered for
download on `method.html`.

---

## 1. Reconciliation against the shipped data

Recomputed with `python3 -I` from `data/raw/`, not copied from the deck:

| Claim as published | Recomputed | Status |
|---|---|---|
| Transactions +241%, 2020→2024 | 240.9% | matches |
| Value +287%, 2020→2024 | 287.0% | matches |
| Accounts opened +164%, 2020→2024 | 164.0% | matches |
| Active accounts +80%, 2020→2024 | 79.6% | matches |
| About 36% compound annual growth in transactions | 35.9% | matches |
| Activity rate 45.4% in 2020 | 45.43% | matches |
| Activity rate 30.9% in 2024 | 30.90% | matches |
| Activity rate fell 14.5 points | 14.5 | matches |
| 69% of accounts dormant at end-2024 | 69.10% | matches (rounded down) |
| Niger activity rate 4.5% | 4.53% | matches |
| Guinea-Bissau activity rate 68.0% | 67.99% | matches |
| Senegal account ownership 76%, Niger 15% | 76, 15 | matches |

## 2. The two independent checks

**Check 1 — country figures sum to the published union totals, exactly.**

| Column | Sum of eight countries | BCEAO published union total |
|---|---|---|
| Accounts opened, 2024 | 248,710,918 | 248,710,918 |
| Accounts opened, 2023 | 209,025,380 | 209,025,380 |
| Active accounts, 2024 | 76,863,533 | 76,863,533 |

Not approximately. To the single account, on all three columns. A transcription
error anywhere in the country table would have broken at least one of them.

**Check 2 — the activity-rate formula reproduces the regulator's own.**

Dividing active accounts by accounts opened, year by year, returns the BCEAO's
published *taux d'activité* to two decimals for every year in the series:
37.77% (2018), 43.64% (2019), 45.43% (2020), 43.79% (2021), 41.58% (2022),
32.95% (2023), 30.90% (2024). The ratio is therefore calculated the way the
regulator calculates it, not a reinvention of it.

## 3. The Niger figure, checked twice

A 4.53% activity rate on 9,746,822 opened accounts is an outlier by a wide
margin, so it was not used until it had been verified two independent ways.

1. Niger's column sums exactly into the union total (check 1 above). An error in
   Niger's row would have shown up as a mismatch.
2. The report separately states that Niger's active accounts grew 66.25% over
   the year. Working backwards, 441,764 ÷ 1.6625 = 265,723 at end-2023, which
   multiplied forward returns exactly 441,764.

There is no footnote against the figure and no reported data break in the
series. The figure stands. It is flagged on the chart in a separate colour and
carries a direct value label, so it is never carried silently.

## 4. Per chart

Each entry: what it measures · source · reporting year · units · calculation ·
interpretation · why it matters · limitations.

### A1 — Access to electricity, 2024
- **Measures** the share of the population with an electricity connection.
- **Source** World Bank, *Access to electricity (% of population)*, indicator
  `EG.ELC.ACCS.ZS`, obtained via TheGlobalEconomy.com, which redistributes World
  Bank data. The World Bank's own file endpoint was unreachable from this
  project's network; the substitution is disclosed, not hidden.
- **Year** 2024 values. **Units** per cent of total population, all ages.
- **Calculation** none; reported as published.
- **Reading** a 61.6-point spread, Niger 21.3% to Senegal 82.9%. Four of eight
  states below 50%.
- **Why it matters** a wallet needs a charged handset. This is the floor
  condition for any digital instrument, and it is not uniform across the union.
- **Limits** Mali fell from 54.5% (2023) and Burkina Faso rose from 21.7%.
  One-year swings that large are more likely methodology revisions than real
  change, and the chart says so on its face rather than smoothing them away.
  Access to a connection is not reliable supply, which this indicator does not
  measure.

### A2 — Used the internet in the past 3 months, 2024
- **Measures** the share of adults 15+ who used the internet at least once in
  the three months before the survey.
- **Source** Global Findex Database 2025, Appendix B, Table B.1 (Klapper,
  Singer, Starita and Norris, 2025). Fieldwork by Gallup over calendar 2024.
- **Year** surveyed 2024, published 2025. **Units** per cent of adults 15+.
- **Calculation** none; reported as published.
- **Reading** Senegal 70% against Niger 16%, more than fourfold.
- **Why it matters** it tracks electricity access closely, which is why no
  composite readiness index is needed to see the pattern — and why building one
  would have hidden it.
- **Limits** Guinea-Bissau not surveyed, marked missing rather than estimated.
  Self-report, not metered usage.

### A3 — Account ownership, 2024
- **Measures** the share of adults 15+ with an account at a bank or similar
  institution, or a mobile money account. A survey of **people**.
- **Source** Global Findex Database 2025, Appendix B, Table B.1.
- **Year** surveyed 2024, published 2025. **Units** per cent of adults 15+.
- **Calculation** none; reported as published.
- **Reading** Senegal 76%, Niger 15%.
- **Why it matters** it is the clearest single statement that the union is not
  one market for this purpose. A union-wide instrument would launch into eight
  readiness environments at once.
- **Limits** must never be confused with the BCEAO's accounts-opened count. One
  counts people who say they hold an account; the other counts wallets
  registered with supervised issuers, and one person can hold several. The two
  never appear on the same chart anywhere in this project. Guinea-Bissau not
  surveyed.

### A4 — Mobile phone ownership, 2024
- **Measures** the share of adults 15+ who own a mobile phone.
- **Source** Global Findex Database 2025, Appendix B, Table B.1. Used in place
  of per-country mobile money account ownership, which the report publishes only
  as a map (Map 2.1.2) without figures. Stated on the chart.
- **Year** surveyed 2024, published 2025. **Units** per cent of adults 15+.
- **Calculation** none; reported as published.
- **Reading** 77% to 89% in seven of eight states; Niger 54%.
- **Why it matters** the handset is not the barrier anywhere except Niger, which
  narrows the inclusion case for a new instrument considerably.
- **Limits** owning a phone is not owning a smartphone and the indicator does
  not separate the two. Guinea-Bissau not surveyed.

### B1 — Mobile money transactions, volume
- **Measures** how many payments were made per year across the union.
- **Source** BCEAO, *Rapport annuel sur l'évolution des services financiers
  numériques dans l'UEMOA*, editions covering 2018–2022, 2023 and 2024, Annex 3.
- **Year** 2018 to 2024, annual. **Units** billions of transactions per year.
- **Calculation** published counts ÷ 1,000,000,000 for display. 11,921,750,329
  in 2024 → 11.9 bn.
- **Reading** 3.50 bn (2020) to 11.92 bn (2024), +241%, still steepening.
- **Why it matters** it rules out one specific argument for an e-CFA — that
  payments in West Africa are broken and need replacing. They are not broken.
- **Limits** the 2018–2022 edition labels the count *volume des transactions*
  and the 2024 edition reports the same series; a labelling difference, checked
  for breaks, not a definitional one. Growth alone cannot prove an e-CFA is
  unnecessary; those are different claims, and the site says so.

### B2 — Mobile money transactions, value
- **Measures** how much money moved per year across the union.
- **Source** same reports, Annex 3, line *Valeur des transactions (milliards
  FCFA)*.
- **Year** 2018 to 2024, annual. **Units** trillions of XOF per year.
- **Calculation** published billions ÷ 1,000. 160,415 bn XOF (2024) → 160.4 tn.
- **Reading** 41.5 tn (2020) to 160.4 tn (2024), +287%. Value outgrew volume, so
  the average transaction also got larger.
- **Why it matters** the rail is carrying real economic weight, not just a high
  count of trivial transfers.
- **Limits** nominal CFA francs, not inflation-adjusted, so part of the rise is
  price level rather than real activity. The volume chart is the cleaner measure
  of whether more payments are happening, and that is the one the argument
  leans on.

### C1 — Activity rate of mobile money accounts, end-2024
- **Measures** active accounts as a share of accounts ever opened, by country.
  Active = at least one transaction in the previous 90 days (BCEAO's own
  definition).
- **Source** BCEAO, *Rapport annuel services financiers numériques 2024*,
  Annexes 2 and 4.
- **Year** end-2024 position. **Units** per cent of accounts opened.
- **Calculation** active ÷ opened. Union: 76,863,533 ÷ 248,710,918 = 30.9%.
- **Reading** Niger 4.5% (9.7 mn opened, 441,764 active); Guinea-Bissau highest
  at 68.0% and also the smallest market; union average 30.9%.
- **Why it matters** this is evidence from inside the currency union the e-CFA
  would cover, measured by the BCEAO, on infrastructure that already works. A
  sceptic can dismiss Nigeria as foreign. This is not foreign.
- **Limits** accounts are wallets, not unique individuals; multi-homing is
  common, so the counts overstate people — which strengthens the dormancy
  finding rather than weakening it, and is therefore the conservative direction
  for this paper's own argument. No explanation is offered for Guinea-Bissau's
  high rate, because none could be verified.

### C2 — The activity rate is falling as the system grows
- **Measures** the union-wide activity rate year by year.
- **Source** same reports, Annexes 2 and 4, 2018 to 2024.
- **Year** 2018 to 2024, annual. **Units** per cent of accounts opened.
- **Calculation** active ÷ opened each year; reproduces the BCEAO's published
  *taux d'activité* to two decimals for every year (check 2 above).
- **Reading** peaked at 45.4% in 2020, fell to 30.9% by 2024. Accounts opened
  +164% against active accounts +80%: almost all growth is registrations.
- **Why it matters** it is the test of whether dormancy is a teething problem or
  a structural one. Five years of data say structural. A new instrument does not
  solve a usage problem; it inherits it and pays a build cost for the privilege.
- **Limits** a falling rate could in principle be caused by a change in how
  issuers report closed or duplicate wallets rather than by behaviour. No such
  change is footnoted in the reports and the country figures reconcile exactly,
  but the possibility cannot be excluded from published aggregates alone.

## 5. Missing data, recorded

| What | Where it bites | What was done |
|---|---|---|
| Guinea-Bissau absent from Global Findex 2025 | Charts A2, A3, A4 | Marked missing on the chart. Not estimated, not interpolated, not carried over from a neighbour. Confirmed by zero occurrences of the country name across all 342 pages of the report. |
| Per-country mobile money account ownership not published | Chart A4 | Mobile phone ownership shown instead, substitution stated on the chart and in the caption. |
| World Bank file endpoint unreachable | Chart A1 | Obtained via a redistributor; disclosed in the source note on the chart, on `method.html` and in the README. |
| No published BCEAO cost estimate for an e-CFA | The cost side of the comparison | No cost figure is claimed anywhere. No foreign programme's cost is extrapolated onto WAEMU. The gap is named in the conclusion as the third condition that would have to be closed before anything is spent. |
| Mali and Burkina Faso electricity revisions | Chart A1 | Flagged on the chart as likely methodology revision rather than real one-year change. Not smoothed. |

## 6. Rules held to throughout

1. Registered accounts and active accounts are never used interchangeably.
2. Transaction value and transaction volume are never used interchangeably.
3. Account ownership (a survey of people) is never compared directly with
   accounts opened (an administrative count of wallets).
4. Adults 15+ are never treated as the total population; the denominators
   differ and the two appear on different charts.
5. Country data is never presented as a regional aggregate, and no composite
   readiness score is built.
6. Missing data is marked missing. Nothing is interpolated, extrapolated or
   estimated to fill a gap.
7. No citation or link appears that was not opened and read.
8. "Mobile money" always means the privately issued wallets that exist today,
   which the BCEAO calls *monnaie électronique*. The e-CFA does not exist, and
   the site never implies otherwise.

## 7. What was removed from the earlier version

A probabilistic model of deposit displacement — truncated-lognormal holding
distribution, Monte Carlo sweep with standardised regression coefficients, a
one-at-a-time tornado, and a break-even inversion — together with the policy-lab
page that presented it.

It was removed because its central input could not be defended. The method slide
divided a BCEAO float figure by a Commission Bancaire account count: two
different populations, which produced a per-account holding of 31,736 XOF
against the 25,021 XOF implied by the BCEAO's own active-account figure. A
result that cannot be explained is not a result.

`data/model.json` is deleted, the renderers that drove it are deleted from
`app.js`, and no figure anywhere on this site or in the current deck derives
from it.

## 8. Known weaknesses of the current argument

Stated here rather than left for a reader to find.

- The cost comparison is qualitative. Without a published BCEAO estimate, the
  claim that an e-CFA is expensive relative to raising the free threshold is an
  argument about the *kind* of spending, not a priced comparison.
- Account counts overstate people, so the 30.9% activity rate is not a statement
  about individuals. It is a statement about wallets.
- Guinea-Bissau's 68% activity rate is unexplained and sits awkwardly beside the
  readiness picture. It is reported anyway.
- The ECCU parallel is institutional, not demographic. WAEMU has 147.8 million
  people and a mobile money market the Caribbean never had.
- Growth in Analysis B does not by itself prove an e-CFA is unnecessary. It
  narrows the case; it does not close it.
