"""Offline checks that bad model output never crashes the assistant (no API calls).

    py test_bad_output.py
"""
import json

from support_bot.assistant import SupportAssistant
from support_bot.llm import LLMResult, extract_json

GOOD = {
    "decision": "replacement", "offer_summary": "New grinder", "policy_exception": False,
    "escalate_to_human": False, "estimated_cost_usd": 86, "rules_cited": ["P2"],
    "reasoning": "Damaged on arrival.", "customer_reply": "Sorry! A new one is on the way.",
    "actions": [{"type": "replacement", "sku": "GRN-HALDEN", "amount_usd": 0,
                 "purpose": "resolution", "description": "replacement"}],
}


class FakeBackend:
    name = "fake"

    def __init__(self, replies):
        self.replies = list(replies)

    def complete(self, system, user, schema):
        text = self.replies.pop(0)
        data = extract_json(text)
        return LLMResult(text, data, None if data else "response was not valid JSON", self.name)


COMPLAINT = json.load(open("complaints.json", encoding="utf-8"))[0]


def run(replies):
    bot = SupportAssistant("rules_profitability.md", backend=FakeBackend(replies))
    return bot.decide(COMPLAINT)


cases = {
    "plain JSON": ([json.dumps(GOOD)], True, 1),
    "JSON inside a code fence with chatter": (["Sure!\n```json\n" + json.dumps(GOOD) + "\n```"], True, 1),
    "garbage then good (retry works)": (["I think we should refund them.", json.dumps(GOOD)], True, 2),
    "garbage twice (gives up cleanly)": (["nope", "still nope"], False, 2),
    "missing field twice": ([json.dumps({k: v for k, v in GOOD.items() if k != "reasoning"})] * 2, False, 2),
    "bad enum then good": ([json.dumps({**GOOD, "decision": "give_them_a_puppy"}), json.dumps(GOOD)], True, 2),
    "negative amount twice": ([json.dumps({**GOOD, "actions": [{**GOOD["actions"][0], "amount_usd": -5}]})] * 2, False, 2),
    "JSON array, not object": (["[1, 2, 3]", "[]"], False, 2),
}

failed = 0
for name, (replies, want_ok, want_attempts) in cases.items():
    out = run(replies)
    passed = out["ok"] == want_ok and out["attempts"] == want_attempts
    failed += not passed
    print(f"{'PASS' if passed else 'FAIL'}  {name}: ok={out['ok']} attempts={out['attempts']} "
          f"errors={out['errors'][:2]}")
print(f"\n{len(cases) - failed}/{len(cases)} passed")
raise SystemExit(1 if failed else 0)
