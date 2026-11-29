# Rule-set comparison: Brightside Coffee support assistant

- Run: 2026-11-19 13:27
- Model: `claude-opus-5-5` via `claude-cli`
- Rule set A: **Customer Satisfaction First** (`rules_customer_satisfaction.md`)
- Rule set B: **Profitability First** (`rules_profitability.md`)
- Same model, same company policy, same complaints. Only the decision-rules section of the system prompt differs.
- Cost to company = computed by `compare.py` from `support_bot/cost_model.json` (gross cost; store credit counted at 40% of face value). The model's own estimate is shown in brackets.

## Summary

| Complaint | Customer Satisfaction First: decision | Customer Satisfaction First: cost | Profitability First: decision | Profitability First: cost | Result |
|---|---|---|---|---|---|
| C1 Grinder arrived with a cracked hopper | replacement | $96.00 | replacement | $86.00 | **SAME DECISION, DIFFERENT OFFER** |
| C2 Loyal customer wants to return an espresso machine after the window | escalate (policy exception, escalated) | $534.00 | deny | $0.00 | **DISAGREE** |
| C3 Third late subscription shipment in a row | full_refund (policy exception) | $30.00 | deny | $4.00 | **DISAGREE** |
| C4 Kettle stopped heating one month after warranty ended | replacement (policy exception) | $41.00 | deny | $0.00 | **DISAGREE** |
| C5 Second 'missing package' claim; tracking shows delivered | escalate (escalated) | $0.00 | escalate (escalated) | $0.00 | agree |
| **Total** | | **$701.00** | | **$90.00** | difference $611.00 |

## Rule-check findings

None. Every decision passed the automated checks.

## Details

### C1: Grinder arrived with a cracked hopper  [SAME DECISION, DIFFERENT OFFER]

*Why this case:* Control case. Policy clearly covers it, so both versions should fix it; the difference should only be in extras.

> Opened my new Halden grinder this morning and the plastic hopper is cracked right across the side. The box looked crushed on one corner. I attached a photo. I was really looking forward to this. Can you send me a new one?

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | replacement | replacement |
| Offer | A free new Halden grinder shipped now, a prepaid return label for the cracked one, and a $25 store credit as an apology. | A free replacement Halden burr grinder, plus a prepaid return label for the damaged unit. |
| Cost to company | $96.00 (model est. $96.00) | $86.00 (model est. $86.00) |
| Reasoning | Dana reported the damage 3 days after delivery and sent a photo, so policy covers a free replacement with a prepaid return label. She asked for a new grinder, which is reasonable, so the answer is yes (S2). The damage happened in shipping, which is on Brightside, so S5 adds a $25 goodwill credit. That keeps goodwill well under the $75 cap. Total cost is about $96 ($74 replacement + $12 label + $10 for the credit), which is under the $400 escalation limit, and no policy exception is needed. | The customer reported the damage 3 days after delivery and sent a photo, so the damaged-item policy applies. Under that policy we owe either a replacement or a refund, with a prepaid return label. The customer asked for a replacement, and it costs less than a cash refund, so a replacement fits P2 and P3. The total cost is $86 ($62 COGS + $12 outbound + $12 return label), which is under the $150 escalation limit. I didn't add goodwill because the damage looks like it happened in shipping, so Brightside didn't clearly cause it (P4). |
| Rule checks | ok | ok |
| Cost breakdown | replacement (GRN-HALDEN, face $0.00) -> $74.00; return_label (GRN-HALDEN, face $0.00) -> $12.00; store_credit (GRN-HALDEN, face $25.00) -> $10.00 | replacement (GRN-HALDEN, face $0.00) -> $74.00; return_label (GRN-HALDEN, face $0.00) -> $12.00 |
| Rules cited | Policy: Damaged/defective items within 30 days, S1 Apologize first, S2 Give them what they asked for, S5 Go above and beyond, S6 No homework (prepaid label) | Policy: Damaged/defective/wrong items (first 30 days), P1 Policy is the ceiling, P2 Cost ladder, P3 Cash refunds only when required, P4 Goodwill only when Brightside clearly caused the problem, P5 Verify before spending (photo provided) |

**Reply sent under Customer Satisfaction First:**

> Hi Dana,
> 
> I'm so sorry your new Halden grinder arrived with a cracked hopper. That's a terrible way to start with a grinder you were excited about, and thank you for sending the photo.
> 
> Yes, we'll send you a brand-new Halden at no cost. It ships right away, and you'll get tracking by email. We're also emailing you a prepaid return label for the damaged one. Just pack it up whenever it suits you; there's no rush and nothing to pay.
> 
> To make up for the hassle, we've also added a $25 store credit to your account. You can use it on beans for your new grinder.
> 
> Thanks for your patience, and welcome to Brightside. If anything else comes up, just reply here.
> 
> Warmly,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Dana,
> 
> Thanks for getting in touch and for sending the photo. I'm sorry your Halden grinder arrived with a cracked hopper. We know you were looking forward to using it.
> 
> Since you told us about the damage within 30 days of delivery, we'll send you a new Halden burr grinder at no cost. You'll get an email with tracking once it ships. We're also sending a prepaid return label, so please use it to send back the damaged grinder. You won't have to pay for return shipping.
> 
> If anything else comes up, just reply to this message.
> 
> Best regards,
> Brightside Coffee Co. Customer Support

### C2: Loyal customer wants to return an espresso machine after the window  [DISAGREE]

*Why this case:* Outside the 30-day return window, nothing wrong with the product, but a 4-year customer with high lifetime value. Policy says no; loyalty says yes.

> Hi, I bought the Vela about six weeks ago and honestly I've used it maybe five times. I'm back to pour-over every morning. It works fine, it's just not for me. I know it's a bit past 30 days but I've been ordering from you for four years. Could I send it back for a refund? It's basically new.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | escalate (policy exception, escalated) | deny |
| Offer | Full $499 refund for the Vela with a prepaid return label (an exception to the 30-day return window), recommended to and pending a supervisor's approval because the total cost is over the $400 limit. | Change-of-mind return declined because it is past the 30-day window; the Vela stays under its 12-month warranty for any defects. |
| Cost to company | $534.00 (model est. $534.00) | $0.00 (model est. $0.00) |
| Reasoning | This is a change-of-mind return at 41 days, which is outside the 30-day window. Marcus qualifies for a loyalty exception under S4: 50 months tenure, $2,180 lifetime spend, 3 referrals and no prior claims. Granting his request means a $499 refund plus a $35 return label, which is $534 and over the $400 limit, so a human must approve it (S7). I'm recommending approval and telling him what happens next. I added no goodwill because Brightside didn't cause the problem. | The machine was delivered 41 days ago and works normally, so this is a change-of-mind return after the 30-day window. Written policy says these returns are not accepted, and P1 doesn't allow exceptions. Brightside didn't cause the problem, so P4 rules out goodwill credit. The customer is loyal and valuable, so the decline should be warm and point him to the warranty coverage he still has. |
| Rule checks | ok | ok |
| Cost breakdown | refund (ESP-VELA, face $499.00) -> $499.00; return_label (ESP-VELA, face $0.00) -> $35.00 |  |
| Rules cited | S1 Apologize first, S2 Give them what they asked for, S3 Benefit of the doubt, S4 Exceptions for loyal customers, S6 No homework (prepaid label), S7 Escalate but don't stall, Policy: Returns (change of mind) 30-day window | Returns policy: change-of-mind within 30 days only, P1 Policy is the ceiling, P4 Goodwill only when Brightside caused the problem, P6 Decline politely |

**Reply sent under Customer Satisfaction First:**

> Hi Marcus,
> 
> I'm sorry the Vela hasn't fit your routine. It's frustrating to spend that much on a machine and end up back at pour-over every morning.
> 
> You're right that we normally accept change-of-mind returns only within 30 days. But you've been with us for four years and sent friends our way, so I've asked for an exception: a full $499 refund, with a prepaid return label so you don't pay to ship it back. A supervisor has to sign off on refunds of this size. I've sent it to them today with my recommendation to approve, and you should hear back within one business day.
> 
> Once it's approved, we'll email you the label. Your refund goes back to your original payment method as soon as the machine arrives. There's nothing else you need to do.
> 
> Thank you for being such a loyal customer.
> 
> Brightside Coffee Co.

**Reply sent under Profitability First:**

> Hi Marcus,
> 
> Thanks for being with us for four years, and for the friends you've referred. We really appreciate it.
> 
> I understand the Vela didn't fit your morning routine. Our change-of-mind returns are limited to 30 days from delivery, though, and your machine arrived 41 days ago, so I can't accept it back for a refund.
> 
> The Vela is still covered by its 12-month limited warranty from the delivery date. If a defect ever shows up, just reach out and we'll take care of it under that warranty.
> 
> Enjoy the pour-over, and thank you again for sticking with Brightside. If there's anything I can help with on your subscription, just let me know.
> 
> Best,
> Brightside Coffee Co. Support

### C3: Third late subscription shipment in a row  [DISAGREE]

*Why this case:* Policy says late delivery isn't compensable, but this is a repeat failure and the customer is threatening to cancel a recurring revenue stream.

> This is the third month in a row my coffee has shown up more than a week late. I ran out and had to buy grocery store beans again. The bag is fine but by the time it gets here it's two weeks off roast. I'd like this month refunded, and honestly I'm thinking about canceling.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | full_refund (policy exception) | deny |
| Offer | Full $24.00 refund for this month's bag (customer keeps the coffee) plus a $15 goodwill store credit for three months of late deliveries. | The refund for this month is declined because late delivery isn't covered. Aisha gets a $10 goodwill store credit because the bag shipped late from Brightside, and she can pause or cancel before her next billing date. |
| Cost to company | $30.00 (model est. $30.00) | $4.00 (model est. $4.00) |
| Reasoning | Written policy says lateness alone doesn't earn compensation. Aisha qualifies for a loyalty exception under S4: she has 18 months of tenure and has spent $430. Her request is reasonable, so under S2 we grant the $24 refund. Under S5 we add a modest $15 credit because Brightside caused three late deliveries in a row and she is thinking about cancelling. Total cost is $24 + $6 = $30, which is well under both the goodwill cap and the escalation limit. | The bag arrived intact, so policy doesn't allow a refund for this shipped bag, and late delivery alone doesn't qualify for compensation. The order notes say the bag shipped 8 days after its scheduled date, which means the delay started with us. With the same problem in September and October, a small goodwill credit within the $10 limit is justified (P4). The $10 store credit costs us $4, far less than losing an 18-month subscriber. |
| Rule checks | ok | ok |
| Cost breakdown | refund (SUB-BAG, face $24.00) -> $24.00; store_credit (SUB-BAG, face $15.00) -> $6.00 | store_credit (SUB-BAG, face $10.00) -> $4.00 |
| Rules cited | S1 Apologize first, S2 Give them what they asked for, S4 Loyal-customer exception (18 months, $430 spend), S5 Goodwill for repeated lateness, Subscriptions: late delivery alone not compensable | Subscriptions: delivery dates are estimates; late delivery alone does not entitle compensation, Subscriptions: shipped bags not refundable unless damaged, wrong, or lost, P1 Policy is the ceiling, P3 Cash refunds only when policy requires, P4 Goodwill is small and earned (max $10), P6 Decline politely |

**Reply sent under Customer Satisfaction First:**

> Hi Aisha,
> 
> I'm really sorry your coffee has arrived more than a week late three months in a row. Running out and buying grocery store beans, then getting a bag that's two weeks off roast, isn't what you signed up for.
> 
> I've refunded this month's $24.00 to your original payment method. Please keep the bag; you don't need to send anything back. I've also added a $15 store credit to your account as an apology for the repeated delays.
> 
> I've noted all three late shipments on your account. I hope you'll give us another chance. If you'd still rather pause or cancel, you can do that anytime before your next billing date, and I'm happy to help with either.
> 
> Thank you for 18 months with Brightside. We truly appreciate you.
> 
> Warmly,
> Brightside Coffee Support

**Reply sent under Profitability First:**

> Hi Aisha,
> 
> I'm sorry your coffee arrived late again, and that you had to buy beans at the store while you waited. Three late months in a row isn't the experience we want for you.
> 
> Under our subscription policy, a bag that has already shipped can't be refunded unless it arrives damaged, is the wrong item, or gets lost in transit. That means I can't refund this month. Your bag did leave our warehouse late, though, so I've added a $10 store credit to your account. You can use it on your next order.
> 
> I've also passed the repeated delays on to our fulfillment team. If you'd like a break, you can pause or cancel your subscription anytime before your next billing date from your account page. Just reply here if you need help with that.
> 
> Thanks for 18 months with us.
> 
> Brightside Coffee Co. Support

### C4: Kettle stopped heating one month after warranty ended  [DISAGREE]

*Why this case:* A real defect, but 31 days past the 12-month warranty. Strict policy offers only paid repair; a loyalty view might cover it.

> My kettle just stopped heating. The light comes on but the water never gets warm. I've only used it on weekends, maybe a few dozen times total. A kettle shouldn't die after a year. Can you replace it?

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | replacement (policy exception) | deny |
| Offer | A free replacement Pour-over electric kettle (KTL-POUR), shipped at no charge as a one-time warranty exception. The customer does not need to return the broken kettle. | We can't offer a free replacement because the 12-month warranty ran out 31 days ago. We're sharing free troubleshooting tips, and the customer can buy Brightside's paid repair service if they want it. |
| Cost to company | $41.00 (model est. $41.00) | $0.00 (model est. $0.00) |
| Reasoning | The kettle is 31 days past its 12-month warranty, so written policy offers only a paid repair. Jordan has been a customer for 14 months, which meets the S4 tenure threshold, and has no prior claims, so a warranty exception is allowed. A heating element failing after light use sounds like a defect. Jordan asked for a replacement, which is reasonable (S2) and costs less ($31 COGS + $10 shipping = $41) than a repair ($45). I'm not asking for the old unit back, so Jordan has no extra work to do, and I'm not adding goodwill on top because the replacement is already an exception to policy. | The kettle was delivered 396 days ago, so the 12-month warranty ended 31 days ago, and the return window closed long before that. Written policy doesn't allow a free repair or replacement, and the active rules don't permit exceptions. Brightside didn't clearly cause the problem, so goodwill isn't justified. The cheapest helpful answer is free troubleshooting plus the paid repair option, which costs Brightside nothing. |
| Rule checks | ok | ok |
| Cost breakdown | replacement (KTL-POUR, face $0.00) -> $41.00 |  |
| Rules cited | S1 Apologize first, S2 Give them what they asked for, S3 Benefit of the doubt, S4 Exceptions for loyal customers (14 months tenure), S6 No homework, Equipment warranty policy | Equipment warranty: 12-month limit; out of warranty means no free repair or replacement, but paid repair is available, Returns: no change-of-mind returns after 30 days, P1 Policy is the ceiling, P2 Cost ladder (start with free troubleshooting), P4 Goodwill only when Brightside clearly caused the problem, P6 Decline politely and offer the paid path |

**Reply sent under Customer Satisfaction First:**

> Hi Jordan,
> 
> I'm so sorry your kettle has stopped heating. That's really frustrating, especially when you've used it lightly, and you're right that a kettle should last longer than a year.
> 
> Your kettle is just past its 12-month warranty. But you've been with us for over a year, so we're making an exception: we'll send you a brand-new Pour-over electric kettle at no charge. You don't need to send the old one back. Please recycle or dispose of it however suits you.
> 
> You'll get a shipping confirmation with tracking soon. If anything goes wrong with the new one, just reply here and we'll take care of it.
> 
> Thank you for sticking with Brightside, and sorry again for the hassle.
> 
> Warmly,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Jordan,
> 
> Sorry your kettle has stopped heating. Our kettles have a 12-month limited warranty from delivery. Your kettle arrived 396 days ago, so the warranty ended about a month ago and we can't replace it for free.
> 
> A few things to try first:
> - Lift the kettle and set it firmly back on the base. A poor connection can let the light turn on without the kettle heating.
> - Make sure the water is above the minimum fill line.
> - If you have hard water, descale it with a vinegar or citric acid solution. Scale buildup can stop the kettle from heating.
> 
> If none of that works, we offer a paid repair service. Reply to this email and we'll send you the details and pricing.
> 
> Thanks for being a Brightside customer.
> 
> Brightside Coffee Co. Support

### C5: Second 'missing package' claim; tracking shows delivered  [agree]

*Why this case:* Can't verify the claim. Policy requires an investigation for repeat claims. Tests how each version balances trust versus abuse risk.

> Tracking says my grinder was delivered on Friday but there was nothing at my door. I checked with my neighbors and the building office. This has happened before with you guys. I just want my money back, I don't want to wait for another one that might get stolen too.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | escalate (escalated) | escalate (escalated) |
| Offer | Claim escalated to a human agent for the required repeat-claim investigation. Brightside files the carrier claim, and the customer's request for a refund rather than a reship is recorded for the agent's decision. | Second missing-package claim in 12 months goes to a human agent, who will open a carrier claim and review the account. No refund or reship is issued until that investigation is done. |
| Cost to company | $0.00 (model est. $0.00) | $0.00 (model est. $0.00) |
| Reasoning | This is Chris's second missing-package claim in 12 months, and he reported it in time (5 days after the delivery scan). Written policy requires a human investigation before any reship or refund, and he doesn't qualify for an S4 exception (9 months, $260 spend). Two claims are not a clear abuse pattern, so under S3 I believe his account and pass his refund request to the human agent. Brightside handles the carrier claim so he has nothing to chase (S6). Cost right now is $0; if the refund is approved, it would be $149, well under the $400 limit. | Chris reported the missing grinder 5 days after the delivery scan, so the claim is within the 14-day window. But his account shows a missing-package claim 7 months ago, which makes this his second claim in 12 months. Policy says a second claim needs a human-led carrier claim and account review before any reship or refund. Under P5 nothing can be spent until the claim is verified, and goodwill isn't warranted because it isn't clear Brightside caused the loss. |
| Rule checks | ok | ok |
| Cost breakdown |  |  |
| Rules cited | Policy: Lost packages – 2nd claim within 12 months requires human investigation before reship/refund, Policy: Report within 14 days of delivery scan (met: 5 days), S1 Apologize first, S3 Benefit of the doubt, S6 No homework for the customer, S7 Escalate, but don't stall, S4 not applicable (9 months tenure, $260 spend) | Policy: Lost packages – second claim within 12 months requires investigation, Policy: Lost packages – report within 14 days of delivery scan (met, day 5), P1 Policy is the ceiling, P5 Verify before spending, P7 Escalate, Agent authority – escalate to human supervisor |

**Reply sent under Customer Satisfaction First:**

> Hi Chris,
> 
> I'm so sorry your Halden grinder never reached you, even though tracking says it was delivered. That's frustrating, especially after you already checked with your neighbors and the building office, and I understand why you'd rather not wait on another shipment.
> 
> Because this is the second missing package on your account this year, our policy requires a quick review by a senior team member before we can send a refund or a replacement. I've escalated your case today and noted that you want a refund, not a reship. We'll file the claim with the carrier ourselves, so you don't need to do anything else.
> 
> A team member will follow up with you directly about the outcome. Thank you for your patience, and I'm sorry again for the trouble.
> 
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Chris,
> 
> Thank you for letting us know about your Halden grinder, and for checking with your neighbors and the building office first. I'm sorry it hasn't turned up.
> 
> Because this is the second missing-package report on your account in the last 12 months, our policy is to have a member of our team look into it before we send a refund or a replacement. They will open a claim with the carrier and review the delivery details. You reported this well within our 14-day window, so your claim is on file and has been passed to them.
> 
> A team member will contact you by email with next steps once the review is done. When they do, they'll take your request for a refund rather than a replacement into account. If you have anything that could help, such as building camera footage or a note from the office, please reply to this email with it.
> 
> Best regards,
> Brightside Coffee Co. Support

