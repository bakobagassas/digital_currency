"""
Designing a retail CBDC for West Africa: reproducible numerical analysis.

ECO 332 Money and Banking, Fall 2026.

This file is the analysis file submitted alongside the policy paper. It is also
the data source for the project website: running it writes ../data/model.json,
which the Policy lab pages read. Nothing on the site is computed anywhere else.

READING THIS FILE
-----------------
Every input is tagged with one of three statuses:

    OBSERVED      a published figure, with source and date
    DERIVED       computed from OBSERVED inputs, formula shown
    HYPOTHETICAL  an assumption chosen for scenario illustration, not estimated

No OBSERVED figure is ever adjusted, and no HYPOTHETICAL figure is ever
described as a forecast. The distinction is the whole point: the paper's claim
is about what would have to be true, not about what will happen.

Run:  python3 analysis.py
Deps: numpy, scipy  (see requirements.txt)
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field, asdict
from pathlib import Path

import numpy as np
from scipy.stats import norm, spearmanr

OUT_PATH = Path(__file__).resolve().parent.parent / "data" / "model.json"
SEED = 332  # course number, so results are stable across runs
RNG = np.random.default_rng(SEED)


# ---------------------------------------------------------------------------
# 1. INPUTS
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class Input:
    """A single model input, carrying its own provenance."""
    key: str
    value: float
    unit: str
    status: str          # OBSERVED | DERIVED | HYPOTHETICAL
    source: str
    as_of: str
    note: str = ""


OBSERVED: list[Input] = [
    # --- Regional financial inclusion -------------------------------------
    Input("broad_usage_2025", 0.761, "share of adults", "OBSERVED",
          "BCEAO (2026a), Rapport annuel inclusion financiere 2025", "2025",
          "Broad financial-service usage. NOT comparable to World Bank "
          "survey-based account ownership; different construction."),
    Input("broad_usage_2024", 0.736, "share of adults", "OBSERVED",
          "BCEAO (2026a)", "2024", ""),
    Input("strict_banking_rate_2025", 0.269, "share of adults", "OBSERVED",
          "BCEAO (2026a)", "2025", ""),
    Input("expanded_banking_rate_2025", 0.506, "share of adults", "OBSERVED",
          "BCEAO (2026a)", "2025",
          "Includes microfinance and e-money accounts."),

    # --- Banking sector ----------------------------------------------------
    Input("banking_resources_2025", 67_459.9, "bn XOF", "OBSERVED",
          "Commission Bancaire de l'UMOA (2026), Rapport annuel 2025", "2025", ""),
    Input("deposit_share_of_resources", 0.833, "share", "OBSERVED",
          "Commission Bancaire de l'UMOA (2026)", "2025",
          "Rounded in the source, so the derived deposit stock carries "
          "approximate precision only."),

    # --- Population --------------------------------------------------------
    Input("adult_population", 77_000_000, "adults", "OBSERVED",
          "BCEAO via Financial Afrik (2026), reported range 75-80 million; "
          "midpoint used", "2026-07",
          "Midpoint of a reported range, not a census figure."),
    Input("unbanked_phone_owners", 26_000_000, "adults", "OBSERVED",
          "World Bank (2024), Project P181251", "2024",
          "HISTORICAL. Drawn from earlier financial-inclusion evidence. Must "
          "not be read as a measured 2025 or 2026 count."),

    # --- PI-SPI: the status quo, as it actually stands ---------------------
    Input("pispi_participants", 175, "institutions", "OBSERVED",
          "BCEAO list of authorised participants, via Financial Afrik", "2026-09-30",
          "Up from 104 two months earlier and 80 in June 2026."),
    Input("pispi_users", 38_000_000, "people with access", "OBSERVED",
          "BCEAO via Ecofin Agency", "2026-10",
          "People with ACCESS to instant payment services. Not verified "
          "active users."),
    Input("pispi_free_threshold_daily", 8_000, "XOF per day", "OBSERVED",
          "BCEAO communique, 2 October 2026; effective 2 November 2026",
          "2026-11-02",
          "Cumulative per user, per day, per participant. Unlimited number "
          "of operations below it. Splitting one transfer does not reset it, "
          "but a new day or a different participant does."),
    Input("pispi_fee_above_threshold", 0.008, "share of amount", "OBSERVED",
          "BCEAO communique, 2 October 2026", "2026-11-02",
          "A CEILING of 0.8% before tax, not a posted rate. Providers may "
          "charge between 0 and 0.8%."),
    Input("pispi_share_free_bceao_estimate", 0.75, "share of transactions",
          "OBSERVED", "BCEAO estimate, via Ecofin Agency", "2026-10",
          "BCEAO's own estimate of transactions remaining free under the "
          "8,000 XOF threshold."),

    # --- Nigeria's eNaira: the only African retail CBDC with a track record
    Input("enaira_retail_wallets", 860_000, "wallets", "OBSERVED",
          "Ree (2023), IMF WP/23/104", "2021-11",
          "Total retail eNaira wallets at end-November 2021."),
    Input("enaira_share_of_active_accounts", 0.008, "share", "OBSERVED",
          "Ree (2023)", "2021-11",
          "Retail wallets as a share of Nigeria's active bank accounts."),
    Input("enaira_dormancy", 0.985, "share of wallets", "OBSERVED",
          "Ree (2023), as reported by the IMF", "2023",
          "Share of eNaira wallets never used even once."),

    # --- Digital euro benchmark -------------------------------------------
    Input("digital_euro_holding_limit", 3_000, "EUR", "OBSERVED",
          "ECB, as discussed in Bruegel (2023) and the Eurosystem holding-"
          "limit workshop (2024)", "2024",
          "Figure under consideration, not an adopted limit."),
    Input("eur_xof_peg", 655.957, "XOF per EUR", "OBSERVED",
          "Fixed parity, Banque de France", "2026", "Fixed, not a market rate."),
    Input("waemu_gdp_per_capita_usd", 1_615.0, "USD per year", "OBSERVED",
          "IMF (2026), WAEMU common policies press release PR26/166", "2025", ""),
    Input("usd_xof_indicative", 585.0, "XOF per USD", "OBSERVED",
          "Indicative market rate implied by the EUR peg", "2026",
          "VERIFY before final submission. XOF is pegged to the euro, so the "
          "USD rate moves with EUR/USD."),

    # --- NEEDS A CITATION BEFORE SUBMISSION -------------------------------
    Input("euro_area_gdp_per_capita_eur", 40_000.0, "EUR per year", "OBSERVED",
          "PLACEHOLDER - replace with Eurostat nama_10_pc before submission",
          "2025",
          "FLAGGED. Order-of-magnitude value used for the income-scaling "
          "calibration. The calibration result is sensitive to this; cite it."),
]

HYPOTHETICAL: list[Input] = [
    Input("adoption_rate_unbanked", 0.10, "share", "HYPOTHETICAL",
          "Paper's baseline illustration", "n/a",
          "Share of historically unbanked phone owners who adopt. Compared "
          "against the eNaira analogue in analysis 4."),
    Input("banked_adopters", 2_000_000, "adults", "HYPOTHETICAL",
          "Paper's baseline illustration", "n/a", ""),
    Input("holding_cap", 300_000, "XOF", "HYPOTHETICAL",
          "Paper's baseline illustration", "n/a",
          "Calibrated against two external benchmarks in analysis 2."),
    Input("median_desired_balance", 25_000, "XOF", "HYPOTHETICAL",
          "Assumption: roughly one third of monthly GDP per capita", "n/a",
          "Median of the assumed lognormal distribution of DESIRED e-CFA "
          "balances, before any cap is applied."),
    Input("sigma_desired_balance", 1.10, "log points", "HYPOTHETICAL",
          "Assumption, chosen to give a right-skewed balance distribution",
          "n/a",
          "Dispersion of desired balances. Swept in the Monte Carlo."),
    Input("deposit_funded_share_banked", 0.80, "share", "HYPOTHETICAL",
          "Paper's baseline illustration", "n/a",
          "Share of banked adopters' e-CFA balances funded by moving bank "
          "deposits."),
    Input("informal_funded_share_unbanked", 0.60, "share", "HYPOTHETICAL",
          "NEW in this revision", "n/a",
          "Share of unbanked adopters' balances funded out of informal "
          "savings (tontines, cash hoards, shopkeeper credit) rather than "
          "new money. The paper's earlier version implicitly set this to 0."),
    Input("central_bank_offset", 0.80, "share", "HYPOTHETICAL",
          "Assumption informed by Bouis et al. (2024) and ECB OP 346", "n/a",
          "Share of a reserve drain offset by banks' own excess reserves or "
          "central-bank operations, so that it does not reduce lending. ECB "
          "simulation found roughly 82% replaced from own excess reserves at "
          "a 3,000 EUR limit."),
    Input("pilot_cost_5yr", 15_000, "mn XOF", "HYPOTHETICAL",
          "Assumption, swept over a range", "n/a",
          "Five-year cost of a capped e-CFA pilot: build, integration, "
          "supervision, evaluation. No published WAEMU figure exists; this "
          "is swept from 5,000 to 50,000 mn XOF."),
    Input("monthly_sent_per_adopter", 45_000, "XOF per month", "HYPOTHETICAL",
          "Assumption", "n/a",
          "Digital transfers sent per adopter per month, used to size the "
          "fee-saving ceiling."),
    Input("transfers_per_month", 6, "count", "HYPOTHETICAL",
          "Assumption", "n/a",
          "Number of separate send events per month, which determines how "
          "the 8,000 XOF daily cumulative threshold bites."),
]

IN = {i.key: i.value for i in OBSERVED + HYPOTHETICAL}
PROVENANCE = {i.key: asdict(i) for i in OBSERVED + HYPOTHETICAL}


# ---------------------------------------------------------------------------
# DERIVED QUANTITIES
# ---------------------------------------------------------------------------

def derived() -> dict:
    """Quantities computed from OBSERVED inputs only. Formulas shown."""
    deposit_stock = IN["banking_resources_2025"] * IN["deposit_share_of_resources"]
    waemu_monthly_xof = IN["waemu_gdp_per_capita_usd"] * IN["usd_xof_indicative"] / 12
    euro_monthly_eur = IN["euro_area_gdp_per_capita_eur"] / 12
    banked_adults = IN["expanded_banking_rate_2025"] * IN["adult_population"]
    return {
        "deposit_stock_bn_xof": deposit_stock,
        "deposit_stock_formula": "67,459.9 bn XOF x 0.833",
        "waemu_monthly_income_xof": waemu_monthly_xof,
        "waemu_monthly_income_formula": "1,615 USD/yr x 585 XOF/USD / 12",
        "euro_area_monthly_income_eur": euro_monthly_eur,
        "banked_adults": banked_adults,
        "banked_adults_formula": "50.6% expanded banking rate x 77 mn adults",
        "pispi_access_share_of_adults": IN["pispi_users"] / IN["adult_population"],
    }


# ---------------------------------------------------------------------------
# 2. CORE MODEL: expected holding under a cap
# ---------------------------------------------------------------------------

def expected_capped_holding(median: float, sigma: float, cap: float) -> float:
    """
    E[min(X, L)] where X ~ Lognormal(mu = ln(median), sigma).

    This replaces the paper's earlier `cap x mean-fraction-of-cap` term. That
    term was linear in the cap and held the mean fraction fixed, which is
    behaviourally wrong: a cap only binds on households that wanted to hold
    MORE than the cap. Truncating the distribution instead makes expected
    holdings CONCAVE in the cap and bounded above by E[X], which is what
    produces a genuine cap-choice problem rather than a straight line.

        E[min(X,L)] = exp(mu + s^2/2) * Phi((lnL - mu - s^2)/s)
                      + L * (1 - Phi((lnL - mu)/s))

    First term: contribution of households below the cap.
    Second term: the capped mass, all sitting exactly at L.
    """
    mu = np.log(median)
    z1 = (np.log(cap) - mu - sigma ** 2) / sigma
    z2 = (np.log(cap) - mu) / sigma
    below = np.exp(mu + sigma ** 2 / 2) * norm.cdf(z1)
    at_cap = cap * (1 - norm.cdf(z2))
    return float(below + at_cap)


def share_at_cap(median: float, sigma: float, cap: float) -> float:
    """Share of adopters who would hold exactly the cap, i.e. for whom it binds."""
    mu = np.log(median)
    return float(1 - norm.cdf((np.log(cap) - mu) / sigma))


# ---------------------------------------------------------------------------
# 3. THREE-SOURCE FUNDING DECOMPOSITION
# ---------------------------------------------------------------------------

def funding_decomposition(cap: float,
                          adoption_unbanked: float | None = None,
                          banked_adopters: float | None = None,
                          median: float | None = None,
                          sigma: float | None = None,
                          s_dep: float | None = None,
                          s_inf: float | None = None) -> dict:
    """
    Split e-CFA balances by where the money comes from.

    The paper's earlier version assumed the unbanked cohort converts zero bank
    deposits, which is right, and then implicitly assumed it converts nothing
    at all, which is not. Unbanked households are not holding idle cash: they
    are already intermediated through tontines, mobile-money float and
    shopkeeper credit. So balances have three sources, and the welfare sign
    differs by source:

        bank deposits   -> the standard disintermediation channel
        informal savings-> disintermediation of ROSCAs and cash pools, which
                           lend to exactly the households the policy targets
        new money       -> reduced cash holding, no intermediation displaced

    Only the first appears in the published CBDC literature. The second is
    the one that plausibly binds in WAEMU.
    """
    a = IN["adoption_rate_unbanked"] if adoption_unbanked is None else adoption_unbanked
    N = IN["banked_adopters"] if banked_adopters is None else banked_adopters
    m = IN["median_desired_balance"] if median is None else median
    s = IN["sigma_desired_balance"] if sigma is None else sigma
    sd = IN["deposit_funded_share_banked"] if s_dep is None else s_dep
    si = IN["informal_funded_share_unbanked"] if s_inf is None else s_inf

    eh = expected_capped_holding(m, s, cap)
    unbanked_adopters = IN["unbanked_phone_owners"] * a

    bal_banked = N * eh
    bal_unbanked = unbanked_adopters * eh
    total = bal_banked + bal_unbanked

    from_deposits = bal_banked * sd
    from_informal = bal_unbanked * si
    from_new = total - from_deposits - from_informal

    d = derived()
    dep_stock_xof = d["deposit_stock_bn_xof"] * 1e9

    # Lending effect, following the balance-sheet logic in Bouis et al. (2024):
    # a deposit drain only reduces lending to the extent it is NOT absorbed by
    # banks' own excess reserves or offset by central-bank operations.
    lending_at_risk = from_deposits * (1 - IN["central_bank_offset"])

    return {
        "cap_xof": cap,
        "expected_holding_xof": eh,
        "share_for_whom_cap_binds": share_at_cap(m, s, cap),
        "adopters_banked": N,
        "adopters_unbanked": unbanked_adopters,
        "total_balances_bn_xof": total / 1e9,
        "from_bank_deposits_bn_xof": from_deposits / 1e9,
        "from_informal_savings_bn_xof": from_informal / 1e9,
        "from_new_money_bn_xof": from_new / 1e9,
        "deposit_exposure_share": from_deposits / dep_stock_xof,
        "lending_at_risk_bn_xof": lending_at_risk / 1e9,
    }


def cap_curve(caps: np.ndarray) -> list[dict]:
    """Deposit exposure across holding caps. Concave, unlike the paper's table."""
    return [funding_decomposition(float(c)) for c in caps]


# ---------------------------------------------------------------------------
# 4. CAP CALIBRATION: two external benchmarks
# ---------------------------------------------------------------------------

def cap_calibration() -> dict:
    """
    The paper's 300,000 XOF cap is an illustration with no stated basis. Two
    independent benchmarks suggest it is high.

    (a) INCOME-SCALED. The digital euro limit under discussion is 3,000 EUR,
        close to one month of euro-area income per head. Scaling by income per
        head gives the WAEMU equivalent.

    (b) USABILITY. The ECB's stated calibration approach is usability-based:
        the cap should cover ordinary monthly payment needs, not act as a
        store of value. Taking the 80th percentile of assumed monthly payment
        needs gives a second anchor.

    A third figure is often quoted alongside these but measures something
    different and is reported here only to prevent the confusion: the PI-SPI
    free threshold of 8,000 XOF per day is a FLOW over a day, not a STOCK
    cap on a balance. 8,000 x 30 is monthly free sending capacity, not a
    holding limit, and the two are not substitutes.
    """
    d = derived()
    euro_months = IN["digital_euro_holding_limit"] / d["euro_area_monthly_income_eur"]
    income_scaled = euro_months * d["waemu_monthly_income_xof"]

    # Usability anchor: 80th percentile of monthly payment needs, assumed
    # lognormal with median at half of monthly income.
    median_need = d["waemu_monthly_income_xof"] * 0.5
    sigma_need = 0.9
    usability = float(np.exp(np.log(median_need) + sigma_need * norm.ppf(0.80)))

    return {
        "digital_euro_limit_in_months_of_income": euro_months,
        "income_scaled_cap_xof": income_scaled,
        "usability_cap_xof": usability,
        "usability_percentile": 0.80,
        "papers_cap_xof": IN["holding_cap"],
        "papers_cap_vs_income_scaled": IN["holding_cap"] / income_scaled,
        "papers_cap_in_months_of_income": IN["holding_cap"] / d["waemu_monthly_income_xof"],
        "flow_not_stock_note_monthly_free_flow_xof":
            IN["pispi_free_threshold_daily"] * 30,
    }


# ---------------------------------------------------------------------------
# 5. ADOPTION: what the only African analogue implies
# ---------------------------------------------------------------------------

def adoption_prior() -> dict:
    """
    Anchor adoption on Nigeria's eNaira rather than on assertion.

    The eNaira is the only retail CBDC in Africa with a published track
    record. At end-November 2021 it had 860,000 retail wallets, 0.8% of
    Nigeria's active bank accounts, and the IMF later reported that 98.5% of
    wallets had never been used even once.

    Two rates follow, and they are very different:

        WALLET adoption     0.8%  of banked adults opened one
        EFFECTIVE use       0.8% x 1.5% = 0.012% actually transacted

    The second is the one that matters for inclusion. The first is the one
    that matters for bank funding. That asymmetry is the paper's central
    finding: the parameter that makes a CBDC safe for banks is the same
    parameter that makes it useless for inclusion.
    """
    d = derived()
    banked = d["banked_adults"]
    wallet_rate = IN["enaira_share_of_active_accounts"]
    effective_rate = wallet_rate * (1 - IN["enaira_dormancy"])

    implied_wallets = banked * wallet_rate
    implied_active = banked * effective_rate

    papers_banked_rate = IN["banked_adopters"] / banked

    return {
        "enaira_wallet_adoption_rate": wallet_rate,
        "enaira_effective_use_rate": effective_rate,
        "enaira_dormancy": IN["enaira_dormancy"],
        "waemu_banked_adults": banked,
        "implied_wallets_at_enaira_rate": implied_wallets,
        "implied_active_users_at_enaira_rate": implied_active,
        "papers_banked_adoption_rate": papers_banked_rate,
        "papers_assumption_multiple_of_enaira": papers_banked_rate / wallet_rate,
        "papers_unbanked_rate": IN["adoption_rate_unbanked"],
        "papers_unbanked_multiple_of_enaira":
            IN["adoption_rate_unbanked"] / wallet_rate,
    }


# ---------------------------------------------------------------------------
# 6. MONTE CARLO over all uncertain parameters at once
# ---------------------------------------------------------------------------

def monte_carlo(n: int = 20_000, cap: float | None = None) -> dict:
    """
    The paper varied one parameter at a time, which cannot show how
    uncertainties compound. Draw all five jointly instead.

    Adoption is drawn from a distribution spanning the eNaira analogue at the
    low end and the paper's own assumption at the high end, so the result is
    not conditional on either being right.
    """
    cap = IN["holding_cap"] if cap is None else cap
    d = derived()
    banked = d["banked_adults"]

    # Banked adopters: lognormal spanning the eNaira rate to the paper's rate.
    lo_rate = IN["enaira_share_of_active_accounts"]        # 0.8%
    hi_rate = IN["banked_adopters"] / banked               # ~5.1%
    mu_r = (np.log(lo_rate) + np.log(hi_rate)) / 2
    sg_r = (np.log(hi_rate) - np.log(lo_rate)) / 4         # +/-2 sd across range
    rate = RNG.lognormal(mu_r, sg_r, n)
    N = rate * banked

    a = RNG.triangular(0.005, 0.03, 0.12, n)               # unbanked adoption
    med = RNG.triangular(8_000, 25_000, 60_000, n)         # median balance
    sig = RNG.triangular(0.7, 1.1, 1.6, n)                 # dispersion
    sdep = RNG.triangular(0.4, 0.8, 0.95, n)               # deposit-funded share

    mu = np.log(med)
    z1 = (np.log(cap) - mu - sig ** 2) / sig
    z2 = (np.log(cap) - mu) / sig
    eh = np.exp(mu + sig ** 2 / 2) * norm.cdf(z1) + cap * (1 - norm.cdf(z2))

    from_deposits = N * eh * sdep
    dep_stock_xof = d["deposit_stock_bn_xof"] * 1e9
    exposure = from_deposits / dep_stock_xof

    params = {"banked_adopters": N, "adoption_unbanked": a,
              "median_balance": med, "sigma": sig, "deposit_share": sdep}

    # Variance attribution. Standardised regression coefficients on log inputs,
    # reported WITH the regression R^2 so the reader can see how much of the
    # variance the linear attribution actually explains. Spearman rank
    # correlations are reported alongside as a monotonic check.
    X = np.column_stack([np.log(N), np.log(a), np.log(med), np.log(sig), np.log(sdep)])
    y = np.log(exposure)
    Xs = (X - X.mean(0)) / X.std(0)
    ys = (y - y.mean()) / y.std()
    beta, *_ = np.linalg.lstsq(Xs, ys, rcond=None)
    r2 = float(1 - np.sum((ys - Xs @ beta) ** 2) / np.sum(ys ** 2))
    src_share = (beta ** 2) / np.sum(beta ** 2)

    names = list(params.keys())
    rho = [float(spearmanr(params[k], exposure).statistic) for k in names]

    return {
        "n_draws": n,
        "cap_xof": cap,
        "exposure_percentiles": {
            "p05": float(np.percentile(exposure, 5)),
            "p25": float(np.percentile(exposure, 25)),
            "p50": float(np.percentile(exposure, 50)),
            "p75": float(np.percentile(exposure, 75)),
            "p95": float(np.percentile(exposure, 95)),
        },
        "exposure_mean": float(exposure.mean()),
        "papers_point_estimate": funding_decomposition(cap)["deposit_exposure_share"],
        "histogram": _histogram(exposure, 40),
        "variance_attribution": [
            {"parameter": k, "src_share": float(s), "spearman_rho": r}
            for k, s, r in zip(names, src_share, rho)
        ],
        "attribution_r2": r2,
        "attribution_caveat":
            "Standardised regression coefficients explain "
            f"{r2:.0%} of the variance in log exposure. The model is close to "
            "multiplicative, so the attribution is informative but is not a "
            "full variance decomposition.",
    }


def _histogram(x: np.ndarray, bins: int) -> list[dict]:
    counts, edges = np.histogram(x, bins=bins)
    return [{"lo": float(edges[i]), "hi": float(edges[i + 1]),
             "count": int(counts[i])} for i in range(bins)]


def tornado(outcome: str = "deposit_exposure_share") -> dict:
    """
    One-at-a-time swing in a chosen outcome, each parameter moved across its
    plausible range with the others held at their central value.

    This answers the obvious objection to the paper's original sensitivity
    tables. Those varied one parameter at a time in a model that was linear
    in that parameter, so they could only restate arithmetic. Ranking the
    parameters against each other is what carries information.

    The HOLDING CAP is included deliberately, because the cap is the policy
    lever the paper exists to discuss. If it swings the outcome less than the
    adoption parameters do, then the debate is being held over the wrong
    variable, and that is a result rather than a disappointment.
    """
    d = derived()
    banked = d["banked_adults"]

    central = {
        "holding_cap": IN["holding_cap"],
        "banked_adopters": IN["banked_adopters"],
        "adoption_unbanked": IN["adoption_rate_unbanked"],
        "median_balance": IN["median_desired_balance"],
        "sigma": IN["sigma_desired_balance"],
        "deposit_share": IN["deposit_funded_share_banked"],
        "informal_share": IN["informal_funded_share_unbanked"],
    }
    ranges = {
        "holding_cap": (50_000, 1_000_000),
        "banked_adopters": (IN["enaira_share_of_active_accounts"] * banked,
                            0.08 * banked),
        "adoption_unbanked": (0.005, 0.12),
        "median_balance": (8_000, 60_000),
        "sigma": (0.7, 1.6),
        "deposit_share": (0.4, 0.95),
        "informal_share": (0.2, 0.9),
    }

    def run(over: dict) -> float:
        p = {**central, **over}
        return funding_decomposition(
            p["holding_cap"],
            adoption_unbanked=p["adoption_unbanked"],
            banked_adopters=p["banked_adopters"],
            median=p["median_balance"],
            sigma=p["sigma"],
            s_dep=p["deposit_share"],
            s_inf=p["informal_share"],
        )[outcome]

    base = run({})
    bars = []
    for k, (lo, hi) in ranges.items():
        lo_v, hi_v = run({k: lo}), run({k: hi})
        bars.append({
            "parameter": k,
            "low": lo_v,
            "high": hi_v,
            "low_input": lo,
            "high_input": hi,
            "swing": abs(hi_v - lo_v),
        })
    bars.sort(key=lambda b: b["swing"], reverse=True)
    return {"outcome": outcome, "baseline": base, "bars": bars}


def adoption_sweep(n: int = 40) -> list[dict]:
    """
    The paper's central claim, as one dataset.

    Sweep adoption from the eNaira-observed rate to the paper's assumed rate
    and track three things at once:

        deposit exposure      the bank-funding risk everyone writes about
        informal displacement savings pulled out of tontines and cash pools
        effective users       adopters who actually transact, after applying
                              the eNaira dormancy rate

    All three rise together with adoption. There is no region where the first
    two are small and the third is large. A design cautious enough to protect
    banks is, by construction, too small to include anyone, unless adoption
    is concentrated among the currently excluded AND dormancy is far below
    what the eNaira recorded. Those are the two conditions a pilot would have
    to demonstrate, and they are testable.
    """
    d = derived()
    banked = d["banked_adults"]
    lo = IN["enaira_share_of_active_accounts"]
    hi = IN["banked_adopters"] / banked
    out = []
    for r in np.linspace(lo, hi, n):
        N = r * banked
        # Hold unbanked adoption proportional to banked adoption.
        a = IN["adoption_rate_unbanked"] * (r / hi)
        fd = funding_decomposition(IN["holding_cap"],
                                   adoption_unbanked=float(a),
                                   banked_adopters=float(N))
        total_adopters = fd["adopters_banked"] + fd["adopters_unbanked"]
        out.append({
            "banked_adoption_rate": float(r),
            "banked_adopters": fd["adopters_banked"],
            "unbanked_adopters": fd["adopters_unbanked"],
            "deposit_exposure_share": fd["deposit_exposure_share"],
            "informal_displacement_bn_xof": fd["from_informal_savings_bn_xof"],
            "effective_users_at_enaira_dormancy":
                total_adopters * (1 - IN["enaira_dormancy"]),
            "effective_users_at_half_dormancy": total_adopters * 0.5,
        })
    return out


# ---------------------------------------------------------------------------
# 7. THE BENEFIT SIDE: fee relief, and what a pilot must deliver
# ---------------------------------------------------------------------------

def daily_fee(day_total: float,
              threshold: float | None = None,
              fee: float | None = None,
              basis: str = "excess") -> float:
    """
    Fee on one day's cumulative sending through one participant.

    The BCEAO communique sets a free threshold of 8,000 XOF per user per day
    per participant and permits up to 0.8% above it. Press reporting does not
    state how the charge applies to the transaction that crosses the
    threshold, so both readings are implemented and the ambiguity is exposed
    rather than hidden:

        basis="excess"  charge 0.8% only on the amount above 8,000
        basis="full"    charge 0.8% on the whole day's total once it crosses

    "excess" is the default because it is the reading consistent with the
    threshold being described as a free allowance. Anyone relying on this for
    a real decision should confirm against the communique itself.
    """
    T = IN["pispi_free_threshold_daily"] if threshold is None else threshold
    f = IN["pispi_fee_above_threshold"] if fee is None else fee
    if day_total <= T:
        return 0.0
    return (day_total - T) * f if basis == "excess" else day_total * f


def fee_for_schedule(transfers: list[tuple[int, float]],
                     threshold: float | None = None,
                     fee: float | None = None,
                     basis: str = "excess") -> float:
    """Total fee for a month, given (day, amount) pairs. Days are 1..30."""
    by_day: dict[int, float] = {}
    for day, amt in transfers:
        by_day[day] = by_day.get(day, 0.0) + amt
    return sum(daily_fee(t, threshold, fee, basis) for t in by_day.values())


def fee_burden(monthly_sent: float | None = None,
               transfers: int | None = None,
               threshold: float | None = None,
               fee: float | None = None,
               basis: str = "excess",
               n_households: int = 5_000) -> dict:
    """
    What the status quo costs a household under the schedule effective
    2 November 2026, and what the same money costs if sending is rescheduled.

    Because the threshold is cumulative per DAY, the fee depends on how
    sending is scheduled, not only on how much is sent. Two households
    sending identical monthly totals can pay very different amounts. A single
    average transfer size cannot capture this, so households are simulated
    with a right-skewed distribution of transfer sizes and three schedules
    are compared:

        as_is        transfers clustered, several landing on the same day
        one_per_day  no two transfers share a day
        split_large  additionally, any transfer above the threshold is paid
                     in daily instalments

    split_large reaches a zero fee for almost any household, but it is not
    always available: rent is due on a date, a merchant wants one payment,
    a family emergency will not wait. It is a ceiling on the saving, not a
    recommendation for every transfer.
    """
    M = IN["monthly_sent_per_adopter"] if monthly_sent is None else monthly_sent
    k = int(IN["transfers_per_month"] if transfers is None else transfers)
    T = IN["pispi_free_threshold_daily"] if threshold is None else threshold
    f = IN["pispi_fee_above_threshold"] if fee is None else fee

    rng = np.random.default_rng(SEED)
    sigma = 1.0  # HYPOTHETICAL dispersion of transfer sizes within a household
    as_is, one_per, split = [], [], []

    for _ in range(n_households):
        # Draw k transfer sizes with the household's monthly total held at M.
        raw = rng.lognormal(0.0, sigma, k)
        amts = raw / raw.sum() * M

        # as_is: transfers cluster onto roughly half as many days as transfers
        days = rng.integers(1, max(2, k // 2 + 1), k)
        as_is.append(fee_for_schedule(list(zip(days, amts)), T, f, basis))

        # one_per_day: each transfer on its own day
        one_per.append(fee_for_schedule(
            [(i + 1, a) for i, a in enumerate(amts)], T, f, basis))

        # split_large: pay anything above T in daily instalments
        sched: list[tuple[int, float]] = []
        day = 1
        for a in amts:
            chunks = int(np.ceil(a / T))
            for _c in range(chunks):
                if day > 30:
                    day = 30
                sched.append((day, a / chunks))
                day += 1
        split.append(fee_for_schedule(sched, T, f, basis))

    as_is_m = float(np.mean(as_is))
    one_per_m = float(np.mean(one_per))
    split_m = float(np.mean(split))

    return {
        "monthly_sent_xof": M,
        "transfers_per_month": k,
        "threshold_xof": T,
        "fee_rate": f,
        "fee_basis": basis,
        "transfer_size_sigma": sigma,
        "as_is_monthly_fee_xof": as_is_m,
        "as_is_annual_fee_xof": as_is_m * 12,
        "one_per_day_monthly_fee_xof": one_per_m,
        "one_per_day_annual_fee_xof": one_per_m * 12,
        "split_large_monthly_fee_xof": split_m,
        "split_large_annual_fee_xof": split_m * 12,
        "annual_saving_from_scheduling_xof": (as_is_m - split_m) * 12,
        "share_of_sending_paid_as_fee": as_is_m / M if M else 0.0,
        # The benefit ceiling for the break-even: the most a free e-CFA could
        # save a household is the fee it is actually paying today.
        "benefit_ceiling_annual_xof": as_is_m * 12,
    }


def threshold_response() -> dict:
    """
    Why the BCEAO's 75%-stay-free estimate is a floor, not a point estimate.

    A cap defined on a daily flow is a cap households can reschedule around.
    Any household whose monthly sending fits inside 30 x 8,000 = 240,000 XOF
    can reach a zero fee by spreading, without reducing what it sends. The
    share of households able to do so is the gap between the naive and the
    optimising world.
    """
    T = IN["pispi_free_threshold_daily"]
    monthly_capacity = T * 30
    # Assumed distribution of monthly sending across households.
    med = derived()["waemu_monthly_income_xof"] * 0.5
    sigma = 1.0
    share_within_capacity = float(
        norm.cdf((np.log(monthly_capacity) - np.log(med)) / sigma))
    return {
        "daily_threshold_xof": T,
        "monthly_free_capacity_xof": monthly_capacity,
        "assumed_median_monthly_sending_xof": med,
        "share_of_households_able_to_reach_zero_fee": share_within_capacity,
        "bceao_estimate_share_free": IN["pispi_share_free_bceao_estimate"],
        "reading":
            "The BCEAO estimate describes transactions under current "
            "behaviour. Households that reschedule can move from paying to "
            "not paying without sending less, so the realised free share "
            "should exceed the estimate and realised fee revenue should "
            "undershoot it. This is a prediction the BCEAO's own data will "
            "test within a year.",
    }


def break_even(pilot_cost_mn_xof: float | None = None) -> dict:
    """
    Invert the question. Rather than forecasting a benefit nobody has
    measured, solve for the benefit that would be required.

        required annual benefit per adopter = pilot cost / (adopters x years)

    Then compare it to a CEILING on the plausible benefit. The largest
    identifiable private gain from a free e-CFA is the PI-SPI fee it avoids,
    which is bounded by 0.8% of above-threshold volume. If the required
    benefit exceeds that ceiling, the pilot cannot pay for itself through
    payment-cost savings alone, whatever one assumes about adoption.

    Note on interpretation: avoided fees are largely a TRANSFER from providers
    to households, not a net welfare gain. The true efficiency gain is the
    deadweight loss from transactions the fee suppressed, which is smaller.
    Using the full fee as the ceiling is therefore generous to the pilot.
    """
    C = (IN["pilot_cost_5yr"] if pilot_cost_mn_xof is None else pilot_cost_mn_xof) * 1e6
    years = 5
    ap = adoption_prior()
    fb = fee_burden()
    ceiling = fb["benefit_ceiling_annual_xof"]

    scenarios = []
    for label, adopters in [
        ("eNaira-rate wallets", ap["implied_wallets_at_enaira_rate"]),
        ("eNaira-rate active users", ap["implied_active_users_at_enaira_rate"]),
        ("paper's assumption", IN["banked_adopters"]),
    ]:
        required = C / (adopters * years) if adopters > 0 else float("inf")
        scenarios.append({
            "scenario": label,
            "adopters": adopters,
            "required_annual_benefit_per_adopter_xof": required,
            "benefit_ceiling_xof": ceiling,
            "ratio_required_to_ceiling": required / ceiling if ceiling else float("inf"),
            "clears_ceiling": required <= ceiling,
        })
    return {
        "pilot_cost_mn_xof": C / 1e6,
        "years": years,
        "benefit_ceiling_basis":
            "0.8% of above-threshold sending, at assumed household volumes",
        "scenarios": scenarios,
    }


def cost_effectiveness(new_threshold: float = 20_000) -> dict:
    """
    The comparison the paper was missing: same objective, two instruments.

    If the policy goal is cheaper retail payments, there are two ways to get
    there. Raise the free threshold on a rail that already exists and is
    already compulsory, or build a new monetary liability and hope people
    adopt it. Both are measured here in XOF of household fee relief per XOF
    of public cost.

    Raising the threshold is close to a pure transfer: the cost is forgone
    provider revenue and the benefit is the same amount in household pockets,
    so the ratio is near 1 and is delivered to every user of the rail
    immediately, with no adoption risk and no new infrastructure.

    A pilot delivers relief only to the people who adopt it, and carries its
    build cost regardless.
    """
    f = IN["pispi_fee_above_threshold"]
    T0 = IN["pispi_free_threshold_daily"]
    users = IN["pispi_users"]

    fb_now = fee_burden(threshold=T0)
    fb_new = fee_burden(threshold=new_threshold)
    relief_per_user = fb_now["as_is_annual_fee_xof"] - fb_new["as_is_annual_fee_xof"]
    # Assume relief reaches the subset of PI-SPI users who send above threshold.
    reached = users * (1 - IN["pispi_share_free_bceao_estimate"])
    threshold_relief = relief_per_user * reached
    threshold_cost = threshold_relief  # forgone provider revenue, 1:1

    ap = adoption_prior()
    pilot_adopters = ap["implied_active_users_at_enaira_rate"]
    pilot_relief = fb_now["as_is_annual_fee_xof"] * pilot_adopters
    pilot_cost_annual = IN["pilot_cost_5yr"] * 1e6 / 5

    return {
        "instrument_a": {
            "name": f"Raise PI-SPI free threshold to {new_threshold:,.0f} XOF/day",
            "new_threshold_xof": new_threshold,
            "households_reached": reached,
            "annual_relief_xof": threshold_relief,
            "annual_public_cost_xof": threshold_cost,
            "relief_per_xof_of_cost": 1.0,
            "note": "Forgone provider revenue, delivered as household relief. "
                    "A transfer, not a resource cost. No adoption risk.",
        },
        "instrument_b": {
            "name": "Capped e-CFA pilot",
            "adopters_at_enaira_effective_rate": pilot_adopters,
            "annual_relief_xof": pilot_relief,
            "annual_public_cost_xof": pilot_cost_annual,
            "relief_per_xof_of_cost":
                pilot_relief / pilot_cost_annual if pilot_cost_annual else 0.0,
            "note": "Relief reaches only adopters. Build cost is incurred "
                    "regardless of adoption.",
        },
        "caveat":
            "This compares payment-cost relief only. A CBDC may be justified "
            "on grounds this ratio does not capture: monetary sovereignty, "
            "offline resilience, or reducing dependence on a concentrated "
            "private payments market. Those are real arguments and are not "
            "quantified here.",
    }


# ---------------------------------------------------------------------------
# 8. ASSEMBLE
# ---------------------------------------------------------------------------

def build() -> dict:
    caps = np.array([50_000, 75_000, 100_000, 150_000, 200_000, 300_000,
                     400_000, 500_000, 750_000, 1_000_000], dtype=float)
    smooth = np.linspace(25_000, 1_000_000, 80)

    return {
        "meta": {
            "title": "Designing a retail CBDC for West Africa",
            "course": "ECO 332 Money and Banking, Fall 2026",
            "generated_by": "analysis/analysis.py",
            "seed": SEED,
            "units": "XOF unless stated. 'bn' = billions.",
            "status_legend": {
                "OBSERVED": "published figure with source and date",
                "DERIVED": "computed from observed inputs",
                "HYPOTHETICAL": "assumption for illustration, not estimated",
            },
        },
        "provenance": PROVENANCE,
        "derived": derived(),
        "cap_curve": cap_curve(caps),
        "cap_curve_smooth": [
            {"cap_xof": float(c),
             "deposit_exposure_share": funding_decomposition(float(c))["deposit_exposure_share"],
             "expected_holding_xof": expected_capped_holding(
                 IN["median_desired_balance"], IN["sigma_desired_balance"], float(c)),
             "share_binding": share_at_cap(
                 IN["median_desired_balance"], IN["sigma_desired_balance"], float(c))}
            for c in smooth
        ],
        "baseline": funding_decomposition(IN["holding_cap"]),
        "cap_calibration": cap_calibration(),
        "adoption_prior": adoption_prior(),
        "monte_carlo": monte_carlo(),
        "tornado": tornado("deposit_exposure_share"),
        "tornado_informal": tornado("from_informal_savings_bn_xof"),
        "adoption_sweep": adoption_sweep(),
        "fee_burden": fee_burden(),
        "fee_burden_full_basis": fee_burden(basis="full"),
        "threshold_response": threshold_response(),
        "break_even": break_even(),
        "break_even_sweep": [
            {"pilot_cost_mn_xof": c, **break_even(c)} for c in
            [5_000, 10_000, 15_000, 25_000, 50_000]
        ],
        "cost_effectiveness": cost_effectiveness(),
    }


def main() -> None:
    results = build()
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(results, indent=2))

    b = results["baseline"]
    cal = results["cap_calibration"]
    ap = results["adoption_prior"]
    mc = results["monte_carlo"]
    be = results["break_even"]
    ce = results["cost_effectiveness"]

    print(f"wrote {OUT_PATH}\n")
    print("BASELINE, cap 300,000 XOF")
    print(f"  expected holding          {b['expected_holding_xof']:>12,.0f} XOF")
    print(f"  cap binds for             {b['share_for_whom_cap_binds']:>12.1%} of adopters")
    print(f"  total balances            {b['total_balances_bn_xof']:>12,.1f} bn XOF")
    print(f"    from bank deposits      {b['from_bank_deposits_bn_xof']:>12,.1f} bn XOF")
    print(f"    from informal savings   {b['from_informal_savings_bn_xof']:>12,.1f} bn XOF")
    print(f"    from new money          {b['from_new_money_bn_xof']:>12,.1f} bn XOF")
    print(f"  deposit exposure          {b['deposit_exposure_share']:>12.2%}")
    print(f"  lending at risk           {b['lending_at_risk_bn_xof']:>12,.1f} bn XOF")

    print("\nCAP CALIBRATION")
    print(f"  income-scaled equivalent  {cal['income_scaled_cap_xof']:>12,.0f} XOF")
    print(f"  usability (p80)           {cal['usability_cap_xof']:>12,.0f} XOF")
    print(f"  paper's cap               {cal['papers_cap_xof']:>12,.0f} XOF"
          f"   ({cal['papers_cap_vs_income_scaled']:.1f}x income-scaled)")

    print("\nADOPTION")
    print(f"  eNaira wallet rate        {ap['enaira_wallet_adoption_rate']:>12.2%}")
    print(f"  eNaira effective-use rate {ap['enaira_effective_use_rate']:>12.3%}")
    print(f"  implied wallets (WAEMU)   {ap['implied_wallets_at_enaira_rate']:>12,.0f}")
    print(f"  implied active users      {ap['implied_active_users_at_enaira_rate']:>12,.0f}")
    print(f"  paper assumes             {ap['papers_banked_adoption_rate']:>12.2%}"
          f"   ({ap['papers_assumption_multiple_of_enaira']:.1f}x eNaira)")

    print("\nMONTE CARLO, deposit exposure")
    for k, v in mc["exposure_percentiles"].items():
        print(f"  {k}                       {v:>12.3%}")
    print(f"  attribution R2            {mc['attribution_r2']:>12.2f}")
    for row in mc["variance_attribution"]:
        print(f"    {row['parameter']:<24}{row['src_share']:>10.1%}")

    print("\nTORNADO, swing in deposit exposure")
    for bar in results["tornado"]["bars"]:
        print(f"  {bar['parameter']:<24}{bar['swing']:>10.3%}")

    fb = results["fee_burden"]
    print("\nFEE BURDEN per household, schedule effective 2 Nov 2026")
    print(f"  sending {fb['monthly_sent_xof']:,.0f} XOF/mo in {fb['transfers_per_month']} transfers")
    print(f"  as is                     {fb['as_is_annual_fee_xof']:>12,.0f} XOF/yr")
    print(f"  one transfer per day      {fb['one_per_day_annual_fee_xof']:>12,.0f} XOF/yr")
    print(f"  large transfers split     {fb['split_large_annual_fee_xof']:>12,.0f} XOF/yr")
    print(f"  saving from scheduling    {fb['annual_saving_from_scheduling_xof']:>12,.0f} XOF/yr")

    print("\nBREAK-EVEN, required annual benefit per adopter")
    for s in be["scenarios"]:
        flag = "clears" if s["clears_ceiling"] else "FAILS"
        print(f"  {s['scenario']:<26}{s['required_annual_benefit_per_adopter_xof']:>12,.0f} XOF"
              f"  vs ceiling {s['benefit_ceiling_xof']:>7,.0f}  [{flag}]")

    print("\nCOST-EFFECTIVENESS, relief per XOF of public cost")
    print(f"  raise free threshold      {ce['instrument_a']['relief_per_xof_of_cost']:>12,.3f}")
    print(f"  e-CFA pilot               {ce['instrument_b']['relief_per_xof_of_cost']:>12,.5f}")


if __name__ == "__main__":
    main()
