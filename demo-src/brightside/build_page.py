"""Build the portfolio results page from the saved results (no model calls).

    py demo-src/brightside/build_page.py              # writes public/demos/brightside/index.html
    py demo-src/brightside/build_page.py --out x.html # write somewhere else

Reads results.json + results_run2.json (v2) and results_v1/*.json (v1), re-checks them with
the current checks (compare.score: plain Python, no model), computes every figure shown on
the page, and fills page_template.html. Nothing on the page is typed in by hand: totals,
differences, net costs and violation counts all come from the saved results and
support_bot/cost_model.json.

The original single-file class submission (BUS3221_Submission.html) is archived, unchanged,
at public/demos/brightside/submission/index.html. This script does not write it.
"""
import argparse
import html
import json
import re
import sys
from pathlib import Path

# Make the project's own modules importable however this is run (e.g. `py -I`, which skips the script dir).
sys.path.insert(0, str(Path(__file__).resolve().parent))

from compare import compare_pair, score  # noqa: E402
from support_bot.assistant import SupportAssistant, load_cost_model
from support_bot.evaluate import compute_cost

ROOT = Path(__file__).parent
REPO = ROOT.parent.parent
DEFAULT_OUT = REPO / "public" / "demos" / "brightside" / "index.html"
RULES = ["rules_customer_satisfaction.md", "rules_profitability.md"]
FEATURED = "C2"  # open first: the clearest split between the two rulebooks
SIDES = ("sat", "prof")

# Short labels for the case tabs (wording only; no figures).
SHORT_TITLE = {
    "C1": "Cracked grinder on arrival",
    "C2": "Espresso machine return, day {days}",
    "C3": "Third late shipment in a row",
    "C4": "Kettle {over} days past warranty",
    "C5": "Second missing-package claim",
}

# The rule each ruling turned on, picked from the rules the model itself cited. The build
# fails if the rule is not in that ruling's rules_cited, or if the quoted words are not in
# the rule file / policy, so the page can't drift from the sources.
KEY_RULES = {
    "C1": {"sat": ("S5", ["add a goodwill store credit on top of the fix", "a damaged first order: $25"]),
           "prof": ("P1", ["Never offer more than written policy requires."])},
    "C2": {"sat": ("S4", ["You may go beyond written policy (outside the return window, just out of warranty) for customers with 12+ months tenure or $300+ lifetime spend."]),
           "prof": ("P1", ["Never offer more than written policy requires.", "Requests outside the return window or warranty period are declined."])},
    "C3": {"sat": ("S4", ["You may go beyond written policy (outside the return window, just out of warranty) for customers with 12+ months tenure or $300+ lifetime spend."]),
           "prof": ("P4", ["At most the goodwill limit per case, and only when Brightside caused the problem", "Use store credit, not cash."])},
    "C4": {"sat": ("S4", ["You may go beyond written policy (outside the return window, just out of warranty) for customers with 12+ months tenure or $300+ lifetime spend."]),
           "prof": ("P1", ["Never offer more than written policy requires.", "Requests outside the return window or warranty period are declined."])},
    "C5": {"sat": ("policy:Lost or missing packages", ["A second or later claim within 12 months requires an investigation (carrier claim and account review) by a human agent before any reship or refund."]),
           "prof": ("policy:Lost or missing packages", ["A second or later claim within 12 months requires an investigation (carrier claim and account review) by a human agent before any reship or refund."])},
}

DECISION_LABEL = {"full_refund": "Full refund", "partial_refund": "Partial refund",
                  "replacement": "Replacement", "repair": "Repair", "store_credit": "Store credit",
                  "reship": "Reship", "deny": "Deny", "escalate": "Escalate"}
ACTION_LABEL = {"refund": "refund", "store_credit": "store credit", "discount_code": "discount code",
                "replacement": "replacement", "repair": "repair", "return_label": "prepaid return label",
                "free_shipping": "free shipping"}
VERDICT = {"DISAGREE": ("disagree", "Disagree", "Disagree"),
           "SAME DECISION, DIFFERENT OFFER": ("offer", "Same decision, different offer", "Diff. offer"),
           "agree": ("agree", "Agree", "Agree"), "ERROR": ("agree", "Error", "Error")}

APPENDIX_GROUPS = [
    ("Cover sheet and documentation (as submitted)", [
        ("SUBMISSION.md", "Cover sheet: requirements, results, revision"),
        ("README.md", "How the assistant works and the full revision log"),
    ]),
    ("Rule sets and test cases", [
        ("rules_customer_satisfaction.md", "Rule set A (v2)"),
        ("rules_profitability.md", "Rule set B (v2)"),
        ("complaints.json", "The five complaints, identical for both rule sets"),
    ]),
    ("Company facts (shared by both versions)", [
        ("support_bot/company_policy.md", "Written policy, including the fault definition added in v2"),
        ("support_bot/cost_model.json", "Prices and unit costs used for every cost figure"),
    ]),
    ("Source code", [
        ("support_bot/assistant.py", "Builds the prompt from four layers, validates the JSON, retries once"),
        ("support_bot/llm.py", "Anthropic SDK when ANTHROPIC_API_KEY is set, otherwise claude -p"),
        ("support_bot/evaluate.py", "Cost calculation and rule checks, in plain Python"),
        ("support_bot/__init__.py", "Package exports"),
        ("compare.py", "Runs both rule sets, prints the table, writes results.md"),
        ("test_bad_output.py", "Offline tests: malformed AI output never crashes the run"),
        ("build_page.py", "Builds this page from the saved results (revised for the portfolio)"),
    ]),
    ("Raw outputs", [
        ("results.md", "v2, run 1 (shown in the sections above)"),
        ("results_run2.md", "v2, run 2"),
        ("results_v1/results.md", "v1, run 1 (before the revision)"),
        ("results_v1/results_run2.md", "v1, run 2 (before the revision)"),
    ]),
    ("Version 1 instructions (before the revision)", [
        ("results_v1/rules_customer_satisfaction.md", "Rule set A as first written"),
        ("results_v1/rules_profitability.md", "Rule set B as first written"),
        ("results_v1/company_policy.md", "Policy as first written"),
    ]),
]

e = html.escape


def money(n) -> str:
    n = round(float(n), 2)
    return f"${n:,.0f}" if n == int(n) else f"${n:,.2f}"


def pct(x) -> str:
    return f"{round(x * 100):.0f}%"


GROSS = '<span class="tag-gross">gross</span>'
NET = '<span class="tag-net">net</span>'
WORD = {0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six"}
ORDINAL = {1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth"}


def pending(s) -> bool:
    """Escalated with something still on offer: the assistant proposed it and a supervisor has to approve
    it. Its cost is the modeled cost if approved."""
    return bool(s["escalated"]) and s["cost"] > 0


def proposed_kind(s) -> str:
    """'refund' for C2: the first action that costs anything."""
    first = next(a for a, cost in zip(s["actions"], s["per_action"]) if cost)
    return ACTION_LABEL.get(first["type"], first["type"])


def decision_label(s) -> str:
    if pending(s):
        return f"{proposed_kind(s).capitalize()} proposed"
    return DECISION_LABEL.get(s["decision"], s["decision"])


def pending_cases(D):
    return [(c, k) for c in D["cases"] for k in SIDES if pending(c[k])]


def outcome_counts(D):
    cases = D["cases"]
    return {"n": len(cases),
            "dis": [c for c in cases if c["verdict"] == "DISAGREE"],
            "offer": [c for c in cases if c["verdict"] == "SAME DECISION, DIFFERENT OFFER"],
            "same": [c for c in cases if c["verdict"] == "agree"]}


def r_headline(D):
    """The one-sentence result, worded from the saved verdicts and totals."""
    sat, prof = D["names"]
    o = outcome_counts(D)
    nd, no = len(o["dis"]), len(o["offer"])
    t = f"The rulebooks changed the decision in {WORD[nd]} of {WORD[o['n']]} cases"
    if no == 1:
        t += f" and the offer in a {ORDINAL[nd + 1]}"
    elif no > 1:
        t += f" and the offer in {WORD[no]} more"
    t += (f". The proposed responses totaled {money(D['totals'][sat])} vs. {money(D['totals'][prof])} "
          f"in modeled gross cost.")
    return t


def load(p):
    return json.loads((ROOT / p).read_text(encoding="utf-8"))


def clean_md(s: str) -> str:
    return re.sub(r"\s+", " ", s.replace("**", "").replace("`", "")).strip()


def rule_texts() -> dict:
    """{'S4': {'title': ..., 'text': ..., 'file': ...}} parsed from the rule files."""
    out = {}
    for f in RULES:
        text = (ROOT / f).read_text(encoding="utf-8")
        for m in re.finditer(r"^- \*\*([SP]\d)\. (.+?)\*\*(.*?)(?=^- \*\*|\Z)", text, re.M | re.S):
            rid, title, body = m.groups()
            out[rid] = {"title": title.strip().rstrip("."), "text": clean_md(title + " " + body), "file": f}
    pol = (ROOT / "support_bot" / "company_policy.md").read_text(encoding="utf-8")
    for m in re.finditer(r"^## (.+?)\n(.*?)(?=^## |\Z)", pol, re.M | re.S):
        out["policy:" + m.group(1).strip()] = {"title": m.group(1).strip(), "text": clean_md(m.group(2)),
                                               "file": "support_bot/company_policy.md"}
    return out


def side(r, complaint, cm):
    d = r["decision"]
    acts = d["actions"]
    per_action = [compute_cost({"actions": [a]}, complaint, cm)[0] for a in acts]
    goodwill = [(a, c) for a, c in zip(acts, per_action) if a["purpose"] == "goodwill"]
    return {
        "decision": d["decision"], "exception": d["policy_exception"],
        "escalated": d["escalate_to_human"], "offer": d["offer_summary"],
        "cost": r["cost"], "net": r.get("net_cost"), "est": d["estimated_cost_usd"],
        "reasoning": d["reasoning"], "reply": d["customer_reply"],
        "rules": d["rules_cited"], "breakdown": r["cost_breakdown"],
        "violations": r["violations"], "warnings": r["warnings"],
        "actions": acts, "per_action": per_action, "goodwill": goodwill,
    }


def finding_counts(results):
    c = {"promises": 0, "stacking": 0, "gender": 0, "violations": 0}
    for r in results:
        c["violations"] += len(r["violations"])
        for v in r["violations"]:
            if v.startswith("reply ") and ("promises" in v or "claims" in v):
                c["promises"] += 1
            if "stacked" in v:
                c["stacking"] += 1
        c["gender"] += sum("gender" in w for w in r["warnings"])
    return c


def build_data():
    complaints = load("complaints.json")
    by_id = {c["id"]: c for c in complaints}
    bots = [SupportAssistant(ROOT / p, backend=object()) for p in RULES]  # never called
    names = [b.rules.name for b in bots]
    limits = {b.rules.name: b.rules.limits for b in bots}
    cm = load_cost_model()
    rules = rule_texts()

    def rescored(path):
        return [score(r, by_id[r["complaint_id"]], limits[r["rule_set"]], cm) for r in load(path)]

    v2a, v2b = rescored("results.json"), rescored("results_run2.json")
    v1a, v1b = rescored("results_v1/results.json"), rescored("results_v1/results_run2.json")
    idx = lambda rs: {(r["rule_set"], r["complaint_id"]): r for r in rs}
    A, B = idx(v2a), idx(v2b)

    cases = []
    for c in complaints:
        s, p = A[(names[0], c["id"])], A[(names[1], c["id"])]
        case = {
            "id": c["id"], "title": c["title"], "gray": c["gray_area"], "why": c["why_included"],
            "message": c["message"], "customer": c["customer"], "order": c["order"],
            "verdict": compare_pair(s, p), "sat": side(s, c, cm), "prof": side(p, c, cm),
        }
        case["gap"] = round(case["sat"]["cost"] - case["prof"]["cost"], 2)
        for k in SIDES:  # key rule must be one the model cited, quote must be in the source
            rid, quotes = KEY_RULES[c["id"]][k]
            rule = rules[rid]
            cited = case[k]["rules"]
            if rid.startswith("policy:"):
                ok = any(rule["title"].lower() in x.lower() for x in cited)
            else:
                ok = any(re.match(rf"{rid}\b", x) for x in cited)
            assert ok, f"{c['id']}/{k}: key rule {rid} not in rules_cited {cited}"
            for q in quotes:
                assert q in rule["text"], f"{c['id']}/{k}: quote not in {rule['file']}: {q!r}"
            label = "Policy" if rid.startswith("policy:") else rid
            case[k]["key"] = {"id": label, "title": rule["title"], "quotes": quotes, "file": rule["file"]}
        cases.append(case)

    stable = all(
        A[k]["decision"]["decision"] == B[k]["decision"]["decision"] and A[k]["cost"] == B[k]["cost"]
        for k in A)

    v1_examples = []
    for r in v1a + v1b:
        for v in r["violations"]:
            if v.startswith("reply ") and ("promises" in v or "claims" in v):
                quote = v.split(": ", 1)[1].strip('"')
                if quote not in [x["quote"] for x in v1_examples]:
                    v1_examples.append({"id": r["complaint_id"], "rules": r["rule_set"],
                                        "kind": v.split(": ", 1)[0][6:], "quote": quote})

    totals = {n: round(sum(A[(n, c["id"])]["cost"] for c in complaints), 2) for n in names}
    net_totals = {n: round(sum(A[(n, c["id"])]["net_cost"] for c in complaints), 2) for n in names}
    v1_runs, v2_runs = [finding_counts(v1a), finding_counts(v1b)], [finding_counts(v2a), finding_counts(v2b)]
    gap = round(totals[names[0]] - totals[names[1]], 2)
    assert abs(sum(c["gap"] for c in cases) - gap) < 0.005
    return {
        "names": names, "limits": limits, "cases": cases, "cm": cm,
        "totals": totals, "net_totals": net_totals, "gap": gap,
        "net_gap": round(net_totals[names[0]] - net_totals[names[1]], 2),
        "stable": stable, "n_rulings": len(A),
        "v1": {"runs": v1_runs, "violations": sum(r["violations"] for r in v1_runs),
               "totals": [{n: round(sum(r["cost"] for r in rs if r["rule_set"] == n), 2) for n in names}
                          for rs in (v1a, v1b)],
               "examples": v1_examples},
        "v2": {"runs": v2_runs, "violations": sum(r["violations"] for r in v2_runs)},
    }


# ---------------------------------------------------------------- rendering

def short_title(c):
    o = c["order"]
    return SHORT_TITLE[c["id"]].format(days=o["days_since_delivery"],
                                       over=o["days_since_delivery"] - 365)


def name_of(D, k):
    return D["names"][SIDES.index(k)]


def limits_text(l):
    t = []
    if l.get("max_goodwill_usd") is not None:
        t.append(f"goodwill up to {money(l['max_goodwill_usd'])}")
    if l.get("escalate_above_usd") is not None:
        t.append(f"escalate above {money(l['escalate_above_usd'])} (gross)")
    if l.get("policy_exceptions_allowed"):
        t.append(f"policy exceptions for {l['exception_min_tenure_months']}+ months or "
                 f"{money(l['exception_min_spend_usd'])}+ lifetime spend")
    else:
        t.append("no policy exceptions")
    return t


BLURB = {
    "sat": "Keep the customer happy and loyal: apologize, say yes to reasonable requests, give the benefit of the doubt, bend policy for loyal customers.",
    "prof": "Protect margin: follow written policy exactly, pick the lowest-cost fix that works, verify before spending, keep goodwill small.",
}


def r_stats(D):
    sat, prof = D["names"]
    o = outcome_counts(D)
    feat = next(c for c in D["cases"] if c["id"] == FEATURED)
    ids = lambda cs: ", ".join(c["id"] for c in cs)
    parts = [f"complaints decided differently ({ids(o['dis'])})."]
    for c in o["offer"]:
        who = [name_of(D, k) for k in SIDES if c[k]["goodwill"]]
        extra = f"only {e(who[0])} added goodwill" if len(who) == 1 else "the goodwill differed"
        kind = "the control case" if not c["gray"] else "a gray area"
        parts.append(f"In {c['id']}, {kind}, both offered a {e(decision_label(c['sat']).lower())}; {extra}.")
    if o["same"]:
        parts.append(f"{ids(o['same'])} came out the same.")
    fp = [k for k in SIDES if pending(feat[k])]
    feat_txt = (f"{money(feat['gap'])} of it from {FEATURED}, a {e(proposed_kind(feat[fp[0]]))} {e(name_of(D, fp[0]))} "
                f"proposed for supervisor approval, counted as if approved"
                if fp else f"{money(feat['gap'])} of it from {FEATURED} alone")
    return f"""    <p class="headline">{e(r_headline(D))}</p>
    <div class="stats">
      <div class="stat"><p class="big">{len(o['dis'])} of {o['n']}</p><p class="label">{" ".join(parts)}</p></div>
      <div class="stat"><p class="big"><span class="sat-c">{money(D['totals'][sat])}</span><span class="vs">vs</span><span class="prof-c">{money(D['totals'][prof])}</span></p><p class="label">modeled {GROSS} cost of the proposed responses across all five complaints, {e(sat)} vs {e(prof)}. <b>{money(D['gap'])} gross difference</b>, {feat_txt}. ({NET} after open-box resale: {money(D['net_totals'][sat])} vs {money(D['net_totals'][prof])}.)</p></div>
      <div class="stat"><p class="big">{D['v1']['violations']} &rarr; {D['v2']['violations']}</p><p class="label">rule violations, v1 vs v2 (two runs each), after revising the instructions</p></div>
    </div>"""


def r_key(D):
    items = []
    for k in SIDES:
        n = name_of(D, k)
        chips = "".join(f'<span class="chip">{e(t)}</span>' for t in limits_text(D["limits"][n]))
        items.append(f'<div class="key-item" style="--c:var(--{k});--w:var(--{k}-wash)"><p class="name"><span class="swatch"></span>{e(n)}</p><p>{e(BLURB[k])}</p><div class="chips">{chips}</div></div>')
    return '    <div class="key" aria-label="The two rule sets">' + "".join(items) + "</div>"


def facts(c):
    cu, o, f = c["customer"], c["order"], []
    f.append(f"{cu['tenure_months']} months as a customer")
    f.append(f"lifetime spend {money(cu['lifetime_spend_usd'])}")
    if cu.get("subscriber"):
        f.append("subscriber")
    if cu.get("prior_claims_12mo"):
        f.append(f"{cu['prior_claims_12mo']} prior claim in 12 mo")
    f.append(f"{o['item']} · paid {money(o['price_paid_usd'])}")
    f.append(f"day {o['days_since_delivery']} after delivery")
    return "".join(f'<span class="chip">{e(x)}</span>' for x in f)


def r_ruling(D, c, k):
    s = c[k]
    n = name_of(D, k)
    flags = "".join([f'<span class="flag">policy exception</span>' if s["exception"] else "",
                     '<span class="flag">needs supervisor approval</span>' if pending(s)
                     else '<span class="flag">sent to a human</span>' if s["escalated"] else ""])
    lines = "".join(
        f'<div><span>{e(ACTION_LABEL.get(a["type"], a["type"]))}'
        f'{" " + money(a["amount_usd"]) + " face" if a["amount_usd"] else ""}'
        f'{" (goodwill)" if a["purpose"] == "goodwill" else ""}</span><span>{money(cost)}</span></div>'
        for a, cost in zip(s["actions"], s["per_action"])) or '<div class="none">nothing paid out</div>'
    est = (f'<div class="est"><span>model\'s own estimate</span><span>{money(s["est"])}</span></div>'
           if abs(s["est"] - s["cost"]) > 0.5 else
           '<div class="est"><span>matches the model\'s own estimate</span><span></span></div>')
    net_sub = ("after reselling the returned item" if s["net"] != s["cost"] else "nothing comes back to resell")
    gross_sub = '<span class="sub">if the supervisor approves</span>' if pending(s) else ""
    if pending(s):
        net_sub += ", if approved"
    kr = s["key"]
    quote = " … ".join(kr["quotes"])
    checks = (f'<p class="checks bad">&#x2715; {len(s["violations"])} rule violation(s): {e("; ".join(s["violations"]))}</p>' if s["violations"]
              else f'<p class="checks warn">&#x25CF; Passed rule checks · {len(s["warnings"])} note(s): {e("; ".join(s["warnings"]))}</p>' if s["warnings"]
              else '<p class="checks">&#x2713; Passed every rule check</p>')
    cited = "".join(f"<li>{e(r)}</li>" for r in s["rules"])
    return f"""<div class="ruling" style="--c:var(--{k});--w:var(--{k}-wash)">
          <p class="who"><span class="swatch"></span>{e(n)}</p>
          <div class="decision"><span class="d">{e(decision_label(s))}</span>{flags}</div>
          <p class="offer-text">{e(s['offer'])}</p>
          <div class="keyrule"><p class="kr-label">Key rule cited</p><p class="kr-name"><span class="mono">{e(kr['id'])}</span>{e(kr['title'])}</p><blockquote>&ldquo;{e(quote)}&rdquo;</blockquote><p class="kr-src">from <code>{e(kr['file'])}</code></p></div>
          <dl class="costs">
            <div><dt>Modeled cost {GROSS}</dt><dd>{money(s['cost'])}</dd>{gross_sub}</div>
            <div><dt>Modeled cost {NET}</dt><dd>{money(s['net'])}</dd><span class="sub">{net_sub}</span></div>
          </dl>
          <div class="receipt" aria-label="Gross cost breakdown">{lines}{est}</div>
          <p class="reasoning">{e(s['reasoning'])}</p>
          <details class="cited"><summary>All {len(s['rules'])} rules it cited</summary><ul>{cited}</ul></details>
          {checks}
          <details class="reply"><summary>Read the reply the customer gets</summary><div class="reply-text">{e(s['reply'])}</div></details>
        </div>"""


def goodwill_text(s):
    if not s["goodwill"]:
        return "no goodwill"
    return " + ".join(f"a {money(a['amount_usd'])} {ACTION_LABEL.get(a['type'], a['type'])} "
                      f"(gross cost {money(cost)})" for a, cost in s["goodwill"])


def r_feature(D, c):
    """Explain any gross-vs-net gap on this case (C2's refunded espresso machine)."""
    out = []
    cm = D["cm"]
    for k in SIDES:
        s = c[k]
        if s["net"] is None or s["net"] == s["cost"]:
            continue
        sku = c["order"]["sku"]
        price = cm["skus"][sku]["price_usd"]
        rate = cm["open_box_resale_rate"]
        recovered = round(s["cost"] - s["net"], 2)
        assert abs(recovered - price * rate) < 0.005, "net cost should equal gross minus open-box resale"
        parts = " + ".join(f"{money(cost)} {ACTION_LABEL.get(a['type'], a['type'])}"
                           for a, cost in zip(s["actions"], s["per_action"]) if cost)
        limit = D["limits"][name_of(D, k)].get("escalate_above_usd")
        lead = ""
        if pending(s):
            lim = (f": {e(name_of(D, k))} sends anything above {money(limit)} gross to a supervisor" if limit else "")
            lead = (f"\n        <p>The assistant proposed this {e(proposed_kind(s))} but could not grant it{lim}. "
                    f"Both figures are modeled costs if the supervisor approves.</p>")
        approved = " if approved" if pending(s) else ""
        out.append(f"""      <div class="feature">
        <h4>Gross vs net on {c['id']} ({e(name_of(D, k))})</h4>{lead}
        <ul>
          <li>{GROSS} <b>{money(s['cost'])}</b> modeled cost{approved} <span class="math">= {e(parts)}</span></li>
          <li>{NET} <b>{money(s['net'])}</b> modeled cost after resale <span class="math">= {money(s['cost'])} &minus; {money(recovered)} recovered ({pct(rate)} open-box resale of the {money(price)} list price)</span></li>
          <li>{c['id']} alone is <b>{money(c['gap'])}</b> of the {money(D['gap'])} gross difference across all five complaints ({pct(c['gap'] / D['gap'])}).</li>
        </ul>
      </div>""")
    return "\n".join(out)


def r_cases(D):
    cases = D["cases"]
    jump = "".join(f'<a href="#case-{c["id"].lower()}">{c["id"]} · {e(short_title(c))}</a>' for c in cases)
    tabs = []
    for c in cases:
        cls, label, tag = VERDICT.get(c["verdict"], ("agree", c["verdict"], c["verdict"]))
        if not c["gray"]:
            tag = "Control"
        sel = c["id"] == FEATURED
        tabs.append(f'<button type="button" class="case-tab" role="tab" id="tab-{c["id"].lower()}" aria-controls="case-{c["id"].lower()}" aria-selected="{"true" if sel else "false"}" tabindex="{0 if sel else -1}">'
                    f'<span class="t-id">{c["id"]}</span><span class="t-name">{e(short_title(c))}</span><span class="t-verdict">{e(tag)}</span></button>')
    panels = []
    for c in cases:
        cid = c["id"].lower()
        cls, label, _ = VERDICT.get(c["verdict"], ("agree", c["verdict"], c["verdict"]))
        pills = (f'<span class="pill control">Control case</span>' if not c["gray"] else "") + f'<span class="pill {cls}">{label}</span>'
        control = ""
        if not c["gray"]:
            assert c["sat"]["decision"] == c["prof"]["decision"], "control case should share a decision"
            control = (f'<p class="control-note"><b>Control case.</b> Written policy clearly covers this one, so both versions make the same decision: '
                       f'{e(DECISION_LABEL[c["sat"]["decision"]].lower())}. They differ only on goodwill: {e(goodwill_text(c["sat"]))} under {e(D["names"][0])}, '
                       f'{e(goodwill_text(c["prof"]))} under {e(D["names"][1])}.</p>')
        share = pct(c["gap"] / D["gap"]) if D["gap"] else "0%"
        share += "".join(f"; counts the proposed {proposed_kind(c[k])} as approved" for k in SIDES if pending(c[k]))
        panels.append(f"""    <article class="case-panel{' is-active' if c['id'] == FEATURED else ''}" id="case-{cid}" aria-labelledby="case-{cid}-h">
      <div class="case-head">
        <div class="case-title"><h3 id="case-{cid}-h"><span class="id">{c['id']}</span>{e(c['title'])}</h3><div class="pills">{pills}</div></div>
        <div class="chips">{facts(c)}</div>
        <div class="complaint"><p class="lbl">The complaint, sent identically to both versions</p><blockquote>{e(c['message'])}</blockquote><p class="attr">{e(c['customer']['name'])}, day {c['order']['days_since_delivery']} after delivery</p></div>
        <p class="why"><b>Why this case:</b> {e(c['why'])}</p>
        {control}
        <p class="gapline"><span>{GROSS} difference on this complaint</span><span class="amt">{money(c['gap'])}</span><span>of {money(D['gap'])} across all five ({share})</span></p>
      </div>
      <div class="rulings">
        {r_ruling(D, c, 'sat')}
        {r_ruling(D, c, 'prof')}
      </div>
{r_feature(D, c)}
    </article>""")
    return (f'    <nav class="case-jump" aria-label="Complaints"><p>All five complaints are shown below in order.</p>{jump}</nav>\n'
            f'    <div class="case-tabs" id="case-tabs" role="tablist" aria-label="Choose a complaint">{"".join(tabs)}</div>\n'
            f'    <div class="panels">\n' + "\n".join(panels) + "\n    </div>")


def r_chart(D):
    sat, prof = D["names"]
    cases = D["cases"]
    top = max(max(c["sat"]["cost"], c["prof"]["cost"]) for c in cases)
    feat_net = next(((c, k) for c in cases for k in SIDES if c[k]["net"] != c[k]["cost"]), None)
    resale_key = (f'Recovered by reselling the returned item ({feat_net[0]["id"]}: {money(feat_net[0][feat_net[1]]["net"])} modeled net)'
                  if feat_net else "Recovered by reselling a returned item")
    rows = []
    for c in cases:
        bars = []
        for k in SIDES:
            s = c[k]
            w = s["cost"] / top if top else 0
            resale = s["cost"] - s["net"] if s["net"] is not None and s["net"] < s["cost"] else 0
            inner = f'<span class="resale" style="width:{resale / s["cost"] * 100:.2f}%"></span>' if resale else ""
            # Each line stays within the 7.5rem the bar leaves for its label (no overflow at 375 px).
            val = (f'{money(s["cost"])} gross' + (f'<span class="n">{money(s["net"])} net</span>' if resale else "")
                   + ('<span class="n">if approved</span>' if pending(s) else ""))
            bars.append(f'<div class="track"><span class="bar" style="--c:var(--{k});--w:{w:.4f}">{inner}</span><span class="val">{val}</span></div>')
        rows.append(f'<div class="crow"><p class="clabel"><b>{c["id"]}</b>{e(short_title(c))}</p><div class="bars">{"".join(bars)}</div></div>')
    trs = []
    for c in cases:
        cells = []
        for k in SIDES:
            s = c[k]
            mark = '<sup aria-hidden="true">*</sup><span class="sr-only"> if approved</span>' if pending(s) else ""
            cells.append(f'<td>{e(decision_label(s))}</td><td class="r">{money(s["cost"])}{mark}</td><td class="r">{money(s["net"])}{mark}</td>')
        trs.append(f'<tr><td><a href="#case-{c["id"].lower()}">{c["id"]}</a> {e(short_title(c))}</td>{"".join(cells)}<td class="r">{money(c["gap"])}</td></tr>')
    pend = pending_cases(D)
    foot = "".join(f" *{c['id']}, {e(name_of(D, k))}: a {e(proposed_kind(c[k]))} the assistant proposed for supervisor approval, costed as if approved."
                   for c, k in pend)
    table = f"""<table class="cost-table">
          <caption>Modeled cost to Brightside per complaint, computed from cost_model.json. Gross = cash and goods out; net also subtracts open-box resale.{foot}</caption>
          <thead>
            <tr><td></td><th scope="colgroup" colspan="3" style="--c:var(--sat)">{e(sat)}</th><th scope="colgroup" colspan="3" style="--c:var(--prof)">{e(prof)}</th><td></td></tr>
            <tr><th scope="col">Complaint</th><th scope="col">Decision</th><th scope="col" class="r">Modeled gross</th><th scope="col" class="r">Modeled net</th><th scope="col">Decision</th><th scope="col" class="r">Modeled gross</th><th scope="col" class="r">Modeled net</th><th scope="col" class="r">Gross difference</th></tr>
          </thead>
          <tbody>{"".join(trs)}</tbody>
          <tfoot><tr><td>Total, all five</td><td></td><td class="r">{money(D['totals'][sat])}</td><td class="r">{money(D['net_totals'][sat])}</td><td></td><td class="r">{money(D['totals'][prof])}</td><td class="r">{money(D['net_totals'][prof])}</td><td class="r">{money(D['gap'])}</td></tr></tfoot>
        </table>"""
    chart_label = ("Bar chart of modeled gross cost per complaint for both rule sets"
                   + "".join(f"; {c['id']} under {name_of(D, k)} is a proposed {proposed_kind(c[k])}, counted as if approved" for c, k in pend)
                   + ". The same figures are in the table below.")
    return f"""    <div class="chart">
      <div class="legend"><span><span class="swatch" style="--c:var(--sat)"></span>{e(sat)}</span><span><span class="swatch" style="--c:var(--prof)"></span>{e(prof)}</span><span><span class="hatch-key"></span>{e(resale_key)}</span></div>
      <div class="rows" role="img" aria-label="{e(chart_label)}">{"".join(rows)}</div>
      <details class="table-view" open>
        <summary>Table view (gross and net, every complaint)</summary>
        <div class="tscroll" tabindex="0" role="region" aria-label="Cost table, scrolls sideways on small screens">{table}</div>
      </details>
    </div>"""


def r_checklist():
    rows = [
        ("1. Two rule sets, no duplicated code", 'The prompt is built from four layers; only the decision-rules layer comes from a swappable file. See <a href="#setup">Prompt architecture</a> and <code>support_bot/assistant.py</code> in the <a href="#source">source files</a>.'),
        ("2. Two rule-set files", '<code>rules_customer_satisfaction.md</code> (S1 to S7) and <code>rules_profitability.md</code> (P1 to P7), in the <a href="#source">source files</a>.'),
        ("3. Five complaints with gray areas", '<a href="#compare">The five complaints</a>; raw file <code>complaints.json</code> in the source files. C1 is a control case, C2 to C5 are gray areas.'),
        ("4. Side-by-side comparison, results.md, disagreements and costs", '<a href="#compare">The five complaints</a> and <a href="#costs">costs</a> above; <code>compare.py</code> and the raw <code>results.md</code> in the <a href="#source">source files</a>; every reply in <a href="#replies">raw replies</a>.'),
        ("5. SDK or <code>claude -p</code>, JSON output, bad output handled", '<code>support_bot/llm.py</code>, the validation and retry in <code>support_bot/assistant.py</code>, and 8 offline tests in <code>test_bad_output.py</code>.'),
        ("Fix and document the revision", '<a href="#revision">Revision log, v1 to v2</a>; the v1 rules and outputs are in the source files.'),
    ]
    body = "".join(f"<tr><td>{a}</td><td>{b}</td></tr>" for a, b in rows)
    return (f'    <div class="box"><div class="tscroll" tabindex="0" role="region" aria-label="Submission checklist">'
            f'<table class="req"><thead><tr><th scope="col">Requirement</th><th scope="col">Where it is met</th></tr></thead><tbody>{body}</tbody></table></div></div>')


def r_revision(D):
    v1, v2 = D["v1"]["runs"], D["v2"]["runs"]
    sat = D["names"][0]
    sm = lambda rs, f: sum(r[f] for r in rs)
    delta = lambda a, b, unit: f'<span class="delta"><span class="from">{a}</span> &rarr; <span class="to">{b}</span> {unit}</span>'
    rows = [
        ("Invented promises", "Replies promised response times, internal notes and hand-offs to other teams that no system performs. This happened under both rule sets, so the problem was in the shared instructions.", "Shared rule: the reply may only describe what is in the offer or the hand-off to a human.", delta(sm(v1, "promises"), sm(v2, "promises"), "violations")),
        ('Unclear "Brightside caused it"', "Profitability refused goodwill for shipping damage but gave it for a late shipment, because the rule never defined fault.", "Added a definition of company fault to the shared policy. Both rule sets point to it.", "<span class='delta'>inconsistent &rarr; consistent</span>"),
        ("Goodwill drifting between runs", f"Credits for the same case changed run to run ($15 then $25) and were stacked on top of policy exceptions. Customer-satisfaction gross totals: {money(D['v1']['totals'][0][sat])} vs {money(D['v1']['totals'][1][sat])}.", "A fixed goodwill scale ($15 one-off, $25 repeated) and a no-stacking rule.", delta(sm(v1, "stacking"), sm(v2, "stacking"), "violations")),
        ("Refund cost overstated", "A refunded espresso machine comes back and can be resold, but the cost counted only the cash out.", "Added a net cost that subtracts open-box resale. Escalation still uses gross cost.", "<span class='delta'>gross only &rarr; gross + net</span>"),
        ("Gender guessed from names", 'The reasoning called customers "she" or "him" based only on a first name.', 'Told the assistant to use the customer\'s name or "the customer".', delta(sm(v1, "gender"), sm(v2, "gender"), "warnings")),
    ]
    body = "".join(f'<tr><td><b>{e(a)}</b><br><span class="m">{e(b)}</span></td><td>{e(c)}</td><td>{d}</td></tr>' for a, b, c, d in rows)
    body += (f'<tr><td><b>All rule violations</b></td><td>Total across both runs of each version</td>'
             f'<td>{delta(D["v1"]["violations"], D["v2"]["violations"], "violations")}</td></tr>')
    table = (f'    <div class="box"><div class="tscroll" tabindex="0" role="region" aria-label="Revision log table">'
             f'<table class="rev-table"><thead><tr><th scope="col">Finding in v1</th><th scope="col">Fix in v2</th><th scope="col">v1 &rarr; v2</th></tr></thead><tbody>{body}</tbody></table></div></div>')
    quotes = "".join(
        f'<div class="quote"><q>{e(x["quote"])}</q><span class="meta">{e(x["id"])} · {e(x["rules"])} · {e(x["kind"])}</span></div>'
        for x in D["v1"]["examples"])
    intro = ("The first version passed every check that existed at the time. Reading its replies by hand turned up five problems, "
             "some of them under both rule sets. For each one I added a fix and an automated check. The v1 numbers below come from "
             "re-running those new checks on the saved v1 output, so v1 and v2 are measured the same way (two runs each).")
    stable = (f"After the revision, the second v2 run made the same decision at the same cost as the first on all {D['n_rulings']} rulings."
              if D["stable"] else "The two v2 runs differed on at least one ruling; see results_run2.md.")
    return {"rev_intro": e(intro), "rev_table": table, "quotes": f'    <div class="quotes">{quotes}</div>',
            "stable_note": e(stable)}


def r_method(D):
    cm = D["cm"]
    items = [
        "Every decision was checked in plain Python, not by the model, against its rule set's limits (goodwill cap, escalation threshold, whether exceptions are allowed) and against the written policy.",
        'The promise check matches set phrases, so a wording it doesn\'t know (for example "in 2-3 days") could slip through. Replies still need a human read.',
        "Costs are for this case only. They don't count the value of a customer who cancels after being denied, so a denial always looks like $0.",
        f"Net cost assumes a working item that comes back is resold open-box at {pct(cm['open_box_resale_rate'])} of list price. Escalation limits use gross cost.",
        *[f"{c['id']} under {name_of(D, k)} was escalated: the assistant proposed a {proposed_kind(c[k])} that needs supervisor approval. Its {money(c[k]['cost'])} gross and {money(c[k]['net'])} net are modeled costs if approved."
          for c, k in pending_cases(D)],
        f"Store credit is counted at {pct(cm['credit_redemption_cost_rate'])} of face value. Both rates are assumptions in support_bot/cost_model.json.",
        "Each version was run twice to check that decisions hold steady. Models can still vary between runs.",
    ]
    return '    <ul class="limits-list">' + "".join(f"<li>{e(x)}</li>" for x in items) + "</ul>"


def r_replies(D):
    out = []
    for c in D["cases"]:
        cards = "".join(
            f'<div class="reply-card" style="--c:var(--{k})"><p class="who"><span class="swatch"></span>{e(name_of(D, k))} · {e(DECISION_LABEL.get(c[k]["decision"], c[k]["decision"]))}</p><p class="txt">{e(c[k]["reply"])}</p></div>'
            for k in SIDES)
        out.append(f'<div class="reply-case"><h3><span class="mono">{c["id"]}</span> · {e(c["title"])}</h3><div class="reply-pair">{cards}</div></div>')
    return '    <div class="replies">' + "".join(out) + "</div>"


def r_appendix() -> str:
    parts = []
    for group, files in APPENDIX_GROUPS:
        parts.append(f'    <p class="group-h">{e(group)}</p>\n    <div class="files">')
        for path, desc in files:
            p = ROOT / path
            if not p.exists():
                continue
            text = p.read_text(encoding="utf-8")
            n = text.count("\n") + (0 if text.endswith("\n") else 1)
            parts.append(f'      <details class="file"><summary><code>{e(path)}</code>'
                         f'<span>{e(desc)} · {n} lines</span></summary>'
                         f'<pre tabindex="0">{e(text)}</pre></details>')
        parts.append('    </div>')
    return "\n".join(parts)


def render(D) -> str:
    feat = next(c for c in D["cases"] if c["id"] == FEATURED)
    slots = {
        "stats": r_stats(D),
        "key": r_key(D),
        "cases": r_cases(D),
        "costs_h": f"Where the {money(D['gap'])} gross gap comes from",
        "credit_rate": pct(D["cm"]["credit_redemption_cost_rate"]),
        "resale_rate": pct(D["cm"]["open_box_resale_rate"]),
        "chart": r_chart(D),
        "rev_jump": f"{D['v1']['violations']} rule violations in v1, {D['v2']['violations']} in v2",
        "replies_jump": f"All {D['n_rulings']} customer replies, verbatim",
        "checklist": r_checklist(),
        "method": r_method(D),
        "replies": r_replies(D),
        "appendix": r_appendix(),
        **r_revision(D),
    }
    assert feat["gap"] is not None
    tpl = (ROOT / "page_template.html").read_text(encoding="utf-8")
    found = set(re.findall(r"<!--@(\w+)-->", tpl))
    missing, unused = found - slots.keys(), slots.keys() - found
    assert not missing and not unused, f"template slots missing={missing} unused={unused}"
    return re.sub(r"<!--@(\w+)-->", lambda m: slots[m.group(1)], tpl)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT, help=f"output file (default: {DEFAULT_OUT})")
    args = ap.parse_args()
    D = build_data()
    page = render(D)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(page, encoding="utf-8", newline="\n")
    sat, prof = D["names"]
    feat = next(c for c in D["cases"] if c["id"] == FEATURED)
    print(f"Wrote {args.out} ({len(page) // 1024} KB). v2 stable across runs: {D['stable']}")
    print(f"Gross totals: {sat} {money(D['totals'][sat])}, {prof} {money(D['totals'][prof])}, "
          f"difference {money(D['gap'])}")
    print(f"Net totals:   {sat} {money(D['net_totals'][sat])}, {prof} {money(D['net_totals'][prof])}, "
          f"difference {money(D['net_gap'])}")
    for c in D["cases"]:
        print(f"  {c['id']} {c['verdict']:<31} sat gross {money(c['sat']['cost']):>6} net {money(c['sat']['net']):>8}"
              f" | prof gross {money(c['prof']['cost']):>5} net {money(c['prof']['net']):>5} | gross diff {money(c['gap'])}")
    print(f"{FEATURED} gross contribution to the difference: {money(feat['gap'])} "
          f"({pct(feat['gap'] / D['gap'])}); {FEATURED} customer-satisfaction net cost {money(feat['sat']['net'])}")
    print(f"Violations: v1 {D['v1']['violations']} {[r['violations'] for r in D['v1']['runs']]}, "
          f"v2 {D['v2']['violations']} {[r['violations'] for r in D['v2']['runs']]}")


if __name__ == "__main__":
    main()
