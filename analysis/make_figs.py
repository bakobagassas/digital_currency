import csv, os, sys, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

# Two renderings of the same eight charts. "deck" uses the Canva palette on its
# dark green; "light" uses the website's editorial tokens on white. The light
# pair #2f7fb5 / #c43d2f passes all six checks of the dataviz validator against
# a #ffffff surface, and every bar also carries a direct value label, so colour
# is never the only encoding.
MODE = sys.argv[1] if len(sys.argv) > 1 else "deck"
if MODE == "light":
    BG="#ffffff"; GREEN="#2f7fb5"; GOLD="#c43d2f"; INK="#1a1a1a"; MUTE="#6e6e6e"
    OUT="figures/light"
else:
    BG="#002f19"; GREEN="#2dcd84"; GOLD="#ffd166"; INK="#ffffff"; MUTE="#9fd4b8"
    OUT="figures"
os.makedirs(OUT, exist_ok=True)
plt.rcParams.update({"font.family":"DejaVu Sans","text.color":INK,
    "axes.labelcolor":INK,"xtick.color":INK,"ytick.color":INK,"axes.edgecolor":MUTE})

def style(ax):
    ax.set_facecolor("none")
    for s in ("top","right"): ax.spines[s].set_visible(False)
    for s in ("left","bottom"): ax.spines[s].set_color(MUTE); ax.spines[s].set_linewidth(0.8)
    ax.tick_params(length=0)

def barchart(fname, labels, values, title, subtitle, note, unit="%", highlight="Niger"):
    order=sorted(range(len(values)), key=lambda i: values[i])
    labels=[labels[i] for i in order]; values=[values[i] for i in order]
    fig,ax=plt.subplots(figsize=(10,5.4), dpi=200)
    fig.patch.set_facecolor(BG)
    cols=[GOLD if l==highlight else GREEN for l in labels]
    bars=ax.barh(labels, values, color=cols, height=0.62)
    for b,v in zip(bars,values):
        ax.text(b.get_width()+max(values)*0.015, b.get_y()+b.get_height()/2,
                f"{v:.1f}{unit}", va="center", ha="left", fontsize=11,
                color=INK, fontweight="bold")
    ax.set_xlim(0, max(values)*1.18)
    ax.set_xticks([]); style(ax)
    ax.tick_params(axis="y", labelsize=12)
    fig.text(0.055, 0.945, title, fontsize=18, fontweight="bold", color=(INK if MODE=="light" else GREEN), ha="left", va="top")
    fig.text(0.055, 0.875, subtitle, fontsize=11, color=INK, ha="left", va="top")
    fig.text(0.055, 0.105, note, fontsize=8.5, color=MUTE, ha="left", va="top")
    fig.subplots_adjust(left=0.22, right=0.97, top=0.78, bottom=0.21)
    fig.savefig(f"{OUT}/{fname}", facecolor=BG); plt.close(fig)
    print("wrote "+OUT+"/"+fname)

def linechart(fname, years, values, title, subtitle, note, ylab, fmt=lambda v:f"{v:,.0f}"):
    fig,ax=plt.subplots(figsize=(10,5.4), dpi=200)
    fig.patch.set_facecolor(BG)
    ax.plot(years, values, color=GREEN, linewidth=2.5, marker="o", markersize=8,
            markerfacecolor=GREEN, markeredgecolor=BG, markeredgewidth=2)
    for x,y in zip(years,values):
        ax.annotate(fmt(y), (x,y), textcoords="offset points", xytext=(0,12),
                    ha="center", fontsize=9.5, color=INK, fontweight="bold")
    ax.grid(axis="y", color=MUTE, alpha=0.18, linewidth=0.8); ax.set_axisbelow(True)
    style(ax)
    ax.set_xticks(years); ax.tick_params(labelsize=11)
    ax.set_ylabel(ylab, fontsize=11); ax.set_ylim(0, max(values)*1.22)
    fig.text(0.055, 0.945, title, fontsize=18, fontweight="bold", color=(INK if MODE=="light" else GREEN), ha="left", va="top")
    fig.text(0.055, 0.875, subtitle, fontsize=11, color=INK, ha="left", va="top")
    fig.text(0.055, 0.105, note, fontsize=8.5, color=MUTE, ha="left", va="top")
    fig.subplots_adjust(left=0.14, right=0.97, top=0.78, bottom=0.21)
    fig.savefig(f"{OUT}/{fname}", facecolor=BG); plt.close(fig)
    print("wrote "+OUT+"/"+fname)

# ---- Analysis A ----
elec_labels=["Senegal","Cote d'Ivoire","Togo","Benin","Mali","Guinea-Bissau","Burkina Faso","Niger"]
elec_vals=[82.9,72.9,61.1,59.0,49.5,43.7,34.0,21.3]
barchart("A1_electricity.png", elec_labels, elec_vals,
    "Access to electricity, 2024",
    "Share of population (%). All eight WAEMU states.",
    "Source: World Bank, Access to electricity (% of population), indicator EG.ELC.ACCS.ZS, 2024 values, accessed via TheGlobalEconomy.com.\nNote: Mali fell from 54.5% (2023) and Burkina Faso rose from 21.7%; such swings suggest methodology revisions, not real one-year change.")

fx={}
for r in csv.DictReader(open("data/raw/findex2025_waemu_tableB1.csv")):
    if r["has_account_pct"]: fx[r["country"]]=r
ks=list(fx.keys())
barchart("A2_internet.png", ks, [float(fx[k]["used_internet_past_3months_pct"]) for k in ks],
    "Used the internet in the past 3 months, 2024",
    "Share of adults 15+ (%). Guinea-Bissau not surveyed.",
    "Source: Global Findex Database 2025, Appendix B, Table B.1. Survey conducted over calendar 2024 by Gallup, adults 15+.")
barchart("A3_account.png", ks, [float(fx[k]["has_account_pct"]) for k in ks],
    "Account ownership, 2024",
    "Share of adults 15+ with an account at a bank or similar institution, or a mobile money account (%).",
    "Source: Global Findex Database 2025, Appendix B, Table B.1. Guinea-Bissau is not among the 139 economies surveyed.")
barchart("A4_mobile.png", ks, [float(fx[k]["owns_mobile_phone_pct"]) for k in ks],
    "Mobile phone ownership, 2024",
    "Share of adults 15+ (%). Owning a handset is the precondition for holding any mobile wallet, including a future e-CFA.",
    "Source: Global Findex Database 2025, Appendix B, Table B.1. Substituted for mobile money account ownership, which the report\npublishes only as a map (Map 2.1.2) without per-country figures.")

# ---- Analysis B ----
S=[(int(r["year"]),int(r["transactions_count"]),float(r["value_milliards_xof"]),
    int(r["accounts_opened"]),int(r["active_accounts"]),float(r["activity_rate_pct"]))
   for r in csv.DictReader(open("data/raw/bceao_emoney_series_2018_2024.csv"))]
yrs=[r[0] for r in S]
MM = ("Mobile money here is the BCEAO's 'monnaie electronique': privately issued wallets (Orange Money, Wave, MTN MoMo, Moov, bank\n"
      "wallets). It is not the e-CFA, which does not exist. ")
linechart("B1_volume.png", yrs, [r[1]/1e9 for r in S],
    "Mobile money transactions, volume",
    "Billions of transactions per year, WAEMU total. Counts how many payments were made.",
    MM+"Source: BCEAO, Rapport annuel sur l'evolution des services financiers\nnumeriques dans l'UEMOA, editions 2018-2022, 2023 and 2024 (Annex 3).",
    "Transactions (billions)", lambda v:f"{v:.1f}")
linechart("B2_value.png", yrs, [r[2]/1000 for r in S],
    "Mobile money transactions, value",
    "Trillions of CFA francs per year, WAEMU total. Sums how much money moved.",
    MM+"Source: BCEAO, same reports, Annex 3 'Valeur des transactions\n(milliards FCFA)', converted to trillions by dividing by 1,000.",
    "Value (trillion XOF)", lambda v:f"{v:.1f}")

# ---- Analysis C ----
C=[(r["country"],int(r["accounts_opened_2024"]),int(r["active_accounts_2024"]),float(r["active_rate_2024_pct"]))
   for r in csv.DictReader(open("data/raw/bceao_emoney_accounts_2023_2024.csv")) if r["country"]!="UEMOA"]
barchart("C1_active_rate.png",[c[0] for c in C],[c[3] for c in C],
    "Activity rate of mobile money accounts, end-2024",
    "Active accounts as a share of accounts ever opened (%).\nActive = at least one transaction in the last 90 days. WAEMU average 30.9%.",
    MM+"Source: BCEAO, Rapport annuel services financiers numeriques 2024,\nAnnexes 2 and 4. Country figures sum exactly to the published UEMOA totals of 248,710,918 accounts opened and 76,863,533 active.")
linechart("C2_activity_trend.png", yrs, [r[5] for r in S],
    "The activity rate is falling as the system grows",
    "Active mobile money accounts as a share of accounts ever opened, WAEMU total (%).",
    MM+"Source: BCEAO, same reports. Method check: this calculation reproduces\nthe BCEAO's own published taux d'activite of 37.77% (2018) and 41.58% (2022) exactly.",
    "Activity rate (%)", lambda v:f"{v:.1f}%")
