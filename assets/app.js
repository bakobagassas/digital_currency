/* ==========================================================================
   Application logic.

   The fee engine below mirrors fee_for_schedule() in analysis/analysis.py
   line for line. If one changes, change both: the public calculator and the
   policy model must price the same rules the same way.

   There is no per-provider fee table. Published provider grids move with
   promotions and could not be verified for this project, so quoting them
   would have put unsourced numbers in front of readers. Everything here uses
   the regulatory ceiling from the BCEAO communique instead, which means every
   fee shown is the worst lawful case and a real bill can only be lower.
   ========================================================================== */

(function () {

const { t, applyLang, detectLang, num, xof, pct, compact } = window.I18N;
const { lineChart, tornadoChart, histogram, barCompare, stackedBar, C } = window.CHARTS;

const state = {
  model: null,
  tariffs: null,
  transfers: [
    { amount: 15000, day: 3 },
    { amount: 8000, day: 3 },
    { amount: 25000, day: 12 },
    { amount: 5000, day: 18 },
    { amount: 30000, day: 25 },
  ],
  basis: "excess",
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ------------------------------------------------------------- fee engine */

const rules = () => state.tariffs.regulated.pi_spi.rules;
const threshold = () => rules().send_free_threshold_daily_xof;
const feeRate = () => rules().send_fee_ceiling_above_threshold;

function dailyFee(dayTotal, T, rate, basis) {
  if (dayTotal <= T) return 0;
  return basis === "excess" ? (dayTotal - T) * rate : dayTotal * rate;
}

function feeForSchedule(transfers, T, rate, basis) {
  const byDay = new Map();
  transfers.forEach(({ day, amount }) => byDay.set(day, (byDay.get(day) || 0) + amount));
  let total = 0;
  byDay.forEach((v) => { total += dailyFee(v, T, rate, basis); });
  return total;
}

function dayBreakdown(transfers, T, rate, basis) {
  const byDay = new Map();
  transfers.forEach(({ day, amount }) => byDay.set(day, (byDay.get(day) || 0) + amount));
  return Array.from(byDay.entries()).sort((a, b) => a[0] - b[0]).map(([day, total]) => ({
    day, total,
    over: Math.max(0, total - T),
    fee: dailyFee(total, T, rate, basis),
  }));
}

/* Instalments are capped at the number of days in a month. Without a bound,
   a 1,000,000,000,000 XOF transfer asks for 125 million instalments and locks
   the browser. Thirty is also the only answer that means anything: you cannot
   spread a payment over more days than the month has. */
const MAX_DAYS = 30;
const MAX_AMOUNT = 1e9;

function schedules(transfers, T) {
  const amounts = transfers.map((x) => x.amount);
  const onePerDay = amounts.map((a, i) => ({ day: Math.min(MAX_DAYS, i + 1), amount: a }));
  const split = [];
  let day = 1;
  amounts.forEach((a) => {
    const chunks = Math.min(MAX_DAYS, Math.max(1, Math.ceil(a / T)));
    for (let c = 0; c < chunks; c++) {
      split.push({ day: Math.min(MAX_DAYS, day), amount: a / chunks });
      day += 1;
    }
  });
  return { asIs: transfers, onePerDay, split };
}

/* ----------------------------------------------------------- chrome, rail */

function wireLang() {
  $$(".lang button").forEach((b) =>
    b.addEventListener("click", () => applyLang(b.dataset.lang)));
}

function wireRail() {
  const tabs = $$(".rail button");
  if (!tabs.length) return;
  function show(id, push) {
    tabs.forEach((tb) => tb.setAttribute("aria-selected", String(tb.dataset.panel === id)));
    $$(".panel").forEach((p) => p.classList.toggle("is-active", p.id === id));
    $$(".panel").forEach((p) => { p.hidden = p.id !== id; });
    if (push && location.hash.slice(1) !== id) history.replaceState(null, "", "#" + id);
    window.scrollTo({ top: 0, behavior: "auto" });
    document.dispatchEvent(new CustomEvent("tabshow", { detail: { id } }));
  }
  tabs.forEach((tb) => tb.addEventListener("click", () => show(tb.dataset.panel, true)));
  const initial = location.hash.slice(1);
  show(tabs.some((tb) => tb.dataset.panel === initial) ? initial : tabs[0].dataset.panel, false);
}

/* ============================================================ page: costs */

function pageCosts() {
  const T = threshold();
  const rate = feeRate();

  /* --- one transfer --- */
  const amt = $("#t1-amount");
  const already = $("#t1-already");
  const basisSel = $("#t1-basis");

  function renderT1() {
    // Record the shared setting BEFORE validating this panel's own input:
    // the month and plan tabs depend on it and must not be left on the
    // previous interpretation just because an amount here is blank.
    state.basis = basisSel.value;
    const a = parseFloat(amt.value);
    const pre = Math.max(0, parseFloat(already.value) || 0);
    if (!isFinite(a) || a <= 0 || a > MAX_AMOUNT) {
      $("#t1-err").textContent = t("costs.t1.err");
      $("#t1-out").hidden = true;
      return;
    }
    $("#t1-err").textContent = "";
    $("#t1-out").hidden = false;

    const fee = dailyFee(pre + a, T, rate, state.basis) - dailyFee(pre, T, rate, state.basis);
    $("#t1-fee").textContent = xof(Math.round(fee));
    $("#t1-total").textContent = xof(Math.round(a + fee));
    $("#t1-free").textContent = xof(Math.max(0, T - pre - a));
    $("#t1-isfree").hidden = fee > 0.5;
    $("#t1-advice").hidden = fee <= 0.5;

    // Both readings of the communique, side by side, so the ambiguity is
    // visible as a range rather than hidden behind whichever one is selected.
    const feeExcess = dailyFee(pre + a, T, rate, "excess") - dailyFee(pre, T, rate, "excess");
    const feeFull = dailyFee(pre + a, T, rate, "full") - dailyFee(pre, T, rate, "full");
    $("#t1-read-excess").textContent = xof(Math.round(feeExcess));
    $("#t1-read-full").textContent = xof(Math.round(feeFull));
  }
  // The fee interpretation is shared across all three tabs, so changing it
  // has to refresh the month and the plan too, not just this panel.
  [amt, already].forEach((el) => el.addEventListener("input", renderT1));
  basisSel.addEventListener("input", () => { renderT1(); renderMonth(); renderPlan(); });

  /* --- my month --- */
  function renderRows() {
    $("#t2-rows").innerHTML = state.transfers.map((tr, i) => `
      <div class="row">
        <div><label class="mini" for="tr-amt-${i}">${esc(t("costs.t2.amount"))}</label>
          <input type="number" id="tr-amt-${i}" min="0" max="1000000000" step="500" value="${tr.amount}"
                 data-i="${i}" data-f="amount"
                 aria-label="${esc(t("costs.t2.amount"))} ${i + 1}"></div>
        <div><label class="mini" for="tr-day-${i}">${esc(t("costs.t2.day"))}</label>
          <input type="number" id="tr-day-${i}" min="1" max="30" step="1" value="${tr.day}"
                 data-i="${i}" data-f="day"
                 aria-label="${esc(t("costs.t2.day"))} ${i + 1}"></div>
        <button class="row-del" data-del="${i}"
                aria-label="${esc(t("costs.t2.remove"))} ${i + 1}">&times;</button>
      </div>`).join("");

    $$("#t2-rows input").forEach((el) => el.addEventListener("input", () => {
      const v = parseFloat(el.value);
      if (!isFinite(v)) return;
      const i = +el.dataset.i;
      const clamped = el.dataset.f === "day"
        ? Math.min(MAX_DAYS, Math.max(1, Math.round(v)))
        : Math.min(MAX_AMOUNT, Math.max(0, v));
      state.transfers[i][el.dataset.f] = clamped;
      // Show what is actually being used, so the box never displays a figure
      // larger than the one the model priced.
      if (clamped !== v) el.value = clamped;
      renderMonth(); renderPlan();
    }));
    $$("#t2-rows [data-del]").forEach((b) => b.addEventListener("click", () => {
      state.transfers.splice(+b.dataset.del, 1);
      renderRows(); renderMonth(); renderPlan();
    }));
  }

  function renderMonth() {
    const empty = state.transfers.length === 0;
    $("#t2-empty").hidden = !empty;
    $("#t2-out").hidden = empty;
    $("#t2-table").hidden = empty;
    if (empty) return;

    const sent = state.transfers.reduce((a, x) => a + x.amount, 0);
    const fee = feeForSchedule(state.transfers, T, rate, state.basis);
    $("#t2-sent").textContent = xof(Math.round(sent));
    $("#t2-fee").textContent = xof(Math.round(fee));
    $("#t2-annual").textContent = xof(Math.round(fee * 12));
    $("#t2-share").textContent = pct(sent ? fee / sent : 0, 2);

    $("#t2-table tbody").innerHTML = dayBreakdown(state.transfers, T, rate, state.basis)
      .map((d) => `<tr${d.fee > 0 ? ' class="hot"' : ""}>
        <td class="num">${num(d.day)}</td>
        <td class="num">${num(Math.round(d.total))}</td>
        <td class="num">${num(Math.round(d.over))}</td>
        <td class="num">${num(Math.round(d.fee))}</td></tr>`).join("");
  }

  $("#t2-add").addEventListener("click", () => {
    state.transfers.push({ amount: 10000, day: Math.min(30, state.transfers.length + 1) });
    renderRows(); renderMonth(); renderPlan();
  });
  $("#t2-reset").addEventListener("click", () => {
    state.transfers = [{ amount: 10000, day: 1 }];
    renderRows(); renderMonth(); renderPlan();
  });

  /* --- cheapest plan --- */
  function renderPlan() {
    const empty = state.transfers.length === 0;
    $("#t3-out").hidden = empty;
    $("#t3-figure").hidden = empty;
    $("#t3-empty").hidden = !empty;
    if (empty) {
      // Blank the figures as well as hiding them. A stale number that
      // reappears when the panel is shown again is worse than no number.
      ["#t3-asis", "#t3-oneper", "#t3-split", "#t3-saving"]
        .forEach((sel) => { $(sel).textContent = "\u2014"; });
      $("#t3-chart").innerHTML = "";
      return;
    }
    const s = schedules(state.transfers, T);
    const f = (x) => feeForSchedule(x, T, rate, state.basis);
    const a = f(s.asIs), b = f(s.onePerDay), c = f(s.split);
    $("#t3-asis").textContent = xof(Math.round(a * 12));
    $("#t3-oneper").textContent = xof(Math.round(b * 12));
    $("#t3-split").textContent = xof(Math.round(c * 12));
    $("#t3-saving").textContent = xof(Math.round((a - c) * 12));
    $("#t3-chart").innerHTML = barCompare({
      items: [
        { label: t("costs.t3.asis"), value: a * 12, color: C.laterite },
        { label: t("costs.t3.oneper"), value: b * 12, color: C.ochre },
        { label: t("costs.t3.split"), value: c * 12, color: C.sage },
      ],
      fmt: (v) => xof(Math.round(v)),
      aria: t("costs.t3.h"),
    });
  }

  function all() { renderT1(); renderRows(); renderMonth(); renderPlan(); }
  all();
  document.addEventListener("langchange", all);
}

/* =========================================================== page: saving */

function pageSaving() {
  const T = threshold();
  const rate = feeRate();

  function renderGoal() {
    const target = Math.min(1e12, Math.max(0, parseFloat($("#g-target").value) || 0));
    const days = Math.max(1, Math.min(3650, Math.round(parseFloat($("#g-days").value) || 1)));
    const perDay = target / days;
    const feasible = perDay <= T;
    const fee = feasible ? 0 : dailyFee(perDay, T, rate, "excess") * days;

    $("#g-perday").textContent = xof(Math.round(perDay));
    $("#g-needed").textContent = num(Math.ceil(target / T));
    $("#g-fee").textContent = xof(Math.round(fee));
    const v = $("#g-verdict");
    v.textContent = feasible ? t("saving.t1.feasible") : t("saving.t1.infeasible");
    v.className = "chip " + (feasible ? "observed" : "assumed");
  }
  ["#g-target", "#g-days"].forEach((s) => $(s).addEventListener("input", renderGoal));

  /* --- tontine ---
     Every member contributes each round, the recipient included: that is the
     standard rotating-savings arrangement, and it is what makes the scheme
     net to zero over a full cycle. So the pot is members x contribution, and
     the recipient's net gain that round is the pot less their own
     contribution. An earlier version excluded the recipient's contribution,
     which understated the pot by one share. */
  function renderTontine() {
    const n = Math.max(2, Math.min(40, Math.round(parseFloat($("#tt-members").value) || 2)));
    const contrib = Math.min(1e10, Math.max(0, parseFloat($("#tt-contrib").value) || 0));
    const perMonth = Math.max(1, Math.round(parseFloat($("#tt-freq").value) || 1));

    const pot = contrib * n;
    const netToRecipient = pot - contrib;
    // The recipient does not send to themselves, so n-1 transfers happen.
    // Each sender's own daily allowance applies, so the fee depends on one
    // contribution, not on the pot.
    const feePerSender = dailyFee(contrib, T, rate, "excess");
    const feeRound = feePerSender * (n - 1);

    $("#tt-pot").textContent = xof(Math.round(pot));
    $("#tt-net").textContent = xof(Math.round(netToRecipient));
    $("#tt-cycle").textContent = num(n);
    $("#tt-months").textContent = num(Math.ceil(n / perMonth));
    $("#tt-feeround").textContent = xof(Math.round(feeRound));
    $("#tt-feecycle").textContent = xof(Math.round(feeRound * n));

    const rows = [];
    for (let k = 1; k <= n; k++) {
      rows.push(`<tr>
        <td class="num">${num(k)}</td>
        <td>${esc(t("saving.t2.member"))} ${num(k)}</td>
        <td class="num">${num(Math.round(pot))}</td>
        <td class="num">${num(Math.round(netToRecipient))}</td>
        <td class="num">${num(Math.round(feeRound))}</td></tr>`);
    }
    $("#tt-table tbody").innerHTML = rows.join("");
  }
  ["#tt-members", "#tt-contrib", "#tt-freq"].forEach((s) =>
    $(s).addEventListener("input", renderTontine));

  function all() { renderGoal(); renderTontine(); }
  all();
  document.addEventListener("langchange", all);
}

/* ============================================================== page: lab */

const PARAM_LABELS = {
  en: {
    holding_cap: "Holding cap",
    adoption_rate: "Adoption rate",
    adoption_unbanked: "Adoption, unbanked",
    median_balance: "Typical balance held",
    sigma: "Spread of balances",
    deposit_share: "Share funded from deposits",
    informal_share: "Share funded from informal savings",
    mean_balance: "Typical balance held",
  },
  fr: {
    holding_cap: "Plafond de détention",
    adoption_rate: "Taux d'adoption",
    adoption_unbanked: "Adoption, non bancarisés",
    median_balance: "Solde typique détenu",
    sigma: "Dispersion des soldes",
    deposit_share: "Part financée par les dépôts",
    informal_share: "Part financée par l'épargne informelle",
    mean_balance: "Solde typique détenu",
  },
};
const plabel = (k) => (PARAM_LABELS[window.I18N.lang] || PARAM_LABELS.en)[k] || k;

function pageLab() {
  const M = state.model;
  const curve = M.cap_curve;
  const cal = M.cap_calibration;
  const sweep = M.adoption_sweep;
  const ap = M.adoption_prior;
  const nearest = (arr, key, v) =>
    arr.reduce((best, x) => (Math.abs(x[key] - v) < Math.abs(best[key] - v) ? x : best), arr[0]);

  function renderCap() {
    const v = +$("#cap-slider").value;
    const pt = nearest(curve, "cap_xof", v);
    $("#cap-value").textContent = xof(v);
    $("#cap-holding").textContent = xof(Math.round(pt.expected_holding_xof));
    $("#cap-binding").textContent = pct(pt.share_for_whom_cap_binds, 1);
    $("#cap-exposure").textContent = pct(pt.deposit_exposure_share, 3);

    $("#cap-chart").innerHTML = lineChart({
      series: [{ points: curve.map((p) => [p.cap_xof, p.deposit_exposure_share]), color: C.indigo }],
      markers: [
        { x: cal.usability_cap_xof, label: window.I18N.lang === "fr" ? "usage p80" : "usability p80", color: C.sage, row: 0 },
        { x: cal.income_scaled_cap_xof, label: window.I18N.lang === "fr" ? "revenu" : "income-scaled", color: C.ochre, row: 1 },
        { x: cal.assumed_cap_xof, label: window.I18N.lang === "fr" ? "le travail" : "the paper", color: C.laterite, row: 2 },
        { x: v, label: "◆", color: C.ink, row: 3 },
      ],
      xFmt: (x) => compact(x), yFmtL: (y) => pct(y, 3),
      xLabel: t("lab.t1.cap") + " (XOF)", yLabelL: t("lab.t1.exposure"),
      aria: t("lab.t1.chart"),
    });

    // Everything below the slider reads from the SAME curve point as the
    // headline figures. Reading the stack and the lending figure off the
    // fixed baseline left them frozen while their neighbours moved.
    const b = pt;
    $("#cap-stack").innerHTML = stackedBar({
      parts: [
        { label: t("lab.t1.src.dep"), value: b.from_bank_deposits_bn_xof, color: C.laterite },
        { label: t("lab.t1.src.inf"), value: b.from_informal_savings_bn_xof, color: C.ochre },
        { label: t("lab.t1.src.new"), value: b.from_new_money_bn_xof, color: C.sage },
      ],
      fmt: (x) => num(x, 0) + (window.I18N.lang === "fr" ? " Md" : " bn"),
      aria: t("lab.t1.sources.h"),
    });
    $("#cap-lending").textContent =
      num(b.lending_at_risk_bn_xof, 1) + (window.I18N.lang === "fr" ? " Md FCFA" : " bn XOF");
    $("#cap-resources").textContent = pct(b.resources_exposure_share, 3);

    $("#cal-income").textContent = xof(Math.round(cal.income_scaled_cap_xof));
    $("#cal-use").textContent = xof(Math.round(cal.usability_cap_xof));
    $("#cal-paper").textContent = xof(cal.assumed_cap_xof);
    $("#cal-mult").textContent = num(cal.assumed_vs_income_scaled, 1) + "×";
  }
  $("#cap-slider").addEventListener("input", renderCap);

  function renderAdoption() {
    const v = +$("#ad-slider").value / 10000;
    const pt = nearest(sweep, "adoption_rate", v);
    $("#ad-value").textContent = pct(pt.adoption_rate, 2);
    $("#ad-exposure").textContent = pct(pt.deposit_exposure_share, 3);
    $("#ad-informal").textContent =
      num(pt.informal_displacement_bn_xof, 1) + (window.I18N.lang === "fr" ? " Md" : " bn");
    $("#ad-active").textContent = compact(pt.effective_users);

    $("#ad-chart").innerHTML = lineChart({
      height: 320,
      series: [
        { points: sweep.map((p) => [p.adoption_rate, p.deposit_exposure_share]), color: C.laterite, width: 4 },
        { points: sweep.map((p) => [p.adoption_rate, p.effective_users]), color: C.sage, axis: "right", dash: "9 7", width: 2 },
      ],
      markers: [
        { x: ap.wallet_rate, label: t("lab.t2.enaira"), color: C.ink, row: 0 },
        { x: pt.adoption_rate, label: "◆", color: C.indigo, row: 1 },
      ],
      xFmt: (x) => pct(x, 1), yFmtL: (y) => pct(y, 3), yFmtR: (y) => compact(y),
      xLabel: t("lab.t2.rate"), yLabelL: t("lab.t2.exposure"),
      yLabelR: t("lab.t2.active"), yLabelRColor: C.sage,
      aria: t("lab.t2.chart"),
    });
    $("#ad-legend").innerHTML = [
      { c: C.laterite, l: t("lab.t2.exposure") },
      { c: C.sage, l: t("lab.t2.active") },
    ].map((x) => `<span class="legend-item"><span class="legend-swatch" style="background:${x.c}"></span>${esc(x.l)}</span>`).join("");

    $("#tornado-chart").innerHTML = tornadoChart({
      bars: M.tornado.bars.filter((b) => b.swing > 0).map((b) => ({ ...b, label: plabel(b.parameter) })),
      baseline: M.tornado.baseline,
      baselineLabel: window.I18N.lang === "fr" ? "cas central" : "central case",
      fmt: (x) => pct(x, 3),
      xLabel: t("lab.t2.exposure"),
      aria: t("lab.t2.tornado"),
    });

    const mc = M.monte_carlo;
    $("#mc-chart").innerHTML = histogram({
      bins: mc.histogram,
      markers: [
        { x: mc.exposure_percentiles.p50, label: t("lab.t2.mc.median"), color: C.indigo },
        { x: mc.exposure_percentiles.p95, label: t("lab.t2.mc.p95"), color: C.laterite },
      ],
      xFmt: (x) => pct(x, 2), xLabel: t("lab.t2.exposure"), aria: t("lab.t2.mc.chart"),
    });
    $("#mc-median").textContent = pct(mc.exposure_percentiles.p50, 3);
    $("#mc-p95").textContent = pct(mc.exposure_percentiles.p95, 3);
    $("#ad-wallets").textContent = compact(ap.implied_wallets);
    $("#ad-users").textContent = compact(ap.implied_active_users);
  }
  $("#ad-slider").addEventListener("input", renderAdoption);

  function renderBreakEven() {
    const sel = M.break_even_sweep[Math.min(+$("#be-slider").value, M.break_even_sweep.length - 1)];
    $("#be-cost").textContent = xof(sel.pilot_cost_mn_xof) + (window.I18N.lang === "fr" ? " mn" : " mn");
    $("#be-ceiling").textContent = xof(Math.round(sel.scenarios[0].benefit_ceiling_xof));
    $("#be-table tbody").innerHTML = sel.scenarios.map((s) => `<tr>
      <td>${esc(t("lab.t3.sc." + s.key))}</td>
      <td class="num">${compact(s.adopters)}</td>
      <td class="num">${num(Math.round(s.required_annual_benefit_xof))}</td>
      <td><span class="chip ${s.clears ? "observed" : "assumed"}">${
        s.clears ? esc(t("lab.t3.clears")) : esc(t("lab.t3.fails")) + " " + num(s.ratio, 0) + "×"}</span></td>
    </tr>`).join("");
  }
  $("#be-slider").addEventListener("input", renderBreakEven);

  function renderCompare() {
    const ce = M.cost_effectiveness;
    const ratio = ce.instrument_a.relief_per_xof / ce.instrument_b.relief_per_xof;
    $("#ce-a").textContent = num(ce.instrument_a.relief_per_xof, 3);
    $("#ce-b").textContent = num(ce.instrument_b.relief_per_xof, 5);
    $("#ce-ratio").textContent = num(ratio, 0) + "×";
    $("#ce-chart").innerHTML = barCompare({
      log: true,
      items: [
        { label: t("lab.t4.ce.a"),
          sub: compact(ce.instrument_a.households_reached) + (window.I18N.lang === "fr" ? " ménages" : " households"),
          value: ce.instrument_a.relief_per_xof, color: C.sage },
        { label: t("lab.t4.ce.b"),
          sub: compact(ce.instrument_b.adopters) + (window.I18N.lang === "fr" ? " adoptants" : " adopters"),
          value: ce.instrument_b.relief_per_xof, color: C.laterite },
      ],
      fmt: (v) => num(v, v < 0.01 ? 5 : 2),
      xLabel: window.I18N.lang === "fr" ? "échelle logarithmique" : "logarithmic scale",
      aria: t("lab.t4.ce.chart"),
    });
  }

  function all() { renderCap(); renderAdoption(); renderBreakEven(); renderCompare(); }
  all();
  document.addEventListener("langchange", all);
  document.addEventListener("tabshow", all);
}

/* =========================================================== page: method */

function pageMethod() {
  const M = state.model;

  // The derived quantities are computed in analysis.py and kept separately
  // from the inputs, but a reader auditing the numbers needs to see the whole
  // chain in one table: observed, then what was derived from it, then what
  // was assumed on top.
  const derivedRows = Object.entries(M.derived_notes).map(([key, n]) => ({
    key,
    label: n.label,
    value: M.derived[key],
    unit: key.endsWith("_bn_xof") ? "bn XOF" : key.endsWith("_xof") ? "XOF" : "",
    status: "DERIVED",
    source: "Computed in analysis.py: " + (M.derived[key.replace(/_xof$|_bn_xof$/, "") + "_formula"]
      || M.derived[key + "_formula"] || "see the Code tab"),
    source_url: "",
    as_of: "derived",
    meaning: n.meaning,
    how_used: n.how_used,
    where_used: n.where_used,
    caveat: "",
  }));

  const order = { OBSERVED: 0, DERIVED: 1, ASSUMED: 2 };
  const rows = M.inputs.concat(derivedRows).sort(
    (a, b) => order[a.status] - order[b.status] || a.label.localeCompare(b.label));

  /* Show a number the way it was given: integers plain, decimals to their
     own precision. Rounding 655.957 to 656 or padding 6 to 6.000 both
     misrepresent the source. */
  const fmtVal = (r) => {
    const v = r.value;
    if (!isFinite(v)) return esc(String(v));
    if (Number.isInteger(v)) return num(v, 0);
    // Large money figures do not need sub-unit precision; small shares and
    // the fixed parity do, and must not be rounded away.
    if (Math.abs(v) >= 1000) return num(v, Math.abs(v) >= 100000 ? 0 : 3);
    const decimals = Math.min(3, (String(v).split(".")[1] || "").length);
    return num(v, decimals);
  };

  function renderTable() {
    $("#inputs-table tbody").innerHTML = rows.map((r, i) => `
      <tr class="input-row" data-i="${i}" tabindex="0">
        <td><strong>${esc(r.label)}</strong><br><span class="small muted">${esc(r.key)}</span></td>
        <td class="num">${fmtVal(r)}<br><span class="small muted">${esc(r.unit)}</span></td>
        <td><span class="chip ${r.status.toLowerCase()}">${esc(r.status.toLowerCase())}</span></td>
        <td class="small">${esc(r.as_of)}</td>
      </tr>`).join("");

    $$(".input-row").forEach((tr) => {
      const show = () => select(+tr.dataset.i);
      tr.addEventListener("mouseenter", show);
      tr.addEventListener("focus", show);
      tr.addEventListener("click", show);
    });
    observe();
  }

  let current = -1;
  function select(i) {
    if (i === current || !rows[i]) return;
    current = i;
    const r = rows[i];
    $$(".input-row").forEach((tr) => tr.classList.toggle("is-current", +tr.dataset.i === i));
    $("#ep-key").textContent = r.key;
    $("#ep-label").textContent = r.label;
    $("#ep-value").textContent = fmtVal(r) + " " + r.unit;
    $("#ep-status").className = "chip " + r.status.toLowerCase();
    $("#ep-status").textContent = r.status.toLowerCase();
    $("#ep-meaning").textContent = r.meaning;
    $("#ep-how").textContent = r.how_used;
    $("#ep-where").textContent = r.where_used;
    const src = $("#ep-source");
    src.innerHTML = r.source_url
      ? `<a href="${esc(r.source_url)}" target="_blank" rel="noopener">${esc(r.source)}</a>`
      : esc(r.source);
    const cav = $("#ep-caveat");
    cav.textContent = r.caveat || "";
    cav.hidden = !r.caveat;
  }

  /* As the reader scrolls, the panel follows whichever row is nearest the
     top third of the viewport, so the explanation always matches what they
     are looking at. Hover and keyboard focus override it. */
  let io = null;
  function observe() {
    if (io) io.disconnect();
    io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) select(+visible[0].target.dataset.i);
    }, { rootMargin: "-20% 0px -60% 0px", threshold: 0 });
    $$(".input-row").forEach((tr) => io.observe(tr));
  }

  renderTable();
  select(0);
  document.addEventListener("langchange", () => { current = -1; renderTable(); select(0); });
  document.addEventListener("tabshow", () => { current = -1; observe(); select(0); });
}

/* ============================================================= page: home */

function pageHome() {
  const d = state.tariffs.regulated.pi_spi;
  function render() {
    $("#s1").textContent = num(d.participants_authorised);
    $("#s2").textContent = compact(d.people_with_access);
    $("#s3").textContent = xof(d.rules.send_free_threshold_daily_xof);
    $("#s4").textContent = pct(d.rules.send_fee_ceiling_above_threshold, 1);
  }
  render();
  document.addEventListener("langchange", render);
}

/* ------------------------------------------------------------------- boot */

const PAGES = { home: pageHome, costs: pageCosts, saving: pageSaving, lab: pageLab, method: pageMethod };

async function boot() {
  applyLang(detectLang());
  wireLang();
  wireRail();

  // Wrap every table so a wide one scrolls inside its own box rather than
  // forcing the whole page sideways on a phone.
  document.querySelectorAll("table").forEach((tbl) => {
    if (tbl.parentElement.classList.contains("table-wrap")) return;
    const w = document.createElement("div");
    w.className = "table-wrap";
    w.setAttribute("tabindex", "0");
    w.setAttribute("role", "region");
    tbl.parentNode.insertBefore(w, tbl);
    w.appendChild(tbl);
  });

  const page = document.body.dataset.page;
  const needsModel = page === "lab" || page === "method";
  try {
    const [tariffs, model] = await Promise.all([
      fetch("data/tariffs.json").then((r) => r.json()),
      needsModel ? fetch("data/model.json").then((r) => r.json()) : Promise.resolve(null),
    ]);
    state.tariffs = tariffs;
    state.model = model;
  } catch (e) {
    const p = document.createElement("p");
    p.className = "err";
    p.textContent = "Could not load the data files. If you opened this from the "
      + "filesystem, serve the folder over HTTP instead: python3 -m http.server";
    document.querySelector("main").prepend(p);
    return;
  }
  if (PAGES[page]) PAGES[page]();
}

document.addEventListener("DOMContentLoaded", boot);

})();
