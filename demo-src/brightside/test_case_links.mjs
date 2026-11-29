// Regression test for the results page's complaint links (headless Chrome).
//
//   node demo-src/brightside/test_case_links.mjs [page.html]
//
// Bug it guards (found Nov 29, 2026): with C1 selected, the headline link "See it on one
// complaint: C2, the late espresso-machine return" scrolled to the comparison but left C1
// selected. Every in-page #case-cN link must now select that complaint through the same logic
// as its tab, put #case-cN in the URL, and bring the panel into view; a direct case URL and the
// browser's Back button must select the matching complaint.
//
// Needs puppeteer-core (not a site dependency) and a local Chrome:
//   PUPPETEER_CORE=<path to node_modules/puppeteer-core>  (default: resolve "puppeteer-core")
//   CHROME_PATH=<chrome.exe>  (default: the standard Windows install path)
// Defaults to the generated page, public/demos/brightside/index.html.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pagePath = path.resolve(process.argv[2] || path.join(here, "../../public/demos/brightside/index.html"));
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PUPPETEER_CORE || "puppeteer-core");
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

const html = fs.readFileSync(pagePath);
const server = http.createServer((req, res) => {
  if (req.url.split("?")[0] === "/") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(html); }
  else { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;

let passed = 0, failed = 0;
const check = (name, ok, detail = "") => {
  if (ok) passed++; else failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !detail ? "" : ` (${detail})`}`);
};

// What the page shows right now: selected tab, visible panels, URL, focus, and whether the
// active panel's top sits in the viewport.
const state = (page) => page.evaluate(() => {
  const sel = [...document.querySelectorAll(".case-tab")].filter((t) => t.getAttribute("aria-selected") === "true");
  const shown = [...document.querySelectorAll(".case-panel")].filter((p) => !p.hidden);
  const r = shown[0] && shown[0].getBoundingClientRect();
  return {
    tabs: sel.map((t) => t.getAttribute("aria-controls")),
    panels: shown.map((p) => p.id),
    hash: location.hash,
    focus: document.activeElement && document.activeElement.id,
    inView: !!r && r.top >= 0 && r.top < innerHeight - 80,
  };
});
const settle = (page) => page.waitForFunction(() => new Promise((res) => {
  let last = -1, still = 0;
  const tick = () => { if (scrollY === last && ++still > 3) return res(true); if (scrollY !== last) still = 0; last = scrollY; requestAnimationFrame(tick); };
  tick();
}), { timeout: 5000 });
const expectCase = async (page, label, id, { focus = false, view = true } = {}) => {
  const s = await state(page);
  const ok = s.tabs.length === 1 && s.tabs[0] === id && s.panels.length === 1 && s.panels[0] === id
    && s.hash === `#${id}` && (!view || s.inView) && (!focus || s.focus === `tab-${id.slice(5)}`);
  check(label, ok, JSON.stringify(s));
};

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  for (const vp of [{ width: 1440, height: 900, name: "desktop 1440" }, { width: 375, height: 812, name: "phone 375 (emulated)" }]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.width < 768, hasTouch: vp.width < 768 });
    const link = "header a.go"; // the headline link to the featured complaint

    for (const from of ["c1", "c3", "c4", "c5"]) {
      // Direct case URL selects that complaint.
      await page.goto(base + "#case-" + from, { waitUntil: "load" });
      await settle(page);
      await expectCase(page, `[${vp.name}] direct URL #case-${from} selects ${from.toUpperCase()}`, `case-${from}`);

      // The headline link (the reproduced bug) selects C2.
      await page.click(link);
      await settle(page);
      await expectCase(page, `[${vp.name}] headline link from ${from.toUpperCase()} selects C2`, "case-c2", { focus: true });

      // Back returns to the complaint that was selected before.
      await page.goBack();
      await settle(page);
      await expectCase(page, `[${vp.name}] Back after the link returns to ${from.toUpperCase()}`, `case-${from}`);
    }

    // Keyboard: choose C3 with its tab, then press Enter on the headline link.
    await page.goto(base, { waitUntil: "load" });
    await page.click("#tab-c3");
    await expectCase(page, `[${vp.name}] clicking the C3 tab updates the URL`, "case-c3", { view: false });
    await page.focus(link);
    await page.keyboard.press("Enter");
    await settle(page);
    await expectCase(page, `[${vp.name}] Enter on the headline link from C3 selects C2`, "case-c2", { focus: true });

    // Links in the cost table route through the same selection.
    await page.click('.cost-table a[href="#case-c4"]');
    await settle(page);
    await expectCase(page, `[${vp.name}] cost-table link selects C4`, "case-c4", { focus: true });
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
