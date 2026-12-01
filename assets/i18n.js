/* ==========================================================================
   Bilingual copy. English is primary; French is the working language of all
   eight WAEMU member states, so the public-facing half needs it.

   Mechanism: any element with data-i18n="key" gets its textContent replaced.
   data-i18n-html="key" allows inline markup. data-i18n-ph="key" sets a
   placeholder. Choice persists in localStorage and can be forced with ?lang=fr.
   ========================================================================== */

(function () {

const STRINGS = {
  en: {
    "site.title": "The cost of paying in West Africa",
    "nav.home": "home",
    "nav.costs": "your costs",
    "nav.saving": "saving",
    "nav.lab": "policy lab",
    "nav.method": "method",
    "lang.label": "Language",
    "footer.course": "ECO 332 Money and Banking · Fall 2026",
    "footer.author": "Saratou Bako Bagassa",
    "footer.disclaimer": "Student work. Not financial advice and not a BCEAO publication.",

    /* ---------------------------------------------------------- landing */
    "idx.kicker": "Policy project · WAEMU",
    "idx.h1": "What does it cost to move money in West Africa, and would a digital franc make it cheaper?",
    "idx.standfirst": "On 2 November 2026 the BCEAO made its instant payment rail compulsory and put a price on it. This project asks what that costs a household, and whether a retail central bank digital currency would do better than simply changing the price.",
    "idx.door1.num": "Door one · for anyone who sends money",
    "idx.door1.h": "What your transfers cost",
    "idx.door1.p": "Work out what you pay in fees under the rules that took effect on 2 November, and the cheapest lawful way to send the same money.",
    "idx.door1.go": "Work out my cost →",
    "idx.door2.num": "Door two · for the policy question",
    "idx.door2.h": "Should the BCEAO issue an e-CFA?",
    "idx.door2.p": "Move the holding cap and the adoption rate. Watch bank-funding risk and financial inclusion move together, and see what a pilot would have to deliver to pay for itself.",
    "idx.door2.go": "Open the policy lab →",
    "idx.bridge.h": "Why both doors are on one site",
    "idx.bridge.p": "The two halves share a single number. What the calculator says a household pays in fees is the benefit an e-CFA would have to deliver, so the left door supplies the parameter the right door argues about. A policy model whose benefit side is invented is not worth much; this one is measured on the same page.",
    "idx.ctx.h": "What changed on 2 November 2026",
    "idx.ctx.p": "PI-SPI, the BCEAO's interoperable instant payment platform, launched on 30 September 2025. As of 30 September 2026 it had 175 authorised participants, and the BCEAO reports more than 38 million people with access. From 2 November all interoperable electronic money transactions inside WAEMU must be routed through it, and the free-transfer promise was narrowed to a daily threshold.",
    "idx.stat1.label": "Authorised participants",
    "idx.stat1.sub": "Up from 80 in June 2026",
    "idx.stat2.label": "People with access",
    "idx.stat2.sub": "Access, not verified active use",
    "idx.stat3.label": "Free each day",
    "idx.stat3.sub": "Cumulative, per participant",
    "idx.stat4.label": "Fee ceiling above it",
    "idx.stat4.sub": "A maximum, not a posted rate",
    "idx.finding.h": "The finding, in one sentence",
    "idx.finding.p": "Bank-funding risk and financial inclusion are driven by the same parameter, adoption, so there is no design that is both large enough to include the excluded and small enough to be safe for banks. The holding cap, which is what the debate is about, turns out to be the fifth most important variable in the model.",

    /* ------------------------------------------------------------ costs */
    "costs.kicker": "Door one",
    "costs.h1": "What your transfers cost",
    "costs.standfirst": "Under the schedule effective 2 November 2026, what you pay depends less on how much you send than on how you schedule it. The threshold is cumulative per day, per provider.",
    "costs.tab1": "One transfer",
    "costs.tab2": "My month",
    "costs.tab3": "Cheapest plan",
    "costs.tab4": "Your rights",

    "costs.t1.h": "Cost of a single transfer",
    "costs.t1.amount": "Amount you are sending",
    "costs.t1.already": "Already sent today, same provider",
    "costs.t1.already.hint": "The threshold is cumulative across the day, so earlier sends count.",
    "costs.t1.provider": "Provider",
    "costs.t1.basis": "How the fee applies above the threshold",
    "costs.t1.basis.excess": "On the amount above the threshold",
    "costs.t1.basis.full": "On the whole day's total",
    "costs.t1.basis.hint": "Press reporting of the communiqué does not settle this. Both readings are shown so you can see the range.",
    "costs.t1.fee": "Fee on this transfer",
    "costs.t1.total": "Total leaving your account",
    "costs.t1.free": "Free allowance left today",
    "costs.t1.err": "Enter an amount above zero.",
    "costs.t1.isfree": "This transfer is free.",
    "costs.t1.advice.h": "To pay nothing",
    "costs.t1.advice.p": "Send it in instalments on separate days, or through a second provider: the daily allowance is counted per participant, so a different provider has its own.",

    "costs.t2.h": "A month of transfers",
    "costs.t2.p": "Add what you normally send and the day of the month you send it. Several transfers on the same day are added together before the threshold is applied.",
    "costs.t2.amount": "Amount",
    "costs.t2.day": "Day",
    "costs.t2.add": "Add a transfer",
    "costs.t2.reset": "Start over",
    "costs.t2.sent": "Sent this month",
    "costs.t2.fee": "Fees this month",
    "costs.t2.annual": "Fees over a year",
    "costs.t2.share": "Share of what you send",
    "costs.t2.bydaytitle": "Day by day",
    "costs.t2.th.day": "Day",
    "costs.t2.th.total": "Sent",
    "costs.t2.th.over": "Above threshold",
    "costs.t2.th.fee": "Fee",
    "costs.t2.empty": "Add at least one transfer to see your cost.",

    "costs.t3.h": "The cheapest lawful plan",
    "costs.t3.p": "Your transfers, rescheduled three ways. Nothing here changes how much you send or who receives it, only which day it leaves.",
    "costs.t3.asis": "As you send now",
    "costs.t3.oneper": "One transfer per day",
    "costs.t3.split": "Large transfers in instalments",
    "costs.t3.saving": "You could save each year",
    "costs.t3.caveat.h": "When this does not work",
    "costs.t3.caveat.p": "Rent is due on a date. A trader wants one payment, not six. An emergency will not wait. Treat this as the ceiling on what scheduling can save, not as advice for every transfer.",
    "costs.t3.policy.h": "Why this matters beyond your own bill",
    "costs.t3.policy.p": "A fee defined on a daily flow is one households can reschedule around. The BCEAO estimates about 75% of transactions stay free under the threshold; that figure describes current behaviour, so as people adjust the realised free share should rise above it and fee revenue should come in below projection. This site's model treats 75% as a floor.",

    "costs.t4.h": "What the rules give you",
    "costs.t4.r1.h": "Receiving money is free",
    "costs.t4.r1.p": "No limit on the amount and no limit on the number of transfers received. The earlier rule, which made only the first 30 receipts each month free, is gone.",
    "costs.t4.r2.h": "Sending is free up to 8,000 XOF a day",
    "costs.t4.r2.p": "Counted cumulatively per day, per provider, with no limit on how many transfers make it up. Splitting one transfer into pieces on the same day does not reset it. A new day does, and so does a different provider.",
    "costs.t4.r3.h": "0.8% is a ceiling, not a price",
    "costs.t4.r3.p": "Above the daily threshold a provider may charge up to 0.8% before tax. It may charge less, including nothing. Compare providers rather than assuming the maximum.",
    "costs.t4.r4.h": "Your provider must route through PI-SPI",
    "costs.t4.r4.p": "Since 2 November 2026, interoperable electronic money transactions inside WAEMU must go through the platform. 175 institutions were authorised as of 30 September 2026.",
    "costs.t4.r5.h": "Cross-border comes later",
    "costs.t4.r5.p": "The same pricing conditions are due to apply to transfers between WAEMU countries from 1 June 2027.",
    "costs.t4.verify": "Check these against your own provider's published grid and against the BCEAO communiqué before relying on them. This page is student work.",

    /* ----------------------------------------------------------- saving */
    "saving.kicker": "Door one, continued",
    "saving.h1": "Saving for something, and saving together",
    "saving.standfirst": "Two tools that look like household budgeting and are also how the holding cap gets calibrated. A cap binds exactly when a household is accumulating toward something lumpy.",
    "saving.tab1": "Goal planner",
    "saving.tab2": "Tontine",

    "saving.t1.h": "Paying for something lumpy",
    "saving.t1.p": "School fees, a clinic bill, a roof, a harvest input. Set the amount and the deadline and the planner finds a schedule that stays inside the free daily allowance.",
    "saving.t1.target": "Amount needed",
    "saving.t1.days": "Days until you need it",
    "saving.t1.perday": "Send per day",
    "saving.t1.days.needed": "Days of sending required",
    "saving.t1.fee": "Fees under this plan",
    "saving.t1.feasible": "Fits inside the free allowance.",
    "saving.t1.infeasible": "Too large to move free in the time available. The excess is charged.",
    "saving.t1.cap.h": "The link to the policy question",
    "saving.t1.cap.p": "A holding cap on an e-CFA would bind on exactly this: the balance a household builds up before a lumpy payment. That is why the ECB calibrates its limit on ordinary payment needs rather than on a round number. Run this planner for the payments your household actually makes and you have generated the distribution the cap should be set against.",

    "saving.t2.h": "A rotating savings group",
    "saving.t2.p": "A tontine takes contributions from every member each round and pays the pot to one of them in turn. It does maturity transformation and liquidity provision with no bank on the balance sheet.",
    "saving.t2.members": "Members",
    "saving.t2.contrib": "Contribution each round, per member",
    "saving.t2.freq": "Rounds per month",
    "saving.t2.pot": "Pot each round",
    "saving.t2.cycle": "Rounds to complete a cycle",
    "saving.t2.feeround": "Transfer fees per round",
    "saving.t2.feecycle": "Transfer fees per cycle",
    "saving.t2.th.round": "Round",
    "saving.t2.th.recipient": "Receives the pot",
    "saving.t2.th.in": "Paid in",
    "saving.t2.th.fee": "Fees",
    "saving.t2.member": "Member",
    "saving.t2.econ.h": "Why this belongs in a money and banking paper",
    "saving.t2.econ.p": "Unbanked households are not holding idle cash. They are already intermediated, through groups like this one, through mobile money float, and through shopkeeper credit. That matters for the e-CFA question: a central bank liability cannot lend. Savings pulled out of a tontine and into an e-CFA wallet are savings withdrawn from the only lender many of these households have. The literature models disintermediation of banks. In WAEMU the channel that plausibly binds is disintermediation of the informal sector, and it falls on precisely the people the policy is meant to help.",

    /* -------------------------------------------------------------- lab */
    "lab.kicker": "Door two",
    "lab.h1": "Should the BCEAO issue a retail e-CFA?",
    "lab.standfirst": "Every number on these four tabs comes from analysis.py in this repository. Nothing is computed anywhere else, and every input carries its status: observed, derived, or hypothetical.",
    "lab.tab1": "Holding cap",
    "lab.tab2": "Adoption",
    "lab.tab3": "Break-even",
    "lab.tab4": "Compare options",

    "lab.t1.h": "How much would move, and from where",
    "lab.t1.p": "Desired balances are assumed lognormal; households hold the lesser of what they want and the cap. Expected holdings are therefore concave in the cap and bounded above, which is what makes the cap a real choice rather than a straight line.",
    "lab.t1.cap": "Holding cap",
    "lab.t1.holding": "Expected balance held",
    "lab.t1.binding": "Adopters for whom the cap binds",
    "lab.t1.exposure": "Share of the deposit stock",
    "lab.t1.lending": "Lending at risk",
    "lab.t1.sources.h": "Where the money comes from",
    "lab.t1.sources.p": "The paper's earlier version assumed the unbanked convert no deposits, which is right, and then implicitly assumed they convert nothing at all, which is not. Three sources, and the welfare sign differs by source.",
    "lab.t1.src.dep": "From bank deposits",
    "lab.t1.src.inf": "From informal savings",
    "lab.t1.src.new": "From cash, newly digital",
    "lab.t1.chart.cap": "Deposit exposure against the holding cap",
    "lab.t1.chart.capcap": "The curve flattens because a higher cap only binds on the few households that wanted to hold more. Two external benchmarks are marked: an income-scaled equivalent of the digital euro limit under discussion, and a usability-based cap covering the 80th percentile of monthly payment needs. The paper's 300,000 XOF illustration sits well above both.",
    "lab.t1.calib.h": "Is 300,000 XOF the right order of magnitude?",
    "lab.t1.calib.income": "Income-scaled equivalent",
    "lab.t1.calib.use": "Usability-based, 80th percentile",
    "lab.t1.calib.paper": "The paper's illustration",
    "lab.t1.calib.p": "The digital euro figure under discussion is about one month of euro-area income per head. Scaled by income per head, the WAEMU equivalent is far below the paper's illustration. A flow figure is sometimes quoted alongside these and should not be: 8,000 XOF a day is a limit on sending over a day, not a cap on a balance.",

    "lab.t2.h": "Adoption decides everything else",
    "lab.t2.p": "Nigeria's eNaira is the only retail CBDC in Africa with a published record. At end-November 2021 it had 860,000 retail wallets, 0.8% of the country's active bank accounts, and the IMF later reported that 98.5% of wallets had never been used once. Those two figures give a wallet-adoption rate and an effective-use rate that differ by two orders of magnitude.",
    "lab.t2.rate": "Banked adoption rate",
    "lab.t2.enaira": "eNaira observed",
    "lab.t2.papers": "The paper assumed",
    "lab.t2.exposure": "Deposit exposure",
    "lab.t2.informal": "Informal savings displaced",
    "lab.t2.active": "Users who actually transact",
    "lab.t2.chart.sweep": "Risk and inclusion, against adoption",
    "lab.t2.chart.sweepcap": "The dashed green line sits exactly on the solid red one. That is not a drawing error, it is the result: on their own axes the two series are the same line, because bank-funding risk and effective inclusion are both proportional to adoption. There is no region of this chart where risk is low and inclusion is high. Protecting banks and including households are not two dials; they are one dial, read from opposite ends.",
    "lab.t2.chart.tornado": "What actually moves deposit exposure",
    "lab.t2.chart.tornadocap": "Each bar is the swing in deposit exposure when one parameter moves across its plausible range and the rest stay at their central values. The holding cap is included deliberately, because the cap is what the policy debate is about. It ranks fifth.",
    "lab.t2.mc.h": "All uncertainties at once",
    "lab.t2.mc.p": "Varying one parameter at a time cannot show how uncertainties compound. This draws all five jointly, with adoption spanning the eNaira record at the low end and the paper's assumption at the high end.",
    "lab.t2.mc.chart": "Distribution of deposit exposure across 20,000 draws",
    "lab.t2.mc.median": "Median",
    "lab.t2.mc.p95": "95th percentile",
    "lab.t2.mc.point": "The paper's single estimate",

    "lab.t3.h": "What would a pilot have to deliver?",
    "lab.t3.p": "Rather than forecast a benefit nobody has measured, invert the question and solve for the benefit that would be required. Then compare it with a ceiling on the plausible benefit: the PI-SPI fee a free e-CFA would let a household avoid.",
    "lab.t3.cost": "Five-year pilot cost",
    "lab.t3.ceiling": "Benefit ceiling per household",
    "lab.t3.ceiling.sub": "The fee a household pays today, from door one",
    "lab.t3.th.scenario": "Adoption scenario",
    "lab.t3.th.adopters": "Adopters",
    "lab.t3.th.required": "Required benefit per adopter per year",
    "lab.t3.th.verdict": "Against the ceiling",
    "lab.t3.clears": "clears",
    "lab.t3.fails": "fails",
    "lab.t3.honest.h": "Being honest about the ceiling",
    "lab.t3.honest.p": "Avoided fees are mostly a transfer from providers to households, not a net gain to the economy. The true efficiency gain is the deadweight loss from transactions the fee suppressed, which is smaller. Using the whole fee as the ceiling is generous to the pilot, and the pilot still fails at observed adoption rates.",

    "lab.t4.h": "Three options, one set of criteria",
    "lab.t4.th.criterion": "Criterion",
    "lab.t4.th.status": "PI-SPI as it stands",
    "lab.t4.th.pilot": "Capped e-CFA pilot",
    "lab.t4.th.unrestricted": "Unrestricted e-CFA",
    "lab.t4.c1": "Incremental inclusion",
    "lab.t4.c1.a": "38 million already have access; further gains unmeasured",
    "lab.t4.c1.b": "Must be demonstrated by the pilot, against the eNaira record",
    "lab.t4.c1.c": "No established additional gain",
    "lab.t4.c2": "Bank funding",
    "lab.t4.c2.a": "No new retail substitution channel",
    "lab.t4.c2.b": "Bounded by the cap and by low adoption",
    "lab.t4.c2.c": "No individual cap; larger possible conversions",
    "lab.t4.c3": "Informal intermediation",
    "lab.t4.c3.a": "Unaffected",
    "lab.t4.c3.b": "Displacement of tontine and cash savings, falling on target households",
    "lab.t4.c3.c": "Larger displacement, same incidence",
    "lab.t4.c4": "Cost and feasibility",
    "lab.t4.c4.a": "Already built, already compulsory",
    "lab.t4.c4.b": "New build, supervision and evaluation",
    "lab.t4.c4.c": "Issuance and risk management at scale",
    "lab.t4.c5": "Relief per XOF of public cost",
    "lab.t4.ce.h": "The comparison the paper was missing",
    "lab.t4.ce.p": "If the goal is cheaper retail payments, there are two instruments. Raise the free threshold on a rail that already exists and is already compulsory, or build a new monetary liability and hope people adopt it. Measured in household fee relief per XOF of public cost, the first is close to a pure transfer and reaches every user immediately. The second carries its build cost regardless of whether anyone adopts.",
    "lab.t4.ce.a": "Raise the free threshold",
    "lab.t4.ce.b": "Capped e-CFA pilot",
    "lab.t4.ce.chart": "Household relief per XOF of public cost",
    "lab.t4.rec.h": "Recommendation",
    "lab.t4.rec.p": "Prioritise PI-SPI, and treat a capped e-CFA pilot as conditional on evidence it does not yet have. The condition is specific and testable: a pilot must show adoption concentrated among the currently excluded, and dormancy far below what the eNaira recorded. If the objective is narrower, cheaper retail payments, the cheaper instrument is a price change on a rail that is already compulsory.",
    "lab.t4.rec.change.h": "What would change this conclusion",
    "lab.t4.rec.change.p": "Evidence of materially higher sustained usage than the eNaira achieved. A measured inclusion gain among previously excluded adults rather than switching by the already-banked. Published WAEMU pilot costs, which do not exist today. Or an argument resting on grounds this model does not price: monetary sovereignty, offline resilience, or reducing dependence on a concentrated private payments market.",

    /* ----------------------------------------------------------- method */
    "method.kicker": "Working out",
    "method.h1": "Data, code and sources",
    "method.standfirst": "Everything needed to check the numbers. The rubric asks for the analysis file; this is it, plus its provenance.",
    "method.tab1": "Inputs",
    "method.tab2": "Code",
    "method.tab3": "Sources",
    "method.t1.h": "Every input, with its status",
    "method.t1.p": "Observed figures are published and dated. Derived figures are computed from observed ones. Hypothetical figures are assumptions for illustration and are never described as forecasts.",
    "method.t1.th.input": "Input",
    "method.t1.th.value": "Value",
    "method.t1.th.status": "Status",
    "method.t1.th.source": "Source and date",
    "method.t1.flagged.h": "Flagged before submission",
    "method.t1.flagged.p": "One input is a placeholder: euro-area income per head, used only for the income-scaling calibration. Replace it with a cited Eurostat figure before the paper is submitted. The calibration result is sensitive to it.",
    "method.t2.h": "Reproducing the analysis",
    "method.t2.p": "One file, no build step. It prints a summary and writes the JSON this site reads, so the site and the paper cannot drift apart.",
    "method.t2.models.h": "What the file contains",
    "method.t2.m1": "Expected holding under a cap, closed form, E[min(X,L)] for lognormal desired balances",
    "method.t2.m2": "Three-source funding decomposition: bank deposits, informal savings, newly digital cash",
    "method.t2.m3": "Cap calibration against an income-scaled and a usability-based benchmark",
    "method.t2.m4": "Adoption prior anchored on the eNaira record",
    "method.t2.m5": "Monte Carlo over five parameters with variance attribution",
    "method.t2.m6": "One-at-a-time tornado, including the holding cap",
    "method.t2.m7": "Pilot break-even against a fee-saving ceiling",
    "method.t2.m8": "Cost-effectiveness of a cap against a threshold change",
    "method.t3.h": "References",
    "method.t3.note": "Reference list for the accompanying paper. Press reporting is cited where it carries figures from BCEAO communiqués that are not yet mirrored in an English-language official release; the communiqués themselves are the primary source and should be cited directly in the final paper.",
  },

  fr: {
    "site.title": "Le coût des paiements en Afrique de l'Ouest",
    "nav.home": "accueil",
    "nav.costs": "vos frais",
    "nav.saving": "épargne",
    "nav.lab": "laboratoire",
    "nav.method": "méthode",
    "lang.label": "Langue",
    "footer.course": "ECO 332 Monnaie et Banque · automne 2026",
    "footer.author": "Saratou Bako Bagassa",
    "footer.disclaimer": "Travail étudiant. Ni conseil financier, ni publication de la BCEAO.",

    "idx.kicker": "Projet de politique · UEMOA",
    "idx.h1": "Combien coûte un transfert d'argent en Afrique de l'Ouest, et un franc numérique le rendrait-il moins cher ?",
    "idx.standfirst": "Le 2 novembre 2026, la BCEAO a rendu sa plateforme de paiement instantané obligatoire et lui a donné un prix. Ce projet mesure ce que cela coûte à un ménage, et se demande si une monnaie numérique de banque centrale ferait mieux qu'un simple changement de tarif.",
    "idx.door1.num": "Première porte · pour qui envoie de l'argent",
    "idx.door1.h": "Ce que vos transferts vous coûtent",
    "idx.door1.p": "Calculez ce que vous payez en frais selon les règles entrées en vigueur le 2 novembre, et la façon la moins chère et parfaitement légale d'envoyer la même somme.",
    "idx.door1.go": "Calculer mes frais →",
    "idx.door2.num": "Seconde porte · pour la question de politique",
    "idx.door2.h": "La BCEAO doit-elle émettre un e-CFA ?",
    "idx.door2.p": "Déplacez le plafond de détention et le taux d'adoption. Observez le risque sur le financement bancaire et l'inclusion financière bouger ensemble, et voyez ce qu'un pilote devrait produire pour être rentable.",
    "idx.door2.go": "Ouvrir le laboratoire →",
    "idx.bridge.h": "Pourquoi les deux portes sur un même site",
    "idx.bridge.p": "Les deux moitiés partagent un seul chiffre. Ce que le calculateur indique comme frais payés par un ménage est le bénéfice qu'un e-CFA devrait apporter : la porte de gauche fournit le paramètre dont la porte de droite débat. Un modèle de politique dont le côté bénéfice est inventé ne vaut pas grand-chose ; celui-ci est mesuré sur la même page.",
    "idx.ctx.h": "Ce qui a changé le 2 novembre 2026",
    "idx.ctx.p": "PI-SPI, la plateforme interopérable de paiement instantané de la BCEAO, a été lancée le 30 septembre 2025. Au 30 septembre 2026 elle comptait 175 participants autorisés, et la BCEAO annonce plus de 38 millions de personnes y ayant accès. Depuis le 2 novembre, toutes les transactions de monnaie électronique interopérables au sein de l'UEMOA doivent y être acheminées, et la gratuité des transferts a été restreinte à un seuil journalier.",
    "idx.stat1.label": "Participants autorisés",
    "idx.stat1.sub": "Contre 80 en juin 2026",
    "idx.stat2.label": "Personnes ayant accès",
    "idx.stat2.sub": "Accès, non usage actif vérifié",
    "idx.stat3.label": "Gratuit chaque jour",
    "idx.stat3.sub": "Cumulé, par participant",
    "idx.stat4.label": "Plafond de frais au-delà",
    "idx.stat4.sub": "Un maximum, non un tarif affiché",
    "idx.finding.h": "Le résultat, en une phrase",
    "idx.finding.p": "Le risque sur le financement bancaire et l'inclusion financière dépendent du même paramètre, l'adoption : aucune conception n'est à la fois assez large pour inclure les exclus et assez étroite pour préserver les banques. Le plafond de détention, l'objet même du débat, se révèle n'être que la cinquième variable du modèle par ordre d'importance.",

    "costs.kicker": "Première porte",
    "costs.h1": "Ce que vos transferts vous coûtent",
    "costs.standfirst": "Selon le barème en vigueur depuis le 2 novembre 2026, ce que vous payez dépend moins du montant envoyé que de la façon dont vous le répartissez. Le seuil est cumulé par jour et par prestataire.",
    "costs.tab1": "Un transfert",
    "costs.tab2": "Mon mois",
    "costs.tab3": "Plan le moins cher",
    "costs.tab4": "Vos droits",

    "costs.t1.h": "Coût d'un transfert",
    "costs.t1.amount": "Montant que vous envoyez",
    "costs.t1.already": "Déjà envoyé aujourd'hui, même prestataire",
    "costs.t1.already.hint": "Le seuil est cumulé sur la journée : les envois antérieurs comptent.",
    "costs.t1.provider": "Prestataire",
    "costs.t1.basis": "Application des frais au-delà du seuil",
    "costs.t1.basis.excess": "Sur le montant dépassant le seuil",
    "costs.t1.basis.full": "Sur le total de la journée",
    "costs.t1.basis.hint": "La presse rendant compte du communiqué ne tranche pas. Les deux lectures sont affichées pour montrer l'écart.",
    "costs.t1.fee": "Frais sur ce transfert",
    "costs.t1.total": "Total débité",
    "costs.t1.free": "Franchise restante aujourd'hui",
    "costs.t1.err": "Saisissez un montant supérieur à zéro.",
    "costs.t1.isfree": "Ce transfert est gratuit.",
    "costs.t1.advice.h": "Pour ne rien payer",
    "costs.t1.advice.p": "Envoyez en plusieurs fois sur des jours différents, ou via un second prestataire : la franchise journalière est comptée par participant, donc un autre prestataire a la sienne.",

    "costs.t2.h": "Un mois de transferts",
    "costs.t2.p": "Ajoutez ce que vous envoyez habituellement et le jour du mois où vous l'envoyez. Plusieurs transferts le même jour sont additionnés avant application du seuil.",
    "costs.t2.amount": "Montant",
    "costs.t2.day": "Jour",
    "costs.t2.add": "Ajouter un transfert",
    "costs.t2.reset": "Recommencer",
    "costs.t2.sent": "Envoyé ce mois-ci",
    "costs.t2.fee": "Frais ce mois-ci",
    "costs.t2.annual": "Frais sur un an",
    "costs.t2.share": "Part de ce que vous envoyez",
    "costs.t2.bydaytitle": "Jour par jour",
    "costs.t2.th.day": "Jour",
    "costs.t2.th.total": "Envoyé",
    "costs.t2.th.over": "Au-delà du seuil",
    "costs.t2.th.fee": "Frais",
    "costs.t2.empty": "Ajoutez au moins un transfert pour voir vos frais.",

    "costs.t3.h": "Le plan légal le moins cher",
    "costs.t3.p": "Vos transferts, réorganisés de trois façons. Rien ici ne change le montant envoyé ni le destinataire, seulement le jour du départ.",
    "costs.t3.asis": "Comme vous envoyez aujourd'hui",
    "costs.t3.oneper": "Un transfert par jour",
    "costs.t3.split": "Gros transferts échelonnés",
    "costs.t3.saving": "Économie annuelle possible",
    "costs.t3.caveat.h": "Quand cela ne marche pas",
    "costs.t3.caveat.p": "Un loyer a une échéance. Un commerçant veut un seul paiement, pas six. Une urgence n'attend pas. Voyez ceci comme le maximum que la planification peut économiser, non comme un conseil pour chaque transfert.",
    "costs.t3.policy.h": "Pourquoi cela dépasse votre propre facture",
    "costs.t3.policy.p": "Des frais définis sur un flux journalier sont des frais que les ménages peuvent contourner en réorganisant leurs envois. La BCEAO estime qu'environ 75 % des transactions restent gratuites sous le seuil ; ce chiffre décrit les comportements actuels, donc à mesure que les ménages s'ajustent la part réellement gratuite devrait le dépasser et les recettes de frais rester en deçà des prévisions. Le modèle de ce site traite 75 % comme un plancher.",

    "costs.t4.h": "Ce que les règles vous garantissent",
    "costs.t4.r1.h": "Recevoir de l'argent est gratuit",
    "costs.t4.r1.p": "Aucune limite de montant et aucune limite de nombre de transferts reçus. L'ancienne règle, qui ne rendait gratuits que les 30 premiers encaissements du mois, a disparu.",
    "costs.t4.r2.h": "Envoyer est gratuit jusqu'à 8 000 FCFA par jour",
    "costs.t4.r2.p": "Compté de façon cumulée par jour et par prestataire, sans limite du nombre de transferts qui le composent. Découper un transfert le même jour ne remet pas le compteur à zéro. Un nouveau jour, oui ; un autre prestataire aussi.",
    "costs.t4.r3.h": "0,8 % est un plafond, pas un prix",
    "costs.t4.r3.p": "Au-delà du seuil journalier, un prestataire peut facturer jusqu'à 0,8 % hors taxes. Il peut facturer moins, voire rien. Comparez les prestataires plutôt que de supposer le maximum.",
    "costs.t4.r4.h": "Votre prestataire doit passer par PI-SPI",
    "costs.t4.r4.p": "Depuis le 2 novembre 2026, les transactions de monnaie électronique interopérables dans l'UEMOA doivent passer par la plateforme. 175 établissements étaient autorisés au 30 septembre 2026.",
    "costs.t4.r5.h": "Le transfrontalier viendra plus tard",
    "costs.t4.r5.p": "Les mêmes conditions tarifaires doivent s'appliquer aux transferts entre pays de l'UEMOA à partir du 1er juin 2027.",
    "costs.t4.verify": "Vérifiez ces éléments auprès du barème publié par votre prestataire et dans le communiqué de la BCEAO avant de vous y fier. Cette page est un travail étudiant.",

    "saving.kicker": "Première porte, suite",
    "saving.h1": "Épargner pour un projet, et épargner ensemble",
    "saving.standfirst": "Deux outils qui ressemblent à de la gestion de budget et qui servent aussi à calibrer le plafond de détention. Un plafond mord précisément quand un ménage accumule pour une dépense importante.",
    "saving.tab1": "Projet d'épargne",
    "saving.tab2": "Tontine",

    "saving.t1.h": "Payer une grosse dépense",
    "saving.t1.p": "Frais de scolarité, facture de santé, une toiture, des intrants agricoles. Indiquez le montant et l'échéance : le planificateur cherche un calendrier qui reste dans la franchise journalière.",
    "saving.t1.target": "Montant nécessaire",
    "saving.t1.days": "Jours avant l'échéance",
    "saving.t1.perday": "À envoyer par jour",
    "saving.t1.days.needed": "Jours d'envoi nécessaires",
    "saving.t1.fee": "Frais selon ce plan",
    "saving.t1.feasible": "Tient dans la franchise gratuite.",
    "saving.t1.infeasible": "Trop élevé pour être transféré gratuitement dans le délai. L'excédent est facturé.",
    "saving.t1.cap.h": "Le lien avec la question de politique",
    "saving.t1.cap.p": "Un plafond de détention sur un e-CFA mordrait exactement là : sur le solde qu'un ménage accumule avant une grosse dépense. C'est pourquoi la BCE calibre sa limite sur les besoins de paiement ordinaires plutôt que sur un chiffre rond. Faites tourner ce planificateur sur les paiements que votre ménage effectue réellement et vous avez produit la distribution sur laquelle le plafond devrait être fixé.",

    "saving.t2.h": "Une association d'épargne rotative",
    "saving.t2.p": "Une tontine collecte une cotisation de chaque membre à chaque tour et verse la cagnotte à l'un d'eux, à tour de rôle. Elle fait de la transformation d'échéances et de la fourniture de liquidité sans aucune banque au bilan.",
    "saving.t2.members": "Membres",
    "saving.t2.contrib": "Cotisation par tour et par membre",
    "saving.t2.freq": "Tours par mois",
    "saving.t2.pot": "Cagnotte par tour",
    "saving.t2.cycle": "Tours pour un cycle complet",
    "saving.t2.feeround": "Frais de transfert par tour",
    "saving.t2.feecycle": "Frais de transfert par cycle",
    "saving.t2.th.round": "Tour",
    "saving.t2.th.recipient": "Reçoit la cagnotte",
    "saving.t2.th.in": "Versé",
    "saving.t2.th.fee": "Frais",
    "saving.t2.member": "Membre",
    "saving.t2.econ.h": "Pourquoi ceci appartient à un travail de monnaie et banque",
    "saving.t2.econ.p": "Les ménages non bancarisés ne détiennent pas des liquidités oisives. Ils sont déjà intermédiés : par des groupes comme celui-ci, par l'encours de monnaie électronique, par le crédit du boutiquier. Cela compte pour la question de l'e-CFA, car un engagement de banque centrale ne prête pas. Une épargne retirée d'une tontine pour aller dans un portefeuille e-CFA est une épargne retirée du seul prêteur dont beaucoup de ces ménages disposent. La littérature modélise la désintermédiation des banques. Dans l'UEMOA, le canal qui mord vraisemblablement est la désintermédiation du secteur informel, et elle frappe précisément ceux que la politique prétend aider.",

    "lab.kicker": "Seconde porte",
    "lab.h1": "La BCEAO doit-elle émettre un e-CFA de détail ?",
    "lab.standfirst": "Tous les chiffres de ces quatre onglets proviennent de analysis.py dans ce dépôt. Rien n'est calculé ailleurs, et chaque donnée porte son statut : observée, dérivée ou hypothétique.",
    "lab.tab1": "Plafond",
    "lab.tab2": "Adoption",
    "lab.tab3": "Rentabilité",
    "lab.tab4": "Comparer",

    "lab.t1.h": "Combien se déplacerait, et d'où",
    "lab.t1.p": "Les soldes souhaités sont supposés lognormaux ; les ménages détiennent le minimum entre ce qu'ils veulent et le plafond. Les soldes attendus sont donc concaves en le plafond et bornés, ce qui fait du plafond un véritable choix et non une droite.",
    "lab.t1.cap": "Plafond de détention",
    "lab.t1.holding": "Solde attendu détenu",
    "lab.t1.binding": "Adoptants pour qui le plafond mord",
    "lab.t1.exposure": "Part de l'encours de dépôts",
    "lab.t1.lending": "Crédit exposé",
    "lab.t1.sources.h": "D'où vient l'argent",
    "lab.t1.sources.p": "La version antérieure du travail supposait que les non bancarisés ne convertissent aucun dépôt, ce qui est juste, puis implicitement qu'ils ne convertissent rien du tout, ce qui ne l'est pas. Trois sources, et le signe du bien-être diffère selon la source.",
    "lab.t1.src.dep": "Depuis les dépôts bancaires",
    "lab.t1.src.inf": "Depuis l'épargne informelle",
    "lab.t1.src.new": "Depuis les espèces, nouvellement numériques",
    "lab.t1.chart.cap": "Exposition des dépôts selon le plafond",
    "lab.t1.chart.capcap": "La courbe s'aplatit car un plafond plus élevé ne mord que sur les rares ménages qui souhaitaient détenir davantage. Deux repères externes sont marqués : un équivalent de la limite envisagée pour l'euro numérique mis à l'échelle du revenu, et un plafond fondé sur l'usage couvrant le 80e centile des besoins mensuels de paiement. L'illustration de 300 000 FCFA se situe bien au-dessus des deux.",
    "lab.t1.calib.h": "300 000 FCFA est-il du bon ordre de grandeur ?",
    "lab.t1.calib.income": "Équivalent mis à l'échelle du revenu",
    "lab.t1.calib.use": "Fondé sur l'usage, 80e centile",
    "lab.t1.calib.paper": "L'illustration du travail",
    "lab.t1.calib.p": "La limite envisagée pour l'euro numérique représente environ un mois de revenu par habitant de la zone euro. Mise à l'échelle du revenu par habitant, l'équivalent UEMOA est très inférieur à l'illustration retenue. Un chiffre de flux est parfois cité à côté et ne devrait pas l'être : 8 000 FCFA par jour est une limite d'envoi sur une journée, non un plafond de solde.",

    "lab.t2.h": "L'adoption détermine tout le reste",
    "lab.t2.p": "L'eNaira du Nigeria est la seule MNBC de détail d'Afrique dont le bilan soit publié. Fin novembre 2021, elle comptait 860 000 portefeuilles de détail, soit 0,8 % des comptes bancaires actifs du pays, et le FMI a rapporté par la suite que 98,5 % des portefeuilles n'avaient jamais servi une seule fois. Ces deux chiffres donnent un taux d'ouverture et un taux d'usage effectif séparés de deux ordres de grandeur.",
    "lab.t2.rate": "Taux d'adoption des bancarisés",
    "lab.t2.enaira": "eNaira observé",
    "lab.t2.papers": "Hypothèse du travail",
    "lab.t2.exposure": "Exposition des dépôts",
    "lab.t2.informal": "Épargne informelle déplacée",
    "lab.t2.active": "Utilisateurs qui transigent réellement",
    "lab.t2.chart.sweep": "Risque et inclusion, selon l'adoption",
    "lab.t2.chart.sweepcap": "La courbe verte en pointillés se superpose exactement à la courbe rouge pleine. Ce n'est pas une erreur de tracé, c'est le résultat : sur leurs axes respectifs, les deux séries sont la même droite, car le risque sur le financement bancaire et l'inclusion effective sont tous deux proportionnels à l'adoption. Il n'existe aucune zone de ce graphique où le risque est faible et l'inclusion élevée. Protéger les banques et inclure les ménages ne sont pas deux boutons ; c'est un seul bouton, lu par les deux bouts.",
    "lab.t2.chart.tornado": "Ce qui fait réellement bouger l'exposition des dépôts",
    "lab.t2.chart.tornadocap": "Chaque barre est l'amplitude de variation de l'exposition des dépôts lorsqu'un paramètre parcourt sa plage plausible, les autres restant à leur valeur centrale. Le plafond de détention est inclus à dessein, puisqu'il est l'objet du débat. Il arrive cinquième.",
    "lab.t2.mc.h": "Toutes les incertitudes à la fois",
    "lab.t2.mc.p": "Faire varier un paramètre à la fois ne peut montrer comment les incertitudes se composent. Ici les cinq sont tirés conjointement, l'adoption allant du constat eNaira en bas à l'hypothèse du travail en haut.",
    "lab.t2.mc.chart": "Distribution de l'exposition des dépôts sur 20 000 tirages",
    "lab.t2.mc.median": "Médiane",
    "lab.t2.mc.p95": "95e centile",
    "lab.t2.mc.point": "L'estimation unique du travail",

    "lab.t3.h": "Que devrait produire un pilote ?",
    "lab.t3.p": "Plutôt que prévoir un bénéfice que personne n'a mesuré, renversons la question et résolvons pour le bénéfice qui serait nécessaire. Puis comparons-le à un plafond du bénéfice plausible : les frais PI-SPI qu'un e-CFA gratuit permettrait à un ménage d'éviter.",
    "lab.t3.cost": "Coût du pilote sur cinq ans",
    "lab.t3.ceiling": "Plafond du bénéfice par ménage",
    "lab.t3.ceiling.sub": "Les frais qu'un ménage paie aujourd'hui, depuis la première porte",
    "lab.t3.th.scenario": "Scénario d'adoption",
    "lab.t3.th.adopters": "Adoptants",
    "lab.t3.th.required": "Bénéfice requis par adoptant et par an",
    "lab.t3.th.verdict": "Face au plafond",
    "lab.t3.clears": "atteint",
    "lab.t3.fails": "échoue",
    "lab.t3.honest.h": "Être honnête sur ce plafond",
    "lab.t3.honest.p": "Les frais évités sont surtout un transfert des prestataires vers les ménages, non un gain net pour l'économie. Le vrai gain d'efficience est la perte sèche sur les transactions que les frais ont découragées, et elle est plus faible. Retenir la totalité des frais comme plafond est généreux pour le pilote, et le pilote échoue malgré tout aux taux d'adoption observés.",

    "lab.t4.h": "Trois options, un même jeu de critères",
    "lab.t4.th.criterion": "Critère",
    "lab.t4.th.status": "PI-SPI en l'état",
    "lab.t4.th.pilot": "Pilote e-CFA plafonné",
    "lab.t4.th.unrestricted": "e-CFA sans plafond",
    "lab.t4.c1": "Inclusion supplémentaire",
    "lab.t4.c1.a": "38 millions ont déjà accès ; gains supplémentaires non mesurés",
    "lab.t4.c1.b": "À démontrer par le pilote, face au constat eNaira",
    "lab.t4.c1.c": "Aucun gain supplémentaire établi",
    "lab.t4.c2": "Financement bancaire",
    "lab.t4.c2.a": "Aucun nouveau canal de substitution de détail",
    "lab.t4.c2.b": "Borné par le plafond et par la faible adoption",
    "lab.t4.c2.c": "Aucun plafond individuel ; conversions possibles plus élevées",
    "lab.t4.c3": "Intermédiation informelle",
    "lab.t4.c3.a": "Non affectée",
    "lab.t4.c3.b": "Déplacement de l'épargne de tontine et en espèces, frappant les ménages visés",
    "lab.t4.c3.c": "Déplacement plus large, même incidence",
    "lab.t4.c4": "Coût et faisabilité",
    "lab.t4.c4.a": "Déjà construit, déjà obligatoire",
    "lab.t4.c4.b": "Construction, supervision et évaluation nouvelles",
    "lab.t4.c4.c": "Émission et gestion des risques à grande échelle",
    "lab.t4.c5": "Allègement par FCFA de coût public",
    "lab.t4.ce.h": "La comparaison qui manquait",
    "lab.t4.ce.p": "Si l'objectif est de rendre les paiements de détail moins chers, il existe deux instruments. Relever le seuil de gratuité sur une infrastructure qui existe déjà et est déjà obligatoire, ou construire un nouvel engagement monétaire en espérant que les gens l'adoptent. Mesuré en allègement de frais par FCFA de coût public, le premier est proche d'un pur transfert et atteint immédiatement tous les usagers. Le second supporte son coût de construction que quiconque l'adopte ou non.",
    "lab.t4.ce.a": "Relever le seuil de gratuité",
    "lab.t4.ce.b": "Pilote e-CFA plafonné",
    "lab.t4.ce.chart": "Allègement pour les ménages par FCFA de coût public",
    "lab.t4.rec.h": "Recommandation",
    "lab.t4.rec.p": "Donner la priorité à PI-SPI, et traiter un pilote e-CFA plafonné comme conditionné à des preuves dont il ne dispose pas encore. La condition est précise et vérifiable : un pilote doit montrer une adoption concentrée chez les exclus actuels, et une dormance très inférieure à celle de l'eNaira. Si l'objectif est plus étroit, des paiements de détail moins chers, l'instrument le moins coûteux est un changement de tarif sur une infrastructure déjà obligatoire.",
    "lab.t4.rec.change.h": "Ce qui changerait cette conclusion",
    "lab.t4.rec.change.p": "La preuve d'un usage durable nettement supérieur à celui de l'eNaira. Un gain d'inclusion mesuré chez des adultes auparavant exclus, et non un basculement de déjà-bancarisés. Des coûts de pilote publiés pour l'UEMOA, qui n'existent pas aujourd'hui. Ou un argument reposant sur ce que ce modèle ne valorise pas : souveraineté monétaire, résilience hors ligne, ou réduction de la dépendance à un marché privé des paiements concentré.",

    "method.kicker": "Démonstration",
    "method.h1": "Données, code et sources",
    "method.standfirst": "Tout le nécessaire pour vérifier les chiffres. La consigne demande le fichier d'analyse ; le voici, avec sa provenance.",
    "method.tab1": "Données",
    "method.tab2": "Code",
    "method.tab3": "Sources",
    "method.t1.h": "Chaque donnée, avec son statut",
    "method.t1.p": "Les chiffres observés sont publiés et datés. Les chiffres dérivés sont calculés à partir des observés. Les chiffres hypothétiques sont des hypothèses d'illustration et ne sont jamais présentés comme des prévisions.",
    "method.t1.th.input": "Donnée",
    "method.t1.th.value": "Valeur",
    "method.t1.th.status": "Statut",
    "method.t1.th.source": "Source et date",
    "method.t1.flagged.h": "Signalé avant remise",
    "method.t1.flagged.p": "Une donnée est provisoire : le revenu par habitant de la zone euro, utilisé uniquement pour la mise à l'échelle du revenu. Remplacez-la par un chiffre Eurostat cité avant la remise du travail. Le résultat de la calibration y est sensible.",
    "method.t2.h": "Reproduire l'analyse",
    "method.t2.p": "Un seul fichier, sans étape de compilation. Il affiche un résumé et écrit le JSON que lit ce site, de sorte que le site et le travail écrit ne peuvent pas diverger.",
    "method.t2.models.h": "Ce que contient le fichier",
    "method.t2.m1": "Solde attendu sous plafond, forme fermée, E[min(X,L)] pour des soldes souhaités lognormaux",
    "method.t2.m2": "Décomposition du financement en trois sources : dépôts bancaires, épargne informelle, espèces nouvellement numériques",
    "method.t2.m3": "Calibration du plafond face à un repère de revenu et un repère d'usage",
    "method.t2.m4": "Loi a priori d'adoption ancrée sur le constat eNaira",
    "method.t2.m5": "Monte-Carlo sur cinq paramètres avec attribution de variance",
    "method.t2.m6": "Tornado un paramètre à la fois, plafond de détention inclus",
    "method.t2.m7": "Seuil de rentabilité du pilote face à un plafond d'économie de frais",
    "method.t2.m8": "Coût-efficacité d'un plafond face à une modification du seuil",
    "method.t3.h": "Références",
    "method.t3.note": "Liste de références du travail écrit. La presse est citée là où elle rapporte des chiffres de communiqués de la BCEAO non encore repris dans une publication officielle en anglais ; les communiqués eux-mêmes sont la source primaire et devraient être cités directement dans la version finale.",
  },
};

let LANG = "en";

function detectLang() {
  const q = new URLSearchParams(location.search).get("lang");
  if (q && STRINGS[q]) return q;
  try {
    const s = localStorage.getItem("ecfa-lang");
    if (s && STRINGS[s]) return s;
  } catch (_) { /* private browsing */ }
  return "en";
}

function t(key) {
  return (STRINGS[LANG] && STRINGS[LANG][key]) || STRINGS.en[key] || key;
}

function applyLang(lang) {
  LANG = STRINGS[lang] ? lang : "en";
  try { localStorage.setItem("ecfa-lang", LANG); } catch (_) { /* ignore */ }

  document.documentElement.lang = LANG;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });

  const titleKey = document.body.dataset.titleKey;
  if (titleKey) document.title = t(titleKey) + " · " + t("site.title");

  document.querySelectorAll(".lang button").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.lang === LANG));
  });

  document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: LANG } }));
}

/* ------------------------------------------------------- number formatting */

const locale = () => (LANG === "fr" ? "fr-FR" : "en-US");

function num(v, dp = 0) {
  if (!isFinite(v)) return "—";
  return new Intl.NumberFormat(locale(), {
    minimumFractionDigits: dp, maximumFractionDigits: dp,
  }).format(v);
}

function xof(v, dp = 0) {
  const unit = LANG === "fr" ? " FCFA" : " XOF";
  return num(v, dp) + unit;
}

function pct(v, dp = 2) {
  if (!isFinite(v)) return "—";
  return new Intl.NumberFormat(locale(), {
    style: "percent", minimumFractionDigits: dp, maximumFractionDigits: dp,
  }).format(v);
}

function compact(v) {
  if (!isFinite(v)) return "—";
  return new Intl.NumberFormat(locale(), {
    notation: "compact", maximumFractionDigits: 1,
  }).format(v);
}

window.I18N = { t, applyLang, detectLang, num, xof, pct, compact, get lang() { return LANG; } };

})();
