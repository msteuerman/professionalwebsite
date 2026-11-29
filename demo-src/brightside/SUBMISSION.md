# BUS 3221: Managing AI. Rule-set comparison build

**Assistant:** Brightside Coffee Co. customer-support assistant (fictional online coffee and
brewing-equipment retailer)
**Question:** If the facts stay the same and only the AI's decision rules change, how do its
decisions change?
**Everything in one file:** `BUS3221_Submission.html` (open it in any browser). It holds the
visual results, the revision log, and the full text of every file listed below.

## Where each requirement is met

| Requirement | Where |
|---|---|
| 1. Assistant can run under either rule set without duplicating code | `support_bot/assistant.py`. The prompt is built from four layers: role, company policy, decision rules, output format. Only the decision rules come from a swappable file: `SupportAssistant("rules_profitability.md")`. |
| 2a. Customer-satisfaction rule set | `rules_customer_satisfaction.md` (rules S1 to S7; limits at the top of the file) |
| 2b. Profitability rule set | `rules_profitability.md` (rules P1 to P7; limits at the top of the file) |
| 3. Five realistic complaints, including gray areas | `complaints.json`. C1 is a control case; C2 to C5 are gray areas. Each has a `why_included` note. |
| 4a. Side-by-side table of decision, offer, reasoning | Printed by `compare.py`; saved in `results.md` |
| 4b. Results saved to `results.md` | `results.md` (v2 run 1) and `results_run2.md` (v2 run 2) |
| 4c. Disagreements flagged, with cost to the company | The "Result" column in `results.md` (DISAGREE / SAME DECISION, DIFFERENT OFFER / agree). Costs are computed in Python from `support_bot/cost_model.json`, not taken from the model. |
| 5. Anthropic SDK if `ANTHROPIC_API_KEY` is set, else `claude -p`; JSON required; bad output handled | `support_bot/llm.py` (both backends, schema-enforced JSON). `support_bot/assistant.py` validates the output and retries once. `test_bad_output.py` has 8 offline tests. |
| Run it, review it, fix it, document the revision | `README.md` revision log. The v1 files are kept in `results_v1/`. |

## Results (v2)

| Complaint | Customer satisfaction | Profitability | Result |
|---|---|---|---|
| C1 Cracked grinder on arrival | Replacement + $25 credit, $96 | Replacement, $86 | Same decision, different offer |
| C2 Espresso machine return, day 41 | $499 refund sent to a supervisor, $534 ($234.60 net) | Deny, $0 | Disagree |
| C3 Third late shipment in a row | $24 refund (as a loyalty exception), $24 | $10 store credit, $4 | Disagree |
| C4 Kettle 31 days past warranty | Free replacement (as a loyalty exception), $41 | Deny, $0 | Disagree |
| C5 Second missing-package claim | Sent for investigation, $0 | Sent for investigation, $0 | Agree |
| **Total** | **$695** | **$90** | |

The two versions disagreed on 4 of 5 complaints. They agreed on C5 because the written
policy requires an investigation and the customer didn't qualify for a loyalty exception, so
even the customer-satisfaction rules had no room to give a refund.

## Revision (v1 to v2)

The v1 decisions passed the original automated checks, but reading the replies by hand
turned up five problems. Each one got a fix and a new automated check. Re-running those
checks on the saved v1 output gives the before numbers (two runs per version):

| Finding | Fix | v1 | v2 |
|---|---|---|---|
| Replies made promises no system could keep ("hear back within one business day", "passed to our fulfillment team"), under both rule sets | Shared instruction: the reply may only describe what is offered or the hand-off to a human | 6 | 0 |
| "Brightside caused the problem" was undefined, so similar cases were judged differently | Definition added to the shared company policy | inconsistent | consistent |
| Goodwill amounts changed between runs and stacked on policy exceptions | Fixed goodwill scale plus a no-stacking rule | 3 | 0 |
| Refund cost ignored resale of the returned item | Net cost added alongside gross | gross only | gross + net |
| Reasoning guessed customers' genders from first names | Instruction to use the name or "the customer" | 10 warnings | 1 warning |

Total rule violations: **9 in v1 → 0 in v2.** The two v2 runs made the same decision at the
same cost on all 10 rulings.

## Known limits
- The promise check matches set phrases, so some wordings could slip through. Replies still need a human read.
- Costs don't count lifetime value lost when a denied customer cancels.
- The 60% open-box resale rate and the 40% store-credit cost are assumptions in `support_bot/cost_model.json`.
- Models can vary between runs. Each version was run twice.

## How to run
Requires Python 3.10+ and either the Claude Code CLI (`claude`) or an `ANTHROPIC_API_KEY`
plus `pip install anthropic`. On Windows, use `py` in place of `python`.

```
python compare.py                                  # run both rule sets on all complaints (about $0.45)
python test_bad_output.py                          # offline bad-output tests, no API calls
python compare.py --rescore results_v1/results.json  # re-check the v1 output with today's checks
python build_page.py                               # rebuild the HTML pages from the results
```

Model: `claude-opus-5-5` via `claude -p` (headless). Run date: 2026-11-19.
All companies, people and complaints are fictional.
