# Does West Africa need a digital CFA franc?

Companion website to the ECO 332 Money & Banking policy paper *Designing a Retail
Central Bank Digital Currency for West Africa*, by Saratou Bako Bagassa.

A static site. No build step, no dependencies, no server-side code. Drop the
folder into a GitHub Pages branch and it works.

---

## What this site argues

WAEMU does not have a digital payments supply problem. It has a usage problem,
and the usage problem is getting worse. Between 2020 and 2024 mobile money
accounts opened across the union grew 164% while active accounts grew 80%, so
the share of accounts actually being used fell from 45.4% to 30.9%. A retail
e-CFA would not fix that. It would inherit it.

The recommendation is to prioritise PI-SPI, the instant payment rail the BCEAO
has already built and made compulsory, and not to authorise union-wide e-CFA
issuance now. `conclusion.html` sets out the three conditions under which that
verdict would change.

## Pages

| File | What it holds |
|---|---|
| `index.html` | The question, the short answer, the four PI-SPI figures, and a schematic of the eight member states |
| `background.html` | What a CBDC is and is not; the five countries that launched one; every claimed benefit and the answer to each; costs, risks and safeguards |
| `findings.html` | Analyses A, B and C — eight charts, each with units, reporting year, calculation, source and limitations |
| `conclusion.html` | Conclusion and policy recommendations for the BCEAO |
| `costs.html` | Fee calculator: price your own month against the PI-SPI schedule in force |
| `saving.html` | Tontine tracker: what a rotating savings group pays under the same schedule |
| `method.html` | The three analyses, the checks run, the rules held to, the gaps disclosed, and the data to download |

The site is bilingual. English is primary; French is the working language of all
eight member states, so the public-facing half carries it. Add `?lang=fr` to any
URL, or use the switch in the header; the choice persists in `localStorage`.

## The three analyses

| | Question | Source |
|---|---|---|
| **A** | Is the region ready? | World Bank indicator `EG.ELC.ACCS.ZS`; Global Findex Database 2025, Appendix B, Table B.1 |
| **B** | Is there a need beyond PI-SPI? | BCEAO annual reports on digital financial services in the UEMOA, 2018–2024, Annex 3 |
| **C** | Would adoption be sustained? | The same BCEAO reports, Annexes 2 and 4 |

Every figure is published, dated and checkable. There is no simulation, no
fitted parameter and no scenario anywhere on this site.

### Two checks run before any of it was trusted

1. The eight country figures sum to the BCEAO's own published union totals
   **exactly** — 248,710,918 accounts opened and 76,863,533 active at end-2024.
   Not approximately: to the single account.
2. The activity-rate formula used here reproduces the BCEAO's own published
   *taux d'activité* to two decimals — 37.77% for 2018 and 41.58% for 2022. The
   ratio is calculated the way the regulator calculates it.

Niger's 4.5% activity rate looked implausible, so it was verified two
independent ways before publication. See `method.html`.

### Disclosed gaps

- **Guinea-Bissau is not in Global Findex 2025.** It is absent from three of the
  eight charts and marked missing rather than estimated.
- **Electricity access came via TheGlobalEconomy.com**, which redistributes World
  Bank data, because the World Bank's own file endpoint was unreachable from
  this project's network. The indicator code and values are the World Bank's.
- **Per-country mobile money account ownership is not published** in Global
  Findex 2025 — only as a map without figures — so mobile phone ownership is
  shown instead, and the substitution is stated on the chart.
- **There is no published BCEAO cost estimate for an e-CFA.** No cost figure is
  claimed anywhere on this site, and no foreign programme's cost is
  extrapolated onto WAEMU.
- **Account counts are wallets, not unique people.** Multi-homing is common in
  the region, so the counts overstate individuals — which cuts against this
  paper's own argument, so the bias is the conservative one.

### A note on wording

**Mobile money** here means the privately issued wallets that exist today —
Orange Money, Wave, MTN MoMo, Moov and bank wallets — which the BCEAO calls
*monnaie électronique*. It is a claim on the issuer, backed by a float held in
commercial banks. The **e-CFA** would be a claim on the central bank itself, and
it does not exist. The two are never used interchangeably here, in either
language.

## Layout

```
index.html  background.html  findings.html  conclusion.html
costs.html  saving.html      method.html
assets/
  styles.css     light editorial tokens; all colour lives in the token block
  i18n.js        bilingual copy, EN primary with FR alongside
  charts.js      small SVG chart helpers, used by the fee calculator
  app.js         fee engine and page logic; mirrors the published fee rules
data/
  tariffs.json   the PI-SPI fee rules the calculator prices against
  raw/           the three cleaned datasets behind every chart, as CSV
figures/         chart PNGs in the deck palette (dark)
figures/light/   the same eight charts in the site palette (white)
analysis/
  make_figs.py   renders both sets: `python3 make_figs.py light|deck`
```

## Running it locally

The pages fetch `data/tariffs.json`, so `file://` will not work. Serve the
folder:

```
python3 -m http.server
```

Then open `http://localhost:8000`.

## Regenerating the charts

```
python3 analysis/make_figs.py light   # -> figures/light/, the website palette
python3 analysis/make_figs.py deck    # -> figures/,       the slide palette
```

Needs `matplotlib` only. The light pair `#2f7fb5` / `#c43d2f` passes all six
checks of the accessibility validator against a white surface, and every bar
also carries a direct value label, so colour is never the only encoding.

## What was removed, and why

An earlier version of this project carried a probabilistic model of deposit
displacement — a truncated-lognormal holding distribution, a Monte Carlo sweep,
a tornado chart and a break-even inversion — on a page called `lab.html`. It was
removed in December 2026 because its assumptions could not be defended from
published data, and because a result the author cannot explain is not a result.
Nothing on this site now depends on it, `data/model.json` is gone, and the
renderers that drove it have been deleted from `app.js`.

The fee calculator and the tontine tracker were kept. Both price the real
PI-SPI schedule and neither depended on the model.

## Fees, and what the numbers mean

There is no per-provider fee table here. Published provider grids move with
promotions and could not be verified for this project, so quoting them would
have put unsourced numbers in front of readers. Every fee shown uses the
regulatory ceiling from the BCEAO communiqué of 2 October 2026 — 0.8% before
tax above a free daily threshold of 8,000 XOF — which means every figure is the
worst lawful case and a real bill can only be lower.

## Sources

Listed in full, with editions and annex numbers, on `method.html`.

---

Page content last updated 2 December 2026. The reporting year of each dataset is
stated under its chart and is earlier than that date.
