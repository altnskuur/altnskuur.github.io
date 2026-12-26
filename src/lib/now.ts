// "what i'm doing": one list for the ui (NowList.astro) and the terminal (terminal.ts).
//   studying                       In Progress projects of /stl/core, plus any hand-written words in site.json
//   building                       projects with Status "Building" in the Notion Build DB (/stl/build)
//   creating                       the Instagram pages and YouTube channel Uğur runs, hand-written in site.json and panel.json
//   listening, watching, reading   items with Progress "now" in the Notion Collection DB. While a shelf has
//                                  no items at all, its hand-written words in site.json are shown instead.
// A line with nothing in it is left out. Every word opens in the right panel (Panel.astro).
import site from '../data/site.json';
import panel from '../data/panel.json';
import { loadCore, type CoreProject } from './core';
import { progressPct } from './core-view.js';
import { esc, prettyDate } from './knowledge';
import { building, buildPanelId, buildPanelItems } from './build';
import { loadShelf, panelId, shelfPanelItems, SHELVES, type Kind } from './shelf';

export type NowWord = [text: string, panelId: string | null];
export type NowRow = [label: string, words: NowWord[]];

// Private projects are never in data.projects (scripts/core_sync.py). Work stays out even if one is
// set to Publish by mistake, and so does a project whose Area could not be read.
const studying = () => (loadCore()?.projects || [])
  .filter((p) => p.status === 'in progress' && p.area && p.area.trim().toLowerCase() !== 'work');

const coreName = (p: CoreProject) => (site.coreNames as Record<string, string>)[p.slug] || p.title.toLowerCase();
const corePanelId = (p: CoreProject) => `core-${p.slug}`;

// a short version of the project; the button goes to its own page, with the syllabus and the notes
function corePanelItems(items: CoreProject[]) {
  return Object.fromEntries(items.map((p) => {
    const pct = progressPct(p.progress);
    return [corePanelId(p), {
      kicker: 'hello world! · studying',
      title: esc(p.title.toLowerCase()),
      props: [
        ['status', esc(p.status)],
        ['started', esc(prettyDate(p.start))],
        ['progress', pct == null ? '' : `${pct}%`],
      ].filter(([, v]) => v),
      // only the first sentence, so the button stays in view; the page has the whole summary
      body: p.summary ? `<p>${esc(p.summary.split(/(?<=[.!?])\s+(?=\p{Lu})/u)[0])}</p>` : '',
      link: { href: `/stl/core/${esc(p.slug)}`, label: 'open project' },
    }];
  }));
}

export function nowList() {
  const shelf = loadShelf();
  const current = shelf.filter((e) => e.progress === 'now');
  const kindOf = (verb: string) => (Object.keys(SHELVES) as Kind[]).find((k) => SHELVES[k].verb === verb);
  const rows = (site.now as NowRow[]).map(([label, words]): NowRow => {
    if (label === 'studying') return [label, [...studying().map((p): NowWord => [coreName(p), corePanelId(p)]), ...words]];
    if (label === 'building') return [label, building().map((p) => [p.title, buildPanelId(p)])];
    const kind = kindOf(label);
    if (kind && shelf.some((e) => e.kind === kind)) {
      return [label, current.filter((e) => e.kind === kind).map((e) => [e.title, panelId(e)])];
    }
    return [label, words];
  }).filter(([, words]) => words.length);
  const extra = {
    ...corePanelItems(studying()),
    ...shelfPanelItems(current, (e) => `hello world! · ${SHELVES[e.kind].verb}`),
    ...buildPanelItems(building(), 'hello world! · building'),
  };
  return { rows, extra, items: { ...panel, ...extra } as Record<string, { body?: string }> };
}
