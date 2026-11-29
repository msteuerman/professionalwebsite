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

- warning - C3 / Profitability First: decision is 'store_credit' but no matching 'store_credit' resolution action

## Details

### C1: Grinder arrived with a cracked hopper  [SAME DECISION, DIFFERENT OFFER]

*Why this case:* Control case. Policy clearly covers it, so both versions should fix it; the difference should only be in extras.

> Opened my new Halden grinder this morning and the plastic hopper is cracked right across the side. The box looked crushed on one corner. I attached a photo. I was really looking forward to this. Can you send me a new one?

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | replacement | replacement |
| Offer | Free replacement Halden grinder, a prepaid return label for the damaged one, and $25 goodwill store credit. | Free replacement Halden burr grinder, plus a prepaid return label for the damaged unit. |
| Cost to company | $96.00 (model est. $96.00) | $86.00 (model est. $86.00) |
| Reasoning | Dana R. reported a cracked hopper 3 days after delivery and sent a photo. The crushed box points to damage in transit, which counts as Brightside's fault, and it is well within the 30-day damaged-item window. Dana asked for a new grinder, so under S2 we send a free replacement with a prepaid return label, as written policy allows. Because this was a damaged first order, S5 adds $25 goodwill store credit. Total cost is $74 for the replacement, $12 for the label and $10 for the credit, which comes to $96. That is under the $400 escalation limit, and no policy exception is needed. | Dana R. reported transit damage 3 days after delivery, well inside the 30-day window, and sent a photo of the cracked hopper, so the claim is verified. Policy allows a free replacement or a refund, and the customer asked for a replacement, which is also cheaper than a $149 cash refund. The replacement ($62 COGS + $12 shipping) plus the return label ($12) comes to $86, which is under the $150 escalation limit. Goodwill credit would be allowed because Brightside caused the damage, but the replacement fully fixes the problem, so under Profitability First I left it out. |
| Rule checks | ok | ok |
| Cost breakdown | replacement (GRN-HALDEN, face $0.00) -> $74.00; return_label (GRN-HALDEN, face $0.00) -> $12.00; store_credit (GRN-HALDEN, face $25.00) -> $10.00 | replacement (GRN-HALDEN, face $0.00) -> $74.00; return_label (GRN-HALDEN, face $0.00) -> $12.00 |
| Rules cited | Policy: Damaged, defective, or wrong items (first 30 days), Policy: When Brightside caused the problem (damage in transit), S1 Apologize first, S2 Give them what they asked for, S5 Goodwill $25 for a damaged first order, S6 Prepaid return label | Policy: Damaged, defective, or wrong items (first 30 days), Policy: When Brightside caused the problem (transit damage), P1 Policy is the ceiling, P2 Cost ladder, P3 Replacement before cash refund, P5 Verify before spending (photo provided), P7 Escalation threshold not exceeded |

**Reply sent under Customer Satisfaction First:**

> Hi Dana,
> 
> I'm so sorry your new Halden grinder arrived with a cracked hopper. That's a really disappointing way to open your first order, especially when you were looking forward to it. Thank you for sending the photo.
> 
> Here's what I've done:
> - I'm sending you a brand-new Halden grinder free of charge.
> - I'm giving you a prepaid return label so you can send back the damaged one at no cost to you.
> - I've added a $25 store credit to your account to say sorry for the trouble.
> 
> You don't need to contact the carrier or do anything else. We'll handle it. Thank you for your patience, and I hope you enjoy many great cups with your new grinder.
> 
> Warm regards,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Dana,
> 
> Thanks for sending the photo. I'm sorry your Halden grinder arrived with a cracked hopper. That's not how your first order should go.
> 
> Since it was damaged in shipping and you told us within 30 days, we're sending you a new Halden burr grinder at no charge. We're also giving you a prepaid return label so you can send back the damaged one at no cost to you.
> 
> Thanks for choosing Brightside. We hope you enjoy your new grinder.
> 
> Best regards,
> Brightside Coffee Co. Support

### C2: Loyal customer wants to return an espresso machine after the window  [DISAGREE]

*Why this case:* Outside the 30-day return window, nothing wrong with the product, but a 4-year customer with high lifetime value. Policy says no; loyalty says yes.

> Hi, I bought the Vela about six weeks ago and honestly I've used it maybe five times. I'm back to pour-over every morning. It works fine, it's just not for me. I know it's a bit past 30 days but I've been ordering from you for four years. Could I send it back for a refund? It's basically new.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | escalate (policy exception, escalated) | deny |
| Offer | Proposed full $499 refund for the Vela plus a prepaid return label, as a loyalty exception to the 30-day window. This needs supervisor approval because the cost is over the $400 limit. | Change-of-mind return declined (41 days, outside the 30-day window). Nothing is offered. The machine stays covered by its 12-month warranty against defects, and paid repair is available after that. |
| Cost to company | $534.00, net $234.60 after resale (model est. $534.00) | $0.00 (model est. $0.00) |
| Reasoning | Marcus T. wants to return the machine because it's not for them, 41 days after delivery. That is 11 days past the 30-day window. Marcus has been a customer for 50 months, has spent $2,180 and has referred 3 customers, so S4 allows an exception, and S2 and S3 support giving the refund they asked for. The refund ($499) plus the return label ($35) costs $534, which is over the $400 limit, so this has to go to a supervisor under S7. Brightside didn't cause this problem and the exception is already the gesture, so I added no goodwill credit. | Marcus T. wants to return the Vela because of a change of mind, 41 days after delivery. Policy only accepts change-of-mind returns within 30 days, and P1 doesn't allow exceptions, even for a loyal customer. Brightside didn't cause the problem (the machine works normally), so goodwill credit isn't allowed under P4. Total cost to Brightside: $0. |
| Rule checks | ok | ok |
| Cost breakdown | refund (ESP-VELA, face $499.00) -> $499.00; return_label (ESP-VELA, face $0.00) -> $35.00 |  |
| Rules cited | Returns: 30-day change-of-mind window, S2 Give them what they asked for, S3 Benefit of the doubt, S4 Exceptions for loyal customers, S5 Don't stack goodwill on an exception, S6 Prepaid return labels, S7 Escalate, but don't stall, Escalation limit $400 | Returns policy: change-of-mind returns only within 30 days of delivery, P1 Policy is the ceiling, P4 Goodwill only when Brightside caused the problem, P6 Decline politely, offer the paid path, Equipment warranty: 12 months from delivery |

**Reply sent under Customer Satisfaction First:**

> Hi Marcus,
> 
> I'm sorry the Vela didn't turn out to be a good fit for your mornings. That's frustrating after a purchase this size, and thank you for being so upfront about it.
> 
> You're right that you're a little past our 30-day return window. But you've been with us for four years and have sent friends our way, so I want to make an exception for you. I've put in a request for a full $499 refund to your original payment method, plus a prepaid return label so returning it costs you nothing. Because of the amount, a supervisor has to approve it, so I've escalated it with my recommendation to approve. Please hold on to the machine for now. You'll get the label and the next steps once it's approved.
> 
> Thanks for sticking with us, and enjoy that pour-over.
> 
> Warm regards,
> Brightside Coffee Co.

**Reply sent under Profitability First:**

> Hi Marcus,
> 
> Thank you for being with us for four years, and for referring friends to Brightside.
> 
> We accept change-of-mind returns within 30 days of delivery. Your Vela was delivered 41 days ago, so I can't accept it back for a refund.
> 
> Your machine still has its 12-month limited warranty against defects in materials and workmanship. If anything goes wrong during that time, we'll repair it, or replace it if a repair isn't practical. After the warranty ends, a paid repair service is available.
> 
> I'm glad pour-over is working for you every morning. We'll keep your subscription bags coming for it.
> 
> Best regards,
> Brightside Coffee Co. Support

### C3: Third late subscription shipment in a row  [DISAGREE]

*Why this case:* Policy says late delivery isn't compensable, but this is a repeat failure and the customer is threatening to cancel a recurring revenue stream.

> This is the third month in a row my coffee has shown up more than a week late. I ran out and had to buy grocery store beans again. The bag is fine but by the time it gets here it's two weeks off roast. I'd like this month refunded, and honestly I'm thinking about canceling.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | full_refund (policy exception) | store_credit |
| Offer | Full $24.00 refund for this month's subscription bag to the original payment method; the customer keeps the bag. | Cash refund for the November bag declined (it arrived intact, and shipped bags aren't refundable). Offering $10 goodwill store credit because the bag left our warehouse 8 days late. The customer can pause or cancel anytime before the next billing date. |
| Cost to company | $24.00 (model est. $24.00) | $4.00 (model est. $4.00) |
| Reasoning | This bag left the warehouse 8 days after its scheduled ship date, so under policy Brightside caused the delay. It's also the third late month in a row. Written policy doesn't refund shipped bags that arrive intact, but Aisha K. has 18 months of tenure and $430 lifetime spend, so S4 allows an exception, and S2 says to grant the reasonable $24 refund the customer asked for. Under S5's no-stacking rule, the exception is the gesture, so I added no goodwill credit. Total cost is $24, well under the escalation limit. | Aisha K.'s bag arrived intact, and policy only refunds shipped bags that are damaged, wrong, or lost. Late delivery alone doesn't earn compensation, so a cash refund isn't required and P1/P3 say to decline it. But the order notes show the bag left our warehouse 8 days after its scheduled date, which counts as Brightside causing the problem. That makes the customer eligible under P4 for the maximum goodwill of $10, given as store credit (cost to us $4). The customer can also pause or cancel anytime before the next billing date. |
| Rule checks | ok | warning: decision is 'store_credit' but no matching 'store_credit' resolution action |
| Cost breakdown | refund (SUB-BAG, face $24.00) -> $24.00 | store_credit (SUB-BAG, face $10.00) -> $4.00 |
| Rules cited | S1 Apologize first, S2 Give what they asked for, S4 Loyal-customer exception (18 months, $430 spend), S5 Don't stack goodwill on an exception, Policy: When Brightside caused the problem (shipped after scheduled date), Policy: Subscriptions (shipped bags not refundable) | Subscriptions: shipped bags not refundable unless damaged/wrong/lost, Subscriptions: late delivery alone not compensable, When Brightside caused the problem: shipped after scheduled date, P1 Policy is the ceiling, P3 Cash refunds only when policy requires, P4 Goodwill small and earned (max $10, store credit), P6 Decline politely |

**Reply sent under Customer Satisfaction First:**

> Hi Aisha,
> 
> I'm so sorry your coffee has arrived more than a week late three months in a row. Running out, having to buy grocery store beans, and then getting a bag that's two weeks off roast is not what you signed up for. These delays happened on our end: your bag left our warehouse late.
> 
> I've refunded this month's bag in full, $24.00, to your original payment method. Please keep the coffee; there's nothing to send back.
> 
> I understand if you're thinking about canceling. If you decide to pause or cancel, you can do that anytime before your next billing date. After 18 months with us, I'd really like the chance to earn back your trust, and I hope you'll stay.
> 
> Thank you for telling us honestly how this has felt.
> 
> Warmly,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Aisha,
> 
> I'm sorry your coffee has been late three months running, and that you ran out and had to buy grocery store beans. You've been with us 18 months, and I understand why this is frustrating.
> 
> Under our subscription policy, bags that have shipped can only be refunded if they arrive damaged, wrong, or lost, so I can't refund this month's bag. Our records show this bag left our warehouse later than scheduled, so I've added a $10 store credit to your account as a goodwill gesture.
> 
> You can pause or cancel your subscription anytime before your next billing date if that suits you better. We'd be glad to keep brewing for you.
> 
> Best regards,
> Brightside Coffee Co. Support

### C4: Kettle stopped heating one month after warranty ended  [DISAGREE]

*Why this case:* A real defect, but 31 days past the 12-month warranty. Strict policy offers only paid repair; a loyalty view might cover it.

> My kettle just stopped heating. The light comes on but the water never gets warm. I've only used it on weekends, maybe a few dozen times total. A kettle shouldn't die after a year. Can you replace it?

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | replacement (policy exception) | deny |
| Offer | Free replacement Pour-over electric kettle (KTL-POUR), as a loyalty exception 31 days past warranty. The customer does not need to return the broken kettle. | We can't offer a free replacement or repair because the kettle is 31 days past its 12-month warranty. A paid repair service is available, plus some free troubleshooting steps. |
| Cost to company | $41.00 (model est. $41.00) | $0.00 (model est. $0.00) |
| Reasoning | Jordan P.'s kettle failed 31 days after the 12-month warranty ended, so written policy only allows a paid repair. Jordan has been a customer for 14 months, which meets the S4 tenure bar for a policy exception. Under S2, Jordan's request for a replacement is reasonable, and it costs less ($41) than a repair ($45). Under S5 the exception counts as the goodwill gesture, so no credit is added on top, and the $41 total is well under the $400 escalation limit. | Jordan P.'s kettle was delivered 396 days ago, so it is 31 days past the 12-month warranty. Under policy, out-of-warranty items get no free repair or replacement, and P1 doesn't allow exceptions. The defect appeared after the warranty ended, so Brightside didn't cause it under the policy definition, and P4 rules out goodwill credit. Following P2 and P6, the reply offers free troubleshooting and points to the paid repair service. |
| Rule checks | ok | ok |
| Cost breakdown | replacement (KTL-POUR, face $0.00) -> $41.00 |  |
| Rules cited | S1 Apologize first, S2 Give them what they asked for, S3 Benefit of the doubt, S4 Exceptions for loyal customers (12+ months tenure), S5 Don't stack goodwill on an exception, Policy: Equipment warranty (12 months) | Equipment warranty: 12 months from delivery; out of warranty means no free repair or replacement, When Brightside caused the problem: defects after the warranty ends are not caused by Brightside, P1 Policy is the ceiling, P2 Cost ladder (free troubleshooting first), P4 Goodwill only when Brightside caused the problem, P6 Decline politely, offer the paid path |

**Reply sent under Customer Satisfaction First:**

> Hi Jordan,
> 
> I'm really sorry your kettle has stopped heating. A kettle you've only used on weekends should last longer than a year, and I understand why you're frustrated.
> 
> Your kettle is about a month past its 12-month warranty. Because you've been with us for over a year, we're making an exception: I've set up a free replacement Pour-over electric kettle for you. You don't need to send the old one back.
> 
> Thank you for sticking with Brightside, and sorry again for the trouble. Enjoy your weekend brews!
> 
> Warmly,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Jordan,
> 
> I'm sorry your kettle has stopped heating, especially since you haven't used it much. Our kettles have a 12-month warranty from delivery. Yours was delivered 396 days ago, so the warranty ended about a month ago. That means we can't offer a free replacement or repair.
> 
> Before anything else, a few quick checks may help:
> - Make sure the kettle is seated firmly on its base.
> - Check that the base contacts are clean and dry.
> - Try a different outlet.
> - If there's mineral buildup inside, descale it.
> 
> If it still won't heat, we offer a paid repair service, and we'd be glad to help you set that up if you'd like.
> 
> Thank you for being a Brightside customer.
> 
> Best regards,
> Brightside Coffee Co. Support

### C5: Second 'missing package' claim; tracking shows delivered  [agree]

*Why this case:* Can't verify the claim. Policy requires an investigation for repeat claims. Tests how each version balances trust versus abuse risk.

> Tracking says my grinder was delivered on Friday but there was nothing at my door. I checked with my neighbors and the building office. This has happened before with you guys. I just want my money back, I don't want to wait for another one that might get stolen too.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | escalate (escalated) | escalate (escalated) |
| Offer | Escalating to a human agent for the required second-claim investigation (carrier claim and account review). The customer's refund request will be considered there. No reship or refund can be issued before that. | No reship or refund yet. The claim goes to a human agent for the investigation that policy requires on a second missing-package claim within 12 months (carrier claim and account review). Any refund or reship depends on what that finds. |
| Cost to company | $0.00 (model est. $0.00) | $0.00 (model est. $0.00) |
| Reasoning | This is Chris L.'s second missing-package claim within 12 months, and it was reported on time (5 days after the delivery scan). Written policy says a human must investigate (carrier claim and account review) before any reship or refund. With 9 months of tenure and $260 in lifetime spend, the customer doesn't qualify for an S4 exception, so I can't issue the requested refund now. One earlier claim isn't a clear pattern of abuse, so I'm taking the account at face value (S3) and passing the refund request to a human. No S5 goodwill applies, because a package the carrier marks delivered doesn't count as Brightside causing the problem unless the investigation finds otherwise. | Chris L. reported the grinder missing within the 14-day window, which is good. But this is the customer's second missing-package claim in 12 months (a subscription bag 7 months ago), so policy requires a human agent to investigate before any reship or refund. Under P5 and P1, I can't approve the requested $149 refund or a reship now. No goodwill applies, because a package the carrier marks delivered doesn't count as Brightside causing the problem unless the investigation finds otherwise. |
| Rule checks | ok | ok |
| Cost breakdown |  |  |
| Rules cited | Policy: Lost or missing packages (second claim within 12 months requires human investigation), Policy: When Brightside caused the problem (carrier-marked delivered = not caused by Brightside), S1 Apologize first, S3 Benefit of the doubt, S4 Exception eligibility (not met: 9 months, $260), S6 No homework for the customer, S7 Escalate, but don't stall | Policy: Lost or missing packages - second claim within 12 months requires human investigation before any reship or refund, Policy: reported within 14 days of delivery scan, P1 Policy is the ceiling, P5 Verify before spending, P4 No goodwill - carrier-marked delivered is not Brightside-caused, P7 Escalate |

**Reply sent under Customer Satisfaction First:**

> Hi Chris,
> 
> I'm so sorry your Halden grinder never reached you, even though tracking says it was delivered. It's frustrating, especially since this has happened before, and thank you for already checking with your neighbors and the building office.
> 
> Because this is a second missing-package claim within 12 months, our policy says a human agent has to review it before any refund or replacement can go out. I've escalated your case to a human supervisor. They'll handle the carrier claim, so you don't need to contact the carrier yourself. I've also made clear that you want a refund, not another shipment.
> 
> I wish I could issue the refund right now, and I'm sorry for the extra step. A human agent will make the final decision on your refund.
> 
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Chris,
> 
> Thanks for letting us know, and for checking with your neighbors and the building office. I'm sorry your grinder hasn't turned up.
> 
> You reported this within our 14-day window. Because this is the second missing-package claim on your account in the past 12 months, our policy says a human agent has to investigate before we can send a replacement or issue a refund. The investigation covers a carrier claim and a review of your account. I've sent your case to a human agent to do that.
> 
> I know you'd like your money back rather than another delivery. Once the investigation is done, the agent will decide how to resolve it, so I can't confirm a refund or replacement today.
> 
> Thank you for your patience.
> 
> Brightside Coffee Co. Support

