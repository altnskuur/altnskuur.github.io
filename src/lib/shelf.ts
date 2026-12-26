// records → collection (books · tapes · plates): books, films / series and music from the Notion Collection DB.
// collection/shelf.json is made from collection/*.md by scripts/build_collection_index.py.
// Items with Progress "now" are also in "what i'm doing" (now.ts).
import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdown, esc, prettyDate } from './knowledge';
import { mediaOf } from './collection.js';

export type Kind = 'book' | 'film' | 'music';
export type ShelfItem = {
  id: string; kind: Kind; title: string; by: string; progress: string;
  date: string; added: string; link: string; cover: string; note: string;
};

// verb = its line in "what i'm doing"
export const SHELVES: Record<Kind, { verb: string; now: string; by: string }> = {
  book: { verb: 'reading', now: 'reading now', by: 'author' },
  film: { verb: 'watching', now: 'watching now', by: 'by' },
  music: { verb: 'listening', now: 'on repeat', by: 'artist' },
};

const web = (url: string) => (/^https?:\/\//i.test(url || '') ? url : '');

export function loadShelf(kind?: Kind): ShelfItem[] {
  try {
    const all: ShelfItem[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'collection/shelf.json'), 'utf8')).entries || [];
    return all.filter((e) => e.kind in SHELVES && (!kind || e.kind === kind)).map((e) => ({ ...e, cover: web(e.cover) }));
  } catch { return []; }
}

export const panelId = (e: ShelfItem) => `shelf-${e.id}`;

export const statusOf = (e: ShelfItem) => (e.progress === 'now' ? SHELVES[e.kind].now : e.progress || 'finished');

// a spotify or youtube link plays inside the panel
function player(e: ShelfItem) {
  const sp = e.link.match(/open\.spotify\.com\/(?:intl-\w+\/)?(playlist|album|track|artist)\/(\w+)/);
  if (sp) {
    return `<div class="embed" data-fallback="loading the spotify player…"><iframe src="https://open.spotify.com/embed/${sp[1]}/${sp[2]}" height="352" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="${esc(e.title)} · spotify"></iframe></div>`;
  }
  const md: any = mediaOf({ link: e.link });
  if (md.source === 'youtube') {
    return `<div class="embed embed-video" data-fallback="loading the video…"><iframe src="${esc(md.embed.replace('autoplay=1&', ''))}" allow="encrypted-media; fullscreen; picture-in-picture" title="${esc(e.title)} · youtube"></iframe></div>`;
  }
  return '';
}

const linkLabel = (link: string) => (/spotify\.com/.test(link) ? 'open in spotify' : /youtu/.test(link) ? 'open on youtube' : 'open link');

// for the collection grid and its pop-up (collection.js)
export const shelfEntries = () => loadShelf().map(({ note, link, ...e }) => ({
  ...e, status: statusOf({ note, link, ...e }), html: renderMarkdown(note || '') + player({ note, link, ...e }), link: web(link), linkLabel: linkLabel(link),
}));

export function shelfPanelItems(items: ShelfItem[], kicker: (e: ShelfItem) => string) {
  return Object.fromEntries(items.map((e) => [panelId(e), {
    kicker: esc(kicker(e)),
    title: esc(e.title),
    props: [
      [SHELVES[e.kind].by, esc(e.by)],
      ['status', esc(statusOf(e))],
      ['date', esc(prettyDate(e.date))],
    ].filter(([, v]) => v),
    body: (e.cover ? `<img class="panel-cover" src="${esc(e.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '') + renderMarkdown(e.note || '') + player(e),
    ...(web(e.link) ? { link: { href: esc(e.link), label: linkLabel(e.link) } } : {}),
  }]));
}
