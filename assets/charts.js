/* ==========================================================================
   Charts, drawn by hand in SVG.

   No charting library. Three reasons: the page stays small enough to open on
   a slow connection, the marks inherit the site's own colours through CSS
   variables so dark mode works for free, and nothing arrives looking like a
   library's defaults.

   Every function returns an SVG string. Callers set innerHTML.
   ========================================================================== */

(function () {

const C = {
  indigo: "var(--c-blue)",
  laterite: "var(--c-coral)",
  ochre: "var(--c-ochre)",
  sage: "var(--c-green)",
  ink: "var(--ink)",
  ink2: "var(--ink-2)",
  ink3: "var(--ink-3)",
  rule: "var(--line)",
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function niceTicks(min, max, count = 5) {
  if (!isFinite(min) || !isFinite(max) || min === max) return [min];
  const span = max - min;
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm >= 7.5 ? 10 : norm >= 3.5 ? 5 : norm >= 1.5 ? 2 : 1) * mag;
  const start = Math.ceil(min / step) * step;
  const out = [];
  for (let v = start; v <= max + step * 1e-9; v += step) out.push(v);
  return out;
}

/* ---------------------------------------------------------------- line plot */

function lineChart(o) {
  const w = o.width || 680;
  const h = o.height || 300;
  const hasRight = o.series.some((s) => s.axis === "right");
  const m = { t: 34, r: hasRight ? 64 : 24, b: 44, l: 64 };
  const iw = w - m.l - m.r;
  const ih = h - m.t - m.b;

  const xs = o.series.flatMap((s) => s.points.map((p) => p[0]));
  const x0 = o.xMin !== undefined ? o.xMin : Math.min(...xs);
  const x1 = o.xMax !== undefined ? o.xMax : Math.max(...xs);

  const leftPts = o.series.filter((s) => s.axis !== "right").flatMap((s) => s.points.map((p) => p[1]));
  const rightPts = o.series.filter((s) => s.axis === "right").flatMap((s) => s.points.map((p) => p[1]));
  const l0 = 0;
  const l1 = Math.max(...leftPts) * 1.08 || 1;
  const r0 = 0;
  const r1 = rightPts.length ? Math.max(...rightPts) * 1.08 : 1;

  const sx = (v) => m.l + ((v - x0) / (x1 - x0 || 1)) * iw;
  const syL = (v) => m.t + ih - ((v - l0) / (l1 - l0 || 1)) * ih;
  const syR = (v) => m.t + ih - ((v - r0) / (r1 - r0 || 1)) * ih;

  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.aria || "chart")}">`;

  // horizontal grid + left ticks
  niceTicks(l0, l1, 5).forEach((v) => {
    const y = syL(v);
    s += `<line class="chart-grid" x1="${m.l}" y1="${y.toFixed(1)}" x2="${m.l + iw}" y2="${y.toFixed(1)}"/>`;
    s += `<text class="chart-tick" x="${m.l - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end">${esc(o.yFmtL ? o.yFmtL(v) : v)}</text>`;
  });

  // right ticks
  if (hasRight) {
    niceTicks(r0, r1, 5).forEach((v) => {
      const y = syR(v);
      s += `<text class="chart-tick" x="${m.l + iw + 8}" y="${(y + 3).toFixed(1)}" text-anchor="start">${esc(o.yFmtR ? o.yFmtR(v) : v)}</text>`;
    });
  }

  // x ticks
  const xt = o.xTicks || niceTicks(x0, x1, 5);
  xt.forEach((v) => {
    const x = sx(v);
    s += `<line class="chart-axis" x1="${x.toFixed(1)}" y1="${m.t + ih}" x2="${x.toFixed(1)}" y2="${m.t + ih + 4}"/>`;
    s += `<text class="chart-tick" x="${x.toFixed(1)}" y="${m.t + ih + 17}" text-anchor="middle">${esc(o.xFmt ? o.xFmt(v) : v)}</text>`;
  });

  s += `<line class="chart-axis" x1="${m.l}" y1="${m.t + ih}" x2="${m.l + iw}" y2="${m.t + ih}"/>`;

  // reference markers
  (o.markers || []).forEach((mk) => {
    const x = sx(mk.x);
    if (x < m.l || x > m.l + iw) return;
    const col = mk.color || C.ink3;
    s += `<line x1="${x.toFixed(1)}" y1="${m.t}" x2="${x.toFixed(1)}" y2="${m.t + ih}" style="stroke:${col}" stroke-width="1" stroke-dasharray="3 3"/>`;
    // Labels are stacked on their own rows and flipped before they can run
    // off the right edge; without both, close markers collide and the
    // rightmost label is clipped.
    const anchor = x > m.l + iw * 0.62 ? "end" : "start";
    const dx = anchor === "end" ? -6 : 6;
    const lx = Math.min(Math.max(x + dx, m.l + 4), m.l + iw - 4);
    s += `<text class="chart-value" x="${lx.toFixed(1)}" y="${m.t + 12 + (mk.row || 0) * 15}" text-anchor="${anchor}" style="fill:${col}">${esc(mk.label)}</text>`;
  });

  // lines
  o.series.forEach((ser) => {
    const sy = ser.axis === "right" ? syR : syL;
    const d = ser.points
      .map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`)
      .join(" ");
    const sw = ser.width || 2;
    s += `<path class="chart-line" d="${d}" style="stroke:${ser.color};stroke-width:${sw}"${ser.dash ? ` stroke-dasharray="${ser.dash}"` : ""}/>`;
  });

  // axis titles
  if (o.yLabelL) {
    s += `<text class="chart-label" x="${m.l}" y="${m.t - 6}" text-anchor="start">${esc(o.yLabelL)}</text>`;
  }
  if (o.yLabelR) {
    s += `<text class="chart-label" x="${m.l + iw}" y="${m.t - 6}" text-anchor="end" style="fill:${o.yLabelRColor || C.ink2}">${esc(o.yLabelR)}</text>`;
  }
  if (o.xLabel) {
    s += `<text class="chart-label" x="${m.l + iw / 2}" y="${h - 4}" text-anchor="middle">${esc(o.xLabel)}</text>`;
  }

  return s + "</svg>";
}

/* ------------------------------------------------------------------ tornado */

function tornadoChart(o) {
  const w = o.width || 680;
  const labelW = 168;
  const rowH = 30;
  const m = { t: 24, r: 64, b: 32, l: labelW };
  const h = m.t + o.bars.length * rowH + m.b;
  const iw = w - m.l - m.r;

  const lo = Math.min(0, ...o.bars.map((b) => Math.min(b.low, b.high)));
  const hi = Math.max(...o.bars.map((b) => Math.max(b.low, b.high)));
  const sx = (v) => m.l + ((v - lo) / (hi - lo || 1)) * iw;

  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.aria || "tornado chart")}">`;

  niceTicks(lo, hi, 4).forEach((v) => {
    const x = sx(v);
    s += `<line class="chart-grid" x1="${x.toFixed(1)}" y1="${m.t - 6}" x2="${x.toFixed(1)}" y2="${m.t + o.bars.length * rowH}"/>`;
    s += `<text class="chart-tick" x="${x.toFixed(1)}" y="${m.t + o.bars.length * rowH + 15}" text-anchor="middle">${esc(o.fmt(v))}</text>`;
  });

  // baseline
  const bx = sx(o.baseline);
  s += `<line x1="${bx.toFixed(1)}" y1="${m.t - 10}" x2="${bx.toFixed(1)}" y2="${m.t + o.bars.length * rowH}" style="stroke:${C.ink}" stroke-width="1"/>`;
  s += `<text class="chart-value" x="${bx.toFixed(1)}" y="${m.t - 14}" text-anchor="middle" style="fill:${C.ink}">${esc(o.baselineLabel || "")}</text>`;

  o.bars.forEach((b, i) => {
    const y = m.t + i * rowH + 5;
    const a = sx(Math.min(b.low, b.high));
    const z = sx(Math.max(b.low, b.high));
    const col = i === 0 ? C.laterite : C.indigo;
    const op = i === 0 ? "1" : (0.72 - i * 0.07).toFixed(2);
    s += `<rect x="${a.toFixed(1)}" y="${y}" width="${Math.max(1.5, z - a).toFixed(1)}" height="${rowH - 14}" rx="1" style="fill:${col};opacity:${op}"/>`;
    s += `<text class="chart-label" x="${labelW - 12}" y="${y + 12}" text-anchor="end" style="fill:${i === 0 ? C.ink : C.ink2}">${esc(b.label)}</text>`;
    s += `<text class="chart-value" x="${w - m.r + 8}" y="${y + 12}" text-anchor="start">${esc(o.fmt(b.swing))}</text>`;
  });

  if (o.xLabel) {
    s += `<text class="chart-label" x="${m.l + iw / 2}" y="${h - 4}" text-anchor="middle">${esc(o.xLabel)}</text>`;
  }
  return s + "</svg>";
}

/* ---------------------------------------------------------------- histogram */

function histogram(o) {
  const w = o.width || 680;
  const h = o.height || 240;
  const m = { t: 30, r: 24, b: 44, l: 44 };
  const iw = w - m.l - m.r;
  const ih = h - m.t - m.b;

  const x0 = o.bins[0].lo;
  const x1 = o.bins[o.bins.length - 1].hi;
  const yMax = Math.max(...o.bins.map((b) => b.count));
  const sx = (v) => m.l + ((v - x0) / (x1 - x0 || 1)) * iw;
  const sy = (v) => m.t + ih - (v / (yMax || 1)) * ih;

  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.aria || "histogram")}">`;

  o.bins.forEach((b) => {
    const a = sx(b.lo);
    const z = sx(b.hi);
    s += `<rect x="${a.toFixed(1)}" y="${sy(b.count).toFixed(1)}" width="${Math.max(0.5, z - a - 0.8).toFixed(1)}" height="${(m.t + ih - sy(b.count)).toFixed(1)}" style="fill:${C.indigo};opacity:0.5"/>`;
  });

  niceTicks(x0, x1, 5).forEach((v) => {
    const x = sx(v);
    s += `<text class="chart-tick" x="${x.toFixed(1)}" y="${m.t + ih + 17}" text-anchor="middle">${esc(o.xFmt(v))}</text>`;
  });
  s += `<line class="chart-axis" x1="${m.l}" y1="${m.t + ih}" x2="${m.l + iw}" y2="${m.t + ih}"/>`;

  (o.markers || []).forEach((mk, i) => {
    const x = sx(mk.x);
    if (x < m.l || x > m.l + iw) return;
    const col = mk.color || C.ink;
    s += `<line x1="${x.toFixed(1)}" y1="${m.t - 8}" x2="${x.toFixed(1)}" y2="${m.t + ih}" style="stroke:${col}" stroke-width="1" stroke-dasharray="3 3"/>`;
    const anchor = x > m.l + iw - 100 ? "end" : "start";
    s += `<text class="chart-value" x="${(x + (anchor === "end" ? -5 : 5)).toFixed(1)}" y="${m.t - 10 + i * 0}" text-anchor="${anchor}" style="fill:${col}">${esc(mk.label)}</text>`;
  });

  if (o.xLabel) {
    s += `<text class="chart-label" x="${m.l + iw / 2}" y="${h - 4}" text-anchor="middle">${esc(o.xLabel)}</text>`;
  }
  return s + "</svg>";
}

/* ------------------------------------------------------ horizontal compare */

function barCompare(o) {
  const w = o.width || 680;
  const labelW = 210;
  const rowH = 52;
  const m = { t: 10, r: 110, b: o.xLabel ? 26 : 10, l: labelW };
  const h = m.t + o.items.length * rowH + m.b;
  const iw = w - m.l - m.r;

  const useLog = !!o.log;
  const vals = o.items.map((it) => it.value);
  const max = Math.max(...vals);
  const min = Math.min(...vals.filter((v) => v > 0));
  const lw = (v) => {
    if (v <= 0) return 0;
    if (!useLog) return (v / max) * iw;
    const lo = Math.log10(min) - 0.5;
    const hi = Math.log10(max);
    return Math.max(2, ((Math.log10(v) - lo) / (hi - lo)) * iw);
  };

  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.aria || "comparison")}">`;
  o.items.forEach((it, i) => {
    const y = m.t + i * rowH;
    const bw = lw(it.value);
    s += `<rect x="${m.l}" y="${y + 10}" width="${bw.toFixed(1)}" height="20" rx="1" style="fill:${it.color || C.indigo}"/>`;
    s += `<text class="chart-label" x="${labelW - 12}" y="${y + 20}" text-anchor="end" style="fill:${C.ink}">${esc(it.label)}</text>`;
    if (it.sub) {
      s += `<text class="chart-value" x="${labelW - 12}" y="${y + 34}" text-anchor="end">${esc(it.sub)}</text>`;
    }
    s += `<text class="chart-value" x="${(m.l + bw + 8).toFixed(1)}" y="${y + 24}" text-anchor="start" style="fill:${it.color || C.ink2}">${esc(o.fmt(it.value))}</text>`;
  });
  if (o.xLabel) {
    s += `<text class="chart-label" x="${m.l + iw / 2}" y="${h - 4}" text-anchor="middle">${esc(o.xLabel)}</text>`;
  }
  return s + "</svg>";
}

/* ------------------------------------------------------- stacked single bar */

function stackedBar(o) {
  const w = o.width || 680;
  const h = 86;
  const total = o.parts.reduce((a, p) => a + p.value, 0) || 1;
  let x = 0;
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.aria || "composition")}">`;
  o.parts.forEach((p) => {
    const pw = (p.value / total) * w;
    s += `<rect x="${x.toFixed(1)}" y="14" width="${Math.max(0, pw - 1).toFixed(1)}" height="26" style="fill:${p.color}"/>`;
    if (pw > 58) {
      s += `<text class="chart-value" x="${(x + 6).toFixed(1)}" y="${56}" text-anchor="start" style="fill:${p.color}">${esc(o.fmt(p.value))}</text>`;
      s += `<text class="chart-value" x="${(x + 6).toFixed(1)}" y="${70}" text-anchor="start">${esc((p.value / total * 100).toFixed(0))}%</text>`;
    }
    x += pw;
  });
  return s + "</svg>";
}

window.CHARTS = { lineChart, tornadoChart, histogram, barCompare, stackedBar, C };

})();
