// /stl/core data at build time: core/index.json + core/notes/*.md (scripts/core_sync.py)
// and the knowledge pages the projects link to (knowledge/index.json).
// No core/index.json yet (before the first sync) → the page says "coming soon".
import fs from 'node:fs';
import path from 'node:path';
import { loadKnowledge, renderMarkdown, esc, prettyDate } from './knowledge';

const ROOT = process.cwd();

export type CoreUnit = { n: string; title: string; status: string; note: string | null; edited?: string; units: CoreUnit[] };
export type CoreProject = {
  slug: string; title: string; code: string | null; status: string; quarter: string | null; appetite: string | null;
  start: string | null; deadline: string | null; fields: string[]; area: string | null; progress: number | null;
  summary: string | null; url: string | null; edited: string | null;
  knowledge: { id: string; slug: string; title: string }[];
  reading: { text: string; href: string | null }[]; watching: { text: string; href: string | null }[];
  syllabus: CoreUnit[];
};
export type CorePrivate = { status: string; quarter: string | null; start_month: string | null; weeks: number | null; appetite: string | null };
export type CoreData = { projects: CoreProject[]; private: CorePrivate[] };

export function loadCore(): CoreData | null {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'core/index.json'), 'utf8'));
    if (!Array.isArray(d.projects)) return null;
    // only the fields a censored row may have, whatever the file holds
    const priv = (Array.isArray(d.private) ? d.private : []).map((p: CorePrivate) => ({
      status: p.status, quarter: p.quarter, start_month: p.start_month, weeks: p.weeks, appetite: p.appetite,
    }));
    // address: "docker-architecture-containerization-388945c9" → "docker-architecture-containerization"
    // (the Notion id part stays only if two projects would get the same address)
    const short = (s: string) => s.replace(/-[0-9a-f]{8}$/, '');
    const count: Record<string, number> = {};
    d.projects.forEach((p: CoreProject) => { count[short(p.slug)] = (count[short(p.slug)] || 0) + 1; });
    const projects = d.projects.map((p: CoreProject) => ({ ...p, slug: count[short(p.slug)] > 1 ? p.slug : short(p.slug) }));
    return { projects, private: priv };
  } catch { return null; }
}

// every task note of a project, walking groups and units
export function notesOf(p: CoreProject): CoreUnit[] {
  const out: CoreUnit[] = [];
  const walk = (list: CoreUnit[]) => list.forEach((u) => { if (u.note) out.push(u); walk(u.units || []); });
  walk(p.syllabus || []);
  return out;
}

// "core/notes/<project>/<file>.md" → "/stl/core/n/<project>/<file>.html" (the pop-up fetches it)
export const noteUrl = (note: string) => note.replace(/^core\/notes\//, '/stl/core/n/').replace(/\.md$/, '.html');
export const noteParts = (note: string) => {
  const m = /^core\/notes\/([^/]+)\/([^/]+)\.md$/.exec(note);
  return m ? { project: m[1], note: m[2] } : null;
};

export function noteHtml(note: string) {
  // refuse anything that is not a plain file under core/notes
  if (!noteParts(note)) return '<p class="note">couldn\'t load this note.</p>';
  try {
    let md = fs.readFileSync(path.join(ROOT, note), 'utf8');
    md = md.replace(/\]\(core\/assets\//g, '](/core/assets/');   // images are served from the site root
    return renderMarkdown(md);
  } catch { return '<p class="note">couldn\'t load this note.</p>'; }
}

// knowledge pages for the pop-up: the linked ones and everything under them (all are Published)
export function coreKnowledge(data: CoreData) {
  const kn = loadKnowledge();
  const wanted = new Set<string>();
  const add = (slug: string) => {
    const it = kn.bySlug[slug];
    if (!it || wanted.has(slug)) return;
    wanted.add(slug);
    (kn.kids[it.id] || []).forEach((c) => add(c.slug));
  };
  data.projects.forEach((p) => (p.knowledge || []).forEach((k) => add(k.slug)));
  const map: Record<string, { title: string; meta: string; url: string; frag: string }> = {};
  wanted.forEach((slug) => {
    const it = kn.bySlug[slug];
    map[slug] = {
      title: it.title,
      meta: ['knowledge', (it.domain || 'other').toLowerCase(), `last edited ${prettyDate(kn.editedOf(it))}`].join(' · '),
      url: it.url,
      frag: `/stl/core/k/${slug}.html`,
    };
  });
  return { kn, map, slugs: [...wanted] };
}

export function knowledgeFragment(kn: ReturnType<typeof loadKnowledge>, slug: string) {
  const it = kn.bySlug[slug];
  let body = '';
  try { body = renderMarkdown(fs.readFileSync(path.join(ROOT, it.file), 'utf8')); } catch { body = ''; }
  if (!body.replace(/<[^>]+>/g, '').trim()) body = '<p class="core-small">nothing written on this page yet.</p>';
  const kids = kn.kids[it.id] || [];
  const list = kids.length
    ? `<div class="core-under"><h3>pages under this note · ${kids.length}</h3><div class="core-kn">${kids.map((c) =>
        `<button class="core-knrow" data-core-kn="${esc(c.slug)}"><span>${esc(c.title)}</span><span aria-hidden="true">→</span></button>`).join('')}</div></div>`
    : '';
  return body + list;
}

export const htmlResponse = (html: string) => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
