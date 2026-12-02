# -*- coding: utf-8 -*-
"""Writes the rebuilt e-CFA site: index, background, findings, conclusion,
method; patches the nav on costs and saving; merges new copy into i18n.js.

Run from the site root: python3 -I /home/claude/scripts/build_site.py
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from site_copy import COPY
from site_copy2 import COPY2
from site_copy3 import COPY3

ROOT = os.getcwd()
ALL = COPY + COPY2 + COPY3

# ---------------------------------------------------------------- shell

NAV = [
    ("index.html",      "home",       "nav.home"),
    ("background.html", "background", "nav.background"),
    ("findings.html",   "findings",   "nav.findings"),
    ("conclusion.html", "conclusion", "nav.conclusion"),
    ("costs.html",      "costs",      "nav.costs"),
    ("saving.html",     "saving",     "nav.saving"),
    ("method.html",     "method",     "nav.method"),
]

def nav(current):
    out = []
    for href, page, key in NAV:
        cur = ' aria-current="page"' if page == current else ""
        out.append(f'      <a href="{href}"{cur} data-i18n="{key}"></a>')
    return "\n".join(out)

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Does West Africa need a digital CFA franc?">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:locale" content="en">
<meta property="og:locale:alternate" content="fr">
<meta name="twitter:card" content="summary">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Public+Sans:wght@400;600;700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/styles.css">
</head>
<body data-page="{page}" data-title-key="{titlekey}">

<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="index.html">
      <span class="brand-mark" aria-hidden="true">eC</span>
      <span class="brand-name">e&#8209;CFA<em>&middot;</em>UEMOA</span>
    </a>
    <nav class="topnav" aria-label="Pages">
{nav}
    </nav>
    <div class="lang" role="group" aria-label="Language">
      <button data-lang="en" aria-pressed="true">EN</button>
      <button data-lang="fr" aria-pressed="false">FR</button>
    </div>
    <a class="cta" href="findings.html" data-i18n="nav.cta"></a>
  </div>
</header>
"""

FOOT = """
<footer>
  <div class="footer-inner">
    <span data-i18n="footer.course"></span>
    <span data-i18n="foot.author"></span>
    <span data-i18n="foot.updated"></span>
  </div>
</footer>

<script src="assets/i18n.js"></script>
<script src="assets/charts.js"></script>
<script src="assets/app.js"></script>
</body>
</html>
"""

def shell(page, titlekey, title, desc, body, current=None):
    return (HEAD.format(title=title, desc=desc, page=page, titlekey=titlekey,
                        nav=nav(current or page))
            + body + FOOT)

def p(key, cls=None):
    c = f' class="{cls}"' if cls else ""
    return f'<p{c} data-i18n="{key}"></p>'

def h(n, key, cls=None, style=None):
    c = f' class="{cls}"' if cls else ""
    s = f' style="{style}"' if style else ""
    return f'<h{n}{c}{s} data-i18n="{key}"></h{n}>'

# ------------------------------------------------------------- findings

CHARTS = {
    "a": [("a1", "A1_electricity.png"), ("a2", "A2_internet.png"),
          ("a3", "A3_account.png"),     ("a4", "A4_mobile.png")],
    "b": [("b1", "B1_volume.png"),      ("b2", "B2_value.png")],
    "c": [("c1", "C1_active_rate.png"), ("c2", "C2_activity_trend.png")],
}

ALT = {
 "A1_electricity.png": "Bar chart: access to electricity in 2024 across the eight WAEMU states, from Niger at 21.3 per cent to Senegal at 82.9 per cent.",
 "A2_internet.png": "Bar chart: share of adults aged 15 and over who used the internet in the past three months, 2024, from Niger at 16 per cent to Senegal at 70 per cent. Guinea-Bissau not surveyed.",
 "A3_account.png": "Bar chart: account ownership among adults aged 15 and over, 2024, from Niger at 15 per cent to Senegal at 76 per cent. Guinea-Bissau not surveyed.",
 "A4_mobile.png": "Bar chart: mobile phone ownership among adults aged 15 and over, 2024, from Niger at 54 per cent to Cote d&#39;Ivoire at 89 per cent. Guinea-Bissau not surveyed.",
 "B1_volume.png": "Line chart: mobile money transaction volume across WAEMU rising from 1.9 billion in 2018 to 11.9 billion in 2024.",
 "B2_value.png": "Line chart: mobile money transaction value across WAEMU rising from 23.5 trillion CFA francs in 2018 to 160.4 trillion in 2024.",
 "C1_active_rate.png": "Bar chart: activity rate of mobile money accounts at end-2024 by country, from Niger at 4.5 per cent to Guinea-Bissau at 68.0 per cent, against a union average of 30.9 per cent.",
 "C2_activity_trend.png": "Line chart: the WAEMU mobile money activity rate peaking at 45.4 per cent in 2020 and falling to 30.9 per cent in 2024.",
}


def chartblock(pfx, png):
    rows = "".join(
        f'\n          <dt data-i18n="fn.label.{lbl}"></dt>'
        f'\n          <dd data-i18n="fn.{pfx}.{sfx}"></dd>'
        for lbl, sfx in [("measures", "m"), ("units", "u"), ("year", "y"),
                         ("calc", "c"), ("reading", "r"),
                         ("source", "s"), ("limits", "l")])
    return f"""
      <figure class="chartfig">
        <img src="figures/light/{png}" alt="{ALT[png]}" loading="lazy" width="2000" height="1080">
        <figcaption>
          {h(3, f'fn.{pfx}.h')}
          <dl class="chartmeta">{rows}
          </dl>
        </figcaption>
      </figure>
"""

def findings_page():
    panels = []
    for key, tabkey in [("a", "fn.tab1"), ("b", "fn.tab2"), ("c", "fn.tab3")]:
        figs = "".join(chartblock(pfx, png) for pfx, png in CHARTS[key])
        panels.append(f"""
    <section class="panel" id="analysis-{key}">
      <div class="wrap">
        {h(2, f'fn.{key}.h', style='margin-top:0')}
        {p(f'fn.{key}.p')}
      </div>
      <div class="wrap-wide">{figs}      </div>
      <div class="wrap">
        <p class="note is-accent" data-i18n="fn.mm.note"></p>
      </div>
    </section>""")

    body = f"""<noscript><p class="note is-accent" style="margin:20px 32px">The written argument, the charts and every source note on this page are plain HTML and work without JavaScript. The language switch and the fee calculator do not.</p></noscript>

<div class="shell">
  <aside class="rail">
    <p class="rail-title" data-i18n="rail.sections"></p>
    <button data-panel="analysis-a" data-i18n="fn.tab1"></button>
    <button data-panel="analysis-b" data-i18n="fn.tab2"></button>
    <button data-panel="analysis-c" data-i18n="fn.tab3"></button>
  </aside>
  <main>
  <div class="wrap-wide">
    {p('fn.kicker', 'kicker')}
    {h(1, 'fn.h1')}
    {p('fn.standfirst', 'standfirst')}
{''.join(panels)}
  </div>
  </main>
</div>
"""
    return shell("findings", "nav.findings",
                 "Three analyses, eight charts — e-CFA evidence",
                 "Readiness across the eight WAEMU states, mobile money growth 2018-2024, and the falling activity rate. Every figure published, dated and sourced.",
                 body)

# ----------------------------------------------------------- background

def bg_page():
    t1 = f"""
    <section class="panel" id="what-it-is">
      <div class="wrap">
        {h(2, 'bg.t1.h', style='margin-top:0')}
        {p('bg.t1.p')}
      </div>
      <div class="wrap-wide">
        <table>
          <thead><tr>
            <th data-i18n="bg.t1.th.instr"></th>
            <th data-i18n="bg.t1.th.liab"></th>
            <th data-i18n="bg.t1.th.bank"></th>
            <th data-i18n="bg.t1.th.risk"></th>
          </tr></thead>
          <tbody>
            <tr><td data-i18n="bg.t1.r1"></td><td data-i18n="bg.t1.cb"></td><td data-i18n="bg.t1.no"></td><td data-i18n="bg.t1.none"></td></tr>
            <tr><td data-i18n="bg.t1.r2"></td><td data-i18n="bg.t1.commb"></td><td data-i18n="bg.t1.yes"></td><td data-i18n="bg.t1.fail"></td></tr>
            <tr><td data-i18n="bg.t1.r3"></td><td data-i18n="bg.t1.issuer"></td><td data-i18n="bg.t1.no"></td><td data-i18n="bg.t1.float"></td></tr>
            <tr><td data-i18n="bg.t1.r4"></td><td data-i18n="bg.t1.cb"></td><td data-i18n="bg.t1.no"></td><td data-i18n="bg.t1.none"></td></tr>
          </tbody>
        </table>
      </div>
      <div class="wrap">
        {p('bg.t1.retail', 'small muted')}
        <p class="note is-accent" data-i18n="bg.t1.punch"></p>
        {p('bg.t1.punch2')}
        <div class="card card-soft">
          {h(3, 'bg.t1.crypto.h', style='margin-top:0')}
          {p('bg.t1.crypto.p')}
        </div>
        {p('bg.t1.src', 'small muted')}
      </div>
    </section>"""

    cases = "".join(
        f'<tr><td data-i18n="bg.t2.{k}"></td><td>{w}</td><td data-i18n="bg.t2.{k}.v"></td></tr>'
        for k, w in [("bs", "Oct 2020"), ("ec", "Mar 2021"), ("ng", "Oct 2021"),
                     ("jm", "Jul 2022"), ("ec2", "2014")])
    eccu = "".join(
        f'<tr><td data-i18n="bg.t2.{k}"></td><td data-i18n="bg.t2.{k}.v"></td></tr>'
        for k in ["e1", "e2", "e3", "e4"])
    t2 = f"""
    <section class="panel" id="record">
      <div class="wrap">
        {h(2, 'bg.t2.h', style='margin-top:0')}
        {p('bg.t2.p')}
      </div>
      <div class="wrap-wide">
        <table>
          <thead><tr>
            <th data-i18n="bg.t2.th.name"></th>
            <th data-i18n="bg.t2.th.when"></th>
            <th data-i18n="bg.t2.th.where"></th>
          </tr></thead>
          <tbody>{cases}</tbody>
        </table>
      </div>
      <div class="wrap">
        <p class="note is-accent" data-i18n="bg.t2.punch"></p>
        {h(2, 'bg.t2.eccu.h')}
        {p('bg.t2.eccu.p')}
      </div>
      <div class="wrap-wide">
        <table>
          <thead><tr><th>When</th><th>What happened</th></tr></thead>
          <tbody>{eccu}</tbody>
        </table>
      </div>
      <div class="wrap">
        <p class="note is-accent" data-i18n="bg.t2.eccu.punch"></p>
        <div class="card card-soft">{p('bg.t2.eccu.fair')}</div>
        {p('bg.t2.src', 'small muted')}
      </div>
    </section>"""

    claims = "".join(
        f'<tr><td data-i18n="bg.t3.c{i}"></td><td data-i18n="bg.t3.c{i}.v"></td></tr>'
        for i in range(1, 6))
    t3 = f"""
    <section class="panel" id="benefits">
      <div class="wrap">
        {h(2, 'bg.t3.h', style='margin-top:0')}
        {p('bg.t3.p')}
      </div>
      <div class="wrap-wide">
        <table>
          <thead><tr>
            <th data-i18n="bg.t3.th.claim"></th>
            <th data-i18n="bg.t3.th.ev"></th>
          </tr></thead>
          <tbody>{claims}</tbody>
        </table>
      </div>
      <div class="wrap">
        <p class="note is-accent" data-i18n="bg.t3.punch"></p>
        <div class="card">
          {h(3, 'bg.t3.honest.h', style='margin-top:0')}
          {p('bg.t3.honest.p')}
        </div>
        <div class="card">
          {h(3, 'bg.t3.strongest.h', style='margin-top:0')}
          {p('bg.t3.strongest.p')}
        </div>
      </div>
    </section>"""

    risks = "".join(
        f'<tr><td data-i18n="bg.t4.r{i}"></td><td data-i18n="bg.t4.r{i}.w"></td><td data-i18n="bg.t4.r{i}.s"></td></tr>'
        for i in range(1, 7))
    t4 = f"""
    <section class="panel" id="risks">
      <div class="wrap">
        {h(2, 'bg.t4.h', style='margin-top:0')}
        <p class="note is-accent" data-i18n="bg.t4.p"></p>
      </div>
      <div class="wrap-wide">
        <table>
          <thead><tr>
            <th data-i18n="bg.t4.th.risk"></th>
            <th data-i18n="bg.t4.th.why"></th>
            <th data-i18n="bg.t4.th.safe"></th>
          </tr></thead>
          <tbody>{risks}</tbody>
        </table>
      </div>
      <div class="wrap">
        <p class="note is-accent" data-i18n="bg.t4.punch"></p>
        {p('bg.t4.punch2')}
        <div class="card card-soft">
          {h(3, 'bg.t4.proc.h', style='margin-top:0')}
          {p('bg.t4.proc.p')}
        </div>
        {p('bg.t4.src', 'small muted')}
      </div>
    </section>"""

    body = f"""<noscript><p class="note is-accent" style="margin:20px 32px">The written argument and every source note on this page are plain HTML and work without JavaScript. The language switch does not.</p></noscript>

<div class="shell">
  <aside class="rail">
    <p class="rail-title" data-i18n="rail.sections"></p>
    <button data-panel="what-it-is" data-i18n="bg.tab1"></button>
    <button data-panel="record" data-i18n="bg.tab2"></button>
    <button data-panel="benefits" data-i18n="bg.tab3"></button>
    <button data-panel="risks" data-i18n="bg.tab4"></button>
  </aside>
  <main>
  <div class="wrap-wide">
    {p('bg.kicker', 'kicker')}
    {h(1, 'bg.h1')}
    {p('bg.standfirst', 'standfirst')}
{t1}{t2}{t3}{t4}
  </div>
  </main>
</div>
"""
    return shell("background", "nav.background",
                 "What a CBDC is, and what it is not",
                 "Cash, deposits, mobile money and a retail CBDC side by side; the five countries that launched one; the benefits claimed for an e-CFA and the answer to each.",
                 body)

# ----------------------------------------------------------- conclusion

def conclusion_page():
    opts = "".join(
        f'<tr><td data-i18n="cn.o{i}"></td><td data-i18n="cn.o{i}.v"></td></tr>'
        for i in range(1, 4))
    conds = "".join(f'<li data-i18n="cn.cond{i}"></li>' for i in range(1, 4))
    meas = "".join(f'<li data-i18n="cn.m{i}"></li>' for i in range(1, 5))
    body = f"""<noscript><p class="note is-accent" style="margin:20px 32px">This page is plain HTML and works without JavaScript. The language switch does not.</p></noscript>

<main>
  <div class="wrap">
    {p('cn.kicker', 'kicker')}
    {h(1, 'cn.h1')}
    {p('cn.standfirst', 'standfirst')}
  </div>

  <div class="wrap-wide">
    <table>
      <thead><tr>
        <th data-i18n="cn.th.choice"></th>
        <th data-i18n="cn.th.verdict"></th>
      </tr></thead>
      <tbody>{opts}</tbody>
    </table>
  </div>

  <div class="wrap">
    <p class="note is-accent" data-i18n="cn.rec"></p>

    <div class="card">
      {h(2, 'cn.cond.h', style='margin-top:0')}
      <ol>{conds}</ol>
    </div>

    {h(2, 'cn.measures.h')}
    <ol>{meas}</ol>

    <div class="card card-soft">{p('cn.frame')}</div>

    {h(2, 'cn.limits.h')}
    {p('cn.limits.p')}

    <p><a class="btn" href="findings.html" data-i18n="idx.door2.go"></a></p>
  </div>
</main>
"""
    return shell("conclusion", "nav.conclusion",
                 "Conclusion and policy recommendations for the BCEAO",
                 "Three policy options, a verdict on each, and the three conditions under which a retail e-CFA would become justified.",
                 body)

# --------------------------------------------------------------- method

def method_page():
    rows = "".join(
        f'<tr><td>{L}</td><td data-i18n="mt.t1.{k}"></td><td data-i18n="mt.t1.{k}.s"></td></tr>'
        for L, k in [("A", "a"), ("B", "b"), ("C", "c")])
    rules = "".join(f'<li data-i18n="mt.t2.r{i}"></li>' for i in range(1, 8))
    gaps = "".join(f'<li data-i18n="mt.t3.g{i}"></li>' for i in range(1, 7))
    dls = "".join(
        f'<a href="{href}" download>{"<span data-i18n=\"mt.t4.dl%d\"></span>" % i}<span>{ext}</span></a>'
        for i, (href, ext) in enumerate(
            [("data/raw/findex2025_waemu_tableB1.csv", "CSV"),
             ("data/raw/bceao_emoney_series_2018_2024.csv", "CSV"),
             ("data/raw/bceao_emoney_accounts_2023_2024.csv", "CSV"),
             ("analysis/make_figs.py", "PY")], start=1))
    body = f"""<noscript><p class="note is-accent" style="margin:20px 32px">The method, the checks, the disclosed gaps and the download links on this page are plain HTML and work without JavaScript. The language switch does not.</p></noscript>

<div class="shell">
  <aside class="rail">
    <p class="rail-title" data-i18n="rail.sections"></p>
    <button data-panel="analyses" data-i18n="mt.tab1"></button>
    <button data-panel="checks" data-i18n="mt.tab2"></button>
    <button data-panel="gaps" data-i18n="mt.tab3"></button>
    <button data-panel="sources" data-i18n="mt.tab4"></button>
  </aside>
  <main>
  <div class="wrap-wide">
    {p('mt.kicker', 'kicker')}
    {h(1, 'mt.h1')}
    {p('mt.standfirst', 'standfirst')}

    <section class="panel" id="analyses">
      <div class="wrap">{h(2, 'mt.t1.h', style='margin-top:0')}</div>
      <div class="wrap-wide">
        <table>
          <thead><tr>
            <th data-i18n="mt.t1.th.n"></th>
            <th data-i18n="mt.t1.th.q"></th>
            <th data-i18n="mt.t1.th.s"></th>
          </tr></thead>
          <tbody>{rows}</tbody>
        </table>
      </div>
      <div class="wrap">{p('mt.t1.p')}</div>
    </section>

    <section class="panel" id="checks">
      <div class="wrap">
        {h(2, 'mt.t2.h', style='margin-top:0')}
        <ol>
          <li data-i18n="mt.t2.c1"></li>
          <li data-i18n="mt.t2.c2"></li>
        </ol>
        <div class="card">
          {h(3, 'mt.t2.niger.h', style='margin-top:0')}
          {p('mt.t2.niger.p')}
        </div>
        {h(2, 'mt.t2.rules.h')}
        <ul>{rules}</ul>
      </div>
    </section>

    <section class="panel" id="gaps">
      <div class="wrap">
        {h(2, 'mt.t3.h', style='margin-top:0')}
        <ul>{gaps}</ul>
      </div>
    </section>

    <section class="panel" id="sources">
      <div class="wrap">
        {h(2, 'mt.t4.dl.h', style='margin-top:0')}
        {p('mt.t4.dl.p')}
        <div class="downloads">{dls}</div>

        {h(2, 'mt.t4.h')}
        <ul class="srclist">
          <li>BCEAO, <em>Rapport annuel sur l'&eacute;volution des services financiers num&eacute;riques dans l'UEMOA</em>, editions covering 2018&ndash;2022, 2023 and 2024. Annexes 2, 3 and 4.</li>
          <li>BCEAO, communiqu&eacute; of 2 October 2026 (PI-SPI fee schedule and compulsory routing from 2 November 2026).</li>
          <li>BCEAO, official launch of PI-SPI, Dakar, 30 September 2025.</li>
          <li>Klapper, L., Singer, D., Starita, L. and Norris, A. (2025), <em>The Global Findex Database 2025</em>. World Bank. Appendix B, Table B.1.</li>
          <li>World Bank, <em>Access to electricity (% of population)</em>, indicator EG.ELC.ACCS.ZS, 2024 values.</li>
          <li>Commission Bancaire de l'UMOA, <em>Rapport annuel 2025</em> (deposits as a share of banking resources).</li>
          <li>Ree, J. (2023), <em>Nigeria&rsquo;s eNaira, One Year After</em>, IMF Working Paper WP/23/104.</li>
          <li>Central Bank of The Bahamas, <em>Annual Report 2025</em> (Sand Dollar).</li>
          <li>Bank of Jamaica, <em>Annual Report 2025</em> (JAM-DEX).</li>
          <li>ECCB, Monetary Council communiqu&eacute;s, 107th (DCash closure effective 12 January 2024) and 112th (13 February 2026); ECCB statement on the January 2022 outage.</li>
          <li>Dianda, I., Thiombiano, N. and Okey, M. (2025), on electronic money and financial inclusion in the region.</li>
          <li>Mishkin, F. S. (2022), <em>The Economics of Money, Banking and Financial Markets</em>, Chapter 3.</li>
        </ul>
      </div>
    </section>
  </div>
  </main>
</div>
"""
    return shell("methoddoc", "nav.method",
                 "Method: how these numbers were produced and checked",
                 "Three analyses, three published sources, no simulation. The checks run, the rules held to, the gaps disclosed, and the data to download.",
                 body, current="method")

# ---------------------------------------------------------------- index

def index_page():
    doors = "".join(f"""
      <a class="door" href="{href}">
        <span class="num" data-i18n="idx.door{i}.num"></span>
        {h(2, f'idx.door{i}.h')}
        {p(f'idx.door{i}.p')}
        <span class="go" data-i18n="idx.door{i}.go"></span>
      </a>"""
      for i, href in [(1, "background.html"), (2, "findings.html"),
                      (3, "costs.html"), (4, "conclusion.html")])
    stats = "".join(f"""
        <div class="statbox stat">
          <p class="value" id="s{i}">&mdash;</p>
          <p class="label" data-i18n="idx.s{i}"></p>
        </div>""" for i in range(1, 5))
    body = f"""<noscript><p class="note is-accent" style="margin:20px 32px">The written argument, the charts and every source note on this site are plain HTML and work without JavaScript. The four PI-SPI figures below, the language switch and the fee calculator do not.</p></noscript>

<main>
  <div class="wrap">
    {p('idx.kicker', 'kicker')}
    {h(1, 'idx.h1')}
    {p('idx.standfirst', 'standfirst')}

    <div class="card">
      {h(2, 'idx.finding.h', style='margin-top:0')}
      {p('idx.finding.p')}
    </div>
  </div>

  <div class="wrap-wide">
    <div class="grid doors">{doors}
    </div>
  </div>

  <div class="wrap">
    {h(2, 'idx.stats.h')}
    {p('idx.stats.p')}
  </div>
  <div class="wrap-wide">
    <div class="grid g3">{stats}
    </div>
  </div>

  <div class="wrap">
    {h(2, 'idx.terms.h')}
    {p('idx.terms.p')}

    {h(2, 'idx.map.h')}
    {p('idx.map.p')}
  </div>
  <div class="wrap-wide">
    <svg class="mapsvg" viewBox="0 0 920 470" role="img"
         aria-label="Schematic layout of the eight WAEMU member states: Mali and Niger to the north, Senegal and Guinea-Bissau to the west, Burkina Faso in the centre, and Cote d'Ivoire, Togo and Benin to the south.">
      <title>The eight WAEMU member states, placed schematically</title>
      <rect class="map-union" x="14" y="24" width="892" height="422" rx="18"/>
      <text class="map-title" x="34" y="18">WAEMU / UEMOA &mdash; eight states, one currency, one central bank</text>
      <g class="map-c">
        <g><rect x="300" y="60"  width="150" height="54" rx="8"/><text x="375" y="93">Mali</text></g>
        <g><rect x="700" y="60"  width="150" height="54" rx="8"/><text x="775" y="93">Niger</text></g>
        <g><rect x="40"  y="175" width="150" height="54" rx="8"/><text x="115" y="208">Senegal</text></g>
        <g><rect x="480" y="175" width="180" height="54" rx="8"/><text x="570" y="208">Burkina Faso</text></g>
        <g><rect x="40"  y="270" width="190" height="54" rx="8"/><text x="135" y="303">Guinea-Bissau</text></g>
        <g><rect x="500" y="270" width="110" height="54" rx="8"/><text x="555" y="303">Togo</text></g>
        <g><rect x="645" y="270" width="110" height="54" rx="8"/><text x="700" y="303">Benin</text></g>
        <g><rect x="270" y="340" width="190" height="54" rx="8"/><text x="365" y="373">C&#244;te d&#8217;Ivoire</text></g>
      </g>
      <text class="map-note" x="34" y="432">North is up and west is left: each state sits north, south, east or west of the others as it does in reality.</text>
    </svg>
  </div>
  <div class="wrap">
    {p('idx.map.cap', 'small muted')}
  </div>
</main>
"""
    return shell("home", "nav.home",
                 "Does West Africa need a digital CFA franc?",
                 "Whether a capped retail e-CFA would add anything beyond the payment systems the BCEAO has already built, argued from three published datasets.",
                 body)

# ------------------------------------------------------------- i18n.js

def patch_i18n():
    path = os.path.join(ROOT, "assets", "i18n.js")
    src = open(path, encoding="utf-8").read()

    # Drop keys for the removed policy lab, and the method keys that are being
    # replaced wholesale. Keys live one per line in this file.
    def drop(block):
        keep = []
        for line in block.split("\n"):
            if re.match(r'\s*"(?:lab|method)\.[^"]+"\s*:', line):
                continue
            if "rebuilt pages, December 2026" in line or "pages reconstruites" in line:
                continue
            keep.append(line)
        return "\n".join(keep)

    new = {k: (en, fr) for k, en, fr in ALL}

    def emit(lang):
        idx = 1 if lang == "en" else 2
        out = []
        for k, en, fr in ALL:
            v = (en, fr)[idx - 1]
            out.append('    %s: %s,' % (json.dumps(k), json.dumps(v, ensure_ascii=False)))
        return "\n".join(out)

    lines = src.split("\n")
    en_at = next(i for i, l in enumerate(lines) if l == "  en: {")
    fr_at = next(i for i, l in enumerate(lines) if l == "  fr: {")
    en_end = next(i for i in range(en_at, fr_at) if lines[i] == "  },")
    fr_end = next(i for i in range(fr_at, len(lines)) if lines[i] == "  },")

    en_body = drop("\n".join(lines[en_at + 1:en_end]))
    fr_body = drop("\n".join(lines[fr_at + 1:fr_end]))

    # Existing keys that the new copy redefines must not appear twice.
    def dedupe(block):
        keep = []
        for line in block.split("\n"):
            m = re.match(r'\s*"([^"]+)"\s*:', line)
            if m and m.group(1) in new:
                continue
            keep.append(line)
        return "\n".join(keep)

    en_body = dedupe(en_body)
    fr_body = dedupe(fr_body)

    rebuilt = (
        "\n".join(lines[:en_at + 1]) + "\n"
        + "    /* --- rebuilt pages, December 2026 --- */\n" + emit("en") + "\n\n"
        + en_body + "\n"
        + "\n".join(lines[en_end:fr_at + 1]) + "\n"
        + "    /* --- pages reconstruites, decembre 2026 --- */\n" + emit("fr") + "\n\n"
        + fr_body + "\n"
        + "\n".join(lines[fr_end:])
    )
    open(path, "w", encoding="utf-8").write(rebuilt)
    return len(ALL)

# ----------------------------------------------------------------- run

def patch_existing_nav():
    for fn, page in [("costs.html", "costs"), ("saving.html", "saving")]:
        path = os.path.join(ROOT, fn)
        s = open(path, encoding="utf-8").read()
        s = re.sub(r'<nav class="topnav" aria-label="Pages">.*?</nav>',
                   '<nav class="topnav" aria-label="Pages">\n'
                   + nav(page) + '\n    </nav>', s, flags=re.S)
        s = s.replace('<a class="cta" href="lab.html" data-i18n="nav.cta">Open the policy lab</a>',
                      '<a class="cta" href="findings.html" data-i18n="nav.cta"></a>')
        s = re.sub(r'<span data-i18n="footer\.author"></span>\s*<span data-i18n="footer\.disclaimer"></span>',
                   '<span data-i18n="foot.author"></span>\n    <span data-i18n="foot.updated"></span>', s)
        open(path, "w", encoding="utf-8").write(s)

def main():
    for fn, html in [("index.html", index_page()),
                     ("background.html", bg_page()),
                     ("findings.html", findings_page()),
                     ("conclusion.html", conclusion_page()),
                     ("method.html", method_page())]:
        open(os.path.join(ROOT, fn), "w", encoding="utf-8").write(html)
        print("wrote", fn)
    patch_existing_nav()
    print("patched nav on costs.html, saving.html")
    print("i18n keys merged:", patch_i18n())

main()
