// /stl/build: my GitHub projects from the Notion Build DB (scripts/build_sync.py → projects/index.json).
// Only Publish rows with a public repository are in that file.
import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdown, esc, prettyDate } from './knowledge';

export type BuildProject = {
  slug: string; title: string; status: string; stack: string[]; summary: string; note: string; repo: string; updated: string | null;
};

const STATUSES = ['building', 'planned', 'paused', 'finished'];

export function loadBuild(): BuildProject[] {
  try {
    const all: BuildProject[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'projects/index.json'), 'utf8')).projects || [];
    return all.filter((p) => /^https:\/\/github\.com\//.test(p.repo));
  } catch { return []; }
}

export const building = () => loadBuild().filter((p) => p.status === 'building');

// what is worked on now first; a status the site doesn't know yet comes last
export function buildGroups() {
  const all = loadBuild();
  const names = [...STATUSES, ...new Set(all.map((p) => p.status).filter((s) => !STATUSES.includes(s)))];
  return names.map((status) => ({ status, items: all.filter((p) => p.status === status) })).filter((g) => g.items.length);
}

export const buildPanelId = (p: BuildProject) => `build-${p.slug}`;

export function buildPanelItems(items: BuildProject[], kicker: string) {
  return Object.fromEntries(items.map((p) => [buildPanelId(p), {
    kicker: esc(kicker),
    title: esc(p.title),
    props: [
      ['status', esc(p.status)],
      ['stack', esc(p.stack.join(', ').toLowerCase())],
      ['last commit', esc(prettyDate(p.updated))],
    ].filter(([, v]) => v),
    body: (p.summary ? `<p>${esc(p.summary)}</p>` : '') + renderMarkdown(p.note || ''),
    link: { href: esc(p.repo), label: 'view on github' },
  }]));
}
