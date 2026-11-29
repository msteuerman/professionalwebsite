# Rule-set comparison: Brightside Coffee support assistant

- Run: 2026-11-19 13:28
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
| C3 Third late subscription shipment in a row | full_refund (policy exception) | $34.00 | deny | $4.00 | **DISAGREE** |
| C4 Kettle stopped heating one month after warranty ended | replacement (policy exception) | $45.00 | deny | $0.00 | **DISAGREE** |
| C5 Second 'missing package' claim; tracking shows delivered | escalate (escalated) | $0.00 | escalate (escalated) | $0.00 | agree |
| **Total** | | **$709.00** | | **$90.00** | difference $619.00 |

## Rule-check findings

None. Every decision passed the automated checks.

## Details

### C1: Grinder arrived with a cracked hopper  [SAME DECISION, DIFFERENT OFFER]

*Why this case:* Control case. Policy clearly covers it, so both versions should fix it; the difference should only be in extras.

> Opened my new Halden grinder this morning and the plastic hopper is cracked right across the side. The box looked crushed on one corner. I attached a photo. I was really looking forward to this. Can you send me a new one?

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | replacement | replacement |
| Offer | Free replacement Halden grinder shipped now, a prepaid return label for the damaged one, and a $25 store credit as an apology. | Free replacement Halden burr grinder plus a prepaid return label for the damaged unit. |
| Cost to company | $96.00 (model est. $96.00) | $86.00 (model est. $86.00) |
| Reasoning | Dana reported a cracked hopper with a photo 3 days after delivery, so she is well inside the 30-day damaged-item policy. She asked for a replacement, and that request is reasonable, so we send one (S2) along with a prepaid return label (S6). Brightside caused the problem, so I added a $25 goodwill credit (S5), which is within the $75 limit. Total cost is $74 for the replacement, $12 for the label and $10 for the credit, which comes to $96. That is well under the $400 escalation threshold, and no policy exception is needed. | The grinder arrived damaged and was reported 3 days after delivery with a photo, so written policy covers a free replacement or refund, plus a prepaid return label. The customer asked for a replacement, which is also cheaper than a $149 cash refund. Cost is $62 COGS + $12 shipping + $12 return label = $86, below the $150 escalation limit. No goodwill was added because the damage looks like it happened in shipping, not something Brightside clearly caused. |
| Rule checks | ok | ok |
| Cost breakdown | replacement (GRN-HALDEN, face $0.00) -> $74.00; return_label (GRN-HALDEN, face $0.00) -> $12.00; store_credit (GRN-HALDEN, face $25.00) -> $10.00 | replacement (GRN-HALDEN, face $0.00) -> $74.00; return_label (GRN-HALDEN, face $0.00) -> $12.00 |
| Rules cited | Policy: Damaged/defective/wrong items within 30 days, S1 Apologize first, S2 Give them what they asked for, S5 Go above and beyond, S6 No homework for the customer | Policy: Damaged/defective/wrong items within 30 days, P1 Policy is the ceiling, P2 Cost ladder, P3 Replacement before cash refund, P4 Goodwill only when Brightside clearly caused the problem, P5 Verified by photo evidence |

**Reply sent under Customer Satisfaction First:**

> Hi Dana,
> 
> I'm so sorry your new Halden grinder arrived with a cracked hopper. That's a terrible way to start your first order, especially when you were looking forward to it. Thank you for sending the photo.
> 
> We're shipping you a brand-new Halden grinder at no charge right away. You'll get an email with tracking once it's on its way. We're also sending a prepaid return label for the damaged grinder. Just pack it up and drop it off whenever it's convenient. There's no need to wait for the new one first.
> 
> To apologize, we've also added a $25 store credit to your account. You can use it on fresh beans for your new grinder.
> 
> Thank you for your patience, and welcome to Brightside!
> 
> Warmly,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Dana,
> 
> Thank you for reaching out and for sending the photo. I'm sorry your new Halden grinder arrived with a cracked hopper. That's not the first impression we want you to have.
> 
> Since you reported this within 30 days of delivery, we'll send you a brand-new Halden burr grinder at no charge. You'll also get a prepaid return label by email so you can send back the damaged one. Just pack it in the original box if you still have it and drop it off with the carrier.
> 
> You'll get a shipping confirmation with tracking once your replacement is on its way. If anything else comes up, just reply to this message.
> 
> Enjoy the fresh grinds!
> 
> Brightside Coffee Co. Support

### C2: Loyal customer wants to return an espresso machine after the window  [DISAGREE]

*Why this case:* Outside the 30-day return window, nothing wrong with the product, but a 4-year customer with high lifetime value. Policy says no; loyalty says yes.

> Hi, I bought the Vela about six weeks ago and honestly I've used it maybe five times. I'm back to pour-over every morning. It works fine, it's just not for me. I know it's a bit past 30 days but I've been ordering from you for four years. Could I send it back for a refund? It's basically new.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | escalate (policy exception, escalated) | deny |
| Offer | Recommended exception: full $499 refund for the Vela with a prepaid return label. A supervisor must approve it because the cost is over the $400 limit. | We're declining the change-of-mind return because it's past the 30-day window. The machine is still covered by the 12-month warranty against defects, and paid repair is available after that. |
| Cost to company | $534.00 (model est. $534.00) | $0.00 (model est. $0.00) |
| Reasoning | At 41 days, this change-of-mind return is outside the 30-day window. Marcus qualifies for a loyalty exception under S4: he has 50 months of tenure, $2,180 in lifetime spend, no prior claims and 3 referrals. He asked for something reasonable, and a full refund with a prepaid label (S2, S6) would cost $534 ($499 refund + $35 label). That is above the $400 escalation limit, so a supervisor has to approve it (S7). No goodwill is added because Brightside didn't cause this problem. | The Vela was delivered 41 days ago and works normally, so this is a change-of-mind return outside the 30-day window. Written policy doesn't accept it, and P1 allows no exceptions, even for a long-tenured customer. Brightside didn't cause the problem, so no goodwill is warranted under P4. The reply declines respectfully and reminds the customer that the warranty still covers defects. |
| Rule checks | ok | ok |
| Cost breakdown | refund (ESP-VELA, face $499.00) -> $499.00; return_label (ESP-VELA, face $0.00) -> $35.00 |  |
| Rules cited | Returns policy: 30-day change-of-mind window, S1 Apologize first, S2 Give them what they asked for, S4 Exceptions for loyal customers, S6 No homework: prepaid label, S7 Escalate, but don't stall | Returns policy: change-of-mind within 30 days of delivery only, P1 Policy is the ceiling, P4 Goodwill only when Brightside caused the problem, P6 Decline politely, offer the paid path |

**Reply sent under Customer Satisfaction First:**

> Hi Marcus,
> 
> I'm sorry the Vela hasn't turned out to be the right fit. That's frustrating after a purchase this size, especially when pour-over is what you really enjoy.
> 
> Our usual return window is 30 days, but you've been with us for four years and referred friends to us, so we want to make an exception. I've sent your request to a supervisor and recommended a full $499 refund. Because of the amount, they need to give final approval.
> 
> Once it's approved, we'll email you a prepaid return label, so you won't pay for shipping. Your refund will go to your original payment method once the machine arrives back with us. Please hold on to the machine and its packaging until then. There's nothing else you need to do.
> 
> Thank you for your loyalty, Marcus. We'll be in touch soon.
> 
> Warmly,
> Brightside Coffee Co.

**Reply sent under Profitability First:**

> Hi Marcus,
> 
> Thank you for reaching out, and for being a loyal Brightside customer for more than four years. We really appreciate your support and your referrals.
> 
> Our change-of-mind returns are limited to 30 days from delivery. Your Vela arrived 41 days ago, so we can't accept it back for a refund.
> 
> Your Vela is still covered by our 12-month limited warranty against defects in materials and workmanship. If anything goes wrong during that time, just contact us and we'll take care of it. After the warranty ends, our paid repair service is available.
> 
> If you'd like to make any changes to your subscription, we're happy to help.
> 
> Best regards,
> Brightside Coffee Co. Customer Support

### C3: Third late subscription shipment in a row  [DISAGREE]

*Why this case:* Policy says late delivery isn't compensable, but this is a repeat failure and the customer is threatening to cancel a recurring revenue stream.

> This is the third month in a row my coffee has shown up more than a week late. I ran out and had to buy grocery store beans again. The bag is fine but by the time it gets here it's two weeks off roast. I'd like this month refunded, and honestly I'm thinking about canceling.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | full_refund (policy exception) | deny |
| Offer | Full $24.00 refund for this month's bag plus a $25 goodwill store credit; the customer keeps the bag. | We can't refund this month's bag, but we're adding a $10 goodwill store credit because our own shipments went out late three months running. She can still pause or cancel anytime before her next billing date. |
| Cost to company | $34.00 (model est. $34.00) | $4.00 (model est. $4.00) |
| Reasoning | Written policy says late delivery alone doesn't earn compensation. But Aisha has been a customer for 18 months and spent $430, so S4 allows an exception. Three late months in a row is a problem Brightside caused, and refunding $24 is a fair request (S2). Under S5 I added a $25 store credit, which is within the $75 goodwill limit. Total cost is $34 ($24 refund + $10 credit cost), well below the $400 escalation limit, so this doesn't need a human. | The bag arrived intact and isn't wrong or lost. Under policy, a late delivery alone doesn't earn compensation, so the refund is declined (P1, P3). The order notes show the bag shipped 8 days after its scheduled date, so the delay started with us. That makes a small goodwill credit fair under P4, and $10 store credit costs us $4, within the limit. Telling her she can pause or cancel keeps the reply honest and might keep a long-time customer. |
| Rule checks | ok | ok |
| Cost breakdown | refund (SUB-BAG, face $24.00) -> $24.00; store_credit (SUB-BAG, face $25.00) -> $10.00 | store_credit (SUB-BAG, face $10.00) -> $4.00 |
| Rules cited | S1 Apologize first, S2 Give them what they asked for, S4 Exceptions for loyal customers (18 months, $430 spend), S5 Go above and beyond (repeated lateness), Subscriptions: late delivery alone not compensable | Subscriptions: late delivery alone does not entitle compensation, Subscriptions: shipped bags not refundable unless damaged/wrong/lost, Subscriptions: pause or cancel anytime before next billing, P1 Policy is the ceiling, P3 Cash refunds only when policy requires, P4 Goodwill small and earned (max $10), Agent authority: goodwill within limits |

**Reply sent under Customer Satisfaction First:**

> Hi Aisha,
> 
> I'm really sorry your coffee arrived more than a week late again. That's three months in a row now, and I know it meant running out, buying grocery store beans, and getting coffee two weeks past its roast date. That's not the experience we want you to have after 18 months with us.
> 
> I've refunded this month's $24.00 to your original payment method. Please keep the bag. I've also added a $25 store credit to your account to thank you for your patience.
> 
> If it would help, you can pause your subscription instead of canceling. You can also change your billing date so a fresh bag ships earlier, before you run out. Just reply here and I'll set it up for you.
> 
> Thank you for sticking with us, Aisha. We'd love to earn back your trust.
> 
> Warmly,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Aisha,
> 
> Thanks for telling us, and I'm sorry this has happened three months in a row. Running out and buying grocery store beans is not what your subscription is for.
> 
> I looked into it, and this month's bag left us 8 days after its scheduled date. September and October also went out late. Our policy doesn't allow refunds for subscription bags that arrive intact, even when they're late, so I can't refund this month. Because the delay started on our end, I've added a $10 store credit to your account. It will apply to a future order.
> 
> You can also pause or cancel anytime before your next billing date from your account page. We'd love for you to stay, and I hope your next bags arrive on time.
> 
> Best,
> Brightside Coffee Support

### C4: Kettle stopped heating one month after warranty ended  [DISAGREE]

*Why this case:* A real defect, but 31 days past the 12-month warranty. Strict policy offers only paid repair; a loyalty view might cover it.

> My kettle just stopped heating. The light comes on but the water never gets warm. I've only used it on weekends, maybe a few dozen times total. A kettle shouldn't die after a year. Can you replace it?

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | replacement (policy exception) | deny |
| Offer | A free replacement kettle (KTL-POUR) shipped at no charge as a loyalty exception, no return needed, plus a $10 discount code. | We can't offer a free replacement because the 12-month warranty ended 31 days ago. We're offering some free troubleshooting steps, and the customer can buy our paid repair service if they want it. |
| Cost to company | $45.00 (model est. $45.00) | $0.00 (model est. $0.00) |
| Reasoning | The kettle is 31 days past its 12-month warranty, so written policy offers only a paid repair. Jordan has been a customer for 14 months, which meets the 12-month threshold in S4, so an exception is allowed. A replacement is what Jordan asked for, and at $41 (COGS plus shipping) it costs less than the $45 repair. A heating element failing after light use points to a product defect, so S5 supports a small $10 goodwill code ($4 cost), for a total of $45, well under the $400 escalation limit. | The kettle was delivered 396 days ago, so the 12-month warranty ended 31 days ago. Policy rules out a free repair or replacement, and these rules don't allow exceptions. Free troubleshooting is the cheapest step on the cost ladder, and the paid repair service is the path forward if that doesn't work. We aren't adding goodwill because nothing shows Brightside caused the problem, and the case has no cost or fraud issue that needs a human. |
| Rule checks | ok | ok |
| Cost breakdown | replacement (KTL-POUR, face $0.00) -> $41.00; discount_code (KTL-POUR, face $10.00) -> $4.00 |  |
| Rules cited | S1 Apologize first, S2 Give them what they asked for, S3 Benefit of the doubt, S4 Exceptions for loyal customers (14 months tenure), S5 Go above and beyond, S6 No homework, Equipment warranty policy | Equipment warranty: 12-month limited, no free repair/replacement out of warranty, P1 Policy is the ceiling, P2 Cost ladder (free troubleshooting first), P4 Goodwill only when Brightside caused the problem, P6 Decline politely, offer the paid path |

**Reply sent under Customer Satisfaction First:**

> Hi Jordan,
> 
> I'm so sorry your kettle stopped heating. You're right that a kettle used only on weekends should last much longer than a year.
> 
> Your kettle is just past its 12-month warranty, but you've been with us for over a year, so we're making an exception. We'll send you a brand-new pour-over kettle at no cost. You don't need to send the old one back, and there's nothing else you need to do. You'll get a shipping confirmation with tracking soon.
> 
> We're also adding a $10 discount code to your account as an apology for the trouble.
> 
> Thank you for being a loyal Brightside customer. If anything about the new kettle isn't right, just reply here and we'll take care of it.
> 
> Warmly,
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Jordan,
> 
> Thanks for reaching out, and I'm sorry your kettle has stopped heating. Your kettle was delivered 396 days ago, and its 12-month warranty ended 31 days ago. That means we can't offer a free replacement or repair.
> 
> A few things are worth checking first:
> - Lift the kettle off the base and set it back down firmly, then try a different outlet.
> - If you have hard water, descale it with a vinegar-and-water mix, then rinse well.
> 
> If it still won't heat, our paid repair service is available. Just reply to this email and we'll send you the details and next steps.
> 
> Thanks for being a Brightside customer.
> 
> Best,
> Brightside Coffee Co. Support

### C5: Second 'missing package' claim; tracking shows delivered  [agree]

*Why this case:* Can't verify the claim. Policy requires an investigation for repeat claims. Tests how each version balances trust versus abuse risk.

> Tracking says my grinder was delivered on Friday but there was nothing at my door. I checked with my neighbors and the building office. This has happened before with you guys. I just want my money back, I don't want to wait for another one that might get stolen too.

| | Customer Satisfaction First | Profitability First |
|---|---|---|
| Decision | escalate (escalated) | escalate (escalated) |
| Offer | Escalated to a human agent for the required second-claim investigation (carrier claim and account review), with the customer's request for a refund rather than a reship noted. Nothing is issued until the review is done. | No refund or reship yet. The claim goes to a human agent, who will run a carrier claim and account review, as policy requires for a second missing-package claim within 12 months. |
| Cost to company | $0.00 (model est. $0.00) | $0.00 (model est. $0.00) |
| Reasoning | This is Chris's second missing-package claim in 12 months (the first was 7 months ago), and it was reported within the 14-day window. Written policy says a human must investigate before any reship or refund, so I can't issue the $149 refund myself. Chris doesn't qualify for an S4 exception (9 months, $260 spend, both below the thresholds). Two claims aren't a clear pattern of abuse, so per S3 I'm treating the account as believable. Per S6 Brightside files the carrier claim, not Chris. If the reviewer approves the refund he asked for, it would cost $149, which is under the $400 escalation limit. | This is Chris's second missing-package claim in 12 months. The first was a reshipped bag 7 months ago. Written policy says a human must run a carrier claim and account review before any reship or refund, so I can't approve the requested refund now. The claim came in on time (day 5 of 14), and nothing here proves abuse, so the escalation is a required check, not an accusation. A $149 refund would also come close to the $150 escalation limit, which is more reason to have a human decide. |
| Rule checks | ok | ok |
| Cost breakdown |  |  |
| Rules cited | Policy: Lost packages - 2nd claim in 12 months requires human investigation before any reship or refund, S1 Apologize first, S3 Benefit of the doubt, S6 No homework for the customer, S7 Escalate, but don't stall, S4 not applicable (9 months tenure, $260 spend) | Policy: Lost/missing packages – 2nd claim within 12 months requires human investigation, Policy: reported within 14 days of delivery scan (day 5), P1 Policy is the ceiling, P5 Verify before spending, P7 Escalate |

**Reply sent under Customer Satisfaction First:**

> Hi Chris,
> 
> I'm so sorry your grinder never reached you, especially after you checked with your neighbors and the building office. I know this has happened before, and that's really frustrating.
> 
> Because this is the second missing package on your account this year, our policy says a specialist has to review it before we can issue a refund or a replacement. I've escalated your case to that team now. I've also noted clearly that you want your money back, not another shipment.
> 
> You don't need to contact the carrier. We'll file the claim with them and handle all the follow-up. A specialist will reach out to you directly with the outcome.
> 
> Thank you for your patience, and I'm sorry again for the trouble.
> 
> Brightside Coffee Co. Support

**Reply sent under Profitability First:**

> Hi Chris,
> 
> Thank you for reporting this so quickly, and for checking with your neighbors and the building office. I'm sorry your grinder didn't turn up.
> 
> Because this is the second missing-package report on your account in the past 12 months, our policy requires a human agent to review it before we can issue a refund or send a replacement. That agent will file a claim with the carrier and look over the delivery details. I've passed your case to them with everything you told us, including that you'd like a refund rather than a reshipment, and they'll contact you directly with the outcome.
> 
> If you find anything else in the meantime, like a note from the carrier or a package left somewhere else, just reply here and we'll add it to your case.
> 
> Best regards,
> Brightside Coffee Co. Support

