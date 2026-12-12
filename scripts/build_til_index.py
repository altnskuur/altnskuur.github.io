#!/usr/bin/env python3
"""
Build til/index.json from the notes in til/.

The notes are written by scripts/notion_sync.py from the Notion Feed DB (Status = "Sended");
don't add or edit files here by hand. Each file looks like:

  til/14_how-to-get-a-domain-and-connect-it-to-your-website-434945c9.md
  ---
  technical: true                ← Topic "Engineering"          → stl → today i learned
  personal: false                ← Topic Log / Cultural / …     → records → today i learned
  date: 2026-12-12
  edited: 2026-12-12T18:40:00.000Z
  notion: <page id>
  ---
  # header
  what i learned …

The number in the file name is the number on the site (newest = highest, listed first).
The deploy workflow runs this before every publish. Run locally:  python3 scripts/build_til_index.py
"""
import json
import re
from pathlib import Path

TIL = Path(__file__).resolve().parent.parent / "til"
NAME = re.compile(r"^(\d+)_(.*)\.md$")
TRUE = {"true", "yes", "1", "on"}


def parse(text):
    """→ (front matter dict, header, body)"""
    meta = {}
    lines = text.splitlines()
    if lines and lines[0].strip() == "---":
        for i in range(1, len(lines)):
            if lines[i].strip() == "---":
                for raw in lines[1:i]:
                    if ":" in raw:
                        k, v = raw.split(":", 1)
                        meta[k.strip().lower()] = v.strip().strip("'\"")
                lines = lines[i + 1:]
                break
    header = ""
    while lines and not lines[0].strip():
        lines.pop(0)
    if lines:
        header = re.sub(r"^#+\s*", "", lines.pop(0).strip()).strip()
    return meta, header, "\n".join(lines).strip()


def main():
    TIL.mkdir(exist_ok=True)
    entries = []
    for path in TIL.glob("*.md"):
        m = NAME.match(path.name)
        if not m:
            print(f"  skipped {path.name} (not written by notion_sync.py)")
            continue
        meta, header, _ = parse(path.read_text(encoding="utf-8"))
        entries.append({
            "n": int(m.group(1)),
            "title": header or m.group(2) or path.stem,
            "technical": meta.get("technical", "").lower() in TRUE,
            "personal": meta.get("personal", "true").lower() in TRUE,
            "edited": meta.get("edited") or meta.get("date") or "",   # shown when the note is opened
            "file": path.name,
        })
    entries.sort(key=lambda e: e["n"], reverse=True)          # highest number first
    (TIL / "index.json").write_text(json.dumps({"entries": entries}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"til/index.json: {len(entries)} note(s), {sum(e['technical'] for e in entries)} technical")


if __name__ == "__main__":
    main()
