// "what i'm doing": one list for the ui (NowList.astro) and the terminal (terminal.ts).
//   studying, building             hand-written in site.json (texts in panel.json)
//   listening, watching, reading   items with Progress "now" in the Notion Collection DB. While a shelf has
//                                  no items at all, its hand-written words in site.json are shown instead.
// A line with nothing in it is left out.
import site from '../data/site.json';
import panel from '../data/panel.json';
import { loadShelf, panelId, shelfPanelItems, SHELVES, type Kind } from './shelf';

export type NowWord = [text: string, panelId: string | null, href?: string];
export type NowRow = [label: string, words: NowWord[]];

export function nowList() {
  const shelf = loadShelf();
  const current = shelf.filter((e) => e.progress === 'now');
  const kindOf = (verb: string) => (Object.keys(SHELVES) as Kind[]).find((k) => SHELVES[k].verb === verb);
  const rows = (site.now as NowRow[]).map(([label, words]): NowRow => {
    const kind = kindOf(label);
    if (kind && shelf.some((e) => e.kind === kind)) {
      return [label, current.filter((e) => e.kind === kind).map((e) => [e.title, panelId(e)])];
    }
    return [label, words];
  }).filter(([, words]) => words.length);
  const extra = shelfPanelItems(current, (e) => `hello world! · ${SHELVES[e.kind].verb}`);
  return { rows, extra, items: { ...panel, ...extra } as Record<string, { body?: string }> };
}
