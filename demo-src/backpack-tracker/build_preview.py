"""Build the read-only browser preview of the Campus Kitchen Backpacking Shift Tracker workbook.

    py -I demo-src/backpack-tracker/build_preview.py

Reads the archived class submission (public/demos/backpack-tracker/backpack-tracker-class-submission.xlsx)
with openpyxl and writes public/demos/backpack-tracker/index.html:
  - a daily summary (Tuesday / Wednesday target, packed, remaining, boxes, status) taken straight from the
    workbook's saved values, with the cell each figure comes from (a saved zero reads "0", a blank cell
    reads "Not entered" -- a blank is never treated as zero);
  - every visible sheet rendered as a table (cached values, fills, fonts, merges, column widths), opening on
    the Backpack Tracker sheet.

The workbook itself is never modified. Conditional formatting isn't evaluated by openpyxl, so status words
get the colors the workbook's own Instructions sheet documents (green Done/OK/COMPLETE, amber Open/IN
PROGRESS, red FIX). The two unfilled Cover placeholders are filled in the PREVIEW only; the archived .xlsx
keeps them as submitted.
"""
import datetime as dt
import html
import pathlib
import sys
import warnings

import openpyxl
from openpyxl.utils import get_column_letter

warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[2]
DEMO = ROOT / "public" / "demos" / "backpack-tracker"
SRC = DEMO / "backpack-tracker-class-submission.xlsx"
OUT = DEMO / "index.html"
SUBMISSION_HREF = "/demos/backpack-tracker/backpack-tracker-class-submission.xlsx"
IN_USE_HREF = "/demos/backpack-tracker/backpack-counts-2026-27.xlsx"
DEFAULT_SHEET = "Backpack Tracker"

# Presentation-only replacements for the Cover placeholders left unfilled in the submitted file.
PLACEHOLDERS = {"[your name]": "Matthew Steuerman", "[course number and title]": "BUS 3221 · Managing AI"}

STATUS = {
    "done": ("#d9efe0", "#14532d"), "ok": ("#d9efe0", "#14532d"), "complete": ("#d9efe0", "#14532d"),
    "open": ("#fdf0d5", "#7a4a00"), "in progress": ("#fdf0d5", "#7a4a00"),
    "fix": ("#fadbd8", "#8a1c13"),
}

wb = openpyxl.load_workbook(SRC, data_only=True)


# ---------------------------------------------------------------- daily summary (saved values only)
def require(ws, ref, expected):
    got = ws[ref].value
    if got != expected:
        sys.exit(f"Layout changed: {ws.title}!{ref} is {got!r}, expected {expected!r}. Update build_preview.py.")


tr = wb["Backpack Tracker"]
require(tr, "A83", "TUESDAY TOTAL")
require(tr, "H83", "WEDNESDAY TOTAL")
require(tr, "B71", "Target")
require(tr, "I71", "Target")
require(tr, "A25", "MAURY RIVER MIDDLE (MRMS) — FULL PACKAGES")

DAYS = [
    # label, target, packed, remaining, boxes, status (row 83 = reconciliation totals)
    ("Tuesday", "B83", "C83", "D83", "E83", "F83", "A10:A20", "C10:C20"),
    ("Wednesday", "I83", "J83", "K83", "L83", "M83", "H10:H21", "J10:J21"),
]


NOT_ENTERED = "Not entered"


def is_blank(v):
    # A cell with no saved value (openpyxl gives None, or "" for a formula that returned ""). Never a zero.
    return v is None or (isinstance(v, str) and v.strip() == "")


def num(v):
    return None if is_blank(v) else v


def inactive_schools(name_rng, active_rng):
    names = [c.value for row in tr[name_rng] for c in row]
    actives = [c.value for row in tr[active_rng] for c in row]
    return [n for n, a in zip(names, actives) if isinstance(n, str) and n.strip() and a is False and "Subtotal" not in n]


def status_label(raw, target):
    # The workbook's own rule: a day with a zero target reads "n/a" (no delivery), not "Done".
    if raw == "n/a" or target == 0:
        return "No delivery"
    return NOT_ENTERED if is_blank(raw) else raw


days = []
for label, t, p, r, b, s, names, actives in DAYS:
    target, packed, remaining, boxes = (num(tr[x].value) for x in (t, p, r, b))
    days.append({
        "label": label, "target": target, "packed": packed, "remaining": remaining, "boxes": boxes,
        "status": status_label(tr[s].value, target), "cells": f"{t}–{s}", "inactive": inactive_schools(names, actives),
    })

week = tr["B4"].value
week_label = week.strftime("%b %d, %Y").replace(" 0", " ") if hasattr(week, "strftime") else (NOT_ENTERED if is_blank(week) else str(week))
weekly_total = num(tr["F4"].value)
overall = NOT_ENTERED if is_blank(tr["F5"].value) else tr["F5"].value
prepared = NOT_ENTERED if is_blank(tr["B5"].value) else tr["B5"].value
mrms = [(tr.cell(r, 1).value, tr.cell(r, 2).value, tr.cell(r, 3).value) for r in range(28, 32)]


def plain_n(v):
    # Summary numbers: a saved zero reads "0"; a blank cell reads "Not entered" (never 0, never a dash).
    if is_blank(v):
        return NOT_ENTERED
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        return str(v)  # e.g. an Excel error value such as #REF!, shown as saved
    if isinstance(v, float) and not v.is_integer():
        return f"{v:,.2f}"
    return f"{int(v):,}"


def fmt_n(v):
    text = html.escape(plain_n(v))
    return f'<span class="ne">{text}</span>' if is_blank(v) else text


def case_count(c):
    if is_blank(c):
        return "cases not entered"
    return f"{plain_n(c)} case{'' if c == 1 else 's'}"


mrms_items = [f"{n} ({case_count(c)})" for n, c, a in mrms if isinstance(n, str) and n.strip() and a is True]


def badge(text):
    bg, fg = STATUS.get(str(text).lower(), ("#eceae5", "#3d3a35"))
    return f'<span class="badge" style="background:{bg};color:{fg}">{html.escape(str(text))}</span>'


cards = []
for d in days:
    inactive = (
        f'<p class="inactive">Inactive this week (not counted): {html.escape(", ".join(d["inactive"]))}</p>' if d["inactive"] else ""
    )
    cards.append(f"""
  <article class="day">
    <header><h2>{d['label']}</h2>{badge(d['status'])}</header>
    <dl>
      <div><dt>Target</dt><dd>{fmt_n(d['target'])}</dd></div>
      <div><dt>Packed</dt><dd>{fmt_n(d['packed'])}</dd></div>
      <div><dt>Remaining</dt><dd>{fmt_n(d['remaining'])}</dd></div>
      <div><dt>Boxes assigned</dt><dd>{fmt_n(d['boxes'])}</dd></div>
    </dl>
    {inactive}
    <p class="src">Backpack Tracker cells {d['cells']}, row 83 reconciliation totals</p>
  </article>""")

summary = f"""
<section class="summary" aria-labelledby="sum-h">
  <h2 id="sum-h" class="sr-only">Shift summary</h2>
  <p class="week">Delivery week of <strong>{html.escape(week_label)}</strong> · prepared by {html.escape(str(prepared))} ·
  weekly backpack total <strong>{fmt_n(weekly_total)}</strong> · overall shift status {badge(overall)}</p>
  <div class="days">{''.join(cards)}</div>
  <p class="note">Maury River Middle is delivered as whole cases, tracked separately and never counted as backpacks{": " + html.escape(", ".join(mrms_items)) if mrms_items else ""}.
  Legend: <strong>0</strong> = a saved zero · “Not entered” = a blank cell · “No delivery” = a day with a zero target. In the sheets below, cells show what Excel shows: its number format displays zero as – and ☐ is an unticked box.</p>
</section>"""


# ---------------------------------------------------------------- sheet tables
def color(c):
    if c is None or c.type != "rgb" or not isinstance(c.rgb, str):
        return None
    rgb = c.rgb[-6:]
    return None if rgb == "000000" and c.rgb.startswith("00") else "#" + rgb


def fmt(cell):
    v = cell.value
    if v is None:
        return ""
    if isinstance(v, bool):
        return "☑" if v else "☐"
    if isinstance(v, (dt.datetime, dt.date)):
        return v.strftime("%b %d, %Y").replace(" 0", " ")
    if isinstance(v, (int, float)):
        nf = cell.number_format or ""
        if v == 0 and ('"-"' in nf or "–" in nf or "-??" in nf):
            return "–"
        if isinstance(v, float) and not v.is_integer():
            return f"{v:,.2f}"
        return f"{int(v):,}"
    s = str(v).replace("\r", "")  # Excel stores in-cell line breaks as CR LF
    for k, rep in PLACEHOLDERS.items():
        s = s.replace(k, rep)
    return html.escape(s).replace("\n", "<br>")


def sheet_html(ws):
    merged_skip, spans = set(), {}
    for rng in ws.merged_cells.ranges:
        spans[(rng.min_row, rng.min_col)] = (rng.max_row - rng.min_row + 1, rng.max_col - rng.min_col + 1)
        for r in range(rng.min_row, rng.max_row + 1):
            for c in range(rng.min_col, rng.max_col + 1):
                if (r, c) != (rng.min_row, rng.min_col):
                    merged_skip.add((r, c))
    max_r, max_c = ws.max_row, min(ws.max_column, 30)
    while max_r > 1 and all(ws.cell(max_r, c).value is None for c in range(1, max_c + 1)):
        max_r -= 1
    cols = "".join(
        f'<col style="width:{max(28, round((ws.column_dimensions[get_column_letter(c)].width or 9) * 7))}px">'
        for c in range(1, max_c + 1)
    )
    rows = []
    for r in range(1, max_r + 1):
        tds = []
        for c in range(1, max_c + 1):
            if (r, c) in merged_skip:
                continue
            cell = ws.cell(r, c)
            style = []
            fill = cell.fill
            if fill and fill.fill_type == "solid":
                bg = color(fill.fgColor)
                if bg and bg.lower() != "#ffffff":
                    style.append(f"background:{bg}")
            f = cell.font
            if f is not None:
                if f.b:
                    style.append("font-weight:600")
                if f.i:
                    style.append("font-style:italic")
                fc = color(f.color) if f.color is not None else None
                if fc:
                    style.append(f"color:{fc}")
                if f.sz and f.sz >= 14:
                    style.append(f"font-size:{round(f.sz * 1.05)}px")
            al = cell.alignment
            if al is not None and al.horizontal in ("center", "right"):
                style.append(f"text-align:{al.horizontal}")
            elif isinstance(cell.value, (int, float)) and not isinstance(cell.value, bool):
                style.append("text-align:right")
            if al is not None and al.wrap_text:
                style.append("white-space:normal")
            key = str(cell.value).strip().lower() if isinstance(cell.value, str) else None
            if key in STATUS:
                bg, fg = STATUS[key]
                style.append(f"background:{bg};color:{fg};font-weight:600;text-align:center")
            span = spans.get((r, c))
            attrs = ""
            if span:
                attrs += (f' rowspan="{span[0]}"' if span[0] > 1 else "") + (f' colspan="{span[1]}"' if span[1] > 1 else "")
            tds.append(f'<td{attrs} style="{";".join(style)}">{fmt(cell)}</td>')
        rows.append("<tr>" + "".join(tds) + "</tr>")
    return f'<table><colgroup>{cols}</colgroup>{"".join(rows)}</table>'


sheets = [ws for ws in wb.worksheets if ws.sheet_state == "visible"]
start = next(i for i, ws in enumerate(sheets) if ws.title == DEFAULT_SHEET)
tabs = "".join(
    f'<button role="tab" id="t{i}" aria-controls="p{i}" aria-selected="{str(i == start).lower()}" tabindex="{0 if i == start else -1}">{html.escape(ws.title)}</button>'
    for i, ws in enumerate(sheets)
)
def filled_placeholders(ws):
    return any(isinstance(c.value, str) and any(k in c.value for k in PLACEHOLDERS) for row in ws.iter_rows() for c in row)


def panel_note(ws):
    # Quiet, and only under the sheet it concerns: the preview fills the Cover's template placeholders.
    if not filled_placeholders(ws):
        return ""
    return '<p class="panel-note">Name and course are filled in on this preview; the submitted file still shows the template placeholders.</p>'


panels = "".join(
    f'<section role="tabpanel" id="p{i}" aria-labelledby="t{i}" tabindex="0"{"" if i == start else " hidden"}>'
    f'<div class="scroll">{sheet_html(ws)}</div>{panel_note(ws)}</section>'
    for i, ws in enumerate(sheets)
)

page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Campus Kitchen Backpacking Shift Tracker · Workbook preview · Matthew Steuerman</title>
<meta name="description" content="Read-only browser preview of the Campus Kitchen backpack shift tracker workbook (BUS 3221 class build).">
<style>
:root {{ --ink:#1a1a18; --muted:#6b6862; --rule:#e4e0d8; --bg:#faf8f4; --accent:#1f5c5d; }}
* {{ box-sizing:border-box; }}
body {{ margin:0; background:var(--bg); color:var(--ink); font:15px/1.5 Inter, system-ui, -apple-system, "Segoe UI", sans-serif; }}
.pf-return{{font:500 13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;padding:8px 16px;background:#faf8f4;border-bottom:1px solid #e4e0d8;color:#6b6862}}
.pf-return a{{color:#1a1a18;text-decoration:underline;text-decoration-color:#d6d1c7;text-underline-offset:3px}}
.pf-return a:hover{{text-decoration-color:#1f5c5d}}.pf-return a:focus-visible{{outline:2px solid #1f5c5d;outline-offset:2px}}
.sr-only {{ position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }}
.wrap {{ max-width:1200px; margin:0 auto; padding:0 20px; }}
header.top {{ padding:22px 0 6px; }}
.kicker {{ font-size:12px; letter-spacing:.14em; text-transform:uppercase; color:var(--muted); margin:0; }}
h1 {{ font:400 clamp(1.6rem,1rem + 2vw,2.2rem)/1.15 Georgia, serif; margin:6px 0 6px; letter-spacing:-0.01em; }}
.lede {{ color:#4a4741; max-width:760px; margin:0 0 14px; }}
.readonly {{ display:inline-block; font-family:Inter, system-ui, -apple-system, "Segoe UI", sans-serif; font-size:12px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; border:1px solid var(--rule); background:#fff; padding:2px 8px; margin-left:6px; vertical-align:middle; color:#4a4741; }}
.downloads {{ display:flex; flex-wrap:wrap; gap:12px 22px; align-items:center; margin:4px 0 6px; font-size:14px; }}
.btn {{ display:inline-flex; align-items:center; gap:8px; background:var(--accent); color:#fff; text-decoration:none; padding:10px 16px; font-weight:500; }}
.btn:hover {{ background:var(--ink); }}
a {{ color:var(--ink); text-underline-offset:4px; text-decoration-color:#cfc9bd; }}
a:hover {{ text-decoration-color:var(--accent); }}
:focus-visible {{ outline:2px solid var(--accent); outline-offset:2px; }}
.summary {{ margin:16px 0 4px; }}
.week {{ margin:0 0 10px; color:#3d3a35; font-size:14px; }}
.days {{ display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); }}
.day {{ background:#fff; border:1px solid var(--rule); padding:14px 16px 12px; }}
.day header {{ display:flex; justify-content:space-between; align-items:center; gap:8px; }}
.day h2 {{ font:400 1.25rem/1.2 Georgia, serif; margin:0; }}
.day dl {{ display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin:12px 0 6px; }}
.day dt {{ font-size:12px; color:var(--muted); }}
.day dd {{ margin:2px 0 0; font-size:1.4rem; font-variant-numeric:tabular-nums; font-weight:600; }}
.ne {{ color:var(--muted); font-weight:500; }}
.day dd .ne {{ font-size:1rem; }}
.badge {{ display:inline-block; font-size:12px; font-weight:600; padding:2px 8px; border-radius:2px; }}
.inactive {{ font-size:13px; color:#4a4741; margin:4px 0 0; }}
.src {{ font-size:12px; color:var(--muted); margin:6px 0 0; }}
.note {{ font-size:13px; color:#4a4741; margin:10px 0 0; max-width:900px; }}
@media (max-width:420px) {{ .day dl {{ grid-template-columns:repeat(2,1fr); }} }}
.sheet-h {{ font-size:13px; color:var(--muted); margin:22px 0 0; }}
[role=tablist] {{ margin:8px 0 0; display:flex; gap:4px; border-bottom:1px solid var(--rule); overflow-x:auto; }}
[role=tab] {{ font:inherit; font-size:14px; background:none; border:1px solid transparent; border-bottom:none; padding:9px 14px; cursor:pointer; color:var(--muted); white-space:nowrap; }}
[role=tab][aria-selected=true] {{ color:var(--ink); background:#fff; border-color:var(--rule); margin-bottom:-1px; font-weight:600; }}
[role=tabpanel] {{ padding:0 0 40px; }}
.scroll {{ overflow:auto; background:#fff; border:1px solid var(--rule); border-top:none; max-height:80vh; }}
table {{ border-collapse:collapse; font-size:13px; font-variant-numeric:tabular-nums; }}
.panel-note {{ font-size:12px; color:var(--muted); margin:8px 0 0; }}
td {{ border:1px solid #ecebe7; padding:4px 8px; white-space:nowrap; vertical-align:top; color:#1a1a18; }}
</style></head>
<body>
<nav class="pf-return" aria-label="Portfolio"><a href="/builds/backpack-tracker/">&larr; Back to the write-up</a><span aria-hidden="true"> &middot; </span><a href="/builds/">All AI builds</a></nav>
<div class="wrap">
<header class="top">
  <p class="kicker">BUS 3221 · Managing AI · Matthew Steuerman</p>
  <h1>Campus Kitchen Backpacking Shift Tracker <span class="readonly">Read-only preview</span></h1>
  <p class="lede">The Campus Kitchen shift tracker from my September class submission, rendered from the workbook's saved values so it opens in any browser. To use the formulas, dropdowns and checkboxes, download it and open it in Excel.</p>
  <div class="downloads">
    <a class="btn" href="{SUBMISSION_HREF}" download>September 10 submission (.xlsx)</a>
    <a href="{IN_USE_HREF}" download>2026–27 workbook in use (.xlsx)</a>
  </div>
</header>
{summary}
<p class="sheet-h">The full workbook, as submitted. Wide sheets scroll inside the frame.</p>
<div role="tablist" aria-label="Workbook sheets">{tabs}</div>
{panels}
</div>
<script>
const tabs=[...document.querySelectorAll('[role=tab]')];
function show(i,focus){{tabs.forEach((t,j)=>{{t.setAttribute('aria-selected',j===i);t.tabIndex=j===i?0:-1;document.getElementById('p'+j).hidden=j!==i;}});if(focus)tabs[i].focus();}}
tabs.forEach((t,i)=>{{t.addEventListener('click',()=>show(i,true));t.addEventListener('keydown',e=>{{if(e.key==='ArrowRight')show((i+1)%tabs.length,true);if(e.key==='ArrowLeft')show((i-1+tabs.length)%tabs.length,true);}});}});
</script>
</body></html>"""

OUT.write_text(page, encoding="utf-8", newline="\n")
print(f"wrote {OUT.relative_to(ROOT)}; opens on '{DEFAULT_SHEET}'")
for d in days:
    print(f"  {d['label']}: target {d['target']} packed {d['packed']} remaining {d['remaining']} boxes {d['boxes']} status {d['status']} inactive {d['inactive']}")
print(f"  week {week_label}, weekly total {weekly_total}, overall {overall}; MRMS {mrms_items}")
