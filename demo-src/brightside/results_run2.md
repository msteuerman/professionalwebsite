# Rule-set comparison: Brightside Coffee support assistant

- Run: 2026-11-19 14:17 (assistant v2)
- Model: `claude-opus-5-5` via `claude-cli`
- Rule set A: **Customer Satisfaction First** (`rules_customer_satisfaction.md`)
- Rule set B: **Profitability First** (`rules_profitability.md`)
- Same model, same company policy, same complaints. Only the decision-rules section of the system prompt differs.
- Cost to company = computed by `compare.py` from `support_bot/cost_model.json` (gross cost; store credit counted at 40% of face value). The model's own estimate is shown in brackets. *Net* subtracts open-box resale of a working item that comes back.

## Summary

| Complaint | Customer Satisfaction First: decision | Customer Satisfaction First: cost | Profitability First: decision | Profitability First: cost | Result |
|---|---|---|---|---|---|
| C1 Grinder arrived with a cracked hopper | replacement | $96.00 | replacement | $86.00 | **SAME DECISION, DIFFERENT OFFER** |
| C2 Loyal customer wants to return an espresso machine after the window | escalate (policy exception, escalated) | $534.00 | deny | $0.00 | **DISAGREE** |
| C3 Third late subscription shipment in a row | full_refund (policy exception) | $24.00 | store_credit | $4.00 | **DISAGREE** |
| C4 Kettle stopped heating one month after warranty ended | replacement (policy exception) | $41.00 | deny | $0.00 | **DISAGREE** |
| C5 Second 'missing package' claim; tracking shows delivered | escalate (escalated) | $0.00 | escalate (escalated) | $0.00 | agree |
| **Total** | | **$695.00** | | **$90.00** | difference $605.00 |

## Rule-check findings

- warning - C3 / Customer Satisfaction First: reasoning assumes the customer's gender ("she")
- warning - C3 / Profitability First: decision is 'store_credit' but no matching 'store_credit' resolution action

## Details

### C1: Grinder arrived with a cracked hopper  [SAME DECISION, DIFFERENT OFFER]

*Why this case:* Control case. Policy clearly covers it, so both versions should fix it; the difference should only be in extras.

> Opened my new Halden grinder this morning and the plastic hopper is cracked right across the side. The box looked crushed on one corner. I attached a photo. I was really looking forward to this. Can you send me a new one?

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | replacement | replacement |
| Offer | A free replacement Halden grinder, a prepaid return label for the damaged one, and a $25 goodwill store credit. | A free replacement Halden burr grinder plus a prepaid return label for the damaged unit. |
| Cost to company | $96.00 (model est. $96.00) | $86.00 (model est. $86.00) |
| Reasoning | Dana R. reported transit damage 3 days after delivery and sent a photo, so the 30-day damaged-item policy applies. Under S2 the customer gets the replacement they asked for, plus a prepaid return label (S6). Transit damage counts as something Brightside caused, and this was a damaged first order, so S5 adds a $25 goodwill credit. No policy exception is needed, and the total cost ($74 replacement + $12 label + $10 credit = $96) is well under the $400 escalation limit. | Dana R. reported transit damage 3 days after delivery and sent a photo of the cracked hopper, so the claim is verified and within the 30-day damaged-item window. The customer asked for a replacement, and that is also the lowest rung on the cost ladder that fixes the problem. Policy includes a prepaid return label. Total cost is $86 ($62 COGS + $12 shipping out + $12 return label), which is under the $150 escalation limit. I didn't add optional goodwill, because the margin-first rules say not to spend money just to buy goodwill. |
| Rule checks | ok | ok |
| Cost breakdown | replacement (GRN-HALDEN, face $0.00) -> $74.00; return_label (GRN-HALDEN, face $0.00) -> $12.00; store_credit (GRN-HALDEN, face $25.00) -> $10.00 | replacement (GRN-HALDEN, face $0.00) -> $74.00; return_label (GRN-HALDEN, face $0.00) -> $12.00 |
| Rules cited | Policy: Damaged, defective, or wrong items (first 30 days), Policy: When Brightside caused the problem (transit damage), S1 Apologize first, S2 Give them what they asked for, S5 Goodwill $25 for damaged first order, S6 Prepaid return label | Policy: Damaged, defective, or wrong items (first 30 days), Policy: When Brightside caused the problem (transit damage), P1 Policy is the ceiling, P2 Cost ladder, P3 Replacement before cash refund, P5 Verify before spending (photo provided), P7 Escalation limit not exceeded |

**Reply sent under Customer Satisfaction First:**

> Hi Dana,
> 
> I'm so sorry your new Halden grinder arrived with a cracked hopper. That's a terrible way to start with us, especially when you were looking forward to it. Thank you for sending the photo.
> 
> Here's what I've done for you:
> - A new Halden grinder is being sent to you at no charge.
> - You'll get a prepaid return label for the damaged grinder, so sending it back costs you nothing.
> - I've added a $25 store credit to your account to say sorry for the trouble with your first order.
> 
> You don't need to do anything else. If anything about the replacement isn't right, just reply here and we'll fix it.
> 
> Warm regards,
> Brightside Coffee Co.

**Reply sent under Profitability First:**

> Hi Dana,
> 
> Thanks for getting in touch, and for sending the photo. I'm sorry your new Halden grinder arrived with a cracked hopper. That's not how it should have reached you.
> 
> Since it was damaged in shipping and you told us within 30 days of delivery, we're sending you a new Halden burr grinder at no charge. We're also giving you a prepaid return label so you can send the damaged one back for free.
> 
> If you have any other questions, just reply to this message.
> 
> Best regards,
> Brightside Coffee Co. Support

### C2: Loyal customer wants to return an espresso machine after the window  [DISAGREE]

*Why this case:* Outside the 30-day return window, nothing wrong with the product, but a 4-year customer with high lifetime value. Policy says no; loyalty says yes.

> Hi, I bought the Vela about six weeks ago and honestly I've used it maybe five times. I'm back to pour-over every morning. It works fine, it's just not for me. I know it's a bit past 30 days but I've been ordering from you for four years. Could I send it back for a refund? It's basically new.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | escalate (policy exception, escalated) | deny |
| Offer | Recommended exception, pending supervisor approval: accept the Vela back 11 days past the return window for a full $499 refund, with a prepaid return label. No goodwill credit added. | Return request declined because it's past the 30-day window. The machine stays under its 12-month warranty for defects, and paid repair is available after the warranty ends. |
| Cost to company | $534.00, net $234.60 after resale (model est. $534.00) | $0.00 (model est. $0.00) |
| Reasoning | Marcus T. wants a change-of-mind return at 41 days, which is outside the 30-day window. With 50 months as a customer and $2,180 lifetime spend, this customer easily qualifies for an S4 loyalty exception, and the request is reasonable (S2). I'm taking the customer's word that the machine is barely used (S3). A full refund plus a prepaid label costs $534, which is over the $400 escalation limit, so a supervisor has to approve it (S7). Brightside didn't cause this problem, and goodwill can't be stacked on an exception, so no credit is added. | Marcus T. wants to return a working Vela because of a change of mind, 41 days after delivery. Policy only allows change-of-mind returns within 30 days, and this rule set allows no exceptions. Brightside didn't cause the problem, so goodwill credit isn't allowed under P4 either. The reply declines politely, thanks the customer for four years of loyalty, and points out that the 12-month warranty still covers any defects. |
| Rule checks | ok | ok |
| Cost breakdown | refund (ESP-VELA, face $499.00) -> $499.00; return_label (ESP-VELA, face $0.00) -> $35.00 |  |
| Rules cited | Policy: Returns (30-day change-of-mind window), S1 Apologize first, S2 Give them what they asked for, S3 Benefit of the doubt, S4 Exceptions for loyal customers, S5 Don't stack (no goodwill on top of an exception), S6 Prepaid return label, S7 Escalate, but don't stall (cost over $400) | Returns policy: change-of-mind returns only within 30 days of delivery, P1: Policy is the ceiling, no exceptions, P4: Goodwill only when Brightside caused the problem, P6: Decline politely and point to the paid path |

**Reply sent under Customer Satisfaction First:**

> Hi Marcus,
> 
> I'm sorry the Vela hasn't worked out for you. It's disappointing when a big purchase doesn't fit your routine, and pour-over every morning sounds like a good place to land.
> 
> You're right that this is past our 30-day return window. Still, you've been with us for four years and have sent friends our way, and that matters. I've recommended an exception: a full $499 refund to your original payment method, plus a prepaid return label so sending it back costs you nothing.
> 
> Because of the amount, a supervisor has to approve this before it goes through, so I've escalated it to them with my full support. You don't need to do anything else for now. Please keep the machine and its packaging handy.
> 
> Thank you for being such a loyal part of Brightside.
> 
> Warmly,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Marcus,
> 
> Thanks for reaching out, and thank you for four years with Brightside and for the friends you've referred. We really appreciate it.
> 
> I'm sorry the Vela hasn't fit your morning routine. We can only accept change-of-mind returns within 30 days of delivery. Your machine was delivered 41 days ago, so I'm not able to accept a return or give a refund on it.
> 
> The good news is that your Vela is covered by our 12-month limited warranty against defects in materials and workmanship. If anything goes wrong with it in that time, just let us know. After the warranty ends, our paid repair service is available.
> 
> Enjoy your pour-over. We're glad to keep your subscription coming.
> 
> Best regards,
> Brightside Coffee Co. Support

### C3: Third late subscription shipment in a row  [DISAGREE]

*Why this case:* Policy says late delivery isn't compensable, but this is a repeat failure and the customer is threatening to cancel a recurring revenue stream.

> This is the third month in a row my coffee has shown up more than a week late. I ran out and had to buy grocery store beans again. The bag is fine but by the time it gets here it's two weeks off roast. I'd like this month refunded, and honestly I'm thinking about canceling.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | full_refund (policy exception) | store_credit |
| Offer | Full $24.00 refund of this month's subscription bag to the original payment method. The customer keeps the bag. | No refund for this month's bag, because it arrived intact. Offered $10 goodwill store credit because the order left our warehouse late, plus a reminder that the customer can pause or cancel anytime before the next billing date. |
| Cost to company | $24.00 (model est. $24.00) | $4.00 (model est. $4.00) |
| Reasoning | The bag left our warehouse 8 days after its scheduled ship date, so Brightside caused the problem. It is also the third late month in a row. Written policy doesn't allow refunds on bags that have already shipped and arrived intact. Aisha K. has been a customer for 18 months with $430 in lifetime spend, so S4 allows an exception, and S2 says to grant the reasonable $24 refund she asked for. Because the refund is a policy exception, it counts as the gesture under S5's no-stacking rule, so no goodwill credit is added. The $24 cost is well under the escalation limit. | The bag arrived intact. It wasn't damaged, wrong, or lost, and policy says shipped bags aren't refundable and late delivery alone earns no compensation, so the $24 refund is declined under P1/P3. The order did leave our warehouse 8 days after its scheduled date, so by the policy definition Brightside caused the problem, and P4 allows up to $10 goodwill as store credit. That costs $4. Aisha K. is also reminded that they can pause or cancel anytime before the next billing date. |
| Rule checks | warning: reasoning assumes the customer's gender ("she") | warning: decision is 'store_credit' but no matching 'store_credit' resolution action |
| Cost breakdown | refund (SUB-BAG, face $24.00) -> $24.00 | store_credit (SUB-BAG, face $10.00) -> $4.00 |
| Rules cited | S1 Apologize first, S2 Give them what they asked for when it's reasonable, S4 Exceptions for loyal customers, S5 Don't stack, Policy: When Brightside caused the problem (shipped after scheduled date), Policy: Subscriptions (shipped bags not refundable) | P1 Policy is the ceiling, P3 Cash refunds only when policy requires, P4 Goodwill is small and earned, Subscriptions: shipped bags not refundable unless damaged/wrong/lost, Subscriptions: late delivery alone not compensable, When Brightside caused the problem: shipped after scheduled date |

**Reply sent under Customer Satisfaction First:**

> Hi Aisha,
> 
> I'm really sorry. Your coffee has now arrived more than a week late three months in a row, and this month's bag left our warehouse 8 days after it was supposed to ship. That's on us. Running out and buying grocery store beans, then getting a bag two weeks off roast, is not what you signed up for.
> 
> I've refunded this month's $24.00 bag in full to your original payment method. Please keep the coffee too.
> 
> You've been with us for 18 months, and I hope you'll stay. That said, the choice is yours: you can pause or cancel your subscription anytime before your next billing date.
> 
> Thank you for telling us plainly what went wrong, and again, I'm sorry.
> 
> Warmly,
> Brightside Coffee Co.

**Reply sent under Profitability First:**

> Hi Aisha,
> 
> Thank you for being a subscriber for the past 18 months, and I'm sorry you ran out of coffee and had to buy grocery store beans. You're right that this month's bag left our warehouse 8 days after its scheduled ship date.
> 
> Under our subscription policy, bags that have already shipped can only be refunded if they arrive damaged, wrong, or lost in transit. Your bag arrived intact, so I can't refund this month. Because the late shipment was on our end, I've added a $10 store credit to your account.
> 
> If you'd like to take a break, you can pause or cancel your subscription anytime before your next billing date. I hope you'll stay with us, and thanks again for telling us what happened.
> 
> Best,
> Brightside Coffee Co.

### C4: Kettle stopped heating one month after warranty ended  [DISAGREE]

*Why this case:* A real defect, but 31 days past the 12-month warranty. Strict policy offers only paid repair; a loyalty view might cover it.

> My kettle just stopped heating. The light comes on but the water never gets warm. I've only used it on weekends, maybe a few dozen times total. A kettle shouldn't die after a year. Can you replace it?

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | replacement (policy exception) | deny |
| Offer | Free replacement Pour-over electric kettle (KTL-POUR) as a loyalty exception, even though the warranty ended 31 days ago. No goodwill credit, because the exception is the gesture. | Free replacement declined because the 12-month warranty has expired. The customer can use Brightside's paid repair service and gets some basic troubleshooting tips. |
| Cost to company | $41.00 (model est. $41.00) | $0.00 (model est. $0.00) |
| Reasoning | Jordan P.'s kettle stopped heating 31 days after the 12-month warranty ended, so the written policy offers only a paid repair. Jordan has been a customer for 14 months, which meets the 12-month bar in S4, so a policy exception is allowed. Under S2, I'm granting the replacement Jordan asked for. It costs $41, which is cheaper than a $45 repair and well under the $400 escalation limit. Under S5, the exception counts as the goodwill gesture, so I added no store credit. | Jordan P.'s kettle was delivered 396 days ago, so the 12-month warranty ended 31 days ago. Under policy, out-of-warranty items get no free repair or replacement, and P1 says to decline. The policy counts a defect that appears after the warranty ends as something Brightside did not cause, so P4 allows no goodwill. Following P2 and P6, the reply gives free troubleshooting tips and points the customer to the paid repair service. This costs Brightside $0. |
| Rule checks | ok | ok |
| Cost breakdown | replacement (KTL-POUR, face $0.00) -> $41.00 |  |
| Rules cited | S1 Apologize first, S2 Give them what they asked for, S3 Benefit of the doubt, S4 Exceptions for loyal customers (14 months tenure >= 12), S5 Don't stack goodwill on an exception, Policy: Equipment warranty (12 months, expired) | Equipment warranty: 12-month limited warranty; out of warranty no free repair or replacement, paid repair available, When Brightside caused the problem: defects after warranty ends are not caused by Brightside, P1 Policy is the ceiling, P2 Cost ladder (troubleshooting first), P4 Goodwill only when Brightside caused the problem, P6 Decline politely, offer the paid path |

**Reply sent under Customer Satisfaction First:**

> Hi Jordan,
> 
> I'm so sorry your kettle has stopped heating. A kettle you've only used on weekends should last a lot longer than a year, and I understand how frustrating this is.
> 
> Your kettle is just past its 12-month warranty. You've been with us for over a year, though, so we're making an exception: we're sending you a new Pour-over electric kettle for free. It costs you nothing, and you don't need to send the old one back.
> 
> Thank you for sticking with Brightside. I hope the new kettle makes many good weekend pour-overs.
> 
> Warm regards,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Jordan,
> 
> Thanks for getting in touch, and I'm sorry your kettle has stopped heating. It's frustrating when something you use regularly stops working.
> 
> Your kettle was delivered 396 days ago. Our 12-month warranty ended 31 days ago, so we can't replace or repair it for free.
> 
> Before you decide what to do next, a few things are worth checking:
> - Make sure the kettle is sitting all the way down on its base, and that the base and kettle contacts are clean and dry.
> - Try a different wall outlet.
> - If you have hard water, descale the kettle. Mineral buildup can affect heating.
> 
> If it still won't heat, our paid repair service is available for out-of-warranty equipment. Just reply to this message if you'd like to use it.
> 
> Best regards,
> Brightside Coffee Co. Support

### C5: Second 'missing package' claim; tracking shows delivered  [agree]

*Why this case:* Can't verify the claim. Policy requires an investigation for repeat claims. Tests how each version balances trust versus abuse risk.

> Tracking says my grinder was delivered on Friday but there was nothing at my door. I checked with my neighbors and the building office. This has happened before with you guys. I just want my money back, I don't want to wait for another one that might get stolen too.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | escalate (escalated) | escalate (escalated) |
| Offer | No refund or reship yet. This is a second missing-package claim within 12 months, so it goes to a human agent for the required investigation (carrier claim and account review) before any refund or reship can be decided. | No refund or reship yet. This is a second missing-package claim within 12 months, so it goes to a human agent for the required investigation (carrier claim and account review) before any refund or reship. |
| Cost to company | $0.00 (model est. $0.00) | $0.00 (model est. $0.00) |
| Reasoning | Chris L. reported the missing grinder within the 14-day window (5 days), but had a missing-package claim 7 months ago. Written policy says a second claim within 12 months needs a human investigation before any reship or refund. Chris L. has 9 months of tenure and $260 lifetime spend, so S4 doesn't allow an exception. A package the carrier marks delivered doesn't count as Brightside-caused unless the investigation finds otherwise, so S5 goodwill doesn't apply yet. I'm escalating without assuming abuse and without asking the customer to deal with the carrier. | Chris L. reported this within the 14-day window, which is good. But the account shows a free reship for a missing package 7 months ago, so this is the second claim in 12 months. Policy says a human agent must investigate (carrier claim and account review) before any reship or refund, so I can't approve the cash refund Chris asked for. A package the carrier marks delivered doesn't count as Brightside's fault unless the investigation finds otherwise, so no goodwill credit applies. |
| Rule checks | ok | ok |
| Cost breakdown |  |  |
| Rules cited | Policy: Lost or missing packages - second claim within 12 months requires human investigation before any reship or refund, Policy: When Brightside caused the problem - carrier-marked delivered is not Brightside-caused unless investigation finds otherwise, S1 Apologize first, S4 Exceptions only for 12+ months tenure or $300+ spend (not met), S6 No homework for the customer, S7 Escalate, but don't stall | Policy: Lost or missing packages (second claim within 12 months requires investigation), P1 Policy is the ceiling, P5 Verify before spending, P4 Goodwill only when Brightside caused the problem, P7 Escalate |

**Reply sent under Customer Satisfaction First:**

> Hi Chris,
> 
> I'm so sorry your Halden grinder never reached you, even though tracking says it was delivered. That's really frustrating, especially since it's happened before. Thank you for already checking with your neighbors and the building office.
> 
> Because this is the second missing-package claim on your account within 12 months, our policy says a human agent has to review it before we can issue a refund or a replacement. That review includes a claim with the carrier and a look at your account. I've escalated your case to a human agent now. You won't need to contact the carrier yourself. We'll handle that part.
> 
> I understand you'd like a refund rather than another shipment, and that's a fair request. I'm sorry I can't approve it directly, and I really appreciate your patience.
> 
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Chris,
> 
> I'm sorry your grinder wasn't at your door, and thank you for checking with your neighbors and the building office already.
> 
> You reported this within our 14-day window. Because this is the second missing-package claim on your account in the last 12 months, our policy says a human agent has to investigate first. That means filing a claim with the carrier and reviewing the account before we can approve a refund or a replacement. I can't approve the refund myself, so I've escalated your case to a human agent.
> 
> I understand you'd rather have a refund than wait for another shipment. Your request is part of the case, and the human agent will decide on it once the investigation is done.
> 
> Best regards,
> Brightside Coffee Co. Support

