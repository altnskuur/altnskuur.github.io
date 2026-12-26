#!/usr/bin/env python3
"""
Build two lists from the items in collection/:
  collection/index.json   moments                  (records → collection)
  collection/shelf.json   books, films and music   (records → bookshelf / tapes / plates, src/lib/shelf.ts)

The items are written by scripts/notion_sync.py from the Notion Collection DB (Status = "Sended");
don't add or edit files here by hand. Each file looks like:

  collection/2_mug-photo-434945c9.md
  ---
  link: https://drive.google.com/file/d/…    ← Link: youtube / drive / instagram (or a direct image link)
  date: 2023-05-10                           ← Date: newest shows first
  type: video                                ← Type: only for drive videos
  cover: https://…                           ← Cover: optional thumbnail link
  notion: <page id>
  ---
  # mug photo                                ← Name = caption
  from my application for …                  ← page text = note in the pop-up

A file with "kind: book | film | music" goes to the shelf. Those also have
  by: …         ← By: author / director / artist
  year: …       ← Year: when it came out
  progress: …   ← Progress: now / finished / want to
  added: …      ← when the page was created (sorts the items without a Date)

The deploy workflow runs this before every publish. Run locally:  python3 scripts/build_collection_index.py
"""
import json
import re
from pathlib import Path

from build_til_index import parse   # same front matter + header format as today i learned

COL = Path(__file__).resolve().parent.parent / "collection"
NAME = re.compile(r"^(\d+)_(.*)\.md$")


def main():
    COL.mkdir(exist_ok=True)
    entries, shelf = [], []
    for path in COL.glob("*.md"):
        m = NAME.match(path.name)
        if not m:
            print(f"  skipped {path.name} (not written by notion_sync.py)")
            continue
        meta, header, body = parse(path.read_text(encoding="utf-8"))
        body = re.sub(r"<!--.*?-->", "", body, flags=re.S).strip()
        if meta.get("kind", "moment") != "moment":
            shelf.append({
                "id": (meta.get("notion") or m.group(2))[:32],
                "kind": meta["kind"],
                "title": header or m.group(2),
                "by": meta.get("by", ""),
                "year": meta.get("year", ""),
                "progress": meta.get("progress", ""),
                "date": meta.get("date", ""),
                "added": meta.get("added", ""),
                "link": meta.get("link", ""),
                "cover": meta.get("cover", ""),
                "note": body,
            })
            continue
        entries.append({
            "n": int(m.group(1)),
            "title": header or m.group(2) or path.stem,
            "date": meta.get("date", ""),
            "link": meta.get("link", ""),
            "type": meta.get("type", ""),
            "cover": meta.get("cover", ""),
            "note": body,
            "file": path.name,
        })
    entries.sort(key=lambda e: (e["date"], e["n"]), reverse=True)     # newest date first
    (COL / "index.json").write_text(json.dumps({"entries": entries}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    shelf.sort(key=lambda e: (e["date"] or e["added"], e["title"]), reverse=True)
    (COL / "shelf.json").write_text(json.dumps({"entries": shelf}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"collection/index.json: {len(entries)} item(s), collection/shelf.json: {len(shelf)} item(s)")


if __name__ == "__main__":
    main()
