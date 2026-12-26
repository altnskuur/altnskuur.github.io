// "what i'm doing": one list for the ui (NowList.astro) and the terminal (terminal.ts).
//   studying                       In Progress projects of /stl/core, plus the hand-written words in site.json
//   building                       projects with Status "Building" in the Notion Build DB (/stl/build)
//   listening, watching, reading   items with Progress "now" in the Notion Collection DB. While a shelf has
//                                  no items at all, its hand-written words in site.json are shown instead.
// A line with nothing in it is left out.
import site from '../data/site.json';
import panel from '../data/panel.json';
import { loadCore } from './core';
import { building, buildPanelId, buildPanelItems } from './build';
import { loadShelf, panelId, shelfPanelItems, SHELVES, type Kind } from './shelf';

export type NowWord = [text: string, panelId: string | null, href?: string];
export type NowRow = [label: string, words: NowWord[]];

// Private projects are never in data.projects (scripts/core_sync.py). Work stays out even if one is
// set to Publish by mistake, and so does a project whose Area could not be read.
function studying(): NowWord[] {
  const names = site.coreNames as Record<string, string>;
  return (loadCore()?.projects || [])
    .filter((p) => p.status === 'in progress' && p.area && p.area.trim().toLowerCase() !== 'work')
    .map((p) => [names[p.slug] || p.title.toLowerCase(), null, `/stl/core/${p.slug}`]);
}

export function nowList() {
  const shelf = loadShelf();
  const current = shelf.filter((e) => e.progress === 'now');
  const kindOf = (verb: string) => (Object.keys(SHELVES) as Kind[]).find((k) => SHELVES[k].verb === verb);
  const rows = (site.now as NowRow[]).map(([label, words]): NowRow => {
    if (label === 'studying') return [label, [...studying(), ...words]];
    if (label === 'building') return [label, building().map((p) => [p.title, buildPanelId(p)])];
    const kind = kindOf(label);
    if (kind && shelf.some((e) => e.kind === kind)) {
      return [label, current.filter((e) => e.kind === kind).map((e) => [e.title, panelId(e)])];
    }
    return [label, words];
  }).filter(([, words]) => words.length);
  const extra = {
    ...shelfPanelItems(current, (e) => `hello world! · ${SHELVES[e.kind].verb}`),
    ...buildPanelItems(building(), 'hello world! · building'),
  };
  return { rows, extra, items: { ...panel, ...extra } as Record<string, { body?: string }> };
}
