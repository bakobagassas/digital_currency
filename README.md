# The cost of paying in West Africa

Companion site and analysis file for an ECO 332 policy paper asking whether the
BCEAO should issue a capped retail e-CFA, or whether the question has already
been answered by the payment rail it made compulsory on 2 November 2026.

Two halves, one number between them. The calculator tells a household what it
pays in PI-SPI fees; that figure is the benefit ceiling in the policy model's
break-even. The public tool is not decoration on the paper — it produces a
parameter the paper argues about.

---

## Putting it on GitHub Pages

1. Create a repository and upload everything in this folder, keeping the
   structure exactly as it is.
2. Repository **Settings → Pages**. Under *Build and deployment*, set
   **Source** to `Deploy from a branch`, branch `main`, folder `/ (root)`.
   Save. That is the only setting to change.
3. Wait a minute, then open `https://<your-username>.github.io/<repo-name>/`.

`.nojekyll` is in the repo on purpose. Without it GitHub runs Jekyll, which
ignores files and folders beginning with an underscore and can quietly drop
things. It is an empty file — upload it anyway.

**Do not open `index.html` by double-clicking it.** Browsers block `fetch` on
`file://` URLs, so the data files will not load and every page will show an
error. To preview locally:

```bash
python3 -m http.server
# then open http://localhost:8000
```

---

## Layout

```
index.html          landing page, the two doors
costs.html          one transfer · my month · cheapest plan · your rights
saving.html         goal planner · tontine
lab.html            holding cap · adoption · break-even · compare options
method.html         inputs · code · sources

assets/
  styles.css        the whole visual system; the token block at the top is
                    the only place colours are defined
  i18n.js           English and French copy, the language switch
  charts.js         hand-drawn SVG charts, no charting library
  app.js            calculators, the fee engine, page controllers

data/
  tariffs.json      fee rules, versioned, with provenance
  model.json        GENERATED — do not edit by hand

analysis/
  analysis.py       the analysis file; writes data/model.json
  requirements.txt  numpy, scipy

.nojekyll           keep
```

---

## Running the analysis

```bash
cd analysis
pip install -r requirements.txt
python3 analysis.py
```

It prints a summary to the terminal and writes `../data/model.json`, which the
Policy lab and Method pages read. Nothing on the site is computed anywhere
else, so the site and the paper cannot drift apart. The random seed is fixed at
332, so repeated runs give identical numbers.

What is in it:

1. Expected holding under a cap, closed form, `E[min(X,L)]` for lognormal
   desired balances — replaces the linear identity in the draft
2. Three-source funding decomposition: bank deposits, informal savings, cash
   becoming digital
3. Cap calibration against an income-scaled and a usability-based benchmark
4. Adoption prior anchored on the eNaira record
5. Monte Carlo over five parameters, with variance attribution and its R²
6. One-at-a-time tornado, holding cap included
7. Pilot break-even against a fee-saving ceiling
8. Cost-effectiveness of a holding cap against a threshold change

---

## Two things to fix before you submit

**One input is a placeholder.** `euro_area_gdp_per_capita_eur` in
`analysis.py` is set to 40,000 with no citation. It is used only for the
income-scaling calibration, and that calibration is sensitive to it. Replace it
with a cited Eurostat figure (`nama_10_pc`). It is flagged in the provenance
table on the Method page so a reader can see it is open.

**The operator fee rows are unverified.** `data/tariffs.json` separates two
layers. The *regulated* layer — the 8,000 XOF daily threshold, the 0.8%
ceiling, free receipts — comes from the BCEAO communiqué of 2 October 2026 and
is solid. The *operator* layer (Wave, Orange Money, per country) is seeded with
placeholders, each marked `"needs_verification": true`. Check them against each
provider's published grid, set `last_verified`, and flip the flag. Until you
do, the interface shows an "unverified" chip next to any figure that depends on
them, which is the honest behaviour but not a substitute for checking.

Note the country reversal while you are in there: in Senegal sending costs and
withdrawal is free; in Côte d'Ivoire it is the other way round. A single
regional rate would be wrong.

---

## If you change the fee rules

`feeForSchedule()` in `assets/app.js` is a deliberate line-for-line mirror of
`fee_for_schedule()` in `analysis/analysis.py`. **If you edit one, edit the
other.** The entire point of the project is that the calculator the public uses
and the model the paper argues from price the same rules the same way.

---

## Language

English is the default. French is a toggle in the masthead and persists in
`localStorage`; `?lang=fr` forces it. Copy lives in `STRINGS` at the top of
`assets/i18n.js`, keyed identically for both languages — to add a string, add
it to both.

---

ECO 332 Money and Banking, Fall 2026. Student work: not financial advice, and
not a BCEAO publication.
