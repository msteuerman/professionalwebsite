// Repeatable calculation tests for Quote-Ledger-v3.html.
// Loads the <script id="ql-core"> block straight out of the HTML file (the exact code the page runs), so there's no copy to drift.
// Run from the repo root:  node demo-src/quote-ledger/tests.mjs   (add --md for a Markdown table)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const file = fileURLToPath(new URL("../../public/demos/quote-ledger/index.html", import.meta.url));
const html = readFileSync(file, "utf8");
const core = html.match(/<script id="ql-core">([\s\S]*?)<\/script>/);
if (!core) { console.error("Could not find <script id=\"ql-core\"> in " + file); process.exit(2); }
const ctx = {}; vm.createContext(ctx); vm.runInContext(core[1], ctx);
const QL = ctx.QL;

const results = [];
function check(id, area, name, expected, actualFn){
  let actual, pass;
  try { actual = actualFn(); pass = JSON.stringify(actual) === JSON.stringify(expected); }
  catch (e) { actual = "THREW: " + e.message; pass = false; }
  results.push({id, area, name, expected, actual, pass});
}

// ---------- helpers ----------
const sample = (over = {}) => ({...QL.sampleState(), ...over});
const sup = (name, price, ship, terms, days, extra = {}) => ({id:name.replace(/\W/g, "") || "x", example:false, name, price:String(price), ship:String(ship), terms, days:String(days), ...extra});
const byName = (R, n) => R.quotes.find(q => q.name === n);
const usd = c => c == null ? null : +(c / 100).toFixed(2);
const winner = R => R.winner ? R.winner.name : null;
const order = R => R.ranked.map(q => q.name);
const allFinite = R => {
  const nums = [];
  const walk = v => { if (typeof v === "number") nums.push(v); else if (v && typeof v === "object") for (const k in v) if (k !== "with") walk(v[k]); };
  R.quotes.forEach(q => { walk(q.totals); walk(q.scores); walk(q.days); });
  return nums.every(Number.isFinite) && R.quotes.every(q => !q.totals || q.totals.used >= 0);
};

// ---------- 1. Original sample totals ----------
{
  const R = QL.compare(sample());
  const H = byName(R, "Harborline Paper Goods");
  check("T01", "Sample totals", "Harborline normal total, 20,000 cups", 1820, () => usd(H.totals.normal));
  check("T02", "Sample totals", "Harborline early-payment total", 1786, () => usd(H.totals.early));
  check("T03", "Sample totals", "Harborline discount (2% of $1,700 merchandise only)", 34, () => usd(H.totals.discount));
  check("T04", "Sample totals", "Default plan is normal terms; Harborline ranked on normal total", ["normal", 1820], () => [H.totals.basis, usd(H.totals.used)]);
  check("T05", "Sample totals", "Mesa / Keystone / Brightfield normal totals", [1790, 1535, 1900],
        () => ["Mesa Supply Co.", "Keystone Cup Works", "Brightfield Wholesale"].map(n => usd(byName(R, n).totals.normal)));
  check("T06", "Sample totals", "Brightfield early total (1% of $1,760 off)", 1882.4, () => usd(byName(R, "Brightfield Wholesale").totals.early));
  check("T07", "Sample totals", "All four sample quotes flagged as fictional examples", [true, true, true, true], () => R.quotes.map(q => q.example));
}

// ---------- 2. Cost / Balance / Speed ----------
{
  check("T08", "Priorities", "Cost → lowest eligible total", ["Keystone Cup Works", "Mesa Supply Co.", "Harborline Paper Goods", "Brightfield Wholesale"],
        () => order(QL.compare(sample({priority:"cost"}))));
  check("T09", "Priorities", "Speed → shortest eligible delivery", ["Brightfield Wholesale", "Harborline Paper Goods", "Mesa Supply Co.", "Keystone Cup Works"],
        () => order(QL.compare(sample({priority:"speed"}))));
  const R = QL.compare(sample({priority:"balanced"}));
  check("T10", "Priorities", "Balance winner (normal terms)", "Brightfield Wholesale", () => winner(R));
  check("T11", "Priorities", "Balance scores: Brightfield 88.47, Harborline 87.19 (60/40, hand-calculated)", [88.47, 87.19],
        () => [+R.ranked[0].scores.balance.toFixed(2), +R.ranked[1].scores.balance.toFixed(2)]);
  check("T12", "Priorities", "Unknown priority falls back to Balance", "balanced", () => QL.compare(sample({priority:"cheapest!"})).order.priority);
}

// ---------- 3. Early-payment discount ----------
{
  const early = d => QL.compare(sample({payPlan:"early", payWithin:String(d)}));
  let R = early(10);
  check("T13", "Discount", "Pay early within 10 days: Harborline qualifies (2/10) → $1,786 used", ["early", 1786], () => { const q = byName(R, "Harborline Paper Goods"); return [q.totals.basis, usd(q.totals.used)]; });
  check("T14", "Discount", "Pay within 10 days: Brightfield 1/15 also qualifies → $1,882.40", 1882.4, () => usd(byName(R, "Brightfield Wholesale").totals.used));
  check("T15", "Discount", "Suppliers with no discount stay on normal total when paying early", [1790, 1535], () => [usd(byName(R, "Mesa Supply Co.").totals.used), usd(byName(R, "Keystone Cup Works").totals.used)]);
  R = early(12);
  check("T16", "Discount", "Pay within 12 days: Harborline ineligible (deadline 10) → normal $1,820", ["normal", 1820], () => { const q = byName(R, "Harborline Paper Goods"); return [q.totals.basis, usd(q.totals.used)]; });
  check("T17", "Discount", "Pay within 12 days: Brightfield still eligible (deadline 15)", "early", () => byName(R, "Brightfield Wholesale").totals.basis);
  check("T18", "Discount", "Pay within 16 days: nobody qualifies", ["normal","normal","normal","normal"], () => early(16).quotes.map(q => q.totals.basis));
  check("T19", "Discount", "Normal plan never applies an offered discount", 1820, () => usd(byName(QL.compare(sample({payPlan:"normal"})), "Harborline Paper Goods").totals.used));
  check("T20", "Discount", "Pay early with blank payment day → order error, no recommendation", ["order", null], () => { const r = QL.compare(sample({payPlan:"early", payWithin:""})); return [r.outcome, r.winner]; });
  check("T21", "Discount", "Discount never touches shipping: 100/0 net 30 with $50 shipping → $50", 50,
        () => usd(QL.compare({need:"10", payPlan:"early", payWithin:"0", suppliers:[sup("Free goods", 5, 50, "100/0 net 30", 3)]}).quotes[0].totals.used));
}

// ---------- 4. Payment terms parsing ----------
{
  const T = s => { const t = QL.parseTerms(s); return t.state === "ok" ? {net:t.net, pct:t.disc ? t.disc.pct : null, dd:t.disc ? t.disc.days : null} : t.state; };
  check("T22", "Terms", "net 30 / Net 45 / NET 90 / n/30", [{net:30,pct:null,dd:null},{net:45,pct:null,dd:null},{net:90,pct:null,dd:null},{net:30,pct:null,dd:null}],
        () => ["net 30", "Net 45", "NET 90", "n/30"].map(T));
  check("T23", "Terms", "2/10 net 30 · 2/10, n/30 · 2% 10 days net 30 · 1.5/10 net 45", [{net:30,pct:2,dd:10},{net:30,pct:2,dd:10},{net:30,pct:2,dd:10},{net:45,pct:1.5,dd:10}],
        () => ["2/10 net 30", "2/10, n/30", "2% 10 days net 30", "1.5/10 net 45"].map(T));
  check("T24", "Terms", "due on receipt → net 0", {net:0,pct:null,dd:null}, () => T("due on receipt"));
  check("T25", "Terms", "blank terms allowed (optional)", "blank", () => T("   "));
  check("T26", "Terms", "“delivery 9/23” is NOT read as a discount", "error", () => T("delivery 9/23"));
  check("T27", "Terms", "“9/23” alone rejected (incomplete)", "error", () => T("9/23"));
  check("T28", "Terms", "Rejects 150/10 net 30, 0/10 net 30, 2/40 net 30, -2/10 net 30, 2/10.5 net 30, net -5, net 30.5, 2/10, abc",
        Array(9).fill("error"), () => ["150/10 net 30","0/10 net 30","2/40 net 30","-2/10 net 30","2/10.5 net 30","net -5","net 30.5","2/10","abc"].map(T));
  check("T29", "Terms", "Specific message for discount deadline after net date", "The discount deadline (40 days) can't be later than the full-payment deadline (30 days).",
        () => QL.parseTerms("2/40 net 30").msg);
  check("T30", "Terms", "Specific message for discount over 100%", "A discount can't be more than 100%.", () => QL.parseTerms("150/10 net 30").msg);
  check("T31", "Terms", "Malformed terms make the quote incomplete (excluded)", "incomplete",
        () => QL.compare({need:"100", suppliers:[sup("A", 1, 0, "delivery 9/23", 2)]}).quotes[0].status);
  check("T32", "Terms", "Longer net terms don't change totals (net 30 vs net 90, otherwise identical)", [10500, 10500, "Net30"],
        () => { const r = QL.compare({need:"100", priority:"cost", suppliers:[sup("Net30", 100, 500, "net 30", 5), sup("Net90", 100, 500, "net 90", 5)]}); return [usd(r.ranked[0].totals.used), usd(r.ranked[1].totals.used), r.ranked[0].name]; });
}

// ---------- 5. Quantity validation ----------
{
  const Q = v => { const r = QL.compare(sample({need:v})); return [r.outcome, r.order.errors.need, r.winner]; };
  check("T33", "Quantity", "0 → error, no winner", ["need", "Quantity must be at least 1.", null], () => Q("0"));
  check("T34", "Quantity", "blank → error, no winner", ["need", "Enter how many units you need.", null], () => Q(""));
  check("T35", "Quantity", "-5 → error", ["need", "Quantity can't be negative.", null], () => Q("-5"));
  check("T36", "Quantity", "2.5 → error", ["need", "Quantity must be a whole number.", null], () => Q("2.5"));
  check("T37", "Quantity", "abc / 1e5 → error", ["need","need"], () => [Q("abc")[0], Q("1e5")[0]]);
  check("T38", "Quantity", "“20,000” accepted as 20000", 20000, () => QL.compare(sample({need:"20,000"})).order.qty);
  check("T39", "Quantity", "Invalid quantity → no totals computed at all", [null,null,null,null], () => QL.compare(sample({need:"0"})).quotes.map(q => q.totals));
}

// ---------- 6. Shipping, price, delivery validation ----------
{
  const one = (price, ship, days) => QL.compare({need:"100", suppliers:[sup("A", price, ship, "net 30", days), sup("B", 2, 0, "net 30", 3)]}).quotes[0];
  check("T40", "Shipping", "Blank shipping → incomplete, not treated as free", ["incomplete", "Enter shipping. Type 0 if it's free."], () => { const q = one(1, "", 2); return [q.status, q.errors.ship]; });
  check("T41", "Shipping", "Explicit 0 shipping → complete, free", ["eligible", 100], () => { const q = one(1, "0", 2); return [q.status, usd(q.totals.used)]; });
  check("T42", "Shipping", "Negative shipping rejected", ["incomplete", "Shipping can't be negative."], () => { const q = one(1, "-500", 2); return [q.status, q.errors.ship]; });
  check("T43", "Price", "Price 0 rejected; blank rejected; $0.085 accepted", ["Price must be more than $0.", "Enter the price per unit.", 0.085],
        () => [one("0", 0, 2).errors.price, one("", 0, 2).errors.price, QL.parseNumber("$0.085", QL.SPECS.price).value]);
  check("T44", "Delivery", "Blank delivery rejected; 2.5 rejected; -1 rejected", ["Enter delivery days. Type 0 for same-day.", "Use whole days, like 7.", "Delivery days can't be negative."],
        () => [one(1, 0, "").errors.days, one(1, 0, "2.5").errors.days, one(1, 0, "-1").errors.days]);
  check("T45", "Price", "Huge price × quantity can't overflow into a ranked total", "incomplete",
        () => QL.compare({need:"1000000000", suppliers:[sup("Big", 1000000, 0, "", 1)]}).quotes[0].status);
}

// ---------- 7. Same-day delivery ----------
{
  const R = QL.compare({need:"10", priority:"speed", suppliers:[sup("Next day", 1, 0, "", 1), sup("Same day", 1, 0, "", 0)]});
  check("T46", "Delivery", "Speed: same-day (0) beats next-day (1)", "Same day", () => winner(R));
  const B = QL.compare({need:"10", priority:"balanced", suppliers:[sup("Next day", 1, 0, "", 1), sup("Same day", 1, 0, "", 0)]});
  check("T47", "Delivery", "Balance with a 0-day quote: finite scores, same-day wins at equal cost", ["Same day", true], () => [winner(B), allFinite(B)]);
  const Z = QL.compare({need:"10", priority:"balanced", suppliers:[sup("A", 1, 0, "", 0), sup("B", 1, 0, "", 0)]});
  check("T48", "Delivery", "All quotes same-day: speed scores 100, no NaN", [100, 100, true], () => [Z.ranked[0].scores.speed, Z.ranked[1].scores.speed, allFinite(Z)]);
}

// ---------- 8. Zero totals ----------
{
  const R = QL.compare({need:"10", priority:"balanced", payPlan:"early", payWithin:"0", suppliers:[sup("Free", 5, 0, "100/0 net 30", 4), sup("Paid", 5, 0, "net 30", 2)]});
  check("T49", "Zero totals", "100% discount + $0 shipping → valid $0 total, finite scores", [0, true], () => [usd(byName(R, "Free").totals.used), allFinite(R)]);
  check("T50", "Zero totals", "Cost mode picks the $0 quote", "Free", () => winner(QL.compare({need:"10", priority:"cost", payPlan:"early", payWithin:"0", suppliers:[sup("Free", 5, 0, "100/0 net 30", 4), sup("Paid", 5, 0, "net 30", 2)]})));
  const Z = QL.compare({need:"10", payPlan:"early", payWithin:"0", suppliers:[sup("A", 5, 0, "100/0 net 30", 4), sup("B", 5, 0, "100/0 net 30", 2)]});
  check("T51", "Zero totals", "All totals $0 → cost scores 100, no division by zero", [100, 100, true], () => [Z.ranked[0].scores.cost, Z.ranked[1].scores.cost, allFinite(Z)]);
}

// ---------- 9. Incomplete, single, none, ties ----------
{
  const R = QL.compare({need:"100", priority:"cost", suppliers:[sup("Cheap but incomplete", 0.5, "", "", 1), sup("A", 1, 10, "", 3), sup("B", 2, 0, "", 1)]});
  check("T52", "Completeness", "Incomplete quote excluded even though it would be cheapest", ["A", ["A","B"], ["Cheap but incomplete"]], () => [winner(R), order(R), R.notRanked.map(q => q.name)]);
  const one = QL.compare({need:"100", suppliers:[sup("Solo", 1, 0, "", 3)]});
  check("T53", "Completeness", "One complete quote → outcome 'single', no winner declared", ["single", null], () => [one.outcome, one.winner]);
  check("T54", "Completeness", "No quotes → 'no-complete'", "no-complete", () => QL.compare({need:"100", suppliers:[]}).outcome);
  check("T55", "Completeness", "Only blank cards → 'no-complete', blanks not listed as incomplete", ["no-complete", 0],
        () => { const r = QL.compare({need:"100", suppliers:[QL.blankSupplier(), QL.blankSupplier()]}); return [r.outcome, r.notRanked.length]; });
  const tie = QL.compare({need:"100", priority:"cost", suppliers:[sup("First", 1, 10, "", 5), sup("Second", 1, 10, "", 3)]});
  check("T56", "Ties", "Cost tie → broken by faster delivery, reported", ["Second", "total", "delivery"], () => [winner(tie), tie.tie.on, tie.tie.brokenBy]);
  const same = QL.compare({need:"100", priority:"cost", suppliers:[sup("First", 1, 10, "", 5), sup("Second", 1, 10, "", 5)]});
  check("T57", "Ties", "Exact duplicate → entry order decides, reported", ["First", "entry"], () => [winner(same), same.tie.brokenBy]);
  const sp = QL.compare({need:"100", priority:"speed", suppliers:[sup("Pricier", 2, 0, "", 2), sup("Cheaper", 1, 0, "", 2)]});
  check("T58", "Ties", "Speed tie → broken by lower total", ["Cheaper", "delivery", "total"], () => [winner(sp), sp.tie.on, sp.tie.brokenBy]);
  check("T59", "Ties", "Ranking is stable across repeated runs", true,
        () => { const s = sample({priority:"balanced"}); const a = order(QL.compare(s)); return [1,2,3,4,5].every(() => JSON.stringify(order(QL.compare(s))) === JSON.stringify(a)); });
  const bt = QL.compare({need:"100", priority:"balanced", suppliers:[sup("X", 1, 0, "", 2), sup("Y", 1, 0, "", 2)]});
  check("T60", "Ties", "Balance tie → reported and broken consistently", ["X", "score", "entry"], () => [winner(bt), bt.tie.on, bt.tie.brokenBy]);
}

// ---------- 10. Delivery deadline ----------
{
  const R = QL.compare(sample({priority:"cost", neededWithin:"10"}));
  check("T61", "Deadline", "Needed within 10: Mesa (14) and Keystone (21) excluded; cost winner Harborline", ["Harborline Paper Goods", ["Mesa Supply Co.","Keystone Cup Works"]],
        () => [winner(R), R.notRanked.map(q => q.name)]);
  check("T62", "Deadline", "Excluded quote keeps its totals and a reason", [1790, "Misses your 10-day deadline (delivers in 14 days)."],
        () => { const q = byName(R, "Mesa Supply Co."); return [usd(q.totals.used), q.reason]; });
  check("T63", "Deadline", "Deadline equal to delivery days counts as met (21 → all four eligible)", 4, () => QL.compare(sample({neededWithin:"21"})).ranked.length);
  check("T64", "Deadline", "Needed within 3: none qualify", ["none-qualify", null], () => { const r = QL.compare(sample({neededWithin:"3"})); return [r.outcome, r.winner]; });
  check("T65", "Deadline", "Needed within 0 with a same-day quote → that quote only (single)", ["single", "Same"],
        () => { const r = QL.compare({need:"5", neededWithin:"0", suppliers:[sup("Same", 1, 0, "", 0), sup("Later", 1, 0, "", 1)]}); return [r.outcome, r.ranked[0].name]; });
  check("T66", "Deadline", "Invalid deadline (abc / -1 / 2.5) blocks the recommendation", ["order","order","order"],
        () => ["abc", "-1", "2.5"].map(v => QL.compare(sample({neededWithin:v})).outcome));
  check("T67", "Deadline", "Blank deadline = no requirement", ["ranked", 4], () => { const r = QL.compare(sample({neededWithin:""})); return [r.outcome, r.ranked.length]; });
}

// ---------- 11. Saved-data handling ----------
{
  check("T68", "Storage", "Malformed saved data rejected (null / string / suppliers not array)", [null, null, null],
        () => [QL.sanitizeState(null), QL.sanitizeState("x"), QL.sanitizeState({suppliers:"nope"})]);
  const legacy = {need:20000, unit:"cups", priority:"speed", sample:true, suppliers:[{name:"Harborline Paper Goods", price:0.085, ship:120, terms:"2/10 net 30", days:7}]};
  const m = QL.sanitizeState(legacy, true);
  check("T69", "Storage", "Legacy v2 data imported: numbers → text, sample flag kept per card, normal terms default",
        ["20000", "0.085", true, "speed", "normal"], () => [m.need, m.suppliers[0].price, m.suppliers[0].example, m.priority, m.payPlan]);
  check("T70", "Storage", "Legacy import then compare → Harborline normal $1,820 (no silent discount)", 1820, () => usd(QL.compare(m).quotes[0].totals.used));
  const junk = QL.sanitizeState({need:{}, priority:7, payPlan:"weird", suppliers:[null, 5, {name:["x"], price:{}, id:"bad id!"}]}, false);
  check("T71", "Storage", "Junk fields coerced safely", [ "", "balanced", "normal", 1, "", "" ], () => [junk.need, junk.priority, junk.payPlan, junk.suppliers.length, junk.suppliers[0].name, junk.suppliers[0].price]);
  check("T72", "Storage", "Duplicate supplier ids are made unique", true,
        () => { const s = QL.sanitizeState({suppliers:[{id:"a"}, {id:"a"}]}, false); return s.suppliers[0].id !== s.suppliers[1].id; });
}

// ---------- 12. No NaN / Infinity / negatives across every scenario above ----------
{
  const scenarios = [sample(), sample({priority:"speed"}), sample({payPlan:"early", payWithin:"10"}), sample({need:"1"}), sample({need:"999999999"}),
    {need:"3", suppliers:[sup("a", "0.001", "0", "", "0"), sup("b", "999999", "0", "100/0 net 0", "3650")], payPlan:"early", payWithin:"0"}];
  check("T73", "Robustness", "All totals/scores finite and non-negative across stress scenarios", true, () => scenarios.every(s => allFinite(QL.compare(s))));
}

// ---------- 13. Recommendation sentences (QL.explain, generated from the inputs) ----------
{
  const X = s => { const x = QL.explain(QL.compare(s)); return x && [x.lead, x.detail]; };
  check("T74", "Explain", "Balance default: trade-off once, then the runner-up margin (narrowly, 88.5 to 87.2)",
        ["Brightfield costs $365 more than Keystone and delivers 16 days sooner.",
         "Brightfield narrowly beats Harborline on balance score, 88.5 to 87.2."],
        () => X(sample({priority:"balanced"})));
  check("T75", "Explain", "Cost default: cheaper-but-slower trade-off vs the fastest, plain “beats” on total",
        ["Keystone costs $365 less than Brightfield but delivers 16 days later.",
         "Keystone beats Mesa on total cost, $1,535 to $1,790."],
        () => X(sample({priority:"cost"})));
  check("T76", "Explain", "Speed default: trade-off vs the lowest total, plain “beats” on delivery",
        ["Brightfield costs $365 more than Keystone and delivers 16 days sooner.",
         "Brightfield beats Harborline on delivery time, 5 days to 7 days."],
        () => X(sample({priority:"speed"})));
  check("T77", "Explain", "Sentences follow the inputs: Keystone shipping $95 → $195 shrinks the gap to $265",
        "Brightfield costs $265 more than Keystone and delivers 16 days sooner.",
        () => { const s = sample(); s.suppliers[2].ship = "195"; return QL.explain(QL.compare(s)).lead; });
  check("T78", "Explain", "Cost tie broken by delivery: no trade-off, tie explained with the day gap",
        ["No trade-off: no eligible quote costs less or delivers sooner than Second.",
         "Second and First tie on total cost at $110; Second ranks first because it delivers 2 days sooner."],
        () => X({need:"100", priority:"cost", suppliers:[sup("First", 1, 10, "", 5), sup("Second", 1, 10, "", 3)]}));
  check("T79", "Explain", "Speed tie broken by total, singular day (no “1 days”)",
        ["No trade-off: no eligible quote costs less or delivers sooner than Cheaper.",
         "Cheaper and Pricier tie on delivery time at 1 day; Cheaper ranks first because its total is $100 lower."],
        () => X({need:"100", priority:"speed", suppliers:[sup("Pricier", 2, 0, "", 1), sup("Cheaper", 1, 0, "", 1)]}));
  check("T80", "Explain", "Balance score tie decided by entry order",
        ["No trade-off: no eligible quote costs less or delivers sooner than X.",
         "X and Y tie on balance score at 100.0; X ranks first because it was entered first."],
        () => X({need:"100", priority:"balanced", suppliers:[sup("X", 1, 0, "", 2), sup("Y", 1, 0, "", 2)]}));
  check("T81", "Explain", "Cheaper-and-faster winner: “No trade-off”, runner-up line still shown in Balance",
        ["No trade-off: Alpha has both the lowest total and the fastest delivery.",
         "Alpha beats Beta on balance score, 100.0 to 50.0."],
        () => X({need:"100", priority:"balanced", suppliers:[sup("Alpha", 1, 0, "", 2), sup("Beta", 2, 0, "", 4)]}));
  check("T82", "Explain", "Two quotes in Speed mode: the runner-up line is dropped rather than repeat the trade-off",
        ["Fast costs $50 more than Slow and delivers 1 day sooner.", null],
        () => X({need:"100", priority:"speed", suppliers:[sup("Slow", 1, 0, "", 3), sup("Fast", 1.5, 0, "", 2)]}));
  check("T83", "Explain", "Cost margin under 2% → “narrowly beats”",
        "A narrowly beats B on total cost, $1,000 to $1,010.",
        () => QL.explain(QL.compare({need:"100", priority:"cost", suppliers:[sup("Fast", 20, 0, "", 1), sup("A", 10, 0, "", 5), sup("B", 10.1, 0, "", 5)]})).detail);
  check("T84", "Explain", "Single eligible (needed within 5): one quote, the other three named as missing the deadline",
        ["Brightfield Wholesale is the only eligible quote, so there's no trade-off to weigh.", "3 quotes miss your 5-day deadline."],
        () => X(sample({neededWithin:"5"})));
  check("T85", "Explain", "Single complete quote with nothing excluded → prompt to add another",
        ["Solo is the only eligible quote, so there's no trade-off to weigh.", "Add at least one more complete quote to compare."],
        () => X({need:"100", suppliers:[sup("Solo", 1, 0, "", 3)]}));
  check("T86", "Explain", "None eligible (needed within 3): names the quickest late quote",
        ["No quote can deliver within 3 days.", "The quickest complete quote is Brightfield Wholesale at 5 days. Allow more time or add another supplier."],
        () => X(sample({neededWithin:"3"})));
  check("T87", "Explain", "None eligible, same-day deadline plus an incomplete quote",
        ["No complete quote offers same-day delivery.", "The quickest complete quote is Late at 1 day. Allow more time or add another supplier. 1 quote is incomplete."],
        () => X({need:"5", neededWithin:"0", suppliers:[sup("Late", 1, 0, "", 1), sup("Broken", 1, "", "", 0)]}));
  check("T88", "Explain", "None eligible because every quote is incomplete",
        ["No complete quotes yet.", "Each quote needs a price per unit, shipping (type 0 if it's free) and delivery days (0 for same-day). Payment terms are optional. 2 quotes are incomplete: see the notes on their cards."],
        () => X({need:"100", suppliers:[sup("A", 1, "", "", 2), sup("B", "", 0, "", 2)]}));
  check("T91", "Explain", "Short names only when the first word is unique; cents kept when the amount isn't whole",
        ["Brightfield Wholesale costs $36.50 more than Brightfield Direct and delivers 2 days sooner.", null],
        () => X({need:"100", priority:"speed", suppliers:[sup("Brightfield Wholesale", 1.365, 0, "", 3), sup("Brightfield Direct", 1, 0, "", 5)]}));
  check("T92", "Explain", "A one-word supplier name is used as entered",
        "Acme costs $10 more than Bolt and delivers 1 day sooner.",
        () => QL.explain(QL.compare({need:"100", priority:"speed", suppliers:[sup("Acme", 1.1, 0, "", 2), sup("Bolt", 1, 0, "", 3)]})).lead);
  check("T89", "Explain", "Order error → no sentences", null, () => QL.explain(QL.compare(sample({need:"0"}))));
  check("T90", "Explain", "Explaining never changes the ranking", true,
        () => { const R = QL.compare(sample()); const before = order(R); QL.explain(R); return JSON.stringify(order(R)) === JSON.stringify(before) && R.winner.name === "Brightfield Wholesale"; });
}

// ---------- output ----------
const md = process.argv.includes("--md");
const fmt = v => typeof v === "string" ? v : JSON.stringify(v);
if (md){
  console.log("| ID | Area | Test | Expected | Actual | Result |\n|---|---|---|---|---|---|");
  for (const r of results) console.log(`| ${r.id} | ${r.area} | ${r.name.replace(/\|/g, "\\|")} | ${fmt(r.expected).replace(/\|/g, "\\|")} | ${fmt(r.actual).replace(/\|/g, "\\|")} | ${r.pass ? "Pass" : "**FAIL**"} |`);
} else {
  for (const r of results) console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.id}  ${r.name}${r.pass ? "" : `\n        expected ${fmt(r.expected)}\n        actual   ${fmt(r.actual)}`}`);
}
const failed = results.filter(r => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
