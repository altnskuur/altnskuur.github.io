#!/usr/bin/env python3
"""
Build DB → projects/index.json (/stl/build, and "building" in "what i'm doing").

Build DB is on the Notion page "Databases" (a view of it on "using namespace altnskuur"): one row per GitHub project.
A project reaches the site only if BOTH are true:
  - Shareability Status = "Publish" (Private or empty rows are never even asked for), and
  - its Repo is a public repository on GitHub.

From Notion: Name, Status, Stack, Summary and the text of the page body (images are left out).
From GitHub: the date of the last commit that was not made by the Notion sync itself
(otherwise every sync commit would change this file, and cause the next sync commit).

Mentions and notion links are dropped from the text, as in core_sync.py.
The log is public: it carries counts only, never names.

If Notion or GitHub can't be read, the script stops before writing: projects/ stays as it was.

Run:  NOTION_TOKEN=secret_xxx GH_TOKEN=xxx python3 scripts/build_sync.py
"""
import json
import os
import re
import sys
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
import core_sync as core  # noqa: E402  (safe text, query_all; it wraps notion_sync's converter)
import notion_sync as ns  # noqa: E402

DEFAULT_BUILD_DB = "442945c9dc4381b4858fd6dac1c16869"
OUT = ns.ROOT / "projects" / "index.json"
REPO = re.compile(r"^https?://(?:www\.)?github\.com/([\w-]+)/([\w.-]+?)(?:\.git)?/?$")
SYNC_BOT = "notion-sync[bot]"


def github(path):
    """JSON of a GitHub API path; None if it does not exist (or is not public) or is an empty repository."""
    headers = {"Accept": "application/vnd.github+json"}
    if os.environ.get("GH_TOKEN"):
        headers["Authorization"] = f"Bearer {os.environ['GH_TOKEN']}"
    r = requests.get(f"https://api.github.com{path}", headers=headers, timeout=30)
    if r.status_code in (404, 409):
        return None
    if not r.ok:
        raise RuntimeError(f"GitHub API {r.status_code}")
    return r.json()


def last_commit(repo, before):
    for c in github(f"/repos/{repo}/commits?per_page=100") or []:
        if c["commit"]["author"]["name"] != SYNC_BOT:
            return c["commit"]["author"]["date"][:10]
    return before                       # only sync commits in the last 100: keep the date we had


def sync_build(n, out=OUT):
    db = os.environ.get("NOTION_BUILD_DB", DEFAULT_BUILD_DB).replace("-", "")
    pages = core.query_all(n, db, {"filter": {"property": "Shareability Status", "select": {"equals": core.PUBLIC}}})
    try:
        old = {p["repo"]: p.get("updated") for p in json.loads(out.read_text(encoding="utf-8"))["projects"]}
    except (OSError, ValueError, KeyError):
        old = {}
    projects, left_out = [], 0
    for page in pages:
        m = REPO.match(ns.prop(page, "Repo") or "")
        info = github(f"/repos/{m[1]}/{m[2]}") if m else None
        if ns.prop(page, "Shareability Status") != core.PUBLIC or not info or info.get("private") is not False:
            left_out += 1
            continue
        pid = page["id"].replace("-", "")
        title = ns.prop(page, "Name") or info["name"]
        url = f"https://github.com/{info['full_name']}"
        body = ns.tidy([l for l in ns.Converter(n, pid, None, "").blocks(page["id"]) if not l.startswith("![")])
        projects.append({
            "slug": ns.slugify(title, pid[-8:]),   # rows made together share the first characters of their id
            "title": title,
            "status": (ns.prop(page, "Status") or "Planned").lower(),
            "stack": ns.prop(page, "Stack") or [],
            "summary": ns.prop(page, "Summary") or "",
            "note": body.strip(),
            "repo": url,
            "updated": last_commit(info["full_name"], old.get(url)),
        })
    projects.sort(key=lambda p: p["title"].lower())
    projects.sort(key=lambda p: p["updated"] or "", reverse=True)
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({"projects": projects}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"build: {len(projects)} project(s)")
    if left_out:
        print(f"::warning title=build::{left_out} Publish row(s) left out: no Repo link, or the repository is not public")


if __name__ == "__main__":
    if not os.environ.get("NOTION_TOKEN"):
        sys.exit("NOTION_TOKEN is not set")
    try:
        sync_build(core.SafeNotion(core.make_client(os.environ["NOTION_TOKEN"])))
    except Exception as e:                       # noqa: BLE001 — the log is public: no message text
        code = re.search(r"(Notion|GitHub) API (\d+)", str(e))
        hint = " → share Build DB with the integration (Notion: connection → Content access)" if code and code.groups() == ("Notion", "404") else ""
        sys.exit(f"build: stopped ({type(e).__name__}{', ' + code.group(0) if code else ''}){hint}")
