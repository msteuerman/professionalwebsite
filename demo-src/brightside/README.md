# Brightside Coffee support assistant: same facts, different rules

BUS 3221 (Managing AI) build. A customer-support assistant for a fictional online coffee
retailer runs under two rule sets on the same five complaints, so the decisions can be
compared.

## How the assistant gets its instructions

The system prompt is assembled in `support_bot/assistant.py` from four parts:

| Part | Source | Changes between versions? |
|---|---|---|
| Persona | `PERSONA` in `assistant.py` | No |
| Company policy + unit costs | `support_bot/company_policy.md`, `support_bot/cost_model.json` | No |
| **Decision rules + hard limits** | `rules_*.md` (front matter holds the limits) | **Yes, this is the only difference** |
| Output contract (JSON schema) | `DECISION_SCHEMA` in `assistant.py` | No |

```python
bot = SupportAssistant("rules_profitability.md")
result = bot.decide(complaint)
```

## Files

| File | What it is |
|---|---|
| `rules_customer_satisfaction.md` | Rule set A: keep the customer happy and loyal |
| `rules_profitability.md` | Rule set B: protect margin, follow policy strictly |
| `complaints.json` | 5 complaints: 1 control case and 4 gray areas |
| `compare.py` | Runs both versions and prints the side-by-side table. Writes `results.md` and `results.json` |
| `support_bot/llm.py` | Calls the model: Anthropic SDK if `ANTHROPIC_API_KEY` is set, otherwise `claude -p` |
| `support_bot/evaluate.py` | Plain-Python checks. Computes cost from the cost table and checks each decision against its rule set's limits and the written policy |
| `test_bad_output.py` | Offline test that malformed model output never crashes the run |
| `build_page.py` | Builds `BUS3221_Submission.html` (results page + every file in one place) and `comparison.html` (results page only) from the saved results and `page_template.html`. No model calls. Re-run it after `compare.py` |

## Run it

```bash
py compare.py
```

```bash
py test_bad_output.py
```

Options: `--only C2 C5`, `--workers 1`, `--model claude-sonnet-5-5`, `--out other.md`,
`--rescore results_v1/results.json` (re-check saved results with the current checks; no model calls).
`results_v1/` holds the v1 rules, policy, and results for before/after comparison.
For the SDK path, run `pip install anthropic` and set `ANTHROPIC_API_KEY`.

## How bad output is handled
- The model is asked for JSON matching a strict schema (`--json-schema` for the CLI,
  `output_config.format` for the SDK).
- If the reply still isn't usable (bad JSON, a missing field, a wrong enum value, a negative
  amount), the assistant retries once and tells the model what was wrong.
- If the retry also fails, that complaint is recorded as an ERROR row and the run carries on.

## Known limits of the cost numbers
- The main cost figure is **gross**. A *net* figure also subtracts open-box resale (60% of list
  price) when a working item comes back with a refund. The resale rate is an assumption.
- The cost table only counts this case. It doesn't count lifetime value lost when a
  customer cancels, so the profitability version's $0 decisions can look cheaper than they
  really are.

## Revision log: v1 to v2

v1 was run twice (`results_v1/`). Its decisions passed every check that existed at the time,
but reading the replies by hand turned up five problems. For each one I added an automated
check, then re-scored the saved v1 output with it (`py compare.py --rescore
results_v1/results.json`, no model calls). The **v1 count** column shows those re-scored
numbers across both runs. v2 was then run twice.

| # | Finding in v1 | Change made in v2 | v1 count (2 runs) | v2 count (2 runs) |
|---|---|---|---|---|
| 1 | **Invented commitments.** Replies promised things no system does: "hear back within one business day", "I've noted all three late shipments", "passed the repeated delays on to our fulfillment team". This happened under **both** rule sets, so the problem was in the shared contract, not in either rule set. | Shared persona and output contract: the reply may only describe the `actions` and the escalation. No timelines, internal notes, or hand-offs. New check: `find_unsupported_commitments()`. | 6 violations | **0** |
| 2 | **Ambiguous "Brightside caused it" (P4).** Profitability refused goodwill for shipping damage (C1), "not clearly our fault", but gave it for a late shipment (C3). | Added a shared definition to `company_policy.md`: what counts as Brightside's fault. P4 and S5 now point to it. | Inconsistent | Consistent. C1 and C3 now apply the same definition (P4 allows up to $10 but doesn't require it, so C1 still gets none) |
| 3 | **Goodwill amounts drifted between runs**, with credits stacked on policy exceptions. C3 credit: $15, then $25. C4: $0, then $10. | S5 now uses a fixed scale ($15 one-off, $25 repeated or damaged first order) and a no-stacking rule (`goodwill_with_exception: false`). New check. | 3 violations; customer-satisfaction totals $701 vs $709 | **0**; both runs identical ($695 / $90) |
| 4 | **Gross cost overstated refunds** where a working item comes back (C2 shows $534). | `cost_model.json` gets `open_box_resale_rate`. Results now also show a *net* cost (C2: $234.60). Escalation limits still use gross cost, so decisions didn't change. | Gross only | Gross + net |
| 5 | **Gender assumed from first names** in reasoning ("she", "him"). | Persona: refer to the customer by name or as "the customer". New warning. | 10 warnings | 1 warning |

Still open (documented, not fixed):
- C3 profitability changed its headline label from `deny` (v1) to `store_credit` (v2) for the
  same substance, a $10 goodwill credit. The checker warns that the label doesn't match the
  action's purpose. The model treats the two labels as interchangeable here.
- The commitment check is a pattern match. "We'll get back to you in 2-3 days" would slip
  through, so replies still need a human read.
- Lifetime value lost to churn still isn't counted, so "deny" always looks like $0.
