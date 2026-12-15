#!/usr/bin/env python3
"""
Core DB → /stl/core data (projects page + project pop-up).

What is read from Notion
  Core DB    every project that is not Cancelled or Idea (ideas are not projects yet).
             Shareability = "Publish"  → full record (see below)
             anything else ("Private", empty, unknown) → censored record:
               status, quarter, start month, weeks running, appetite. Nothing else:
               no name, Notion id, code, area, fields, progress, deadline, summary, knowledge.
  Tasks DB   ONLY the tasks whose Core relation points to a Publish project.
             Tasks of private projects are never queried.
             Top-level tasks = syllabus groups, their sub-items = units. Cancelled tasks are left out.
             Numbered titles "01 - Title" come first (by number), then the rest (by title).
             A task page with content becomes a note: core/notes/<project>/<task>.md
  Knowledge  the project's Knowledge relation, only pages with Status = Published.
  Reading / Watching  list items under the "Reading" and "Watching" headings of the project page.
             Nothing else of the project page body is read (Workbench stays in Notion).

Safety rules inside this script (on top of the rules above)
  - page / database / user mentions are dropped from all text (a mention can point to a private page);
    the text becomes "untitled" if nothing else is left in a title.
  - links into notion.so / notion.com keep their text but lose the link.
  - synced-block copies are skipped (their content lives on another, maybe private, page).
  - log lines carry counts only, never titles.

--check scans everything written for traces of private projects (names, codes, Notion ids),
Notion links and images with GPS data, and prints counts only. Exit code 1 if anything is found.

Output
  <out>/index.json                     projects + censored private rows
  <out>/notes/<project-slug>/<file>.md task notes
  <out>/assets/<task-id>/...           images of those notes

How it runs (notion-sync.yml): into a temp folder with --check; only when the check passes the
folder replaces core/ and gets committed. A failed check leaves core/ as it was.
Known gap: image metadata (EXIF) is not stripped yet (issue #40, decided to do after launch);
images with GPS data still fail the check, so they never reach the repo.

Run:  NOTION_TOKEN=secret_xxx python3 scripts/core_sync.py --out /tmp/core --check
"""
import argparse
import datetime as dt
import json
import os
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import notion_sync as ns  # noqa: E402  (reuses the API client and the block → markdown converter)

DEFAULT_CORE_DB = "2a3945c9dc438041936cc28e89d4e00a"
DEFAULT_TASKS_DB = "2a3945c9dc4380118e17cf395f9934a1"
PUBLIC = "Publish"
PRIVATE = "Private"
LEFT_OUT = ("Cancelled", "Idea")
STATUS_TASK = {"Not started": "", "On-Hold": "on hold", "In progress": "in progress", "Done": "done"}
NUMBERED = re.compile(r"^\s*(\d{1,3})\s*-\s*(.*)$")
CODE = re.compile(r"^[A-Z]{1,3}-\d{3,6}$")     # Area letter + YY + order, e.g. S-2601. Anything else is a
                                               # formula placeholder ("—", "Set Index") and is not published


def code_of(page):
    v = pval(page, "Code")
    return v.strip() if isinstance(v, str) and CODE.match(v.strip()) else None

stats = {"mentions_dropped": 0, "notion_links_dropped": 0, "synced_copies_skipped": 0}


# ------------------------------------------------------------ safe text (mentions)

def _safe(rts):
    out = []
    for rt in rts or []:
        if rt.get("type") == "mention":
            kind = (rt.get("mention") or {}).get("type")
            if kind == "date":
                out.append(dict(rt, href=None))
            elif kind in ("link_preview", "link_mention"):
                out.append(dict(rt, href=rt.get("href")))
            else:                                          # page / database / user / template
                stats["mentions_dropped"] += 1
            continue
        href = rt.get("href") or ""
        if re.search(r"(^/|notion\.(so|site|com))", href):
            stats["notion_links_dropped"] += 1
            rt = dict(rt, href=None)
        out.append(rt)
    return out


_rich, _plain = ns.rich, ns.plain
ns.rich = lambda rts: _rich(_safe(rts))        # Converter looks these up at call time,
ns.plain = lambda rts: _plain(_safe(rts))      # so every converted page goes through _safe


class SafeNotion:
    """Same API as ns.Notion; drops synced-block copies from children lists."""
    def __init__(self, n):
        self.n = n

    def __getattr__(self, name):
        return getattr(self.n, name)

    def children(self, block_id):
        out = []
        for b in self.n.children(block_id):
            if b.get("type") == "synced_block" and (b.get("synced_block") or {}).get("synced_from"):
                stats["synced_copies_skipped"] += 1
                continue
            out.append(b)
        return out


# ------------------------------------------------------------------- properties

def pval(page, name):
    """Property value incl. formulas, relations and dates."""
    p = page.get("properties", {}).get(name)
    if not p:
        return None
    t = p["type"]
    if t == "formula":
        f = p["formula"]
        return f.get(f.get("type"))
    if t == "relation":
        return [r["id"].replace("-", "") for r in p["relation"]]
    if t in ("title", "rich_text"):
        return ns.plain(p[t]) or None
    return ns.prop(page, name)


def query_all(n, db_id, body=None):
    body = dict(body or {}, page_size=100)
    pages, cursor = [], None
    while True:
        if cursor:
            body["start_cursor"] = cursor
        data = n._req("POST", f"/databases/{db_id}/query", json=body)
        pages += data["results"]
        if not data.get("has_more"):
            return pages
        cursor = data["next_cursor"]


def weeks_since(start, today):
    try:
        d = dt.date.fromisoformat((start or "")[:10])
    except ValueError:
        return None
    return max(0, (today - d).days // 7)


# ------------------------------------------------------------------- project parts

def reading_watching(n, page_id):
    """List items under the Reading / Watching headings of the project page (top level only)."""
    found, section = {"reading": [], "watching": []}, None
    for b in n.children(page_id):
        t = b["type"]
        if t.startswith("heading_"):
            word = ns.plain(b[t]["rich_text"]).strip().lower()
            section = "reading" if word.startswith("reading") else "watching" if word.startswith("watching") else None
            continue
        if t == "divider":
            section = None
            continue
        if section and t in ("bulleted_list_item", "numbered_list_item"):
            rts = _safe(b[t]["rich_text"])
            text = _plain(rts).strip()
            href = next((rt.get("href") for rt in rts if re.match(r"https?://", rt.get("href") or "")), None)
            if text and not text.startswith("["):              # skip the template's "[Author — title](link)"
                found[section].append({"text": text, "href": href})
    return found


def knowledge_links(n, ids):
    out = []
    for kid in ids or []:
        try:
            k = n.page(kid)
        except RuntimeError:
            continue
        if k.get("archived") or k.get("in_trash") or ns.prop(k, "Status") != ns.PUBLISH_STATUS:
            continue
        title = ns.prop(k, "Name") or "untitled"
        out.append({"id": kid, "slug": ns.slugify(title, kid), "title": title})
    return out


def task_title(page):
    p = page["properties"].get("Task") or next((v for v in page["properties"].values() if v["type"] == "title"), None)
    return ns.plain(p["title"]).strip() if p else ""


def syllabus(n, tasks_db, project_id, project_slug, out_dir, public_ids):
    tasks = query_all(n, tasks_db, {"filter": {"property": "Core", "relation": {"contains": project_id}}})
    tasks = [t for t in tasks if ns.prop(t, "Status") != "Cancelled" and not t.get("archived") and not t.get("in_trash")]
    # a task that is also linked to a project that is not public stays out (it may be work)
    mixed = [t for t in tasks if any(c not in public_ids for c in (pval(t, "Core") or []))]
    stats["tasks_linked_to_private"] = stats.get("tasks_linked_to_private", 0) + len(mixed)
    tasks = [t for t in tasks if t not in mixed]
    by_id = {t["id"].replace("-", ""): t for t in tasks}
    notes = 0

    def node(t):
        nonlocal notes
        tid = t["id"].replace("-", "")
        raw = task_title(t)
        m = NUMBERED.match(raw)
        num, title = (m.group(1).zfill(2), m.group(2).strip()) if m else ("", raw)
        body = ns.tidy(ns.Converter(n, tid, out_dir / "assets", "core/assets").blocks(t["id"]))
        note = None
        if body.strip():
            rel = Path("notes") / project_slug / f"{ns.slugify(title or 'untitled', tid)}.md"
            (out_dir / rel).parent.mkdir(parents=True, exist_ok=True)
            (out_dir / rel).write_text(body, encoding="utf-8")
            note, notes = f"core/{rel.as_posix()}", notes + 1
        kids = [by_id[c] for c in (pval(t, "Sub-item") or []) if c in by_id]
        return {"n": num, "title": title or "untitled", "status": STATUS_TASK.get(ns.prop(t, "Status"), ""),
                "note": note, "edited": t.get("last_edited_time"), "units": [node(k) for k in kids]}

    top = [t for t in tasks if (ns.parent_id(t) or "") not in by_id]
    groups = [node(t) for t in top]
    groups.sort(key=lambda g: (0, int(g["n"])) if g["n"] else (1, g["title"].lower()))
    return groups, len(tasks), notes


# ------------------------------------------------------------------------ check

def shape(v):
    """'W-26Q4' → 'A-99A9': safe to print, says nothing about the project."""
    return re.sub(r"[A-Za-z]", "A", re.sub(r"\d", "9", v))


def privacy_check(out_dir, private_rows, public_codes=()):
    """Counts only. Never prints what matched or where."""
    needles = {"name": set(), "code": set(), "id": set()}
    for p in private_rows:
        pid = p["id"].replace("-", "")
        needles["id"] |= {pid, f"{pid[:8]}-{pid[8:12]}-{pid[12:16]}-{pid[16:20]}-{pid[20:]}"}
        for kind, value in (("name", ns.prop(p, "Name")), ("code", code_of(p))):
            if isinstance(value, str) and len(value.strip()) >= 3:
                needles[kind].add(value.strip())
        for aid in pval(p, "Area") or []:
            needles["id"].add(aid)
    flat = [v for k, vs in needles.items() for v in vs]
    pats = [(k, re.compile(r"(?<![\w-])" + re.escape(v) + r"(?![\w-])", re.I)) for k, vs in needles.items() for v in vs]
    hits = {"private_name": 0, "private_code": 0, "private_id": 0, "notion_link": 0, "image_gps": 0, "image_exif": 0}
    files = 0
    for f in out_dir.rglob("*"):
        if not f.is_file():
            continue
        files += 1
        if f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"):
            try:
                from PIL import Image
                with Image.open(f) as im:
                    ex = im.getexif()
                    if ex:
                        hits["image_exif"] += 1
                        if ex.get_ifd(0x8825):
                            hits["image_gps"] += 1
            except Exception:                              # noqa: BLE001
                pass
            continue
        text = f.read_text(encoding="utf-8", errors="ignore")
        where = "index" if f.name == "index.json" else "note"
        for (kind, pat), value in zip(pats, flat):
            if pat.search(text):
                hits["private_" + kind] += 1
                if kind == "code":           # codes are formula values: say why, without the value
                    print(f"  code hit in a {where} file: shape {shape(value)}, "
                          f"same as a public code: {'yes' if value in public_codes else 'no'}")
        hits["notion_link"] += len(re.findall(r"notion\.(so|site|com)/", text))
    print(f"check: {files} file(s) scanned, {sum(len(v) for v in needles.values())} private marker(s) looked for")
    for k, v in hits.items():
        print(f"  {k}: {v}")
    bad = hits["private_name"] + hits["private_code"] + hits["private_id"] + hits["notion_link"] + hits["image_gps"]
    if hits["image_exif"] and not hits["image_gps"]:
        print("::notice title=core check::some images carry EXIF (no GPS) — stripping is part of #40")
    return bad == 0


# ------------------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True, help="output folder (dry-run: a temp folder outside the repo)")
    ap.add_argument("--check", action="store_true", help="scan the output for private traces")
    ap.add_argument("--today", help="YYYY-MM-DD, for tests")
    a = ap.parse_args()

    token = os.environ.get("NOTION_TOKEN")
    if not token:
        sys.exit("NOTION_TOKEN is not set")
    out = Path(a.out).resolve()
    if out == ns.ROOT or out in ns.ROOT.parents:
        sys.exit("--out must be a folder of its own")
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()

    n = SafeNotion(make_client(token))
    core_db = os.environ.get("NOTION_CORE_DB", DEFAULT_CORE_DB).replace("-", "")
    tasks_db = os.environ.get("NOTION_TASKS_DB", DEFAULT_TASKS_DB).replace("-", "")

    try:
        rows = query_all(n, core_db)
    except RuntimeError as e:
        code = re.search(r"API (\d+)", str(e))
        hint = " → share Core DB with the integration (Notion: connection → Content access)" if code and code.group(1) == "404" else ""
        sys.exit(f"core: cannot read Core DB (HTTP {code.group(1) if code else '?'}){hint}")

    rows = [r for r in rows if not r.get("archived") and not r.get("in_trash")]
    left_out = [r for r in rows if ns.prop(r, "Status") in LEFT_OUT]
    live = [r for r in rows if ns.prop(r, "Status") not in LEFT_OUT]
    public = [r for r in live if ns.prop(r, "Shareability Status") == PUBLIC]
    private = [r for r in live if ns.prop(r, "Shareability Status") != PUBLIC]   # empty / unknown → censored too
    # what the check looks for: every row marked Private (cancelled ones too) + every censored row
    secret = {r["id"]: r for r in rows if ns.prop(r, "Shareability Status") == PRIVATE}
    secret.update({r["id"]: r for r in private})
    print(f"core: {len(public)} public, {len(private)} private (censored), {len(left_out)} cancelled/idea (left out)")

    projects, task_count, note_count = [], 0, 0
    for r in public:
        pid = r["id"].replace("-", "")
        title = ns.prop(r, "Name") or "untitled"
        slug = ns.slugify(title.replace("++", "pp").replace("#", "sharp"), pid)   # "C++" → cpp, not "c"
        area = None
        for aid in pval(r, "Area") or []:
            try:
                area = ns.prop(n.page(aid), "Name") or ns.plain(next(v["title"] for v in n.page(aid)["properties"].values() if v["type"] == "title"))
            except (RuntimeError, StopIteration):
                area = None
            break
        try:
            groups, tc, nc = syllabus(n, tasks_db, r["id"], slug, out, {x["id"].replace("-", "") for x in public})
        except RuntimeError as e:
            code = re.search(r"API (\d+)", str(e))
            print(f"::warning title=core::tasks not readable (HTTP {code.group(1) if code else '?'}) → share Tasks DB with the integration")
            groups, tc, nc = [], 0, 0
        task_count, note_count = task_count + tc, note_count + nc
        rw = reading_watching(n, r["id"])
        projects.append({
            "slug": slug, "title": title, "code": code_of(r),
            "status": (ns.prop(r, "Status") or "").lower(), "quarter": ns.prop(r, "Cycle"),
            "appetite": ns.prop(r, "Appetite"), "start": ns.prop(r, "Start"), "deadline": ns.prop(r, "Hard Deadline"),
            "fields": ns.prop(r, "Fields") or [], "area": area, "progress": pval(r, "Progress %"),
            "summary": ns.prop(r, "Summary"), "url": ns.prop(r, "URL"), "edited": r.get("last_edited_time"),
            "knowledge": knowledge_links(n, pval(r, "Knowledge")),
            "reading": rw["reading"], "watching": rw["watching"], "syllabus": groups,
        })

    censored = []
    for r in private:
        start = ns.prop(r, "Start")
        status = (ns.prop(r, "Status") or "").lower()
        censored.append({
            "status": status, "quarter": ns.prop(r, "Cycle"), "start_month": (start or "")[:7] or None,
            "weeks": weeks_since(start, today) if status in ("in progress", "on hold") else None,
            "appetite": ns.prop(r, "Appetite"),
        })
    censored.sort(key=lambda c: (c["start_month"] or "", c["status"]))
    projects.sort(key=lambda p: (p["start"] or "", p["title"].lower()))

    (out / "index.json").write_text(json.dumps({"projects": projects, "private": censored},
                                               ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    images = sum(1 for _ in (out / "assets").rglob("*") if _.is_file()) if (out / "assets").exists() else 0
    print(f"tasks: {task_count} read, {note_count} note(s), {images} image(s)")
    print(f"knowledge links: {sum(len(p['knowledge']) for p in projects)}, "
          f"reading: {sum(len(p['reading']) for p in projects)}, watching: {sum(len(p['watching']) for p in projects)}")
    print("filtered: " + ", ".join(f"{k} {v}" for k, v in stats.items()))
    print(f"public fields read: code {sum(1 for p in projects if p['code'])}/{len(projects)}, "
          f"area {sum(1 for p in projects if p['area'])}/{len(projects)}, "
          f"progress {sum(1 for p in projects if p['progress'] is not None)}/{len(projects)}")

    if a.check and not privacy_check(out, list(secret.values()), {p["code"] for p in projects if p["code"]}):
        print("::error title=core check::private traces found in the output (counts above)")
        sys.exit(1)


def make_client(token):
    return ns.Notion(token)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:                       # noqa: BLE001 — the log is public: no message text
        code = re.search(r"API (\d+)", str(e))
        sys.exit(f"core: stopped ({type(e).__name__}{', HTTP ' + code.group(1) if code else ''})")
