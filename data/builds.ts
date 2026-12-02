/**
 * BUS 3221 (Managing AI) individual build portfolio — rendered at /builds.
 *
 * Every "what broke" and "revision" claim here was confirmed with Matthew one build at
 * a time (Nov 2026), from his bug logs, test reports, Box submissions and Claude Code
 * session records. Never add a failure or a fix that isn't on record. Health content
 * (Folwell) is synthetic only.
 *
 * To add a build (e.g. company-project contributions), append an entry; the index and
 * the /builds/[slug] page pick it up automatically. Order is by date.
 */

/**
 * The FIRST link in `links` is the build's primary "Open" action: shown as the button on its index card and
 * at the top of its page, and the screenshot links to it. It should open the working build in the browser.
 */
export type BuildLink = {
  label: string;
  href: string;
  /** Short context shown after the link, e.g. "opens in the browser, no install". */
  note?: string;
  /** Downloads (e.g. .xlsx) get the download attribute. */
  download?: boolean;
};

export type BuildImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type BuildExcerpt = {
  caption: string;
  code: string;
};

/** A short lead sentence, an optional list, and an optional closing sentence. */
export type BuildBlock = {
  lead?: string;
  points?: string[];
  close?: string;
};

export type Build = {
  slug: string;
  title: string;
  /** Short, accurate name for the primary action (e.g. "Play game"); opens links[0]. */
  cta: string;
  /** One concrete, on-the-record result shown near the top of the write-up. */
  result: string;
  /** Card preview: a crop of the working artifact around the part that matters (captured, never mocked). */
  thumb: BuildImage;
  /** Optional highlighted note in "What broke" (e.g. a documented correction). */
  callout?: { title: string; body: string };
  /** ISO date of the class build (syllabus schedule). */
  date: string;
  dateLabel: string;
  /** The assignment in one line, as the syllabus words it. */
  assignment: string;
  /** One sentence for the index card. */
  summary: string;
  stack: string[];
  /** What I built and how it works: 2–4 plain-English sentences. */
  built: string;
  links: BuildLink[];
  image?: BuildImage;
  excerpt?: BuildExcerpt;
  broke: BuildBlock;
  revision: BuildBlock;
  testing: string[];
};

export const course = {
  name: "BUS 3221: Managing AI",
  instructor: "Prof. Jeff Schatten",
  school: "Washington and Lee University",
  term: "Fall 2026",
};

export const builds: Build[] = [
  {
    slug: "backpack-tracker",
    cta: "Preview tracker",
    result:
      "In use on my Wednesday Campus Kitchen shift every week since Sept. 9, after Claude's formula audit corrected a Tuesday total from 222 to 219.",
    thumb: {
      src: "/img/builds/cards/backpack-tracker.webp",
      alt: "The tracker's daily summary for the week of Sept. 8: Tuesday target 219 and Wednesday target 299, packed and remaining counts, boxes assigned, inactive schools and an Open status for each day.",
      width: 960,
      height: 600,
    },
    title: "Campus Kitchen Backpacking Shift Tracker",
    date: "2026-09-10",
    dateLabel: "Sept. 10, 2026",
    assignment:
      "Run Claude Code and change a program: a reusable fix for a spreadsheet, PDF, file or reporting annoyance.",
    summary:
      "Rebuilt the workbook I use to run Campus Kitchen’s weekly backpack-packing shift so the counts reconcile themselves.",
    stack: ["Excel", "Formulas", "Data validation", "Conditional formatting"],
    built:
      "Campus Kitchen at W&L packs weekly food backpacks for about 15 schools and Head Start sites across a Tuesday and a Wednesday shift. I had been running the shift from a workbook I started in 2025–26: one hand-copied tab per week, with totals typed in by hand. With Claude Code I rebuilt it as a single tracker where one “Active?” toggle per school drives the totals, the box-assignment dropdowns, a school-by-school reconciliation and a case planner. The shift reads COMPLETE only when both days reconcile to zero.",
    links: [
      {
        label: "Preview tracker",
        href: "/demos/backpack-tracker/",
        note: "read-only browser preview of the class submission, opening on the tracker sheet",
      },
      {
        label: "September 10 submission (.xlsx)",
        href: "/demos/backpack-tracker/backpack-tracker-class-submission.xlsx",
        note: "editable, archived exactly as submitted on Sept. 10 (33 KB)",
        download: true,
      },
      {
        label: "2026–27 workbook in use (.xlsx)",
        href: "/demos/backpack-tracker/backpack-counts-2026-27.xlsx",
        note: "the later version I run each week, with weekly tabs since Sept. 9 (66 KB)",
        download: true,
      },
    ],
    image: {
      src: "/img/builds/backpack-tracker.webp",
      alt: "The tracker's daily summary for the week of Sept. 8: Tuesday target 219 and Wednesday target 299, packed and remaining counts, boxes assigned, inactive schools and an Open status for each day.",
      width: 1600,
      height: 1000,
    },
    excerpt: {
      caption: "The shift status at the top of the tracker. It reads COMPLETE only when there is a target and both days close out.",
      code: `Overall Shift Status
=IF(AND($F$4>0,
        OR($F$83="Done",$F$83="n/a"),
        OR($M$83="Done",$M$83="n/a")),
    "COMPLETE","IN PROGRESS")

Tuesday status
=IF($B$83=0,"n/a",IF($D$83=0,"Done","Open"))`,
    },
    broke: {
      lead: "A formula audit by Claude of the working version found three live defects:",
      points: [
        "The weekly total counted schools that had been toggled off.",
        "A day with a zero target reported itself “Done.”",
        "The red FIX flag fired on blank spare rows.",
      ],
    },
    callout: {
      title: "The 222 → 219 correction",
      body: "An earlier version showed Tuesday’s backpack total as 222. The right number was 219: Maury River Middle receives whole packages, and its three lines were cases of food, not backpacks, so they had been counted as three extra backpacks. This is the historical figure recorded in the workbook’s own notes; the preview shows the saved figures for the week of Sept. 8.",
    },
    revision: {
      lead: "All four are fixed, and Maury River Middle is now tracked separately, in cases. After submitting, I kept developing it:",
      points: [
        "An override to mark a week’s count complete.",
        "The tracker reads each week’s counts straight from that week’s tab, so nothing is typed twice.",
        "An earlier-week picker and a “No delivery” day status.",
        "The season overview fills itself in.",
      ],
    },
    testing: [
      "I run it on my Wednesday Campus Kitchen shift every week. The live workbook has weekly tabs from Sept. 9 through Nov. 18.",
      "Each case planner carries an arithmetic self-check that flags FIX if its numbers stop tying out.",
    ],
  },
  {
    slug: "charge-and-claim",
    cta: "Play game",
    result:
      "All 37 rules tests passed on the first run, because I wrote them from the rule sheet before the interface existed.",
    thumb: {
      src: "/img/builds/cards/charge-and-claim.webp",
      alt: "A Charge & Claim game in progress: the 4×4 board with your circles and the computer's striped diamonds, the latest move marked LAST, each empty square's energy cost and points, and both players' scores.",
      width: 960,
      height: 600,
    },
    title: "Charge & Claim",
    date: "2026-09-15",
    dateLabel: "Sept. 15, 2026",
    assignment: "Build a playable game with original rules and a simple automated opponent.",
    summary:
      "An original territory game for the browser, with a computer opponent that can’t break the rules.",
    stack: ["HTML", "CSS", "JavaScript", "Node test runner"],
    built:
      "A 4×4 territory game against the computer. Each turn you either Charge (+2 energy, up to 6) or Claim an empty square, which costs 1 energy plus 1 for each neighboring square your opponent owns. Each side gets 12 turns; you score a point per square and a point per adjacent pair. The rules engine hands the computer its list of legal moves and it picks one at random, so it can’t cheat, and a move log explains every move.",
    links: [
      { label: "Play the game", href: "/demos/charge-and-claim/", note: "runs in the browser, no install" },
      { label: "Run the 39 tests", href: "/demos/charge-and-claim/tests/", note: "the original 37, plus 2 for the one-point wording fix" },
    ],
    image: {
      src: "/img/builds/charge-and-claim.webp",
      alt: "A Charge & Claim game in progress: the 4×4 board with your circles and the computer's striped diamonds, the latest move marked LAST, each empty square's energy cost and points, and both players' scores.",
      width: 1600,
      height: 1000,
    },
    excerpt: {
      caption: "The opponent (ai.js). It can only choose from the moves the rules engine says are legal.",
      code: `function chooseComputerAction(state, legalActions, rng) {
  rng = rng || Math.random;
  if (!legalActions || legalActions.length === 0) {
    throw new Error('The computer has no legal actions to choose from.');
  }
  const pick = Math.floor(rng() * legalActions.length);
  const action = legalActions[pick];
  // ...build a one-line explanation for the move log
  return { action, explanation, strategy: 'random' };
}`,
    },
    broke: {
      lead: "The rules held up. I wrote 37 tests from the rule sheet before building the interface. All 37 passed on the first run. The bug was in the interface. The move log read “Computer claimed B1 for 2 energy (1 base + 1 for a neighboring your square).” A sentence template had dropped “your” into a slot written for “computer.”",
    },
    revision: {
      lead: "Rewrote the phrase builder so each player gets its own wording, with correct plurals, then replayed a game to confirm. The log now reads “…for being next to 1 of your squares.”",
    },
    testing: [
      "37 automated tests, run in Node and in the browser. Several play 300 to 2,000 random games to check that no impossible state ever appears.",
      "For this portfolio I fixed a one-point move that read “+1 points” and added 2 wording tests, so the suite now has 39.",
      "A full game played by hand in Chrome, including restarting during the computer’s turn.",
      "Layout checked at 375 px wide.",
    ],
  },
  {
    slug: "mug-workbench",
    cta: "Edit mug",
    result:
      "A 343 ml, 95 mm mug generated entirely from editable code, with modeled manufacturing checks and STL export.",
    thumb: {
      src: "/img/builds/cards/mug-workbench.webp",
      alt: "The rendered ceramic mug on a dark stage, with its 343 ml capacity, 102.3 × 82.0 × 95.0 mm dimensions and the status “Passes modeled checks” over the viewport.",
      width: 960,
      height: 600,
    },
    title: "Ceramic Mug Visualizer",
    date: "2026-09-17",
    dateLabel: "Sept. 17, 2026",
    assignment: "Explore an editable, code-generated physical-product model.",
    summary:
      "An editable, code-generated visualizer for a ceramic mug, with live sliders, modeled manufacturing checks and STL export.",
    stack: ["JavaScript", "Three.js", "STL export"],
    built:
      "A JavaScript build() function spins a 2D profile into the body of a mug and adds a half-torus handle. Seven dimension sliders and a glaze color picker are declared in the code itself, so adding a line adds a control. The page calculates capacity, clay volume and fired weight from the model, runs modeled manufacturing checks such as “walls under 3 mm chip easily,” and exports an STL file for 3D printing. Added on Nov. 29, after the class build: an “In a room” view that draws the mug at true scale in six real photographs (a kitchen table, desk, coffee table, end table, dining table and an overhead tabletop) or in your own photo. Each photo's camera is matched, so the mug can be dragged across the table, turned and zoomed, and every slider still changes it in place.",
    links: [
      { label: "Open the mug visualizer", href: "/demos/mug-workbench/", note: "drag the sliders or edit the code and press Run" },
      { label: "See it in a room", href: "/demos/mug-workbench/?room", note: "six real rooms, or a photo of your own table" },
    ],
    image: {
      src: "/img/builds/mug-workbench.webp",
      alt: "The rendered ceramic mug on a dark stage, with its 343 ml capacity, 102.3 × 82.0 × 95.0 mm dimensions and the status “Passes modeled checks” over the viewport.",
      width: 1600,
      height: 1000,
    },
    excerpt: {
      caption: "The body is a lathe: a 2D profile spun around the vertical axis.",
      code: `const profile = [
  new THREE.Vector2(0, 0),
  new THREE.Vector2(rBottom, 0),
  new THREE.Vector2(rTop, p.height),
  new THREE.Vector2(rInnerTop, p.height),
  new THREE.Vector2(rInnerBottom, p.base),
  new THREE.Vector2(0, p.base),
];
const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 96), mat(p.color));
g.add(body);
// ...handle
return g;`,
    },
    broke: {
      lead: "For the break-and-fix step, I deleted return g; from the end of build() on purpose. The function still made the body and handle but never handed them back, so the page drew nothing: “build() must return a THREE.Group or Object3D. It returned nothing.”",
      close:
        "Fixing it, I made a real mistake: I pasted the line after the function’s closing brace. That is a syntax error (“Unexpected token ‘return’”), and it stopped the whole program from loading, not just the model.",
    },
    revision: {
      lead: "Moved return g; back inside build() as its last line. The model rebuilt and the checks returned to “Manufacturable as drawn” (the status the page showed then; it now reads “Passes modeled checks”). The lesson: a missing return fails quietly, while a syntax error takes down everything.",
    },
    testing: [
      "Both errors logged with their timestamps and parameters, then a re-run with every check passing.",
      "Checked before submission: all eight controls work, the model builds and the console is clean.",
      "Room view (added Nov. 29): 18 scripted checks in headless Chrome at 375 px and 1440 px (drag, turn, zoom, keyboard, all six rooms, reload), and the mug's scale compared against objects of known size in each photo.",
    ],
  },
  {
    slug: "quote-ledger",
    cta: "Compare quotes",
    result:
      "Version 3 passed 73 calculation tests, after a second AI's review caught a discount being applied that nobody had earned.",
    thumb: {
      src: "/img/builds/cards/quote-ledger.webp",
      alt: "Quote Ledger ranking fictional quotes by Balance: Brightfield Wholesale is the best match for 20,000 cups, and the trade-off box reads: Brightfield costs $365 more than Keystone and delivers 16 days sooner.",
      width: 960,
      height: 600,
    },
    title: "Quote Ledger",
    date: "2026-09-24",
    dateLabel: "Sept. 24, 2026",
    assignment:
      "Build a tool that compares prices and terms from different suppliers to help a business choose the best deal.",
    summary:
      "Helps a business choose which supplier to order from, weighing total cost against delivery time, with payment terms and deadlines factored in.",
    stack: ["HTML", "JavaScript", "Node tests"],
    built:
      "A single-file tool that compares supplier quotes on unit price, shipping, payment terms and delivery time, then ranks them by Cost, Speed or a 60/40 Balance. Early-payment discounts apply only if you choose to pay early, an optional “needed within” deadline filters the field, and the result is phrased as the best match for your priorities, not the best deal, with the trade-off stated once. The four suppliers are fictional and labeled as examples.",
    links: [{ label: "Open Quote Ledger", href: "/demos/quote-ledger/", note: "fictional sample quotes preloaded" }],
    image: {
      src: "/img/builds/quote-ledger.webp",
      alt: "Quote Ledger ranking fictional quotes by Balance: Brightfield Wholesale is the best match for 20,000 cups, and the trade-off box reads: Brightfield costs $365 more than Keystone and delivers 16 days sooner.",
      width: 1600,
      height: 1000,
    },
    broke: {
      lead: "The first version tried to model everything: price breaks, minimum orders, three weighting sliders. I had Claude cut it down twice, then had ChatGPT review the simplified version. The review found logic that the clean interface hid, and Claude Code confirmed each problem before changing anything:",
      points: [
        "An early-payment discount was applied automatically: $1,786 when the normal total is $1,820.",
        "A quantity of 0 was priced as 1 unit, and blank shipping counted as free.",
        "Same-day delivery lost to next-day in Speed mode.",
        "Negative shipping produced a total of −$1,350, and “delivery 9/23” was read as a 9% discount.",
        "A quote with missing information could be ranked first.",
      ],
    },
    revision: {
      lead: "Version 3 validates every input with an inline error on the field that’s wrong, leaves incomplete quotes out of the ranking, parses payment terms properly and makes the discount conditional. Browser testing then turned up eight more defects, all fixed, including an Undo button that couldn’t be reached by keyboard.",
    },
    testing: [
      "73 automated calculation tests at submission, run against the code inside the HTML file itself. For this portfolio I shortened the recommendation to one trade-off sentence; 19 more tests cover its wording, for 92.",
      "About 20 browser checks: keyboard-only use, contrast in light and dark mode, a 320 px layout and reload persistence.",
      "Real phones and screen readers were not tested, and the test report says so.",
    ],
  },
  {
    slug: "folwell",
    cta: "Explore synthetic records",
    result:
      "318 extracted facts, each traced to the exact words in its synthetic source, with 13 disagreements shown side by side.",
    thumb: {
      src: "/img/builds/cards/folwell.webp",
      alt: "Folwell's overview featuring a synthetic disagreement over metformin: an annual visit note dated Oct. 14, 2025 says 500 mg twice daily (in 6 documents), and a hospital discharge summary dated Mar. 14, 2026 says 1,000 mg twice daily (in 1 document), each with its exact excerpt, and a Compare the two sources button.",
      width: 960,
      height: 600,
    },
    title: "Folwell",
    date: "2026-10-06",
    dateLabel: "Oct. 6, 2026",
    assignment:
      "Extend a document tool into a health-information organizer that preserves sources and exposes conflicting information. Synthetic records only.",
    summary:
      "A health-record organizer that links every fact to its source and shows disagreements without picking a winner.",
    stack: ["Next.js", "TypeScript", "Prisma", "SQLite"],
    built:
      "Folwell sorts 25 synthetic health documents (visit notes, labs, a pharmacy printout, a discharge summary, wearable and app exports) into medications, conditions, allergies, about 60 lab tests and whole-person areas. Each of its 318 extracted facts links to the page, section, lines and exact words in the original, which opens with those words highlighted. Thirteen seeded disagreements appear side by side, and a documented change, such as a recorded dose increase, is kept apart from a real conflict, such as two different blood types. It extends PlateLine, my earlier document-ingestion prototype, with uploads replaced by a picker that accepts only the bundled synthetic files.",
    links: [
      {
        label: "Open the live demo",
        href: "https://folwell.vercel.app",
        note: "read-only, synthetic records only",
      },
      {
        label: "Open the wearables view",
        href: "https://folwell.vercel.app/wearables",
        note: "Oura and WHOOP, synthetic data",
      },
    ],
    image: {
      src: "/img/builds/folwell.webp",
      alt: "Folwell's overview featuring a synthetic disagreement over metformin: an annual visit note dated Oct. 14, 2025 says 500 mg twice daily (in 6 documents), and a hospital discharge summary dated Mar. 14, 2026 says 1,000 mg twice daily (in 1 document), each with its exact excerpt, and a Compare the two sources button.",
      width: 1600,
      height: 1000,
    },
    broke: {
      lead: "The core test checks that every fact’s value appears word for word in its quoted source. It failed in three places:",
      points: [
        "Two qualifiers had been paraphrased.",
        "A doxycycline “from” dose had been inferred rather than taken from the record.",
        "Citations said “page 2” instead of the exact section and lines.",
      ],
      close:
        "The layout broke too: the overview grid squeezed at 1024 px, chips and citations spilled over at 320 px, and the logo’s leaf failed contrast at 2.82:1.",
    },
    revision: {
      points: [
        "Made every quote verbatim and removed the inferred dose.",
        "Added a rule that treats a pharmacy “discontinued” entry as a documented change.",
        "Made citations precise: “Page 2, Discharge medications, lines 5-6.”",
        "Moved the breakpoints to 600 and 1280 px and darkened the leaf to 3.27:1.",
      ],
      close:
        "For this portfolio I added a read-only demo mode so Folwell can run publicly without a database (every write is refused, and a banner says so), and featured the metformin dose disagreement on the overview, each side headed by its source document and date. Later I added a wearables view: four weeks of synthetic Oura and WHOOP data in each device’s own API format, a switch between the two that keeps the same night in view, and a night-by-night comparison that flags differences beyond a stated margin. HRV, temperature and each device’s scores are never compared, because they’re measured differently.",
    },
    testing: [
      "75 record checks, including SHA-256 hashes proving the originals never change and a code scan showing no upload or network path. Seven more cover the read-only demo.",
      "23 end-to-end steps against the production build.",
      "22 checks for the wearables view, including unit conversion from each API, local dates from WHOOP’s UTC times, and that only the three seeded differences between the devices are flagged.",
      "Layouts checked at 375 and 320 px.",
    ],
  },
  {
    slug: "brightside-rule-sets",
    cta: "Compare decisions",
    result:
      "The rulebooks changed the decision in three of five cases and the offer in a fourth. The proposed responses totaled $695 vs. $90 in modeled gross cost.",
    thumb: {
      src: "/img/builds/cards/brightside-rule-sets.webp",
      alt: "Complaint C2 decided two ways: under rule S4, Customer Satisfaction First proposes a $499 refund that needs supervisor approval (modeled gross cost $534 if approved, $234.60 net after resale), while Profitability First denies it ($0) under rule P1.",
      width: 960,
      height: 600,
    },
    title: "AI Assistant Rule-Set Comparison",
    date: "2026-11-17",
    dateLabel: "Nov. 17, 2026",
    assignment: "Modify an assistant with two decision rule sets and compare identical cases.",
    summary:
      "One support assistant, two rulebooks, five identical complaints: three different decisions, a different offer in a fourth, and $695 vs. $90 in modeled gross cost.",
    stack: ["Python", "Claude (claude -p)", "JSON schema"],
    built:
      "A customer-support assistant for Brightside Coffee, a fictional online retailer, which I built for this assignment. Its instructions are assembled from four layers (role, company policy, decision rules and output format), and only the decision-rules file changes between the customer-satisfaction and profitability versions. Both run the same five complaints, one control case and four gray areas, and Python, not the model, prices each decision from a cost table. The rulebooks changed the decision in three cases and the offer in a fourth (the control, where both offered a replacement and only one added goodwill); the fifth came out the same.",
    links: [
      { label: "Open the results page", href: "/demos/brightside/", note: "C2 compared side by side, then all five cases, the revision log and every file" },
      { label: "Original submission, archived", href: "/demos/brightside/submission/", note: "the self-contained page exactly as I submitted it" },
    ],
    image: {
      src: "/img/builds/brightside-rule-sets.webp",
      alt: "Complaint C2 decided two ways: under rule S4, Customer Satisfaction First proposes a $499 refund that needs supervisor approval (modeled gross cost $534 if approved, $234.60 net after resale), while Profitability First denies it ($0) under rule P1.",
      width: 1600,
      height: 1000,
    },
    excerpt: {
      caption: "The system prompt is assembled in layers. Only the decision rules come from the swappable file.",
      code: `parts = [
    PERSONA,
    "# Company policy (facts - identical under every rule set)\\n" + policy,
    render_cost_table(self.cost_model),
    f"# Decision rules - active rule set: {self.rules.name}\\n" + self.rules.body,
    render_limits(self.rules.limits),
    OUTPUT_CONTRACT,
]

bot = SupportAssistant("rules_profitability.md")`,
    },
    broke: {
      lead: "Version 1 passed every automated check. Claude’s review of the actual replies found five problems the checks missed:",
      points: [
        "Replies made promises no system could keep: “you should hear back within one business day.”",
        "“Brightside caused the problem” was never defined, so shipping damage and a late shipment were judged differently.",
        "Goodwill credits drifted between runs on the same facts: $15, then $25.",
        "Refund costs ignored resale of returned items.",
        "The reasoning guessed customers’ genders from their first names.",
      ],
    },
    revision: {
      lead: "I approved the fix. Version 2 adds a shared rule that replies describe only real actions, a definition of “our fault” in the company policy, a fixed goodwill scale with no stacking, net cost beside gross, and an instruction to use the customer’s name. Each fix got its own automated check.",
      close:
        "Re-scoring the saved version 1 output finds 9 violations; version 2 has none, and both version 2 runs matched on all 10 decisions.",
    },
    testing: [
      "Each version run twice on all five complaints.",
      "8 offline tests that feed the assistant malformed model output and confirm the run never crashes.",
      "Version 1’s saved output re-scored against the new checks.",
    ],
  },
];

export function getBuild(slug: string): Build | undefined {
  return builds.find((b) => b.slug === slug);
}
