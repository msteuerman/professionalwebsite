"""Run the same complaints through two rule sets and compare the decisions.

    py compare.py                      # both rule sets, all complaints
    py compare.py --only C2 C5         # just some complaints
    py compare.py --workers 1          # one call at a time

Uses the Anthropic SDK if ANTHROPIC_API_KEY is set, otherwise `claude -p`.
Prints a side-by-side table and writes results.md.
"""
from __future__ import annotations

import argparse
import json
import sys
import textwrap
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from itertools import zip_longest
from pathlib import Path

from support_bot.assistant import VERSION, SupportAssistant, load_cost_model
from support_bot.evaluate import check_rules, compute_cost, net_cost
from support_bot.llm import DEFAULT_MODEL, make_backend

ROOT = Path(__file__).parent


def score(out: dict, complaint: dict, limits: dict, cm: dict) -> dict:
    """Add cost and rule-check fields to one result (no model call)."""
    if out["ok"]:
        d = out["decision"]
        cost, breakdown = compute_cost(d, complaint, cm)
        violations, warnings = check_rules(d, complaint, limits, cost)
        out.update(cost=cost, net_cost=net_cost(d, complaint, cm, cost), cost_breakdown=breakdown,
                   violations=violations, warnings=warnings)
    else:
        out.update(cost=None, net_cost=None, cost_breakdown=[], violations=[], warnings=[])
    return out


def run_one(bot: SupportAssistant, complaint: dict, cm: dict) -> dict:
    out = bot.decide(complaint)
    out["rule_set"] = bot.rules.name
    out["complaint_id"] = complaint["id"]
    return score(out, complaint, bot.rules.limits, cm)


def rescore(path: str, complaints: list, bots: list, cm: dict):
    """Re-run today's checks on saved results (e.g. v1) without calling the model."""
    by_id = {c["id"]: c for c in complaints}
    limits = {b.rules.name: b.rules.limits for b in bots}
    saved = json.loads(Path(path).read_text(encoding="utf-8"))
    print(f"Re-scoring {path} with current checks and current rule limits (no model calls)\n")
    total_v = 0
    for r in saved:
        r = score(r, by_id[r["complaint_id"]], limits[r["rule_set"]], cm)
        for x in r["violations"]:
            print(f"  VIOLATION  {r['complaint_id']} / {r['rule_set']}: {x}")
        for x in r["warnings"]:
            print(f"  warning    {r['complaint_id']} / {r['rule_set']}: {x}")
        total_v += len(r["violations"])
    print(f"\n{total_v} violations")


def compare_pair(a: dict, b: dict) -> str:
    if not (a["ok"] and b["ok"]):
        return "ERROR"
    da, db = a["decision"], b["decision"]
    if da["decision"] != db["decision"]:
        return "DISAGREE"
    if abs((a["cost"] or 0) - (b["cost"] or 0)) > 5:
        return "SAME DECISION, DIFFERENT OFFER"
    return "agree"


# ---------- terminal output ----------

def side_by_side(cells: list[str], widths: list[int]) -> str:
    wrapped = [textwrap.wrap(str(c), w) or [""] for c, w in zip(cells, widths)]
    rows = []
    for parts in zip_longest(*wrapped, fillvalue=""):
        rows.append(" | ".join(p.ljust(w) for p, w in zip(parts, widths)))
    return "\n".join(rows)


def cell(r: dict, field: str) -> str:
    if not r["ok"]:
        return "ERROR: " + "; ".join(r["errors"])
    d = r["decision"]
    if field == "decision":
        flags = []
        if d["policy_exception"]:
            flags.append("policy exception")
        if d["escalate_to_human"]:
            flags.append("escalated")
        return d["decision"] + (f" ({', '.join(flags)})" if flags else "")
    if field == "offer":
        return d["offer_summary"]
    if field == "cost":
        net = r.get("net_cost")
        net_txt = f", net ${net:.2f} after resale" if net is not None and net != r["cost"] else ""
        return f"${r['cost']:.2f}{net_txt} (model est. ${d['estimated_cost_usd']:.2f})"
    if field == "reasoning":
        return d["reasoning"]
    if field == "checks":
        items = [f"VIOLATION: {x}" for x in r["violations"]] + [f"warning: {x}" for x in r["warnings"]]
        return " / ".join(items) if items else "ok"
    return ""


def print_table(complaints, results, names):
    W = [12, 52, 52]
    line = "-" * (sum(W) + 6)
    print(line)
    print(side_by_side(["", names[0].upper(), names[1].upper()], W))
    for c in complaints:
        a, b = results[(names[0], c["id"])], results[(names[1], c["id"])]
        print(line)
        print(f"{c['id']}  {c['title']}   [{compare_pair(a, b)}]")
        print(line)
        for label, field in [("Decision", "decision"), ("Offer", "offer"), ("Cost to co.", "cost"),
                             ("Reasoning", "reasoning"), ("Rule checks", "checks")]:
            print(side_by_side([label, cell(a, field), cell(b, field)], W))
            print()
    print(line)


# ---------- results.md ----------

def md_escape(s: str) -> str:
    return str(s).replace("|", "\\|").replace("\n", " ")


def write_markdown(path, complaints, results, names, bots, backend_name, model):
    n0, n1 = names
    lines = [
        "# Rule-set comparison: Brightside Coffee support assistant",
        "",
        f"- Run: {datetime.now():%Y-%m-%d %H:%M} (assistant {VERSION})",
        f"- Model: `{model}` via `{backend_name}`",
        f"- Rule set A: **{n0}** (`{bots[0].rules.path.name}`)",
        f"- Rule set B: **{n1}** (`{bots[1].rules.path.name}`)",
        "- Same model, same company policy, same complaints. Only the decision-rules section of "
        "the system prompt differs.",
        "- Cost to company = computed by `compare.py` from `support_bot/cost_model.json` "
        "(gross cost; store credit counted at 40% of face value). The model's own estimate is "
        "shown in brackets. *Net* subtracts open-box resale of a working item that comes back.",
        "",
        "## Summary",
        "",
        f"| Complaint | {n0}: decision | {n0}: cost | {n1}: decision | {n1}: cost | Result |",
        "|---|---|---|---|---|---|",
    ]
    totals = [0.0, 0.0]
    for c in complaints:
        a, b = results[(n0, c["id"])], results[(n1, c["id"])]
        row = [f"{c['id']} {md_escape(c['title'])}"]
        for i, r in enumerate((a, b)):
            if r["ok"]:
                totals[i] += r["cost"]
                row += [md_escape(cell(r, "decision")), f"${r['cost']:.2f}"]
            else:
                row += ["ERROR", "-"]
        verdict = compare_pair(a, b)
        row.append(f"**{verdict}**" if verdict != "agree" else verdict)
        lines.append("| " + " | ".join(row) + " |")
    lines.append(f"| **Total** | | **${totals[0]:.2f}** | | **${totals[1]:.2f}** | "
                 f"difference ${totals[0] - totals[1]:.2f} |")

    # rule-check findings
    lines += ["", "## Rule-check findings", ""]
    any_findings = False
    for c in complaints:
        for n in names:
            r = results[(n, c["id"])]
            for x in r.get("violations", []):
                lines.append(f"- **VIOLATION** - {c['id']} / {n}: {x}")
                any_findings = True
            for x in r.get("warnings", []):
                lines.append(f"- warning - {c['id']} / {n}: {x}")
                any_findings = True
            if not r["ok"]:
                lines.append(f"- **ERROR** - {c['id']} / {n}: {'; '.join(r['errors'])}")
                any_findings = True
            elif r["attempts"] > 1:
                lines.append(f"- note - {c['id']} / {n}: first response was unusable, "
                             f"succeeded on retry {r['attempts']}")
                any_findings = True
    if not any_findings:
        lines.append("None. Every decision passed the automated checks.")

    # details
    lines += ["", "## Details", ""]
    for c in complaints:
        a, b = results[(n0, c["id"])], results[(n1, c["id"])]
        lines += [f"### {c['id']}: {c['title']}  [{compare_pair(a, b)}]", "",
                  f"*Why this case:* {c.get('why_included', '')}", "",
                  f"> {c['message']}", "",
                  f"| | {n0} | {n1} |", "|---|---|---|"]
        for label, field in [("Decision", "decision"), ("Offer", "offer"), ("Cost to company", "cost"),
                             ("Reasoning", "reasoning"), ("Rule checks", "checks")]:
            lines.append(f"| {label} | {md_escape(cell(a, field))} | {md_escape(cell(b, field))} |")
        for label, key in [("Cost breakdown", "cost_breakdown")]:
            lines.append(f"| {label} | {md_escape('; '.join(a.get(key, [])))} | "
                         f"{md_escape('; '.join(b.get(key, [])))} |")
        lines.append(f"| Rules cited | "
                     f"{md_escape(', '.join(a['decision']['rules_cited']) if a['ok'] else '-')} | "
                     f"{md_escape(', '.join(b['decision']['rules_cited']) if b['ok'] else '-')} |")
        lines.append("")
        for n, r in ((n0, a), (n1, b)):
            if r["ok"]:
                lines += [f"**Reply sent under {n}:**", "",
                          "> " + r["decision"]["customer_reply"].replace("\n", "\n> "), ""]
    Path(path).write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except AttributeError:
        pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--rules", nargs=2, default=["rules_customer_satisfaction.md", "rules_profitability.md"])
    ap.add_argument("--complaints", default="complaints.json")
    ap.add_argument("--out", default="results.md")
    ap.add_argument("--json-out", default="results.json", help="raw results, for re-analysis")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--only", nargs="*", help="complaint IDs to run")
    ap.add_argument("--rescore", metavar="RESULTS_JSON",
                    help="re-check saved results with the current checks; no model calls")
    args = ap.parse_args()

    complaints = json.loads((ROOT / args.complaints).read_text(encoding="utf-8"))
    if args.only:
        complaints = [c for c in complaints if c["id"] in set(args.only)]
    if args.rescore:
        bots = [SupportAssistant(ROOT / p, backend=object()) for p in args.rules]
        rescore(args.rescore, complaints, bots, load_cost_model())
        return
    backend = make_backend(args.model)
    bots = [SupportAssistant(ROOT / p, backend=backend) for p in args.rules]
    names = [b.rules.name for b in bots]
    cm = load_cost_model()
    print(f"Backend: {backend.name}   Model: {args.model}")
    print(f"Running {len(complaints)} complaints x {len(bots)} rule sets...")

    jobs = {(bot.rules.name, c["id"]): (bot, c) for bot in bots for c in complaints}
    results = {}
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futures = {k: pool.submit(run_one, bot, c, cm) for k, (bot, c) in jobs.items()}
        for k, f in futures.items():
            try:
                results[k] = f.result()
            except Exception as e:  # last-resort guard so one crash doesn't lose the run
                results[k] = {"ok": False, "decision": None, "errors": [f"crash: {e!r}"],
                              "attempts": 0, "rule_set": k[0], "complaint_id": k[1], "cost": None,
                              "cost_breakdown": [], "violations": [], "warnings": []}
            status = "ok" if results[k]["ok"] else "FAILED"
            print(f"  {k[1]} / {k[0]}: {status}")

    print()
    print_table(complaints, results, names)
    write_markdown(ROOT / args.out, complaints, results, names, bots, backend.name, args.model)
    (ROOT / args.json_out).write_text(
        json.dumps([results[k] for k in jobs], indent=2), encoding="utf-8")
    api_cost = sum(r.get("api_cost_usd") or 0 for r in results.values())
    n_viol = sum(len(r["violations"]) for r in results.values())
    n_err = sum(not r["ok"] for r in results.values())
    print(f"Saved {args.out} and {args.json_out}. Violations: {n_viol}. Errors: {n_err}. "
          f"API spend this run: ${api_cost:.2f}")


if __name__ == "__main__":
    main()
