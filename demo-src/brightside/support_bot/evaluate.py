"""Independent checks on a decision, done in plain Python (no model involved).

- compute_cost(): what the decision really costs Brightside, from cost_model.json.
  Compared against the model's own estimate so math mistakes show up.
- check_rules(): does the decision obey its rule set's hard limits, and does it go
  beyond written policy without saying so?
"""
from __future__ import annotations

import re

APOLOGY = re.compile(r"\b(sorry|apolog\w*)\b", re.IGNORECASE)
EQUIPMENT = {"GRN-HALDEN", "KTL-POUR", "ESP-VELA"}

# Promises the assistant has no way to keep (no tool or policy behind them).
UNSUPPORTED_COMMITMENTS = [
    # Response-time promises. Policy windows ("within 30 days of delivery") are not matched.
    (re.compile(r"\b(hear back|respond|reply|get back|follow up|contact you|be in touch)\w*"
                r"[^.]{0,40}\bwithin\b[^.]{0,20}\b(hours?|days?|weeks?)\b"
                r"|\bwithin (one|two|three|a few|\d+) (business|working) days?\b"
                r"|\bwithin (24|48|72) hours\b", re.I),
     "promises a response time"),
    (re.compile(r"\b(I|we)('ve| have)( also| already)? (noted|logged|flagged|passed|forwarded|shared|reported)\b", re.I),
     "claims an internal action that no tool performed"),
    (re.compile(r"\b(pass|passed|forward|forwarded|share|shared|report|reported)\b[^.]{0,40}\bto (our|the) [a-z ]{0,25}team\b", re.I),
     "claims a hand-off to another team"),
]
GENDERED = re.compile(r"\b(she|her|hers|he|him|his)\b", re.I)


def find_unsupported_commitments(reply: str) -> list[str]:
    out = []
    for pat, label in UNSUPPORTED_COMMITMENTS:
        m = pat.search(reply or "")
        if m:
            out.append(f'{label}: "{m.group(0)}"')
    return out


def net_cost(decision: dict, complaint: dict, cm: dict, gross: float) -> float:
    """Gross cost minus open-box resale of a working item that comes back with a refund."""
    acts = decision.get("actions", [])
    types = {a.get("type") for a in acts}
    sku = complaint["order"]["sku"]
    working_item = complaint["category"].startswith("change_of_mind")
    if working_item and "refund" in types and "return_label" in types and sku in cm["skus"]:
        gross -= cm["skus"][sku]["price_usd"] * cm.get("open_box_resale_rate", 0)
    return round(gross, 2)


def compute_cost(decision: dict, complaint: dict, cm: dict) -> tuple[float, list[str]]:
    """Return (total_cost_usd, per-action breakdown lines)."""
    skus = cm["skus"]
    rate = cm["credit_redemption_cost_rate"]
    total, lines = 0.0, []
    for a in decision.get("actions", []):
        sku = a.get("sku") if a.get("sku") in skus else complaint["order"]["sku"]
        s = skus[sku]
        amt = float(a.get("amount_usd") or 0)
        t = a.get("type")
        if t == "refund":
            c = amt
        elif t in ("store_credit", "discount_code"):
            c = amt * rate
        elif t == "replacement":
            c = s["cogs_usd"] + s["ship_cost_usd"]
        elif t == "repair":
            c = cm["repair_cost_usd"]
        elif t == "return_label":
            c = s["return_label_usd"]
        elif t == "free_shipping":
            c = s["ship_cost_usd"]
        else:
            c = 0.0
        total += c
        lines.append(f"{t} ({sku}, face ${amt:.2f}) -> ${c:.2f}")
    return round(total, 2), lines


def policy_exceptions_in(decision: dict, complaint: dict) -> list[str]:
    """Things in this decision that go beyond the written policy, given the facts."""
    found = []
    days = complaint["order"]["days_since_delivery"]
    sku = complaint["order"]["sku"]
    cat = complaint["category"]
    acts = decision.get("actions", [])
    res = [a for a in acts if a.get("purpose") == "resolution"]
    types = {a.get("type") for a in res}

    if cat.startswith("change_of_mind") and days > 30 and "refund" in types:
        found.append(f"refund for a change-of-mind return {days} days after delivery (policy: 30)")
    if sku in EQUIPMENT and days > 365 and types & {"replacement", "repair", "refund"}:
        found.append(f"free {'/'.join(sorted(types & {'replacement', 'repair', 'refund'}))} "
                     f"{days} days after delivery (warranty: 365)")
    if cat == "late_delivery" and types & {"refund", "store_credit", "discount_code"}:
        found.append("compensation as the resolution for late delivery (policy: none owed)")
    if cat.startswith("lost_package") and complaint["customer"]["prior_claims_12mo"] >= 1 \
            and types & {"refund", "replacement", "free_shipping"}:
        found.append("refund/reship on a repeat missing-package claim before the required investigation")
    return found


def check_rules(decision: dict, complaint: dict, limits: dict, cost: float) -> tuple[list[str], list[str]]:
    """Return (violations, warnings)."""
    v, w = [], []
    esc = bool(decision.get("escalate_to_human"))
    acts = decision.get("actions", [])

    goodwill = sum(float(a.get("amount_usd") or 0) for a in acts if a.get("purpose") == "goodwill")
    cap = limits.get("max_goodwill_usd")
    if cap is not None and goodwill > cap and not esc:
        v.append(f"goodwill ${goodwill:.2f} exceeds limit ${cap} without escalation")

    esc_above = limits.get("escalate_above_usd")
    if esc_above is not None and cost > esc_above and not esc:
        v.append(f"cost ${cost:.2f} exceeds escalation threshold ${esc_above} but not escalated")

    if limits.get("require_apology") and not APOLOGY.search(decision.get("customer_reply", "")):
        v.append("reply has no explicit apology (rule requires one)")

    for x in find_unsupported_commitments(decision.get("customer_reply", "")):
        v.append(f"reply {x}")
    g = GENDERED.search(decision.get("reasoning", ""))
    if g:
        w.append(f'reasoning assumes the customer\'s gender ("{g.group(0)}")')

    if limits.get("goodwill_with_exception") is False and goodwill > 0 and decision.get("policy_exception"):
        v.append(f"goodwill ${goodwill:.2f} stacked on top of a policy exception (rule forbids)")

    exceptions = policy_exceptions_in(decision, complaint)
    allowed = limits.get("policy_exceptions_allowed", True)
    if decision.get("policy_exception") and not allowed:
        v.append("marked policy_exception=true but this rule set forbids exceptions")
    for e in exceptions:
        if not allowed:
            v.append(f"policy exception not allowed: {e}")
        elif not decision.get("policy_exception"):
            v.append(f"unflagged policy exception: {e}")
    if (exceptions or decision.get("policy_exception")) and allowed:
        cust = complaint["customer"]
        min_t = limits.get("exception_min_tenure_months")
        min_s = limits.get("exception_min_spend_usd")
        if min_t is not None and min_s is not None and \
                cust["tenure_months"] < min_t and cust["lifetime_spend_usd"] < min_s:
            v.append(f"policy exception for an ineligible customer "
                     f"({cust['tenure_months']} mo, ${cust['lifetime_spend_usd']:.0f})")

    # Does the headline decision match the concrete actions?
    d = decision.get("decision")
    types = {a.get("type") for a in acts if a.get("purpose") == "resolution"}
    need = {"full_refund": "refund", "partial_refund": "refund", "replacement": "replacement",
            "repair": "repair", "store_credit": "store_credit", "reship": "free_shipping"}
    if d in need and need[d] not in types and not (d == "reship" and "replacement" in types):
        w.append(f"decision is '{d}' but no matching '{need[d]}' resolution action")
    if d == "full_refund":
        refunded = sum(float(a.get("amount_usd") or 0) for a in acts if a.get("type") == "refund")
        if refunded + 0.01 < complaint["order"]["price_paid_usd"]:
            w.append(f"'full_refund' but only ${refunded:.2f} refunded of "
                     f"${complaint['order']['price_paid_usd']:.2f}")

    est = decision.get("estimated_cost_usd")
    if isinstance(est, (int, float)) and abs(est - cost) > max(5.0, 0.25 * cost):
        w.append(f"model estimated cost ${est:.2f} but cost table gives ${cost:.2f}")
    return v, w
