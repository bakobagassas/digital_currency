"""
Designing a retail CBDC for West Africa: reproducible numerical analysis.

ECO 332 Money and Banking, Fall 2026.

This file is the analysis submitted alongside the policy paper, and it is the
only place the website's numbers are computed. Running it writes
../data/model.json, which the site reads.

PROVENANCE DISCIPLINE
---------------------
Every input carries a status, and the website shows it:

    OBSERVED      a published figure, with a named source and a date
    DERIVED       arithmetic on OBSERVED inputs; the formula is shown
    ASSUMED       a value chosen for scenario illustration

There are no placeholders. An earlier version of this file carried three
unsourced numbers (an indicative USD/XOF rate, a round-number euro-area income
figure, and a guessed median wallet balance). All three are gone:

  * the USD rate is unnecessary now that WAEMU GDP is taken from the BCEAO in
    XOF directly, and XOF is pegged to the euro at a fixed parity;
  * euro-area income is replaced by the Eurostat EU27 figure, cited;
  * the median wallet balance is now DERIVED from the Commission Bancaire's
    published e-money float divided by its published count of active accounts.

That last change matters more than the others. In the variance decomposition
the typical balance held is the single most influential parameter, and it used
to be a guess. It is now an observed quantity with one assumption left on top
of it (the dispersion of balances around the mean), which is stated.

Every input also carries `meaning`, `how_used` and `where_used`, which the
website's Inputs page displays as the reader scrolls. If an input is not used
in any calculation, `where_used` says so rather than implying otherwise.

Run:  python3 analysis.py
Deps: numpy, scipy  (see requirements.txt)
"""

from __future__ import annotations

import json
from dataclasses import dataclass, asdict
from pathlib import Path

import numpy as np
from scipy.stats import norm, spearmanr

OUT_PATH = Path(__file__).resolve().parent.parent / "data" / "model.json"
SEED = 332
RNG = np.random.default_rng(SEED)


# ---------------------------------------------------------------------------
# 1. INPUTS
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class Input:
    key: str
    label: str
    value: float
    unit: str
    status: str            # OBSERVED | DERIVED | ASSUMED
    source: str
    source_url: str
    as_of: str
    meaning: str           # what the number is
    how_used: str          # what the model does with it
    where_used: str        # which results depend on it
    caveat: str = ""


OBSERVED: list[Input] = [

    # --- Electronic money: the closest existing analogue to an e-CFA -------
    Input(
        "emoney_accounts_open", "E-money accounts opened",
        172_900_000, "accounts", "OBSERVED",
        "Commission Bancaire de l'UMOA, Rapport annuel 2025 (published 27 August 2026)",
        "https://www.bceao.int/fr/publications/rapport-annuel-de-la-commission-bancaire-de-lumoa-2025",
        "2025-12-31",
        "Every electronic-money account open across the eight WAEMU states at "
        "the end of 2025, up from 154.6 million a year earlier.",
        "Not used in a calculation. It is reported next to the active count "
        "because the gap between them is the point: most opened accounts are "
        "dormant, which is the same pattern the eNaira showed.",
        "Context only. No result depends on it.",
    ),
    Input(
        "emoney_accounts_active", "Active e-money accounts",
        60_600_000, "accounts", "OBSERVED",
        "Commission Bancaire de l'UMOA, Rapport annuel 2025",
        "https://www.bceao.int/fr/publications/rapport-annuel-de-la-commission-bancaire-de-lumoa-2025",
        "2025-12-31",
        "Accounts with at least one transaction in the preceding 90 days: "
        "35.1% of the 172.9 million opened. These are ACCOUNTS, not people.",
        "The denominator for adoption. The eNaira's take-up was reported as a "
        "share of Nigeria's active accounts, so applying that share to this "
        "number gives the WAEMU equivalent.",
        "Adoption prior; the adoption slider; Monte Carlo; break-even; "
        "cost-effectiveness.",
        "Accounts, not unique individuals. Multi-homing is common in the "
        "region, so the number of people behind 60.6 million active accounts "
        "is smaller, possibly much smaller. Every adopter count in the model "
        "is therefore an upper bound on people. That runs against the paper's "
        "own argument, so the bias is conservative: the true number of people "
        "a pilot would reach is lower than the figures shown here.",
    ),
    Input(
        "emoney_float", "E-money outstanding",
        1_923.2, "bn XOF", "OBSERVED",
        "Commission Bancaire de l'UMOA, Rapport annuel 2025",
        "https://www.bceao.int/fr/publications/rapport-annuel-de-la-commission-bancaire-de-lumoa-2025",
        "2025-12-31",
        "Total electronic money in issue across the union, up 35.2% in a year.",
        "Divided by the active account count to get the average balance people "
        "actually keep in a digital wallet. That average anchors the "
        "distribution of desired e-CFA balances.",
        "Mean wallet balance, and through it every holding and exposure figure "
        "in the model.",
    ),

    # --- Banking sector ----------------------------------------------------
    Input(
        "banking_resources", "Banking resources",
        67_459.9, "bn XOF", "OBSERVED",
        "Commission Bancaire de l'UMOA, Rapport annuel 2025",
        "https://www.bceao.int/fr/publications/rapport-annuel-de-la-commission-bancaire-de-lumoa-2025",
        "2025-12-31",
        "Total resources of WAEMU credit institutions, up 16.5% on the year.",
        "The verified denominator for bank-funding exposure. Deposits are a "
        "subset of resources, so a ratio against resources is slightly smaller "
        "than against deposits alone, and rests on a figure confirmed in the "
        "published report.",
        "Exposure as a share of banking resources, reported alongside the "
        "deposit-based ratio.",
    ),
    Input(
        "deposit_share_of_resources", "Deposits as a share of resources",
        0.833, "share", "OBSERVED",
        "Commission Bancaire de l'UMOA, Rapport annuel 2025, as read for the paper",
        "https://www.bceao.int/fr/publications/rapport-annuel-de-la-commission-bancaire-de-lumoa-2025",
        "2025-12-31",
        "Share of bank resources made up of customer deposits.",
        "Multiplied by banking resources to give a deposit stock, which is the "
        "denominator the CBDC literature uses for disintermediation ratios.",
        "Deposit exposure, everywhere it appears.",
        "Rounded to three figures in the source, so the derived deposit stock "
        "carries approximate precision. Both this ratio and the exposure "
        "against total resources are reported, so the reader can see that the "
        "conclusion does not turn on it.",
    ),

    # --- Financial inclusion ----------------------------------------------
    Input(
        "broad_usage_2025", "Broad financial-service usage, 2025",
        0.761, "share of adults", "OBSERVED",
        "BCEAO, Rapport annuel sur la situation de l'inclusion financiere dans l'UEMOA, 2025",
        "https://www.bceao.int/fr/publications/rapport-annuel-sur-la-situation-de-linclusion-financiere-dans-luemoa-au-titre-de-0",
        "2025",
        "The BCEAO's broadest measure of financial-service usage, up from "
        "73.6% in 2024.",
        "Not used in a calculation. It establishes that the status quo is not "
        "an absence of financial services, which is what makes PI-SPI the "
        "right comparator rather than 'no digital payments'.",
        "Context only. No result depends on it.",
        "Constructed differently from World Bank survey-based account "
        "ownership and not comparable with it.",
    ),

    # --- PI-SPI: the status quo -------------------------------------------
    Input(
        "pispi_free_threshold", "PI-SPI free daily threshold",
        8_000, "XOF per day", "OBSERVED",
        "BCEAO communique of 2 October 2026, in force 2 November 2026",
        "https://www.ecofinagency.com/news/0510-59448-from-free-transfers-to-cfaf-8-000-bceao-reworks-its-instant-payment-promise",
        "2026-11-02",
        "Domestic person-to-person transfers are free while a user's total "
        "sent stays at or below 8,000 XOF, counted cumulatively per day and "
        "per participant, with no limit on the number of transfers.",
        "The whole fee engine. Both the public calculator and the model price "
        "a day's sending against this threshold.",
        "Every figure on the Costs and Saving pages; the benefit ceiling in "
        "the break-even; the cost-effectiveness comparison.",
    ),
    Input(
        "pispi_fee_ceiling", "PI-SPI fee ceiling above the threshold",
        0.008, "share of amount", "OBSERVED",
        "BCEAO communique of 2 October 2026",
        "https://www.ecofinagency.com/news/0510-59448-from-free-transfers-to-cfaf-8-000-bceao-reworks-its-instant-payment-promise",
        "2026-11-02",
        "The most a participant may charge on the part of a day's sending "
        "above the threshold: 0.8% before tax.",
        "Applied to above-threshold sending. Because it is a ceiling rather "
        "than a posted price, every fee the site shows is a worst lawful case.",
        "Same as the threshold: all fee figures, the benefit ceiling, the "
        "cost-effectiveness ratio.",
        "A maximum, not a rate any particular provider charges. A provider may "
        "charge less, including nothing.",
    ),
    Input(
        "pispi_participants", "Authorised PI-SPI participants",
        175, "institutions", "OBSERVED",
        "BCEAO list of authorised participants, reported by Financial Afrik",
        "https://www.financialafrik.com/en/2026/10/01/bceao-list-of-175-participants-authorized-to-open-pi-spi-services-to-the-public-as-of-september-30-2026/",
        "2026-09-30",
        "Institutions authorised to offer PI-SPI to the public, up from 104 "
        "two months earlier and 80 in June 2026.",
        "Not used in a calculation. It establishes that the status-quo rail is "
        "real and growing, which is what the pilot would have to beat.",
        "Context only. No result depends on it.",
    ),
    Input(
        "pispi_users", "People with PI-SPI access",
        38_000_000, "people", "OBSERVED",
        "BCEAO, reported by Ecofin Agency",
        "https://www.ecofinagency.com/news/0510-59448-from-free-transfers-to-cfaf-8-000-bceao-reworks-its-instant-payment-promise",
        "2026-10",
        "People able to reach instant-payment services through an authorised "
        "participant.",
        "Scales household-level fee relief to the union when comparing a "
        "threshold change against a pilot.",
        "The cost-effectiveness comparison on the Compare tab.",
        "Access through a connected provider, not verified active use. "
        "Treated as an upper bound on who a price change could reach.",
    ),
    Input(
        "pispi_share_free", "Transactions expected to stay free",
        0.75, "share", "OBSERVED",
        "BCEAO estimate, reported by Ecofin Agency",
        "https://www.ecofinagency.com/news/0510-59448-from-free-transfers-to-cfaf-8-000-bceao-reworks-its-instant-payment-promise",
        "2026-10",
        "The BCEAO's own estimate of the share of electronic-money "
        "transactions that remain free under the 8,000 XOF threshold.",
        "Its complement, 25%, is the share of users a fee change would reach. "
        "The model also treats the 75% as a floor rather than a forecast, "
        "because households can reschedule around a daily threshold.",
        "Cost-effectiveness; the threshold-response result.",
    ),

    # --- Nigeria's eNaira --------------------------------------------------
    Input(
        "enaira_wallets", "eNaira retail wallets",
        860_000, "wallets", "OBSERVED",
        "Ree (2023), Nigeria's eNaira, One Year After, IMF WP/23/104",
        "https://www.imf.org/en/Publications/WP/Issues/2023/05/16/Nigerias-eNaira-One-Year-After-533487",
        "2021-11",
        "Retail eNaira wallets at end-November 2021, after the first year of "
        "Africa's only retail CBDC.",
        "Reported alongside the adoption share. The deceleration Ree "
        "documents, 500,000 wallets in 25 days and then 100,000 in 143, is "
        "the reason adoption is treated as the binding uncertainty.",
        "Context for the adoption prior.",
    ),
    Input(
        "enaira_adoption_rate", "eNaira wallets as a share of active accounts",
        0.008, "share", "OBSERVED",
        "Ree (2023), IMF WP/23/104",
        "https://www.imf.org/en/Publications/WP/Issues/2023/05/16/Nigerias-eNaira-One-Year-After-533487",
        "2021-11",
        "Retail eNaira wallets as a share of Nigeria's active bank accounts: "
        "0.8%.",
        "Applied to WAEMU active e-money accounts to give an evidence-based "
        "adoption rate, in place of an assumed one.",
        "Adoption prior; the low end of the adoption slider and of the Monte "
        "Carlo; both break-even scenarios.",
        "Nigeria is not the WAEMU. It is the closest analogue with a published "
        "record, and the alternative is assuming a number.",
    ),
    Input(
        "enaira_dormancy", "eNaira wallets never used",
        0.985, "share of wallets", "OBSERVED",
        "Ree (2023), IMF WP/23/104, as reported by the IMF",
        "https://www.imf.org/en/Publications/WP/Issues/2023/05/16/Nigerias-eNaira-One-Year-After-533487",
        "2023",
        "Share of eNaira wallets that had never been used even once.",
        "Converts wallets opened into users who actually transact. A wallet "
        "that is never used moves no deposits and includes nobody.",
        "Effective-use rate; the inclusion curve on the adoption chart; the "
        "second break-even scenario.",
    ),

    # --- Cap calibration benchmarks ---------------------------------------
    Input(
        "digital_euro_limit", "Digital euro holding limit under discussion",
        3_000, "EUR", "OBSERVED",
        "ECB, as discussed by Bruegel (2023) and the Eurosystem holding-limit workshop (2024)",
        "https://www.bruegel.org/first-glance/holdings-limit-will-prove-central-digital-euros-future",
        "2024",
        "The individual holding limit under consideration for a digital euro, "
        "intended to make it a cash alternative rather than a store of value.",
        "Expressed as a share of income per head, then applied to WAEMU income "
        "per head to give an income-equivalent cap.",
        "The income-scaled benchmark on the Holding cap tab.",
        "A figure under discussion, not an adopted limit.",
    ),
    Input(
        "eu27_gdp_per_capita", "EU27 GDP per capita",
        41_570, "EUR per year", "OBSERVED",
        "Eurostat, dataset nama_10_pc, released 30 July 2026",
        "https://ec.europa.eu/eurostat/databrowser/product/view/nama_10_pc",
        "2025",
        "Current-price GDP per capita for the EU27 in 2025, up from 39,990 "
        "euro in 2024.",
        "The denominator that turns the digital euro limit into a share of "
        "income, which is then applied to WAEMU income.",
        "The income-scaled cap benchmark.",
        "EU27, not the euro area, whose figure is higher. Using the euro-area "
        "number would make the WAEMU-equivalent cap smaller still, so this is "
        "the conservative choice for the argument being made.",
    ),
    Input(
        "waemu_nominal_gdp", "WAEMU nominal GDP",
        148_380, "bn XOF", "OBSERVED",
        "BCEAO, Principaux indicateurs",
        "https://www.bceao.int/fr/content/principaux-indicateurs-et-taux-directeurs",
        "2025",
        "Nominal GDP of the eight WAEMU states, up from 135,356 bn XOF in 2024.",
        "Divided by population to give income per head in XOF, with no "
        "exchange-rate conversion needed.",
        "The income-scaled cap benchmark; the usability benchmark.",
        "Cross-checks against the BCEAO 2025 annual report, where revenue of "
        "26,629.9 bn is given as 17.9% of GDP, implying about 148,800 bn.",
    ),
    Input(
        "waemu_population", "WAEMU population",
        147_800_000, "people", "OBSERVED",
        "IMF, 2026 WAEMU common policies press release PR26/166",
        "https://www.imf.org/en/news/articles/2026/05/21/pr26166-imf-concludes-2026-discussions-on-common-policies-of-waemu",
        "2024",
        "Total population of the eight member states.",
        "The denominator for income per head.",
        "The income-scaled cap benchmark; the usability benchmark.",
        "A 2024 figure set against 2025 GDP, so income per head is very "
        "slightly overstated. The effect on a benchmark of this kind is "
        "immaterial.",
    ),
    Input(
        "eur_xof", "EUR/XOF parity",
        655.957, "XOF per EUR", "OBSERVED",
        "Fixed parity, Banque de France",
        "https://www.banque-france.fr/en/node/20188",
        "2026",
        "The CFA franc's fixed parity with the euro.",
        "Converts the euro-denominated benchmark into XOF. Because the parity "
        "is fixed rather than a market rate, no exchange-rate assumption "
        "enters the model.",
        "The income-scaled cap benchmark.",
    ),
]

ASSUMED: list[Input] = [
    Input(
        "sigma_balances", "Dispersion of wallet balances",
        1.10, "log points", "ASSUMED",
        "Assumption. No published distribution of WAEMU wallet balances exists.",
        "", "n/a",
        "How unequal digital balances are around their mean. A lognormal "
        "sigma of 1.1 gives a strongly right-skewed distribution: most people "
        "hold little, a few hold a lot.",
        "Turns the observed MEAN balance into a full distribution, which is "
        "what a holding cap acts on. Only balances above the cap are affected "
        "by it, so the shape matters and a mean alone will not do.",
        "Expected holdings; the share for whom the cap binds; every exposure "
        "figure.",
        "The one assumption sitting on top of the observed mean balance. It is "
        "swept from 0.7 to 1.6 in the Monte Carlo and appears in the tornado, "
        "so its influence is visible rather than hidden.",
    ),
    Input(
        "holding_cap", "Holding cap",
        300_000, "XOF", "ASSUMED",
        "The paper's illustrative figure, tested against two benchmarks.",
        "", "n/a",
        "The maximum balance an individual could hold in an e-CFA.",
        "The policy lever under discussion. Expected holdings are the lesser "
        "of desired balance and this cap.",
        "Everything on the Holding cap tab; the baseline case elsewhere.",
        "Chosen for illustration, not derived. The Holding cap tab tests it "
        "against an income-scaled and a usability-based benchmark, and it sits "
        "well above both.",
    ),
    Input(
        "adoption_unbanked", "Adoption among the unbanked",
        0.03, "share", "ASSUMED",
        "Assumption, set near the eNaira-implied rate.",
        "", "n/a",
        "Share of adults outside the formal system who would take up an e-CFA.",
        "Determines how much of the balance comes from informal savings rather "
        "than bank deposits.",
        "Informal displacement; the three-source split.",
    ),
    Input(
        "deposit_funded_share", "Share funded from bank deposits",
        0.80, "share", "ASSUMED",
        "Assumption.", "", "n/a",
        "Of the money an already-banked adopter puts into an e-CFA wallet, the "
        "share that comes out of a bank deposit rather than out of cash.",
        "Converts e-CFA balances into a deposit drain.",
        "Deposit exposure; lending at risk.",
    ),
    Input(
        "informal_funded_share", "Share funded from informal savings",
        0.60, "share", "ASSUMED",
        "Assumption. New in this revision.", "", "n/a",
        "Of the money an unbanked adopter puts into a wallet, the share that "
        "comes out of a tontine, a cash hoard or shopkeeper credit rather than "
        "being newly digitised cash.",
        "Converts unbanked adoption into displacement of informal "
        "intermediation, a channel the published CBDC literature does not "
        "model.",
        "Informal displacement; the three-source split; the distributional "
        "argument.",
    ),
    Input(
        "central_bank_offset", "Central-bank offset",
        0.80, "share", "ASSUMED",
        "Assumption informed by Bouis et al. (2024) and ECB Occasional Paper 346.",
        "https://www.imf.org/en/Publications/WP/Issues/2024/10/18/Central-Bank-Digital-Currencies-and-Financial-Stability-Balance-Sheet-Analysis-and-Policy-556496",
        "n/a",
        "The share of a reserve drain absorbed by banks' own excess reserves "
        "or offset by central-bank operations, so that it never reaches "
        "lending.",
        "Converts a deposit drain into a reduction in lending. Without it, the "
        "model would assume every franc moved is a franc not lent, which the "
        "balance-sheet literature shows is wrong.",
        "Lending at risk.",
        "The ECB's own simulation found roughly 82% of maximum outflows "
        "replaced from banks' excess reserves at a 3,000 EUR limit.",
    ),
    Input(
        "pilot_cost_5yr", "Five-year pilot cost",
        15_000, "mn XOF", "ASSUMED",
        "Assumption, swept across a range because no published figure exists.",
        "", "n/a",
        "Total cost of building, supervising and evaluating a capped e-CFA "
        "pilot over five years.",
        "The numerator of the break-even: divided by adopters and years, it "
        "gives the benefit each adopter would have to receive.",
        "The break-even tab.",
        "No WAEMU pilot cost has been published. The site sweeps 5,000 to "
        "50,000 million XOF so the conclusion can be read against any "
        "assumption rather than one.",
    ),
    Input(
        "monthly_sent", "Monthly sending per household",
        45_000, "XOF per month", "ASSUMED",
        "Assumption, adjustable on the Costs page.",
        "", "n/a",
        "What a representative household sends through digital channels in a "
        "month.",
        "Priced against the PI-SPI schedule to give the fee a household pays, "
        "which is the ceiling on what a free e-CFA could save it.",
        "The benefit ceiling in the break-even; the cost-effectiveness "
        "comparison.",
        "Anyone can replace this with their own figures on the Costs page; the "
        "break-even ceiling is stated so the substitution is easy to make.",
    ),
    Input(
        "transfers_per_month", "Transfers per month",
        6, "count", "ASSUMED",
        "Assumption, adjustable on the Costs page.", "", "n/a",
        "How many separate sends a household makes in a month.",
        "Determines how the daily threshold bites: the same monthly total "
        "costs very different amounts depending on how it is scheduled.",
        "The benefit ceiling; the scheduling comparison.",
    ),
]

IN = {i.key: i.value for i in OBSERVED + ASSUMED}


# ---------------------------------------------------------------------------
# 2. DERIVED
# ---------------------------------------------------------------------------

def derived() -> dict:
    deposit_stock = IN["banking_resources"] * IN["deposit_share_of_resources"]
    mean_balance = IN["emoney_float"] * 1e9 / IN["emoney_accounts_active"]
    # For a lognormal, mean = exp(mu + s^2/2), so the median follows from the
    # observed mean once a dispersion is assumed.
    median_balance = mean_balance / np.exp(IN["sigma_balances"] ** 2 / 2)
    gdp_per_capita = IN["waemu_nominal_gdp"] * 1e9 / IN["waemu_population"]
    return {
        "deposit_stock_bn_xof": deposit_stock,
        "deposit_stock_formula": "67,459.9 bn XOF x 0.833",
        "mean_wallet_balance_xof": mean_balance,
        "mean_wallet_balance_formula": "1,923.2 bn XOF / 60.6 mn active accounts",
        "median_wallet_balance_xof": float(median_balance),
        "median_wallet_balance_formula": "mean / exp(sigma^2 / 2), sigma = 1.10",
        "gdp_per_capita_xof": gdp_per_capita,
        "gdp_per_capita_formula": "148,380 bn XOF / 147.8 mn people",
        "monthly_income_xof": gdp_per_capita / 12,
        "dormancy_implied_active_share": 1 - IN["enaira_dormancy"],
    }


DERIVED_NOTES = {
    "deposit_stock_bn_xof": {
        "label": "Deposit stock",
        "meaning": "Customer deposits held by WAEMU banks, obtained by applying "
                   "the deposit share to total banking resources.",
        "how_used": "The denominator for deposit exposure, the ratio the CBDC "
                    "literature reports.",
        "where_used": "Deposit exposure wherever it appears.",
    },
    "mean_wallet_balance_xof": {
        "label": "Mean active wallet balance",
        "meaning": "What the average active e-money account actually holds. "
                   "This is the observed anchor that replaced a guess.",
        "how_used": "Sets the scale of the distribution of desired e-CFA "
                    "balances.",
        "where_used": "Expected holdings; every exposure figure; the tornado's "
                      "largest bar.",
    },
    "median_wallet_balance_xof": {
        "label": "Median desired balance",
        "meaning": "The median of the assumed lognormal distribution, implied "
                   "by the observed mean and the assumed dispersion.",
        "how_used": "The parameter the capped-holding formula takes.",
        "where_used": "Expected holdings; the share for whom the cap binds.",
    },
    "gdp_per_capita_xof": {
        "label": "WAEMU income per head",
        "meaning": "Nominal GDP per person, in XOF, with no exchange-rate "
                   "conversion involved.",
        "how_used": "Scales the digital euro benchmark to WAEMU incomes.",
        "where_used": "The income-scaled cap benchmark; the usability benchmark.",
    },
}


# ---------------------------------------------------------------------------
# 3. CORE MODEL
# ---------------------------------------------------------------------------

def expected_capped_holding(median: float, sigma: float, cap: float) -> float:
    """
    E[min(X, L)] where X ~ Lognormal(mu = ln(median), sigma).

        E[min(X,L)] = exp(mu + s^2/2) * Phi((lnL - mu - s^2)/s)
                      + L * (1 - Phi((lnL - mu)/s))

    A cap only binds on households that wanted to hold more than it, so
    expected holdings are concave in the cap and bounded above by E[X]. This
    replaces a linear `cap x fixed fraction` term, which rose proportionally
    with the cap by construction and so could not inform a cap choice.
    """
    mu = np.log(median)
    z1 = (np.log(cap) - mu - sigma ** 2) / sigma
    z2 = (np.log(cap) - mu) / sigma
    return float(np.exp(mu + sigma ** 2 / 2) * norm.cdf(z1) + cap * (1 - norm.cdf(z2)))


def share_at_cap(median: float, sigma: float, cap: float) -> float:
    """Share of adopters for whom the cap binds."""
    return float(1 - norm.cdf((np.log(cap) - np.log(median)) / sigma))


def funding_decomposition(cap: float,
                          adoption_rate: float | None = None,
                          adoption_unbanked: float | None = None,
                          median: float | None = None,
                          sigma: float | None = None,
                          s_dep: float | None = None,
                          s_inf: float | None = None) -> dict:
    """
    Split e-CFA balances by where the money comes from.

    Three sources, and the welfare sign differs by source:

        bank deposits    the standard disintermediation channel
        informal savings displacement of tontines and cash pools, which lend
                         to exactly the households the policy targets
        new money        cash becoming digital; no intermediation displaced

    Only the first appears in the published CBDC literature. The second is the
    one that plausibly binds in the WAEMU, and it falls on the intended
    beneficiaries.
    """
    d = derived()
    r = IN["enaira_adoption_rate"] if adoption_rate is None else adoption_rate
    a = IN["adoption_unbanked"] if adoption_unbanked is None else adoption_unbanked
    m = d["median_wallet_balance_xof"] if median is None else median
    s = IN["sigma_balances"] if sigma is None else sigma
    sd = IN["deposit_funded_share"] if s_dep is None else s_dep
    si = IN["informal_funded_share"] if s_inf is None else s_inf

    eh = expected_capped_holding(m, s, cap)
    banked_adopters = r * IN["emoney_accounts_active"]
    # Unbanked adopters, scaled off the same active-account base.
    unbanked_adopters = a * IN["emoney_accounts_active"]

    bal_banked = banked_adopters * eh
    bal_unbanked = unbanked_adopters * eh
    total = bal_banked + bal_unbanked

    from_deposits = bal_banked * sd
    from_informal = bal_unbanked * si
    from_new = total - from_deposits - from_informal

    dep_stock_xof = d["deposit_stock_bn_xof"] * 1e9
    resources_xof = IN["banking_resources"] * 1e9
    lending_at_risk = from_deposits * (1 - IN["central_bank_offset"])

    return {
        "cap_xof": cap,
        "expected_holding_xof": eh,
        "share_for_whom_cap_binds": share_at_cap(m, s, cap),
        "adopters_banked": banked_adopters,
        "adopters_unbanked": unbanked_adopters,
        "effective_users": (banked_adopters + unbanked_adopters) * (1 - IN["enaira_dormancy"]),
        "total_balances_bn_xof": total / 1e9,
        "from_bank_deposits_bn_xof": from_deposits / 1e9,
        "from_informal_savings_bn_xof": from_informal / 1e9,
        "from_new_money_bn_xof": from_new / 1e9,
        "deposit_exposure_share": from_deposits / dep_stock_xof,
        "resources_exposure_share": from_deposits / resources_xof,
        "emoney_float_share": total / (IN["emoney_float"] * 1e9),
        "lending_at_risk_bn_xof": lending_at_risk / 1e9,
    }


# ---------------------------------------------------------------------------
# 4. CAP CALIBRATION
# ---------------------------------------------------------------------------

def cap_calibration() -> dict:
    """
    Two independent external benchmarks for a cap, both built only from
    observed inputs.

    (a) INCOME-SCALED. The digital euro limit under discussion, expressed as a
        share of EU27 income per head, applied to WAEMU income per head.

    (b) USABILITY. The ECB's stated approach is that a cap should cover
        ordinary payment needs rather than act as a store of value. Taking the
        80th percentile of the observed distribution of wallet balances gives
        a cap that leaves four in five users unconstrained.

    A third figure is sometimes quoted beside these and should not be: the
    8,000 XOF free threshold is a limit on sending over a day, a FLOW, not a
    cap on a balance, a STOCK. They are not substitutes and not comparable.
    """
    d = derived()
    share_of_income = IN["digital_euro_limit"] / IN["eu27_gdp_per_capita"]
    income_scaled = share_of_income * d["gdp_per_capita_xof"]

    mu = np.log(d["median_wallet_balance_xof"])
    usability = float(np.exp(mu + IN["sigma_balances"] * norm.ppf(0.80)))

    return {
        "digital_euro_share_of_income": share_of_income,
        "digital_euro_months_of_income": share_of_income * 12,
        "income_scaled_cap_xof": income_scaled,
        "usability_cap_xof": usability,
        "usability_percentile": 0.80,
        "assumed_cap_xof": IN["holding_cap"],
        "assumed_vs_income_scaled": IN["holding_cap"] / income_scaled,
        "assumed_vs_usability": IN["holding_cap"] / usability,
        "assumed_in_months_of_income": IN["holding_cap"] / d["monthly_income_xof"],
    }


# ---------------------------------------------------------------------------
# 5. ADOPTION
# ---------------------------------------------------------------------------

def adoption_prior() -> dict:
    """
    Anchor adoption on the only African retail CBDC with a published record.

    Two rates follow from the eNaira, and they differ by two orders of
    magnitude:

        WALLET adoption   0.8%  of active accounts opened one
        EFFECTIVE use     0.8% x 1.5% = 0.012% actually transacted

    The second governs inclusion; the first governs bank funding. That
    asymmetry is the paper's central finding.
    """
    base = IN["emoney_accounts_active"]
    wallet_rate = IN["enaira_adoption_rate"]
    effective_rate = wallet_rate * (1 - IN["enaira_dormancy"])
    return {
        "active_account_base": base,
        "wallet_rate": wallet_rate,
        "effective_rate": effective_rate,
        "dormancy": IN["enaira_dormancy"],
        "implied_wallets": base * wallet_rate,
        "implied_active_users": base * effective_rate,
        "optimistic_rate": 0.05,
        "optimistic_wallets": base * 0.05,
        "optimistic_multiple": 0.05 / wallet_rate,
    }


def adoption_sweep(n: int = 40) -> list[dict]:
    """
    Risk and inclusion against adoption, on one axis each.

    Both rise together. There is no region where bank-funding risk is low and
    effective inclusion is high, because both are proportional to adoption.
    """
    lo = IN["enaira_adoption_rate"]
    hi = 0.05
    out = []
    for r in np.linspace(lo, hi, n):
        a = IN["adoption_unbanked"] * (r / hi)
        fd = funding_decomposition(IN["holding_cap"],
                                   adoption_rate=float(r),
                                   adoption_unbanked=float(a))
        out.append({
            "adoption_rate": float(r),
            "deposit_exposure_share": fd["deposit_exposure_share"],
            "informal_displacement_bn_xof": fd["from_informal_savings_bn_xof"],
            "effective_users": fd["effective_users"],
            "total_balances_bn_xof": fd["total_balances_bn_xof"],
        })
    return out


# ---------------------------------------------------------------------------
# 6. UNCERTAINTY
# ---------------------------------------------------------------------------

def monte_carlo(n: int = 20_000, cap: float | None = None) -> dict:
    """Draw every uncertain parameter jointly, rather than one at a time."""
    cap = IN["holding_cap"] if cap is None else cap
    d = derived()
    base = IN["emoney_accounts_active"]

    lo, hi = IN["enaira_adoption_rate"], 0.05
    mu_r = (np.log(lo) + np.log(hi)) / 2
    sg_r = (np.log(hi) - np.log(lo)) / 4
    rate = RNG.lognormal(mu_r, sg_r, n)

    # The mean balance is observed, so it is drawn tightly around that value
    # to reflect measurement and timing only, not ignorance.
    mean_bal = RNG.normal(d["mean_wallet_balance_xof"],
                          d["mean_wallet_balance_xof"] * 0.15, n)
    mean_bal = np.clip(mean_bal, 5_000, None)
    sig = RNG.triangular(0.7, IN["sigma_balances"], 1.6, n)
    med = mean_bal / np.exp(sig ** 2 / 2)
    sdep = RNG.triangular(0.4, IN["deposit_funded_share"], 0.95, n)

    mu = np.log(med)
    z1 = (np.log(cap) - mu - sig ** 2) / sig
    z2 = (np.log(cap) - mu) / sig
    eh = np.exp(mu + sig ** 2 / 2) * norm.cdf(z1) + cap * (1 - norm.cdf(z2))

    exposure = (rate * base * eh * sdep) / (d["deposit_stock_bn_xof"] * 1e9)

    params = {"adoption_rate": rate, "mean_balance": mean_bal,
              "sigma": sig, "deposit_share": sdep}
    X = np.column_stack([np.log(v) for v in params.values()])
    y = np.log(exposure)
    Xs = (X - X.mean(0)) / X.std(0)
    ys = (y - y.mean()) / y.std()
    beta, *_ = np.linalg.lstsq(Xs, ys, rcond=None)
    r2 = float(1 - np.sum((ys - Xs @ beta) ** 2) / np.sum(ys ** 2))
    src = (beta ** 2) / np.sum(beta ** 2)

    counts, edges = np.histogram(exposure, bins=40)
    return {
        "n_draws": n,
        "cap_xof": cap,
        "exposure_percentiles": {
            k: float(np.percentile(exposure, p))
            for k, p in [("p05", 5), ("p25", 25), ("p50", 50), ("p75", 75), ("p95", 95)]
        },
        "baseline_point": funding_decomposition(cap)["deposit_exposure_share"],
        "histogram": [{"lo": float(edges[i]), "hi": float(edges[i + 1]),
                       "count": int(counts[i])} for i in range(len(counts))],
        "variance_attribution": [
            {"parameter": k, "src_share": float(s),
             "spearman_rho": float(spearmanr(v, exposure).statistic)}
            for (k, v), s in zip(params.items(), src)
        ],
        "attribution_r2": r2,
    }


def tornado(outcome: str = "deposit_exposure_share") -> dict:
    """
    One-at-a-time swing, each parameter across its plausible range.

    The holding cap is included deliberately: it is the lever the policy
    debate is about. Where it ranks is a result, not an oversight.
    """
    d = derived()
    central = {
        "holding_cap": IN["holding_cap"],
        "adoption_rate": IN["enaira_adoption_rate"],
        "adoption_unbanked": IN["adoption_unbanked"],
        "median_balance": d["median_wallet_balance_xof"],
        "sigma": IN["sigma_balances"],
        "deposit_share": IN["deposit_funded_share"],
        "informal_share": IN["informal_funded_share"],
    }
    ranges = {
        "holding_cap": (50_000, 1_000_000),
        "adoption_rate": (IN["enaira_adoption_rate"], 0.05),
        "adoption_unbanked": (0.005, 0.10),
        "median_balance": (d["median_wallet_balance_xof"] * 0.6,
                           d["median_wallet_balance_xof"] * 1.6),
        "sigma": (0.7, 1.6),
        "deposit_share": (0.4, 0.95),
        "informal_share": (0.2, 0.9),
    }

    def run(over: dict) -> float:
        p = {**central, **over}
        return funding_decomposition(
            p["holding_cap"], adoption_rate=p["adoption_rate"],
            adoption_unbanked=p["adoption_unbanked"], median=p["median_balance"],
            sigma=p["sigma"], s_dep=p["deposit_share"], s_inf=p["informal_share"],
        )[outcome]

    bars = []
    for k, (lo, hi) in ranges.items():
        a, b = run({k: lo}), run({k: hi})
        bars.append({"parameter": k, "low": a, "high": b,
                     "low_input": lo, "high_input": hi, "swing": abs(b - a)})
    bars.sort(key=lambda x: x["swing"], reverse=True)
    return {"outcome": outcome, "baseline": run({}), "bars": bars}


# ---------------------------------------------------------------------------
# 7. THE BENEFIT SIDE
# ---------------------------------------------------------------------------

def daily_fee(day_total: float, threshold: float, rate: float,
              basis: str = "excess") -> float:
    """
    Fee on one day's cumulative sending through one participant.

    The communique sets a free threshold and permits up to 0.8% above it, but
    available reporting does not settle how the charge applies to the
    transaction that crosses the threshold. Both readings are implemented and
    the site exposes the choice rather than hiding it.
    """
    if day_total <= threshold:
        return 0.0
    return (day_total - threshold) * rate if basis == "excess" else day_total * rate


def fee_for_schedule(transfers: list[tuple[int, float]], threshold: float,
                     rate: float, basis: str = "excess") -> float:
    by_day: dict[int, float] = {}
    for day, amt in transfers:
        by_day[day] = by_day.get(day, 0.0) + amt
    return sum(daily_fee(v, threshold, rate, basis) for v in by_day.values())


def fee_burden(monthly_sent: float | None = None, transfers: int | None = None,
               threshold: float | None = None, basis: str = "excess",
               n_households: int = 5_000) -> dict:
    """
    What the status quo costs a household, and what the same money costs
    rescheduled. Because the threshold is cumulative per DAY, the fee depends
    on scheduling as much as on amount.
    """
    M = IN["monthly_sent"] if monthly_sent is None else monthly_sent
    k = int(IN["transfers_per_month"] if transfers is None else transfers)
    T = IN["pispi_free_threshold"] if threshold is None else threshold
    f = IN["pispi_fee_ceiling"]

    rng = np.random.default_rng(SEED)
    as_is, one_per, split = [], [], []
    for _ in range(n_households):
        raw = rng.lognormal(0.0, 1.0, k)
        amts = raw / raw.sum() * M
        days = rng.integers(1, max(2, k // 2 + 1), k)
        as_is.append(fee_for_schedule(list(zip(days, amts)), T, f, basis))
        one_per.append(fee_for_schedule([(i + 1, a) for i, a in enumerate(amts)], T, f, basis))
        sched, day = [], 1
        for a in amts:
            chunks = int(np.ceil(a / T))
            for _c in range(chunks):
                sched.append((min(day, 30), a / chunks))
                day += 1
        split.append(fee_for_schedule(sched, T, f, basis))

    a_m, o_m, s_m = float(np.mean(as_is)), float(np.mean(one_per)), float(np.mean(split))
    return {
        "monthly_sent_xof": M, "transfers_per_month": k, "threshold_xof": T,
        "fee_rate": f, "fee_basis": basis,
        "as_is_annual_xof": a_m * 12,
        "one_per_day_annual_xof": o_m * 12,
        "split_large_annual_xof": s_m * 12,
        "annual_saving_xof": (a_m - s_m) * 12,
        "share_of_sending": a_m / M if M else 0.0,
        "benefit_ceiling_annual_xof": a_m * 12,
    }


def threshold_response() -> dict:
    """
    Why the BCEAO's 75% estimate is a floor.

    A cap on a daily flow is a cap households can reschedule around. Anyone
    whose monthly sending fits inside 30 x 8,000 can reach a zero fee by
    spreading it, without sending less.
    """
    T = IN["pispi_free_threshold"]
    capacity = T * 30
    d = derived()
    med = d["monthly_income_xof"] * 0.5
    share = float(norm.cdf((np.log(capacity) - np.log(med)) / 1.0))
    return {
        "daily_threshold_xof": T,
        "monthly_free_capacity_xof": capacity,
        "assumed_median_monthly_sending_xof": med,
        "share_able_to_reach_zero": share,
        "bceao_estimate": IN["pispi_share_free"],
    }


def break_even(pilot_cost_mn: float | None = None) -> dict:
    """
    Solve for the benefit a pilot would have to deliver, then compare it with
    a ceiling on what it plausibly could: the PI-SPI fee a household avoids.

    Avoided fees are mostly a transfer from providers to households, not a net
    efficiency gain, so using the whole fee as the ceiling is generous to the
    pilot.
    """
    C = (IN["pilot_cost_5yr"] if pilot_cost_mn is None else pilot_cost_mn) * 1e6
    years = 5
    ap = adoption_prior()
    ceiling = fee_burden()["benefit_ceiling_annual_xof"]
    scenarios = []
    for key, label, adopters in [
        ("wallets", "eNaira rate, wallets opened", ap["implied_wallets"]),
        ("active", "eNaira rate, users transacting", ap["implied_active_users"]),
        ("optimistic", "Optimistic, 5% of active accounts", ap["optimistic_wallets"]),
    ]:
        req = C / (adopters * years) if adopters > 0 else float("inf")
        scenarios.append({
            "key": key, "scenario": label, "adopters": adopters,
            "required_annual_benefit_xof": req,
            "benefit_ceiling_xof": ceiling,
            "ratio": req / ceiling if ceiling else float("inf"),
            "clears": req <= ceiling,
        })
    return {"pilot_cost_mn_xof": C / 1e6, "years": years, "scenarios": scenarios}


def cost_effectiveness(new_threshold: float = 20_000) -> dict:
    """
    Same objective, two instruments, measured in household fee relief per XOF
    of public cost.

    Raising the free threshold on a rail that is already compulsory is close
    to a pure transfer and reaches every user immediately. A pilot carries its
    build cost whether or not anyone adopts.
    """
    now = fee_burden()
    after = fee_burden(threshold=new_threshold)
    relief_per_user = now["as_is_annual_xof"] - after["as_is_annual_xof"]
    reached = IN["pispi_users"] * (1 - IN["pispi_share_free"])
    threshold_relief = relief_per_user * reached

    ap = adoption_prior()
    pilot_relief = now["as_is_annual_xof"] * ap["implied_active_users"]
    pilot_cost = IN["pilot_cost_5yr"] * 1e6 / 5

    return {
        "instrument_a": {
            "new_threshold_xof": new_threshold,
            "households_reached": reached,
            "annual_relief_xof": threshold_relief,
            "annual_cost_xof": threshold_relief,
            "relief_per_xof": 1.0,
        },
        "instrument_b": {
            "adopters": ap["implied_active_users"],
            "annual_relief_xof": pilot_relief,
            "annual_cost_xof": pilot_cost,
            "relief_per_xof": pilot_relief / pilot_cost if pilot_cost else 0.0,
        },
    }


# ---------------------------------------------------------------------------
# 8. ASSEMBLE
# ---------------------------------------------------------------------------

def build() -> dict:
    # Sampled at exactly the steps the website's cap slider can take, so the
    # value shown is always computed for the cap named on screen rather than
    # for a nearby sample point.
    smooth = np.arange(25_000, 1_000_001, 25_000, dtype=float)
    d = derived()
    return {
        "meta": {
            "title": "Designing a retail e-CFA for West Africa",
            "course": "ECO 332 Money and Banking, Fall 2026",
            "generated_by": "analysis/analysis.py",
            "seed": SEED,
            "status_legend": {
                "OBSERVED": "published figure with a named source and a date",
                "DERIVED": "arithmetic on observed inputs; formula shown",
                "ASSUMED": "chosen for scenario illustration, not estimated",
            },
        },
        "inputs": [asdict(i) for i in OBSERVED + ASSUMED],
        "derived": d,
        "derived_notes": DERIVED_NOTES,
        "baseline": funding_decomposition(IN["holding_cap"]),
        # Every field the website's cap tab shows, at every cap the slider can
        # select. Anything displayed beside the slider has to move with it;
        # a figure frozen at the baseline while its neighbours change is worse
        # than no figure.
        "cap_curve": [
            {"cap_xof": float(c), **{k: v for k, v in funding_decomposition(float(c)).items()}}
            for c in smooth
        ],
        "cap_calibration": cap_calibration(),
        "adoption_prior": adoption_prior(),
        "adoption_sweep": adoption_sweep(),
        "monte_carlo": monte_carlo(),
        "tornado": tornado("deposit_exposure_share"),
        "tornado_informal": tornado("from_informal_savings_bn_xof"),
        "fee_burden": fee_burden(),
        "threshold_response": threshold_response(),
        "break_even": break_even(),
        "break_even_sweep": [
            {"pilot_cost_mn_xof": c, **break_even(c)}
            for c in [5_000, 10_000, 15_000, 25_000, 50_000]
        ],
        "cost_effectiveness": cost_effectiveness(),
    }


def main() -> None:
    r = build()
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(r, indent=2))

    d, b, cal = r["derived"], r["baseline"], r["cap_calibration"]
    ap, mc, be, ce = r["adoption_prior"], r["monte_carlo"], r["break_even"], r["cost_effectiveness"]
    fb = r["fee_burden"]

    print(f"wrote {OUT_PATH}\n")
    print("DERIVED FROM OBSERVED DATA")
    print(f"  mean active wallet balance  {d['mean_wallet_balance_xof']:>12,.0f} XOF")
    print(f"  implied median balance      {d['median_wallet_balance_xof']:>12,.0f} XOF")
    print(f"  income per head             {d['gdp_per_capita_xof']:>12,.0f} XOF/yr")
    print(f"  deposit stock               {d['deposit_stock_bn_xof']:>12,.1f} bn XOF")

    print(f"\nBASELINE, cap {IN['holding_cap']:,.0f} XOF, adoption at the eNaira rate")
    print(f"  expected holding            {b['expected_holding_xof']:>12,.0f} XOF")
    print(f"  cap binds for               {b['share_for_whom_cap_binds']:>12.1%}")
    print(f"  adopters                    {b['adopters_banked'] + b['adopters_unbanked']:>12,.0f}")
    print(f"  of whom transacting         {b['effective_users']:>12,.0f}")
    print(f"  total balances              {b['total_balances_bn_xof']:>12,.1f} bn XOF")
    print(f"    from deposits             {b['from_bank_deposits_bn_xof']:>12,.1f} bn XOF")
    print(f"    from informal savings     {b['from_informal_savings_bn_xof']:>12,.1f} bn XOF")
    print(f"    from cash                 {b['from_new_money_bn_xof']:>12,.1f} bn XOF")
    print(f"  deposit exposure            {b['deposit_exposure_share']:>12.3%}")
    print(f"  share of resources          {b['resources_exposure_share']:>12.3%}")

    print("\nCAP CALIBRATION")
    print(f"  income-scaled               {cal['income_scaled_cap_xof']:>12,.0f} XOF")
    print(f"  usability, p80              {cal['usability_cap_xof']:>12,.0f} XOF")
    print(f"  the paper's illustration    {cal['assumed_cap_xof']:>12,.0f} XOF"
          f"  ({cal['assumed_vs_income_scaled']:.1f}x income-scaled)")

    print("\nADOPTION")
    print(f"  eNaira wallet rate          {ap['wallet_rate']:>12.2%}")
    print(f"  implied wallets             {ap['implied_wallets']:>12,.0f}")
    print(f"  implied transacting         {ap['implied_active_users']:>12,.0f}")

    print("\nTORNADO, swing in deposit exposure")
    for bar in r["tornado"]["bars"]:
        print(f"  {bar['parameter']:<22}{bar['swing']:>12.4%}")

    print("\nMONTE CARLO")
    for k, v in mc["exposure_percentiles"].items():
        print(f"  {k:<22}{v:>12.4%}")

    print("\nFEE BURDEN per household per year")
    print(f"  as scheduled now            {fb['as_is_annual_xof']:>12,.0f} XOF")
    print(f"  one transfer per day        {fb['one_per_day_annual_xof']:>12,.0f} XOF")
    print(f"  large transfers split       {fb['split_large_annual_xof']:>12,.0f} XOF")

    print("\nBREAK-EVEN, required benefit per adopter per year")
    for s in be["scenarios"]:
        print(f"  {s['scenario']:<36}{s['required_annual_benefit_xof']:>12,.0f}"
              f"  [{'clears' if s['clears'] else 'fails ' + format(s['ratio'], '.0f') + 'x'}]")

    print("\nCOST-EFFECTIVENESS, relief per XOF of public cost")
    print(f"  raise the free threshold    {ce['instrument_a']['relief_per_xof']:>12,.3f}")
    print(f"  e-CFA pilot                 {ce['instrument_b']['relief_per_xof']:>12,.5f}")


if __name__ == "__main__":
    main()
