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
const { barCompare, C } = window.CHARTS;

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

/* The policy-lab and method renderers that stood here drove the superseded
   deposit-displacement model. The model was removed in December 2026 and the
   method page is now static HTML, so both renderers and data/model.json are
   gone. Nothing on the site reads that model any more. */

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

const PAGES = { home: pageHome, costs: pageCosts, saving: pageSaving };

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
  const needsModel = false;  // the superseded model lab is gone; nothing reads model.json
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
