# Personal Professional Website — Build Spec

## Owner
Matthew Steuerman — Washington & Lee '27, Business Administration + Finance/Accounting, Philosophy minor.
Incoming investment banking analyst, Deutsche Bank NYC (Consumer, Retail & Business Services).
Also a working photographer (drone + stills).

## Goal
A professional-grade personal site good enough to send to an investor, MD, or recruiter.
Finance-first in content hierarchy; photography-forward in visual design.
Built for a Global Strategy / AI course assignment — must be genuinely impressive, not a template.

## Stack
- Next.js (App Router) with static export
- Tailwind CSS
- Deployed on Vercel, custom domain `matthewsteuerman.com`
- No CMS, no database. Content lives in typed TS/JSON data files.
- Images served from `/public/photos` and `/public/img`, pre-compressed to WebP

## Non-negotiables
- Lighthouse performance >= 90 on mobile
- Fully responsive; test at 375px, 768px, 1440px
- No images over 400KB
- Accessible: real alt text on every photo, semantic headings, visible focus states
- ✅ Open Graph image + favicon configured (Sep 2026 — see Launch checklist)
- No lorem ipsum anywhere at deploy time

## Design direction
Resume-first, not portfolio-first. (Revised Aug 2026 — see below.) The site is a single
professional identity, in the vein of nav.al, lew.vc, and migna.no: name + one-line
positioning, career told in flowing prose rather than bulleted LinkedIn copy, a plain
list of outbound links, no gloating, no empty sections, restraint as the whole point.
Photography is the one thing those sites don't have — it's used as *texture* (hero,
full-bleed breaks between sections) to make the resume-style site look better, not as a
second competing identity next to the resume.

- Typography: one serif for headings (e.g. Instrument Serif, Fraunces, or Newsreader),
  one clean sans for body (Inter, Geist). Large type scale. Tight tracking on headings.
- Palette: near-black background OR warm off-white — pick one and commit. One accent color
  only, pulled from a hero photograph.
- Photography as structure on the homepage: full-bleed hero, 1–2 full-width image breaks
  between sections, no caption/link. The full gallery is its own page — see Structure §4
  — and (Sep 2026) is back in primary nav; it's a credibility/craft page now, not a
  homepage section competing with Experience.
- Generous whitespace. Long scroll. Restraint over animation.
- Subtle scroll-reveal at most. No parallax, no particle effects, no gradient mesh blobs.

### Reference sites (Matthew's picks, Aug 2026)
- **nav.al** — Naval Ravikant. No photos at all; pure text, links to podcast/X/Instagram.
- **lew.vc** — Jeremy Liew. Sleek but minimal; a starting point, not a portfolio.
- **migna.no** — Michael Mignano. Name + tagline → flowing bio paragraph → interests →
  "Writing" list → "Elsewhere" (social links) list. No imagery, neutral palette. This is
  the closest structural model for Matthew's Experience/About sections.

Common thread: senior finance/VC people let accomplishments speak for themselves and
treat the personal site as a link hub, not a showcase.

## Structure

Nav (`data/site.ts` → `navLinks`) is exactly, left to right: **About · Experience ·
AI Builds Portfolio · Photography · Contact.** (Photography rejoined primary nav Sep 2026 — see §4
for why it left and came back. AI Builds added Nov 2026, renamed "AI Builds Portfolio" Dec 2026 — see §6.) Homepage section order matches the anchor items: About, Experience,
Contact. "Selected Work" was cut entirely (Aug 2026, Matthew: "redundant and dumb") — it
doubled up with Experience without adding anything a resume-first site needs.

### 1. Hero
- Full-bleed photograph (Matthew's own work)
- Name, then one positioning line:
  "Senior at Washington & Lee University, Class of 2027 · Incoming Investment Banking
  Analyst at Deutsche Bank · Photographer"
- Quiet scroll cue. No CTA button stack.

### 2. About
First section after the hero (moved up from last, Aug 2026, to lead with who Matthew is
before the resume detail). Includes his LinkedIn headshot (`public/img/headshot.webp`,
cropped 4:5 from the original) alongside flowing first-person prose — kept plain, not
flowery (Matthew's note: an earlier draft was "corny"). Facts, precisely: Business
Administration is the **major**, Finance and Accounting are **concentrations** within it
(not a double major, not "Finance/Accounting" as a combined subject — Sep 2026 correction),
philosophy minor, GPA 3.85, President's List, Phi Sigma Tau induction, expected May 2027;
on campus, Executive Board of Campus Kitchen and **co-chair** of its Finance &
Fundraising Committee (a leadership role, not just membership — Sep 2026 correction;
current as of Sep 2026); interested in private markets and entrepreneurship; hobbies
stated plainly — golf, photography, the gym, mountain biking, music.

Matthew is a senior and has dropped some commitments. Two now appear on the page, but
explicitly in the past tense — never re-promote either to present tense as "current":
**Connolly Entrepreneurship Society (CES)** — was a member.
**W&L Hillel** — was Executive Vice President.

Academic honors (Phi Sigma Tau induction, President's List) are in paragraph 1 with the
GPA. Sep 2026 — Matthew offered a larger pool of material via his LinkedIn education
section and pre-college jobs; deliberately **not** added, to keep About from creeping
back toward "corny"/CV-dump:
- Pre-college jobs (Scarsdale Inquirer sports journalism, Fenway Golf Club caddie,
  Scarsdale Little League umpire) — high-school-era, and don't fit next to the
  college-internship Experience section either.
- Further W&L activities beyond Campus Kitchen/Connolly/Hillel (THaC Lab research
  assistant, MockCon NY delegate, Outing Club) and all high-school activities/honors
  (SIGNIFER Honor Society, Business Club President, Yearbook Head Photographer, Peer
  Leadership, Varsity Golfer) — reasonable material, but the site's whole point (see
  Design direction) is restraint over a full activities list. Revisit only if Matthew
  explicitly asks for more, not by default.

### 3. Experience
Rendered from `data/experience.ts`. Each entry: company, role, location, dates,
2–3 sentences of prose (NOT bulleted LinkedIn copy), and outcome where one exists.

- Deutsche Bank — 2026 Summer Analyst, Consumer/Retail/Business Services, NYC. Return offer received.
- Harri — HCM SaaS; corporate finance and capital-raising work (Summer 2025)
- Davis Polk & Wardwell — corporate finance department (Summer 2024)
- Data Intensity — sales enablement (Summers 2021–22)

Rule: nothing confidential from Deutsche Bank or Harri. Describe scope and skills, not deal specifics.

Deutsche Bank's capstone sentence was rewritten (Sep 2026) — "The capstone evaluated...
and presented..." made the capstone itself the subject of both verbs, which doesn't
parse ("the capstone... presented"). Now "I evaluated... and presented..." with Matthew
as the subject throughout.

Body copy was tightened ~20% (Sep 2026, Matthew's launch-checklist note) — cut filler
("Day to day meant...") and merged clauses rather than dropping technical nouns; every
skill/deliverable that was named before is still named. If editing further, keep that
ratio: substance and specificity survive, connective tissue doesn't.

Each entry's left column also carries the company's wordmark below location/dates
(`entry.logo` in `data/experience.ts` → `public/img/logos/`). Sourced from each
company's own site, then recolored to the site's muted tone (`#6b6862`, matching
`--muted`) via alpha-channel masking (raster) or fill swap (Davis Polk's SVG) — one flat
tone across all four so they read as a quiet row, not four competing brand colors.
Rendered at a fixed height (`h-6`), `opacity-80`, natural width. To add a fifth: pull the
mark from the company's official site, recolor to `#6b6862`, drop it in
`public/img/logos/`, reference it from the entry.

Deutsche Bank's is a composite (Matthew wanted the full box-mark + wordmark lockup, not
just the wordmark): the box-and-slash mark from Wikimedia Commons
(`Deutsche_Bank_logo_without_wordmark.svg`, public domain vector) placed left of the
"Deutsche Bank" wordmark cropped from db.com's own asset, matched to the mark's
cap-height, both recolored together.

### Selected Work — cut (Aug 2026)
Was going to be its own page-per-case-study section (Country Archer, Sprouts, lifetime-
sports TAM, BUS 394 Qatar Airways/General Mills). Matthew killed it as redundant next to
Experience. Case-study writeups may resurface later as plain linked PDFs rather than a
dedicated site section, if at all — no `/work/[slug]` routes exist.

### 4. Photography — its own page, in primary nav
Lives at `/photography`. Cut from primary nav Aug 2026 (demoted to a quiet footer link,
to keep the homepage resume-first); put back in primary nav Sep 2026 on Matthew's
launch-checklist note — treat it as a craft/credibility page, not a competing homepage
section. Homepage still only gets 1–2 full-bleed `PhotoBreak` images between sections (no
caption, no link — texture; the footer's blanket photo credit covers them) — the full
gallery lives only on `/photography`.

The `/photography` page itself:
- Grid gallery (masonry via CSS columns, 1/2/3-col responsive)
- Source: `data/photos.json` (generated) + `data/photos.ts` (typed re-export) — array of
  `{ src, thumb, alt, title, location, year, orientation, width, height, blurDataURL }`
- Lightbox on click: keyboard nav (arrows, Esc), swipe on touch, preloaded neighbors,
  focus moves in on open / returns to the trigger thumb on close. Already gives portrait
  shots a substantially larger view than the grid thumb (constrained by viewport height,
  not a fixed width) — this satisfied Matthew's Sep 2026 ask for "a proper viewer" without
  changes.
- **15 images, deliberately ordered water → landscape → golf → W&L** (Sep 2026 re-curate,
  Matthew's note). Order is the numeric filename prefix in `photos-raw/` — renumber the
  raw files to reorder, `captions.json` keys must match. Cut from 17 to 15 by dropping
  the weakest/most redundant golf shots (club-aerial, low-angle-bunker) — golf was 8/17,
  now 5/15. Curate hard on any future add: the edit is the portfolio.
- Intro line reads "a curated selection" — was "a working edit" until Matthew flagged it
  (Sep 2026) as sounding unfinished/tentative; don't reintroduce that phrasing.
- Link out to the Wix archive and Instagram at the bottom, not at the top.

### 5. Contact
On-page: email + LinkedIn + X as plain underlined links (real `mailto:`/`https:` hrefs,
not styled buttons). School email (`site.schoolEmail`, msteuerman@mail.wlu.edu, added Dec
2026) sits under the large personal address as a quieter "At W&L:" line, and is listed in
the footer's Contact column after the personal address. Footer additionally carries Instagram and Linktree (one-stop link
hub). No résumé PDF (Matthew's LIVE résumé has a home address and personal cell in the
header — decided Aug 2026 not to host it; revisit if he sends a redacted copy). No
contact form (spam, and it needs a backend).

### 6. AI Builds Portfolio — `/builds` (Nov 2026; renamed from "AI Builds" Dec 1)
Matthew's individual build portfolio for BUS 3221: Managing AI (Prof. Jeff Schatten; due
Dec 3, 2026, part of the participation grade). The syllabus requires, per build: the
artifact, a brief account of what broke, and the revision. In primary nav because the
Sept 3 assignment made this website "the home of your portfolio."
- Content: `data/builds.ts` (typed). Index `app/builds/page.tsx` (one card per build);
  detail `app/builds/[slug]/page.tsx` (static params): title/date, one-line assignment,
  What I built · The artifact · What broke · My revision · How I tested it, prev/next.
- **Titles and labels (Dec 1, Matthew).** Card titles follow the syllabus wording where the
  original name drifted: "Campus Kitchen Backpacking Shift Tracker", "Ceramic Mug Visualizer"
  (syllabus: "editable, code-generated physical-product model"), "AI Assistant Rule-Set
  Comparison" (syllabus: "two decision rule sets; compare identical cases"). Slugs and demo
  folders keep their old names (`mug-workbench`, `brightside-rule-sets`) so URLs don't break.
  Cards and write-ups share `components/BuildLabel.tsx`: "Build 01" in the accent, semibold,
  then the date, above the title (kept above: it's the label for what follows).
- **Every build must be one click to open** (Matthew, Nov 2026: "my professor should easily
  be able to access each of my builds"). The first entry in a build's `links` is its
  primary action, rendered by `components/OpenBuild.tsx` as the site's only filled button
  (accent, new tab) on its index card and at the top of its page; the screenshot links to
  it too. It must open the working build in a browser, never just a download. Cards: the
  title link stretches over the card (write-up), the button sits above it (`relative z-10`).
- **Gallery + write-up layout (Nov 29 upgrade).** Index cards show `build.thumb`, a real
  crop of the working artifact (`public/img/builds/cards/<slug>.webp`, 960×600); the
  write-up hero reuses the same crop at 1600×1000 (`public/img/builds/<slug>.webp`).
  Crops are captured from the live demos with puppeteer (never mocked); recapture them
  after any demo UI change. Each build has `cta` (button name: Preview tracker, Play game,
  Edit mug, Compare quotes, Explore synthetic records, Compare decisions) and `result`
  (one on-the-record result). Write-up order: artifact section first (image, Result, cta,
  then secondary links/downloads), then What I built (+ code excerpt), What broke
  (+ optional `callout`, e.g. the 222 → 219 correction), My revision, How I tested it.
- **Generated demos live in `demo-src/` (committed; excluded from tsc/ESLint).** Change
  the source and regenerate; never hand-edit the output:
  - `py -I demo-src/backpack-tracker/build_preview.py` writes
    `public/demos/backpack-tracker/index.html` from the archived class-submission .xlsx
    (saved values only; opens on the Backpack Tracker sheet; daily summary from row 83;
    Cover placeholders filled in the preview only; the .xlsx stays as submitted). The
    summary shows a saved zero as "0" and a blank cell as "Not entered" (`is_blank()`);
    never let a blank fall through to 0.
  - `py -I demo-src/brightside/build_page.py` writes `public/demos/brightside/index.html`
    from the saved results (no model calls). The original self-contained submission is
    archived byte-for-byte at `public/demos/brightside/submission/index.html`. Result
    wording (Nov 30 pass): decision changed in 3 of 5, the offer in a 4th (C1 control,
    goodwill only), C5 the same; $695 vs. $90 is *modeled gross cost of the proposed
    responses*. C2's $534 is a refund proposed for supervisor approval, costed "if
    approved" ($234.60 net after resale): all from `pending()`/`decision_label()`.
    Regression test for the #case-cN links (headless Chrome, puppeteer-core not a site
    dependency): `PUPPETEER_CORE=<path> node demo-src/brightside/test_case_links.mjs` (30).
  - `node demo-src/quote-ledger/tests.mjs`: 92 tests (73 calculation tests from the class
    version + 19 for `QL.explain`, the one-sentence trade-off), run against the hosted
    page's `<script id="ql-core">` (keep that block the only comparison logic).
  - Charge & Claim keeps its own tests: `node public/demos/charge-and-claim/tests.js` (39:
    the 37 written before the UI, which the write-up keeps as the historical count, + 2
    for move wording via the shared `format.js`). Mug Workbench's pass status reads
    "Passes modeled checks" (was "Manufacturable as drawn"; keep that only as a quote).
- **Mug Workbench "In a room" view** (Nov 29, Matthew's ask: AR-style, without a camera).
  Studio | In a room switch under the viewport. Six Unsplash photos (free license,
  credited on the photo, downloaded with Matthew's OK) in `public/demos/mug-workbench/rooms/`
  plus "Your photo" (local blob URL, never uploaded; tilt + camera-height sliders). Each
  preset in `ROOMS` is the photo plus a hand-estimated camera: vertical `fov`, `horizon`
  (or `pitch`), lens height `h` in mm above the tabletop; the mug renders through that
  camera over the photo (`setViewOffset` matches the cover crop), so it is true scale.
  `surface` (tabletop polygon) and `objects` (things it may stand in front of, never
  behind) limit where it can go. Drag the mug = move, drag elsewhere = turn, wheel/pinch/±
  = zoom toward the mug; a photo is a fixed camera, so a different angle = a different
  preset. Calibrate a new photo with `?calibrate` (50 mm table grid + polygons) and
  `window.__mugRoom`; check scale against a known object in the shot (desk: the cup and
  laptop; coffee table: the MacBook lid; kitchen: melon and bread box). `?room` or
  `?room=<id>` opens the view directly (the write-up's second link). STL export is always
  of the mug at the origin. Studio look and behavior are unchanged.
- Every locally hosted demo starts with the same return bar: `<nav class="pf-return">`
  linking to its write-up and to `/builds/` (archived originals excepted).
- **Never invent a failure or a fix.** Every claim was confirmed with Matthew build by
  build from bug logs, test reports and Claude Code session records. Add new builds
  (e.g. company-project contributions) by appending to `builds`.
- Hosted artifacts live in `public/demos/<slug>/` (not `/builds/...`, which would collide
  with the page routes) and are excluded from ESLint/tsc. **Link them by folder URL**
  (`/demos/quote-ledger/`), never `.../index.html` or `x.html`: Vercel serves public
  `.html` only at clean URLs and 404s the `.html` path. A second page in a demo gets its
  own folder (`charge-and-claim/tests/index.html`, scripts as `../game.js`). Screenshots in
  `public/img/builds/` (WebP, 1600px, <100 KB).
- Folwell (health organizer) is a separate Next.js app, deployed on its own as a
  read-only demo (`FOLWELL_DEMO=1`, private repo msteuerman/folwell) at
  https://folwell.vercel.app (Vercel project `folwell`, Hobby; `main` auto-deploys).
  Synthetic data only.
- `portfolio-sources/` is gitignored: raw Box downloads + local interview notes.
- **Bonus builds** (Nov 29, 2026, Matthew's ask): three daily word games he builds with
  Claude Code on his own time — Crossover, Rulebreaker, Climb — shown below the class
  builds by `components/BonusBuilds.tsx` from `data/bonusBuilds.ts`. Smaller cards, an
  "In development" label, one Play button, **no write-up pages and no broke/revision
  claims** (not class work, still changing). Each is a single self-contained HTML file at
  `public/demos/<slug>/index.html` (localStorage only, no claude.ai runtime). They are
  developed in their own Claude Code sessions ("Crossover/Rulebreaker/Climb development",
  scratch folder `scratch-2026-11-22-c09875`), which copy a finished version over that
  same path and never commit; the website session commits and deploys. Recapture a card
  (`public/img/builds/cards/<slug>.webp`, 960×600, mid-play) if the game's screen changes.

## Social links (`data/site.ts` → `site.links`)
- LinkedIn: https://www.linkedin.com/in/matthew-steuerman-05bb99217/
- X: https://x.com/mattsteuerman
- Instagram: https://www.instagram.com/matthewsteuerman/
- Linktree: https://linktr.ee/matthewsteuerman
- Photo archive (full Wix site): https://matthewsteuerman.wixsite.com/matthewsteuerman

## Data files to create
- `data/experience.ts`
- `data/photos.json` (generated by `scripts/optimize-photos.mjs`)

(`data/work.ts` is no longer needed — Selected Work was cut. `public/img/headshot.webp`
is Matthew's LinkedIn headshot, cropped 4:5 for the About section.)

## Build order
1. ✅ Scaffold + Tailwind + fonts + deploy an empty site to Vercel. Verify the pipeline first.
2. ✅ Layout shell, nav, footer, type scale
3. ✅ Hero + Experience
4. ✅ Photo pipeline (compress to WebP, generate manifest, gallery + lightbox) — then
   revised (Aug 2026) to move off the main nav/scroll onto `/photography`; homepage
   keeps full-bleed `PhotoBreak` images instead. See Design direction above.
5. ~~Case study template + pages~~ — cut (Aug 2026). See "Selected Work — cut" above.
6. ✅ About + Contact — About moved to lead position with headshot (Aug 2026); Contact
   is real email/LinkedIn/X links, verified working.
7. ✅ Performance pass, meta tags, mobile QA — see Launch checklist below. Custom domain
   is the one open item, blocked on Matthew (needs his Vercel/registrar login).
8. Final content proofread — no placeholder text, no broken links

## Launch checklist (Sep 2026)
- ✅ Favicon: `app/icon.png` + `app/favicon.ico` + `app/apple-icon.png` — teal square,
  cream serif "M", generated from an SVG (not a designer asset — regenerate the same way
  if the palette ever changes: script is not checked in, redo via sharp if needed).
- ✅ OG/Twitter image: `public/og.jpg` (1200×630, ~70 KB) — hero photo + scrim + name +
  positioning, mirrors the on-site hero. One image reused for `/` and `/photography`.
- ✅ `app/sitemap.ts`, `app/robots.ts` — both need `export const dynamic = "force-static"`
  to build under `output: "export"`; omit it and the build fails outright.
- ✅ Canonical URLs — `alternates.canonical` on root layout and `/photography`.
- ✅ Keyboard nav — lightbox (arrows/Esc/focus trap, already existed), mobile nav panel
  (added Esc-to-close + focus-return to the toggle, Sep 2026).
- ✅ Image loading / CLS — hero, headshot, gallery thumbs, and lightbox all carry explicit
  width/height; `PhotoBreak` sits in a viewport-height-locked container so it can't shift
  layout regardless of load timing.
- ✅ Mobile gallery — verified at 375px: no horizontal overflow, single-column masonry,
  lightbox opens correctly, portrait images get a large uncluttered view.
- ⏳ Lighthouse mobile performance — not run against the live Vercel deploy from inside
  this environment (no browser automation with real network conditions here). Should be
  effectively fine given static export + optimized images + `next/font`, but confirm via
  PageSpeed Insights or Chrome DevTools once the custom domain is live.
- ⏳ Custom domain (`matthewsteuerman.com`) — still unregistered/unresolved as of Dec 1, 2026,
  so `site.url` in `data/site.ts` (the source for canonical, OG, sitemap and robots URLs) is
  set to https://professionalwebsite-six.vercel.app. Flip that one value back once the domain
  is live. Blocked on Matthew. Needs his Vercel project
  settings (Domains → add domain) and his registrar's DNS (A/CNAME per Vercel's
  instructions). Not something an agent without his logins can do.

### Second pass (Sep 2026, copy-precision + QA round)
- ✅ `app/not-found.tsx` — was the bare default Next.js error page (unstyled, no
  header/footer, generic "404: This page could not be found."). Now on-brand: same
  Container/type-scale as every other page, "Back home" link. Next auto-emits
  `noindex` for the not-found route — don't also set `robots` in this file's metadata,
  it'll double up the `<meta name="robots">` tag.
- ✅ Footer's "Navigate"/"Elsewhere"/"Contact" column labels were `<h2>` — duplicated the
  real "Contact" section heading in the document outline and added stray same-level
  headings after it. Each footer `<nav>` already has its own `aria-label`, so the labels
  are now plain `<p>` (same visual style, `ColumnHeading` in `components/SiteFooter.tsx`).
- ✅ Company logos in Experience now carry explicit `width`/`height` (intrinsic pixel
  size, recorded per-entry as `logoWidth`/`logoHeight` in `data/experience.ts`) plus
  `loading="lazy" decoding="async"` — were unsized `<img>`s before, a CLS risk even
  though the fixed `h-6` wrapper made it low-impact in practice. About's headshot got the
  same `loading`/`decoding` treatment.
- Audited and found already clean: no dangling links to the removed résumé PDF or the
  two cut gallery photos, no `/work` references, sitemap/robots/canonical all still
  correct, mobile has no horizontal overflow with the longer About copy, lightbox and
  mobile-nav keyboard behavior unaffected.

### Third pass (Sep 2026, design polish — "make it look even better")
Matthew re-sent the original brief against the finished site; the answer was a restraint-
preserving polish, not a rebuild. Everything below is opt-in motion or typography; the
structure, palette, and copy are untouched.
- ✅ **Scroll reveal** — `components/Reveal.tsx` (mounted once in `app/layout.tsx`)
  observes every `[data-reveal]` element and adds `is-visible`. It is no-JS safe: the
  hiding CSS only applies under `html.reveal-ready`, which the component stamps on
  mount, so static HTML without JavaScript renders fully visible. Off entirely under
  `prefers-reduced-motion`. Each section's inner `Container` carries `data-reveal`
  (About, Experience, generic `Section`, and the Photography page). 12px drift, 600ms.
  `Container` now passes through `data-*` props for this. **Nov 2026 fix:** it scanned
  only once on first load, and the root layout doesn't remount on client-side navigation,
  so any page reached through a `<Link>` stayed at opacity 0 until a reload. It now uses a
  MutationObserver for later-added (and React-reused) `[data-reveal]` nodes. QA client
  navigation (click through), not just direct page loads.
- ✅ **Hero entrance** — pure CSS (`.hero-in` in `globals.css`): name, positioning
  line, then scroll cue fade up in sequence (0 / 180 / 420ms). Also reduced-motion gated.
- ✅ **Scroll cue is a link** to `#about` now (was an inert span); the accent rule
  lengthens on hover.
- ✅ **Contact closing** — the email address is set large in Fraunces
  (`clamp(1.625rem, 0.9rem + 3vw, 3rem)`), underlined like every other link, followed by
  LinkedIn · X. Still a plain `mailto:`, not a button — it just gives the page a last
  line with some weight. Verified it fits at 375px without wrapping.
- ✅ **Typography details** — `text-wrap: balance` on h1–h3, `text-wrap: pretty` on
  paragraphs, `::selection` tinted with the accent. The tagline's middots are preceded by
  ` ` in `data/site.ts` so a wrapped line never opens with a stray "·" (the
  footer did this at 1440px once `pretty` wrapping kicked in).
- Deliberately **not** done: parallax, cursor effects, dark mode, a hero video, filters
  on the gallery, a "Now" section, testimonials. All would pull against the nav.al /
  migna.no restraint the site is built on.
- Screenshot-QA note: Puppeteer `fullPage` captures hide `[data-reveal]` content and
  unloaded lazy images — force `is-visible` and wait for `img.complete` before
  capturing, or screenshot a normal 900px viewport at scroll positions instead.

## Image pipeline
Compress before committing. Target: max 2000px on the long edge, WebP, quality ~82.
Use `sharp` in a small `scripts/optimize-photos.mjs` that reads `photos-raw/` and writes
`public/photos/`, generating the manifest as it goes.
