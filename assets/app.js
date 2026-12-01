/* ==========================================================================
   Application logic.

   The fee engine below is a line-for-line mirror of fee_for_schedule() in
   analysis/analysis.py. If one changes, change both: the whole point of the
   project is that the public calculator and the policy model price the same
   rules the same way.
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
  operator: "generic_ceiling",
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ------------------------------------------------------------- fee engine */

function rules() {
  return state.tariffs.regulated.pi_spi.rules;
}

function operatorRate() {
  const op = state.tariffs.operators.find((o) => o.id === state.operator);
  return op ? op.send_fee_above_threshold : rules().send_fee_ceiling_above_threshold;
}

function currentOperator() {
  return state.tariffs.operators.find((o) => o.id === state.operator) || null;
}

function dailyFee(dayTotal, threshold, rate, basis) {
  if (dayTotal <= threshold) return 0;
  return basis === "excess" ? (dayTotal - threshold) * rate : dayTotal * rate;
}

function feeForSchedule(transfers, threshold, rate, basis) {
  const byDay = new Map();
  transfers.forEach(({ day, amount }) => {
    byDay.set(day, (byDay.get(day) || 0) + amount);
  });
  let total = 0;
  byDay.forEach((v) => { total += dailyFee(v, threshold, rate, basis); });
  return total;
}

function dayBreakdown(transfers, threshold, rate, basis) {
  const byDay = new Map();
  transfers.forEach(({ day, amount }) => {
    byDay.set(day, (byDay.get(day) || 0) + amount);
  });
  return Array.from(byDay.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([day, total]) => ({
      day,
      total,
      over: Math.max(0, total - threshold),
      fee: dailyFee(total, threshold, rate, basis),
    }));
}

/* Three schedules for the same money. See fee_burden() in analysis.py. */
function schedules(transfers, threshold) {
  const amounts = transfers.map((x) => x.amount);

  const onePerDay = amounts.map((a, i) => ({ day: Math.min(30, i + 1), amount: a }));

  const split = [];
  let day = 1;
  amounts.forEach((a) => {
    const chunks = Math.max(1, Math.ceil(a / threshold));
    for (let c = 0; c < chunks; c++) {
      split.push({ day: Math.min(30, day), amount: a / chunks });
      day += 1;
    }
  });

  return { asIs: transfers, onePerDay, split };
}

/* ------------------------------------------------------------ chrome, tabs */

function wireLang() {
  $$(".lang button").forEach((b) => {
    b.addEventListener("click", () => applyLang(b.dataset.lang));
  });
}

function wireTabs() {
  const tabs = $$(".tab");
  if (!tabs.length) return;

  function show(id, push) {
    tabs.forEach((tb) => {
      const on = tb.dataset.panel === id;
      tb.setAttribute("aria-selected", String(on));
    });
    $$(".panel").forEach((p) => p.classList.toggle("is-active", p.id === id));
    if (push && location.hash.slice(1) !== id) history.replaceState(null, "", "#" + id);
    document.dispatchEvent(new CustomEvent("tabshow", { detail: { id } }));
  }

  tabs.forEach((tb) => tb.addEventListener("click", () => show(tb.dataset.panel, true)));
  const initial = location.hash.slice(1);
  show(tabs.some((tb) => tb.dataset.panel === initial) ? initial : tabs[0].dataset.panel, false);
}

function provenanceChip(el) {
  const op = currentOperator();
  if (!el) return;
  if (!op || !op.needs_verification) {
    const d = state.tariffs.regulated.pi_spi;
    el.className = "chip is-observed";
    el.textContent = `BCEAO · ${d.effective_from}`;
    el.title = d.source;
  } else {
    el.className = "chip is-stale";
    el.textContent = state.I18NunverifiedLabel ||
      (window.I18N.lang === "fr" ? "tarif à vérifier" : "rate unverified");
    el.title = op.note || "";
  }
}

/* ============================================================ page: costs */

function pageCosts() {
  const r = rules();
  const T = r.send_free_threshold_daily_xof;

  /* ---- tab 1: a single transfer ---- */
  const amt = $("#t1-amount");
  const already = $("#t1-already");
  const basisSel = $("#t1-basis");
  const opSel = $("#t1-operator");

  state.tariffs.operators.forEach((o) => {
    const opt = document.createElement("option");
    opt.value = o.id;
    opt.textContent = o.name;
    opSel.appendChild(opt);
  });
  opSel.value = state.operator;

  function renderT1() {
    const a = parseFloat(amt.value);
    const pre = Math.max(0, parseFloat(already.value) || 0);
    const err = $("#t1-err");

    if (!isFinite(a) || a <= 0) {
      err.textContent = t("costs.t1.err");
      $("#t1-out").hidden = true;
      return;
    }
    err.textContent = "";
    $("#t1-out").hidden = false;

    state.basis = basisSel.value;
    state.operator = opSel.value;
    const rate = operatorRate();

    const feeBefore = dailyFee(pre, T, rate, state.basis);
    const feeAfter = dailyFee(pre + a, T, rate, state.basis);
    const fee = feeAfter - feeBefore;

    $("#t1-fee").textContent = xof(Math.round(fee));
    $("#t1-total").textContent = xof(Math.round(a + fee));
    $("#t1-free").textContent = xof(Math.max(0, T - pre));
    $("#t1-isfree").hidden = fee > 0.5;
    $("#t1-advice").hidden = fee <= 0.5;

    const alt = state.basis === "excess" ? "full" : "excess";
    const feeAlt = dailyFee(pre + a, T, rate, alt) - dailyFee(pre, T, rate, alt);
    $("#t1-alt").textContent = `${t("costs.t1.basis." + alt)}: ${xof(Math.round(feeAlt))}`;

    provenanceChip($("#t1-chip"));
  }

  [amt, already, basisSel, opSel].forEach((el) =>
    el.addEventListener("input", renderT1));

  /* ---- tab 2: a month ---- */
  function renderRows() {
    const list = $("#t2-rows");
    list.innerHTML = "";
    state.transfers.forEach((tr, i) => {
      const row = document.createElement("div");
      row.className = "row-item";
      row.innerHTML = `
        <div><span class="mini-label">${t("costs.t2.amount")}</span>
          <input type="number" min="0" step="500" value="${tr.amount}" data-i="${i}" data-f="amount"></div>
        <div><span class="mini-label">${t("costs.t2.day")}</span>
          <input type="number" min="1" max="30" step="1" value="${tr.day}" data-i="${i}" data-f="day"></div>
        <button class="row-del" data-del="${i}" aria-label="remove">×</button>`;
      list.appendChild(row);
    });

    $$("#t2-rows input").forEach((el) => {
      el.addEventListener("input", () => {
        const i = +el.dataset.i;
        const v = parseFloat(el.value);
        if (!isFinite(v)) return;
        state.transfers[i][el.dataset.f] =
          el.dataset.f === "day" ? Math.min(30, Math.max(1, Math.round(v))) : Math.max(0, v);
        renderMonth();
        renderPlan();
      });
    });
    $$("#t2-rows [data-del]").forEach((b) => {
      b.addEventListener("click", () => {
        state.transfers.splice(+b.dataset.del, 1);
        renderRows(); renderMonth(); renderPlan();
      });
    });
  }

  function renderMonth() {
    const rate = operatorRate();
    const empty = state.transfers.length === 0;
    $("#t2-empty").hidden = !empty;
    $("#t2-out").hidden = empty;
    if (empty) return;

    const sent = state.transfers.reduce((a, x) => a + x.amount, 0);
    const fee = feeForSchedule(state.transfers, T, rate, state.basis);

    $("#t2-sent").textContent = xof(Math.round(sent));
    $("#t2-fee").textContent = xof(Math.round(fee));
    $("#t2-annual").textContent = xof(Math.round(fee * 12));
    $("#t2-share").textContent = pct(sent ? fee / sent : 0, 2);

    const rows = dayBreakdown(state.transfers, T, rate, state.basis);
    $("#t2-table tbody").innerHTML = rows.map((d) => `
      <tr${d.fee > 0 ? ' class="is-highlight"' : ""}>
        <td class="num">${num(d.day)}</td>
        <td class="num">${num(Math.round(d.total))}</td>
        <td class="num">${num(Math.round(d.over))}</td>
        <td class="num">${num(Math.round(d.fee))}</td>
      </tr>`).join("");
    provenanceChip($("#t2-chip"));
  }

  $("#t2-add").addEventListener("click", () => {
    state.transfers.push({ amount: 10000, day: Math.min(30, state.transfers.length + 1) });
    renderRows(); renderMonth(); renderPlan();
  });
  $("#t2-reset").addEventListener("click", () => {
    state.transfers = [{ amount: 10000, day: 1 }];
    renderRows(); renderMonth(); renderPlan();
  });

  /* ---- tab 3: the cheapest plan ---- */
  function renderPlan() {
    if (!state.transfers.length) return;
    const rate = operatorRate();
    const s = schedules(state.transfers, T);
    const f = (sch) => feeForSchedule(sch, T, rate, state.basis);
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

  renderT1(); renderRows(); renderMonth(); renderPlan();
  document.addEventListener("langchange", () => {
    renderT1(); renderRows(); renderMonth(); renderPlan();
  });
}

/* =========================================================== page: saving */

function pageSaving() {
  const T = rules().send_free_threshold_daily_xof;
  const rate = rules().send_fee_ceiling_above_threshold;

  /* ---- goal planner ---- */
  function renderGoal() {
    const target = Math.max(0, parseFloat($("#g-target").value) || 0);
    const days = Math.max(1, Math.round(parseFloat($("#g-days").value) || 1));
    const perDay = target / days;
    const daysNeeded = Math.ceil(target / T);
    const feasible = perDay <= T;
    const fee = feasible ? 0 : dailyFee(perDay, T, rate, "excess") * days;

    $("#g-perday").textContent = xof(Math.round(perDay));
    $("#g-needed").textContent = num(daysNeeded);
    $("#g-fee").textContent = xof(Math.round(fee));
    $("#g-verdict").textContent = feasible ? t("saving.t1.feasible") : t("saving.t1.infeasible");
    $("#g-verdict").className = feasible ? "chip is-observed" : "chip is-stale";
  }
  ["#g-target", "#g-days"].forEach((s) =>
    $(s).addEventListener("input", renderGoal));

  /* ---- tontine ---- */
  function renderTontine() {
    const n = Math.max(2, Math.min(40, Math.round(parseFloat($("#tt-members").value) || 2)));
    const contrib = Math.max(0, parseFloat($("#tt-contrib").value) || 0);
    const perMonth = Math.max(1, Math.round(parseFloat($("#tt-freq").value) || 1));

    const pot = contrib * (n - 1);
    // Each round, n-1 members send their contribution to the recipient.
    // Each sender's own daily allowance applies, so the fee depends on the
    // size of one contribution, not on the pot.
    const feePerSender = dailyFee(contrib, T, rate, "excess");
    const feeRound = feePerSender * (n - 1);

    $("#tt-pot").textContent = xof(Math.round(pot));
    $("#tt-cycle").textContent = num(n);
    $("#tt-feeround").textContent = xof(Math.round(feeRound));
    $("#tt-feecycle").textContent = xof(Math.round(feeRound * n));

    const rows = [];
    for (let k = 1; k <= n; k++) {
      rows.push(`<tr>
        <td class="num">${num(k)}</td>
        <td>${t("saving.t2.member")} ${num(k)}</td>
        <td class="num">${num(Math.round(pot))}</td>
        <td class="num">${num(Math.round(feeRound))}</td>
      </tr>`);
    }
    $("#tt-table tbody").innerHTML = rows.join("");
    $("#tt-months").textContent = num(Math.ceil(n / perMonth), 1);
  }
  ["#tt-members", "#tt-contrib", "#tt-freq"].forEach((s) =>
    $(s).addEventListener("input", renderTontine));

  renderGoal(); renderTontine();
  document.addEventListener("langchange", () => { renderGoal(); renderTontine(); });
}

/* ============================================================== page: lab */

const PARAM_LABELS = {
  en: {
    holding_cap: "Holding cap",
    banked_adopters: "Adoption, already banked",
    adoption_unbanked: "Adoption, unbanked",
    median_balance: "Typical balance held",
    sigma: "Spread of balances",
    deposit_share: "Share funded from deposits",
    informal_share: "Share funded from informal savings",
  },
  fr: {
    holding_cap: "Plafond de détention",
    banked_adopters: "Adoption, déjà bancarisés",
    adoption_unbanked: "Adoption, non bancarisés",
    median_balance: "Solde typique détenu",
    sigma: "Dispersion des soldes",
    deposit_share: "Part financée par les dépôts",
    informal_share: "Part financée par l'épargne informelle",
  },
};
const plabel = (k) => (PARAM_LABELS[window.I18N.lang] || PARAM_LABELS.en)[k] || k;

function pageLab() {
  const M = state.model;
  const curve = M.cap_curve_smooth;
  const cal = M.cap_calibration;
  const sweep = M.adoption_sweep;
  const ap = M.adoption_prior;

  const nearest = (arr, key, v) =>
    arr.reduce((best, x) => (Math.abs(x[key] - v) < Math.abs(best[key] - v) ? x : best), arr[0]);

  /* ---- tab 1: holding cap ---- */
  function renderCap() {
    const v = +$("#cap-slider").value;
    const pt = nearest(curve, "cap_xof", v);
    $("#cap-value").textContent = xof(v);
    $("#cap-holding").textContent = xof(Math.round(pt.expected_holding_xof));
    $("#cap-binding").textContent = pct(pt.share_binding, 1);
    $("#cap-exposure").textContent = pct(pt.deposit_exposure_share, 3);

    $("#cap-chart").innerHTML = lineChart({
      series: [{
        points: curve.map((p) => [p.cap_xof, p.deposit_exposure_share]),
        color: C.indigo, axis: "left",
      }],
      markers: [
        { x: cal.income_scaled_cap_xof, label: window.I18N.lang === "fr" ? "revenu" : "income-scaled", color: C.sage, row: 0 },
        { x: cal.usability_cap_xof, label: window.I18N.lang === "fr" ? "usage p80" : "usability p80", color: C.ochre, row: 1 },
        { x: cal.papers_cap_xof, label: window.I18N.lang === "fr" ? "le travail" : "the paper", color: C.laterite, row: 2 },
        { x: v, label: "◆", color: C.ink, row: 3 },
      ],
      xFmt: (x) => compact(x),
      yFmtL: (y) => pct(y, 2),
      xLabel: t("lab.t1.cap") + " (XOF)",
      yLabelL: t("lab.t1.exposure"),
      aria: t("lab.t1.chart.cap"),
    });

    const base = M.baseline;
    $("#cap-stack").innerHTML = stackedBar({
      parts: [
        { label: t("lab.t1.src.dep"), value: base.from_bank_deposits_bn_xof, color: C.laterite },
        { label: t("lab.t1.src.inf"), value: base.from_informal_savings_bn_xof, color: C.ochre },
        { label: t("lab.t1.src.new"), value: base.from_new_money_bn_xof, color: C.sage },
      ],
      fmt: (v) => num(v, 0) + (window.I18N.lang === "fr" ? " Md" : " bn"),
      aria: t("lab.t1.sources.h"),
    });
    $("#cap-lending").textContent = num(base.lending_at_risk_bn_xof, 0) + (window.I18N.lang === "fr" ? " Md FCFA" : " bn XOF");

    $("#cal-income").textContent = xof(Math.round(cal.income_scaled_cap_xof));
    $("#cal-use").textContent = xof(Math.round(cal.usability_cap_xof));
    $("#cal-paper").textContent = xof(cal.papers_cap_xof);
    $("#cal-mult").textContent = num(cal.papers_cap_vs_income_scaled, 1) + "×";
  }
  $("#cap-slider").addEventListener("input", renderCap);

  /* ---- tab 2: adoption ---- */
  function renderAdoption() {
    const v = +$("#ad-slider").value / 10000;
    const pt = nearest(sweep, "banked_adoption_rate", v);
    $("#ad-value").textContent = pct(pt.banked_adoption_rate, 2);
    $("#ad-exposure").textContent = pct(pt.deposit_exposure_share, 3);
    $("#ad-informal").textContent = num(pt.informal_displacement_bn_xof, 0) + " bn";
    $("#ad-active").textContent = compact(pt.effective_users_at_enaira_dormancy);

    $("#ad-chart").innerHTML = lineChart({
      height: 320,
      // The two series are deliberately drawn so both stay visible even
      // though they lie exactly on top of each other: a thick solid line for
      // bank risk, wide dashes for inclusion sitting directly on it. Seeing
      // one line wearing two colours IS the finding, so it must not look
      // like a rendering fault.
      series: [
        { points: sweep.map((p) => [p.banked_adoption_rate, p.deposit_exposure_share]), color: C.laterite, axis: "left", width: 4 },
        { points: sweep.map((p) => [p.banked_adoption_rate, p.effective_users_at_enaira_dormancy]), color: C.sage, axis: "right", dash: "9 7", width: 2 },
      ],
      markers: [
        { x: ap.enaira_wallet_adoption_rate, label: t("lab.t2.enaira"), color: C.ink, row: 0 },
        { x: ap.papers_banked_adoption_rate, label: t("lab.t2.papers"), color: C.ink3, row: 1 },
        { x: pt.banked_adoption_rate, label: "◆", color: C.indigo, row: 2 },
      ],
      xFmt: (x) => pct(x, 1),
      yFmtL: (y) => pct(y, 2),
      yFmtR: (y) => compact(y),
      xLabel: t("lab.t2.rate"),
      yLabelL: t("lab.t2.exposure"),
      yLabelR: t("lab.t2.active"),
      yLabelRColor: C.sage,
      aria: t("lab.t2.chart.sweep"),
    });

    $("#ad-legend").innerHTML = [
      { c: C.laterite, l: t("lab.t2.exposure") },
      { c: C.sage, l: t("lab.t2.active") },
    ].map((x) => `<span class="legend-item"><span class="legend-swatch" style="background:${x.c}"></span>${x.l}</span>`).join("");

    $("#tornado-chart").innerHTML = tornadoChart({
      bars: M.tornado.bars.map((b) => ({ ...b, label: plabel(b.parameter) })),
      baseline: M.tornado.baseline,
      baselineLabel: window.I18N.lang === "fr" ? "cas central" : "central case",
      fmt: (v) => pct(v, 2),
      xLabel: t("lab.t2.exposure"),
      aria: t("lab.t2.chart.tornado"),
    });

    const mc = M.monte_carlo;
    $("#mc-chart").innerHTML = histogram({
      bins: mc.histogram,
      markers: [
        { x: mc.exposure_percentiles.p50, label: t("lab.t2.mc.median"), color: C.indigo },
        { x: mc.exposure_percentiles.p95, label: t("lab.t2.mc.p95"), color: C.laterite },
      ],
      xFmt: (x) => pct(x, 2),
      xLabel: t("lab.t2.exposure"),
      aria: t("lab.t2.mc.chart"),
    });
    $("#mc-median").textContent = pct(mc.exposure_percentiles.p50, 3);
    $("#mc-p95").textContent = pct(mc.exposure_percentiles.p95, 3);
    $("#mc-point").textContent = pct(mc.papers_point_estimate, 3);

    $("#ad-enaira-wallets").textContent = compact(ap.implied_wallets_at_enaira_rate);
    $("#ad-enaira-active").textContent = compact(ap.implied_active_users_at_enaira_rate);
    $("#ad-mult").textContent = num(ap.papers_assumption_multiple_of_enaira, 1) + "×";
  }
  $("#ad-slider").addEventListener("input", renderAdoption);

  /* ---- tab 3: break-even ---- */
  function renderBreakEven() {
    const costs = M.break_even_sweep.map((s) => s.pilot_cost_mn_xof);
    const idx = +$("#be-slider").value;
    const sel = M.break_even_sweep[Math.min(idx, M.break_even_sweep.length - 1)];
    $("#be-cost").textContent = xof(sel.pilot_cost_mn_xof) + " mn";
    $("#be-ceiling").textContent = xof(Math.round(sel.scenarios[0].benefit_ceiling_xof));

    $("#be-table tbody").innerHTML = sel.scenarios.map((s) => {
      const ok = s.clears_ceiling;
      return `<tr>
        <td>${esc(s.scenario)}</td>
        <td class="num">${compact(s.adopters)}</td>
        <td class="num">${num(Math.round(s.required_annual_benefit_per_adopter_xof))}</td>
        <td><span class="chip ${ok ? "is-observed" : "is-stale"}">${ok ? t("lab.t3.clears") : t("lab.t3.fails")} · ${num(s.ratio_required_to_ceiling, 1)}×</span></td>
      </tr>`;
    }).join("");
    void costs;
  }
  $("#be-slider").addEventListener("input", renderBreakEven);

  /* ---- tab 4: compare ---- */
  function renderCompare() {
    const ce = M.cost_effectiveness;
    $("#ce-a").textContent = num(ce.instrument_a.relief_per_xof_of_cost, 3);
    $("#ce-b").textContent = num(ce.instrument_b.relief_per_xof_of_cost, 5);
    $("#ce-ratio").textContent = num(
      ce.instrument_a.relief_per_xof_of_cost / ce.instrument_b.relief_per_xof_of_cost, 0) + "×";

    $("#ce-chart").innerHTML = barCompare({
      log: true,
      items: [
        {
          label: t("lab.t4.ce.a"),
          sub: compact(ce.instrument_a.households_reached) + (window.I18N.lang === "fr" ? " ménages" : " households"),
          value: ce.instrument_a.relief_per_xof_of_cost,
          color: C.sage,
        },
        {
          label: t("lab.t4.ce.b"),
          sub: compact(ce.instrument_b.adopters_at_enaira_effective_rate) + (window.I18N.lang === "fr" ? " adoptants" : " adopters"),
          value: ce.instrument_b.relief_per_xof_of_cost,
          color: C.laterite,
        },
      ],
      fmt: (v) => num(v, v < 0.01 ? 5 : 2),
      xLabel: window.I18N.lang === "fr"
        ? "échelle logarithmique" : "logarithmic scale",
      aria: t("lab.t4.ce.chart"),
    });
    $("#ce-caveat").textContent = ce.caveat;
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function renderAll() { renderCap(); renderAdoption(); renderBreakEven(); renderCompare(); }
  renderAll();
  document.addEventListener("langchange", renderAll);
  document.addEventListener("tabshow", renderAll);
}

/* =========================================================== page: method */

function pageMethod() {
  const P = state.model.provenance;
  const order = { OBSERVED: 0, DERIVED: 1, HYPOTHETICAL: 2 };
  const rows = Object.values(P).sort(
    (a, b) => order[a.status] - order[b.status] || a.key.localeCompare(b.key));

  const chipClass = (s) =>
    s === "OBSERVED" ? "is-observed" : s === "HYPOTHETICAL" ? "is-hypo" : "";

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function render() {
    $("#prov-table tbody").innerHTML = rows.map((r) => {
      const flagged = /PLACEHOLDER|FLAGGED|VERIFY/.test(r.source + r.note);
      return `<tr${flagged ? ' class="is-highlight"' : ""}>
        <td><code>${esc(r.key)}</code><br><span class="small">${esc(r.note || "")}</span></td>
        <td class="num">${isFinite(r.value) ? num(r.value, r.value < 10 && r.value > 0 ? 3 : 0) : esc(r.value)}<br><span class="small">${esc(r.unit)}</span></td>
        <td><span class="chip ${chipClass(r.status)}">${esc(r.status.toLowerCase())}</span></td>
        <td class="small">${esc(r.source)}<br>${esc(r.as_of)}</td>
      </tr>`;
    }).join("");
  }
  render();
  document.addEventListener("langchange", render);
}

/* ============================================================ page: home */

function pageHome() {
  const r = rules();
  const d = state.tariffs.regulated.pi_spi;
  function render() {
    $("#s1").textContent = num(d.participants_authorised);
    $("#s2").textContent = compact(d.people_with_access);
    $("#s3").textContent = xof(r.send_free_threshold_daily_xof);
    $("#s4").textContent = pct(r.send_fee_ceiling_above_threshold, 1);
  }
  render();
  document.addEventListener("langchange", render);
}

/* ------------------------------------------------------------------- boot */

const PAGES = {
  home: pageHome, costs: pageCosts, saving: pageSaving,
  lab: pageLab, method: pageMethod,
};

async function boot() {
  applyLang(detectLang());
  wireLang();
  wireTabs();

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
    const b = document.createElement("p");
    b.className = "err";
    b.textContent = "Could not load the data files. If you are opening this "
      + "from the filesystem, serve the folder over HTTP instead: "
      + "python3 -m http.server";
    document.querySelector("main").prepend(b);
    return;
  }

  if (PAGES[page]) PAGES[page]();
}

document.addEventListener("DOMContentLoaded", boot);

})();
