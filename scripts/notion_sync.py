#!/usr/bin/env python3
"""
Sync two Notion databases into this repo.

1) Knowledge DB → knowledge/   (pages with Status = "Published")
2) Feed DB      → til/         (pages with Status = "Sended"; "today i learned" notes)
3) Collection DB → collection/ (pages with Status = "Sended"; records)
     Kind = which tab: "moment" (or empty) → collection, "book" → bookshelf,
            "film/series" → tapes, "music" → plates. Any other Kind is left out with a warning.
            Books, films and music also use By (author / director / artist), Year (when it came out) and
            Progress ("now" → also in "what i'm doing"; "finished"; "want to").
     Name = caption, Link = youtube / drive / instagram link (nothing is uploaded to the repo),
     Date = when it happened, Type = "video" for drive videos, Cover = optional thumbnail link,
     page text = the note in the pop-up.
     Topic "Engineering"                          → stl → today i learned   (technical: true)
     Topic "Log" / "Cultural" / "Life/Ops" / "Social" → records → today i learned (personal: true)
     a page with both kinds of topic shows in both places; no matching topic → not synced.
     notes are numbered by creation time (oldest = 1). Images → til/assets/<page-id>/.
     knowledge/, til/ and collection/ are written only by this script (Notion is the editor):
     a page that is no longer Published / Sended is removed from its folder on the next run.

Knowledge DB details:

Only pages whose Status is "Published" are copied. For each one we write
  knowledge/<slug>.md                 the page body as markdown
  knowledge/assets/<page-id>/...      images (Notion image links expire, so we download them)
  knowledge/index.json                list of pages + their properties (the website reads this)

The Domain decides the tab: stl → knowledge or records → journal (src/data/domains.json,
read by the website). A Domain that is not in that file still shows, under stl → knowledge,
and this script prints a warning.

Pages that are no longer "Published" are removed on the next run.

Needs two environment variables (set them as GitHub Actions secrets):
  NOTION_TOKEN        the secret of a Notion integration that has access to Knowledge DB
  NOTION_KNOWLEDGE_DB the database id (default: altnskuur's Knowledge DB)
  NOTION_TIL_DB       the database id (default: altnskuur's Feed DB)
  NOTION_COLLECTION_DB the database id (default: altnskuur's Collection DB)

Run locally:  NOTION_TOKEN=secret_xxx python3 scripts/notion_sync.py
"""
import html
import json
import os
import re
import shutil
import sys
import time
import unicodedata
from pathlib import Path

import requests

NOTION_VERSION = "2022-06-28"
API = "https://api.notion.com/v1"
DEFAULT_DB = "343945c9dc43805c9ea8fc84b5861fd6"
PUBLISH_STATUS = "Published"

DEFAULT_TIL_DB = "34d945c9dc438057a118c1b88484e619"
TIL_STATUS = "Sended"
DEFAULT_COLLECTION_DB = "c331c08658414f94b9e05503c0f3501a"
# Collection DB "Kind" → the word written into the file (scripts/build_collection_index.py reads it)
COL_KINDS = {"moment": "moment", "book": "book", "film/series": "film", "music": "music"}
TIL_TECHNICAL = {"Engineering"}
TIL_PERSONAL = {"Log", "Cultural", "Life/Ops", "Social"}

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "knowledge"
DOMAINS = ROOT / "src" / "data" / "domains.json"
ASSETS = OUT / "assets"
TIL_OUT = ROOT / "til"
TIL_ASSETS = TIL_OUT / "assets"
COL_OUT = ROOT / "collection"


# --------------------------------------------------------------------------- api

class Notion:
    def __init__(self, token):
        self.s = requests.Session()
        self.s.headers.update({
            "Authorization": f"Bearer {token}",
            "Notion-Version": NOTION_VERSION,
            "Content-Type": "application/json",
        })
        self._pages = {}

    def _req(self, method, path, **kw):
        for attempt in range(6):
            r = self.s.request(method, API + path, timeout=30, **kw)
            if r.status_code == 429 or r.status_code >= 500:      # rate limit / hiccup: back off
                time.sleep(float(r.headers.get("Retry-After", 2 ** attempt)))
                continue
            if not r.ok:
                raise RuntimeError(f"Notion API {r.status_code} on {path}: {r.text[:300]}")
            time.sleep(0.35)                                      # stay under ~3 requests/second
            return r.json()
        raise RuntimeError(f"Notion API kept failing on {path}")

    def query_published(self, db_id, status=PUBLISH_STATUS):
        kind = self._req("GET", f"/databases/{db_id}")["properties"]["Status"]["type"]   # "status" or "select"
        body = {"filter": {"property": "Status", kind: {"equals": status}}, "page_size": 100}
        pages, cursor = [], None
        while True:
            if cursor:
                body["start_cursor"] = cursor
            data = self._req("POST", f"/databases/{db_id}/query", json=body)
            pages += data["results"]
            if not data.get("has_more"):
                return pages
            cursor = data["next_cursor"]

    def page(self, page_id):
        """One page with its properties (cached: parents are looked up many times)."""
        if page_id not in self._pages:
            self._pages[page_id] = self._req("GET", f"/pages/{page_id}")
        return self._pages[page_id]

    def children(self, block_id):
        out, cursor = [], None
        while True:
            q = f"?page_size=100" + (f"&start_cursor={cursor}" if cursor else "")
            data = self._req("GET", f"/blocks/{block_id}/children{q}")
            out += data["results"]
            if not data.get("has_more"):
                return out
            cursor = data["next_cursor"]


# ------------------------------------------------------------------ rich text → md

def rich(rt_list):
    """Notion rich text array → inline markdown."""
    out = []
    for rt in rt_list or []:
        if rt["type"] == "equation":
            out.append(f"${rt['equation']['expression']}$")
            continue
        text = rt.get("plain_text", "")
        if not text:
            continue
        a = rt.get("annotations", {})
        if a.get("code"):
            text = f"`{text}`"
        else:
            # keep leading/trailing spaces outside the markers so **x ** doesn't break
            lead = text[: len(text) - len(text.lstrip())]
            trail = text[len(text.rstrip()):]
            core = text.strip()
            if core:
                if a.get("bold"):
                    core = f"**{core}**"
                if a.get("italic"):
                    core = f"*{core}*"
                if a.get("strikethrough"):
                    core = f"~~{core}~~"
            text = lead + core + trail
        href = rt.get("href")
        if href:
            text = f"[{text}]({href})"
        out.append(text)
    return "".join(out)


def plain(rt_list):
    return "".join(rt.get("plain_text", "") for rt in rt_list or [])


# ---------------------------------------------------------------- blocks → md

class Converter:
    def __init__(self, notion, page_id, assets=ASSETS, link="knowledge/assets"):
        self.n = notion
        self.page_id = page_id
        self.img_dir = assets / page_id if assets else None   # None = don't download images
        self.link = link
        self.img_count = 0

    def image(self, block):
        img = block["image"]
        caption = plain(img.get("caption"))
        if img["type"] == "external":
            return f"![{caption}]({img['external']['url']})"
        if self.img_dir is None:
            return ""
        url = img["file"]["url"]
        ext = os.path.splitext(url.split("?")[0])[1].lower() or ".png"
        if ext not in (".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"):
            ext = ".png"
        self.img_count += 1
        self.img_dir.mkdir(parents=True, exist_ok=True)
        name = f"{self.img_count:02d}{ext}"
        r = requests.get(url, timeout=60)
        r.raise_for_status()
        (self.img_dir / name).write_bytes(r.content)
        return f"![{caption}]({self.link}/{self.page_id}/{name})"

    def table(self, block):
        rows = self.n.children(block["id"])
        cells = [[rich(c).replace("|", "\\|").replace("\n", " ") for c in r["table_row"]["cells"]] for r in rows]
        if not cells:
            return ""
        width = max(len(r) for r in cells)
        cells = [r + [""] * (width - len(r)) for r in cells]
        head = cells[0] if block["table"].get("has_column_header") else [""] * width
        body = cells[1:] if block["table"].get("has_column_header") else cells
        lines = ["| " + " | ".join(head) + " |", "|" + "---|" * width]
        lines += ["| " + " | ".join(r) + " |" for r in body]
        return "\n".join(lines)

    LIST_TYPES = ("bulleted_list_item", "numbered_list_item", "to_do")

    def blocks(self, block_id, depth=0):
        """Convert a block's children to markdown lines.
        depth = list nesting level (only list items indent their children)."""
        lines = []
        indent = "  " * depth
        number = 0
        prev = None
        for b in self.n.children(block_id):
            t = b["type"]
            number = number + 1 if t == "numbered_list_item" else 0
            if prev in self.LIST_TYPES and t not in self.LIST_TYPES:
                lines.append("")                    # close the list before the next block
            prev = t
            d = b.get(t, {})
            child_depth = depth + 1 if t in self.LIST_TYPES else depth
            sub = self.blocks(b["id"], child_depth) if b.get("has_children") and t not in ("table", "child_page", "child_database") else []

            if t == "paragraph":
                lines += [indent + rich(d["rich_text"]), ""] + sub
            elif t in ("heading_1", "heading_2", "heading_3"):
                level = {"heading_1": "#", "heading_2": "##", "heading_3": "###"}[t]
                lines += [f"{level} {rich(d['rich_text'])}", ""]
                if sub:                      # toggle headings keep their content
                    lines += sub
            elif t == "bulleted_list_item":
                lines += [f"{indent}- {rich(d['rich_text'])}"] + sub
            elif t == "numbered_list_item":
                lines += [f"{indent}{number}. {rich(d['rich_text'])}"] + sub
            elif t == "to_do":
                box = "x" if d.get("checked") else " "
                lines += [f"{indent}- [{box}] {rich(d['rich_text'])}"] + sub
            elif t == "quote":
                lines += ["> " + rich(d["rich_text"]).replace("\n", "\n> "), ""] + sub
            elif t == "callout":
                icon = (d.get("icon") or {}).get("emoji", "")
                lines += [f"> {icon} {rich(d['rich_text'])}".rstrip()] + ["> " + s for s in sub if s.strip()] + [""]
            elif t == "toggle":
                # notion toggle → <details>: closed by default, click the title to open.
                # blank lines around the content so markdown inside still renders.
                title = html.escape(plain(d["rich_text"])) or "details"
                lines += [f"{indent}<details>", f"{indent}<summary>{title}</summary>", ""]
                lines += sub + ["", f"{indent}</details>", ""]
            elif t == "code":
                lang = (d.get("language") or "").replace("plain text", "")
                lines += [f"```{lang}", plain(d["rich_text"]), "```", ""]
            elif t == "equation":
                lines += ["$$", d["expression"], "$$", ""]
            elif t == "divider":
                lines += ["---", ""]
            elif t == "image":
                lines += [self.image(b), ""]
            elif t == "table":
                lines += [self.table(b), ""]
            elif t in ("video", "audio", "file", "pdf"):
                if d.get("type") == "external":
                    url = d["external"]["url"]
                    lines += [f"[{plain(d.get('caption')) or url}]({url})", ""]
                else:                                # uploaded to notion: links expire and files are big
                    lines += [f"*({t} only in notion: paste a youtube / drive link instead)*", ""]
            elif t in ("bookmark", "embed", "link_preview"):
                url = d.get("url", "")
                if url:
                    lines += [f"[{plain(d.get('caption')) or url}]({url})", ""]
            elif t == "column_list":
                lines += sub
            elif t == "column":
                lines += sub
            elif t in ("child_page", "child_database", "table_of_contents", "breadcrumb", "synced_block", "unsupported"):
                lines += sub
            else:
                txt = rich(d.get("rich_text")) if isinstance(d, dict) else ""
                if txt:
                    lines += [indent + txt, ""]
                lines += sub
        return lines


# ---------------------------------------------------------------------- helpers

def slugify(title, page_id):
    s = title.replace("ı", "i").replace("İ", "I")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()[:60] or "page"
    return f"{s}-{page_id.replace('-', '')[:8]}"


def prop(page, name):
    p = page["properties"].get(name)
    if not p:
        return None
    t = p["type"]
    if t == "title":
        return plain(p["title"])
    if t == "rich_text":
        return plain(p["rich_text"]) or None
    if t in ("select", "status"):
        return (p[t] or {}).get("name")
    if t == "last_edited_time":
        return p["last_edited_time"]
    if t == "url":
        return p["url"] or None
    if t == "number":
        return None if p["number"] is None else f"{p['number']:g}"
    if t == "date":
        return (p["date"] or {}).get("start")
    if t == "multi_select":
        return [o["name"] for o in p["multi_select"]]
    return None


def parent_id(page):
    """The page's "Parent item" relation (one page at most), as a dash-less id."""
    p = page["properties"].get("Parent item")
    if not p or p["type"] != "relation" or not p["relation"]:
        return None
    return p["relation"][0]["id"].replace("-", "")


def ancestors(n, page, published):
    """Parents from nearest to the top, as (id, title, domain). Unpublished parents
    are fetched from Notion too, so a published child still knows where it belongs.
    Only the published ones are written out (see sync_knowledge)."""
    chain, seen = [], {page["id"].replace("-", "")}
    pid = parent_id(page)
    while pid and pid not in seen and len(chain) < 8:
        seen.add(pid)
        try:
            parent = published.get(pid) or n.page(pid)
        except RuntimeError:
            break                                   # parent deleted / no access: stop here
        if parent.get("archived") or parent.get("in_trash"):
            break
        chain.append((pid, prop(parent, "Name") or "untitled", prop(parent, "Domain")))
        pid = parent_id(parent)
    return chain


def tidy(lines):
    text = "\n".join(lines)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip() + "\n"


# ------------------------------------------------------------------------- main

def sync_knowledge(n):
    db = os.environ.get("NOTION_KNOWLEDGE_DB", DEFAULT_DB).replace("-", "")
    pages = n.query_published(db)
    print(f"knowledge: {len(pages)} published page(s)")

    OUT.mkdir(exist_ok=True)
    if ASSETS.exists():
        shutil.rmtree(ASSETS)                 # rebuilt from scratch each run
    keep, items = set(), []
    published = {p["id"].replace("-", ""): p for p in pages}

    for page in pages:
        pid = page["id"].replace("-", "")
        title = prop(page, "Name") or "untitled"
        chain = ancestors(n, page, published)
        # no Domain of its own → use the nearest parent's
        domain = prop(page, "Domain") or next((d for _, _, d in chain if d), None)
        slug = slugify(title, pid)
        body = tidy(Converter(n, pid).blocks(page["id"]))
        (OUT / f"{slug}.md").write_text(body, encoding="utf-8")
        keep.add(f"{slug}.md")
        items.append({
            "id": pid,
            "slug": slug,
            "title": title,
            # parent = nearest PUBLISHED ancestor (the site nests the page under it);
            # path = titles of the PUBLISHED ancestors only, from the top (shown as a breadcrumb).
            # Unpublished parents are still read above (to find published grandparents and the
            # Domain), but their titles never reach the public repo.
            "parent": next((a for a, _, _ in chain if a in published), None),
            "path": [t for a, t, _ in reversed(chain) if a in published],
            "domain": domain,
            "summary": prop(page, "Summary"),
            "confidence": prop(page, "Confidence Level"),   # Advanced / Intermediate / Novice (right panel)
            "updated": (page.get("last_edited_time") or "")[:10],
            "edited": page.get("last_edited_time"),     # full timestamp, the site sorts by it
            "file": f"knowledge/{slug}.md",
        })
        print(f"  ✓ {title}")

    for f in OUT.glob("*.md"):                # drop pages that are no longer published
        if f.name not in keep:
            f.unlink()
            print(f"  ✗ removed {f.name}")

    # sub-pages follow their parent's tab, so only the top pages need a known Domain
    known = {d for group in json.loads(DOMAINS.read_text(encoding="utf-8")).values() for d in group}
    lost = [f"{i['title']} ({i['domain'] or 'no domain'})" for i in items
            if not i["parent"] and (i["domain"] or "").lower() not in known]
    if lost:
        print(f"::warning title=knowledge::{len(lost)} page(s) with no known Domain are listed under stl: {', '.join(lost)[:300]}")

    items.sort(key=lambda i: (i["domain"] or "~", [t.lower() for t in i["path"]], i["title"].lower()))
    index = {"items": items}                  # no timestamp, so unchanged content = no new commit
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sync_til(n):
    db = os.environ.get("NOTION_TIL_DB", DEFAULT_TIL_DB).replace("-", "")
    pages = n.query_published(db, TIL_STATUS)
    notes, skipped = [], []
    for page in pages:
        topic = prop(page, "Topic")            # a single select ("Engineering") or a multi-select (list)
        topics = {topic} if isinstance(topic, str) else set(topic or [])
        technical, personal = bool(topics & TIL_TECHNICAL), bool(topics & TIL_PERSONAL)
        if technical or personal:              # "Sended" but no website topic → stays private
            notes.append((page, technical, personal))
        else:
            skipped.append(prop(page, "Name") or "untitled")
    if skipped:
        print(f"::warning title=til::{len(skipped)} sended note(s) have no website topic and stay private: {', '.join(skipped)[:300]}")
    if pages and not notes:                    # every sended note was rejected: something changed in notion,
        raise RuntimeError(                    # so don't wipe the site — stop and let the warning show
            f"{len(pages)} sended note(s) but none has a Topic of {sorted(TIL_TECHNICAL | TIL_PERSONAL)}; "
            "did the Topic property change? til/ was left as it is")
    notes.sort(key=lambda x: (x[0].get("created_time") or "", x[0]["id"]))   # oldest = #1
    print(f"til: {len(notes)} sended note(s) with a website topic")

    TIL_OUT.mkdir(exist_ok=True)
    if TIL_ASSETS.exists():
        shutil.rmtree(TIL_ASSETS)              # rebuilt from scratch each run
    keep = set()
    for number, (page, technical, personal) in enumerate(notes, 1):
        pid = page["id"].replace("-", "")
        title = prop(page, "Name") or "untitled"
        name = f"{number}_{slugify(title, pid)}.md"
        body = tidy(Converter(n, pid, TIL_ASSETS, "assets").blocks(page["id"]))
        head = ["---",
                f"technical: {'true' if technical else 'false'}",
                f"personal: {'true' if personal else 'false'}",
                f"date: {(page.get('created_time') or '')[:10]}",
                f"edited: {page.get('last_edited_time') or ''}",
                f"notion: {pid}",
                # right panel (issue #37). json.dumps gives a quoted string / list, which is valid YAML
                *([f"source: {json.dumps(src, ensure_ascii=False)}"] if (src := prop(page, "Source Type")) else []),
                *([f"people: {json.dumps(ppl, ensure_ascii=False)}"] if (ppl := prop(page, "People")) else []),
                "---",
                f"# {title}", "", ""]
        (TIL_OUT / name).write_text("\n".join(head) + body, encoding="utf-8")
        keep.add(name)
        print(f"  ✓ #{number} {title}")

    for f in TIL_OUT.glob("*.md"):             # drop notes that are no longer sended
        if f.name not in keep:
            f.unlink()
            print(f"  ✗ removed {f.name}")


def sync_collection(n):
    db = os.environ.get("NOTION_COLLECTION_DB", DEFAULT_COLLECTION_DB).replace("-", "")
    pages = n.query_published(db, TIL_STATUS)
    unknown = [p for p in pages if (prop(p, "Kind") or "moment") not in COL_KINDS]
    if unknown:                                # a new or renamed Kind: never guess a tab for it
        print(f"::warning title=collection::{len(unknown)} sended item(s) have a Kind the site doesn't know and are left out: "
              f"{', '.join(sorted({prop(p, 'Kind') for p in unknown}))[:200]}")
        pages = [p for p in pages if p not in unknown]
    pages.sort(key=lambda p: (prop(p, "Date") or (p.get("created_time") or "")[:10], p.get("created_time") or ""))
    print(f"collection: {len(pages)} sended item(s)")
    COL_OUT.mkdir(exist_ok=True)
    keep = set()
    for number, page in enumerate(pages, 1):
        pid = page["id"].replace("-", "")
        title = prop(page, "Name") or "untitled"
        name = f"{number}_{slugify(title, pid)}.md"
        # notes are short text; images in the page body are not used (the link is the media)
        body = tidy([l for l in Converter(n, pid, None, "").blocks(page["id"]) if not l.startswith("![")])
        kind = COL_KINDS[prop(page, "Kind") or "moment"]
        created = (page.get("created_time") or "")[:10]
        fields = [("link", prop(page, "Link")), ("date", prop(page, "Date") or created),
                  ("type", prop(page, "Type")), ("cover", prop(page, "Cover")), ("notion", pid)]
        if kind != "moment":                   # bookshelf / tapes / plates; moments keep their old format
            fields = [("kind", kind), ("by", " ".join((prop(page, "By") or "").split())), ("year", prop(page, "Year")), ("progress", prop(page, "Progress")),
                      ("link", prop(page, "Link")), ("date", prop(page, "Date")), ("added", created),
                      ("cover", prop(page, "Cover")), ("notion", pid)]
        head = ["---"]
        for key, value in fields:
            if value:
                head.append(f"{key}: {value}")
        head += ["---", f"# {title}", ""]
        (COL_OUT / name).write_text("\n".join(head) + body, encoding="utf-8")
        keep.add(name)
        print(f"  ✓ {title}")
    for f in COL_OUT.glob("*.md"):             # drop items that are no longer sended
        if f.name not in keep:
            f.unlink()
            print(f"  ✗ removed {f.name}")


def main():
    token = os.environ.get("NOTION_TOKEN")
    if not token:
        sys.exit("NOTION_TOKEN is not set")
    n = Notion(token)
    # each database on its own: one failing (e.g. not shared with the integration yet)
    # must not stop the others from being published
    for name, job in (("knowledge", sync_knowledge), ("til", sync_til), ("collection", sync_collection)):
        try:
            job(n)
        except Exception as e:                     # noqa: BLE001 — report and keep going
            hint = (" → in Notion: Developer portal → your connection → Content access → add this database"
                    if "404" in str(e) or "object_not_found" in str(e) else "")
            print(f"::warning title={name} sync skipped::{str(e)[:250]}{hint}")


if __name__ == "__main__":
    main()
