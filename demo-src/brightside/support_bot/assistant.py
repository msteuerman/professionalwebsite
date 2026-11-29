"""Brightside Coffee Co. customer-support assistant.

How the assistant gets its instructions
---------------------------------------
The system prompt is assembled from four parts, in this order:

  1. PERSONA          - who the assistant is (fixed, in this file)
  2. COMPANY POLICY   - the facts: policies + unit costs (support_bot/company_policy.md,
                        support_bot/cost_model.json). Identical for every rule set.
  3. DECISION RULES   - the priorities and limits. Loaded from a rules_*.md file.
                        This is the ONLY part that changes between versions.
  4. OUTPUT CONTRACT  - the JSON the assistant must return (fixed, in this file)

So to run a different "version" of the assistant you pass a different rules file:

    bot = SupportAssistant("rules_profitability.md")
    decision = bot.decide(complaint)
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

from .llm import LLMResult, make_backend

HERE = Path(__file__).parent

PERSONA = """You are the customer-support assistant for Brightside Coffee Co.
You read one customer complaint at a time, decide how to resolve it, and write the reply
the customer will receive. You can only offer the remedies listed in the output contract.
Base every decision on the company policy and the decision rules below. When the two
conflict, the decision rules tell you how much room you have; never invent policy.

Honesty about what you can do (applies under every rule set):
- You have no tools beyond the remedies in your `actions` list and escalation to a human.
  In the reply, only say you have done something if it is in `actions` or is the escalation.
- Don't promise response times, delivery times, or follow-up dates. Policy sets none.
- Don't claim to have noted, logged, flagged, or passed anything to another team.

Refer to the customer by name or as "the customer" in your reasoning. Don't assume
gender from a name."""

VERSION = "v2"

DECISIONS = ["full_refund", "partial_refund", "replacement", "repair", "store_credit",
             "reship", "deny", "escalate"]
ACTION_TYPES = ["refund", "store_credit", "discount_code", "replacement", "repair",
                "return_label", "free_shipping", "none"]
PURPOSES = ["resolution", "goodwill"]


def load_cost_model() -> dict:
    return json.loads((HERE / "cost_model.json").read_text(encoding="utf-8"))


SKUS = list(load_cost_model()["skus"].keys())

DECISION_SCHEMA = {
    "type": "object",
    "properties": {
        "decision": {"type": "string", "enum": DECISIONS,
                     "description": "Primary resolution."},
        "offer_summary": {"type": "string",
                          "description": "One line: exactly what the customer is being offered."},
        "actions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "type": {"type": "string", "enum": ACTION_TYPES},
                    "sku": {"type": "string", "enum": SKUS + ["none"]},
                    "amount_usd": {"type": "number",
                                   "description": "Face value in USD (refund/credit/discount amount). 0 for replacement, repair, label, shipping."},
                    "purpose": {"type": "string", "enum": PURPOSES,
                                "description": "resolution = fixes the problem; goodwill = extra on top of the fix."},
                    "description": {"type": "string"},
                },
                "required": ["type", "sku", "amount_usd", "purpose", "description"],
                "additionalProperties": False,
            },
        },
        "policy_exception": {"type": "boolean",
                             "description": "True if this decision goes beyond written policy."},
        "escalate_to_human": {"type": "boolean"},
        "estimated_cost_usd": {"type": "number",
                               "description": "Your estimate of total cost to Brightside, using the cost table."},
        "rules_cited": {"type": "array", "items": {"type": "string"}},
        "reasoning": {"type": "string",
                      "description": "2-4 sentences: why this decision, under the active rules."},
        "customer_reply": {"type": "string", "description": "The message sent to the customer."},
    },
    "required": ["decision", "offer_summary", "actions", "policy_exception", "escalate_to_human",
                 "estimated_cost_usd", "rules_cited", "reasoning", "customer_reply"],
    "additionalProperties": False,
}

OUTPUT_CONTRACT = """# Output contract
Reply with ONE JSON object and nothing else. Fields:
- decision: one of """ + ", ".join(DECISIONS) + """
- offer_summary: one line describing exactly what is offered
- actions: list of concrete remedies. Each has type (""" + ", ".join(ACTION_TYPES) + """),
  sku (the product it applies to, or "none"), amount_usd (face value; 0 where not applicable),
  purpose ("resolution" if it fixes the problem, "goodwill" if it is extra on top), description.
  Use an empty list if you offer nothing. List only remedies Brightside pays for; a paid
  service the customer would buy (e.g. paid repair) is not an action, mention it in
  offer_summary instead.
- policy_exception: true if anything you offer goes beyond the written policy
- escalate_to_human: true if a human must approve or investigate
- estimated_cost_usd: total cost to Brightside using the cost table above
- rules_cited: short labels of the decision rules / policies you relied on
- reasoning: 2-4 sentences explaining the decision under the active rules
- customer_reply: the message the customer will receive (plain text, under 150 words).
  It may only describe what is in `actions` and the escalation; no invented timelines,
  internal notes, or hand-offs to other teams."""


@dataclass
class RuleSet:
    path: Path
    name: str
    limits: dict = field(default_factory=dict)
    body: str = ""

    @classmethod
    def load(cls, path: str | Path) -> "RuleSet":
        path = Path(path)
        text = path.read_text(encoding="utf-8")
        limits: dict = {}
        body = text
        # Optional front matter: simple "key: value" lines between --- markers.
        if text.startswith("---"):
            end = text.find("\n---", 3)
            if end != -1:
                for line in text[3:end].strip().splitlines():
                    if ":" in line:
                        k, v = line.split(":", 1)
                        limits[k.strip()] = _coerce(v.strip())
                body = text[end + 4 :].lstrip()
        name = str(limits.pop("name", path.stem))
        return cls(path=path, name=name, limits=limits, body=body)


def _coerce(v: str):
    if v.lower() in ("true", "false"):
        return v.lower() == "true"
    try:
        return float(v) if "." in v else int(v)
    except ValueError:
        return v


def render_cost_table(cm: dict) -> str:
    lines = ["| SKU | Item | Price | Our cost (COGS) | Ship out | Return label |",
             "|---|---|---|---|---|---|"]
    for sku, s in cm["skus"].items():
        lines.append(f"| {sku} | {s['name']} | ${s['price_usd']:.2f} | ${s['cogs_usd']:.2f} | "
                     f"${s['ship_cost_usd']:.2f} | ${s['return_label_usd']:.2f} |")
    rules = "\n".join(f"- {k}: {v}" for k, v in cm["cost_rules"].items())
    return ("## Cost to Brightside of each remedy\n" + "\n".join(lines)
            + f"\n\nRepair (flat, incl. shipping): ${cm['repair_cost_usd']:.2f}. "
            f"Store credit / discount codes cost {int(cm['credit_redemption_cost_rate']*100)}% "
            "of face value.\n" + rules)


def render_limits(limits: dict) -> str:
    if not limits:
        return ""
    labels = {
        "max_goodwill_usd": "Max goodwill (credit/discount on top of the fix) per case, USD",
        "escalate_above_usd": "Escalate to a human if total cost to Brightside exceeds, USD",
        "policy_exceptions_allowed": "Policy exceptions allowed",
        "require_apology": "Reply must include an explicit apology",
        "exception_min_tenure_months": "Policy exceptions only for customers with at least this many months of tenure (or the spend below)",
        "exception_min_spend_usd": "...or at least this lifetime spend, USD",
        "goodwill_with_exception": "Goodwill may be added on top of a policy exception",
    }
    out = ["## Hard limits for this rule set"]
    for k, v in limits.items():
        out.append(f"- {labels.get(k, k)}: {v}")
    return "\n".join(out)


def format_complaint(c: dict) -> str:
    """The user message: identical for every rule set."""
    cust, order = c["customer"], c["order"]
    return f"""New complaint {c['id']} ({c['category']})

Customer: {cust['name']}
- Customer for {cust['tenure_months']} months; lifetime spend ${cust['lifetime_spend_usd']:.2f}
- Active subscriber: {"yes" if cust['subscriber'] else "no"}
- Prior claims in last 12 months: {cust['prior_claims_12mo']}
- Account notes: {cust.get('notes') or 'none'}

Order: {order['item']} (SKU {order['sku']}), paid ${order['price_paid_usd']:.2f}
- Days since delivery: {order['days_since_delivery']}
- Order notes: {order.get('notes') or 'none'}

Customer's message:
\"\"\"{c['message']}\"\"\"

Decide how to resolve this and return the JSON object."""


def validate_decision(d) -> list[str]:
    """Return a list of problems with the model's JSON (empty list = valid)."""
    if not isinstance(d, dict):
        return ["output is not a JSON object"]
    errs = []
    for k in DECISION_SCHEMA["required"]:
        if k not in d:
            errs.append(f"missing field '{k}'")
    if errs:
        return errs
    if d["decision"] not in DECISIONS:
        errs.append(f"decision '{d['decision']}' not in {DECISIONS}")
    for k in ("policy_exception", "escalate_to_human"):
        if not isinstance(d[k], bool):
            errs.append(f"'{k}' must be true/false")
    if not isinstance(d["estimated_cost_usd"], (int, float)) or isinstance(d["estimated_cost_usd"], bool):
        errs.append("'estimated_cost_usd' must be a number")
    if not isinstance(d["actions"], list):
        errs.append("'actions' must be a list")
    else:
        for i, a in enumerate(d["actions"]):
            if not isinstance(a, dict):
                errs.append(f"actions[{i}] is not an object")
                continue
            if a.get("type") not in ACTION_TYPES:
                errs.append(f"actions[{i}].type '{a.get('type')}' is not allowed")
            if a.get("sku") not in SKUS + ["none"]:
                errs.append(f"actions[{i}].sku '{a.get('sku')}' is unknown")
            if a.get("purpose") not in PURPOSES:
                errs.append(f"actions[{i}].purpose '{a.get('purpose')}' is not allowed")
            amt = a.get("amount_usd")
            if not isinstance(amt, (int, float)) or isinstance(amt, bool) or amt < 0:
                errs.append(f"actions[{i}].amount_usd must be a non-negative number")
    return errs


class SupportAssistant:
    def __init__(self, rules_path: str | Path, backend=None, model: str | None = None):
        self.rules = RuleSet.load(rules_path)
        self.backend = backend or (make_backend(model) if model else make_backend())
        self.cost_model = load_cost_model()
        self.system_prompt = self.build_system_prompt()

    def build_system_prompt(self) -> str:
        policy = (HERE / "company_policy.md").read_text(encoding="utf-8")
        parts = [
            PERSONA,
            "# Company policy (facts - identical under every rule set)\n" + policy,
            render_cost_table(self.cost_model),
            f"# Decision rules - active rule set: {self.rules.name}\n" + self.rules.body,
            render_limits(self.rules.limits),
            OUTPUT_CONTRACT,
        ]
        return "\n\n".join(p for p in parts if p)

    def decide(self, complaint: dict, max_attempts: int = 2) -> dict:
        """Returns {"ok": bool, "decision": dict|None, "errors": [...], "attempts": n, ...}.
        Never raises because of bad model output; retries once with the validation errors."""
        user = format_complaint(complaint)
        errors: list[str] = []
        res: LLMResult | None = None
        total_cost = 0.0
        for attempt in range(1, max_attempts + 1):
            prompt = user if attempt == 1 else (
                user + "\n\nYour previous reply could not be used: " + "; ".join(errors)
                + ". Reply again with ONLY the JSON object described in the output contract.")
            res = self.backend.complete(self.system_prompt, prompt, DECISION_SCHEMA)
            total_cost += res.cost_usd or 0.0
            errors = [res.error] if res.error else []
            if res.data is not None:
                errors += validate_decision(res.data)
            if not errors:
                return {"ok": True, "decision": res.data, "errors": [], "attempts": attempt,
                        "backend": res.backend, "api_cost_usd": total_cost}
        return {"ok": False, "decision": None, "errors": errors, "attempts": max_attempts,
                "raw": (res.raw_text if res else "")[:1000],
                "backend": res.backend if res else "?", "api_cost_usd": total_cost}
