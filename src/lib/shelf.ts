// records → bookshelf · tapes · plates: books, films / series and music from the Notion Collection DB.
// collection/shelf.json is made from collection/*.md by scripts/build_collection_index.py.
// A click opens the item in the right panel; items with Progress "now" are also in "what i'm doing" (now.ts).
import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdown, esc, prettyDate } from './knowledge';
import { mediaOf } from './collection.js';

export type Kind = 'book' | 'film' | 'music';
export type ShelfItem = {
  id: string; kind: Kind; title: string; by: string; progress: string;
  date: string; added: string; link: string; cover: string; note: string;
};

// tab = address and name of the page, verb = its line in "what i'm doing"
export const SHELVES: Record<Kind, { tab: string; verb: string; now: string; by: string }> = {
  book: { tab: 'bookshelf', verb: 'reading', now: 'reading now', by: 'author' },
  film: { tab: 'tapes', verb: 'watching', now: 'watching now', by: 'by' },
  music: { tab: 'plates', verb: 'listening', now: 'on repeat', by: 'artist' },
};

const web = (url: string) => (/^https?:\/\//i.test(url || '') ? url : '');

export function loadShelf(kind?: Kind): ShelfItem[] {
  try {
    const all: ShelfItem[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'collection/shelf.json'), 'utf8')).entries || [];
    return all.filter((e) => e.kind in SHELVES && (!kind || e.kind === kind)).map((e) => ({ ...e, cover: web(e.cover) }));
  } catch { return []; }
}

export const panelId = (e: ShelfItem) => `shelf-${e.id}`;

// now first, then finished (also when Progress is empty), then want to
export function shelfGroups(kind: Kind) {
  const items = loadShelf(kind);
  return [
    { label: SHELVES[kind].now, items: items.filter((e) => e.progress === 'now') },
    { label: 'finished', items: items.filter((e) => e.progress !== 'now' && e.progress !== 'want to') },
    { label: 'want to', items: items.filter((e) => e.progress === 'want to') },
  ].filter((g) => g.items.length);
}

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

export function shelfPanelItems(items: ShelfItem[], kicker: (e: ShelfItem) => string) {
  return Object.fromEntries(items.map((e) => [panelId(e), {
    kicker: esc(kicker(e)),
    title: esc(e.title),
    props: [
      [SHELVES[e.kind].by, esc(e.by)],
      ['status', esc(e.progress === 'now' ? SHELVES[e.kind].now : e.progress || 'finished')],
      ['date', esc(prettyDate(e.date))],
    ].filter(([, v]) => v),
    // books and tapes only show their side on the shelf, so their cover is here
    body: (e.kind !== 'music' && e.cover ? `<img class="panel-cover" src="${esc(e.cover)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '') + renderMarkdown(e.note || '') + player(e),
    ...(web(e.link) ? { link: { href: esc(e.link), label: /spotify\.com/.test(e.link) ? 'open in spotify' : /youtu/.test(e.link) ? 'open on youtube' : 'open link' } } : {}),
  }]));
}

// year tag on books and tapes: when i read / watched it (Date), or when it was added if Date is empty.
// Something i only want to read or watch has no year yet.
export const yearOf = (e: ShelfItem) => (e.date || (e.progress === 'want to' ? '' : e.added)).slice(0, 4);

// drawn cover when there is no Cover link: the same title always gets the same colour
const hash = (title: string) => [...title].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7);
export const tint = (title: string) => hash(title) % 6;

// books are not all the same size: the title picks the height. Tapes are. A long title gets a thicker side (two lines)
export function spine(kind: Kind, title: string) {
  const long = title.length > 16, h = hash(title);
  if (kind === 'film') return `height:224px;width:${long ? 56 : 44}px`;
  return `height:${222 + (Math.floor(h / 6) % 5) * 9}px;width:${long ? 54 : 38 + (Math.floor(h / 30) % 3) * 4}px`;
}
