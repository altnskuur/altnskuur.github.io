// Knowledge kütüphanesi: Notion senkronunun yazdığı knowledge/index.json + knowledge/*.md
// build sırasında okunur. Eskiden bu iş tarayıcıda yapılıyordu (portfolio.html); mantık aynı.
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import katex from 'katex';

export type KnItem = {
  id: string; slug: string; title: string; parent: string | null; path: string[];
  domain: string | null; summary: string | null; confidence?: string | null; updated: string; edited: string; file: string;
  url: string;          // /knowledge/<adres>
  _latest: string;      // altındakilerden en yeni düzenleme (sıralama için)
};

const ROOT = process.cwd();

export function loadKnowledge() {
  let items: KnItem[] = [];
  try {
    items = JSON.parse(fs.readFileSync(path.join(ROOT, 'knowledge/index.json'), 'utf8')).items || [];
  } catch { items = []; }

  // adres: "uart-usart-3e4945c9" → "uart-usart" (çakışma varsa kimlik kalır)
  const short = (s: string) => s.replace(/-[0-9a-f]{8}$/, '');
  const count: Record<string, number> = {};
  items.forEach((it) => { count[short(it.slug)] = (count[short(it.slug)] || 0) + 1; });
  items.forEach((it) => { it.url = '/knowledge/' + (count[short(it.slug)] > 1 ? it.slug : short(it.slug)); });

  const byId: Record<string, KnItem> = {}, bySlug: Record<string, KnItem> = {}, kids: Record<string, KnItem[]> = {};
  items.forEach((it) => { byId[it.id] = it; bySlug[it.slug] = it; });
  items.forEach((it) => {
    const p = it.parent && byId[it.parent] ? it.parent : 'root';
    (kids[p] = kids[p] || []).push(it);
  });
  // en yeni üstte: bir üst sayfa, altındaki herhangi bir şey düzenlendiğinde "düzenlenmiş" sayılır
  const editedOf = (it: KnItem) => it.edited || it.updated || '';
  const latest = (it: KnItem): string => [editedOf(it), ...(kids[it.id] || []).map(latest)].sort().pop()!;
  items.forEach((it) => { it._latest = latest(it); });
  Object.values(kids).forEach((list) => list.sort((a, b) => b._latest.localeCompare(a._latest)));

  // alan (domain) grupları, en yeni grup üstte
  const groups: { name: string; items: KnItem[] }[] = [];
  (kids.root || []).forEach((it) => {
    const d = (it.domain || 'other').toLowerCase();
    let g = groups.find((x) => x.name === d);
    if (!g) groups.push((g = { name: d, items: [] }));
    g.items.push(it);
  });

  const ancestorsOf = (it: KnItem) => {
    const out: KnItem[] = [];
    for (let p = it.parent ? byId[it.parent] : undefined; p; p = p.parent ? byId[p.parent] : undefined) out.push(p);
    return out;
  };

  return { items, byId, bySlug, kids, groups, editedOf, ancestorsOf };
}

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

// "oct 17, 2026" (İstanbul saatine göre)
export function prettyDate(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso);
  return isNaN(+d) ? iso : d.toLocaleDateString('en-US', { timeZone: 'Europe/Istanbul', month: 'short', day: 'numeric', year: 'numeric' }).toLowerCase();
}

// markdown → html, eski sayfadaki renderMarkdown ile aynı adımlar: kodu park et, $...$ ve $$...$$
// formüllerini çıkar, markdown'ı çevir, formülleri KaTeX ile çiz. Fark: bu iş artık build sırasında.
export function renderMarkdown(md: string) {
  const code: string[] = [];
  md = md.replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => { code.push(m); return '\u0000C' + (code.length - 1) + '\u0000'; });
  const math: [string, boolean][] = [];
  md = md.replace(/\$\$([\s\S]+?)\$\$/g, (m, tex) => { math.push([tex, true]); return '@@MATH' + (math.length - 1) + '@@'; });
  md = md.replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (m, tex) => { math.push([tex, false]); return '@@MATH' + (math.length - 1) + '@@'; });
  md = md.replace(/\u0000C(\d+)\u0000/g, (m, i) => code[+i]);
  let html = marked.parse(md, { async: false }) as string;
  html = html.replace(/@@MATH(\d+)@@/g, (m, i) => {
    const [tex, display] = math[+i];
    try { return katex.renderToString(tex, { displayMode: display, throwOnError: false }); }
    catch { return esc(tex); }
  });
  // senkronun indirdiği resimler sitenin köküne göre yazılı ("knowledge/assets/<id>/01.png"):
  // sayfa artık /knowledge/<adres>/ altında olduğu için başına "/" koy
  html = html.replace(/(<img[^>]+src=")(?!https?:|\/)([^"]+)"/g, (m, a, src) =>
    `${a}/${src.startsWith('knowledge/') ? src : 'knowledge/' + src}"`);
  // dış linkler yeni sekmede (eski sayfadaki gibi)
  html = html.replace(/<a href="(https?:[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"');
  return html;
}

export function articleHtml(it: KnItem) {
  try { return renderMarkdown(fs.readFileSync(path.join(ROOT, it.file), 'utf8')); }
  catch { return '<p class="note">couldn\'t load this page right now.</p>'; }
}

type Kn = ReturnType<typeof loadKnowledge>;

// sağ paneldeki "sub-pages" listesi (birine tıklayınca listede açılır)
export function subPagesHtml(kn: Kn, it: KnItem) {
  const list = kn.kids[it.id] || [];
  if (!list.length) return '';
  return '<div class="kn-sub"><div class="kn-sub-title">sub-pages</div><ul class="list">' +
    list.map((c) => `<li><button class="item" data-open="kn-${esc(c.slug)}"><span class="item-title">${esc(c.title)}</span><span class="item-meta">→</span></button></li>`).join('') +
    '</ul></div>';
}

// sağ paneldeki özellik satırları (Notion Knowledge DB): domain, confidence level
export function knowledgeProps(it: KnItem): [string, string][] {
  return ([
    ['domain', esc((it.domain || 'other').toLowerCase())],
    ['confidence', esc(it.confidence?.toLowerCase())],
  ] as [string, string][]).filter(([, v]) => v);
}

// aynı satırların HTML'i (dar ekranda metnin altında; geniş ekranda Panel çizer)
export function propsHtml(props: [string, string][]) {
  return props.length
    ? '<dl class="props">' + props.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('') + '</dl>'
    : '';
}

// dar ekranda yan panel yok: özellikler, özet ve alt sayfalar metnin altında
export function narrowMeta(kn: Kn, it: KnItem) {
  return `<div class="kn-meta-inline">${propsHtml(knowledgeProps(it))}${it.summary ? `<p>${esc(it.summary)}</p>` : ''}${subPagesHtml(kn, it)}</div>`;
}

// her knowledge sayfası için sağ panel kartı (eski sayfadaki ITEMS['kn-…'] ile aynı)
export function knowledgePanelItems(kn: Kn) {
  return Object.fromEntries(kn.items.map((it) => [`kn-${it.slug}`, {
    kn: it.slug,
    url: it.url,
    kicker: ['knowledge', ...(it.path || [])].map(esc).join(' › '),
    title: esc(it.title),
    props: knowledgeProps(it),
    body: (it.summary ? `<p>${esc(it.summary)}</p>` : '<p class="note">no summary yet.</p>') +
      `<p class="kn-edited">last edited ${esc(prettyDate(kn.editedOf(it)))}</p>` + subPagesHtml(kn, it),
  }]));
}
